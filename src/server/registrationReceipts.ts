import { database } from './supabaseStore.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const RECEIPT_PART_BYTES = 2 * 1024 * 1024;

export async function saveReceiptPart(input: {
  id: string; part: number; count: number; institution: string; name: string;
  mime: string; total: number; data: Buffer;
}): Promise<'partial' | 'complete'> {
  const { id, part, count, institution, name, mime, total, data } = input;
  if (!UUID.test(id) || !Number.isInteger(total) || total < 1 || total > 15 * 1024 * 1024 ||
    count !== Math.ceil(total / RECEIPT_PART_BYTES) || !Number.isInteger(part) || part < 0 || part >= count ||
    data.length !== Math.min(RECEIPT_PART_BYTES, total - part * RECEIPT_PART_BYTES)) {
    throw new Error('Partes del comprobante inválidas.');
  }
  const sql = database();
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext(${id}))`;
    const existing = await tx<{ part: number; part_count: number; institution_id: string; name: string; mime: string; total_bytes: string; data: Buffer }[]>`
      select part, part_count, institution_id, name, mime, total_bytes, data
      from sportpro_app.registration_receipt_parts where id = ${id}`;
    if (existing.some((r) => r.part_count !== count || r.institution_id !== institution || r.name !== name ||
      r.mime !== mime || Number(r.total_bytes) !== total || (r.part === part && !Buffer.from(r.data).equals(data)))) {
      throw new Error('El identificador del comprobante ya está en uso.');
    }
    if (!existing.some((r) => r.part === part)) {
      await tx`insert into sportpro_app.registration_receipt_parts (id, part, part_count, institution_id, name, mime, total_bytes, data)
        values (${id}, ${part}, ${count}, ${institution}, ${name}, ${mime}, ${total}, ${data})`;
    }
    return existing.length + (existing.some((r) => r.part === part) ? 0 : 1) === count ? 'complete' : 'partial';
  });
}

export async function readReceiptParts(institution: string, file: string): Promise<Buffer | null> {
  const id = file.split('.')[0];
  if (!UUID.test(id)) return null;
  const parts = await database()<{ part: number; part_count: number; total_bytes: string; data: Buffer }[]>`
    select part, part_count, total_bytes, data from sportpro_app.registration_receipt_parts
    where id = ${id} and institution_id = ${institution} order by part`;
  if (!parts.length || parts.length !== parts[0].part_count || parts.some((r, i) => r.part !== i)) return null;
  const buffer = Buffer.concat(parts.map((r) => Buffer.from(r.data)));
  return buffer.length === Number(parts[0].total_bytes) ? buffer : null;
}
