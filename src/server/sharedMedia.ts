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
      await sql`create table if not exists sportpro_app.shared_media_upload_parts (
        institution_id text not null, id text not null, part integer not null, data bytea not null,
        created_at timestamptz not null default now(), primary key (institution_id, id, part)
      )`;
      await sql`alter table sportpro_app.shared_media_upload_parts enable row level security`;
      await sql`revoke all on sportpro_app.shared_media_upload_parts from public`;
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
  id?: string;
}): Promise<string> {
  const id = input.id || randomUUID();
  await ensureSharedMediaTable();
  await database()`insert into sportpro_app.shared_media_files (institution_id, id, name, mime, size_bytes, data)
    values (${input.institutionId}, ${id}, ${input.name.slice(0, 180)}, ${input.mime.slice(0, 120)}, ${input.data.length}, ${input.data})`;
  return id;
}

export async function saveSharedMediaPart(input: {
  institutionId: string;
  id: string;
  part: number;
  data: Buffer;
}): Promise<void> {
  if (!UUID.test(input.id) || !Number.isInteger(input.part) || input.part < 0 || input.part >= 100 ||
      input.data.length < 1 || input.data.length > 512 * 1024) throw new Error('Fragmento de archivo inválido.');
  await ensureSharedMediaTable();
  await database()`insert into sportpro_app.shared_media_upload_parts (institution_id, id, part, data)
    values (${input.institutionId}, ${input.id}, ${input.part}, ${input.data})
    on conflict (institution_id, id, part) do update set data = excluded.data`;
}

export async function completeSharedMedia(input: {
  institutionId: string;
  id: string;
  name: string;
  mime: string;
  size: number;
  parts: number;
  validateData?: (data: Buffer) => void;
}): Promise<string> {
  if (!UUID.test(input.id) || !Number.isInteger(input.size) || input.size < 1 || input.size > 50 * 1024 * 1024 ||
      !Number.isInteger(input.parts) || input.parts !== Math.ceil(input.size / (512 * 1024)) || input.parts > 100) {
    throw new Error('Archivo inválido o supera 50 MB.');
  }
  await ensureSharedMediaTable();
  const chunks = await database()`select part, data from sportpro_app.shared_media_upload_parts
    where institution_id = ${input.institutionId} and id = ${input.id} order by part`;
  if (chunks.length !== input.parts || chunks.some((row, index) => Number(row.part) !== index)) {
    throw new Error('Faltan fragmentos del archivo.');
  }
  const data = Buffer.concat(chunks.map((row) => Buffer.from(row.data as Buffer)));
  if (data.length !== input.size) throw new Error('La carga quedó incompleta.');
  input.validateData?.(data);
  await saveSharedMedia({ institutionId: input.institutionId, id: input.id, name: input.name, mime: input.mime, data });
  await database()`delete from sportpro_app.shared_media_upload_parts where institution_id = ${input.institutionId} and id = ${input.id}`;
  return input.id;
}

export async function deleteSharedMediaParts(institutionId: string, id: string): Promise<void> {
  if (!UUID.test(id)) return;
  await ensureSharedMediaTable();
  await database()`delete from sportpro_app.shared_media_upload_parts where institution_id = ${institutionId} and id = ${id}`;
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
