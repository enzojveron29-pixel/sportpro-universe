import { setCloudLocalItem } from './cloudLocalWrite';
import {
  collection,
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
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { ALL_ROLES } from '../data/catalog';
import {
  ChatAttachmentMeta,
  ChatAvailability,
  ChatConversation,
  ChatMessage,
  ChatMessageType,
  ChatPresenceUser,
  ChatUserPrefs,
  ModuleItem,
  UserProfile,
} from '../types/sportpro';
import { auth, db, getAuthBearerToken, storage } from './firebase';
import { hasSupabaseFiles, uploadSharedMediaFile } from './cloudFiles';

export const CHAT_MAX_FILE_BYTES = 15 * 1024 * 1024;

export const DEFAULT_CHAT_PREFS: ChatUserPrefs = {
  pinnedConvIds: [],
  archivedConvIds: [],
  mutedConvIds: [],
  favoriteConvIds: [],
  lastReadByConv: {},
  availability: 'Disponible',
  notifSound: true,
  notifDesktop: false,
  notifDirectOnly: false,
  notifMentionsOnly: false,
};

export interface InstitutionalContact {
  uid: string;
  displayName: string;
  role: string;
  area?: string;
  avatarUrl?: string;
  online: boolean;
  availability: ChatAvailability;
  lastSeenAt: string;
}

export interface UploadController {
  promise: Promise<ChatAttachmentMeta>;
  cancel: () => void;
}

const ALLOWED_EXT_BY_KIND: Record<'image' | 'video' | 'audio' | 'document', string[]> = {
  image: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  video: ['.mp4', '.webm'],
  audio: ['.webm', '.ogg', '.mp3', '.m4a', '.wav'],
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

export function isPrivilegedChatRole(role: string): boolean {
  return ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'].includes(role);
}

export function isStaffChatRole(role: string): boolean {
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

export function canAccessConversation(conv: ChatConversation, uid: string, role: string): boolean {
  if (isPrivilegedChatRole(role)) return true;
  if (conv.type === 'direct') {
    return conv.memberUids.includes(uid);
  }
  if (conv.type === 'group') {
    if (conv.memberUids.includes(uid) || conv.adminUids.includes(uid)) return true;
    if (conv.allowedRoles.includes('Todos')) return true;
    return conv.memberUids.length === 0 && conv.allowedRoles.includes(role);
  }
  if (conv.allowedRoles.includes('Todos') || conv.allowedRoles.includes(role)) return true;
  return conv.memberUids.includes(uid) || conv.adminUids.includes(uid);
}

export function canPostInConversation(conv: ChatConversation, uid: string, role: string): boolean {
  if (!canAccessConversation(conv, uid, role)) return false;
  if (!conv.onlyAdminsCanPost) return true;
  return isPrivilegedChatRole(role) || conv.adminUids.includes(uid);
}

export function canManageConversation(conv: ChatConversation, uid: string, role: string): boolean {
  if (isPrivilegedChatRole(role)) return true;
  return conv.adminUids.includes(uid);
}

export function canEditMessage(msg: ChatMessage, uid: string, role: string): boolean {
  if (msg.deletedForAll) return false;
  if (msg.senderUid === uid) return true;
  return isPrivilegedChatRole(role);
}

export function canDeleteMessageForAll(
  msg: ChatMessage,
  conv: ChatConversation | undefined,
  uid: string,
  role: string
): boolean {
  if (msg.deletedForAll) return false;
  if (msg.senderUid === uid) return true;
  if (isPrivilegedChatRole(role)) return true;
  return Boolean(conv?.adminUids.includes(uid));
}

export function validateChatFile(
  file: File
): { valid: true; kind: 'image' | 'video' | 'audio' | 'document'; mimeType: string } | { valid: false; error: string } {
  const name = (file.name || 'archivo').toLowerCase();
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? name.slice(dotIdx) : '';
  if (BLOCKED_EXTENSIONS.has(ext)) {
    return { valid: false, error: `Extensión bloqueada por seguridad institucional (${ext}).` };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'El archivo seleccionado está vacío.' };
  }
  if (file.size > CHAT_MAX_FILE_BYTES) {
    return { valid: false, error: 'El archivo supera el máximo permitido de 15 MB.' };
  }

  const mime = (file.type || '').split(';')[0].trim().toLowerCase();
  let kind: 'image' | 'video' | 'audio' | 'document' | null = null;

  if (mime.startsWith('image/') && (!ext || ALLOWED_EXT_BY_KIND.image.includes(ext))) {
    kind = 'image';
  } else if (mime.startsWith('video/') && (!ext || ALLOWED_EXT_BY_KIND.video.includes(ext))) {
    kind = 'video';
  } else if (mime.startsWith('audio/') && (!ext || ALLOWED_EXT_BY_KIND.audio.includes(ext))) {
    kind = 'audio';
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
  } else if (ALLOWED_EXT_BY_KIND.audio.includes(ext)) {
    kind = 'audio';
  }

  if (!kind) {
    return {
      valid: false,
      error: 'Formato no permitido. Usa imágenes (JPG/PNG/WEBP), videos (MP4/WEBM), audios (MP3/OGG/WEBM/WAV) o documentos (PDF, Word, Excel, CSV, TXT).',
    };
  }

  const fallbackMime =
    kind === 'image'
      ? 'image/png'
      : kind === 'video'
      ? 'video/mp4'
      : kind === 'audio'
      ? 'audio/webm'
      : ext === '.pdf'
      ? 'application/pdf'
      : ext === '.docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : ext === '.xlsx'
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'text/plain';

  return { valid: true, kind, mimeType: mime || fallbackMime };
}

export function uploadChatFileWithProgress(
  institutionId: string,
  channelId: string,
  file: File,
  onProgress: (pct: number) => void,
  audioDurationSec?: number
): UploadController {
  const check = validateChatFile(file);
  if (!check.valid) {
    return {
      promise: Promise.reject(new Error(check.error)),
      cancel: () => {},
    };
  }

  const controller = new AbortController();
  let cancelled = false;
  let activeCancel = () => { cancelled = true; controller.abort(); };
  const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const uploadViaExpressXhr = (): Promise<ChatAttachmentMeta> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      activeCancel = () => { cancelled = true; xhr.abort(); };
      xhr.open('POST', '/api/chat/upload');
      xhr.setRequestHeader('x-institution-id', institutionId);
      xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name));
      xhr.setRequestHeader('x-mime-type', check.mimeType);
      xhr.setRequestHeader('Content-Type', check.mimeType);

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText) as {
              url: string;
              name: string;
              mimeType: string;
              sizeBytes: number;
            };
            onProgress(100);
            resolve({
              id,
              name: parsed.name || file.name,
              url: parsed.url,
              mimeType: parsed.mimeType || check.mimeType,
              sizeBytes: parsed.sizeBytes || file.size,
              kind: check.kind,
              durationSec: audioDurationSec,
            });
          } catch {
            reject(new Error('Respuesta inválida del servidor de archivos.'));
          }
        } else {
          try {
            const errJson = JSON.parse(xhr.responseText) as { error?: string };
            reject(new Error(errJson.error || `Error al subir archivo (${xhr.status}).`));
          } catch {
            reject(new Error(`Error al subir archivo (${xhr.status}).`));
          }
        }
      };

      xhr.onerror = () => reject(new Error('Error de red al subir el archivo.'));
      xhr.onabort = () => reject(new Error('Envío cancelado por el usuario.'));
      void getAuthBearerToken().then((token) => {
        if (cancelled) return;
        if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.send(file);
      }).catch(() => reject(new Error('No se pudo validar la sesión para subir el archivo.')));
    });

  const uploadLegacy = (): Promise<ChatAttachmentMeta> => new Promise<ChatAttachmentMeta>((resolve, reject) => {
    if (auth.currentUser?.emailVerified) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
      const storagePath = `institutions/${institutionId}/chat/${channelId}/${Date.now()}_${safeName}`;
      const storageRef = ref(storage, storagePath);
      const task = uploadBytesResumable(storageRef, file, { contentType: check.mimeType });
      let cancelledByUser = false;

      activeCancel = () => {
        cancelledByUser = true;
        task.cancel();
      };

      task.on(
        'state_changed',
        (snap) => {
          if (snap.totalBytes > 0) {
            onProgress(Math.min(99, Math.round((snap.bytesTransferred / snap.totalBytes) * 100)));
          }
        },
        async () => {
          if (cancelledByUser) {
            reject(new Error('Envío cancelado por el usuario.'));
            return;
          }
          // Fallback to local Express upload if Storage bucket CORS/rules deny
          try {
            const fallback = await uploadViaExpressXhr();
            resolve(fallback);
          } catch (err) {
            reject(err);
          }
        },
        async () => {
          try {
            const url = await getDownloadURL(task.snapshot.ref);
            onProgress(100);
            resolve({
              id,
              name: file.name,
              url,
              mimeType: check.mimeType,
              sizeBytes: file.size,
              kind: check.kind,
              durationSec: audioDurationSec,
            });
          } catch (err) {
            reject(err);
          }
        }
      );
    } else {
      uploadViaExpressXhr().then(resolve).catch(reject);
    }
  });

  const promise = hasSupabaseFiles().then((useCloud) => {
    if (cancelled) throw new Error('Envío cancelado por el usuario.');
    if (!useCloud) return uploadLegacy();
    return uploadSharedMediaFile({
      institutionId,
      route: 'chat',
      file,
      signal: controller.signal,
      onProgress: (bytes, total) => onProgress(Math.min(99, Math.round((bytes / total) * 100))),
    }).then((url) => ({
      id,
      name: file.name,
      url,
      mimeType: check.mimeType,
      sizeBytes: file.size,
      kind: check.kind,
      durationSec: audioDurationSec,
    }));
  });

  return {
    promise,
    cancel: () => activeCancel(),
  };
}

export function buildDefaultConversations(_institutionId: string): ChatConversation[] {
  return [];
}

export function buildContactRoster(
  institutionId: string,
  currentUser: UserProfile | null,
  presenceList: ChatPresenceUser[],
  moduleItems: ModuleItem[]
): InstitutionalContact[] {
  const byUid = new Map<string, InstitutionalContact>();

  for (const item of moduleItems) {
    if (item.institutionId !== institutionId || item.deleted) continue;
    if (item.moduleId !== 'personas' && item.moduleId !== 'recursos_humanos') continue;
    const syntheticUid = `dir_${item.id}`;
    if (!byUid.has(syntheticUid)) {
      byUid.set(syntheticUid, {
        uid: syntheticUid,
        displayName: item.title,
        role: item.category || 'Atleta/Deportista',
        area: item.subtitle || 'Padrón Institucional',
        online: false,
        availability: 'Disponible',
        lastSeenAt: item.updatedAt || item.createdAt,
      });
    }
  }

  for (const p of presenceList) {
    const existing = byUid.get(p.uid);
    byUid.set(p.uid, {
      uid: p.uid,
      displayName: p.displayName || existing?.displayName || 'Integrante',
      role: p.role || existing?.role || 'Usuario general',
      area: existing?.area || p.role,
      avatarUrl: p.avatarUrl || existing?.avatarUrl,
      online: p.online,
      availability: p.availability || existing?.availability || 'Disponible',
      lastSeenAt: p.lastSeenAt || existing?.lastSeenAt || new Date().toISOString(),
    });
  }

  if (currentUser) {
    byUid.delete(currentUser.uid);
  }

  return Array.from(byUid.values()).sort((a, b) => {
    if (a.online !== b.online) return a.online ? -1 : 1;
    return a.displayName.localeCompare(b.displayName);
  });
}

export async function fetchChatSync(institutionId: string, uid: string, role: string): Promise<{
  conversations: ChatConversation[];
  messages: ChatMessage[];
  presence: ChatPresenceUser[];
  prefs: ChatUserPrefs;
} | null> {
  try {
    const url = `/api/chat/sync/${encodeURIComponent(institutionId)}?uid=${encodeURIComponent(uid)}&role=${encodeURIComponent(role)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as {
      conversations: ChatConversation[];
      messages: ChatMessage[];
      presence: ChatPresenceUser[];
      prefs: ChatUserPrefs;
    };
  } catch {
    return null;
  }
}

export async function upsertConversationRemote(
  institutionId: string,
  actorUid: string,
  actorRole: string,
  conv: Partial<ChatConversation>
): Promise<ChatConversation | null> {
  let savedConv: ChatConversation | null = null;
  try {
    const res = await fetch('/api/chat/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, actorUid, actorRole, conversation: conv }),
    });
    if (res.ok) {
      const json = (await res.json()) as { conversation: ChatConversation };
      savedConv = json.conversation;
    }
  } catch {
    // Non-blocking fallback
  }

  const target = savedConv ?? (conv as ChatConversation);
  if (auth.currentUser?.emailVerified && target?.id) {
    try {
      const convRef = doc(db, 'institutions', institutionId, 'chat_conversations', target.id);
      const snap = await getDoc(convRef);
      const mutablePayload = {
        title: (target.title || 'Grupo').slice(0, 120),
        description: (target.description || '').slice(0, 400),
        ...(target.avatarUrl ? { avatarUrl: target.avatarUrl } : {}),
        ...(target.sectorTag ? { sectorTag: target.sectorTag } : {}),
        adminUids: target.adminUids?.length ? target.adminUids : [auth.currentUser.uid],
        memberUids: target.memberUids?.length ? target.memberUids : [auth.currentUser.uid],
        allowedRoles: target.allowedRoles?.length ? target.allowedRoles : ['Todos'],
        onlyAdminsCanPost: Boolean(target.onlyAdminsCanPost),
        lastMessageText: (target.lastMessageText || 'Conversación iniciada').slice(0, 300),
        lastMessageAt: target.lastMessageAt || new Date().toISOString(),
        ...(target.lastMessageSenderName ? { lastMessageSenderName: target.lastMessageSenderName } : {}),
        ...(target.lastMessageType ? { lastMessageType: target.lastMessageType } : {}),
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        await updateDoc(convRef, mutablePayload);
      } else {
        await setDoc(convRef, {
          id: target.id,
          institutionId,
          type: target.type || 'group',
          createdBy: auth.currentUser.uid,
          ...mutablePayload,
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-blocking Firestore mirror
    }
  }
  return savedConv;
}

export async function postMessageRemote(
  institutionId: string,
  actorUid: string,
  actorRole: string,
  msg: ChatMessage,
  conv?: ChatConversation
): Promise<ChatMessage | null> {
  let saved: ChatMessage | null = null;
  try {
    const res = await fetch('/api/chat/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, actorUid, actorRole, message: msg }),
    });
    if (res.ok) {
      const json = (await res.json()) as { message: ChatMessage };
      saved = json.message;
    }
  } catch {
    // Non-blocking
  }

  if (auth.currentUser?.emailVerified) {
    try {
      const finalMsg = saved ?? msg;
      await setDoc(doc(db, 'institutions', institutionId, 'messages', finalMsg.id), {
        id: finalMsg.id,
        institutionId,
        channelId: finalMsg.channelId,
        senderUid: auth.currentUser.uid,
        senderName: finalMsg.senderName.slice(0, 120),
        senderRole: finalMsg.senderRole.slice(0, 48),
        body: finalMsg.body.slice(0, 4000),
        ...(finalMsg.messageType ? { messageType: finalMsg.messageType } : {}),
        ...(finalMsg.attachmentName ? { attachmentName: finalMsg.attachmentName.slice(0, 180) } : {}),
        ...(finalMsg.attachmentUrl && (finalMsg.attachmentUrl.startsWith('https://') || finalMsg.attachmentUrl.startsWith('/api/chat/files/'))
          ? { attachmentUrl: finalMsg.attachmentUrl }
          : {}),
        ...(finalMsg.attachmentMime ? { attachmentMime: finalMsg.attachmentMime.slice(0, 100) } : {}),
        ...(typeof finalMsg.attachmentSize === 'number' ? { attachmentSize: finalMsg.attachmentSize } : {}),
        ...(typeof finalMsg.audioDurationSec === 'number' ? { audioDurationSec: finalMsg.audioDurationSec } : {}),
        ...(typeof finalMsg.isVoiceNote === 'boolean' ? { isVoiceNote: finalMsg.isVoiceNote } : {}),
        ...(finalMsg.replyToId ? { replyToId: finalMsg.replyToId } : {}),
        ...(finalMsg.replyToSender ? { replyToSender: finalMsg.replyToSender } : {}),
        ...(finalMsg.replyToPreview ? { replyToPreview: finalMsg.replyToPreview.slice(0, 240) } : {}),
        ...(finalMsg.forwardedFrom ? { forwardedFrom: finalMsg.forwardedFrom } : {}),
        ...(finalMsg.mentions?.length ? { mentions: finalMsg.mentions } : {}),
        ...(finalMsg.reactions ? { reactions: finalMsg.reactions } : {}),
        ...(finalMsg.deliveredTo?.length ? { deliveredTo: finalMsg.deliveredTo } : {}),
        ...(finalMsg.readBy?.length ? { readBy: finalMsg.readBy } : {}),
        ...(conv?.allowedRoles?.length ? { allowedRoles: conv.allowedRoles } : {}),
        ...(conv?.type === 'direct' && conv.memberUids.length ? { participantUids: conv.memberUids } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking Firestore mirror
    }
  }
  return saved;
}

export async function patchMessageRemote(
  institutionId: string,
  messageId: string,
  actorUid: string,
  actorRole: string,
  action: 'edit' | 'delete_all' | 'delete_me' | 'react' | 'receipt',
  extra?: { body?: string; emoji?: string }
): Promise<ChatMessage | null> {
  let updated: ChatMessage | null = null;
  try {
    const res = await fetch(`/api/chat/messages/${encodeURIComponent(messageId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        institutionId,
        actorUid,
        actorRole,
        action,
        ...(extra ?? {}),
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { message: ChatMessage };
      updated = json.message;
    }
  } catch {
    // Non-blocking
  }

  if (auth.currentUser?.emailVerified && updated) {
    try {
      const patchFields: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (action === 'edit') {
        patchFields.body = updated.body;
        patchFields.editedAt = updated.editedAt;
      } else if (action === 'delete_all') {
        patchFields.deletedForAll = true;
        patchFields.body = 'Este mensaje fue eliminado.';
      } else if (action === 'delete_me') {
        patchFields.hiddenForUids = updated.hiddenForUids ?? [];
      } else if (action === 'react') {
        patchFields.reactions = updated.reactions ?? {};
      } else if (action === 'receipt') {
        patchFields.deliveredTo = updated.deliveredTo ?? [];
        patchFields.readBy = updated.readBy ?? [];
      }
      await updateDoc(doc(db, 'institutions', institutionId, 'messages', messageId), patchFields);
    } catch {
      // Non-blocking
    }
  }
  return updated;
}

export async function markConversationReadRemote(
  institutionId: string,
  channelId: string,
  actorUid: string,
  actorRole: string
): Promise<string[]> {
  try {
    const res = await fetch('/api/chat/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, channelId, actorUid, actorRole }),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { updatedIds?: string[] };
    return json.updatedIds ?? [];
  } catch {
    return [];
  }
}

export async function saveChatUserPrefsRemote(
  institutionId: string,
  uid: string,
  prefs: ChatUserPrefs
): Promise<void> {
  try {
    setCloudLocalItem(`sportpro_chat_prefs_${institutionId}_${uid}`, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota
  }

  try {
    await fetch('/api/chat/prefs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, actorUid: uid, prefs }),
    });
  } catch {
    // Non-blocking
  }

  if (auth.currentUser?.emailVerified) {
    try {
      await setDoc(
        doc(db, 'users', auth.currentUser.uid, 'chat_prefs', institutionId),
        {
          userId: auth.currentUser.uid,
          institutionId,
          pinnedConvIds: prefs.pinnedConvIds,
          archivedConvIds: prefs.archivedConvIds,
          mutedConvIds: prefs.mutedConvIds,
          favoriteConvIds: prefs.favoriteConvIds,
          lastReadByConv: prefs.lastReadByConv,
          availability: prefs.availability,
          notifSound: prefs.notifSound,
          notifDesktop: prefs.notifDesktop,
          notifDirectOnly: prefs.notifDirectOnly,
          notifMentionsOnly: prefs.notifMentionsOnly,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Non-blocking
    }
  }
}

export function loadLocalChatPrefs(institutionId: string, uid: string): ChatUserPrefs {
  try {
    const raw = localStorage.getItem(`sportpro_chat_prefs_${institutionId}_${uid}`);
    if (raw) {
      return { ...DEFAULT_CHAT_PREFS, ...(JSON.parse(raw) as Partial<ChatUserPrefs>) };
    }
  } catch {
    // Ignore
  }
  return DEFAULT_CHAT_PREFS;
}

export async function syncFirestorePresence(
  institutionId: string,
  user: UserProfile,
  role: string,
  availability: ChatAvailability,
  online: boolean,
  typingInConvId = ''
): Promise<void> {
  if (!auth.currentUser?.emailVerified) return;
  try {
    await setDoc(
      doc(db, 'institutions', institutionId, 'chat_presence', auth.currentUser.uid),
      {
        uid: auth.currentUser.uid,
        institutionId,
        displayName: user.displayName.slice(0, 120),
        role: role.slice(0, 48),
        ...(user.avatarUrl && (user.avatarUrl.startsWith('https://') || user.avatarUrl.startsWith('/api/chat/files/'))
          ? { avatarUrl: user.avatarUrl }
          : {}),
        online,
        availability,
        lastSeenAt: serverTimestamp(),
        typingInConvId,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-blocking
  }
}

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function subscribeFirestoreChat(
  institutionId: string,
  uid: string,
  callbacks: {
    onConversations: (convs: ChatConversation[]) => void;
    onMessages: (msgs: ChatMessage[]) => void;
    onPresence: (presence: ChatPresenceUser[]) => void;
    onPrefs: (prefs: ChatUserPrefs) => void;
  }
): () => void {
  if (!auth.currentUser?.emailVerified) return () => {};

  const unsubs: Array<() => void> = [];

  try {
    const convQ = query(
      collection(db, 'institutions', institutionId, 'chat_conversations'),
      where('institutionId', '==', institutionId),
      limit(80)
    );
    unsubs.push(
      onSnapshot(
        convQ,
        (snap) => {
          const docs = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              institutionId: data.institutionId,
              type: data.type,
              title: data.title,
              description: data.description || '',
              avatarUrl: data.avatarUrl,
              sectorTag: data.sectorTag,
              createdBy: data.createdBy,
              adminUids: Array.isArray(data.adminUids) ? data.adminUids : [],
              memberUids: Array.isArray(data.memberUids) ? data.memberUids : [],
              allowedRoles: Array.isArray(data.allowedRoles) ? data.allowedRoles : ['Todos'],
              onlyAdminsCanPost: Boolean(data.onlyAdminsCanPost),
              lastMessageText: data.lastMessageText || '',
              lastMessageAt: tsToIso(data.lastMessageAt),
              lastMessageSenderName: data.lastMessageSenderName,
              lastMessageType: data.lastMessageType,
              createdAt: tsToIso(data.createdAt),
              updatedAt: tsToIso(data.updatedAt),
            } satisfies ChatConversation;
          });
          callbacks.onConversations(docs);
        },
        () => {}
      )
    );

    const msgQ = query(
      collection(db, 'institutions', institutionId, 'messages'),
      where('institutionId', '==', institutionId),
      orderBy('createdAt', 'asc'),
      limit(250)
    );
    unsubs.push(
      onSnapshot(
        msgQ,
        (snap) => {
          const docs = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              institutionId: data.institutionId,
              channelId: data.channelId,
              senderUid: data.senderUid,
              senderName: data.senderName,
              senderRole: data.senderRole,
              body: data.body || '',
              messageType: data.messageType,
              attachmentName: data.attachmentName,
              attachmentUrl: data.attachmentUrl,
              attachmentMime: data.attachmentMime,
              attachmentSize: data.attachmentSize,
              audioDurationSec: data.audioDurationSec,
              isVoiceNote: data.isVoiceNote,
              replyToId: data.replyToId,
              replyToSender: data.replyToSender,
              replyToPreview: data.replyToPreview,
              forwardedFrom: data.forwardedFrom,
              mentions: data.mentions,
              reactions: data.reactions,
              deliveredTo: data.deliveredTo,
              readBy: data.readBy,
              editedAt: data.editedAt,
              deletedForAll: Boolean(data.deletedForAll),
              hiddenForUids: data.hiddenForUids,
              allowedRoles: data.allowedRoles,
              participantUids: data.participantUids,
              createdAt: tsToIso(data.createdAt),
              updatedAt: tsToIso(data.updatedAt),
            } satisfies ChatMessage;
          });
          callbacks.onMessages(docs);
        },
        () => {}
      )
    );

    const presQ = query(
      collection(db, 'institutions', institutionId, 'chat_presence'),
      where('institutionId', '==', institutionId),
      limit(120)
    );
    unsubs.push(
      onSnapshot(
        presQ,
        (snap) => {
          const docs = snap.docs.map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              institutionId: data.institutionId,
              displayName: data.displayName,
              role: data.role,
              avatarUrl: data.avatarUrl,
              online: Boolean(data.online),
              availability: data.availability || 'Disponible',
              lastSeenAt: tsToIso(data.lastSeenAt),
              typingInConvId: data.typingInConvId || '',
            } satisfies ChatPresenceUser;
          });
          callbacks.onPresence(docs);
        },
        () => {}
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid, 'chat_prefs', institutionId),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            callbacks.onPrefs({
              pinnedConvIds: Array.isArray(data.pinnedConvIds) ? data.pinnedConvIds : [],
              archivedConvIds: Array.isArray(data.archivedConvIds) ? data.archivedConvIds : [],
              mutedConvIds: Array.isArray(data.mutedConvIds) ? data.mutedConvIds : [],
              favoriteConvIds: Array.isArray(data.favoriteConvIds) ? data.favoriteConvIds : [],
              lastReadByConv: (data.lastReadByConv as Record<string, string>) || {},
              availability: (data.availability as ChatAvailability) || 'Disponible',
              notifSound: data.notifSound !== false,
              notifDesktop: Boolean(data.notifDesktop),
              notifDirectOnly: Boolean(data.notifDirectOnly),
              notifMentionsOnly: Boolean(data.notifMentionsOnly),
            });
          }
        },
        () => {}
      )
    );
  } catch {
    // Non-blocking
  }

  return () => {
    for (const u of unsubs) u();
  };
}

export function formatChatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

export function formatConversationDateLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msgDayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((todayStart - msgDayStart) / 86400000);
  if (diffDays === 0) return formatChatTime(iso);
  if (diffDays === 1) return 'Ayer';
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

export function formatDateDivider(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Reciente';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msgDayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((todayStart - msgDayStart) / 86400000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  return date.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatLastSeen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Últ. vez recientemente';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const seenDayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((todayStart - seenDayStart) / 86400000);
  const time = formatChatTime(iso);
  if (diffDays === 0) return `últ. vez hoy a las ${time}`;
  if (diffDays === 1) return `últ. vez ayer a las ${time}`;
  return `últ. vez el ${date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })} a las ${time}`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function playSoftChatChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // Ignore blocked audio context
  }
}

export const CHAT_ROLE_OPTIONS = ALL_ROLES;
