import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  BellOff,
  Check,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Forward,
  Info,
  Mic,
  MoreHorizontal,
  Phone,
  Reply,
  Search,
  SmilePlus,
  Square,
  Trash2,
  Video,
  X,
  Pencil,
} from 'lucide-react';
import {
  ChatConversation,
  ChatMessage,
  ChatPresenceUser,
  UserProfile,
} from '../../../types/sportpro';
import {
  canDeleteMessageForAll,
  canEditMessage,
  formatChatTime,
  formatDateDivider,
  formatFileSize,
  formatLastSeen,
  InstitutionalContact,
} from '../../../lib/chatService';
import { ChatAvatar } from './ChatAvatar';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '👏', '🔥', '😮'];

interface ChatConversationAreaProps {
  currentUser: UserProfile;
  effectiveRole: string;
  conversation: ChatConversation;
  messages: ChatMessage[];
  peerContact?: InstitutionalContact;
  presenceByUid: Map<string, ChatPresenceUser>;
  isMuted: boolean;
  highlightMessageId?: string | null;
  onBackMobile: () => void;
  onOpenInfoDrawer: () => void;
  onStartCall: (mode: 'audio' | 'video', peerName: string, channelId: string) => void;
  onReplyMessage: (msg: ChatMessage) => void;
  onEditMessage: (msg: ChatMessage) => void;
  onReactMessage: (msgId: string, emoji: string) => void;
  onDeleteMessage: (msgId: string, scope: 'me' | 'all') => void;
  onForwardMessages: (msgs: ChatMessage[]) => void;
  onOpenLightbox: (msg: ChatMessage) => void;
}

export const ChatConversationArea: React.FC<ChatConversationAreaProps> = ({
  currentUser,
  effectiveRole,
  conversation,
  messages,
  peerContact,
  presenceByUid,
  isMuted,
  highlightMessageId,
  onBackMobile,
  onOpenInfoDrawer,
  onStartCall,
  onReplyMessage,
  onEditMessage,
  onReactMessage,
  onDeleteMessage,
  onForwardMessages,
  onOpenLightbox,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const isAtBottomRef = useRef(true);
  const prevMsgCountRef = useRef(messages.length);

  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [unseenCountWhileScrolled, setUnseenCountWhileScrolled] = useState(0);
  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [matchCursor, setMatchCursor] = useState(0);
  const [activeReactionPickerId, setActiveReactionPickerId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [deleteDialogMsg, setDeleteDialogMsg] = useState<ChatMessage | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [copiedToast, setCopiedToast] = useState<string | null>(null);
  const [focusedMsgId, setFocusedMsgId] = useState<string | null>(null);

  const visibleMessages = useMemo(
    () =>
      messages
        .filter(
          (m) =>
            m.channelId === conversation.id &&
            !m.hiddenForUids?.includes(currentUser.uid)
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [messages, conversation.id, currentUser.uid]
  );

  const searchMatches = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return [];
    return visibleMessages.filter(
      (m) =>
        !m.deletedForAll &&
        `${m.body} ${m.attachmentName ?? ''} ${m.senderName}`.toLowerCase().includes(q)
    );
  }, [inChatQuery, visibleMessages]);

  // Typing users in this conversation
  const typingNames = useMemo(() => {
    const names: string[] = [];
    for (const p of presenceByUid.values()) {
      if (p.uid !== currentUser.uid && p.typingInConvId === conversation.id) {
        names.push(p.displayName.split(' ')[0]);
      }
    }
    return names;
  }, [presenceByUid, currentUser.uid, conversation.id]);

  // Reset scroll to bottom when switching conversation
  useEffect(() => {
    setSelectionMode(false);
    setSelectedIds(new Set());
    setOpenMenuId(null);
    setActiveReactionPickerId(null);
    setUnseenCountWhileScrolled(0);
    isAtBottomRef.current = true;

    if (highlightMessageId) {
      const el = document.getElementById(`chat-msg-${highlightMessageId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setFocusedMsgId(highlightMessageId);
        const t = window.setTimeout(() => setFocusedMsgId(null), 2200);
        return () => window.clearTimeout(t);
      }
    }
    bottomAnchorRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [conversation.id, highlightMessageId]);

  // Smart auto-scroll when new messages arrive
  useEffect(() => {
    const prevCount = prevMsgCountRef.current;
    const nextCount = visibleMessages.length;
    prevMsgCountRef.current = nextCount;
    if (nextCount <= prevCount) return;

    const latest = visibleMessages[nextCount - 1];
    const isOwnLatest = latest?.senderUid === currentUser.uid;
    if (isAtBottomRef.current || isOwnLatest) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
      setUnseenCountWhileScrolled(0);
    } else {
      setUnseenCountWhileScrolled((c) => c + (nextCount - prevCount));
    }
  }, [visibleMessages, currentUser.uid]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 90;
    isAtBottomRef.current = nearBottom;
    setShowScrollBottom(!nearBottom);
    if (nearBottom) {
      setUnseenCountWhileScrolled(0);
    }
  };

  const scrollToMessage = (msgId: string) => {
    const el = document.getElementById(`chat-msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFocusedMsgId(msgId);
      window.setTimeout(() => setFocusedMsgId(null), 1800);
    }
  };

  useEffect(() => {
    if (searchMatches.length > 0) {
      const safeIdx = Math.min(matchCursor, searchMatches.length - 1);
      scrollToMessage(searchMatches[safeIdx].id);
    }
  }, [matchCursor, searchMatches]);

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedToast('Texto copiado');
      window.setTimeout(() => setCopiedToast(null), 1600);
    } catch {
      setCopiedToast('No se pudo copiar');
      window.setTimeout(() => setCopiedToast(null), 1600);
    }
  };

  const toggleSelectMessage = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const headerTitle =
    conversation.type === 'direct' && peerContact ? peerContact.displayName : conversation.title;
  const headerAvatar =
    conversation.type === 'direct' && peerContact ? peerContact.avatarUrl : conversation.avatarUrl;

  const headerSubtitle = useMemo(() => {
    if (typingNames.length > 0) {
      return conversation.type === 'direct'
        ? 'escribiendo...'
        : `${typingNames.join(', ')} está escribiendo...`;
    }
    if (conversation.type === 'direct' && peerContact) {
      return peerContact.online
        ? `en línea · ${peerContact.availability}`
        : `${formatLastSeen(peerContact.lastSeenAt)} · ${peerContact.role}`;
    }
    const membersLabel =
      conversation.memberUids.length > 0
        ? `${conversation.memberUids.length} integrantes`
        : 'Canal por sector';
    return `${membersLabel}${conversation.sectorTag ? ` · ${conversation.sectorTag}` : ''}`;
  }, [typingNames, conversation, peerContact]);

  const groupedWithDividers = useMemo(() => {
    const items: Array<{ kind: 'divider'; label: string; key: string } | { kind: 'msg'; msg: ChatMessage }> = [];
    let lastDayKey = '';
    for (const m of visibleMessages) {
      const dayKey = m.createdAt.slice(0, 10);
      if (dayKey !== lastDayKey) {
        lastDayKey = dayKey;
        items.push({
          kind: 'divider',
          label: formatDateDivider(m.createdAt),
          key: `div_${dayKey}`,
        });
      }
      items.push({ kind: 'msg', msg: m });
    }
    return items;
  }, [visibleMessages]);

  const selectedMessageObjects = useMemo(
    () => visibleMessages.filter((m) => selectedIds.has(m.id)),
    [visibleMessages, selectedIds]
  );

  return (
    <div className="flex flex-col h-full bg-[#efeae2] dark:bg-[#0b141a] relative overflow-hidden">
      {/* Top Conversation Header */}
      <header className="px-3 sm:px-4 py-2.5 bg-slate-50/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Volver a conversaciones"
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenInfoDrawer}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            <ChatAvatar
              name={headerTitle}
              avatarUrl={headerAvatar}
              type={conversation.type}
              size="sm"
              online={peerContact?.online}
              availability={peerContact?.availability}
              showOnlineDot={conversation.type === 'direct'}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                  {headerTitle}
                </h2>
                {isMuted && <BellOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
              </div>
              <p
                className={`text-[11px] truncate ${
                  typingNames.length > 0
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {headerSubtitle}
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setInChatSearchOpen((v) => !v)}
            title="Buscar en esta conversación"
            className={`p-2 rounded-lg cursor-pointer transition-colors ${
              inChatSearchOpen
                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onStartCall('audio', headerTitle, conversation.id)}
            title="Llamada de voz"
            className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <Phone className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onStartCall('video', headerTitle, conversation.id)}
            title="Videollamada institucional"
            className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <Video className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenInfoDrawer}
            title="Información y archivos compartidos"
            className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* In-chat Search Bar */}
      {inChatSearchOpen && (
        <div className="px-4 py-2 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 z-10">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={inChatQuery}
            onChange={(e) => {
              setInChatQuery(e.target.value);
              setMatchCursor(0);
            }}
            placeholder="Buscar palabra o archivo en este chat..."
            className="flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
          />
          {inChatQuery.trim() && (
            <span className="text-[11px] text-slate-500">
              {searchMatches.length === 0 ? '0/0' : `${Math.min(matchCursor + 1, searchMatches.length)}/${searchMatches.length}`}
            </span>
          )}
          <button
            type="button"
            disabled={searchMatches.length === 0}
            onClick={() =>
              setMatchCursor((c) => (c - 1 + searchMatches.length) % searchMatches.length)
            }
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={searchMatches.length === 0}
            onClick={() => setMatchCursor((c) => (c + 1) % searchMatches.length)}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setInChatSearchOpen(false);
              setInChatQuery('');
            }}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Multi-select Bulk Action Bar */}
      {selectionMode && (
        <div className="px-4 py-2 bg-emerald-700 text-white flex items-center justify-between gap-2 text-xs z-20">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectionMode(false);
                setSelectedIds(new Set());
              }}
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <span className="font-semibold">{selectedIds.size} seleccionados</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={selectedMessageObjects.length === 0}
              onClick={() => {
                const combined = selectedMessageObjects
                  .map((m) => `[${m.senderName}]: ${m.body}`)
                  .join('\n');
                void handleCopyText(combined);
                setSelectionMode(false);
                setSelectedIds(new Set());
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copiar
            </button>
            <button
              type="button"
              disabled={selectedMessageObjects.length === 0}
              onClick={() => {
                onForwardMessages(selectedMessageObjects);
                setSelectionMode(false);
                setSelectedIds(new Set());
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
            >
              <Forward className="w-3.5 h-3.5" /> Reenviar
            </button>
            <button
              type="button"
              disabled={selectedMessageObjects.length === 0}
              onClick={() => {
                for (const m of selectedMessageObjects) {
                  onDeleteMessage(m.id, 'me');
                }
                setSelectionMode(false);
                setSelectedIds(new Set());
              }}
              className="px-2.5 py-1.5 rounded-lg bg-rose-500/80 hover:bg-rose-500 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Eliminar
            </button>
          </div>
        </div>
      )}

      {/* Copied Toast */}
      {copiedToast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs shadow-lg">
          {copiedToast}
        </div>
      )}

      {/* Message Feed */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        onClick={() => {
          setOpenMenuId(null);
          setActiveReactionPickerId(null);
        }}
        className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-2"
      >
        {groupedWithDividers.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="px-4 py-3 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200/70 dark:border-slate-800 text-center max-w-sm shadow-xs">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {headerTitle}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {conversation.description ||
                  'Los mensajes y archivos compartidos están protegidos por permisos institucionales.'}
              </p>
            </div>
          </div>
        ) : (
          groupedWithDividers.map((entry) => {
            if (entry.kind === 'divider') {
              return (
                <div key={entry.key} className="flex justify-center py-2">
                  <span className="px-3 py-1 rounded-lg bg-white/90 dark:bg-slate-800/90 text-[11px] font-medium text-slate-600 dark:text-slate-300 shadow-xs capitalize">
                    {entry.label}
                  </span>
                </div>
              );
            }

            const msg = entry.msg;
            const isOwn = msg.senderUid === currentUser.uid;
            const isSelected = selectedIds.has(msg.id);
            const isHighlighted = focusedMsgId === msg.id;
            const reactionEntries = Object.entries(msg.reactions ?? {}).filter(
              ([, users]) => users.length > 0
            );
            const isReadByOther = Boolean(msg.readBy && msg.readBy.some((u) => u !== currentUser.uid));
            const isDeliveredToOther = Boolean(
              msg.deliveredTo && msg.deliveredTo.some((u) => u !== currentUser.uid)
            );
            const canEdit = canEditMessage(msg, currentUser.uid, effectiveRole);
            const canDeleteAll = canDeleteMessageForAll(
              msg,
              conversation,
              currentUser.uid,
              effectiveRole
            );
            const hasSafeUrl = Boolean(
              msg.attachmentUrl &&
                (msg.attachmentUrl.startsWith('https://') ||
                  msg.attachmentUrl.startsWith('/api/chat/files/'))
            );

            return (
              <div
                key={msg.id}
                id={`chat-msg-${msg.id}`}
                onClick={() => {
                  if (selectionMode) toggleSelectMessage(msg.id);
                }}
                className={`group flex items-end gap-2 ${
                  isOwn ? 'justify-end' : 'justify-start'
                } ${selectionMode ? 'cursor-pointer' : ''} ${
                  isHighlighted ? 'ring-2 ring-emerald-500/70 rounded-xl p-1 -m-1 bg-emerald-500/10' : ''
                }`}
              >
                {selectionMode && (
                  <div className="self-center shrink-0 text-emerald-600 dark:text-emerald-400">
                    {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
                  </div>
                )}

                <div
                  className={`relative max-w-[85%] sm:max-w-[72%] rounded-2xl px-3 py-2 shadow-xs transition-all ${
                    isOwn
                      ? 'bg-[#d9fdd3] dark:bg-[#005c4b] text-slate-900 dark:text-slate-100 rounded-br-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {/* Group / Channel Sender Name + Role */}
                  {!isOwn && conversation.type !== 'direct' && (
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {msg.senderName}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        · {msg.senderRole}
                      </span>
                    </div>
                  )}

                  {/* Forwarded Label */}
                  {msg.forwardedFrom && !msg.deletedForAll && (
                    <p className="text-[10px] italic text-slate-500 dark:text-slate-300 flex items-center gap-1 mb-1">
                      <Forward className="w-3 h-3" /> Reenviado
                    </p>
                  )}

                  {/* Quoted Reply */}
                  {msg.replyToId && !msg.deletedForAll && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        scrollToMessage(msg.replyToId!);
                      }}
                      className="w-full text-left mb-1.5 px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-black/25 border-l-4 border-emerald-500 cursor-pointer"
                    >
                      <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 truncate">
                        {msg.replyToSender || 'Mensaje'}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {msg.replyToPreview || 'Adjunto'}
                      </p>
                    </button>
                  )}

                  {/* Message Body / Media */}
                  {msg.deletedForAll ? (
                    <p className="text-xs italic text-slate-500 dark:text-slate-300">
                      Este mensaje fue eliminado.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {msg.messageType === 'image' && hasSafeUrl && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenLightbox(msg);
                          }}
                          className="block rounded-xl overflow-hidden max-w-xs cursor-pointer"
                        >
                          <img
                            src={msg.attachmentUrl}
                            alt={msg.attachmentName || 'Imagen adjunta'}
                            className="max-h-64 w-auto object-cover rounded-xl"
                          />
                        </button>
                      )}

                      {msg.messageType === 'video' && hasSafeUrl && (
                        <video
                          controls
                          src={msg.attachmentUrl}
                          className="max-h-64 w-full max-w-xs rounded-xl bg-black"
                        />
                      )}

                      {(msg.messageType === 'audio' || msg.isVoiceNote) && (
                        <div className="flex items-center gap-2 py-1 min-w-[210px]">
                          <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <Mic className="w-4 h-4" />
                          </div>
                          {hasSafeUrl ? (
                            <audio controls src={msg.attachmentUrl} className="h-8 max-w-[220px]" />
                          ) : (
                            <span className="text-xs text-slate-600 dark:text-slate-200">
                              Nota de voz {msg.audioDurationSec ? `(${msg.audioDurationSec}s)` : ''}
                            </span>
                          )}
                        </div>
                      )}

                      {msg.messageType === 'document' && (
                        <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-black/5 dark:bg-black/25 border border-black/5 dark:border-white/10">
                          <div className="flex items-center gap-2 min-w-0">
                            {msg.attachmentName?.toLowerCase().endsWith('.xls') ||
                            msg.attachmentName?.toLowerCase().endsWith('.xlsx') ||
                            msg.attachmentName?.toLowerCase().endsWith('.csv') ? (
                              <FileSpreadsheet className="w-6 h-6 text-emerald-600 shrink-0" />
                            ) : (
                              <FileText className="w-6 h-6 text-rose-500 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">
                                {msg.attachmentName || 'Documento adjunto'}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-300">
                                {formatFileSize(msg.attachmentSize) || 'Archivo'}
                              </p>
                            </div>
                          </div>
                          {hasSafeUrl && (
                            <a
                              href={msg.attachmentUrl}
                              download={msg.attachmentName || 'archivo'}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-white text-slate-700 dark:text-slate-200 shrink-0"
                              title="Descargar archivo"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      )}

                      {msg.body && (
                        <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words">
                          {msg.body}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Footer: Edited + Timestamp + Ticks */}
                  <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-500 dark:text-slate-300/80">
                    {msg.editedAt && !msg.deletedForAll && <span>Editado</span>}
                    <span>{formatChatTime(msg.createdAt)}</span>
                    {isOwn && !msg.deletedForAll && (
                      isReadByOther ? (
                        <CheckCheck className="w-3.5 h-3.5 text-sky-500" aria-label="Leído" />
                      ) : isDeliveredToOther ? (
                        <CheckCheck className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" aria-label="Entregado" />
                      ) : (
                        <Check className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" aria-label="Enviado" />
                      )
                    )}
                  </div>

                  {/* Hover Action Triggers */}
                  {!selectionMode && !msg.deletedForAll && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute top-1 ${
                        isOwn ? '-left-16' : '-right-16'
                      } opacity-0 group-hover:opacity-100 focus-within:opacity-100 flex items-center gap-0.5 bg-white/95 dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 rounded-lg shadow px-1 py-0.5 transition-opacity z-10`}
                    >
                      <button
                        type="button"
                        title="Reaccionar"
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveReactionPickerId((id) => (id === msg.id ? null : msg.id));
                        }}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <SmilePlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Más opciones"
                        onClick={() => {
                          setActiveReactionPickerId(null);
                          setOpenMenuId((id) => (id === msg.id ? null : msg.id));
                        }}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Quick Reaction Strip */}
                  {activeReactionPickerId === msg.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute -top-10 ${
                        isOwn ? 'right-0' : 'left-0'
                      } z-30 flex items-center gap-1 px-2 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg`}
                    >
                      {QUICK_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            onReactMessage(msg.id, emoji);
                            setActiveReactionPickerId(null);
                          }}
                          className="text-base hover:scale-125 transition-transform px-0.5 cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Context Actions Dropdown */}
                  {openMenuId === msg.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute top-7 ${
                        isOwn ? 'right-0' : 'left-0'
                      } z-30 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1 text-xs`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onReplyMessage(msg);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Reply className="w-3.5 h-3.5" /> Responder
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void handleCopyText(msg.body || msg.attachmentName || '');
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copiar texto
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onForwardMessages([msg]);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Forward className="w-3.5 h-3.5" /> Reenviar
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            onEditMessage(msg);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Editar mensaje
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectionMode(true);
                          setSelectedIds(new Set([msg.id]));
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <CheckSquare className="w-3.5 h-3.5" /> Seleccionar varios
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteDialogMsg(msg);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Eliminar
                      </button>
                    </div>
                  )}

                  {/* Reactions Pill Strip */}
                  {reactionEntries.length > 0 && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`flex flex-wrap gap-1 mt-1.5 ${
                        isOwn ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {reactionEntries.map(([emoji, uids]) => {
                        const mine = uids.includes(currentUser.uid);
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => onReactMessage(msg.id, emoji)}
                            className={`px-1.5 py-0.5 rounded-full text-[11px] flex items-center gap-1 border cursor-pointer ${
                              mine
                                ? 'bg-emerald-100 dark:bg-emerald-500/30 border-emerald-400 text-emerald-900 dark:text-emerald-100'
                                : 'bg-white/90 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <span>{emoji}</span>
                            {uids.length > 1 && <span className="font-semibold">{uids.length}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {!canDeleteAll && null}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomAnchorRef} />
      </div>

      {/* Scroll to Bottom Floating Button */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={() => {
            isAtBottomRef.current = true;
            setUnseenCountWhileScrolled(0);
            bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="absolute bottom-4 right-4 z-20 px-3 py-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          {unseenCountWhileScrolled > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px]">
              {unseenCountWhileScrolled}
            </span>
          )}
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Delete Confirmation Modal */}
      {deleteDialogMsg && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              ¿Eliminar mensaje?
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Elige si deseas ocultarlo solo de tu vista o eliminarlo para todos los integrantes del chat.
            </p>
            <div className="flex flex-col gap-2">
              {canDeleteMessageForAll(
                deleteDialogMsg,
                conversation,
                currentUser.uid,
                effectiveRole
              ) && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteMessage(deleteDialogMsg.id, 'all');
                    setDeleteDialogMsg(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Eliminar para todos
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onDeleteMessage(deleteDialogMsg.id, 'me');
                  setDeleteDialogMsg(null);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
              >
                Eliminar para mí
              </button>
              <button
                type="button"
                onClick={() => setDeleteDialogMsg(null)}
                className="w-full py-2 rounded-xl text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
