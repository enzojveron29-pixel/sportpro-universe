import { deleteObject, getBlob, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';

export async function uploadCloudFile(params: {
  institutionId: string;
  area: string;
  file: Blob;
  name: string;
  signal?: AbortSignal;
  onProgress?: (bytes: number, total: number) => void;
}): Promise<string> {
  const { institutionId, area, file, name, signal, onProgress } = params;
  if (!auth.currentUser) throw new Error('Iniciá sesión en Firebase para guardar archivos en la nube.');
  if (!institutionId) throw new Error('Falta la institución del archivo.');
  if (signal?.aborted) throw new Error('Carga cancelada.');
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
  return URL.createObjectURL(await getBlob(ref(storage, path)));
}

export async function deleteCloudFile(path: string): Promise<void> {
  await deleteObject(ref(storage, path));
}
