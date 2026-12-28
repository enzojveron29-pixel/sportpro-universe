import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { database } from '../src/server/supabaseStore.ts';

const sql = database();
try {
  await sql`create schema if not exists sportpro_app`;
  await sql`create table if not exists sportpro_app.snapshots (
    name text primary key, value jsonb not null, revision integer not null default 1
  )`;
  if (process.argv.includes('--import-local')) {
    const files: Record<string, string> = {
      registrations: 'registrations.json', institutions: 'institutions.json',
      membershipPlans: 'membership_plans.json', attendance: 'attendance.json', splash: 'splash_screen_config.json',
    };
    for (const [name, file] of Object.entries(files)) {
      let raw: string;
      try { raw = await readFile(path.resolve('.registration_data', file), 'utf8'); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
        throw error;
      }
      const value = JSON.stringify(JSON.parse(raw));
      await sql`insert into sportpro_app.snapshots (name, value, revision)
        values (${name}, ${value}::jsonb, 1) on conflict do nothing`;
    }
    console.log('Importación terminada. Las copias existentes en Supabase se conservaron.');
  } else {
    console.log('Almacén de SPORTPRO preparado en Supabase.');
  }
} finally {
  await sql.end();
}
