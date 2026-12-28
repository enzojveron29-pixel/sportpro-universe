import { setCloudLocalItem } from './cloudLocalWrite';
import { cloudFileObjectUrl, deleteCloudFile, hasSupabaseFiles, uploadCloudFile } from './cloudFiles';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from './firebase';

export type PlanningMediaType = 'image' | 'video' | 'gif' | 'pdf';

export interface PlanningMediaAsset {
  id: string;
  institutionId: string;
  title: string;
  description: string;
  fileName: string;
  mediaType: PlanningMediaType;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  downloadUrl: string;
  folderId: string;
  sport: string;
  category: string;
  tags: string[];
  relatedExerciseIds: string[];
  relatedSessionIds: string[];
  relatedPlanIds: string[];
  uploadedByUid: string;
  uploadedByName: string;
  status: 'active' | 'archived';
  isFavorite?: boolean;
  createdAtISO: string;
  updatedAtISO: string;
  localOnly?: boolean;
}

export interface MediaFolder {
  id: string;
  institutionId: string;
  name: string;
  color: string;
  createdAtISO: string;
}

export interface UploadTaskProgress {
  localId: string;
  fileName: string;
  mediaType: PlanningMediaType;
  sizeBytes: number;
  progressPct: number;
  status: 'uploading' | 'completed' | 'error' | 'cancelled';
  errorMessage?: string;
  assetId?: string;
}

export const ALLOWED_MEDIA_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'mp4',
  'mov',
  'webm',
  'gif',
  'pdf',
] as const;

export const ALLOWED_MEDIA_MIME_PREFIXES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'application/pdf',
];

export const DEFAULT_MAX_MEDIA_MB = 50;
export const HARD_LIMIT_MEDIA_MB = 200;

export function detectMediaTypeFromFile(file: File): PlanningMediaType | null {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const mime = (file.type || '').toLowerCase();

  if (ext === 'gif' || mime === 'image/gif') return 'gif';
  if (['jpg', 'jpeg', 'png', 'webp'].includes(ext) || ['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
    return 'image';
  }
  if (['mp4', 'mov', 'webm'].includes(ext) || ['video/mp4', 'video/quicktime', 'video/webm'].includes(mime)) {
    return 'video';
  }
  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
  return null;
}

export function validateMediaFile(
  file: File,
  maxSizeMB = DEFAULT_MAX_MEDIA_MB
): { valid: true; mediaType: PlanningMediaType } | { valid: false; reason: string } {
  const mediaType = detectMediaTypeFromFile(file);
  if (!mediaType) {
    return {
      valid: false,
      reason: `Formato no compatible (${file.name}). Permitidos: JPG, JPEG, PNG, WEBP, GIF, MP4, MOV, WEBM y PDF.`,
    };
  }
  const effectiveMax = Math.min(HARD_LIMIT_MEDIA_MB, Math.max(1, maxSizeMB));
  const maxBytes = effectiveMax * 1024 * 1024;
  if (file.size <= 0) {
    return { valid: false, reason: `El archivo "${file.name}" está vacío.` };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      reason: `El archivo "${file.name}" (${formatBytes(file.size)}) supera el límite configurado de ${effectiveMax} MB.`,
    };
  }
  return { valid: true, mediaType };
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// IndexedDB local binary fallback (never store binaries in Firestore or localStorage)
const IDB_NAME = 'sportpro_planning_media_blobs_v1';
const IDB_STORE = 'media_blobs';
const blobUrlCache = new Map<string, string>();

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const dbRef = req.result;
      if (!dbRef.objectStoreNames.contains(IDB_STORE)) {
        dbRef.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveLocalBlob(assetId: string, blob: Blob): Promise<void> {
  try {
    const dbRef = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = dbRef.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(blob, assetId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore IndexedDB unavailable
  }
}

async function getLocalBlob(assetId: string): Promise<Blob | null> {
  try {
    const dbRef = await openBlobDb();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = dbRef.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(assetId);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function deleteLocalBlob(assetId: string): Promise<void> {
  const cached = blobUrlCache.get(assetId);
  if (cached) {
    URL.revokeObjectURL(cached);
    blobUrlCache.delete(assetId);
  }
  try {
    const dbRef = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = dbRef.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(assetId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function resolveMediaPreviewUrl(asset: PlanningMediaAsset): Promise<string> {
  if (asset.downloadUrl.startsWith('supabase://')) {
    const cached = blobUrlCache.get(asset.id);
    if (cached) return cached;
    const url = await cloudFileObjectUrl(asset.downloadUrl);
    blobUrlCache.set(asset.id, url);
    return url;
  }
  if (asset.downloadUrl && asset.downloadUrl.startsWith('https://')) {
    return asset.downloadUrl;
  }
  const existing = blobUrlCache.get(asset.id);
  if (existing) return existing;
  const blob = await getLocalBlob(asset.id);
  if (blob) {
    const url = URL.createObjectURL(blob);
    blobUrlCache.set(asset.id, url);
    return url;
  }
  return asset.downloadUrl;
}

export function loadLocalMediaAssets(institutionId: string): PlanningMediaAsset[] {
  const key = `sportpro_planning_media_v1_${institutionId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as PlanningMediaAsset[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveLocalMediaAssets(institutionId: string, assets: PlanningMediaAsset[]): void {
  const key = `sportpro_planning_media_v1_${institutionId}`;
  try {
    setCloudLocalItem(key, JSON.stringify(assets));
  } catch {
    // ignore
  }
}

export function buildDefaultMediaFolders(institutionId: string): MediaFolder[] {
  const now = new Date().toISOString();
  return [
    { id: 'folder_general', institutionId, name: 'General', color: '#64748b', createdAtISO: now },
    { id: 'folder_exercises', institutionId, name: 'Demostración Ejercicios', color: '#C83246', createdAtISO: now },
    { id: 'folder_tactics', institutionId, name: 'Táctica & Pizarra', color: '#3B7DDD', createdAtISO: now },
    { id: 'folder_docs', institutionId, name: 'Protocolos & PDFs', color: '#2E8B6D', createdAtISO: now },
  ];
}

export function loadMediaFolders(institutionId: string): MediaFolder[] {
  const key = `sportpro_planning_media_folders_v1_${institutionId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as MediaFolder[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return buildDefaultMediaFolders(institutionId);
}

export function saveMediaFolders(institutionId: string, folders: MediaFolder[]): void {
  const key = `sportpro_planning_media_folders_v1_${institutionId}`;
  try {
    setCloudLocalItem(key, JSON.stringify(folders));
  } catch {
    // ignore
  }
}

const activeUploadTasks = new Map<string, UploadTask>();
const cancelledLocalUploads = new Set<string>();

export function cancelMediaUpload(localId: string): void {
  cancelledLocalUploads.add(localId);
  const task = activeUploadTasks.get(localId);
  if (task) {
    try {
      task.cancel();
    } catch {
      // ignore
    }
    activeUploadTasks.delete(localId);
  }
}

export interface UploadMediaParams {
  localId: string;
  file: File;
  institutionId: string;
  title: string;
  description: string;
  folderId: string;
  sport: string;
  category: string;
  tags: string[];
  relatedExerciseIds?: string[];
  relatedSessionIds?: string[];
  relatedPlanIds?: string[];
  uploadedByName: string;
  maxFileSizeMB?: number;
  onProgress: (pct: number) => void;
}

export async function uploadPlanningMediaAsset(
  params: UploadMediaParams
): Promise<PlanningMediaAsset> {
  const {
    localId,
    file,
    institutionId,
    title,
    description,
    folderId,
    sport,
    category,
    tags,
    relatedExerciseIds = [],
    relatedSessionIds = [],
    relatedPlanIds = [],
    uploadedByName,
    maxFileSizeMB = DEFAULT_MAX_MEDIA_MB,
    onProgress,
  } = params;

  cancelledLocalUploads.delete(localId);
  const validation = validateMediaFile(file, maxFileSizeMB);
  if (validation.valid === false) {
    throw new Error(validation.reason);
  }

  const assetId = `med_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const storagePath = `institutions/${institutionId}/planning_media/${assetId}_${safeFileName}`;
  const nowISO = new Date().toISOString();

  // Save binary locally in IndexedDB as immediate fast cache/offline mirror
  await saveLocalBlob(assetId, file);

  if (await hasSupabaseFiles()) {
    const cloudPath = await uploadCloudFile({ institutionId, area: 'planning_media', file, name: file.name,
      onProgress: (bytes, total) => onProgress(Math.round(bytes * 100 / total)) });
    if (cancelledLocalUploads.has(localId)) {
      await deleteCloudFile(cloudPath);
      await deleteLocalBlob(assetId);
      throw new Error('Subida cancelada por el usuario.');
    }
    return {
      id: assetId, institutionId, title: (title || file.name).slice(0, 160),
      description: (description || '').slice(0, 800), fileName: file.name.slice(0, 180),
      mediaType: validation.mediaType, mimeType: file.type || 'application/octet-stream', sizeBytes: file.size,
      storagePath: cloudPath, downloadUrl: cloudPath, folderId: folderId || 'folder_general',
      sport: sport || 'Multi-deporte', category: category || 'General', tags: tags.slice(0, 20),
      relatedExerciseIds: relatedExerciseIds.slice(0, 20), relatedSessionIds: relatedSessionIds.slice(0, 20),
      relatedPlanIds: relatedPlanIds.slice(0, 20), uploadedByUid: auth.currentUser?.uid || 'member',
      uploadedByName: uploadedByName || auth.currentUser?.displayName || 'Staff', status: 'active', isFavorite: false,
      createdAtISO: nowISO, updatedAtISO: nowISO, localOnly: false,
    };
  }

  const isVerifiedFirebase = Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);

  if (isVerifiedFirebase && auth.currentUser) {
    const storageRef = ref(storage, storagePath);
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type || undefined,
    });
    activeUploadTasks.set(localId, uploadTask);

    const downloadUrl = await new Promise<string>((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const pct = snapshot.totalBytes
            ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
            : 15;
          onProgress(pct);
        },
        (error) => {
          activeUploadTasks.delete(localId);
          reject(error);
        },
        async () => {
          activeUploadTasks.delete(localId);
          try {
            const url = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(url);
          } catch (err) {
            reject(err);
          }
        }
      );
    });

    if (cancelledLocalUploads.has(localId)) {
      throw new Error('Subida cancelada por el usuario.');
    }

    const asset: PlanningMediaAsset = {
      id: assetId,
      institutionId,
      title: (title || file.name).slice(0, 160),
      description: (description || '').slice(0, 800),
      fileName: file.name.slice(0, 180),
      mediaType: validation.mediaType,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      storagePath,
      downloadUrl,
      folderId: folderId || 'folder_general',
      sport: sport || 'Multi-deporte',
      category: category || 'General',
      tags: tags.slice(0, 20),
      relatedExerciseIds: relatedExerciseIds.slice(0, 20),
      relatedSessionIds: relatedSessionIds.slice(0, 20),
      relatedPlanIds: relatedPlanIds.slice(0, 20),
      uploadedByUid: auth.currentUser.uid,
      uploadedByName: uploadedByName || auth.currentUser.displayName || 'Staff',
      status: 'active',
      isFavorite: false,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      localOnly: false,
    };

    const docPath = `institutions/${institutionId}/planning_media/${assetId}`;
    try {
      await setDoc(doc(db, 'institutions', institutionId, 'planning_media', assetId), {
        id: asset.id,
        institutionId: asset.institutionId,
        title: asset.title,
        description: asset.description,
        fileName: asset.fileName,
        mediaType: asset.mediaType,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        storagePath: asset.storagePath,
        downloadUrl: asset.downloadUrl,
        folderId: asset.folderId,
        sport: asset.sport,
        category: asset.category,
        tags: asset.tags,
        relatedExerciseIds: asset.relatedExerciseIds,
        relatedSessionIds: asset.relatedSessionIds,
        relatedPlanIds: asset.relatedPlanIds,
        uploadedByUid: asset.uploadedByUid,
        uploadedByName: asset.uploadedByName,
        status: asset.status,
        isFavorite: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    }

    onProgress(100);
    return asset;
  }

  // Local IndexedDB-backed preview workflow when in demo / non-verified auth session
  for (const step of [25, 60, 90]) {
    if (cancelledLocalUploads.has(localId)) {
      await deleteLocalBlob(assetId);
      throw new Error('Subida cancelada por el usuario.');
    }
    onProgress(step);
    await new Promise((r) => setTimeout(r, 90));
  }

  const previewUrl = await resolveMediaPreviewUrl({
    id: assetId,
    institutionId,
    title,
    description,
    fileName: file.name,
    mediaType: validation.mediaType,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    storagePath,
    downloadUrl: `idb://${assetId}`,
    folderId,
    sport,
    category,
    tags,
    relatedExerciseIds,
    relatedSessionIds,
    relatedPlanIds,
    uploadedByUid: 'local_staff',
    uploadedByName,
    status: 'active',
    createdAtISO: nowISO,
    updatedAtISO: nowISO,
    localOnly: true,
  });
  blobUrlCache.set(assetId, previewUrl);
  onProgress(100);

  return {
    id: assetId,
    institutionId,
    title: (title || file.name).slice(0, 160),
    description: (description || '').slice(0, 800),
    fileName: file.name.slice(0, 180),
    mediaType: validation.mediaType,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    storagePath,
    downloadUrl: `idb://${assetId}`,
    folderId: folderId || 'folder_general',
    sport: sport || 'Multi-deporte',
    category: category || 'General',
    tags: tags.slice(0, 20),
    relatedExerciseIds: relatedExerciseIds.slice(0, 20),
    relatedSessionIds: relatedSessionIds.slice(0, 20),
    relatedPlanIds: relatedPlanIds.slice(0, 20),
    uploadedByUid: 'local_staff',
    uploadedByName: uploadedByName || 'Cuerpo Técnico',
    status: 'active',
    isFavorite: false,
    createdAtISO: nowISO,
    updatedAtISO: nowISO,
    localOnly: true,
  };
}

export async function updatePlanningMediaMetadata(
  institutionId: string,
  assetId: string,
  patch: Partial<
    Pick<
      PlanningMediaAsset,
      | 'description'
      | 'folderId'
      | 'sport'
      | 'category'
      | 'tags'
      | 'relatedExerciseIds'
      | 'relatedSessionIds'
      | 'relatedPlanIds'
      | 'status'
      | 'isFavorite'
    >
  >
): Promise<void> {
  if (await hasSupabaseFiles()) return; // The caller saves the local store through Supabase.
  const isVerifiedFirebase = Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
  if (!isVerifiedFirebase) return;

  const docPath = `institutions/${institutionId}/planning_media/${assetId}`;
  try {
    await updateDoc(doc(db, 'institutions', institutionId, 'planning_media', assetId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }
}

export async function deletePlanningMediaAsset(
  institutionId: string,
  asset: PlanningMediaAsset
): Promise<void> {
  await deleteLocalBlob(asset.id);
  if (asset.storagePath.startsWith('supabase://')) { await deleteCloudFile(asset.storagePath); return; }
  const isVerifiedFirebase = Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
  if (!isVerifiedFirebase || asset.localOnly) return;

  if (asset.storagePath && asset.downloadUrl.startsWith('https://')) {
    try {
      await deleteObject(ref(storage, asset.storagePath));
    } catch {
      // ignore if already deleted from Storage
    }
  }

  const docPath = `institutions/${institutionId}/planning_media/${asset.id}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'planning_media', asset.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

export function subscribePlanningMedia(
  institutionId: string,
  onAssets: (assets: PlanningMediaAsset[]) => void
): () => void {
  let stopped = false;
  let unsubscribe = () => {};
  void hasSupabaseFiles().then((enabled) => {
    if (!stopped && !enabled) unsubscribe = subscribeLegacyPlanningMedia(institutionId, onAssets);
  });
  return () => { stopped = true; unsubscribe(); };
}

function subscribeLegacyPlanningMedia(
  institutionId: string,
  onAssets: (assets: PlanningMediaAsset[]) => void
): () => void {
  const isVerifiedFirebase = Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
  if (!isVerifiedFirebase || !institutionId) {
    return () => {};
  }

  const colRef = collection(db, 'institutions', institutionId, 'planning_media');
  const q = query(colRef, orderBy('createdAt', 'desc'), limit(250));
  const path = `institutions/${institutionId}/planning_media`;

  return onSnapshot(
    q,
    (snap) => {
      const items: PlanningMediaAsset[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          institutionId: String(data.institutionId || institutionId),
          title: String(data.title || 'Archivo'),
          description: String(data.description || ''),
          fileName: String(data.fileName || 'archivo'),
          mediaType: (data.mediaType as PlanningMediaType) || 'image',
          mimeType: String(data.mimeType || 'application/octet-stream'),
          sizeBytes: Number(data.sizeBytes || 0),
          storagePath: String(data.storagePath || ''),
          downloadUrl: String(data.downloadUrl || ''),
          folderId: String(data.folderId || 'folder_general'),
          sport: String(data.sport || 'Multi-deporte'),
          category: String(data.category || 'General'),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          relatedExerciseIds: Array.isArray(data.relatedExerciseIds)
            ? data.relatedExerciseIds.map(String)
            : [],
          relatedSessionIds: Array.isArray(data.relatedSessionIds)
            ? data.relatedSessionIds.map(String)
            : [],
          relatedPlanIds: Array.isArray(data.relatedPlanIds)
            ? data.relatedPlanIds.map(String)
            : [],
          uploadedByUid: String(data.uploadedByUid || ''),
          uploadedByName: String(data.uploadedByName || 'Staff'),
          status: data.status === 'archived' ? 'archived' : 'active',
          isFavorite: Boolean(data.isFavorite),
          createdAtISO:
            data.createdAt && typeof (data.createdAt as { toDate?: () => Date }).toDate === 'function'
              ? (data.createdAt as { toDate: () => Date }).toDate().toISOString()
              : new Date().toISOString(),
          updatedAtISO:
            data.updatedAt && typeof (data.updatedAt as { toDate?: () => Date }).toDate === 'function'
              ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
              : new Date().toISOString(),
          localOnly: false,
        };
      });
      onAssets(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
