import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  Flag,
  HelpCircle,
  Inbox,
  LayoutGrid,
  Mail,
  MailOpen,
  Menu,
  MessageSquare,
  MessagesSquare,
  OctagonAlert,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tag,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  AudienceSegment,
  ComunidadStoreState,
} from '../../../lib/comunidadUtils';
import {
  GMAIL_AUDIENCE_COUNTS,
  GmailBackdropMode,
  GmailCategoryTab,
  GmailFolder,
  GmailLabel,
  GmailMailboxState,
  GmailMessage,
  GmailMetaOverride,
  GmailPresenceStatus,
  GmailRecipientSuggestion,
  LABEL_COLOR_PALETTE,
  SOURCE_MODULE_LABELS,
  buildGmailStorageKey,
  buildOfficialEmailFromGmail,
  buildUnifiedGmailMessages,
  formatGmailDate,
  loadGmailMailbox,
  makeSnippet,
  saveGmailMailbox,
} from '../../../lib/gmailService';
import { MediaAttachment, saveEntityMedia } from '../../../lib/mediaUtils';
import { useSportPro } from '../../../context/SportProContext';
import { useCentralPersonasRegistry } from '../../../lib/personasFirestore';
import { useOptionalHelpCenter } from '../../../context/HelpCenterContext';
import { GmailComposeModal, ComposeDraftPayload } from './GmailComposeModal';
import { GmailOfficialTemplateView } from './GmailOfficialTemplateView';
import { GmailThreadView } from './GmailThreadView';

interface EmailOficialModuleProps {
  store: ComunidadStoreState;
  updateStore: (updater: (prev: ComunidadStoreState) => ComunidadStoreState) => void;
  onSync: (title: string, subtitle: string, metric?: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const PAGE_SIZE = 50;
const SCENIC_BACKDROP_URL = '/src/assets/images/muro_training_sunset_1796851686436.jpg';

const PRESENCE_META: Record<GmailPresenceStatus, { label: string; dot: string }> = {
  activo: { label: 'Activo', dot: 'bg-emerald-500' },
  ausente: { label: 'Ausente', dot: 'bg-amber-400' },
  no_molestar: { label: 'No molestar', dot: 'bg-rose-500' },
};

export const EmailOficialModule: React.FC<EmailOficialModuleProps> = ({
  store,
  updateStore,
  onSync,
  onToast,
  isDark,
}) => {
  const {
    activeInstitution,
    user,
    effectiveRole,
    notifications,
    moduleItems,
    navigateTo,
    startCall,
    markNotificationRead,
    setNotificationsDrawerOpen,
    isModuleAllowed,
  } = useSportPro();
  const helpCenter = useOptionalHelpCenter();
  const registry = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole);

  const instName = activeInstitution.name || 'Institución Deportiva';
  const instCode = activeInstitution.code || activeInstitution.crestInitials || 'SP';
  const instRubro = activeInstitution.rubro || 'Deporte General';
  const instAddress = activeInstitution.address || 'Complejo Deportivo Central';
  const domainPart = instCode.toLowerCase().replace(/[^a-z0-9]/g, '') || 'club';
  const senderEmail = `${domainPart}@sportpro.oficial`;
  const userName = user?.displayName || 'Dirección SportPro';
  const userEmail = user?.email || senderEmail;

  const storageKey = useMemo(
    () => buildGmailStorageKey(activeInstitution.id, user?.uid),
    [activeInstitution.id, user?.uid]
  );

  const [mailbox, setMailbox] = useState<GmailMailboxState>(() =>
    loadGmailMailbox(storageKey, instName, userName, effectiveRole, isDark)
  );

  useEffect(() => {
    setMailbox(loadGmailMailbox(storageKey, instName, userName, effectiveRole, isDark));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const updateMailbox = (updater: (prev: GmailMailboxState) => GmailMailboxState) => {
    setMailbox((prev) => {
      const next = updater(prev);
      saveGmailMailbox(storageKey, next);
      return next;
    });
  };

  // UI view state
  const [viewMode, setViewMode] = useState<'inbox' | 'templates'>('inbox');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreFoldersOpen, setMoreFoldersOpen] = useState(false);
  const [activeFolder, setActiveFolder] = useState<GmailFolder>('recibidos');
  const [activeCategory, setActiveCategory] = useState<GmailCategoryTab>('principal');
  const [activeLabelId, setActiveLabelId] = useState<string | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(0);

  // Search & advanced filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterFrom, setFilterFrom] = useState('');
  const [filterOnlyUnread, setFilterOnlyUnread] = useState(false);
  const [filterHasAttachment, setFilterHasAttachment] = useState(false);
  const [filterStarred, setFilterStarred] = useState(false);

  // Menus & popovers
  const [selectMenuOpen, setSelectMenuOpen] = useState(false);
  const [bulkLabelOpen, setBulkLabelOpen] = useState(false);
  const [presenceOpen, setPresenceOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [newLabelOpen, setNewLabelOpen] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLOR_PALETTE[0]);

  // Compose modal state
  const [composeInitial, setComposeInitial] = useState<ComposeDraftPayload | null>(null);

  const effectiveBackdrop: GmailBackdropMode = mailbox.backdropMode;
  const darkSurface = effectiveBackdrop === 'oscuro' || (isDark && effectiveBackdrop !== 'claro' && effectiveBackdrop !== 'paisaje');
  const translucent = effectiveBackdrop === 'paisaje';

  // Unified messages from native mailbox + ALL existing SportPro modules
  const allMessages = useMemo(
    () =>
      buildUnifiedGmailMessages(mailbox, {
        institutionId: activeInstitution.id,
        institutionName: instName,
        senderEmail,
        userEmail,
        userName,
        store,
        notifications,
        moduleItems,
      }),
    [
      mailbox,
      activeInstitution.id,
      instName,
      senderEmail,
      userEmail,
      userName,
      store,
      notifications,
      moduleItems,
    ]
  );

  // Real recipient autocomplete suggestions (registry + segments + self)
  const recipientSuggestions = useMemo<GmailRecipientSuggestion[]>(() => {
    const out: GmailRecipientSuggestion[] = [];
    const seen = new Set<string>();

    const add = (item: GmailRecipientSuggestion) => {
      const key = `${item.kind}:${item.email.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(item);
    };

    add({
      label: `${userName} (Yo)`,
      email: userEmail,
      meta: 'Mi correo',
      kind: 'self',
    });

    (Object.keys(GMAIL_AUDIENCE_COUNTS) as AudienceSegment[]).forEach((seg) => {
      add({
        label: seg,
        email: `${seg.toLowerCase().replace(/[^a-z0-9]/g, '')}@${domainPart}.sportpro`,
        meta: `${GMAIL_AUDIENCE_COUNTS[seg]} dest.`,
        kind: 'segment',
        segment: seg,
      });
    });

    for (const p of registry.persons) {
      const d = registry.dossiers[p.id];
      const mail = d?.email?.trim() || d?.guardianEmail?.trim();
      if (mail && mail.includes('@')) {
        add({
          label: p.fullName,
          email: mail,
          meta: p.categoryName || p.roleTag,
          kind: 'person',
        });
      }
    }

    return out;
  }, [userName, userEmail, domainPart, registry.persons, registry.dossiers]);

  // Folder & tab counts
  const counts = useMemo(() => {
    const inboxAll = allMessages.filter(
      (m) => m.folder === 'recibidos' && !m.archived
    );
    return {
      recibidosUnread: inboxAll.filter((m) => !m.read).length,
      principalUnread: inboxAll.filter((m) => m.category === 'principal' && !m.read).length,
      notificacionesUnread: inboxAll.filter((m) => m.category === 'notificaciones' && !m.read).length,
      forosUnread: inboxAll.filter((m) => m.category === 'foros' && !m.read).length,
      destacados: allMessages.filter(
        (m) => m.starred && m.folder !== 'papelera' && m.folder !== 'spam'
      ).length,
      importantes: allMessages.filter(
        (m) => m.important && m.folder !== 'papelera' && m.folder !== 'spam'
      ).length,
      enviados: allMessages.filter((m) => m.folder === 'enviados').length,
      borradores: allMessages.filter((m) => m.folder === 'borradores').length,
      spam: allMessages.filter((m) => m.folder === 'spam').length,
      compras: allMessages.filter(
        (m) => m.isPurchase && m.folder !== 'papelera' && m.folder !== 'spam'
      ).length,
      papelera: allMessages.filter((m) => m.folder === 'papelera').length,
      todos: allMessages.filter((m) => m.folder !== 'papelera' && m.folder !== 'spam').length,
    };
  }, [allMessages]);

  // Filtered messages for current folder / tab / label / search
  const filteredMessages = useMemo(() => {
    let list = allMessages;

    if (activeLabelId) {
      list = list.filter(
        (m) =>
          m.labelIds.includes(activeLabelId) &&
          m.folder !== 'papelera' &&
          m.folder !== 'spam'
      );
    } else if (activeFolder === 'recibidos') {
      list = list.filter(
        (m) =>
          m.folder === 'recibidos' &&
          !m.archived &&
          m.category === activeCategory
      );
    } else if (activeFolder === 'destacados') {
      list = list.filter(
        (m) => m.starred && m.folder !== 'papelera' && m.folder !== 'spam'
      );
    } else if (activeFolder === 'importantes') {
      list = list.filter(
        (m) => m.important && m.folder !== 'papelera' && m.folder !== 'spam'
      );
    } else if (activeFolder === 'compras') {
      list = list.filter(
        (m) => m.isPurchase && m.folder !== 'papelera' && m.folder !== 'spam'
      );
    } else if (activeFolder === 'todos') {
      list = list.filter((m) => m.folder !== 'papelera' && m.folder !== 'spam');
    } else {
      list = list.filter((m) => m.folder === activeFolder);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          m.subject.toLowerCase().includes(q) ||
          m.body.toLowerCase().includes(q) ||
          m.fromName.toLowerCase().includes(q) ||
          m.fromEmail.toLowerCase().includes(q) ||
          m.to.toLowerCase().includes(q)
      );
    }

    const fromQ = filterFrom.trim().toLowerCase();
    if (fromQ) {
      list = list.filter(
        (m) =>
          m.fromName.toLowerCase().includes(fromQ) ||
          m.fromEmail.toLowerCase().includes(fromQ)
      );
    }
    if (filterOnlyUnread) list = list.filter((m) => !m.read);
    if (filterHasAttachment) {
      list = list.filter(
        (m) => Boolean(m.hasAttachments) || (m.attachments && m.attachments.length > 0)
      );
    }
    if (filterStarred) list = list.filter((m) => m.starred);

    return list;
  }, [
    allMessages,
    activeLabelId,
    activeFolder,
    activeCategory,
    searchQuery,
    filterFrom,
    filterOnlyUnread,
    filterHasAttachment,
    filterStarred,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredMessages.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageMessages = useMemo(
    () => filteredMessages.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredMessages, safePage]
  );

  const activeThread = useMemo(
    () => allMessages.find((m) => m.id === selectedThreadId) ?? null,
    [allMessages, selectedThreadId]
  );

  const hasActiveFilters = Boolean(
    filterFrom.trim() || filterOnlyUnread || filterHasAttachment || filterStarred
  );

  // Mutation helper that updates overrides for external messages AND native messages directly
  const patchMessage = (msgId: string, patch: Partial<GmailMetaOverride>) => {
    const target = allMessages.find((m) => m.id === msgId);
    if (!target) return;

    if (
      typeof patch.read === 'boolean' &&
      target.sourceKind === 'notification' &&
      target.sourceEntityId
    ) {
      markNotificationRead(target.sourceEntityId, patch.read);
    }

    updateMailbox((prev) => {
      const isNative = prev.messages.some((m) => m.id === msgId);
      if (isNative) {
        if (patch.deletedForever) {
          return {
            ...prev,
            messages: prev.messages.filter((m) => m.id !== msgId),
          };
        }
        return {
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === msgId
              ? {
                  ...m,
                  read: typeof patch.read === 'boolean' ? patch.read : m.read,
                  starred: typeof patch.starred === 'boolean' ? patch.starred : m.starred,
                  important:
                    typeof patch.important === 'boolean' ? patch.important : m.important,
                  archived:
                    typeof patch.archived === 'boolean' ? patch.archived : m.archived,
                  folder: patch.folder ?? m.folder,
                  labelIds: patch.labelIds ?? m.labelIds,
                  replies: patch.replies ?? m.replies,
                }
              : m
          ),
        };
      }
      const existing = prev.overrides[msgId] ?? {};
      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [msgId]: { ...existing, ...patch },
        },
      };
    });
  };

  const bulkPatch = (ids: string[], updater: (m: GmailMessage) => Partial<GmailMetaOverride>) => {
    ids.forEach((id) => {
      const found = allMessages.find((m) => m.id === id);
      if (found) patchMessage(id, updater(found));
    });
    setSelectedIds([]);
  };

  const openFolder = (folder: GmailFolder) => {
    setViewMode('inbox');
    setActiveFolder(folder);
    setActiveLabelId(null);
    setSelectedThreadId(null);
    setSelectedIds([]);
    setPage(0);
    setMobileMenuOpen(false);
  };

  const openLabel = (labelId: string) => {
    setViewMode('inbox');
    setActiveLabelId(labelId);
    setSelectedThreadId(null);
    setSelectedIds([]);
    setPage(0);
    setMobileMenuOpen(false);
  };

  const handleRowClick = (msg: GmailMessage) => {
    if (msg.folder === 'borradores') {
      setComposeInitial({
        draftId: msg.id,
        title: msg.subject || 'Borrador',
        to: msg.to,
        cc: msg.cc || '',
        bcc: msg.bcc || '',
        subject: msg.subject === '(Sin asunto)' ? '' : msg.subject,
        body: msg.body,
        segment: msg.segment || 'Personalizado',
        labelIds: msg.labelIds,
        attachments: msg.attachments || [],
        templateName: msg.templateName,
        scheduledFor: msg.scheduledFor,
      });
      return;
    }
    if (!msg.read) patchMessage(msg.id, { read: true });
    setSelectedThreadId(msg.id);
  };

  const openNewCompose = () => {
    setComposeInitial({
      title: 'Nuevo mensaje',
      to: '',
      cc: '',
      bcc: '',
      subject: '',
      body: '',
      segment: 'Personalizado',
      labelIds: activeLabelId ? [activeLabelId] : [],
      attachments: [],
    });
  };

  const handleSaveDraft = (draft: ComposeDraftPayload) => {
    const id = draft.draftId || `draft_${Date.now()}`;
    const msg: GmailMessage = {
      id,
      threadId: id,
      fromName: userName,
      fromEmail: userEmail,
      to: draft.to,
      cc: draft.cc || undefined,
      bcc: draft.bcc || undefined,
      subject: draft.subject || '(Sin asunto)',
      body: draft.body,
      snippet: makeSnippet(draft.body || draft.subject || 'Borrador'),
      dateISO: new Date().toISOString(),
      folder: 'borradores',
      category: 'principal',
      read: true,
      starred: false,
      important: false,
      labelIds: draft.labelIds,
      hasAttachments: draft.attachments.length > 0,
      attachments: draft.attachments,
      sourceKind: 'mail',
      segment: draft.segment === 'Personalizado' ? undefined : draft.segment,
      templateName: draft.templateName,
      scheduledFor: draft.scheduledFor,
      replies: [],
    };
    updateMailbox((prev) => ({
      ...prev,
      messages: [msg, ...prev.messages.filter((m) => m.id !== id)],
    }));
    setComposeInitial(null);
    onToast('Borrador guardado en Borradores.');
  };

  const handleDiscardDraft = (draftId?: string) => {
    if (draftId) {
      patchMessage(draftId, { deletedForever: true });
      onToast('Borrador descartado.');
    }
    setComposeInitial(null);
  };

  const handleSendCompose = (payload: ComposeDraftPayload) => {
    const nowIso = new Date().toISOString();
    const msgId = `mail_${Date.now()}`;
    const seg: AudienceSegment =
      payload.segment === 'Personalizado' ? 'Todos' : payload.segment;
    const count =
      payload.segment !== 'Personalizado'
        ? GMAIL_AUDIENCE_COUNTS[payload.segment]
        : Math.max(1, payload.to.split(',').filter((x) => x.trim()).length);

    if (payload.attachments.length > 0) {
      saveEntityMedia(msgId, payload.attachments);
    }

    const sentMsg: GmailMessage = {
      id: msgId,
      threadId: msgId,
      fromName: userName,
      fromEmail: userEmail,
      to: payload.to,
      cc: payload.cc || undefined,
      bcc: payload.bcc || undefined,
      subject: payload.subject,
      body: payload.body,
      snippet: makeSnippet(payload.body),
      dateISO: nowIso,
      folder: 'enviados',
      category: 'principal',
      read: true,
      starred: false,
      important: /convocator|urgente/i.test(payload.subject),
      isPurchase: /cuota|pago|factura|comprobante|tesorer/i.test(
        `${payload.subject} ${payload.body}`
      ),
      labelIds: payload.labelIds,
      hasAttachments: payload.attachments.length > 0,
      attachments: payload.attachments,
      sourceKind: 'official_campaign',
      sourceModuleId: 'email_oficial',
      sourceEntityId: msgId,
      segment: seg,
      recipientCount: count,
      templateName: payload.templateName || 'Correo Directo',
      openRate: 100,
      scheduledFor: payload.scheduledFor,
      replies: [],
    };

    // If user sent to their own email, also deliver into Recibidos -> Principal so they see it arrive
    const sentToSelf = payload.to.toLowerCase().includes(userEmail.toLowerCase());
    const inboxCopy: GmailMessage | null = sentToSelf
      ? {
          ...sentMsg,
          id: `${msgId}_in`,
          threadId: `${msgId}_in`,
          folder: 'recibidos',
          read: false,
          sourceKind: 'mail',
        }
      : null;

    updateMailbox((prev) => {
      const withoutDraft = payload.draftId
        ? prev.messages.filter((m) => m.id !== payload.draftId)
        : prev.messages;
      return {
        ...prev,
        messages: inboxCopy ? [inboxCopy, sentMsg, ...withoutDraft] : [sentMsg, ...withoutDraft],
      };
    });

    // Link directly into Comunidad store.emails (keeps CSV export & template history synced)
    const officialRecord = buildOfficialEmailFromGmail({
      id: msgId,
      subject: payload.subject,
      body: payload.body,
      templateName: payload.templateName || 'Correo Directo',
      segment: seg,
      recipientCount: count,
      status: payload.scheduledFor ? 'Programado' : 'Enviado',
    });
    updateStore((prev) => ({ ...prev, emails: [officialRecord, ...prev.emails] }));

    onSync(
      `Correo: ${payload.subject}`,
      `${payload.to} · ${count} envío(s)`,
      payload.scheduledFor ? 'Programado' : 'Enviado'
    );
    setComposeInitial(null);
    onToast(
      payload.scheduledFor
        ? `Correo programado para ${payload.scheduledFor.replace('T', ' ')}.`
        : sentToSelf
        ? 'Correo enviado y entregado en tu Bandeja de Recibidos.'
        : `Correo enviado a ${payload.to}.`
    );
  };

  const handleQuickReply = (msg: GmailMessage, body: string, attachments: MediaAttachment[]) => {
    const reply = {
      id: `rep_${Date.now()}`,
      fromName: userName,
      fromEmail: userEmail,
      to: msg.fromEmail,
      body,
      sentAtISO: new Date().toISOString(),
      attachments,
    };
    patchMessage(msg.id, { replies: [...msg.replies, reply] });
    onSync(`Respuesta: ${msg.subject}`, `Para ${msg.fromEmail}`, 'Enviado');
    onToast('Respuesta enviada.');
  };

  const handleCreateLabel = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newLabelName.trim();
    if (!name) return;
    const lbl: GmailLabel = {
      id: `lbl_${Date.now()}`,
      name,
      color: newLabelColor,
    };
    updateMailbox((prev) => ({ ...prev, labels: [...prev.labels, lbl] }));
    setNewLabelName('');
    setNewLabelOpen(false);
    onToast(`Etiqueta "${name}" creada.`);
  };

  const handleDeleteLabel = (id: string) => {
    updateMailbox((prev) => ({
      ...prev,
      labels: prev.labels.filter((l) => l.id !== id),
    }));
    if (activeLabelId === id) setActiveLabelId(null);
  };

  const handleRefresh = () => {
    setMailbox(loadGmailMailbox(storageKey, instName, userName, effectiveRole, isDark));
    onToast('Bandeja sincronizada con Notificaciones, Noticias, Tablón y Prensa.');
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === pageMessages.length && pageMessages.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pageMessages.map((m) => m.id));
    }
  };

  const allSelected =
    pageMessages.length > 0 && selectedIds.length === pageMessages.length;

  // Sidebar folder items (Plantillas Oficiales promoted to main menu)
  const folderItems: { id: GmailFolder; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'recibidos',
      label: 'Recibidos',
      icon: <Inbox className="w-4 h-4 shrink-0" />,
      count: counts.recibidosUnread,
    },
    {
      id: 'destacados',
      label: 'Destacados',
      icon: <Star className="w-4 h-4 shrink-0" />,
      count: counts.destacados,
    },
    {
      id: 'importantes',
      label: 'Importantes',
      icon: <Flag className="w-4 h-4 shrink-0" />,
      count: counts.importantes,
    },
    {
      id: 'enviados',
      label: 'Enviados',
      icon: <Send className="w-4 h-4 shrink-0" />,
      count: counts.enviados,
    },
    {
      id: 'borradores',
      label: 'Borradores',
      icon: <FileText className="w-4 h-4 shrink-0" />,
      count: counts.borradores,
    },
    {
      id: 'spam',
      label: 'Spam',
      icon: <OctagonAlert className="w-4 h-4 shrink-0" />,
      count: counts.spam,
    },
    {
      id: 'compras',
      label: 'Compras',
      icon: <ShoppingBag className="w-4 h-4 shrink-0" />,
      count: counts.compras,
    },
  ];

  const handleMirrorSentTemplate = (p: {
    id: string;
    to: string;
    subject: string;
    body: string;
    templateName: string;
    segment: AudienceSegment;
    recipientCount: number;
    attachments: MediaAttachment[];
  }) => {
    const sentMsg: GmailMessage = {
      id: p.id,
      threadId: p.id,
      fromName: instName,
      fromEmail: senderEmail,
      to: p.to,
      subject: p.subject,
      body: p.body,
      snippet: makeSnippet(p.body),
      dateISO: new Date().toISOString(),
      folder: 'enviados',
      category: 'principal',
      read: true,
      starred: false,
      important: /convocator/i.test(p.subject),
      isPurchase: /cuota|pago/i.test(p.subject),
      labelIds: [],
      hasAttachments: p.attachments.length > 0,
      attachments: p.attachments,
      sourceKind: 'official_campaign',
      sourceModuleId: 'email_oficial',
      sourceEntityId: p.id,
      segment: p.segment,
      recipientCount: p.recipientCount,
      templateName: p.templateName,
      openRate: 100,
      replies: [],
    };
    updateMailbox((prev) => ({ ...prev, messages: [sentMsg, ...prev.messages] }));
  };

  // Adaptive color tokens for the 3 backdrop modes
  const shellBg = darkSurface
    ? 'bg-[#0F141E] text-slate-100 border-white/10'
    : translucent
    ? 'text-white border-white/25'
    : 'bg-[#F6F8FC] text-slate-900 border-slate-200';

  const sidebarTextCls = darkSurface
    ? 'text-slate-200 hover:bg-white/10'
    : translucent
    ? 'text-white/95 hover:bg-white/15'
    : 'text-slate-700 hover:bg-slate-200/70';

  const sidebarActiveCls = darkSurface
    ? 'bg-sky-500/20 text-sky-200 font-semibold'
    : translucent
    ? 'bg-white/28 text-white font-semibold backdrop-blur-sm shadow-sm'
    : 'bg-[#D3E3FD] text-[#041E49] font-semibold';

  const listSurfaceCls = darkSurface
    ? 'bg-[#121824] text-slate-100 border-white/10'
    : translucent
    ? 'bg-white/88 backdrop-blur-md text-slate-900 border-white/60 shadow-xl'
    : 'bg-white text-slate-900 border-slate-200/90 shadow-sm';

  const railBgCls = darkSurface
    ? 'bg-[#0A0E17] border-white/10 text-slate-300'
    : translucent
    ? 'bg-black/28 backdrop-blur-md border-white/15 text-white'
    : 'bg-[#EAF1FB] border-slate-200/80 text-slate-700';

  const searchBgCls = darkSurface
    ? 'bg-white/10 text-slate-100 placeholder-slate-400 border-white/10'
    : translucent
    ? 'bg-white/24 backdrop-blur-md text-white placeholder-white/80 border-white/25'
    : 'bg-[#EAF1FB] text-slate-900 placeholder-slate-500 border-transparent focus-within:bg-white focus-within:shadow-md';

  const sidebarBody = (
    <div className="flex flex-col h-full gap-3 px-2.5 py-3 overflow-y-auto">
      <button
        type="button"
        onClick={openNewCompose}
        className={`w-fit flex items-center gap-3 px-5 py-3.5 rounded-2xl text-sm font-semibold shadow-md transition-transform active:scale-[0.98] cursor-pointer ${
          darkSurface
            ? 'bg-[#C2E7FF] text-[#001D35] hover:bg-[#d4efff]'
            : 'bg-white text-slate-900 hover:bg-slate-50'
        }`}
      >
        <Pencil className="w-4 h-4" />
        <span>Redactar</span>
      </button>

      <nav className="space-y-0.5 text-[13px]" aria-label="Carpetas de correo">
        {folderItems.map((item) => {
          const active = viewMode === 'inbox' && !activeLabelId && activeFolder === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => openFolder(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-full transition-colors cursor-pointer ${
                active ? sidebarActiveCls : sidebarTextCls
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="text-[11px] font-semibold tabular-nums shrink-0 opacity-90">
                  {item.count.toLocaleString('es-AR')}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setViewMode('templates');
            setSelectedThreadId(null);
            setMobileMenuOpen(false);
          }}
          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-full transition-colors cursor-pointer ${
            viewMode === 'templates' ? sidebarActiveCls : sidebarTextCls
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <FileText className="w-4 h-4 shrink-0" />
            <span className="truncate">Plantillas Oficiales</span>
          </span>
          <span className="text-[11px] font-semibold tabular-nums shrink-0 opacity-90">4</span>
        </button>

        <button
          type="button"
          onClick={() => setMoreFoldersOpen((v) => !v)}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-full transition-colors cursor-pointer ${sidebarTextCls}`}
        >
          {moreFoldersOpen ? (
            <ChevronUp className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" />
          )}
          <span>{moreFoldersOpen ? 'Menos' : 'Más'}</span>
        </button>

        {moreFoldersOpen && (
          <div className="space-y-0.5 pl-1">
            <button
              type="button"
              onClick={() => openFolder('todos')}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-full cursor-pointer ${
                !activeLabelId && activeFolder === 'todos' ? sidebarActiveCls : sidebarTextCls
              }`}
            >
              <span className="flex items-center gap-3">
                <Mail className="w-4 h-4 shrink-0" />
                <span>Todos</span>
              </span>
              <span className="text-[11px] tabular-nums opacity-85">{counts.todos}</span>
            </button>
            <button
              type="button"
              onClick={() => openFolder('papelera')}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-full cursor-pointer ${
                !activeLabelId && activeFolder === 'papelera' ? sidebarActiveCls : sidebarTextCls
              }`}
            >
              <span className="flex items-center gap-3">
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Papelera</span>
              </span>
              {counts.papelera > 0 && (
                <span className="text-[11px] tabular-nums opacity-85">{counts.papelera}</span>
              )}
            </button>
          </div>
        )}
      </nav>

      {/* Etiquetas */}
      <div className="pt-3 mt-1 border-t border-white/15 space-y-1.5">
        <div className="flex items-center justify-between px-3.5">
          <span
            className={`text-xs font-semibold ${
              darkSurface
                ? 'text-slate-300'
                : translucent
                ? 'text-white/95'
                : 'text-slate-700'
            }`}
          >
            Etiquetas
          </span>
          <button
            type="button"
            onClick={() => setNewLabelOpen((v) => !v)}
            title="Crear nueva etiqueta"
            className={`p-1 rounded-full cursor-pointer ${sidebarTextCls}`}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {newLabelOpen && (
          <form
            onSubmit={handleCreateLabel}
            className={`mx-2 p-2.5 rounded-xl border space-y-2 text-xs ${
              darkSurface
                ? 'bg-[#182032] border-white/15 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900 shadow-lg'
            }`}
          >
            <input
              type="text"
              value={newLabelName}
              onChange={(e) => setNewLabelName(e.target.value)}
              placeholder="Nombre de etiqueta…"
              autoFocus
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent outline-none"
            />
            <div className="flex items-center gap-1.5 flex-wrap">
              {LABEL_COLOR_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewLabelColor(c)}
                  className={`w-4 h-4 rounded-full cursor-pointer ${
                    newLabelColor === c ? 'ring-2 ring-offset-1 ring-blue-500' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setNewLabelOpen(false)}
                className="px-2 py-1 text-slate-500 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded-lg bg-[#0B57D0] text-white font-semibold cursor-pointer"
              >
                Crear
              </button>
            </div>
          </form>
        )}

        <div className="space-y-0.5 text-[13px]">
          {mailbox.labels.map((lbl) => {
            const active = activeLabelId === lbl.id;
            const lblCount = allMessages.filter(
              (m) =>
                m.labelIds.includes(lbl.id) &&
                m.folder !== 'papelera' &&
                m.folder !== 'spam'
            ).length;
            return (
              <div
                key={lbl.id}
                className={`group flex items-center justify-between gap-1 px-3.5 py-1.5 rounded-full transition-colors ${
                  active ? sidebarActiveCls : sidebarTextCls
                }`}
              >
                <button
                  type="button"
                  onClick={() => openLabel(lbl.id)}
                  className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: lbl.color }}
                  />
                  <span className="truncate">{lbl.name}</span>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  {lblCount > 0 && (
                    <span className="text-[11px] tabular-nums opacity-80">{lblCount}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteLabel(lbl.id)}
                    title="Eliminar etiqueta"
                    className="hidden group-hover:inline-flex p-0.5 rounded hover:bg-black/15 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const rangeStart = filteredMessages.length === 0 ? 0 : safePage * PAGE_SIZE + 1;
  const rangeEnd = Math.min(filteredMessages.length, (safePage + 1) * PAGE_SIZE);

  return (
    <div
      className={`relative rounded-2xl border overflow-hidden shadow-xl min-h-[700px] h-[calc(100vh-210px)] flex ${shellBg}`}
    >
      {/* Translucent scenic backdrop matching Gmail screenshot */}
      {translucent && (
        <>
          <img
            src={SCENIC_BACKDROP_URL}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#3C6E91]/65 via-[#8CA6B8]/40 to-[#C8945D]/55 pointer-events-none"
          />
        </>
      )}

      {/* Far-Left App Rail (Mail / Chat / Meet / Alertas) */}
      <aside
        className={`relative z-10 w-[58px] shrink-0 border-r flex flex-col items-center py-3 gap-4 ${railBgCls}`}
      >
        <button
          type="button"
          onClick={() => {
            if (window.innerWidth < 1024) setMobileMenuOpen((v) => !v);
            else setSidebarOpen((v) => !v);
          }}
          title="Mostrar u ocultar carpetas"
          className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => openFolder('recibidos')}
          title="Correos"
          className="relative flex flex-col items-center gap-0.5 text-[10px] font-medium cursor-pointer group"
        >
          <span
            className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
              darkSurface
                ? 'bg-white/20 text-white'
                : translucent
                ? 'bg-white/30 text-white'
                : 'bg-[#D3E3FD] text-[#041E49]'
            }`}
          >
            <Mail className="w-4 h-4" />
          </span>
          {counts.recibidosUnread > 0 && (
            <span className="absolute -top-1 right-0 min-w-[18px] h-[16px] px-1 rounded-full bg-[#B3261E] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
              {counts.recibidosUnread > 99 ? '99+' : counts.recibidosUnread}
            </span>
          )}
          <span>Mail</span>
        </button>

        {isModuleAllowed('chat') && (
          <button
            type="button"
            onClick={() => navigateTo('chat')}
            title="Ir a Chat Institucional"
            className="flex flex-col items-center gap-0.5 text-[10px] opacity-85 hover:opacity-100 cursor-pointer"
          >
            <span className="w-10 h-7 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15">
              <MessageSquare className="w-4 h-4" />
            </span>
            <span>Chat</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => startCall('video', `Reunión ${instName}`, 'general')}
          title="Iniciar videollamada (Meet)"
          className="flex flex-col items-center gap-0.5 text-[10px] opacity-85 hover:opacity-100 cursor-pointer"
        >
          <span className="w-10 h-7 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15">
            <Video className="w-4 h-4" />
          </span>
          <span>Meet</span>
        </button>

        <button
          type="button"
          onClick={() => setNotificationsDrawerOpen(true)}
          title="Abrir bandeja de notificaciones"
          className="flex flex-col items-center gap-0.5 text-[10px] opacity-85 hover:opacity-100 cursor-pointer"
        >
          <span className="w-10 h-7 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15">
            <Bell className="w-4 h-4" />
          </span>
          <span>Alertas</span>
        </button>
      </aside>

      {/* Main Column (Top Search Bar + Sidebar + Inbox / Thread) */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top Gmail Bar */}
        <header className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-white text-[#EA4335] font-bold flex items-center justify-center shadow-sm shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <span
              className={`text-lg font-medium tracking-tight whitespace-nowrap shrink-0 ${
                translucent || darkSurface ? 'text-white' : 'text-slate-800'
              }`}
            >
              Correo
            </span>
          </div>

          {/* Search Bar */}
          <div className="relative flex-1 max-w-2xl min-w-0">
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-full border transition-all ${searchBgCls}`}
            >
              <Search className="w-4 h-4 shrink-0 opacity-80" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Buscar en el correo electrónico"
                className="flex-1 bg-transparent outline-none text-sm min-w-0 placeholder:opacity-80"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  title="Limpiar búsqueda"
                  className="p-0.5 rounded-full hover:bg-black/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                title="Filtros de búsqueda"
                className={`p-1 rounded-full cursor-pointer ${
                  hasActiveFilters ? 'bg-blue-500/25' : 'hover:bg-black/10'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>

            {filtersOpen && (
              <div
                className={`absolute left-0 right-0 top-full mt-2 z-30 rounded-2xl border p-4 shadow-2xl space-y-3 text-xs ${
                  darkSurface
                    ? 'bg-[#171F2E] border-white/15 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">Filtros avanzados</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterFrom('');
                      setFilterOnlyUnread(false);
                      setFilterHasAttachment(false);
                      setFilterStarred(false);
                    }}
                    className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Limpiar filtros
                  </button>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">De (nombre o correo)</label>
                  <input
                    type="text"
                    value={filterFrom}
                    onChange={(e) => setFilterFrom(e.target.value)}
                    placeholder="Ej.: Secretaría, Tesorería, prensa@"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filterOnlyUnread}
                      onChange={(e) => setFilterOnlyUnread(e.target.checked)}
                    />
                    <span>Solo no leídos</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filterHasAttachment}
                      onChange={(e) => setFilterHasAttachment(e.target.checked)}
                    />
                    <span>Con adjuntos</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filterStarred}
                      onChange={(e) => setFilterStarred(e.target.checked)}
                    />
                    <span>Solo destacados</span>
                  </label>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="px-4 py-1.5 rounded-full bg-[#0B57D0] text-white font-semibold cursor-pointer"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Presence selector */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setPresenceOpen((v) => !v);
                  setSettingsOpen(false);
                  setAppsOpen(false);
                }}
                className={`px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-2 cursor-pointer ${
                  darkSurface
                    ? 'bg-white/10 border-white/15 text-slate-100'
                    : translucent
                    ? 'bg-white/24 border-white/30 text-white backdrop-blur-md'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${PRESENCE_META[mailbox.presence].dot}`} />
                <span>{PRESENCE_META[mailbox.presence].label}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-75" />
              </button>
              {presenceOpen && (
                <div
                  className={`absolute right-0 top-full mt-1.5 z-30 w-44 rounded-xl border p-1 shadow-xl text-xs ${
                    darkSurface
                      ? 'bg-[#171F2E] border-white/15 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  {(Object.keys(PRESENCE_META) as GmailPresenceStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        updateMailbox((prev) => ({ ...prev, presence: st }));
                        setPresenceOpen(false);
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-blue-500/10 flex items-center gap-2 cursor-pointer"
                    >
                      <span className={`w-2 h-2 rounded-full ${PRESENCE_META[st].dot}`} />
                      <span>{PRESENCE_META[st].label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => helpCenter?.openHelpHub('hub')}
              title="Ayuda"
              className={`hidden md:inline-flex p-2 rounded-full cursor-pointer ${
                translucent || darkSurface ? 'text-white hover:bg-white/15' : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Settings Gear */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((v) => !v);
                  setPresenceOpen(false);
                  setAppsOpen(false);
                }}
                title="Configuración de correo"
                className={`p-2 rounded-full cursor-pointer ${
                  translucent || darkSurface ? 'text-white hover:bg-white/15' : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
              {settingsOpen && (
                <div
                  className={`absolute right-0 top-full mt-1.5 z-30 w-72 rounded-2xl border p-4 shadow-2xl space-y-3.5 text-xs ${
                    darkSurface
                      ? 'bg-[#171F2E] border-white/15 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Configuración</span>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(false)}
                      className="p-1 rounded hover:bg-black/10 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-slate-500 font-medium">Fondo del correo</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'paisaje', label: 'Paisaje' },
                          { id: 'claro', label: 'Claro' },
                          { id: 'oscuro', label: 'Oscuro' },
                        ] as { id: GmailBackdropMode; label: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => updateMailbox((prev) => ({ ...prev, backdropMode: m.id }))}
                          className={`py-1.5 rounded-lg border font-medium cursor-pointer ${
                            mailbox.backdropMode === m.id
                              ? 'border-[#0B57D0] bg-[#0B57D0]/10 text-[#0B57D0] dark:text-sky-300'
                              : 'border-slate-300 dark:border-white/15'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-slate-500 font-medium">Densidad de filas</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'comoda', label: 'Cómoda' },
                          { id: 'compacta', label: 'Compacta' },
                        ] as const
                      ).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => updateMailbox((prev) => ({ ...prev, density: d.id }))}
                          className={`py-1.5 rounded-lg border font-medium cursor-pointer ${
                            mailbox.density === d.id
                              ? 'border-[#0B57D0] bg-[#0B57D0]/10 text-[#0B57D0] dark:text-sky-300'
                              : 'border-slate-300 dark:border-white/15'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="flex items-center justify-between text-slate-500 font-medium">
                      <span>Firma automática</span>
                      <input
                        type="checkbox"
                        checked={mailbox.autoAppendSignature}
                        onChange={(e) =>
                          updateMailbox((prev) => ({
                            ...prev,
                            autoAppendSignature: e.target.checked,
                          }))
                        }
                      />
                    </label>
                    <textarea
                      rows={3}
                      value={mailbox.signature}
                      onChange={(e) =>
                        updateMailbox((prev) => ({ ...prev, signature: e.target.value }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent outline-none text-[11px]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('templates');
                      setSettingsOpen(false);
                    }}
                    className="w-full py-2 rounded-xl bg-[#0B57D0] text-white font-semibold cursor-pointer"
                  >
                    Abrir Plantillas Oficiales
                  </button>
                </div>
              )}
            </div>

            {/* Apps Grid Switcher (linked SportPro communication modules) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAppsOpen((v) => !v);
                  setSettingsOpen(false);
                  setPresenceOpen(false);
                }}
                title="Módulos vinculados"
                className={`p-2 rounded-full cursor-pointer ${
                  translucent || darkSurface ? 'text-white hover:bg-white/15' : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              {appsOpen && (
                <div
                  className={`absolute right-0 top-full mt-1.5 z-30 w-64 rounded-2xl border p-3 shadow-2xl text-xs ${
                    darkSurface
                      ? 'bg-[#171F2E] border-white/15 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <p className="px-1.5 pb-2 font-semibold text-slate-500">
                    Canales vinculados de la app
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'chat', label: 'Chat' },
                      { id: 'noticias_internas', label: 'Noticias' },
                      { id: 'contenidos', label: 'Muro' },
                      { id: 'tareas_comunicados_tablon', label: 'Tablón' },
                      { id: 'prensa_medios', label: 'Prensa' },
                      { id: 'encuestas', label: 'Encuestas' },
                      { id: 'documentos', label: 'Documentos' },
                      { id: 'cuotas', label: 'Cuotas y Pagos' },
                    ]
                      .filter((x) => isModuleAllowed(x.id))
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setAppsOpen(false);
                            navigateTo(item.id);
                          }}
                          className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-blue-500/10 text-left font-medium truncate cursor-pointer"
                        >
                          {item.label}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Body Split: Left Sidebar + Right Inbox / Thread */}
        <div className="flex-1 flex min-h-0 px-2 pb-2 gap-2">
          {/* Desktop Sidebar */}
          {sidebarOpen && (
            <aside className="hidden lg:block w-[228px] shrink-0 min-h-0">
              {sidebarBody}
            </aside>
          )}

          {/* Mobile Drawer Sidebar */}
          {mobileMenuOpen && (
            <div
              className="fixed inset-0 z-40 bg-slate-950/55 lg:hidden flex"
              onClick={() => setMobileMenuOpen(false)}
            >
              <div
                className={`w-64 h-full shadow-2xl ${
                  darkSurface
                    ? 'bg-[#121824] text-slate-100'
                    : translucent
                    ? 'bg-[#2C3E50]/95 text-white'
                    : 'bg-[#F6F8FC] text-slate-900'
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                {sidebarBody}
              </div>
            </div>
          )}

          {/* Main Mailbox Panel */}
          <main className="flex-1 min-w-0 min-h-0 flex flex-col">
            {viewMode === 'templates' ? (
              <GmailOfficialTemplateView
                embedded
                store={store}
                updateStore={updateStore}
                onSync={onSync}
                onToast={onToast}
                isDark={darkSurface}
                onBackToInbox={() => setViewMode('inbox')}
                onSentMirror={handleMirrorSentTemplate}
              />
            ) : activeThread ? (
              <GmailThreadView
                message={activeThread}
                labels={mailbox.labels}
                isDark={darkSurface}
                isTranslucent={translucent}
                instName={instName}
                instInitials={(activeInstitution.crestInitials || instCode || 'SP').slice(0, 3).toUpperCase()}
                userEmail={userEmail}
                userName={userName}
                onBack={() => setSelectedThreadId(null)}
                onArchive={() => {
                  patchMessage(activeThread.id, { archived: true });
                  setSelectedThreadId(null);
                  onToast('Correo archivado.');
                }}
                onSpam={() => {
                  patchMessage(activeThread.id, { folder: 'spam' });
                  setSelectedThreadId(null);
                  onToast('Movido a Spam.');
                }}
                onDelete={() => {
                  if (activeThread.folder === 'papelera') {
                    patchMessage(activeThread.id, { deletedForever: true });
                    onToast('Correo eliminado definitivamente.');
                  } else {
                    patchMessage(activeThread.id, { folder: 'papelera' });
                    onToast('Movido a la Papelera.');
                  }
                  setSelectedThreadId(null);
                }}
                onRestore={() => {
                  patchMessage(activeThread.id, { folder: 'recibidos', archived: false });
                  setSelectedThreadId(null);
                  onToast('Restaurado en Recibidos.');
                }}
                onMarkUnread={() => {
                  patchMessage(activeThread.id, { read: false });
                  setSelectedThreadId(null);
                  onToast('Marcado como no leído.');
                }}
                onToggleStar={() =>
                  patchMessage(activeThread.id, { starred: !activeThread.starred })
                }
                onToggleImportant={() =>
                  patchMessage(activeThread.id, { important: !activeThread.important })
                }
                onToggleLabel={(lblId) => {
                  const next = activeThread.labelIds.includes(lblId)
                    ? activeThread.labelIds.filter((x) => x !== lblId)
                    : [...activeThread.labelIds, lblId];
                  patchMessage(activeThread.id, { labelIds: next });
                }}
                onOpenLinkedModule={(modId) => navigateTo(modId)}
                onQuickReply={(body, atts) => handleQuickReply(activeThread, body, atts)}
                onOpenReplyModal={(replyAll) =>
                  setComposeInitial({
                    title: replyAll ? 'Responder a todos' : 'Responder',
                    to: activeThread.fromEmail,
                    cc: replyAll ? activeThread.cc || '' : '',
                    bcc: '',
                    subject: activeThread.subject.startsWith('Re:')
                      ? activeThread.subject
                      : `Re: ${activeThread.subject}`,
                    body: `\n\n--- En respuesta a ${activeThread.fromName} ---\n${activeThread.body}`,
                    segment: 'Personalizado',
                    labelIds: activeThread.labelIds,
                    attachments: [],
                  })
                }
                onOpenForwardModal={() =>
                  setComposeInitial({
                    title: 'Reenviar mensaje',
                    to: '',
                    cc: '',
                    bcc: '',
                    subject: activeThread.subject.startsWith('Rv:')
                      ? activeThread.subject
                      : `Rv: ${activeThread.subject}`,
                    body: `\n\n--- Mensaje reenviado de ${activeThread.fromName} <${activeThread.fromEmail}> ---\n${activeThread.body}`,
                    segment: 'Personalizado',
                    labelIds: activeThread.labelIds,
                    attachments: activeThread.attachments || [],
                  })
                }
              />
            ) : (
              <div
                className={`flex-1 min-h-0 flex flex-col rounded-2xl border overflow-hidden ${listSurfaceCls}`}
              >
                {/* Top List Toolbar */}
                <div
                  className={`px-3 py-2 border-b flex items-center justify-between gap-2 shrink-0 ${
                    darkSurface ? 'border-white/10' : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center gap-1 flex-wrap">
                    <div className="relative flex items-center">
                      <button
                        type="button"
                        onClick={toggleSelectAll}
                        title="Seleccionar todos"
                        className="p-1.5 rounded hover:bg-slate-500/15 cursor-pointer flex items-center"
                      >
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={() => {}}
                          className="cursor-pointer pointer-events-none"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectMenuOpen((v) => !v)}
                        title="Opciones de selección"
                        className="p-1 rounded hover:bg-slate-500/15 cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      {selectMenuOpen && (
                        <div
                          className={`absolute left-0 top-full mt-1 z-20 w-40 rounded-xl border shadow-xl p-1 text-xs ${
                            darkSurface
                              ? 'bg-[#182030] border-white/15 text-slate-100'
                              : 'bg-white border-slate-200 text-slate-900'
                          }`}
                        >
                          {[
                            { label: 'Todos', fn: () => pageMessages.map((m) => m.id) },
                            { label: 'Ninguno', fn: () => [] },
                            {
                              label: 'Leídos',
                              fn: () => pageMessages.filter((m) => m.read).map((m) => m.id),
                            },
                            {
                              label: 'No leídos',
                              fn: () => pageMessages.filter((m) => !m.read).map((m) => m.id),
                            },
                            {
                              label: 'Destacados',
                              fn: () => pageMessages.filter((m) => m.starred).map((m) => m.id),
                            },
                          ].map((opt) => (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => {
                                setSelectedIds(opt.fn());
                                setSelectMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-blue-500/10 cursor-pointer"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleRefresh}
                      title="Actualizar y sincronizar"
                      className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>

                    {selectedIds.length > 0 ? (
                      <>
                        <span className="mx-1 h-4 w-px bg-slate-300/70 dark:bg-white/15" />
                        <button
                          type="button"
                          onClick={() => {
                            bulkPatch(selectedIds, () => ({ archived: true }));
                            onToast('Correos archivados.');
                          }}
                          title="Archivar seleccionados"
                          className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            bulkPatch(selectedIds, () => ({ folder: 'spam' }));
                            onToast('Movidos a Spam.');
                          }}
                          title="Marcar como spam"
                          className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                        >
                          <OctagonAlert className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            bulkPatch(selectedIds, (m) =>
                              m.folder === 'papelera'
                                ? { deletedForever: true }
                                : { folder: 'papelera' }
                            );
                            onToast(
                              activeFolder === 'papelera'
                                ? 'Eliminados definitivamente.'
                                : 'Movidos a la Papelera.'
                            );
                          }}
                          title="Eliminar"
                          className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => bulkPatch(selectedIds, () => ({ read: true }))}
                          title="Marcar como leídos"
                          className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                        >
                          <MailOpen className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => bulkPatch(selectedIds, () => ({ read: false }))}
                          title="Marcar como no leídos"
                          className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => bulkPatch(selectedIds, () => ({ starred: true }))}
                          title="Destacar seleccionados"
                          className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                        >
                          <Star className="w-4 h-4" />
                        </button>

                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setBulkLabelOpen((v) => !v)}
                            title="Aplicar etiqueta"
                            className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                          >
                            <Tag className="w-4 h-4" />
                          </button>
                          {bulkLabelOpen && (
                            <div
                              className={`absolute left-0 top-full mt-1 z-20 w-44 rounded-xl border shadow-xl p-1 text-xs ${
                                darkSurface
                                  ? 'bg-[#182030] border-white/15 text-slate-100'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              {mailbox.labels.map((lbl) => (
                                <button
                                  key={lbl.id}
                                  type="button"
                                  onClick={() => {
                                    bulkPatch(selectedIds, (m) => ({
                                      labelIds: m.labelIds.includes(lbl.id)
                                        ? m.labelIds
                                        : [...m.labelIds, lbl.id],
                                    }));
                                    setBulkLabelOpen(false);
                                    onToast(`Etiqueta "${lbl.name}" aplicada.`);
                                  }}
                                  className="w-full px-3 py-1.5 rounded-lg hover:bg-blue-500/10 flex items-center gap-2 cursor-pointer"
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-full"
                                    style={{ backgroundColor: lbl.color }}
                                  />
                                  <span className="truncate">{lbl.name}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-slate-500 ml-1 tabular-nums">
                          {selectedIds.length} selec.
                        </span>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setViewMode('templates')}
                        className="ml-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[#0B57D0] dark:text-sky-300 hover:bg-blue-500/10 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Plantillas y Vista Previa</span>
                      </button>
                    )}
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    <span>
                      {rangeStart}–{rangeEnd} de {filteredMessages.length.toLocaleString('es-AR')}
                    </span>
                    <button
                      type="button"
                      disabled={safePage === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="p-1.5 rounded-full hover:bg-slate-500/15 disabled:opacity-35 cursor-pointer disabled:cursor-default"
                      title="Anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      className="p-1.5 rounded-full hover:bg-slate-500/15 disabled:opacity-35 cursor-pointer disabled:cursor-default"
                      title="Siguiente"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Gmail 3 Category Tabs (only inside Recibidos without label filter) */}
                {!activeLabelId && activeFolder === 'recibidos' && (
                  <div
                    className={`grid grid-cols-3 border-b shrink-0 ${
                      darkSurface ? 'border-white/10' : 'border-slate-200/80'
                    }`}
                  >
                    {(
                      [
                        {
                          id: 'principal',
                          label: 'Principal',
                          icon: <Inbox className="w-4 h-4 shrink-0" />,
                          unread: counts.principalUnread,
                        },
                        {
                          id: 'notificaciones',
                          label: 'Notificaciones',
                          icon: <Bell className="w-4 h-4 shrink-0" />,
                          unread: counts.notificacionesUnread,
                        },
                        {
                          id: 'foros',
                          label: 'Foros',
                          icon: <MessagesSquare className="w-4 h-4 shrink-0" />,
                          unread: counts.forosUnread,
                        },
                      ] as const
                    ).map((tab) => {
                      const active = activeCategory === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveCategory(tab.id);
                            setSelectedIds([]);
                            setPage(0);
                          }}
                          className={`relative px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap truncate ${
                            active
                              ? darkSurface
                                ? 'text-sky-300'
                                : 'text-[#0B57D0]'
                              : darkSurface
                              ? 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                              : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'
                          }`}
                        >
                          {tab.icon}
                          <span className="truncate">{tab.label}</span>
                          {tab.unread > 0 && (
                            <span className="text-[11px] font-semibold tabular-nums text-[#0B57D0] dark:text-sky-300">
                              {tab.unread}
                            </span>
                          )}
                          {active && (
                            <span
                              className={`absolute bottom-0 left-3 right-3 h-[3px] rounded-t-full ${
                                darkSurface ? 'bg-sky-400' : 'bg-[#0B57D0]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Active Label or Folder Banner */}
                {(activeLabelId || activeFolder !== 'recibidos') && (
                  <div
                    className={`px-4 py-2 border-b flex items-center justify-between text-xs ${
                      darkSurface
                        ? 'border-white/10 text-slate-300'
                        : 'border-slate-200/70 text-slate-600'
                    }`}
                  >
                    <span className="font-semibold flex items-center gap-2">
                      {activeLabelId ? (
                        <>
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                mailbox.labels.find((l) => l.id === activeLabelId)?.color ||
                                '#2563EB',
                            }}
                          />
                          <span>
                            Etiqueta:{' '}
                            {mailbox.labels.find((l) => l.id === activeLabelId)?.name}
                          </span>
                        </>
                      ) : (
                        <span>
                          {activeFolder === 'todos'
                            ? 'Todos los correos'
                            : activeFolder === 'papelera'
                            ? 'Papelera'
                            : folderItems.find((f) => f.id === activeFolder)?.label}
                        </span>
                      )}
                    </span>
                    {activeFolder === 'papelera' && filteredMessages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          bulkPatch(
                            filteredMessages.map((m) => m.id),
                            () => ({ deletedForever: true })
                          );
                          onToast('Papelera vaciada.');
                        }}
                        className="text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
                      >
                        Vaciar papelera
                      </button>
                    )}
                  </div>
                )}

                {/* Message List */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                  {pageMessages.length === 0 ? (
                    <div className="h-full min-h-[280px] flex flex-col items-center justify-center p-8 text-center space-y-3">
                      <Inbox className="w-10 h-10 text-slate-400" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold">
                          {searchQuery || hasActiveFilters
                            ? 'No hay correos que coincidan con tu búsqueda'
                            : activeFolder === 'recibidos'
                            ? `Tu pestaña ${
                                activeCategory === 'principal'
                                  ? 'Principal'
                                  : activeCategory === 'notificaciones'
                                  ? 'Notificaciones'
                                  : 'Foros'
                              } está al día`
                            : 'No hay mensajes en esta carpeta'}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                          Los correos enviados, campañas oficiales, notificaciones del sistema, noticias, comunicados del tablón, prensa y encuestas se vinculan automáticamente aquí.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={openNewCompose}
                          className="px-4 py-2 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Redactar correo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode('templates')}
                          className={`px-4 py-2 rounded-full border text-xs font-semibold cursor-pointer ${
                            darkSurface
                              ? 'border-white/15 hover:bg-white/10'
                              : 'border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          Usar plantilla oficial
                        </button>
                      </div>
                    </div>
                  ) : (
                    pageMessages.map((msg) => {
                      const isChecked = selectedIds.includes(msg.id);
                      const isUnread = !msg.read;
                      const rowHeight = mailbox.density === 'compacta' ? 'py-1.5' : 'py-2.5';
                      const rowBg = isChecked
                        ? darkSurface
                          ? 'bg-sky-500/15'
                          : 'bg-[#C2DBFF]/60'
                        : isUnread
                        ? darkSurface
                          ? 'bg-white/[0.04]'
                          : translucent
                          ? 'bg-white/95'
                          : 'bg-white'
                        : darkSurface
                        ? 'bg-transparent text-slate-300'
                        : translucent
                        ? 'bg-[#EEF2F7]/85'
                        : 'bg-[#F2F6FC]/70';

                      const sourceTag =
                        msg.sourceModuleId && msg.sourceKind !== 'mail'
                          ? SOURCE_MODULE_LABELS[msg.sourceModuleId]
                          : null;

                      return (
                        <div
                          key={msg.id}
                          onClick={() => handleRowClick(msg)}
                          className={`group px-3 sm:px-4 ${rowHeight} flex items-center gap-2 sm:gap-3 text-[13px] cursor-pointer transition-colors hover:shadow-[inset_0_-1px_0_rgba(0,0,0,0.08)] hover:z-10 relative ${rowBg}`}
                        >
                          {/* Checkbox */}
                          <div
                            className="shrink-0 flex items-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                setSelectedIds((prev) =>
                                  prev.includes(msg.id)
                                    ? prev.filter((id) => id !== msg.id)
                                    : [...prev, msg.id]
                                )
                              }
                              className="cursor-pointer"
                              aria-label={`Seleccionar ${msg.subject}`}
                            />
                          </div>

                          {/* Star */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              patchMessage(msg.id, { starred: !msg.starred });
                            }}
                            title={msg.starred ? 'Quitar destacado' : 'Destacar'}
                            className="p-0.5 shrink-0 cursor-pointer opacity-75 hover:opacity-100"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                msg.starred ? 'text-amber-400 fill-amber-400 opacity-100' : ''
                              }`}
                            />
                          </button>

                          {/* Important marker */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              patchMessage(msg.id, { important: !msg.important });
                            }}
                            title={msg.important ? 'Quitar importante' : 'Marcar importante'}
                            className="hidden sm:inline-flex p-0.5 shrink-0 cursor-pointer opacity-55 hover:opacity-100"
                          >
                            <Flag
                              className={`w-3.5 h-3.5 ${
                                msg.important ? 'text-amber-500 fill-amber-500' : ''
                              }`}
                            />
                          </button>

                          {/* Sender */}
                          <span
                            className={`w-32 sm:w-44 shrink-0 truncate ${
                              isUnread ? 'font-bold' : 'font-normal opacity-85'
                            }`}
                          >
                            {msg.folder === 'borradores'
                              ? 'Borrador'
                              : msg.folder === 'enviados'
                              ? `Para: ${msg.to}`
                              : msg.fromName}
                            {msg.replies.length > 0 && (
                              <span className="ml-1.5 text-[11px] font-normal opacity-65 tabular-nums">
                                {msg.replies.length + 1}
                              </span>
                            )}
                          </span>

                          {/* Subject + Snippet */}
                          <div className="flex-1 min-w-0 flex items-baseline gap-1.5 truncate">
                            <span
                              className={`truncate shrink-0 max-w-[55%] ${
                                isUnread ? 'font-bold' : 'font-normal opacity-90'
                              }`}
                            >
                              {msg.subject}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 truncate hidden md:inline">
                              — {msg.snippet}
                            </span>
                            {sourceTag && (
                              <span className="text-[11px] text-slate-400 hidden xl:inline shrink-0">
                                · {sourceTag}
                              </span>
                            )}
                          </div>

                          {/* Attachment & Labels */}
                          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                            {msg.labelIds.slice(0, 2).map((id) => {
                              const lbl = mailbox.labels.find((l) => l.id === id);
                              if (!lbl) return null;
                              return (
                                <span
                                  key={id}
                                  title={lbl.name}
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: lbl.color }}
                                />
                              );
                            })}
                            {(msg.hasAttachments ||
                              (msg.attachments && msg.attachments.length > 0)) && (
                              <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </div>

                          {/* Date (hidden on row hover to reveal quick actions) */}
                          <span
                            className={`text-xs tabular-nums shrink-0 w-16 text-right group-hover:hidden ${
                              isUnread ? 'font-bold' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {formatGmailDate(msg.dateISO)}
                          </span>

                          {/* Quick Hover Actions */}
                          <div
                            className="hidden group-hover:flex items-center gap-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                patchMessage(msg.id, { archived: true });
                                onToast('Archivado.');
                              }}
                              title="Archivar"
                              className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                patchMessage(
                                  msg.id,
                                  msg.folder === 'papelera'
                                    ? { deletedForever: true }
                                    : { folder: 'papelera' }
                                );
                                onToast(
                                  msg.folder === 'papelera'
                                    ? 'Eliminado definitivamente.'
                                    : 'Movido a la Papelera.'
                                );
                              }}
                              title="Eliminar"
                              className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => patchMessage(msg.id, { read: !msg.read })}
                              title={msg.read ? 'Marcar como no leído' : 'Marcar como leído'}
                              className="p-1.5 rounded-full hover:bg-slate-500/15 cursor-pointer"
                            >
                              {msg.read ? (
                                <Mail className="w-3.5 h-3.5" />
                              ) : (
                                <MailOpen className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Quiet Footer Bar */}
                <div
                  className={`px-4 py-1.5 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0 ${
                    darkSurface ? 'border-white/10' : 'border-slate-200/70'
                  }`}
                >
                  <span className="truncate">
                    Vinculado con Email Oficial · Notificaciones · Noticias · Tablón · Prensa · Encuestas
                  </span>
                  <span className="tabular-nums shrink-0 inline-flex items-center gap-1.5">
                    <Users className="w-3 h-3" />
                    <span>{recipientSuggestions.length} contactos y grupos</span>
                  </span>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Floating Gmail Compose Modal */}
      {composeInitial && (
        <GmailComposeModal
          initial={composeInitial}
          suggestions={recipientSuggestions}
          labels={mailbox.labels}
          signature={mailbox.signature}
          autoAppendSignature={mailbox.autoAppendSignature}
          instName={instName}
          instCode={instCode}
          instInitials={(activeInstitution.crestInitials || instCode || 'SP').slice(0, 3).toUpperCase()}
          instRubro={instRubro}
          instAddress={instAddress}
          fromName={userName}
          fromEmail={userEmail}
          isDark={isDark}
          onToast={onToast}
          onCloseSaveDraft={handleSaveDraft}
          onDiscard={handleDiscardDraft}
          onSend={handleSendCompose}
        />
      )}
    </div>
  );
};
