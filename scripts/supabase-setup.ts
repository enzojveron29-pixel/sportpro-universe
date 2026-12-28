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
  await sql`create table if not exists sportpro_app.cloud_documents (
    owner_uid text not null, institution_id text not null, key text not null,
    revision text not null, value text not null, updated_at timestamptz not null default now(),
    primary key (owner_uid, institution_id, key)
  )`;
  await sql`create table if not exists sportpro_app.cloud_document_chunks (
    owner_uid text not null, institution_id text not null, key text not null,
    revision text not null, part integer not null, value text not null,
    created_at timestamptz not null default now(),
    primary key (owner_uid, institution_id, key, revision, part)
  )`;
  await sql`create table if not exists sportpro_app.cloud_media (
    owner_uid text not null, institution_id text not null, id text not null,
    name text not null, mime text not null, size_bytes bigint not null, parts integer not null,
    primary key (owner_uid, institution_id, id)
  )`;
  await sql`create table if not exists sportpro_app.cloud_media_parts (
    owner_uid text not null, institution_id text not null, id text not null,
    part integer not null, data text not null,
    primary key (owner_uid, institution_id, id, part)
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
