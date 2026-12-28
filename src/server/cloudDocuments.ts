import { Router, type Request, type Response } from 'express';
import { isCloudDataKey } from '../lib/cloudDataKeys.ts';
import { database, supabaseStoreEnabled } from './supabaseStore.ts';

type Actor = { uid: string; institutionId?: string; isSuperadmin: boolean };
type ResolveActor = (req: Request) => Promise<Actor | null>;

// Each signed-in user keeps their own browser store copy within an institution.
export function cloudDocumentsRouter(resolveActor: ResolveActor) {
  const router = Router();
  router.use(async (req, res, next) => {
    if (!supabaseStoreEnabled) { res.status(503).json({ error: 'Supabase no está disponible.' }); return; }
    try {
      const actor = await resolveActor(req);
      const institution = String(req.query.institutionId || req.body?.institutionId || '');
      if (!actor || !institution || (!actor.isSuperadmin && actor.institutionId !== institution)) {
        res.status(403).json({ error: 'No se pudo abrir la copia de esta institución.' }); return;
      }
      res.locals.cloudOwner = actor.uid;
      res.locals.cloudInstitution = institution;
      next();
    } catch { res.status(503).json({ error: 'No se pudo abrir la copia en la nube.' }); }
  });
  const scope = (res: Response) => [res.locals.cloudOwner as string, res.locals.cloudInstitution as string] as const;
  const validRevision = (value: unknown) => typeof value === 'string' && /^[a-f0-9-]{36}$/i.test(value);

  router.get('/', async (_req, res) => {
    try {
      const [owner, institution] = scope(res);
      const rows = await database()`select key, revision from sportpro_app.cloud_documents where owner_uid = ${owner} and institution_id = ${institution}`;
      res.setHeader('Cache-Control', 'no-store');
      res.json({ documents: rows });
    } catch { res.status(503).json({ error: 'No se pudieron listar las copias.' }); }
  });
  router.get('/:key', async (req, res) => {
    const [owner, institution] = scope(res);
    const key = String(req.params.key);
    if (!isCloudDataKey(key, institution)) { res.status(400).json({ error: 'Área inválida.' }); return; }
    try {
      const part = req.query.part === undefined ? null : Number(req.query.part);
      if (part !== null && (!Number.isInteger(part) || part < 0 || part >= 100)) {
        res.status(400).json({ error: 'Fragmento inválido.' }); return;
      }
      const rows = part === null
        ? await database()`select revision, char_length(value) as length from sportpro_app.cloud_documents where owner_uid = ${owner} and institution_id = ${institution} and key = ${key}`
        : await database()`select revision, substring(value from ${part * 100000 + 1} for 100000) as value from sportpro_app.cloud_documents where owner_uid = ${owner} and institution_id = ${institution} and key = ${key}`;
      if (!rows.length) { res.status(404).json({ error: 'No hay copia.' }); return; }
      res.setHeader('Cache-Control', 'no-store');
      if (part === null) res.json({ revision: rows[0].revision, parts: Math.max(1, Math.ceil(Number(rows[0].length) / 100000)) });
      else res.json(rows[0]);
    } catch { res.status(503).json({ error: 'No se pudo leer la copia.' }); }
  });
  router.post('/chunks', async (req, res) => {
    const [owner, institution] = scope(res);
    const { key, revision, index, text } = req.body || {};
    if (typeof key !== 'string' || !isCloudDataKey(key, institution) || !validRevision(revision) ||
      !Number.isInteger(index) || index < 0 || index >= 100 || typeof text !== 'string' || Buffer.byteLength(text) > 800000) {
      res.status(400).json({ error: 'Fragmento inválido.' }); return;
    }
    try {
      await database()`insert into sportpro_app.cloud_document_chunks (owner_uid, institution_id, key, revision, part, value)
        values (${owner}, ${institution}, ${key}, ${revision}, ${index}, ${text})
        on conflict (owner_uid, institution_id, key, revision, part) do update set value = excluded.value`;
      res.json({ ok: true });
    } catch { res.status(503).json({ error: 'No se pudo guardar el fragmento.' }); }
  });
  router.put('/:key', async (req, res) => {
    const [owner, institution] = scope(res);
    const key = String(req.params.key);
    const { revision, expected, parts } = req.body || {};
    if (!isCloudDataKey(key, institution) || !validRevision(revision) ||
      (expected !== null && !validRevision(expected)) || !Number.isInteger(parts) || parts < 1 || parts > 100) {
      res.status(400).json({ error: 'Copia inválida.' }); return;
    }
    try {
      const result = await database().begin(async (sql) => {
        const chunks = await sql`select part, value from sportpro_app.cloud_document_chunks where owner_uid = ${owner} and institution_id = ${institution} and key = ${key} and revision = ${revision} order by part`;
        if (chunks.length !== parts || chunks.some((c, i) => c.part !== i)) return 'incomplete';
        const value = chunks.map((c) => String(c.value)).join('');
        if (Buffer.byteLength(value) > 6 * 1024 * 1024) return 'large';
        const changed = expected === null
          ? await sql`insert into sportpro_app.cloud_documents (owner_uid, institution_id, key, revision, value) values (${owner}, ${institution}, ${key}, ${revision}, ${value}) on conflict do nothing returning revision`
          : await sql`update sportpro_app.cloud_documents set revision = ${revision}, value = ${value}, updated_at = now() where owner_uid = ${owner} and institution_id = ${institution} and key = ${key} and revision = ${expected} returning revision`;
        await sql`delete from sportpro_app.cloud_document_chunks where owner_uid = ${owner} and institution_id = ${institution} and key = ${key} and revision = ${revision}`;
        return changed.length ? 'saved' : 'conflict';
      });
      if (result !== 'saved') { res.status(409).json({ error: 'La copia está incompleta o cambió en la nube. Recargá antes de guardar.' }); return; }
      res.json({ revision });
    } catch { res.status(503).json({ error: 'No se pudo guardar la copia.' }); }
  });
  router.post('/media/:id/parts/:part', async (req, res) => {
    const [owner, institution] = scope(res);
    const { id, part } = req.params;
    const index = Number(part);
    const data = req.body?.data;
    if (!validRevision(id) || !Number.isInteger(index) || index < 0 || index >= 100 ||
      typeof data !== 'string' || data.length > 699052 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) {
      res.status(400).json({ error: 'Fragmento inválido.' }); return;
    }
    try {
      await database()`insert into sportpro_app.cloud_media_parts (owner_uid, institution_id, id, part, data)
        values (${owner}, ${institution}, ${id}, ${index}, ${data})
        on conflict (owner_uid, institution_id, id, part) do update set data = excluded.data`;
      res.json({ ok: true });
    } catch { res.status(503).json({ error: 'No se pudo guardar el archivo.' }); }
  });
  router.post('/media/:id/complete', async (req, res) => {
    const [owner, institution] = scope(res);
    const { id } = req.params;
    const { name, mime, size, parts } = req.body || {};
    if (!validRevision(id) || typeof name !== 'string' || typeof mime !== 'string' ||
      !Number.isInteger(size) || size < 1 || size > 50 * 1024 * 1024 || !Number.isInteger(parts) || parts < 1 || parts > 100) {
      res.status(400).json({ error: 'Archivo inválido o supera 50 MB.' }); return;
    }
    try {
      const chunks = await database()`select part, length(data) as length, right(data, 2) as ending from sportpro_app.cloud_media_parts
        where owner_uid = ${owner} and institution_id = ${institution} and id = ${id} order by part`;
      const bytes = chunks.reduce((n, c) => n + Math.floor(Number(c.length) * 3 / 4) - (String(c.ending).endsWith('==') ? 2 : String(c.ending).endsWith('=') ? 1 : 0), 0);
      if (chunks.length !== parts || chunks.some((c, i) => c.part !== i) || bytes !== size) {
        res.status(409).json({ error: 'Faltan fragmentos del archivo.' }); return;
      }
      await database()`insert into sportpro_app.cloud_media (owner_uid, institution_id, id, name, mime, size_bytes, parts)
        values (${owner}, ${institution}, ${id}, ${name.slice(0, 180)}, ${mime.slice(0, 120)}, ${size}, ${parts})`;
      res.json({ ok: true });
    } catch { res.status(503).json({ error: 'No se pudo completar el archivo.' }); }
  });
  router.get('/media/:id', async (req, res) => {
    const [owner, institution] = scope(res);
    if (!validRevision(req.params.id)) { res.status(400).json({ error: 'Archivo inválido.' }); return; }
    try {
      const rows = await database()`select name, mime, size_bytes, parts from sportpro_app.cloud_media
        where owner_uid = ${owner} and institution_id = ${institution} and id = ${req.params.id}`;
      if (!rows.length) { res.status(404).json({ error: 'Archivo no encontrado.' }); return; }
      res.setHeader('Cache-Control', 'no-store'); res.json(rows[0]);
    } catch { res.status(503).json({ error: 'No se pudo abrir el archivo.' }); }
  });
  router.get('/media/:id/parts/:part', async (req, res) => {
    const [owner, institution] = scope(res);
    const part = Number(req.params.part);
    if (!validRevision(req.params.id) || !Number.isInteger(part) || part < 0 || part >= 100) {
      res.status(400).json({ error: 'Fragmento inválido.' }); return;
    }
    try {
      const rows = await database()`select p.data from sportpro_app.cloud_media_parts p join sportpro_app.cloud_media m
        on m.owner_uid = p.owner_uid and m.institution_id = p.institution_id and m.id = p.id
        where p.owner_uid = ${owner} and p.institution_id = ${institution} and p.id = ${req.params.id} and p.part = ${part}`;
      if (!rows.length) { res.status(404).json({ error: 'Fragmento no encontrado.' }); return; }
      res.setHeader('Cache-Control', 'no-store'); res.json(rows[0]);
    } catch { res.status(503).json({ error: 'No se pudo leer el archivo.' }); }
  });
  router.delete('/media/:id', async (req, res) => {
    const [owner, institution] = scope(res);
    if (!validRevision(req.params.id)) { res.status(400).json({ error: 'Archivo inválido.' }); return; }
    try {
      await database().begin(async (sql) => {
        await sql`delete from sportpro_app.cloud_media where owner_uid = ${owner} and institution_id = ${institution} and id = ${req.params.id}`;
        await sql`delete from sportpro_app.cloud_media_parts where owner_uid = ${owner} and institution_id = ${institution} and id = ${req.params.id}`;
      });
      res.json({ ok: true });
    } catch { res.status(503).json({ error: 'No se pudo eliminar el archivo.' }); }
  });
  return router;
}
