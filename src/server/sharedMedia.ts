import { randomUUID } from 'node:crypto';
import { database } from './supabaseStore.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function saveSharedMedia(input: {
  institutionId: string;
  name: string;
  mime: string;
  data: Buffer;
}): Promise<string> {
  const id = randomUUID();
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
  const rows = await database()`select name, mime, size_bytes, data from sportpro_app.shared_media_files
    where institution_id = ${institutionId} and id = ${id}`;
  if (!rows.length) return null;
  const row = rows[0];
  const data = Buffer.from(row.data as Buffer);
  if (data.length !== Number(row.size_bytes)) return null;
  return { name: String(row.name), mime: String(row.mime), sizeBytes: data.length, data };
}
