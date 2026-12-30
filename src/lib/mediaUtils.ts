import { setCloudLocalItem } from './cloudLocalWrite';
import { getCloudState } from './cloudLocalStorage';
import { cloudFileObjectUrl, uploadCloudFile } from './cloudFiles';
import { isCloudDataKey } from './cloudDataKeys';
export type MediaKind = 'image' | 'gif' | 'video';

export interface MediaAttachment {
  id: string;
  name: string;
  kind: MediaKind;
  mimeType: string;
  dataUrl: string;
  sizeLabel: string;
  createdAtISO: string;
  ephemeral?: boolean;
  storagePath?: string;
  localBlobId?: string;
  syncStatus?: 'local-only';
  syncError?: string;
}

const LEGACY_REGISTRY_KEY = 'sportpro_entity_media_registry_v1';
const registryKey = () => {
  const institutionId = getCloudState()?.institutionId;
  return institutionId ? `sportpro_entity_media_v1_${institutionId}` : LEGACY_REGISTRY_KEY;
};
const MEDIA_DB = 'sportpro-media-v1';
const MEDIA_STORE = 'blobs';
const resolvedUrls = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(MEDIA_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(MEDIA_STORE)) request.result.createObjectStore(MEDIA_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('No se pudo abrir el almacenamiento local.'));
  });
}

async function saveLocalBlob(id: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(MEDIA_STORE, 'readwrite');
    tx.objectStore(MEDIA_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('No se pudo guardar el archivo en este dispositivo.'));
    tx.onabort = () => reject(tx.error || new Error('No se pudo guardar el archivo en este dispositivo.'));
  });
  db.close();
}

async function readLocalBlob(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(MEDIA_STORE, 'readonly');
    const request = tx.objectStore(MEDIA_STORE).get(id);
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : null);
    request.onerror = () => reject(request.error || new Error('No se pudo recuperar el archivo local.'));
  });
  db.close();
  return blob;
}

export async function resolveMediaAttachmentUrl(item: MediaAttachment): Promise<string> {
  const cacheKey = item.storagePath || item.localBlobId;
  if (!cacheKey) return item.dataUrl || '';
  const cached = resolvedUrls.get(cacheKey);
  if (cached) return cached;
  const url = item.storagePath
    ? await cloudFileObjectUrl(item.storagePath)
    : await readLocalBlob(item.localBlobId!).then((blob) => blob ? URL.createObjectURL(blob) : '');
  if (url) resolvedUrls.set(cacheKey, url);
  return url;
}

async function persistLocalMedia(file: File, id: string): Promise<string> {
  await saveLocalBlob(id, file);
  return URL.createObjectURL(file);
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return 'Enlace externo';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function detectMediaKind(mimeType: string, name: string): MediaKind {
  const lowerMime = (mimeType || '').toLowerCase();
  const lowerName = (name || '').toLowerCase();
  if (lowerMime === 'image/gif' || lowerName.endsWith('.gif')) return 'gif';
  if (
    lowerMime.startsWith('video/') ||
    /\.(mp4|webm|mov|m4v|ogv|avi)$/i.test(lowerName)
  ) {
    return 'video';
  }
  return 'image';
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

function compressImageDataUrl(rawDataUrl: string, maxDim = 1280): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.width;
      const h = img.height;
      if (w <= maxDim && h <= maxDim) {
        resolve(rawDataUrl);
        return;
      }
      const scale = maxDim / Math.max(w, h);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export async function fileToMediaAttachment(file: File): Promise<MediaAttachment> {
  const kind = detectMediaKind(file.type, file.name);
  const nowISO = new Date().toISOString();
  const id = `med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const cloud = getCloudState();
  if (cloud && !cloud.loading && !cloud.error) {
    try {
      const storagePath = await uploadCloudFile({
        institutionId: cloud.institutionId,
        area: 'media_attachments',
        file,
        name: file.name,
      });
      return {
        id, name: file.name, kind,
        mimeType: file.type || (kind === 'gif' ? 'image/gif' : kind === 'video' ? 'video/mp4' : 'image/jpeg'),
        dataUrl: URL.createObjectURL(file), sizeLabel: formatFileSize(file.size), createdAtISO: nowISO,
        ephemeral: true, storagePath,
      };
    } catch (error) {
      const localBlobId = crypto.randomUUID();
      const dataUrl = await persistLocalMedia(file, localBlobId);
      return {
        id, name: file.name, kind,
        mimeType: file.type || (kind === 'gif' ? 'image/gif' : kind === 'video' ? 'video/mp4' : 'image/jpeg'),
        dataUrl, sizeLabel: formatFileSize(file.size), createdAtISO: nowISO,
        ephemeral: true, localBlobId, syncStatus: 'local-only',
        syncError: error instanceof Error ? error.message : 'No se pudo subir a la nube.',
      };
    }
  }

  if (file.size <= 350 * 1024 && kind !== 'video') {
    return {
      id, name: file.name, kind,
      mimeType: file.type || (kind === 'gif' ? 'image/gif' : 'image/jpeg'),
      dataUrl: await readAsDataUrl(file), sizeLabel: formatFileSize(file.size), createdAtISO: nowISO,
    };
  }
  const localBlobId = crypto.randomUUID();
  const dataUrl = await persistLocalMedia(file, localBlobId);
  return {
    id, name: file.name, kind,
    mimeType: file.type || (kind === 'gif' ? 'image/gif' : kind === 'video' ? 'video/mp4' : 'image/jpeg'),
    dataUrl, sizeLabel: formatFileSize(file.size), createdAtISO: nowISO,
    ephemeral: true, localBlobId, syncStatus: 'local-only', syncError: 'La nube aún no está conectada.',
  };
}

export function urlToMediaAttachment(rawUrl: string, forcedKind?: MediaKind): MediaAttachment | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const cleanName = trimmed.split('/').pop()?.split('?')[0] || 'Archivo multimedia';
  const kind = forcedKind || detectMediaKind('', cleanName);
  return {
    id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    kind,
    mimeType: kind === 'video' ? 'video/mp4' : kind === 'gif' ? 'image/gif' : 'image/jpeg',
    dataUrl: trimmed,
    sizeLabel: 'URL externa',
    createdAtISO: new Date().toISOString(),
  };
}

// Local registry keyed by entityId (e.g., moduleItem.id or event.id) for zero-friction persistence
function readRegistry(): Record<string, MediaAttachment[]> {
  try {
    const key = registryKey();
    let raw = localStorage.getItem(key);
    if (!raw && key !== LEGACY_REGISTRY_KEY) {
      raw = localStorage.getItem(LEGACY_REGISTRY_KEY);
      if (raw) {
        setCloudLocalItem(key, raw);
        localStorage.removeItem(LEGACY_REGISTRY_KEY);
      }
    }
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, MediaAttachment[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeRegistry(reg: Record<string, MediaAttachment[]>): void {
  const key = registryKey();
  try {
    // Keep up to 120 most recent entries to stay comfortably within localStorage quota
    const entries = Object.entries(reg).slice(-120);
    setCloudLocalItem(key, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // fallback: strip ephemeral or oldest entries
    try {
      const entries = Object.entries(reg).slice(-30);
      setCloudLocalItem(key, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // ignore
    }
  }
}

export function getEntityMedia(entityId: string): MediaAttachment[] {
  if (!entityId) return [];
  const reg = readRegistry();
  return Array.isArray(reg[entityId]) ? reg[entityId] : [];
}

export function saveEntityMedia(entityId: string, attachments: MediaAttachment[]): void {
  if (!entityId) return;
  const reg = readRegistry();
  if (attachments.length === 0) delete reg[entityId];
  else reg[entityId] = attachments.map((a) => a.ephemeral ? { ...a, dataUrl: '' } : a);
  writeRegistry(reg);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sportpro-media-updated', { detail: { entityId } }));
  }
}

function migrateMediaReferences(value: unknown, institutionId: string): Promise<boolean> {
  if (!value || typeof value !== 'object') return Promise.resolve(false);
  if (Array.isArray(value)) {
    return Promise.all(value.map((item) => migrateMediaReferences(item, institutionId)))
      .then((changed) => changed.some(Boolean));
  }
  const record = value as Record<string, unknown>;
  const localBlobId = typeof record.localBlobId === 'string' ? record.localBlobId : '';
  const dataUrl = typeof record.dataUrl === 'string' ? record.dataUrl : '';
  const isMedia = typeof record.id === 'string' && typeof record.name === 'string' &&
    ['image', 'gif', 'video'].includes(String(record.kind));
  const legacyBlueprintUrl = typeof record.url === 'string' ? record.url : '';
  const isBlueprint = typeof record.name === 'string' && typeof record.opacity === 'number' &&
    typeof record.scale === 'number' && typeof record.offsetX === 'number' && typeof record.offsetY === 'number';
  const sourceDataUrl = isMedia ? dataUrl : isBlueprint ? legacyBlueprintUrl : '';
  if ((isMedia || isBlueprint) && !record.storagePath && (localBlobId || sourceDataUrl.startsWith('data:'))) {
    return (localBlobId
      ? readLocalBlob(localBlobId)
      : fetch(sourceDataUrl).then((response) => response.blob()))
      .then(async (blob) => {
      if (!blob) return false;
      const storagePath = await uploadCloudFile({
        institutionId, area: 'media_attachments', file: blob,
        name: String(record.name || 'archivo'),
      });
      record.storagePath = storagePath;
      if (isMedia) record.dataUrl = '';
      else record.url = '';
      record.ephemeral = false;
      delete record.syncStatus;
      delete record.syncError;
      return true;
    }).catch(() => false);
  }
  return Promise.all(Object.values(record).map((item) => migrateMediaReferences(item, institutionId)))
    .then((changed) => changed.some(Boolean));
}

export async function migrateLocalMediaReferences(institutionId: string): Promise<void> {
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);
    if (!key || !isCloudDataKey(key, institutionId)) continue;
    const raw = localStorage.getItem(key);
    if (!raw || !raw.includes('localBlobId')) continue;
    try {
      const value: unknown = JSON.parse(raw);
      if (await migrateMediaReferences(value, institutionId)) setCloudLocalItem(key, JSON.stringify(value));
    } catch {
      // Leave the local copy intact so the user can retry synchronization later.
    }
  }
}

export function getModuleItemKey(title: string, createdAt: string): string {
  return `mi_${createdAt.slice(0, 16)}_${title.slice(0, 32)}`;
}
