import { randomUUID } from 'node:crypto';
import { database } from './supabaseStore.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let tableReady: Promise<void> | null = null;

async function ensureSharedMediaTable(): Promise<void> {
  if (!tableReady) {
    tableReady = (async () => {
      const sql = database();
      await sql`create schema if not exists sportpro_app`;
      await sql`create table if not exists sportpro_app.shared_media_files (
        institution_id text not null, id text not null, name text not null, mime text not null,
        size_bytes bigint not null, data bytea not null, created_at timestamptz not null default now(),
        primary key (institution_id, id)
      )`;
      await sql`alter table sportpro_app.shared_media_files enable row level security`;
      await sql`revoke all on sportpro_app.shared_media_files from public`;
    })().catch((error) => {
      tableReady = null;
      throw error;
    });
  }
  await tableReady;
}

export async function saveSharedMedia(input: {
  institutionId: string;
  name: string;
  mime: string;
  data: Buffer;
}): Promise<string> {
  const id = randomUUID();
  await ensureSharedMediaTable();
  await database()`insert into sportpro_app.shared_media_files (institution_id, id, name, mime, size_bytes, data)
    values (${input.institutionId}, ${id}, ${input.name.slice(0, 180)}, ${input.mime.slice(0, 120)}, ${input.data.length}, ${input.data})`;
  return id;
}

export async function readSharedMedia(institutionId: string, storedName: string): Promise<{
  name: string;
  mime: string;
  sizeBytes: number;
  data: Buffer;
} | null> {
  const id = storedName.split('.')[0];
  if (!UUID.test(id)) return null;
  await ensureSharedMediaTable();
  const rows = await database()`select name, mime, size_bytes, data from sportpro_app.shared_media_files
    where institution_id = ${institutionId} and id = ${id}`;
  if (!rows.length) return null;
  const row = rows[0];
  const data = Buffer.from(row.data as Buffer);
  if (data.length !== Number(row.size_bytes)) return null;
  return { name: String(row.name), mime: String(row.mime), sizeBytes: data.length, data };
}
