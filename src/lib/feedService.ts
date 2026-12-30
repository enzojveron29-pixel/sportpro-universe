import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  FeedAudienceSegment,
  FeedMediaItem,
  FeedPost,
  FeedPostBackground,
  FeedReactionType,
  FeedStory,
  FeedUserPrefs,
} from '../types/sportpro';
import { auth, db, getAuthBearerToken, storage } from './firebase';
import { hasSupabaseFiles, uploadSharedMediaFile } from './cloudFiles';

export const FEED_MAX_FILE_BYTES = 15 * 1024 * 1024;

export const FEED_SEGMENTS: FeedAudienceSegment[] = [
  'Todos',
  'Staff Técnico',
  'Plantel Superior',
  'Juveniles',
  'Familias',
  'Socios',
];

export const FEED_REACTIONS: Array<{
  key: FeedReactionType;
  emoji: string;
  label: string;
  textClass: string;
  bgClass: string;
}> = [
  {
    key: 'like',
    emoji: '👍',
    label: 'Me gusta',
    textClass: 'text-[#1877F2] dark:text-sky-400',
    bgClass: 'bg-[#1877F2]',
  },
  {
    key: 'love',
    emoji: '❤️',
    label: 'Me encanta',
    textClass: 'text-rose-500',
    bgClass: 'bg-rose-500',
  },
  {
    key: 'celebrate',
    emoji: '👏',
    label: 'Celebro',
    textClass: 'text-emerald-500',
    bgClass: 'bg-emerald-500',
  },
  {
    key: 'wow',
    emoji: '😮',
    label: 'Sorpresa',
    textClass: 'text-amber-500',
    bgClass: 'bg-amber-500',
  },
  {
    key: 'fire',
    emoji: '🔥',
    label: 'Vamos club',
    textClass: 'text-orange-500',
    bgClass: 'bg-orange-500',
  },
];

export const FEED_BACKGROUNDS: Array<{
  key: FeedPostBackground;
  label: string;
  cardClass: string;
  swatchClass: string;
}> = [
  {
    key: 'none',
    label: 'Estándar',
    cardClass: '',
    swatchClass: 'bg-slate-200 dark:bg-slate-700',
  },
  {
    key: 'sky',
    label: 'Azul Club',
    cardClass: 'bg-gradient-to-br from-[#1877F2] via-sky-600 to-indigo-700 text-white',
    swatchClass: 'bg-gradient-to-br from-[#1877F2] to-indigo-700',
  },
  {
    key: 'emerald',
    label: 'Campo',
    cardClass: 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white',
    swatchClass: 'bg-gradient-to-br from-emerald-500 to-teal-700',
  },
  {
    key: 'amber',
    label: 'Energía',
    cardClass: 'bg-gradient-to-br from-amber-500 via-orange-600 to-rose-600 text-white',
    swatchClass: 'bg-gradient-to-br from-amber-500 to-rose-600',
  },
  {
    key: 'rose',
    label: 'Urgencia',
    cardClass: 'bg-gradient-to-br from-rose-600 via-red-600 to-pink-700 text-white',
    swatchClass: 'bg-gradient-to-br from-rose-600 to-pink-700',
  },
  {
    key: 'slate',
    label: 'Nocturno',
    cardClass: 'bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 text-white',
    swatchClass: 'bg-gradient-to-br from-slate-800 to-indigo-950',
  },
];

export const STORY_GRADIENTS = [
  'from-sky-600 to-indigo-800',
  'from-emerald-600 to-teal-800',
  'from-rose-600 via-red-600 to-amber-600',
  'from-violet-600 to-fuchsia-800',
  'from-slate-800 to-sky-900',
];

const ALLOWED_EXT_BY_KIND: Record<'image' | 'video' | 'document', string[]> = {
  image: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  video: ['.mp4', '.webm'],
  document: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv'],
};

const BLOCKED_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.svg',
  '.js',
  '.mjs',
  '.cjs',
  '.exe',
  '.sh',
  '.bat',
  '.cmd',
  '.php',
  '.ps1',
]);

export function canStaffPublishOfficial(role: string): boolean {
  return [
    'Superadmin',
    'Presidente',
    'Administrador',
    'Dueño de Gimnasio',
    'Profesor',
    'Entrenador',
    'Director Técnico (DT)',
    'Preparador Físico',
    'Nutricionista',
    'Fisioterapeuta',
  ].includes(role);
}

export function canEditOrDeletePost(post: FeedPost, uid: string, role: string): boolean {
  if (post.authorUid === uid) return true;
  return canStaffPublishOfficial(role);
}

export function getUserReaction(post: FeedPost, uid: string): FeedReactionType | null {
  for (const r of FEED_REACTIONS) {
    if (post.reactions[r.key]?.includes(uid)) return r.key;
  }
  return null;
}

export function getTotalReactionsCount(reactions: Record<FeedReactionType, string[]>): number {
  return FEED_REACTIONS.reduce((acc, r) => acc + (reactions[r.key]?.length ?? 0), 0);
}

export function getTopReactionTypes(reactions: Record<FeedReactionType, string[]>): FeedReactionType[] {
  return FEED_REACTIONS.filter((r) => (reactions[r.key]?.length ?? 0) > 0)
    .sort((a, b) => (reactions[b.key]?.length ?? 0) - (reactions[a.key]?.length ?? 0))
    .slice(0, 3)
    .map((r) => r.key);
}

export function formatRelativeFeedTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Recién';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Justo ahora';
  if (diffSec < 3600) return `Hace ${Math.floor(diffSec / 60)} min`;
  if (diffSec < 86400) return `Hace ${Math.floor(diffSec / 3600)} h`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  return new Date(ts).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
}

export function formatBytesCompact(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateFeedFile(
  file: File
): { valid: true; kind: 'image' | 'video' | 'document'; mimeType: string } | { valid: false; error: string } {
  const name = (file.name || 'archivo').toLowerCase();
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? name.slice(dotIdx) : '';
  if (BLOCKED_EXTENSIONS.has(ext)) {
    return { valid: false, error: `Extensión bloqueada por seguridad (${ext}).` };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'El archivo seleccionado está vacío.' };
  }
  if (file.size > FEED_MAX_FILE_BYTES) {
    return { valid: false, error: 'El archivo supera el límite permitido de 15 MB.' };
  }

  const mime = (file.type || '').split(';')[0].trim().toLowerCase();
  let kind: 'image' | 'video' | 'document' | null = null;
  if (mime.startsWith('image/') && (!ext || ALLOWED_EXT_BY_KIND.image.includes(ext))) {
    kind = 'image';
  } else if (mime.startsWith('video/') && (!ext || ALLOWED_EXT_BY_KIND.video.includes(ext))) {
    kind = 'video';
  } else if (
    ALLOWED_EXT_BY_KIND.document.includes(ext) ||
    mime === 'application/pdf' ||
    mime === 'application/msword' ||
    mime.includes('officedocument') ||
    mime === 'application/vnd.ms-excel' ||
    mime === 'text/plain' ||
    mime === 'text/csv'
  ) {
    kind = 'document';
  } else if (ALLOWED_EXT_BY_KIND.image.includes(ext)) {
    kind = 'image';
  } else if (ALLOWED_EXT_BY_KIND.video.includes(ext)) {
    kind = 'video';
  }

  if (!kind) {
    return {
      valid: false,
      error: 'Formato no compatible. Usá fotos (JPG/PNG/WEBP/GIF), videos (MP4/WEBM) o documentos (PDF, Word, Excel, CSV).',
    };
  }

  const fallbackMime =
    kind === 'image' ? 'image/png' : kind === 'video' ? 'video/mp4' : 'application/pdf';
  return { valid: true, kind, mimeType: mime || fallbackMime };
}

export interface FeedUploadController {
  promise: Promise<FeedMediaItem>;
  cancel: () => void;
}

export function uploadFeedFileWithProgress(
  institutionId: string,
  file: File,
  onProgress: (percent: number) => void
): FeedUploadController {
  const validation = validateFeedFile(file);
  if (!validation.valid) {
    return {
      promise: Promise.reject(new Error(validation.error)),
      cancel: () => {},
    };
  }

  const { kind, mimeType } = validation;
  const mediaId = `med_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const controller = new AbortController();
  let cancelled = false;
  let activeCancel: () => void = () => { cancelled = true; controller.abort(); };

  const runServerXhr = (): { promise: Promise<FeedMediaItem>; abort: () => void } => {
    let xhr: XMLHttpRequest | null = null;
    let cancelled = false;
    const promise = new Promise<FeedMediaItem>((resolve, reject) => {
      xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/feed/upload');
      xhr.setRequestHeader('x-institution-id', institutionId);
      xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name));
      xhr.setRequestHeader('x-mime-type', mimeType);
      xhr.setRequestHeader('Content-Type', mimeType);

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
        }
      };

      xhr.onload = () => {
        if (xhr && xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText) as {
              url: string;
              name: string;
              mimeType: string;
              sizeBytes: number;
            };
            onProgress(100);
            resolve({
              id: mediaId,
              kind,
              url: parsed.url,
              name: parsed.name || file.name,
              mimeType: parsed.mimeType || mimeType,
              sizeBytes: parsed.sizeBytes ?? file.size,
            });
          } catch {
            reject(new Error('Respuesta inválida del servidor multimedia.'));
          }
        } else {
          try {
            const errBody = JSON.parse(xhr?.responseText || '{}') as { error?: string };
            reject(new Error(errBody.error || `Error subiendo archivo (${xhr?.status}).`));
          } catch {
            reject(new Error(`Error subiendo archivo (${xhr?.status}).`));
          }
        }
      };
      xhr.onerror = () => reject(new Error('Error de red durante la subida.'));
      xhr.onabort = () => reject(new Error('Subida cancelada por el usuario.'));
      void getAuthBearerToken().then((token) => {
        if (cancelled) return;
        if (token) xhr?.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr?.send(file);
      }).catch(() => reject(new Error('No se pudo validar la sesión para subir el medio.')));
    });
    return { promise, abort: () => { cancelled = true; xhr?.abort(); } };
  };

  const uploadLegacy = (): Promise<FeedMediaItem> => {
  const fbUser = auth.currentUser;
  if (fbUser && fbUser.emailVerified) {
    const safeName = file.name.replace(/[/\\?%*:|"<>]/g, '_').slice(0, 120);
    const storagePath = `institutions/${institutionId}/feed_media/${Date.now()}_${safeName}`;
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, file, { contentType: mimeType });
    let legacyCancelled = false;
    let fallbackAbort: (() => void) | null = null;

    activeCancel = () => {
      cancelled = true;
      legacyCancelled = true;
      try {
        task.cancel();
      } catch {
        // ignore
      }
      fallbackAbort?.();
    };

    const promise = new Promise<FeedMediaItem>((resolve, reject) => {
      task.on(
        'state_changed',
        (snap) => {
          if (snap.totalBytes > 0) {
            onProgress(Math.min(99, Math.round((snap.bytesTransferred / snap.totalBytes) * 100)));
          }
        },
        () => {
          if (legacyCancelled) {
            reject(new Error('Subida cancelada por el usuario.'));
            return;
          }
          const xhrHandle = runServerXhr();
          fallbackAbort = xhrHandle.abort;
          xhrHandle.promise.then(resolve).catch(reject);
        },
        () => {
          getDownloadURL(task.snapshot.ref)
            .then((url) => {
              onProgress(100);
              resolve({
                id: mediaId,
                kind,
                url,
                name: file.name,
                mimeType,
                sizeBytes: file.size,
              });
            })
            .catch(() => {
              const xhrHandle = runServerXhr();
              fallbackAbort = xhrHandle.abort;
              xhrHandle.promise.then(resolve).catch(reject);
            });
        }
      );
    });

    return promise;
  }

  const xhrHandle = runServerXhr();
  activeCancel = xhrHandle.abort;
  return xhrHandle.promise;
  };

  const promise = hasSupabaseFiles().then((useCloud) => {
    if (cancelled) throw new Error('Subida cancelada por el usuario.');
    if (!useCloud) return uploadLegacy();
    return uploadSharedMediaFile({
      institutionId,
      route: 'feed',
      file,
      signal: controller.signal,
      onProgress: (bytes, total) => onProgress(Math.min(99, Math.round((bytes / total) * 100))),
    }).then((url) => ({ id: mediaId, kind, url, name: file.name, mimeType, sizeBytes: file.size }));
  });
  return { promise, cancel: () => activeCancel() };
}

// ============================================================================
// REST + WebSocket API Client
// ============================================================================
export async function syncFeedFromBackend(
  institutionId: string,
  uid: string,
  role: string
): Promise<{ posts: FeedPost[]; stories: FeedStory[]; prefs: FeedUserPrefs } | null> {
  try {
    const res = await fetch(
      `/api/feed/sync/${encodeURIComponent(institutionId)}?uid=${encodeURIComponent(uid)}&role=${encodeURIComponent(role)}`
    );
    if (!res.ok) return null;
    return (await res.json()) as { posts: FeedPost[]; stories: FeedStory[]; prefs: FeedUserPrefs };
  } catch {
    return null;
  }
}

export async function upsertFeedPostApi(
  payload: Partial<FeedPost> & { institutionId: string; actorUid: string; actorRole: string }
): Promise<FeedPost | null> {
  const res = await fetch('/api/feed/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'No se pudo publicar la noticia.');
  }
  const data = (await res.json()) as { post: FeedPost };
  return data.post;
}

export async function deleteFeedPostApi(
  postId: string,
  institutionId: string,
  actorUid: string,
  actorRole: string
): Promise<void> {
  const res = await fetch(
    `/api/feed/posts/${encodeURIComponent(postId)}?institutionId=${encodeURIComponent(institutionId)}&actorUid=${encodeURIComponent(actorUid)}&actorRole=${encodeURIComponent(actorRole)}`,
    { method: 'DELETE' }
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'No se pudo eliminar la publicación.');
  }
}

export async function interactFeedPostApi(
  postId: string,
  payload: {
    institutionId: string;
    actorUid: string;
    actorName: string;
    actorRole: string;
    actorAvatarUrl?: string;
    action:
      | 'react'
      | 'comment'
      | 'like_comment'
      | 'delete_comment'
      | 'vote_poll'
      | 'rsvp_event'
      | 'acknowledge_read'
      | 'toggle_pin'
      | 'share';
    reaction?: FeedReactionType;
    text?: string;
    commentId?: string;
    replyToCommentId?: string;
    replyToAuthorName?: string;
    optionId?: string;
    rsvpStatus?: 'going' | 'interested';
  }
): Promise<FeedPost | null> {
  try {
    const res = await fetch(`/api/feed/posts/${encodeURIComponent(postId)}/interact`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { post: FeedPost };
    return data.post;
  } catch {
    return null;
  }
}

export async function createFeedStoryApi(payload: Partial<FeedStory>): Promise<FeedStory | null> {
  const res = await fetch('/api/feed/stories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'No se pudo publicar la historia.');
  }
  const data = (await res.json()) as { story: FeedStory };
  return data.story;
}

export async function interactFeedStoryApi(
  storyId: string,
  institutionId: string,
  actorUid: string,
  action: 'view' | 'react'
): Promise<FeedStory | null> {
  try {
    const res = await fetch(`/api/feed/stories/${encodeURIComponent(storyId)}/interact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, actorUid, action }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { story: FeedStory };
    return data.story;
  } catch {
    return null;
  }
}

export async function deleteFeedStoryApi(
  storyId: string,
  institutionId: string,
  actorUid: string,
  actorRole: string
): Promise<void> {
  await fetch(
    `/api/feed/stories/${encodeURIComponent(storyId)}?institutionId=${encodeURIComponent(institutionId)}&actorUid=${encodeURIComponent(actorUid)}&actorRole=${encodeURIComponent(actorRole)}`,
    { method: 'DELETE' }
  );
}

export async function saveFeedPrefsApi(
  institutionId: string,
  actorUid: string,
  prefs: Partial<FeedUserPrefs>
): Promise<void> {
  try {
    await fetch('/api/feed/prefs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, actorUid, prefs }),
    });
  } catch {
    // Non-blocking
  }
}

// ============================================================================
// Firestore Realtime Sync (Verified Firebase Accounts)
// ============================================================================
function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function subscribeFirestoreFeedPosts(
  institutionId: string,
  onData: (posts: FeedPost[]) => void
): () => void {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return () => {};

  const q = query(
    collection(db, 'institutions', institutionId, 'feed_posts'),
    orderBy('createdAt', 'desc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: FeedPost[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          ...(raw as Omit<FeedPost, 'createdAt' | 'updatedAt'>),
          id: d.id,
          institutionId,
          createdAt: tsToIso(raw.createdAt),
          updatedAt: tsToIso(raw.updatedAt),
        };
      });
      onData(items);
    },
    () => {
      // Ignore permission errors silently when using demo/local fallback
    }
  );
}

export function subscribeFirestoreFeedStories(
  institutionId: string,
  onData: (stories: FeedStory[]) => void
): () => void {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return () => {};

  const q = query(
    collection(db, 'institutions', institutionId, 'feed_stories'),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const nowMs = Date.now();
      const items: FeedStory[] = snap.docs
        .map((d) => {
          const raw = d.data();
          return {
            ...(raw as Omit<FeedStory, 'createdAt'>),
            id: d.id,
            institutionId,
            createdAt: tsToIso(raw.createdAt),
          };
        })
        .filter((s) => new Date(s.expiresAt).getTime() > nowMs);
      onData(items);
    },
    () => {}
  );
}

export function subscribeFirestoreFeedPrefs(
  userId: string,
  institutionId: string,
  onData: (prefs: FeedUserPrefs) => void
): () => void {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || fbUser.uid !== userId) return () => {};

  return onSnapshot(
    doc(db, 'users', userId, 'feed_prefs', institutionId),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        onData({
          savedPostIds: Array.isArray(d.savedPostIds) ? d.savedPostIds : [],
          hiddenPostIds: Array.isArray(d.hiddenPostIds) ? d.hiddenPostIds : [],
        });
      }
    },
    () => {}
  );
}

export async function persistFeedPostToFirestore(post: FeedPost): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;
  try {
    const cleanDoc: Record<string, unknown> = {
      id: post.id,
      institutionId: post.institutionId,
      authorUid: post.authorUid,
      authorName: post.authorName,
      authorRole: post.authorRole,
      postType: post.postType,
      audienceSegment: post.audienceSegment,
      urgency: post.urgency,
      body: post.body,
      pinned: post.pinned,
      requiresReadAck: post.requiresReadAck,
      readAckUids: post.readAckUids,
      totalTarget: post.totalTarget,
      reactions: post.reactions,
      comments: post.comments,
      sharesCount: post.sharesCount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (post.authorArea) cleanDoc.authorArea = post.authorArea;
    if (post.authorAvatarUrl) cleanDoc.authorAvatarUrl = post.authorAvatarUrl;
    if (post.title) cleanDoc.title = post.title;
    if (post.backgroundStyle) cleanDoc.backgroundStyle = post.backgroundStyle;
    if (post.media?.length) cleanDoc.media = post.media;
    if (post.poll) cleanDoc.poll = post.poll;
    if (post.eventMeta) cleanDoc.eventMeta = post.eventMeta;
    if (post.feelingOrTag) cleanDoc.feelingOrTag = post.feelingOrTag;
    if (post.editedAt) cleanDoc.editedAt = post.editedAt;

    const ref = doc(db, 'institutions', post.institutionId, 'feed_posts', post.id);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { id: _i, institutionId: _inst, authorUid: _au, createdAt: _ca, ...mutable } = cleanDoc;
      await updateDoc(ref, mutable);
    } else {
      await setDoc(ref, cleanDoc);
    }
  } catch {
    // Server + WS sync already succeeded
  }
}

export async function deleteFeedPostFromFirestore(institutionId: string, postId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'feed_posts', postId));
  } catch {
    // Non-blocking
  }
}

export async function persistFeedStoryToFirestore(story: FeedStory): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;
  try {
    const cleanDoc: Record<string, unknown> = {
      id: story.id,
      institutionId: story.institutionId,
      authorUid: story.authorUid,
      authorName: story.authorName,
      authorRole: story.authorRole,
      title: story.title,
      mediaKind: story.mediaKind,
      gradientClass: story.gradientClass,
      audienceSegment: story.audienceSegment,
      viewedByUids: story.viewedByUids,
      reactedByUids: story.reactedByUids,
      expiresAt: story.expiresAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (story.authorAvatarUrl) cleanDoc.authorAvatarUrl = story.authorAvatarUrl;
    if (story.caption) cleanDoc.caption = story.caption;
    if (story.mediaUrl) cleanDoc.mediaUrl = story.mediaUrl;

    const ref = doc(db, 'institutions', story.institutionId, 'feed_stories', story.id);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { id: _i, institutionId: _inst, authorUid: _au, createdAt: _ca, ...mutable } = cleanDoc;
      await updateDoc(ref, mutable);
    } else {
      await setDoc(ref, cleanDoc);
    }
  } catch {
    // Non-blocking
  }
}

export async function persistFeedPrefsToFirestore(
  userId: string,
  institutionId: string,
  prefs: FeedUserPrefs
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || fbUser.uid !== userId) return;
  try {
    await setDoc(
      doc(db, 'users', userId, 'feed_prefs', institutionId),
      {
        userId,
        institutionId,
        savedPostIds: prefs.savedPostIds,
        hiddenPostIds: prefs.hiddenPostIds,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-blocking
  }
}
