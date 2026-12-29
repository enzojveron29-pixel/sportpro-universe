import postgres from 'postgres';
import type { NextFunction, Request, Response } from 'express';

const databaseUrl = () => process.env.SUPABASE_DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
export const supabaseStoreEnabled = Boolean(databaseUrl());

let connection: ReturnType<typeof postgres> | undefined;
export function database() {
  const url = databaseUrl();
  if (!url) throw new Error('Falta SUPABASE_DATABASE_URL.');
  return connection ??= postgres(url, { max: 1, prepare: false, idle_timeout: 20, connect_timeout: 15 });
}

type Snapshot = Record<string, unknown>;
type Hooks = { capture: () => Snapshot; restore: (data: Snapshot) => void };
type Row = { name: string; value: unknown; revision: number };
type RegistrationRow = { id: string; document: Record<string, unknown>; revision: number };
class StoreConflict extends Error {}

// Older releases passed a JSON string to a jsonb parameter, which can store
// a JSON string containing the actual document. Read both representations.
function decodeSnapshot(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); }
  catch { throw new Error('La copia de Supabase tiene un formato inválido.'); }
}

async function migrateLegacyRegistrations() {
  const sql = database();
  const found = await sql`select 1 from sportpro_app.snapshots where name = 'registrations'`;
  if (!found.length) return;
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(782341901)`;
    const legacy = await tx<{ value: unknown }[]>`select value from sportpro_app.snapshots where name = 'registrations' for update`;
    if (!legacy.length) return;
    const records = decodeSnapshot(legacy[0].value);
    if (!Array.isArray(records) || records.some((r) => !r || typeof r.id !== 'string')) {
      throw new Error('La copia anterior de solicitudes tiene un formato inválido.');
    }
    for (const record of records) {
      await tx`insert into sportpro_app.solicitudes_registro (id, email, dni, institution_id, status, document)
        values (${record.id}, ${String(record.email || '')}, ${String(record.dni || '')},
          ${String(record.institutionId || '')}, ${String(record.status || 'Pendiente')}, ${JSON.stringify(record)}::text::jsonb)
        on conflict (id) do nothing`;
    }
    await tx`delete from sportpro_app.snapshots where name = 'registrations'`;
  });
}

// Existing Express handlers use shared in-memory stores. Serialize requests within
// an instance and use revisions to detect changes made by another instance.
export function createSupabaseStoreMiddleware(getHooks: () => Hooks | undefined) {
  let tail: Promise<void> = Promise.resolve();
  return (req: Request, res: Response, next: NextFunction) => {
    const hooks = getHooks();
    if (process.env.VERCEL && !supabaseStoreEnabled && req.path !== '/health') {
      res.status(503).json({ error: 'Supabase todavía no está conectado en Vercel.' });
      return;
    }
    if (!supabaseStoreEnabled || !hooks) { next(); return; }
    const previous = tail;
    let unlock!: () => void;
    tail = new Promise<void>((resolve) => { unlock = resolve; });
    void previous.then(async () => {
      if (res.destroyed) { unlock(); return; }
      let released = false;
      const release = () => { if (!released) { released = true; unlock(); } };
      res.once('finish', release);
      res.once('close', release);
      try {
        const sql = database();
        await migrateLegacyRegistrations();
        const rows = await sql<Row[]>`select name, value, revision from sportpro_app.snapshots where name <> 'registrations'`;
        const registrations = await sql<RegistrationRow[]>`select id, document, revision from sportpro_app.solicitudes_registro`;
        const defaults = hooks.capture();
        const loaded = { ...defaults };
        // Empty stores must not inherit the previous request's in-memory data.
        for (const name of Object.keys(loaded)) loaded[name] = undefined;
        for (const row of rows) if (row.name in loaded) loaded[row.name] = decodeSnapshot(row.value);
        loaded.registrations = registrations.map((row) => row.document);
        hooks.restore(loaded);
        const before = Object.fromEntries(Object.entries(hooks.capture()).map(([key, value]) => [key, JSON.stringify(value)]));
        const revisions = new Map(rows.map((row) => [row.name, row.revision]));
        const registrationRevisions = new Map(registrations.map((row) => [row.id, row.revision]));
        const registrationBefore = new Map(registrations.map((row) => [row.id, JSON.stringify(row.document)]));
        const end = res.end.bind(res);
        let ending = false;
        res.end = ((...args: unknown[]) => {
          if (ending) return res;
          ending = true;
          const after = hooks.capture();
          // Never persist mutations from a failed handler.
          if (res.statusCode >= 400) { Reflect.apply(end, res, args); return res; }
          const changed = Object.keys(after).filter((key) => JSON.stringify(after[key]) !== before[key]);
          if (!changed.length) { Reflect.apply(end, res, args); return res; }
          void sql.begin(async (tx) => {
            if (changed.includes('registrations')) {
              // Serialize identity checks across all server instances. Updates also
              // use row revisions so independent reviews cannot overwrite each other.
              await tx`select pg_advisory_xact_lock(782341901)`;
              const current = new Map((Array.isArray(after.registrations) ? after.registrations : [])
                .map((r: Record<string, unknown>) => [String(r.id), r]));
              for (const [id, record] of current) {
                const value = JSON.stringify(record);
                if (registrationBefore.get(id) === value) continue;
                const email = String(record.email || '').trim().toLowerCase();
                const dni = String(record.dni || '').trim().toLowerCase();
                const institution = String(record.institutionId || '');
                const status = String(record.status || 'Pendiente');
                if (!registrationRevisions.has(id)) {
                  const duplicate = await tx`select id from sportpro_app.solicitudes_registro
                    where status <> 'Rechazado' and (lower(email) = ${email} or (${dni} <> '' and lower(dni) = ${dni})) limit 1`;
                  if (duplicate.length) throw new StoreConflict();
                  await tx`insert into sportpro_app.solicitudes_registro (id, email, dni, institution_id, status, document)
                    values (${id}, ${email}, ${dni}, ${institution}, ${status}, ${value}::text::jsonb)`;
                } else {
                  const result = await tx`update sportpro_app.solicitudes_registro set email = ${email}, dni = ${dni},
                    institution_id = ${institution}, status = ${status}, document = ${value}::text::jsonb, revision = revision + 1
                    where id = ${id} and revision = ${registrationRevisions.get(id)!} returning id`;
                  if (!result.length) throw new StoreConflict();
                }
              }
              for (const [id, revision] of registrationRevisions) if (!current.has(id)) {
                const result = await tx`delete from sportpro_app.solicitudes_registro where id = ${id} and revision = ${revision} returning id`;
                if (!result.length) throw new StoreConflict();
              }
            }
            for (const key of changed.filter((key) => key !== 'registrations')) {
              const value = JSON.stringify(after[key] ?? null);
              const revision = revisions.get(key);
              const result = revision === undefined
                ? await tx`insert into sportpro_app.snapshots (name, value, revision) values (${key}, ${value}::text::jsonb, 1) on conflict do nothing returning revision`
                : await tx`update sportpro_app.snapshots set value = ${value}::text::jsonb, revision = revision + 1 where name = ${key} and revision = ${revision} returning revision`;
              if (!result.length) throw new StoreConflict();
            }
          }).then(() => Reflect.apply(end, res, args)).catch((error: unknown) => {
            if (res.headersSent) { res.destroy(); return; }
            res.removeHeader('Content-Length');
            res.removeHeader('ETag');
            res.statusCode = 409;
            res.setHeader('Content-Type', 'application/json');
            if (!(error instanceof StoreConflict)) console.error('[Supabase] Error al guardar cambios.');
            end(JSON.stringify({ code: error instanceof StoreConflict ? 'STORE_CONFLICT' : 'STORE_WRITE_FAILED',
              error: 'No se pudo confirmar el guardado. Volvé a intentar.' }));
          });
          return res;
        }) as Response['end'];
        next();
      } catch {
        res.status(503).json({ error: 'No se pudo abrir el almacén de Supabase. Revisá la configuración del servidor.' });
      }
    }).catch(() => { unlock(); if (!res.headersSent) next(new Error('No se pudo abrir el almacén.')); });
  };
}
