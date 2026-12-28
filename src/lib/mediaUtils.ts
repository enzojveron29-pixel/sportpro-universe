import { setCloudLocalItem } from './cloudLocalWrite';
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
}

const REGISTRY_KEY = 'sportpro_entity_media_registry_v1';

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

  // For larger videos (> 2.2 MB), use ObjectURL so playback is instant without overflowing localStorage
  if (kind === 'video' && file.size > 2.2 * 1024 * 1024) {
    const objectUrl = URL.createObjectURL(file);
    return {
      id,
      name: file.name,
      kind,
      mimeType: file.type || 'video/mp4',
      dataUrl: objectUrl,
      sizeLabel: formatFileSize(file.size),
      createdAtISO: nowISO,
      ephemeral: true,
    };
  }

  let dataUrl = await readAsDataUrl(file);
  if (kind === 'image' && file.size > 350 * 1024) {
    dataUrl = await compressImageDataUrl(dataUrl);
  }

  return {
    id,
    name: file.name,
    kind,
    mimeType: file.type || (kind === 'gif' ? 'image/gif' : kind === 'video' ? 'video/mp4' : 'image/jpeg'),
    dataUrl,
    sizeLabel: formatFileSize(file.size),
    createdAtISO: nowISO,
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
    const raw = localStorage.getItem(REGISTRY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, MediaAttachment[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeRegistry(reg: Record<string, MediaAttachment[]>): void {
  try {
    // Keep up to 120 most recent entries to stay comfortably within localStorage quota
    const entries = Object.entries(reg).slice(-120);
    setCloudLocalItem(REGISTRY_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // fallback: strip ephemeral or oldest entries
    try {
      const entries = Object.entries(reg).slice(-30);
      setCloudLocalItem(REGISTRY_KEY, JSON.stringify(Object.fromEntries(entries)));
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
  if (!entityId || attachments.length === 0) return;
  const reg = readRegistry();
  reg[entityId] = attachments.map((a) =>
    a.ephemeral ? { ...a, dataUrl: '' } : a
  );
  writeRegistry(reg);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sportpro-media-updated', { detail: { entityId } }));
  }
}

export function getModuleItemKey(title: string, createdAt: string): string {
  return `mi_${createdAt.slice(0, 16)}_${title.slice(0, 32)}`;
}
