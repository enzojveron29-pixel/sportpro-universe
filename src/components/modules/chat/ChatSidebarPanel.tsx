import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BellOff,
  Camera,
  Check,
  CheckCheck,
  FileText,
  Filter,
  MessageSquarePlus,
  Mic,
  MoreVertical,
  Pin,
  PinOff,
  Search,
  Star,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  ChatConversation,
  ChatMessage,
  ChatPresenceUser,
  ChatUserPrefs,
  UserProfile,
} from '../../../types/sportpro';
import {
  formatChatTime,
  formatConversationDateLabel,
  InstitutionalContact,
  isStaffChatRole,
} from '../../../lib/chatService';
import { ChatAvatar } from './ChatAvatar';

export type ConversationFilter = 'all' | 'unread' | 'groups' | 'favorites' | 'archived';

interface ChatSidebarPanelProps {
  currentUser: UserProfile;
  effectiveRole: string;
  institutionName: string;
  conversations: ChatConversation[];
  messages: ChatMessage[];
  presenceByUid: Map<string, ChatPresenceUser>;
  contacts: InstitutionalContact[];
  prefs: ChatUserPrefs;
  activeConvId: string | null;
  wsConnected: boolean;
  onSelectConversation: (convId: string, scrollToMessageId?: string) => void;
  onStartDirectChat: (contact: InstitutionalContact) => void;
  onOpenNewGroup: () => void;
  onOpenUserProfile: () => void;
  onTogglePrefList: (field: 'pinnedConvIds' | 'archivedConvIds' | 'mutedConvIds' | 'favoriteConvIds', convId: string) => void;
}

export const ChatSidebarPanel: React.FC<ChatSidebarPanelProps> = ({
  currentUser,
  effectiveRole,
  institutionName,
  conversations,
  messages,
  presenceByUid,
  contacts,
  prefs,
  activeConvId,
  wsConnected,
  onSelectConversation,
  onStartDirectChat,
  onOpenNewGroup,
  onOpenUserProfile,
  onTogglePrefList,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [globalSearchMode, setGlobalSearchMode] = useState(false);
  const [senderFilter, setSenderFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [menuConvId, setMenuConvId] = useState<string | null>(null);
  const [newChatDropdownOpen, setNewChatDropdownOpen] = useState(false);

  const canCreateGroups = isStaffChatRole(effectiveRole);

  const unreadByConv = useMemo(() => {
    const map = new Map<string, number>();
    for (const msg of messages) {
      if (msg.hiddenForUids?.includes(currentUser.uid)) continue;
      if (msg.senderUid === currentUser.uid) continue;
      const alreadyRead =
        msg.readBy?.includes(currentUser.uid) ||
        (prefs.lastReadByConv[msg.channelId] && msg.createdAt <= prefs.lastReadByConv[msg.channelId]);
      if (!alreadyRead) {
        map.set(msg.channelId, (map.get(msg.channelId) ?? 0) + 1);
      }
    }
    return map;
  }, [messages, currentUser.uid, prefs.lastReadByConv]);

  const lastMessageByConv = useMemo(() => {
    const map = new Map<string, ChatMessage>();
    for (const msg of messages) {
      if (msg.hiddenForUids?.includes(currentUser.uid)) continue;
      const prev = map.get(msg.channelId);
      if (!prev || msg.createdAt >= prev.createdAt) {
        map.set(msg.channelId, msg);
      }
    }
    return map;
  }, [messages, currentUser.uid]);

  const getDirectPeer = (conv: ChatConversation): InstitutionalContact | undefined => {
    if (conv.type !== 'direct') return undefined;
    const peerUid = conv.memberUids.find((u) => u !== currentUser.uid);
    if (!peerUid) return undefined;
    const fromRoster = contacts.find((c) => c.uid === peerUid);
    if (fromRoster) return fromRoster;
    const p = presenceByUid.get(peerUid);
    if (p) {
      return {
        uid: p.uid,
        displayName: p.displayName,
        role: p.role,
        avatarUrl: p.avatarUrl,
        online: p.online,
        availability: p.availability,
        lastSeenAt: p.lastSeenAt,
      };
    }
    return undefined;
  };

  const typingByConv = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of presenceByUid.values()) {
      if (p.uid !== currentUser.uid && p.typingInConvId) {
        map.set(p.typingInConvId, p.displayName);
      }
    }
    return map;
  }, [presenceByUid, currentUser.uid]);

  const { pinnedList, recentList, earlierList } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    const recentCutoffMs = nowMs - 24 * 60 * 60 * 1000;

    const filtered = conversations
      .filter((conv) => {
        const isArchived = prefs.archivedConvIds.includes(conv.id);
        if (filter === 'archived') return isArchived;
        if (isArchived) return false;
        if (filter === 'unread') return (unreadByConv.get(conv.id) ?? 0) > 0;
        if (filter === 'groups') return conv.type === 'group' || conv.type === 'channel';
        if (filter === 'favorites') return prefs.favoriteConvIds.includes(conv.id);
        return true;
      })
      .filter((conv) => {
        if (!q) return true;
        const peer = getDirectPeer(conv);
        const targetText = `${conv.title} ${conv.sectorTag ?? ''} ${peer?.displayName ?? ''} ${peer?.role ?? ''} ${conv.lastMessageText}`.toLowerCase();
        return targetText.includes(q);
      })
      .sort((a, b) => (b.lastMessageAt || b.updatedAt).localeCompare(a.lastMessageAt || a.updatedAt));

    const pinned: ChatConversation[] = [];
    const recent: ChatConversation[] = [];
    const earlier: ChatConversation[] = [];

    for (const conv of filtered) {
      if (prefs.pinnedConvIds.includes(conv.id) && filter !== 'archived') {
        pinned.push(conv);
      } else {
        const ts = Date.parse(conv.lastMessageAt || conv.updatedAt || '');
        if (!Number.isNaN(ts) && ts >= recentCutoffMs) {
          recent.push(conv);
        } else {
          earlier.push(conv);
        }
      }
    }
    return { pinnedList: pinned, recentList: recent, earlierList: earlier };
  }, [conversations, prefs, filter, searchQuery, unreadByConv, contacts, presenceByUid]);

  const matchingContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q && !newChatDropdownOpen) return [];
    return contacts.filter((c) =>
      !q || `${c.displayName} ${c.role} ${c.area ?? ''}`.toLowerCase().includes(q)
    );
  }, [contacts, searchQuery, newChatDropdownOpen]);

  const globalMessagesResults = useMemo(() => {
    if (!globalSearchMode) return [];
    const q = searchQuery.trim().toLowerCase();
    const convMap = new Map(conversations.map((c) => [c.id, c]));
    return messages
      .filter((m) => {
        if (m.hiddenForUids?.includes(currentUser.uid) || m.deletedForAll) return false;
        if (!convMap.has(m.channelId)) return false;
        if (senderFilter !== 'all' && m.senderUid !== senderFilter) return false;
        if (dateFrom && m.createdAt.slice(0, 10) < dateFrom) return false;
        if (dateTo && m.createdAt.slice(0, 10) > dateTo) return false;
        if (!q) return false;
        return `${m.body} ${m.attachmentName ?? ''} ${m.senderName}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 40)
      .map((m) => ({
        msg: m,
        conv: convMap.get(m.channelId)!,
      }));
  }, [globalSearchMode, searchQuery, messages, conversations, currentUser.uid, senderFilter, dateFrom, dateTo]);

  const uniqueSenders = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of messages) {
      map.set(m.senderUid, m.senderName);
    }
    return Array.from(map.entries());
  }, [messages]);

  const renderConversationRow = (conv: ChatConversation) => {
    const peer = getDirectPeer(conv);
    const displayTitle = conv.type === 'direct' && peer ? peer.displayName : conv.title;
    const avatarUrl = conv.type === 'direct' && peer ? peer.avatarUrl : conv.avatarUrl;
    const isActive = activeConvId === conv.id;
    const isPinned = prefs.pinnedConvIds.includes(conv.id);
    const isMuted = prefs.mutedConvIds.includes(conv.id);
    const isFav = prefs.favoriteConvIds.includes(conv.id);
    const isArchived = prefs.archivedConvIds.includes(conv.id);
    const unread = unreadByConv.get(conv.id) ?? 0;
    const lastMsg = lastMessageByConv.get(conv.id);
    const typingUser = typingByConv.get(conv.id);
    const lastTime = formatConversationDateLabel(lastMsg?.createdAt || conv.lastMessageAt);

    const previewMsgType = lastMsg?.messageType || conv.lastMessageType || 'text';
    const isOwnLast = lastMsg?.senderUid === currentUser.uid;
    const isReadByOther = Boolean(lastMsg?.readBy && lastMsg.readBy.some((u) => u !== currentUser.uid));
    const isDeliveredToOther = Boolean(
      lastMsg?.deliveredTo && lastMsg.deliveredTo.some((u) => u !== currentUser.uid)
    );

    return (
      <div
        key={conv.id}
        className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
          isActive
            ? 'bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30'
            : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
        }`}
        onClick={() => {
          setMenuConvId(null);
          onSelectConversation(conv.id);
        }}
      >
        <ChatAvatar
          name={displayTitle}
          avatarUrl={avatarUrl}
          type={conv.type}
          size="md"
          online={peer?.online}
          availability={peer?.availability}
          showOnlineDot={conv.type === 'direct'}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {displayTitle}
              </p>
              {isFav && <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />}
            </div>
            <span
              className={`text-[11px] shrink-0 ${
                unread > 0
                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {lastTime}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-0.5">
            <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              {typingUser ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium truncate">
                  {conv.type === 'direct' ? 'escribiendo...' : `${typingUser.split(' ')[0]} está escribiendo...`}
                </span>
              ) : (
                <>
                  {isOwnLast && !lastMsg?.deletedForAll && (
                    isReadByOther ? (
                      <CheckCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    ) : isDeliveredToOther ? (
                      <CheckCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )
                  )}
                  {previewMsgType === 'image' && <Camera className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                  {previewMsgType === 'video' && <Video className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                  {previewMsgType === 'audio' && <Mic className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                  {previewMsgType === 'document' && <FileText className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                  <span className="truncate">
                    {conv.type !== 'direct' && (lastMsg?.senderName || conv.lastMessageSenderName) && !lastMsg?.deletedForAll
                      ? `${(lastMsg?.senderName || conv.lastMessageSenderName || '').split(' ')[0]}: `
                      : ''}
                    {lastMsg?.deletedForAll ? 'Mensaje eliminado' : lastMsg?.body || conv.lastMessageText}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {isMuted && <BellOff className="w-3.5 h-3.5 text-slate-400" />}
              {isPinned && <Pin className="w-3 h-3 text-slate-400" />}
              {unread > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
              <button
                type="button"
                aria-label="Opciones de conversación"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuConvId((prev) => (prev === conv.id ? null : conv.id));
                }}
                className="p-1 rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 transition-opacity cursor-pointer"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {menuConvId === conv.id && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-3 top-12 z-30 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 text-xs"
          >
            <button
              type="button"
              onClick={() => {
                onTogglePrefList('pinnedConvIds', conv.id);
                setMenuConvId(null);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
              {isPinned ? 'Desfijar chat' : 'Fijar arriba'}
            </button>
            <button
              type="button"
              onClick={() => {
                onTogglePrefList('favoriteConvIds', conv.id);
                setMenuConvId(null);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Star className={`w-3.5 h-3.5 ${isFav ? 'text-amber-500 fill-amber-500' : ''}`} />
              {isFav ? 'Quitar de favoritos' : 'Marcar favorito'}
            </button>
            <button
              type="button"
              onClick={() => {
                onTogglePrefList('mutedConvIds', conv.id);
                setMenuConvId(null);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <BellOff className="w-3.5 h-3.5" />
              {isMuted ? 'Activar notificaciones' : 'Silenciar chat'}
            </button>
            <button
              type="button"
              onClick={() => {
                onTogglePrefList('archivedConvIds', conv.id);
                setMenuConvId(null);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {isArchived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
              {isArchived ? 'Desarchivar chat' : 'Archivar chat'}
            </button>
          </div>
        )}
      </div>
    );
  };

  const totalArchived = prefs.archivedConvIds.length;

  return (
    <aside className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 select-none">
      {/* Top User & Action Header */}
      <div className="px-3.5 py-3 flex items-center justify-between gap-2 bg-slate-50/90 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onOpenUserProfile}
          className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
          title="Perfil y opciones del usuario"
        >
          <ChatAvatar
            name={currentUser.displayName}
            avatarUrl={currentUser.avatarUrl}
            size="sm"
            online={wsConnected}
            availability={prefs.availability}
            showOnlineDot
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              {currentUser.displayName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {prefs.availability} · {effectiveRole}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0 relative">
          <button
            type="button"
            onClick={() => setGlobalSearchMode((v) => !v)}
            title="Búsqueda global de mensajes"
            className={`p-2 rounded-lg text-xs cursor-pointer transition-colors ${
              globalSearchMode
                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Filter className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setNewChatDropdownOpen((v) => !v)}
            title="Nuevo chat individual"
            className={`p-2 rounded-lg cursor-pointer transition-colors ${
              newChatDropdownOpen
                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageSquarePlus className="w-4 h-4" />
          </button>

          {canCreateGroups && (
            <button
              type="button"
              onClick={onOpenNewGroup}
              title="Crear grupo institucional"
              className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
            >
              <Users className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search & Global Search Filters */}
      <div className="px-3 pt-2.5 pb-2 space-y-2 border-b border-slate-200 dark:border-slate-800">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              globalSearchMode
                ? 'Buscar texto en todos los mensajes...'
                : 'Buscar chat, área o integrante...'
            }
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {globalSearchMode ? (
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <select
              value={senderFilter}
              onChange={(e) => setSenderFilter(e.target.value)}
              className="col-span-2 px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
            >
              <option value="all">Remitente: Todos</option>
              {uniqueSenders.map(([uid, name]) => (
                <option key={uid} value={uid}>
                  {name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Desde fecha"
              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Hasta fecha"
              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
            />
          </div>
        ) : (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'unread', label: 'No leídos' },
                { id: 'groups', label: 'Grupos' },
                { id: 'favorites', label: 'Favoritos' },
                ...(totalArchived > 0 ? [{ id: 'archived', label: `Archivados (${totalArchived})` }] : []),
              ] as Array<{ id: ConversationFilter; label: string }>
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filter === chip.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Scrollable List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3">
        {globalSearchMode ? (
          <div className="space-y-1.5 px-1">
            <p className="text-[11px] font-semibold text-slate-400 px-2">
              {searchQuery.trim()
                ? `${globalMessagesResults.length} mensajes encontrados`
                : 'Escribe una palabra clave para buscar en todos tus chats'}
            </p>
            {globalMessagesResults.map(({ msg, conv }) => (
              <button
                key={msg.id}
                type="button"
                onClick={() => {
                  setGlobalSearchMode(false);
                  onSelectConversation(conv.id, msg.id);
                }}
                className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-100 dark:border-slate-800 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                    {conv.title}
                  </span>
                  <span>
                    {msg.createdAt.slice(0, 10)} · {formatChatTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                  {msg.senderName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                  {msg.body || msg.attachmentName}
                </p>
              </button>
            ))}
          </div>
        ) : (
          <>
            {/* Quick Contact Launcher when initiating a DM or searching contacts */}
            {(newChatDropdownOpen || searchQuery.trim().length > 0) && matchingContacts.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between px-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                    Contactos de {institutionName}
                  </p>
                  {newChatDropdownOpen && (
                    <button
                      type="button"
                      onClick={() => setNewChatDropdownOpen(false)}
                      className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Cerrar
                    </button>
                  )}
                </div>
                {matchingContacts.slice(0, 6).map((contact) => (
                  <button
                    key={contact.uid}
                    type="button"
                    onClick={() => {
                      setNewChatDropdownOpen(false);
                      setSearchQuery('');
                      onStartDirectChat(contact);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left cursor-pointer"
                  >
                    <ChatAvatar
                      name={contact.displayName}
                      avatarUrl={contact.avatarUrl}
                      size="sm"
                      online={contact.online}
                      availability={contact.availability}
                      showOnlineDot
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {contact.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {contact.role} {contact.area ? `· ${contact.area}` : ''}
                      </p>
                    </div>
                    <UserCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {pinnedList.length > 0 && (
              <div className="space-y-0.5">
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                  <Pin className="w-3 h-3" /> Conversaciones fijadas
                </p>
                {pinnedList.map(renderConversationRow)}
              </div>
            )}

            {recentList.length > 0 && (
              <div className="space-y-0.5">
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Mensajes recientes
                </p>
                {recentList.map(renderConversationRow)}
              </div>
            )}

            {earlierList.length > 0 && (
              <div className="space-y-0.5">
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {filter === 'archived' ? 'Conversaciones archivadas' : 'Anteriores'}
                </p>
                {earlierList.map(renderConversationRow)}
              </div>
            )}

            {pinnedList.length === 0 && recentList.length === 0 && earlierList.length === 0 && (
              <div className="text-center py-10 px-4 text-xs text-slate-400">
                No hay conversaciones que coincidan con este filtro.
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
