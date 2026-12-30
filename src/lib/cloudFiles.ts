import { deleteObject, getBlob, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage, getAuthBearerToken } from './firebase';

const SUPABASE_PREFIX = 'supabase://';
const PART_BYTES = 512 * 1024;
const MAX_BYTES = 50 * 1024 * 1024;
let provider: Promise<boolean> | undefined;
let providerCheckedAt = 0;
const cloudObjectUrls = new Map<string, string>();
export function hasSupabaseFiles(forceRefresh = false): Promise<boolean> {
  if (forceRefresh || !provider || Date.now() - providerCheckedAt > 30_000) {
    providerCheckedAt = Date.now();
    provider = fetch('/api/health', { cache: 'no-store' })
    .then(async (r) => r.ok && (await r.json() as { database?: string }).database === 'supabase')
    .catch(() => false);
  }
  return provider;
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
  if (!response.ok) {
    const failure = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(failure.error || `Supabase devolvió un error HTTP ${response.status} al recuperar el archivo.`);
  }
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
  const meta = await mediaRequest(institution, id) as { mime: string; size_bytes?: number | string; parts: number };
  if (!Number.isInteger(meta.parts) || meta.parts < 1 || meta.parts > 100) {
    throw new Error('El video guardado en Supabase tiene metadatos inválidos.');
  }
  // PostgreSQL bigint values are serialized as strings by the server driver.
  // Normalize before comparing so valid cloud videos are not reported as truncated.
  const expectedSize = Number(meta.size_bytes);
  if (!Number.isSafeInteger(expectedSize) || expectedSize < 1 || expectedSize > MAX_BYTES) {
    throw new Error('El video guardado en Supabase tiene un tamaño inválido.');
  }
  const parts: BlobPart[] = [];
  for (let start = 0; start < meta.parts; start += 6) {
    const responses = await Promise.all(Array.from({ length: Math.min(6, meta.parts - start) }, (_, offset) =>
      mediaRequest(institution, `${id}/parts/${start + offset}`) as Promise<{ data: string }>));
    for (const result of responses) {
      if (typeof result.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(result.data)) {
        throw new Error('Falta una parte del video en Supabase. Reintentá abrirlo desde la biblioteca.');
      }
      const binary = atob(result.data);
      parts.push(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    }
  }
  const blob = new Blob(parts, { type: meta.mime || 'video/mp4' });
  if (blob.size !== expectedSize) {
    throw new Error('El video recibido quedó incompleto. Reintentá cargarlo desde la biblioteca.');
  }
  return blob;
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

export async function uploadSharedMediaFile(params: {
  institutionId: string;
  route: 'chat' | 'feed' | 'enrollment' | 'asset';
  file: File;
  signal?: AbortSignal;
  onProgress?: (bytes: number, total: number) => void;
}): Promise<string> {
  const { institutionId, route, file, signal, onProgress } = params;
  if (!institutionId) throw new Error('Falta la institución del archivo.');
  const maxBytes = route === 'asset' ? MAX_BYTES : 15 * 1024 * 1024;
  if (file.size < 1 || file.size > maxBytes) throw new Error(`El archivo debe pesar hasta ${Math.round(maxBytes / 1024 / 1024)} MB.`);
  const token = await getAuthBearerToken();
  if (!token) throw new Error('Iniciá sesión para guardar archivos compartidos.');
  const id = crypto.randomUUID();
  const parts = Math.ceil(file.size / PART_BYTES);
  const endpoint = `/api/shared-media/${encodeURIComponent(institutionId)}/${id}`;
  try {
    for (let part = 0; part < parts; part++) {
      if (signal?.aborted) throw new Error('Carga cancelada.');
      const response = await fetch(`${endpoint}/parts/${part}`, {
        method: 'POST', signal, credentials: 'same-origin', cache: 'no-store',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' },
        body: file.slice(part * PART_BYTES, Math.min(file.size, (part + 1) * PART_BYTES)),
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(failure.error || `No se pudo guardar una parte del archivo (HTTP ${response.status}).`);
      }
      onProgress?.(Math.min((part + 1) * PART_BYTES, file.size), file.size);
    }
    const response = await fetch(`${endpoint}/complete`, {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ route, name: file.name, mime: file.type || 'application/octet-stream', size: file.size, parts }),
    });
    const data = await response.json().catch(() => ({})) as { url?: string; error?: string };
    if (!response.ok || !data.url) throw new Error(data.error || `No se pudo completar la carga (HTTP ${response.status}).`);
    onProgress?.(file.size, file.size);
    return data.url;
  } catch (error) {
    void fetch(endpoint, {
      method: 'DELETE', credentials: 'same-origin', cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => undefined);
    throw error;
  }
}

// The object URL exists only in this browser session; persist the storage path instead.
export async function cloudFileObjectUrl(path: string): Promise<string> {
  const cached = cloudObjectUrls.get(path);
  if (cached) return cached;
  const blob = path.startsWith(SUPABASE_PREFIX)
    ? await readSupabaseFile(path)
    : await getBlob(ref(storage, path));
  const url = URL.createObjectURL(blob);
  cloudObjectUrls.set(path, url);
  return url;
}

export async function deleteCloudFile(path: string): Promise<void> {
  if (path.startsWith(SUPABASE_PREFIX)) {
    const [institution, id] = parseSupabasePath(path);
    await mediaRequest(institution, id, 'DELETE');
    return;
  }
  await deleteObject(ref(storage, path));
}
