import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import {
  ChatAttachmentMeta,
  ChatConversation,
  ChatMessage,
  ChatPresenceUser,
  ChatUserPrefs,
} from '../../types/sportpro';
import {
  buildContactRoster,
  buildDefaultConversations,
  canAccessConversation,
  canPostInConversation,
  DEFAULT_CHAT_PREFS,
  fetchChatSync,
  InstitutionalContact,
  loadLocalChatPrefs,
  markConversationReadRemote,
  patchMessageRemote,
  playSoftChatChime,
  postMessageRemote,
  saveChatUserPrefsRemote,
  subscribeFirestoreChat,
  syncFirestorePresence,
  upsertConversationRemote,
} from '../../lib/chatService';
import { ChatSidebarPanel } from './chat/ChatSidebarPanel';
import { ChatConversationArea } from './chat/ChatConversationArea';
import { ChatComposerBar } from './chat/ChatComposerBar';
import { ChatUserProfileModal } from './chat/ChatUserProfileModal';
import {
  ChatCreateGroupModal,
  ChatForwardModal,
  ChatInfoAndFilesDrawer,
  ChatMediaLightboxModal,
} from './chat/ChatModalsAndInfoDrawer';

export const ChatInstitucionalModule: React.FC = () => {
  const {
    user,
    activeInstitution,
    effectiveRole,
    moduleItems,
    wsConnected,
    sendWsPacket,
    startCall,
    theme,
    toggleTheme,
    updateUserProfile,
    logout,
    addNotification,
    logAudit,
  } = useSportPro();

  const instId = activeInstitution.id;
  const uid = user?.uid ?? 'local_user';

  const [conversations, setConversations] = useState<ChatConversation[]>(() =>
    buildDefaultConversations(instId)
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [presenceList, setPresenceList] = useState<ChatPresenceUser[]>([]);
  const [prefs, setPrefs] = useState<ChatUserPrefs>(() => loadLocalChatPrefs(instId, uid));

  const [activeConvId, setActiveConvId] = useState<string | null>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'general' : null
  );
  const [highlightMessageId, setHighlightMessageId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [newGroupModalOpen, setNewGroupModalOpen] = useState(false);
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);
  const [forwardMessages, setForwardMessages] = useState<ChatMessage[]>([]);
  const [lightboxMsg, setLightboxMsg] = useState<ChatMessage | null>(null);

  const typingTimersRef = useRef<Map<string, number>>(new Map());

  // Accessible conversations filtered strictly by RBAC + membership
  const accessibleConversations = useMemo(
    () =>
      conversations.filter(
        (c) => c.institutionId === instId && canAccessConversation(c, uid, effectiveRole)
      ),
    [conversations, instId, uid, effectiveRole]
  );

  const accessibleConvIdSet = useMemo(
    () => new Set(accessibleConversations.map((c) => c.id)),
    [accessibleConversations]
  );

  const presenceByUid = useMemo(() => {
    const map = new Map<string, ChatPresenceUser>();
    for (const p of presenceList) map.set(p.uid, p);
    return map;
  }, [presenceList]);

  const contacts = useMemo(
    () => buildContactRoster(instId, user, presenceList, moduleItems),
    [instId, user, presenceList, moduleItems]
  );

  const activeConversation = useMemo(
    () => accessibleConversations.find((c) => c.id === activeConvId) ?? null,
    [accessibleConversations, activeConvId]
  );

  const activePeerContact = useMemo(() => {
    if (!activeConversation || activeConversation.type !== 'direct') return undefined;
    const peerUid = activeConversation.memberUids.find((u) => u !== uid);
    if (!peerUid) return undefined;
    return contacts.find((c) => c.uid === peerUid);
  }, [activeConversation, uid, contacts]);

  // Initial HTTP Sync + Firestore Real-Time Listeners
  useEffect(() => {
    let cancelled = false;
    setConversations(buildDefaultConversations(instId));
    setPrefs(loadLocalChatPrefs(instId, uid));

    void (async () => {
      const synced = await fetchChatSync(instId, uid, effectiveRole);
      if (cancelled || !synced) return;
      if (synced.conversations.length > 0) setConversations(synced.conversations);
      if (synced.messages.length > 0) setMessages(synced.messages);
      if (synced.presence.length > 0) setPresenceList(synced.presence);
      if (synced.prefs) setPrefs({ ...DEFAULT_CHAT_PREFS, ...synced.prefs });
    })();

    if (user) {
      void syncFirestorePresence(instId, user, effectiveRole, prefs.availability, true, '');
    }

    const unsubFs = subscribeFirestoreChat(instId, uid, {
      onConversations: (fsConvs) => {
        setConversations((prev) => {
          const map = new Map(prev.map((c) => [c.id, c]));
          for (const c of fsConvs) map.set(c.id, c);
          return Array.from(map.values());
        });
      },
      onMessages: (fsMsgs) => {
        setMessages((prev) => {
          const map = new Map(prev.map((m) => [m.id, m]));
          for (const m of fsMsgs) map.set(m.id, m);
          return Array.from(map.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        });
      },
      onPresence: (fsPres) => {
        setPresenceList((prev) => {
          const map = new Map(prev.map((p) => [p.uid, p]));
          for (const p of fsPres) map.set(p.uid, p);
          return Array.from(map.values());
        });
      },
      onPrefs: (fsPrefs) => {
        setPrefs((prev) => ({ ...prev, ...fsPrefs }));
      },
    });

    return () => {
      cancelled = true;
      unsubFs();
      if (user) {
        void syncFirestorePresence(instId, user, effectiveRole, prefs.availability, false, '');
      }
    };
  }, [instId, uid, effectiveRole]);

  // Real-time WebSocket Event Listener (cross-tab & cross-device)
  useEffect(() => {
    const onWsPacket = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        type: string;
        institutionId?: string;
        senderId?: string;
        senderName?: string;
        payload?: Record<string, unknown>;
      }>).detail;
      if (!detail || (detail.institutionId && detail.institutionId !== instId)) return;

      if (detail.type === 'presence:roster' && Array.isArray(detail.payload?.presence)) {
        setPresenceList((prev) => {
          const prevTyping = new Map(prev.map((p) => [p.uid, p.typingInConvId]));
          const next = (detail.payload!.presence as ChatPresenceUser[]).map((p) => ({
            ...p,
            typingInConvId: p.typingInConvId ?? prevTyping.get(p.uid) ?? '',
          }));
          return next;
        });
      } else if (detail.type === 'chat:typing' && detail.payload) {
        const channelId = String(detail.payload.channelId || '');
        const userId = String(detail.payload.userId || detail.senderId || '');
        const isTyping = Boolean(detail.payload.isTyping);
        if (!userId || userId === uid) return;

        setPresenceList((prev) => {
          const exists = prev.some((p) => p.uid === userId);
          if (!exists) {
            return [
              ...prev,
              {
                uid: userId,
                institutionId: instId,
                displayName: detail.senderName || 'Integrante',
                role: 'Personal',
                online: true,
                availability: 'Disponible',
                lastSeenAt: new Date().toISOString(),
                typingInConvId: isTyping ? channelId : '',
              },
            ];
          }
          return prev.map((p) =>
            p.uid === userId ? { ...p, typingInConvId: isTyping ? channelId : '' } : p
          );
        });

        const existingTimer = typingTimersRef.current.get(userId);
        if (existingTimer) window.clearTimeout(existingTimer);
        if (isTyping) {
          const t = window.setTimeout(() => {
            setPresenceList((prev) =>
              prev.map((p) => (p.uid === userId ? { ...p, typingInConvId: '' } : p))
            );
          }, 3800);
          typingTimersRef.current.set(userId, t);
        }
      } else if (detail.type === 'chat:conversation_upsert' && detail.payload?.conversation) {
        const incomingConv = detail.payload.conversation as ChatConversation;
        setConversations((prev) => {
          const idx = prev.findIndex((c) => c.id === incomingConv.id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = incomingConv;
            return copy;
          }
          return [incomingConv, ...prev];
        });
      } else if (detail.type === 'chat:send' && detail.payload?.message) {
        const incomingMsg = detail.payload.message as ChatMessage;
        setMessages((prev) =>
          prev.some((m) => m.id === incomingMsg.id)
            ? prev.map((m) => (m.id === incomingMsg.id ? incomingMsg : m))
            : [...prev, incomingMsg]
        );

        // Handle notifications & delivery receipt if from another user and accessible
        if (incomingMsg.senderUid !== uid && accessibleConvIdSet.has(incomingMsg.channelId)) {
          const isMuted = prefs.mutedConvIds.includes(incomingMsg.channelId);
          const convObj = conversations.find((c) => c.id === incomingMsg.channelId);
          const isDirect = convObj?.type === 'direct';
          const isMentioned = incomingMsg.mentions?.includes(uid);
          const shouldNotify =
            !isMuted &&
            prefs.availability !== 'Solo urgencias' &&
            (!prefs.notifDirectOnly || isDirect) &&
            (!prefs.notifMentionsOnly || isMentioned || incomingMsg.replyToSender === user?.displayName);

          if (shouldNotify && activeConvId !== incomingMsg.channelId) {
            if (prefs.notifSound) playSoftChatChime();
            addNotification({
              title: `${incomingMsg.senderName} en ${convObj?.title ?? 'Chat'}`,
              body: incomingMsg.body || incomingMsg.attachmentName || 'Archivo adjunto',
              level: 'info',
              moduleId: 'chat',
            });
            if (
              prefs.notifDesktop &&
              typeof Notification !== 'undefined' &&
              Notification.permission === 'granted'
            ) {
              new Notification(`${incomingMsg.senderName} (${convObj?.title ?? 'Chat'})`, {
                body: incomingMsg.body || incomingMsg.attachmentName || 'Nuevo mensaje',
              });
            }
          }

          if (activeConvId === incomingMsg.channelId) {
            void markConversationReadRemote(instId, incomingMsg.channelId, uid, effectiveRole);
          } else {
            void patchMessageRemote(instId, incomingMsg.id, uid, effectiveRole, 'receipt');
          }
        }
      } else if (detail.type === 'chat:message_update' && detail.payload?.message) {
        const updated = detail.payload.message as ChatMessage;
        setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      } else if (detail.type === 'chat:read' && detail.payload) {
        const channelId = String(detail.payload.channelId || '');
        const readerUid = String(detail.payload.readerUid || '');
        const messageIds = Array.isArray(detail.payload.messageIds)
          ? new Set(detail.payload.messageIds.map(String))
          : null;
        if (channelId && readerUid) {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.channelId !== channelId) return m;
              if (messageIds && !messageIds.has(m.id)) return m;
              return {
                ...m,
                deliveredTo: Array.from(new Set([...(m.deliveredTo ?? []), readerUid])),
                readBy: Array.from(new Set([...(m.readBy ?? []), readerUid])),
              };
            })
          );
        }
      }
    };

    window.addEventListener('sportpro-ws-packet', onWsPacket);
    return () => window.removeEventListener('sportpro-ws-packet', onWsPacket);
  }, [
    instId,
    uid,
    effectiveRole,
    activeConvId,
    accessibleConvIdSet,
    conversations,
    prefs,
    user?.displayName,
    addNotification,
  ]);

  // Mark active conversation read whenever opened
  useEffect(() => {
    if (!activeConvId) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.channelId === activeConvId && !m.readBy?.includes(uid)
          ? {
              ...m,
              deliveredTo: Array.from(new Set([...(m.deliveredTo ?? []), uid])),
              readBy: Array.from(new Set([...(m.readBy ?? []), uid])),
            }
          : m
      )
    );
    setPrefs((prev) => ({
      ...prev,
      lastReadByConv: { ...prev.lastReadByConv, [activeConvId]: new Date().toISOString() },
    }));
    void markConversationReadRemote(instId, activeConvId, uid, effectiveRole);
  }, [activeConvId, instId, uid, effectiveRole]);

  const handleUpdatePrefs = useCallback(
    (patch: Partial<ChatUserPrefs>) => {
      if (
        patch.notifDesktop &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'default'
      ) {
        void Notification.requestPermission();
      }
      setPrefs((prev) => {
        const next: ChatUserPrefs = { ...prev, ...patch };
        void saveChatUserPrefsRemote(instId, uid, next);
        if (patch.availability) {
          sendWsPacket('presence:availability', { availability: patch.availability });
          if (user) {
            void syncFirestorePresence(instId, user, effectiveRole, patch.availability, true, '');
          }
        }
        return next;
      });
    },
    [instId, uid, sendWsPacket, user, effectiveRole]
  );

  const handleTogglePrefList = useCallback(
    (
      field: 'pinnedConvIds' | 'archivedConvIds' | 'mutedConvIds' | 'favoriteConvIds',
      convId: string
    ) => {
      setPrefs((prev) => {
        const list = prev[field];
        const nextList = list.includes(convId)
          ? list.filter((id) => id !== convId)
          : [...list, convId];
        const next = { ...prev, [field]: nextList };
        void saveChatUserPrefsRemote(instId, uid, next);
        return next;
      });
    },
    [instId, uid]
  );

  const handleSelectConversation = (convId: string, scrollToMessageId?: string) => {
    setActiveConvId(convId);
    setHighlightMessageId(scrollToMessageId ?? null);
    setReplyTo(null);
    setEditingMsg(null);
  };

  const handleStartDirectChat = async (contact: InstitutionalContact) => {
    const existing = accessibleConversations.find(
      (c) =>
        c.type === 'direct' &&
        c.memberUids.includes(uid) &&
        c.memberUids.includes(contact.uid)
    );
    if (existing) {
      setActiveConvId(existing.id);
      return;
    }

    const pair = [uid, contact.uid].sort();
    const convId = `dm_${pair[0].slice(0, 24)}_${pair[1].slice(0, 24)}`;
    const now = new Date().toISOString();
    const newConv: ChatConversation = {
      id: convId,
      institutionId: instId,
      type: 'direct',
      title: contact.displayName,
      description: `Conversación directa con ${contact.displayName} (${contact.role})`,
      avatarUrl: contact.avatarUrl,
      createdBy: uid,
      adminUids: [uid, contact.uid],
      memberUids: [uid, contact.uid],
      allowedRoles: ['Todos'],
      onlyAdminsCanPost: false,
      lastMessageText: 'Conversación iniciada',
      lastMessageAt: now,
      lastMessageType: 'text',
      createdAt: now,
      updatedAt: now,
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConvId(newConv.id);
    await upsertConversationRemote(instId, uid, effectiveRole, newConv);
  };

  const handleCreateOrUpdateConversation = async (convPatch: Partial<ChatConversation>) => {
    const now = new Date().toISOString();
    const saved = await upsertConversationRemote(instId, uid, effectiveRole, convPatch);
    const convToStore: ChatConversation =
      saved ??
      ({
        id: convPatch.id || `grp_${Date.now()}`,
        institutionId: instId,
        type: convPatch.type || 'group',
        title: convPatch.title || 'Grupo Institucional',
        description: convPatch.description || '',
        avatarUrl: convPatch.avatarUrl,
        sectorTag: convPatch.sectorTag,
        createdBy: uid,
        adminUids: convPatch.adminUids ?? [uid],
        memberUids: convPatch.memberUids ?? [uid],
        allowedRoles: convPatch.allowedRoles ?? ['Todos'],
        onlyAdminsCanPost: Boolean(convPatch.onlyAdminsCanPost),
        lastMessageText: convPatch.lastMessageText || 'Grupo actualizado',
        lastMessageAt: convPatch.lastMessageAt || now,
        lastMessageSenderName: convPatch.lastMessageSenderName,
        lastMessageType: convPatch.lastMessageType || 'text',
        createdAt: now,
        updatedAt: now,
      } satisfies ChatConversation);

    setConversations((prev) => {
      const idx = prev.findIndex((c) => c.id === convToStore.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], ...convToStore };
        return copy;
      }
      return [convToStore, ...prev];
    });
    if (!activeConvId || convToStore.id !== activeConvId) {
      setActiveConvId(convToStore.id);
    }
    logAudit(
      'Chat Institucional',
      'chat',
      `Grupo/Canal "${convToStore.title}" creado o actualizado por ${user?.displayName ?? 'Usuario'}.`
    );
  };

  const handleSendMessage = async (payload: {
    body: string;
    attachment?: ChatAttachmentMeta;
    replyTo?: ChatMessage | null;
    mentions?: string[];
  }) => {
    if (!activeConversation || !user) return;
    const now = new Date().toISOString();
    const msgType = payload.attachment?.kind ?? 'text';
    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      institutionId: instId,
      channelId: activeConversation.id,
      senderUid: uid,
      senderName: user.displayName,
      senderRole: effectiveRole,
      body: payload.body,
      messageType: msgType,
      attachmentName: payload.attachment?.name,
      attachmentUrl: payload.attachment?.url,
      attachmentMime: payload.attachment?.mimeType,
      attachmentSize: payload.attachment?.sizeBytes,
      audioDurationSec: payload.attachment?.durationSec,
      isVoiceNote: payload.attachment?.kind === 'audio',
      replyToId: payload.replyTo?.id,
      replyToSender: payload.replyTo?.senderName,
      replyToPreview: payload.replyTo?.body || payload.replyTo?.attachmentName,
      mentions: payload.mentions,
      deliveredTo: [uid],
      readBy: [uid],
      allowedRoles: activeConversation.allowedRoles,
      participantUids:
        activeConversation.type === 'direct' ? activeConversation.memberUids : undefined,
      createdAt: now,
      updatedAt: now,
    };

    setMessages((prev) => [...prev, newMsg]);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              lastMessageText:
                msgType === 'image'
                  ? `Imagen: ${newMsg.attachmentName}`
                  : msgType === 'video'
                  ? `Video: ${newMsg.attachmentName}`
                  : msgType === 'audio'
                  ? `Nota de voz (${newMsg.audioDurationSec ?? 0}s)`
                  : msgType === 'document'
                  ? `Archivo: ${newMsg.attachmentName}`
                  : newMsg.body.slice(0, 120),
              lastMessageAt: now,
              lastMessageSenderName: user.displayName,
              lastMessageType: msgType,
              updatedAt: now,
            }
          : c
      )
    );

    const saved = await postMessageRemote(instId, uid, effectiveRole, newMsg, activeConversation);
    if (saved) {
      setMessages((prev) => prev.map((m) => (m.id === newMsg.id ? saved : m)));
    } else {
      sendWsPacket('chat:send', { message: newMsg });
    }
  };

  const handleSaveEdit = async (msgId: string, newBody: string) => {
    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, body: newBody, editedAt: now, updatedAt: now } : m
      )
    );
    await patchMessageRemote(instId, msgId, uid, effectiveRole, 'edit', { body: newBody });
  };

  const handleDeleteMessage = async (msgId: string, scope: 'me' | 'all') => {
    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        if (scope === 'all') {
          return {
            ...m,
            deletedForAll: true,
            body: 'Este mensaje fue eliminado.',
            attachmentUrl: undefined,
            attachmentName: undefined,
            updatedAt: now,
          };
        }
        return {
          ...m,
          hiddenForUids: Array.from(new Set([...(m.hiddenForUids ?? []), uid])),
        };
      })
    );
    await patchMessageRemote(
      instId,
      msgId,
      uid,
      effectiveRole,
      scope === 'all' ? 'delete_all' : 'delete_me'
    );
  };

  const handleReactMessage = async (msgId: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        const nextReactions: Record<string, string[]> = { ...(m.reactions ?? {}) };
        const users = new Set(nextReactions[emoji] ?? []);
        if (users.has(uid)) users.delete(uid);
        else users.add(uid);
        if (users.size === 0) delete nextReactions[emoji];
        else nextReactions[emoji] = Array.from(users);
        return { ...m, reactions: nextReactions };
      })
    );
    await patchMessageRemote(instId, msgId, uid, effectiveRole, 'react', { emoji });
  };

  const handleConfirmForward = async (targetConvIds: string[]) => {
    if (!user) return;
    for (const targetId of targetConvIds) {
      const targetConv = accessibleConversations.find((c) => c.id === targetId);
      if (!targetConv || !canPostInConversation(targetConv, uid, effectiveRole)) continue;
      for (const orig of forwardMessages) {
        const now = new Date().toISOString();
        const fwdMsg: ChatMessage = {
          id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          institutionId: instId,
          channelId: targetId,
          senderUid: uid,
          senderName: user.displayName,
          senderRole: effectiveRole,
          body: orig.body,
          messageType: orig.messageType ?? 'text',
          attachmentName: orig.attachmentName,
          attachmentUrl: orig.attachmentUrl,
          attachmentMime: orig.attachmentMime,
          attachmentSize: orig.attachmentSize,
          audioDurationSec: orig.audioDurationSec,
          isVoiceNote: orig.isVoiceNote,
          forwardedFrom: orig.senderName,
          deliveredTo: [uid],
          readBy: [uid],
          createdAt: now,
          updatedAt: now,
        };
        setMessages((prev) => [...prev, fwdMsg]);
        await postMessageRemote(instId, uid, effectiveRole, fwdMsg, targetConv);
      }
    }
  };

  const handleTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!activeConversation) return;
      sendWsPacket('chat:typing', {
        channelId: activeConversation.id,
        userId: uid,
        isTyping,
      });
    },
    [activeConversation, sendWsPacket, uid]
  );

  if (!user) return null;

  const isDark = theme === 'dark';

  return (
    <div
      style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      className={`h-[calc(100vh-9.5rem)] min-h-[520px] flex overflow-hidden ${
        isDark ? 'sp-neon-card' : 'rounded-2xl border border-slate-200 bg-white shadow-sm'
      }`}
    >
      {/* Left Conversation List (hidden on mobile when a thread is open) */}
      <div
        className={`w-full lg:w-88 xl:w-96 shrink-0 h-full ${
          activeConversation ? 'hidden lg:block' : 'block'
        }`}
      >
        <ChatSidebarPanel
          currentUser={user}
          effectiveRole={effectiveRole}
          institutionName={activeInstitution.name}
          conversations={accessibleConversations}
          messages={messages}
          presenceByUid={presenceByUid}
          contacts={contacts}
          prefs={prefs}
          activeConvId={activeConvId}
          wsConnected={wsConnected}
          onSelectConversation={handleSelectConversation}
          onStartDirectChat={handleStartDirectChat}
          onOpenNewGroup={() => setNewGroupModalOpen(true)}
          onOpenUserProfile={() => setProfileModalOpen(true)}
          onTogglePrefList={handleTogglePrefList}
        />
      </div>

      {/* Main Conversation Thread */}
      <div
        className={`flex-1 min-w-0 h-full flex flex-col ${
          activeConversation ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {activeConversation ? (
          <>
            <div className="flex-1 min-h-0">
              <ChatConversationArea
                currentUser={user}
                effectiveRole={effectiveRole}
                conversation={activeConversation}
                messages={messages}
                peerContact={activePeerContact}
                presenceByUid={presenceByUid}
                isMuted={prefs.mutedConvIds.includes(activeConversation.id)}
                highlightMessageId={highlightMessageId}
                onBackMobile={() => {
                  setActiveConvId(null);
                  setInfoDrawerOpen(false);
                }}
                onOpenInfoDrawer={() => setInfoDrawerOpen((v) => !v)}
                onStartCall={startCall}
                onReplyMessage={(msg) => {
                  setEditingMsg(null);
                  setReplyTo(msg);
                }}
                onEditMessage={(msg) => {
                  setReplyTo(null);
                  setEditingMsg(msg);
                }}
                onReactMessage={(msgId, emoji) => void handleReactMessage(msgId, emoji)}
                onDeleteMessage={(msgId, scope) => void handleDeleteMessage(msgId, scope)}
                onForwardMessages={(msgs) => setForwardMessages(msgs)}
                onOpenLightbox={(msg) => setLightboxMsg(msg)}
              />
            </div>

            <ChatComposerBar
              institutionId={instId}
              conversation={activeConversation}
              canPost={canPostInConversation(activeConversation, uid, effectiveRole)}
              contacts={contacts}
              replyTo={replyTo}
              editingMsg={editingMsg}
              onCancelReply={() => setReplyTo(null)}
              onCancelEdit={() => setEditingMsg(null)}
              onTypingChange={handleTypingChange}
              onSendMessage={handleSendMessage}
              onSaveEdit={handleSaveEdit}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50 dark:bg-slate-950/50">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
              <MessageSquare className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Chat Institucional · {activeInstitution.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1.5">
              Selecciona una conversación, busca contactos de la institución o crea grupos por departamento con sincronización en tiempo real.
            </p>
          </div>
        )}
      </div>

      {/* Contact / Group Info & Shared Files Drawer */}
      {activeConversation && infoDrawerOpen && (
        <ChatInfoAndFilesDrawer
          open={infoDrawerOpen}
          onClose={() => setInfoDrawerOpen(false)}
          conversation={activeConversation}
          messages={messages}
          currentUser={user}
          effectiveRole={effectiveRole}
          peerContact={activePeerContact}
          contacts={contacts}
          prefs={prefs}
          onTogglePrefList={handleTogglePrefList}
          onUpdateConversation={handleCreateOrUpdateConversation}
          onOpenLightbox={(msg) => setLightboxMsg(msg)}
        />
      )}

      {/* User Profile & Preferences Modal */}
      <ChatUserProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={user}
        effectiveRole={effectiveRole}
        institutionId={instId}
        institutionName={activeInstitution.name}
        prefs={prefs}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSaveProfile={updateUserProfile}
        onUpdatePrefs={handleUpdatePrefs}
        onLogout={logout}
      />

      {/* Create Institutional Group Modal */}
      <ChatCreateGroupModal
        open={newGroupModalOpen}
        onClose={() => setNewGroupModalOpen(false)}
        institutionId={instId}
        currentUser={user}
        contacts={contacts}
        onCreateGroup={handleCreateOrUpdateConversation}
      />

      {/* Forward Messages Modal */}
      <ChatForwardModal
        messages={forwardMessages}
        conversations={accessibleConversations}
        onClose={() => setForwardMessages([])}
        onConfirmForward={handleConfirmForward}
      />

      {/* Image / Video Lightbox Modal */}
      <ChatMediaLightboxModal message={lightboxMsg} onClose={() => setLightboxMsg(null)} />
    </div>
  );
};
