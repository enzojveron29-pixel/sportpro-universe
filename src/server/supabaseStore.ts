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
        const rows = await sql<Row[]>`select name, value, revision from sportpro_app.snapshots`;
        const defaults = hooks.capture();
        const loaded = { ...defaults };
        // Empty stores must not inherit the previous request's in-memory data.
        for (const name of Object.keys(loaded)) loaded[name] = undefined;
        for (const row of rows) if (row.name in loaded) loaded[row.name] = row.value;
        hooks.restore(loaded);
        const before = Object.fromEntries(Object.entries(hooks.capture()).map(([key, value]) => [key, JSON.stringify(value)]));
        const revisions = new Map(rows.map((row) => [row.name, row.revision]));
        const end = res.end.bind(res);
        let ending = false;
        res.end = ((...args: unknown[]) => {
          if (ending) return res;
          ending = true;
          const after = hooks.capture();
          const changed = Object.keys(after).filter((key) => JSON.stringify(after[key]) !== before[key]);
          if (!changed.length) { Reflect.apply(end, res, args); return res; }
          void sql.begin(async (tx) => {
            for (const key of changed) {
              const value = JSON.stringify(after[key] ?? null);
              const revision = revisions.get(key);
              const result = revision === undefined
                ? await tx`insert into sportpro_app.snapshots (name, value, revision) values (${key}, ${value}::jsonb, 1) on conflict do nothing returning revision`
                : await tx`update sportpro_app.snapshots set value = ${value}::jsonb, revision = revision + 1 where name = ${key} and revision = ${revision} returning revision`;
              if (!result.length) throw new Error('La copia cambió en otra instancia.');
            }
          }).then(() => Reflect.apply(end, res, args)).catch(() => {
            if (res.headersSent) { res.destroy(); return; }
            res.removeHeader('Content-Length');
            res.removeHeader('ETag');
            res.statusCode = 409;
            res.setHeader('Content-Type', 'application/json');
            end(JSON.stringify({ error: 'No se pudo guardar en Supabase. Recargá antes de volver a intentar.' }));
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
