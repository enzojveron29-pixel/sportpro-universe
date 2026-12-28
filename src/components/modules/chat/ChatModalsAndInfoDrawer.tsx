import React, { useMemo, useRef, useState } from 'react';
import {
  BellOff,
  Camera,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Forward,
  Lock,
  Mic,
  Pin,
  Shield,
  ShieldCheck,
  Star,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ChatConversation,
  ChatMessage,
  ChatUserPrefs,
  UserProfile,
} from '../../../types/sportpro';
import {
  canManageConversation,
  CHAT_ROLE_OPTIONS,
  formatChatTime,
  formatFileSize,
  formatLastSeen,
  InstitutionalContact,
  uploadChatFileWithProgress,
} from '../../../lib/chatService';
import { ChatAvatar } from './ChatAvatar';

const SECTOR_TAGS = [
  'Institucional',
  'Cuerpo Técnico',
  'Salud & Ciencias',
  'Preparación Física',
  'Smart Gym',
  'Juveniles / Academia',
  'Administración',
  'Dirección',
];

interface CreateGroupModalProps {
  open: boolean;
  onClose: () => void;
  institutionId: string;
  currentUser: UserProfile;
  contacts: InstitutionalContact[];
  onCreateGroup: (conv: Partial<ChatConversation>) => Promise<void>;
}

export const ChatCreateGroupModal: React.FC<CreateGroupModalProps> = ({
  open,
  onClose,
  institutionId,
  currentUser,
  contacts,
  onCreateGroup,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sectorTag, setSectorTag] = useState('Cuerpo Técnico');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [allowedRoles, setAllowedRoles] = useState<string[]>(['Todos']);
  const [onlyAdminsCanPost, setOnlyAdminsCanPost] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const toggleMember = (uid: string) => {
    setSelectedMembers((prev) =>
      prev.includes(uid) ? prev.filter((u) => u !== uid) : [...prev, uid]
    );
  };

  const toggleRole = (role: string) => {
    if (role === 'Todos') {
      setAllowedRoles(['Todos']);
      return;
    }
    setAllowedRoles((prev) => {
      const cleaned = prev.filter((r) => r !== 'Todos');
      const exists = cleaned.includes(role);
      const next = exists ? cleaned.filter((r) => r !== role) : [...cleaned, role];
      return next.length === 0 ? ['Todos'] : next;
    });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadPct(5);
    try {
      const ctrl = uploadChatFileWithProgress(institutionId, 'groups', file, setUploadPct);
      const meta = await ctrl.promise;
      setAvatarUrl(meta.url);
    } catch {
      // Ignore error
    } finally {
      setUploadPct(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onCreateGroup({
        id: `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'group',
        title: title.trim(),
        description: description.trim() || `Grupo institucional de ${sectorTag}`,
        avatarUrl: avatarUrl || undefined,
        sectorTag,
        adminUids: [currentUser.uid],
        memberUids: Array.from(new Set([currentUser.uid, ...selectedMembers])),
        allowedRoles,
        onlyAdminsCanPost,
        lastMessageText: `Grupo creado por ${currentUser.displayName}`,
        lastMessageAt: new Date().toISOString(),
        lastMessageSenderName: currentUser.displayName,
        lastMessageType: 'text',
      });
      setTitle('');
      setDescription('');
      setAvatarUrl('');
      setSelectedMembers([]);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const filteredContacts = contacts.filter((c) =>
    `${c.displayName} ${c.role} ${c.area ?? ''}`.toLowerCase().includes(memberSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 bg-emerald-700 dark:bg-slate-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            <div>
              <h3 className="text-sm font-bold">Nuevo Grupo o Sector Institucional</h3>
              <p className="text-[11px] text-emerald-100/80">
                Crea departamentos, áreas técnicas o planteles con control de permisos
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="flex items-center gap-4">
            <div className="relative">
              <ChatAvatar name={title || 'Grupo'} avatarUrl={avatarUrl} type="group" size="lg" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-emerald-600 text-white shadow cursor-pointer"
                title="Subir imagen del grupo"
              >
                <Camera className="w-3 h-3" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div className="flex-1 space-y-2">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nombre del grupo o departamento (ej. Plantel Sub-20)"
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
              {uploadPct !== null && (
                <p className="text-[11px] text-emerald-600">Subiendo imagen: {uploadPct}%</p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sectorTag}
                  onChange={(e) => setSectorTag(e.target.value)}
                  className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                >
                  {SECTOR_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                      Área: {tag}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyAdminsCanPost}
                    onChange={(e) => setOnlyAdminsCanPost(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  <span className="truncate">Solo admins envían</span>
                </label>
              </div>
            </div>
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción y objetivo del grupo institucional..."
            className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 resize-none"
          />

          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Integrantes del grupo ({selectedMembers.length} seleccionados + tú)
            </p>
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Filtrar contactos..."
              className="w-full px-3 py-1.5 mb-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <div className="max-h-36 overflow-y-auto space-y-1 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
              {filteredContacts.map((c) => {
                const selected = selectedMembers.includes(c.uid);
                return (
                  <button
                    key={c.uid}
                    type="button"
                    onClick={() => toggleMember(c.uid)}
                    className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-left cursor-pointer ${
                      selected
                        ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-100'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ChatAvatar name={c.displayName} avatarUrl={c.avatarUrl} size="xs" />
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{c.displayName}</p>
                        <p className="text-[10px] text-slate-500 truncate">{c.role}</p>
                      </div>
                    </div>
                    {selected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Roles habilitados automáticamente
            </p>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {['Todos', ...CHAT_ROLE_OPTIONS].map((role) => {
                const active = allowedRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleRole(role)}
                    className={`px-2 py-1 rounded-lg text-[11px] border cursor-pointer ${
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Creando...' : 'Crear grupo institucional'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface InfoDrawerProps {
  open: boolean;
  onClose: () => void;
  conversation: ChatConversation;
  messages: ChatMessage[];
  currentUser: UserProfile;
  effectiveRole: string;
  peerContact?: InstitutionalContact;
  contacts: InstitutionalContact[];
  prefs: ChatUserPrefs;
  onTogglePrefList: (
    field: 'pinnedConvIds' | 'archivedConvIds' | 'mutedConvIds' | 'favoriteConvIds',
    convId: string
  ) => void;
  onUpdateConversation: (conv: Partial<ChatConversation>) => Promise<void>;
  onOpenLightbox: (msg: ChatMessage) => void;
}

export const ChatInfoAndFilesDrawer: React.FC<InfoDrawerProps> = ({
  open,
  onClose,
  conversation,
  messages,
  currentUser,
  effectiveRole,
  peerContact,
  contacts,
  prefs,
  onTogglePrefList,
  onUpdateConversation,
  onOpenLightbox,
}) => {
  const [filesTab, setFilesTab] = useState<'media' | 'docs' | 'audio'>('media');
  const [editingDesc, setEditingDesc] = useState(false);
  const [draftTitle, setDraftTitle] = useState(conversation.title);
  const [draftDesc, setDraftDesc] = useState(conversation.description);
  const [addMemberOpen, setAddMemberOpen] = useState(false);

  const convMessages = useMemo(
    () =>
      messages.filter(
        (m) =>
          m.channelId === conversation.id &&
          !m.deletedForAll &&
          !m.hiddenForUids?.includes(currentUser.uid)
      ),
    [messages, conversation.id, currentUser.uid]
  );

  const sharedMedia = useMemo(
    () =>
      convMessages.filter(
        (m) => (m.messageType === 'image' || m.messageType === 'video') && m.attachmentUrl
      ),
    [convMessages]
  );
  const sharedDocs = useMemo(
    () => convMessages.filter((m) => m.messageType === 'document' && m.attachmentUrl),
    [convMessages]
  );
  const sharedAudios = useMemo(
    () => convMessages.filter((m) => (m.messageType === 'audio' || m.isVoiceNote) && m.attachmentUrl),
    [convMessages]
  );

  if (!open) return null;

  const canManage = canManageConversation(conversation, currentUser.uid, effectiveRole);
  const isPinned = prefs.pinnedConvIds.includes(conversation.id);
  const isMuted = prefs.mutedConvIds.includes(conversation.id);
  const isFav = prefs.favoriteConvIds.includes(conversation.id);

  const participants = conversation.memberUids.map((uid) => {
    if (uid === currentUser.uid) {
      return {
        uid,
        displayName: `${currentUser.displayName} (Tú)`,
        role: effectiveRole,
        avatarUrl: currentUser.avatarUrl,
        online: true,
      };
    }
    const found = contacts.find((c) => c.uid === uid);
    return (
      found ?? {
        uid,
        displayName: uid,
        role: 'Integrante',
        avatarUrl: undefined,
        online: false,
      }
    );
  });

  const nonMembers = contacts.filter((c) => !conversation.memberUids.includes(c.uid));

  const displayTitle =
    conversation.type === 'direct' && peerContact ? peerContact.displayName : conversation.title;
  const displayAvatar =
    conversation.type === 'direct' && peerContact ? peerContact.avatarUrl : conversation.avatarUrl;

  return (
    <aside className="w-full sm:w-80 lg:w-96 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full z-30">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {conversation.type === 'direct' ? 'Info. del contacto' : 'Info. del grupo y archivos'}
        </h3>
        <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* Identity Summary */}
        <div className="flex flex-col items-center text-center space-y-2">
          <ChatAvatar
            name={displayTitle}
            avatarUrl={displayAvatar}
            type={conversation.type}
            size="xl"
            online={peerContact?.online}
            availability={peerContact?.availability}
            showOnlineDot={conversation.type === 'direct'}
          />
          {editingDesc && canManage && conversation.type !== 'direct' ? (
            <div className="w-full space-y-2 pt-2">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              />
              <textarea
                rows={2}
                value={draftDesc}
                onChange={(e) => setDraftDesc(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs resize-none"
              />
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdateConversation({
                      id: conversation.id,
                      title: draftTitle.trim() || conversation.title,
                      description: draftDesc.trim(),
                    });
                    setEditingDesc(false);
                  }}
                  className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => setEditingDesc(false)}
                  className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <>
              <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">{displayTitle}</h4>
              {conversation.type === 'direct' && peerContact ? (
                <p className="text-slate-500 dark:text-slate-400">
                  {peerContact.role} · {peerContact.online ? peerContact.availability : formatLastSeen(peerContact.lastSeenAt)}
                </p>
              ) : (
                <>
                  <p className="text-slate-500 dark:text-slate-400">{conversation.description}</p>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTitle(conversation.title);
                        setDraftDesc(conversation.description);
                        setEditingDesc(true);
                      }}
                      className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                    >
                      Editar nombre y descripción
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onTogglePrefList('pinnedConvIds', conversation.id)}
            className={`p-2 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${
              isPinned
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Pin className="w-4 h-4" />
            <span>{isPinned ? 'Fijado' : 'Fijar'}</span>
          </button>
          <button
            type="button"
            onClick={() => onTogglePrefList('favoriteConvIds', conversation.id)}
            className={`p-2 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${
              isFav
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Star className="w-4 h-4" />
            <span>{isFav ? 'Favorito' : 'Destacar'}</span>
          </button>
          <button
            type="button"
            onClick={() => onTogglePrefList('mutedConvIds', conversation.id)}
            className={`p-2 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${
              isMuted
                ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <BellOff className="w-4 h-4" />
            <span>{isMuted ? 'Silenciado' : 'Silenciar'}</span>
          </button>
        </div>

        {/* Group Governance & Participants */}
        {conversation.type !== 'direct' && (
          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <p className="font-bold text-slate-800 dark:text-slate-100">
                Permisos e integrantes ({participants.length})
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setAddMemberOpen((v) => !v)}
                  className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Agregar
                </button>
              )}
            </div>

            {canManage && (
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <Lock className="w-3.5 h-3.5 text-amber-500" />
                  Solo admins envían mensajes
                </span>
                <input
                  type="checkbox"
                  checked={conversation.onlyAdminsCanPost}
                  onChange={(e) =>
                    void onUpdateConversation({
                      id: conversation.id,
                      onlyAdminsCanPost: e.target.checked,
                    })
                  }
                  className="accent-emerald-600"
                />
              </label>
            )}

            {addMemberOpen && canManage && (
              <div className="p-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-500/5 space-y-1 max-h-36 overflow-y-auto">
                {nonMembers.length === 0 ? (
                  <p className="text-[11px] text-slate-500 p-1">Todos los contactos ya integran el grupo.</p>
                ) : (
                  nonMembers.map((c) => (
                    <button
                      key={c.uid}
                      type="button"
                      onClick={async () => {
                        await onUpdateConversation({
                          id: conversation.id,
                          memberUids: [...conversation.memberUids, c.uid],
                        });
                      }}
                      className="w-full px-2 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 flex items-center justify-between text-left cursor-pointer"
                    >
                      <span className="font-medium truncate">{c.displayName}</span>
                      <span className="text-[10px] text-emerald-600 font-semibold">+ Sumar</span>
                    </button>
                  ))
                )}
              </div>
            )}

            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {participants.map((p) => {
                const isGroupAdmin = conversation.adminUids.includes(p.uid);
                return (
                  <div
                    key={p.uid}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ChatAvatar name={p.displayName} avatarUrl={p.avatarUrl} size="xs" online={p.online} showOnlineDot />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {p.displayName}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">{p.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isGroupAdmin && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                          Admin
                        </span>
                      )}
                      {canManage && p.uid !== currentUser.uid && (
                        <>
                          <button
                            type="button"
                            title={isGroupAdmin ? 'Quitar admin' : 'Hacer administrador'}
                            onClick={() => {
                              const nextAdmins = isGroupAdmin
                                ? conversation.adminUids.filter((id) => id !== p.uid)
                                : [...conversation.adminUids, p.uid];
                              void onUpdateConversation({ id: conversation.id, adminUids: nextAdmins });
                            }}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                          >
                            {isGroupAdmin ? <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Shield className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            title="Quitar del grupo"
                            onClick={() => {
                              void onUpdateConversation({
                                id: conversation.id,
                                memberUids: conversation.memberUids.filter((id) => id !== p.uid),
                                adminUids: conversation.adminUids.filter((id) => id !== p.uid),
                              });
                            }}
                            className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-500 cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
              {participants.length === 0 && (
                <p className="text-[11px] text-slate-400">
                  Canal habilitado para roles: {conversation.allowedRoles.join(', ')}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Shared Files Gallery */}
        <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          <p className="font-bold text-slate-800 dark:text-slate-100">
            Archivos compartidos ({sharedMedia.length + sharedDocs.length + sharedAudios.length})
          </p>

          <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {[
              { id: 'media' as const, label: `Media (${sharedMedia.length})` },
              { id: 'docs' as const, label: `Docs (${sharedDocs.length})` },
              { id: 'audio' as const, label: `Audios (${sharedAudios.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilesTab(t.id)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  filesTab === t.id
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {filesTab === 'media' && (
            sharedMedia.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-4">Sin imágenes ni videos compartidos.</p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {sharedMedia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onOpenLightbox(m)}
                    className="aspect-square rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 cursor-pointer border border-slate-200 dark:border-slate-700"
                  >
                    {m.messageType === 'image' ? (
                      <img src={m.attachmentUrl} alt={m.attachmentName || 'Foto'} className="w-full h-full object-cover" />
                    ) : (
                      <video src={m.attachmentUrl} className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            )
          )}

          {filesTab === 'docs' && (
            sharedDocs.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-4">Sin documentos PDF, Word o Excel compartidos.</p>
            ) : (
              <div className="space-y-1.5">
                {sharedDocs.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {m.attachmentName?.toLowerCase().includes('xls') ? (
                        <FileSpreadsheet className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <FileText className="w-5 h-5 text-rose-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{m.attachmentName}</p>
                        <p className="text-[10px] text-slate-400">
                          {formatFileSize(m.attachmentSize)} · {m.senderName}
                        </p>
                      </div>
                    </div>
                    <a
                      href={m.attachmentUrl}
                      download={m.attachmentName || 'documento'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            )
          )}

          {filesTab === 'audio' && (
            sharedAudios.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-4">Sin notas de voz ni audios compartidos.</p>
            ) : (
              <div className="space-y-2">
                {sharedAudios.map((m) => (
                  <div key={m.id} className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span className="flex items-center gap-1 font-semibold">
                        <Mic className="w-3 h-3 text-rose-500" /> {m.senderName}
                      </span>
                      <span>{formatChatTime(m.createdAt)}</span>
                    </div>
                    <audio controls src={m.attachmentUrl} className="w-full h-8" />
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </aside>
  );
};

interface ForwardModalProps {
  messages: ChatMessage[];
  conversations: ChatConversation[];
  onClose: () => void;
  onConfirmForward: (targetConvIds: string[]) => Promise<void>;
}

export const ChatForwardModal: React.FC<ForwardModalProps> = ({
  messages,
  conversations,
  onClose,
  onConfirmForward,
}) => {
  const [selectedConvIds, setSelectedConvIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);

  if (messages.length === 0) return null;

  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="px-4 py-3 bg-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Forward className="w-4 h-4" /> Reenviar {messages.length} mensaje(s)
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 flex-1 overflow-y-auto text-xs">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar chat o grupo destino..."
            className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          />
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {filtered.map((c) => {
              const selected = selectedConvIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setSelectedConvIds((prev) =>
                      prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                    )
                  }
                  className={`w-full p-2.5 rounded-xl flex items-center justify-between text-left cursor-pointer ${
                    selected
                      ? 'bg-emerald-50 dark:bg-emerald-500/20'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ChatAvatar name={c.title} avatarUrl={c.avatarUrl} type={c.type} size="sm" />
                    <span className="font-semibold truncate">{c.title}</span>
                  </div>
                  {selected && <Check className="w-4 h-4 text-emerald-600" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={sending || selectedConvIds.length === 0}
            onClick={async () => {
              setSending(true);
              await onConfirmForward(selectedConvIds);
              setSending(false);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-40 cursor-pointer"
          >
            {sending ? 'Reenviando...' : `Enviar (${selectedConvIds.length})`}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ChatMediaLightboxModal: React.FC<{
  message: ChatMessage | null;
  onClose: () => void;
}> = ({ message, onClose }) => {
  if (!message || !message.attachmentUrl) return null;
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl flex items-center justify-between text-white pb-3"
      >
        <div>
          <p className="text-sm font-bold">{message.senderName}</p>
          <p className="text-xs text-slate-300">
            {message.attachmentName} · {formatChatTime(message.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={message.attachmentUrl}
            download={message.attachmentName || 'archivo'}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Descargar
          </a>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div onClick={(e) => e.stopPropagation()} className="max-h-[80vh] max-w-4xl overflow-hidden rounded-2xl">
        {message.messageType === 'video' ? (
          <video controls autoPlay src={message.attachmentUrl} className="max-h-[78vh] rounded-2xl" />
        ) : (
          <img
            src={message.attachmentUrl}
            alt={message.attachmentName || 'Vista previa'}
            className="max-h-[78vh] object-contain rounded-2xl"
          />
        )}
      </div>
    </div>
  );
};
