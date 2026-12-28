import { deleteObject, getBlob, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage, getAuthBearerToken } from './firebase';

const SUPABASE_PREFIX = 'supabase://';
const PART_BYTES = 512 * 1024;
const MAX_BYTES = 50 * 1024 * 1024;
let provider: Promise<boolean> | undefined;
export function hasSupabaseFiles(): Promise<boolean> {
  return provider ??= fetch('/api/health', { cache: 'no-store' })
    .then(async (r) => r.ok && (await r.json() as { database?: string }).database === 'supabase')
    .catch(() => false);
}
function parseSupabasePath(path: string): [string, string] {
  const [institution, id, ...rest] = path.slice(SUPABASE_PREFIX.length).split('/');
  if (!institution || !id || rest.length) throw new Error('Referencia de archivo inválida.');
  return [institution, id];
}
async function mediaRequest(institution: string, path: string, method = 'GET', body?: unknown, signal?: AbortSignal) {
  const token = await getAuthBearerToken();
  const response = await fetch(`/api/cloud/documents/media/${path}?institutionId=${encodeURIComponent(institution)}`, {
    method, signal, credentials: 'same-origin', cache: 'no-store',
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error('No se pudo completar la operación del archivo en Supabase.');
  return response.json();
}
function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
async function uploadSupabaseFile(institution: string, file: Blob, name: string, signal?: AbortSignal, onProgress?: (bytes: number, total: number) => void) {
  if (file.size < 1 || file.size > MAX_BYTES) throw new Error('El archivo debe tener entre 1 byte y 50 MB.');
  const id = crypto.randomUUID();
  const parts = Math.ceil(file.size / PART_BYTES);
  for (let i = 0; i < parts; i++) {
    if (signal?.aborted) throw new Error('Carga cancelada.');
    const bytes = new Uint8Array(await file.slice(i * PART_BYTES, (i + 1) * PART_BYTES).arrayBuffer());
    await mediaRequest(institution, `${id}/parts/${i}`, 'POST', { data: toBase64(bytes) }, signal);
    onProgress?.(Math.min((i + 1) * PART_BYTES, file.size), file.size);
  }
  await mediaRequest(institution, `${id}/complete`, 'POST', { name, mime: file.type || 'application/octet-stream', size: file.size, parts }, signal);
  return `${SUPABASE_PREFIX}${institution}/${id}`;
}
async function readSupabaseFile(path: string): Promise<Blob> {
  const [institution, id] = parseSupabasePath(path);
  const meta = await mediaRequest(institution, id) as { mime: string; parts: number };
  const parts: BlobPart[] = [];
  for (let i = 0; i < meta.parts; i++) {
    const result = await mediaRequest(institution, `${id}/parts/${i}`) as { data: string };
    const binary = atob(result.data);
    parts.push(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
  }
  return new Blob(parts, { type: meta.mime });
}

export async function uploadCloudFile(params: {
  institutionId: string;
  area: string;
  file: Blob;
  name: string;
  signal?: AbortSignal;
  onProgress?: (bytes: number, total: number) => void;
}): Promise<string> {
  const { institutionId, area, file, name, signal, onProgress } = params;
  if (!institutionId) throw new Error('Falta la institución del archivo.');
  if (signal?.aborted) throw new Error('Carga cancelada.');
  if (await hasSupabaseFiles()) return uploadSupabaseFile(institutionId, file, name, signal, onProgress);
  if (!auth.currentUser) throw new Error('Iniciá sesión para guardar archivos en la nube.');
  const filename = name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'archivo';
  const path = `institutions/${institutionId}/${area}/${crypto.randomUUID()}_${filename}`;
  const task = uploadBytesResumable(ref(storage, path), file, { contentType: file.type || 'application/octet-stream' });
  const cancel = () => { task.cancel(); };
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    await new Promise<void>((resolve, reject) => {
      task.on('state_changed', (s) => onProgress?.(s.bytesTransferred, s.totalBytes), reject, () => resolve());
    });
    return path;
  } finally {
    signal?.removeEventListener('abort', cancel);
  }
}

// The object URL exists only in this browser session; persist the storage path instead.
export async function cloudFileObjectUrl(path: string): Promise<string> {
  if (path.startsWith(SUPABASE_PREFIX)) return URL.createObjectURL(await readSupabaseFile(path));
  return URL.createObjectURL(await getBlob(ref(storage, path)));
}

export async function deleteCloudFile(path: string): Promise<void> {
  if (path.startsWith(SUPABASE_PREFIX)) {
    const [institution, id] = parseSupabasePath(path);
    await mediaRequest(institution, id, 'DELETE');
    return;
  }
  await deleteObject(ref(storage, path));
}
