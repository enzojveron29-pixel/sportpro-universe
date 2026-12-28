import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Inbox,
  Kanban,
  Lock,
  MessageSquare,
  Plus,
  Printer,
  Search,
  Send,
  ShieldAlert,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  ASSIGNEE_AREAS,
  HelpDeskFaqArticle,
  HelpDeskMacro,
  HelpDeskStoreState,
  HelpDeskTicket,
  SLA_HOURS_BY_PRIORITY,
  TICKET_CATEGORIES,
  TICKET_CHANNELS,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TICKET_TEMPLATES,
  TicketCategory,
  TicketChannel,
  TicketPriority,
  TicketStatus,
  buildSeedHelpDeskState,
  computeDueDateISO,
  exportHelpDeskCSV,
  formatDateTimeShortES,
  formatRelativeTimeES,
  getTicketSlaInfo,
  nextTicketCode,
} from '../../lib/helpdeskUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';

type HelpDeskTab = 'bandeja' | 'kanban' | 'conocimiento' | 'metricas';

export const HelpDeskModule: React.FC = () => {
  const {
    user,
    theme,
    activeInstitution,
    moduleItems,
    addNotification,
    logAudit,
    navigateTo,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currentUserName = user?.displayName || 'Staff';
  const storageKey = `sportpro_helpdesk_v2_${activeInstitution.id}`;

  const hydrateStore = (raw: string | null): HelpDeskStoreState => {
    const seed = buildSeedHelpDeskState(activeInstitution.id, currentUserName);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<HelpDeskStoreState>;
      if (parsed && Array.isArray(parsed.tickets)) {
        return {
          tickets: parsed.tickets,
          macros: Array.isArray(parsed.macros) && parsed.macros.length > 0 ? parsed.macros : seed.macros,
          faqs: Array.isArray(parsed.faqs) && parsed.faqs.length > 0 ? parsed.faqs : seed.faqs,
        };
      }
    } catch {
      // fallback to seed
    }
    return seed;
  };

  const [store, setStore] = useState<HelpDeskStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedHelpDeskState(activeInstitution.id, currentUserName);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedHelpDeskState(activeInstitution.id, currentUserName));
    }
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, store]);

  // Navigation & feedback
  const [activeTab, setActiveTab] = useState<HelpDeskTab>('bandeja');
  const [toastMsg, setToastMsg] = useState('');

  // Queue filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Activos' | TicketStatus>('Activos');
  const [priorityFilter, setPriorityFilter] = useState<'Todas' | TicketPriority>('Todas');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | TicketCategory>('Todas');
  const [onlyMine, setOnlyMine] = useState(false);
  const [onlySlaRisk, setOnlySlaRisk] = useState(false);

  // Selected ticket in Bandeja
  const [selectedTicketId, setSelectedTicketId] = useState<string>(() => store.tickets[0]?.id || '');

  // Reply & Checklist composer
  const [replyBody, setReplyBody] = useState('');
  const [replyInternal, setReplyInternal] = useState(false);
  const [replyMedia, setReplyMedia] = useState<MediaAttachment[]>([]);
  const [newChecklistLabel, setNewChecklistLabel] = useState('');

  // New Ticket Modal
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [newTicketMedia, setNewTicketMedia] = useState<MediaAttachment[]>([]);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] = useState<TicketCategory>('Infraestructura & Mantenimiento');
  const [formPriority, setFormPriority] = useState<TicketPriority>('Media');
  const [formChannel, setFormChannel] = useState<TicketChannel>('Presencial / Recepción');
  const [formRequesterName, setFormRequesterName] = useState('');
  const [formRequesterRole, setFormRequesterRole] = useState('Deportista / Socio');
  const [formRequesterContact, setFormRequesterContact] = useState('');
  const [formLocation, setFormLocation] = useState('Sede Central');
  const [formLinkedRef, setFormLinkedRef] = useState('');
  const [formAssigneeArea, setFormAssigneeArea] = useState(ASSIGNEE_AREAS[0].area);
  const [formAssigneeName, setFormAssigneeName] = useState(ASSIGNEE_AREAS[0].defaultLead);
  const [formInitialChecklist, setFormInitialChecklist] = useState<string[]>([
    'Recepción y validación inicial del caso',
    'Resolución técnica o administrativa',
  ]);

  // Knowledge Base & Macros state
  const [faqSearch, setFaqSearch] = useState('');
  const [showNewFaqForm, setShowNewFaqForm] = useState(false);
  const [faqTitle, setFaqTitle] = useState('');
  const [faqCategory, setFaqCategory] = useState<TicketCategory>('Atención al Socio & Sugerencias');
  const [faqSummary, setFaqSummary] = useState('');
  const [faqStepsRaw, setFaqStepsRaw] = useState('');

  const [showNewMacroForm, setShowNewMacroForm] = useState(false);
  const [macroTitle, setMacroTitle] = useState('');
  const [macroCategory, setMacroCategory] = useState<TicketCategory | 'General'>('General');
  const [macroBody, setMacroBody] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3500);
  };

  // Directory people for quick requester selection
  const knownPeople = useMemo(() => {
    return moduleItems
      .filter((i) => !i.deleted && (i.moduleId === 'personas' || i.moduleId === 'gimnasio'))
      .map((i) => ({
        id: i.id,
        name: i.title.split('—')[0].trim(),
        category: i.category || 'Plantel / Socio',
      }));
  }, [moduleItems]);

  // KPI metrics computed from real ticket store
  const kpis = useMemo(() => {
    const active = store.tickets.filter((t) => t.status !== 'Resuelto' && t.status !== 'Cerrado');
    const criticalOrHigh = active.filter((t) => t.priority === 'Crítica' || t.priority === 'Alta').length;

    let slaOkCount = 0;
    let slaBreachedActive = 0;
    store.tickets.forEach((t) => {
      const sla = getTicketSlaInfo(t);
      if (sla.state === 'breached') {
        slaBreachedActive++;
      } else if (sla.state === 'closed') {
        if (sla.hoursDelta >= 0) slaOkCount++;
      } else {
        slaOkCount++;
      }
    });

    const slaCompliancePct =
      store.tickets.length > 0 ? Math.round((slaOkCount / store.tickets.length) * 100) : 100;

    const resolvedTickets = store.tickets.filter((t) => t.resolvedAtISO);
    const avgResolutionHours =
      resolvedTickets.length > 0
        ? (
            resolvedTickets.reduce((acc, t) => {
              const ms =
                new Date(t.resolvedAtISO!).getTime() - new Date(t.createdAtISO).getTime();
              return acc + Math.max(0.5, ms / 3600000);
            }, 0) / resolvedTickets.length
          ).toFixed(1)
        : '—';

    const rated = store.tickets.filter((t) => typeof t.satisfactionRating === 'number');
    const avgCsat =
      rated.length > 0
        ? (
            rated.reduce((acc, t) => acc + (t.satisfactionRating || 0), 0) / rated.length
          ).toFixed(1)
        : '—';

    return {
      activeCount: active.length,
      criticalOrHigh,
      slaCompliancePct,
      slaBreachedActive,
      avgResolutionHours,
      avgCsat,
      ratedCount: rated.length,
      totalCount: store.tickets.length,
    };
  }, [store.tickets]);

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.tickets
      .filter((t) => {
        if (statusFilter === 'Activos') {
          if (t.status === 'Resuelto' || t.status === 'Cerrado') return false;
        } else if (statusFilter !== 'Todos' && t.status !== statusFilter) {
          return false;
        }
        if (priorityFilter !== 'Todas' && t.priority !== priorityFilter) return false;
        if (categoryFilter !== 'Todas' && t.category !== categoryFilter) return false;
        if (onlyMine && !t.assigneeName.toLowerCase().includes(currentUserName.toLowerCase().split(' ')[0])) {
          return false;
        }
        if (onlySlaRisk) {
          const sla = getTicketSlaInfo(t);
          if (sla.state !== 'warning' && sla.state !== 'breached') return false;
        }
        if (!q) return true;
        return (
          t.code.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.requesterName.toLowerCase().includes(q) ||
          t.assigneeName.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAtISO).getTime() - new Date(a.updatedAtISO).getTime());
  }, [
    store.tickets,
    searchQuery,
    statusFilter,
    priorityFilter,
    categoryFilter,
    onlyMine,
    onlySlaRisk,
    currentUserName,
  ]);

  const selectedTicket = useMemo(() => {
    return (
      store.tickets.find((t) => t.id === selectedTicketId) ||
      filteredTickets[0] ||
      store.tickets[0] ||
      null
    );
  }, [store.tickets, selectedTicketId, filteredTickets]);

  // Analytics aggregations
  const analyticsByCategory = useMemo(() => {
    return TICKET_CATEGORIES.map((cat) => {
      const items = store.tickets.filter((t) => t.category === cat);
      const open = items.filter((t) => t.status !== 'Resuelto' && t.status !== 'Cerrado').length;
      const closed = items.length - open;
      return {
        name: cat.split('&')[0].split(',')[0].trim(),
        fullName: cat,
        activos: open,
        resueltos: closed,
      };
    });
  }, [store.tickets]);

  const workloadByAssignee = useMemo(() => {
    const map = new Map<
      string,
      { name: string; area: string; active: number; resolved: number; breached: number }
    >();
    store.tickets.forEach((t) => {
      const curr = map.get(t.assigneeName) || {
        name: t.assigneeName,
        area: t.assigneeArea,
        active: 0,
        resolved: 0,
        breached: 0,
      };
      if (t.status === 'Resuelto' || t.status === 'Cerrado') {
        curr.resolved++;
      } else {
        curr.active++;
        if (getTicketSlaInfo(t).state === 'breached') curr.breached++;
      }
      map.set(t.assigneeName, curr);
    });
    return Array.from(map.values());
  }, [store.tickets]);

  // Ticket mutation helpers
  const updateTicket = (ticketId: string, updater: (t: HelpDeskTicket) => HelpDeskTicket) => {
    setStore((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === ticketId ? updater(t) : t)),
    }));
  };

  const handleStatusChange = (ticket: HelpDeskTicket, nextStatus: TicketStatus) => {
    const nowISO = new Date().toISOString();
    const isClosing = nextStatus === 'Resuelto' || nextStatus === 'Cerrado';
    updateTicket(ticket.id, (t) => ({
      ...t,
      status: nextStatus,
      updatedAtISO: nowISO,
      resolvedAtISO: isClosing ? t.resolvedAtISO || nowISO : undefined,
      comments: [
        ...t.comments,
        {
          id: `cmt_${Date.now()}`,
          author: currentUserName,
          role: 'Staff Mesa de Ayuda',
          body: `Estado actualizado de "${t.status}" a "${nextStatus}".`,
          createdAtISO: nowISO,
          isInternalNote: true,
        },
      ],
    }));
    logAudit('Ticket actualizado', 'mesa_ayuda', `${ticket.code} → ${nextStatus}`);
    showToast(`${ticket.code} marcado como "${nextStatus}".`);
  };

  const handlePriorityChange = (ticket: HelpDeskTicket, nextPriority: TicketPriority) => {
    const nowISO = new Date().toISOString();
    updateTicket(ticket.id, (t) => ({
      ...t,
      priority: nextPriority,
      dueAtISO: computeDueDateISO(t.createdAtISO, nextPriority),
      updatedAtISO: nowISO,
    }));
    showToast(`Prioridad de ${ticket.code} ajustada a ${nextPriority}.`);
  };

  const handleAssigneeChange = (ticket: HelpDeskTicket, areaName: string) => {
    const areaObj = ASSIGNEE_AREAS.find((a) => a.area === areaName);
    if (!areaObj) return;
    const nowISO = new Date().toISOString();
    updateTicket(ticket.id, (t) => ({
      ...t,
      assigneeArea: areaObj.area,
      assigneeName: areaObj.defaultLead,
      updatedAtISO: nowISO,
      comments: [
        ...t.comments,
        {
          id: `cmt_${Date.now()}`,
          author: currentUserName,
          role: 'Derivación Interna',
          body: `Caso derivado a ${areaObj.area} (${areaObj.defaultLead}).`,
          createdAtISO: nowISO,
          isInternalNote: true,
        },
      ],
    }));
    showToast(`${ticket.code} derivado a ${areaObj.area}.`);
  };

  const handleSendComment = (markResolved: boolean = false) => {
    if (!selectedTicket || (!replyBody.trim() && replyMedia.length === 0)) return;
    const nowISO = new Date().toISOString();
    const commentId = `cmt_${Date.now()}`;
    if (replyMedia.length > 0) {
      saveEntityMedia(commentId, replyMedia);
    }
    const bodyText =
      replyBody.trim() || `Adjunto multimedia (${replyMedia.length} archivo/s)`;
    updateTicket(selectedTicket.id, (t) => ({
      ...t,
      status: markResolved
        ? 'Resuelto'
        : !replyInternal && t.status === 'Abierto'
        ? 'En Progreso'
        : t.status,
      resolvedAtISO: markResolved ? nowISO : t.resolvedAtISO,
      updatedAtISO: nowISO,
      comments: [
        ...t.comments,
        {
          id: commentId,
          author: currentUserName,
          role: replyInternal ? 'Nota Interna Staff' : 'Respuesta Oficial',
          body: bodyText,
          createdAtISO: nowISO,
          isInternalNote: replyInternal,
        },
      ],
    }));
    if (!replyInternal) {
      addNotification({
        title: `Respuesta en ${selectedTicket.code}`,
        body: `${selectedTicket.title} — ${bodyText.slice(0, 75)}`,
        level: 'info',
        moduleId: 'mesa_ayuda',
      });
    }
    setReplyBody('');
    setReplyMedia([]);
    showToast(
      markResolved
        ? `Respuesta enviada y ${selectedTicket.code} marcado como Resuelto.`
        : replyInternal
        ? 'Nota interna registrada.'
        : 'Respuesta enviada al solicitante.'
    );
  };

  const handleToggleChecklist = (ticketId: string, itemId: string) => {
    const nowISO = new Date().toISOString();
    updateTicket(ticketId, (t) => ({
      ...t,
      updatedAtISO: nowISO,
      checklist: t.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
    }));
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !newChecklistLabel.trim()) return;
    const nowISO = new Date().toISOString();
    updateTicket(selectedTicket.id, (t) => ({
      ...t,
      updatedAtISO: nowISO,
      checklist: [
        ...t.checklist,
        { id: `chk_${Date.now()}`, label: newChecklistLabel.trim(), done: false },
      ],
    }));
    setNewChecklistLabel('');
  };

  const handleRateTicket = (ticket: HelpDeskTicket, rating: 1 | 2 | 3 | 4 | 5) => {
    updateTicket(ticket.id, (t) => ({
      ...t,
      satisfactionRating: rating,
      updatedAtISO: new Date().toISOString(),
    }));
    showToast(`Calificación ${rating}/5 registrada para ${ticket.code}.`);
  };

  const handleDeleteTicket = (ticket: HelpDeskTicket) => {
    requestDoubleConfirm({
      title: `Eliminar ticket ${ticket.code}`,
      description: `Se eliminará "${ticket.title}" junto con su historial de conversación.`,
      confirmLabel: 'Eliminar Ticket',
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          tickets: prev.tickets.filter((t) => t.id !== ticket.id),
        }));
        logAudit('Ticket eliminado', 'mesa_ayuda', `${ticket.code} · ${ticket.title}`);
        showToast(`Ticket ${ticket.code} eliminado.`);
      },
    });
  };

  const handleApplyTemplate = (tplId: string) => {
    const tpl = TICKET_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setFormCategory(tpl.category);
    setFormPriority(tpl.priority);
    setFormAssigneeArea(tpl.assigneeArea);
    setFormAssigneeName(tpl.assigneeName);
    if (!formTitle.trim()) setFormTitle(tpl.titlePrefix);
    setFormInitialChecklist(tpl.checklist);
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const nowISO = new Date().toISOString();
    const code = nextTicketCode(store.tickets);
    const created: HelpDeskTicket = {
      id: `tck_${Date.now()}`,
      code,
      title: formTitle.trim(),
      description: formDescription.trim() || 'Solicitud registrada desde Mesa de Ayuda.',
      category: formCategory,
      priority: formPriority,
      status: 'Abierto',
      channel: formChannel,
      requesterName: formRequesterName.trim() || currentUserName,
      requesterRole: formRequesterRole,
      requesterContact: formRequesterContact.trim() || 'Contacto en padrón',
      assigneeName: formAssigneeName,
      assigneeArea: formAssigneeArea,
      location: formLocation.trim() || 'Sede Central',
      linkedRef: formLinkedRef.trim() || undefined,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      dueAtISO: computeDueDateISO(nowISO, formPriority),
      checklist: formInitialChecklist.map((lbl, idx) => ({
        id: `chk_${Date.now()}_${idx}`,
        label: lbl,
        done: false,
      })),
      comments: [
        {
          id: `cmt_${Date.now()}`,
          author: formRequesterName.trim() || currentUserName,
          role: 'Solicitante',
          body: formDescription.trim() || formTitle.trim(),
          createdAtISO: nowISO,
          isInternalNote: false,
        },
      ],
    };

    if (newTicketMedia.length > 0) {
      saveEntityMedia(created.id, newTicketMedia);
    }
    setStore((prev) => ({ ...prev, tickets: [created, ...prev.tickets] }));
    setSelectedTicketId(created.id);
    setActiveTab('bandeja');
    setStatusFilter('Activos');
    setShowNewTicketModal(false);
    setNewTicketMedia([]);
    setFormTitle('');
    setFormDescription('');
    setFormRequesterName('');
    setFormRequesterContact('');
    setFormLinkedRef('');

    logAudit('Nuevo Ticket creado', 'mesa_ayuda', `${code} (${formPriority}) · ${created.title}`);
    if (formPriority === 'Crítica' || formPriority === 'Alta') {
      addNotification({
        title: `Nuevo Ticket ${formPriority}: ${code}`,
        body: `${created.title} · Derivado a ${created.assigneeArea}`,
        level: formPriority === 'Crítica' ? 'critical' : 'warning',
        moduleId: 'mesa_ayuda',
      });
    }
    showToast(`Ticket ${code} creado con SLA de ${SLA_HOURS_BY_PRIORITY[formPriority]}h.`);
  };

  const handleCreateFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqTitle.trim() || !faqSummary.trim()) return;
    const steps = faqStepsRaw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const article: HelpDeskFaqArticle = {
      id: `faq_${Date.now()}`,
      title: faqTitle.trim(),
      category: faqCategory,
      summary: faqSummary.trim(),
      steps: steps.length > 0 ? steps : ['Verificar situación en sede y registrar seguimiento.'],
      helpfulCount: 1,
      updatedAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, faqs: [article, ...prev.faqs] }));
    setFaqTitle('');
    setFaqSummary('');
    setFaqStepsRaw('');
    setShowNewFaqForm(false);
    showToast('Artículo agregado a la Base de Conocimiento.');
  };

  const handleCreateMacro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!macroTitle.trim() || !macroBody.trim()) return;
    const macro: HelpDeskMacro = {
      id: `mac_${Date.now()}`,
      title: macroTitle.trim(),
      category: macroCategory,
      body: macroBody.trim(),
    };
    setStore((prev) => ({ ...prev, macros: [macro, ...prev.macros] }));
    setMacroTitle('');
    setMacroBody('');
    setShowNewMacroForm(false);
    showToast('Macro de respuesta rápida guardada.');
  };

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const modalCard = isDark
    ? 'bg-[#121722] border border-white/[0.10] text-slate-100 shadow-2xl'
    : 'bg-white border border-slate-200 text-slate-900 shadow-2xl';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-800';

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  const priorityTextColor = (p: TicketPriority) => {
    if (p === 'Crítica') return 'text-red-600 dark:text-red-400 font-semibold';
    if (p === 'Alta') return 'text-amber-600 dark:text-amber-400 font-semibold';
    if (p === 'Media') return 'text-sky-600 dark:text-sky-400 font-medium';
    return mutedText;
  };

  const statusTextColor = (s: TicketStatus) => {
    if (s === 'Resuelto' || s === 'Cerrado') return 'text-emerald-600 dark:text-emerald-400 font-medium';
    if (s === 'Esperando Respuesta') return 'text-amber-600 dark:text-amber-400 font-medium';
    if (s === 'En Progreso') return 'text-sky-600 dark:text-sky-400 font-medium';
    return 'text-red-600 dark:text-red-400 font-semibold';
  };

  const slaTextColor = (state: 'ok' | 'warning' | 'breached' | 'closed') => {
    if (state === 'breached') return 'text-red-600 dark:text-red-400 font-semibold';
    if (state === 'warning') return 'text-amber-600 dark:text-amber-400 font-medium';
    if (state === 'closed') return 'text-emerald-600 dark:text-emerald-400';
    return mutedText;
  };

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    if (!q) return store.faqs;
    return store.faqs.filter(
      (f) =>
        f.title.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [store.faqs, faqSearch]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title="Mesa de Ayuda y Tickets"
        subtitle={`${activeInstitution.name} · Operación y Servicios · ${kpis.totalCount} casos históricos con SLA`}
        icon={<Inbox className="w-5 h-5 text-rose-200" />}
        helpId="mesa_ayuda"
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigateTo('centro_ayuda')}
                className="px-3.5 py-2 rounded-xl border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-300" />
                <span>Manual & Ayuda (i)</span>
              </button>
              <HelpInfoButton helpId="centro_ayuda" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowNewTicketModal(true)}
                className="px-4 py-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Nuevo Ticket</span>
              </button>
              <HelpInfoButton helpId="mesa_ayuda.btn_nuevo" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportHelpDeskCSV(store.tickets, activeInstitution.name)}
                className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="mesa_ayuda.btn_csv" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
              <HelpInfoButton helpId="mesa_ayuda.btn_imprimir" size="xs" />
            </div>
          </>
        }
      />

      {/* Navigation Segmented Tabs */}
      <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className={`inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl border ${subtleSurface}`}>
            {(
              [
                { id: 'bandeja', label: 'Bandeja & Detalle', icon: Inbox },
                { id: 'kanban', label: 'Tablero Kanban', icon: Kanban },
                { id: 'conocimiento', label: 'Base de Conocimiento & Macros', icon: BookOpen },
                { id: 'metricas', label: 'Métricas & SLA', icon: BarChart3 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <div key={tab.id} className="inline-flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? isDark
                          ? 'bg-[#182032] text-white border border-white/[0.08]'
                          : 'bg-white text-slate-900 border border-slate-200 shadow-xs'
                        : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                  <HelpInfoButton helpId={`mesa_ayuda.tab_${tab.id}`} size="xs" />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOnlyMine((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  onlyMine
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : subtleSurface
                }`}
              >
                Mis asignados
              </button>
              <HelpInfoButton helpId="mesa_ayuda.filtro_mios" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOnlySlaRisk((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  onlySlaRisk
                    ? 'bg-amber-600 border-amber-600 text-white'
                    : subtleSurface
                }`}
              >
                SLA en riesgo
              </button>
              <HelpInfoButton helpId="mesa_ayuda.filtro_sla" size="xs" />
            </div>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-3 ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <NeonKpiCard
          label="Tickets Activos"
          value={kpis.activeCount}
          secondaryValue={`${kpis.criticalOrHigh} prioridad alta/crítica`}
          subtitle="Mesa de ayuda y soporte operativo"
          subtitleAccent={kpis.criticalOrHigh > 0}
          accentColor="#C83246"
          visualKey="ticket soporte"
          indexSeed={0}
          helpId="mesa_ayuda.kpi_activos"
          icon={<Inbox className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Cumplimiento SLA"
          value={`${kpis.slaCompliancePct}%`}
          secondaryValue={kpis.slaBreachedActive > 0 ? `${kpis.slaBreachedActive} vencidos` : 'Sin demoras críticas'}
          subtitle="Acuerdos de nivel de servicio"
          subtitleAccent={kpis.slaBreachedActive > 0}
          accentColor="#2E8B6D"
          visualKey="sla cumplimiento"
          indexSeed={1}
          helpId="mesa_ayuda.kpi_sla"
          icon={<ShieldAlert className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Resolución Promedio"
          value={kpis.avgResolutionHours === '—' ? '—' : `${kpis.avgResolutionHours} h`}
          subtitle="Meta institucional ≤ 24 h"
          accentColor="#3B7DDD"
          visualKey="tiempo"
          indexSeed={2}
          helpId="mesa_ayuda.kpi_resolucion"
          icon={<Clock className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Satisfacción CSAT"
          value={kpis.avgCsat === '—' ? '—' : `${kpis.avgCsat}/5`}
          secondaryValue={`${kpis.ratedCount} encuestas`}
          subtitle="Valoración de socios y staff"
          accentColor="#C68A32"
          visualKey="csat satisfaccion"
          indexSeed={3}
          helpId="mesa_ayuda.kpi_csat"
          icon={<Star className="w-4 h-4" />}
        />
      </div>

      {/* VIEW 1: BANDEJA & DETALLE (MASTER-DETAIL) */}
      {activeTab === 'bandeja' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs ${cardSurface}`}>
            <div className="relative lg:col-span-5">
              <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por código (TCK-), asunto, solicitante, sede..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border ${subtleSurface}`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className={`lg:col-span-2 px-2.5 py-2 rounded-lg border ${subtleSurface}`}
            >
              <option value="Activos">Solo Activos</option>
              <option value="Todos">Todos los Estados</option>
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
              className={`lg:col-span-2 px-2.5 py-2 rounded-lg border ${subtleSurface}`}
            >
              <option value="Todas">Todas las Prioridades</option>
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  Prioridad {p}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
              className={`lg:col-span-3 px-2.5 py-2 rounded-lg border ${subtleSurface}`}
            >
              <option value="Todas">Todas las Categorías</option>
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 5 Cols: Ticket Queue */}
            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-5 overflow-hidden ${cardSurface}`}>
              <div className={`px-4 py-3 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between text-xs ${subtleSurface}`}>
                <span className="font-semibold">Cola de Atención</span>
                <span className={`font-mono tabular-nums ${mutedText}`}>
                  {filteredTickets.length} {filteredTickets.length === 1 ? 'caso' : 'casos'}
                </span>
              </div>

              {filteredTickets.length === 0 ? (
                <div className="p-8 text-center text-xs space-y-3">
                  <p className={mutedText}>No hay tickets que coincidan con los filtros actuales.</p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('Todos');
                        setPriorityFilter('Todas');
                        setCategoryFilter('Todas');
                        setOnlyMine(false);
                        setOnlySlaRisk(false);
                      }}
                      className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                    >
                      Limpiar filtros
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewTicketModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                    >
                      Crear Ticket
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-white/[0.08] max-h-[680px] overflow-y-auto">
                  {filteredTickets.map((ticket) => {
                    const active = selectedTicket?.id === ticket.id;
                    const sla = getTicketSlaInfo(ticket);
                    return (
                      <button
                        key={ticket.id}
                        type="button"
                        onClick={() => setSelectedTicketId(ticket.id)}
                        className={`w-full text-left p-4 space-y-1.5 transition-colors cursor-pointer ${
                          active
                            ? isDark
                              ? 'bg-[#182032]'
                              : 'bg-slate-100/90'
                            : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono tabular-nums font-bold text-rose-500">
                              {ticket.code}
                            </span>
                            <span aria-hidden="true" className={mutedText}>·</span>
                            <span className={priorityTextColor(ticket.priority)}>
                              {ticket.priority}
                            </span>
                            <span aria-hidden="true" className={mutedText}>·</span>
                            <span className={`truncate ${mutedText}`}>{ticket.channel}</span>
                          </div>
                          <span className={`font-mono tabular-nums shrink-0 ${slaTextColor(sla.state)}`}>
                            {sla.label}
                          </span>
                        </div>

                        <p className="text-xs font-semibold leading-snug line-clamp-2">
                          {ticket.title}
                        </p>

                        <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] ${mutedText}`}>
                          <span className="truncate">
                            {ticket.requesterName} · {ticket.assigneeArea.split('&')[0].trim()}
                          </span>
                          <span className={statusTextColor(ticket.status)}>{ticket.status}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right 7 Cols: Ticket Inspector & Thread */}
            <div className="lg:col-span-7">
              {!selectedTicket ? (
                <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-10 text-center text-xs space-y-3 ${cardSurface}`}>
                  <p className={mutedText}>Seleccioná un ticket de la cola para ver su detalle y seguimiento.</p>
                </div>
              ) : (
                (() => {
                  const sla = getTicketSlaInfo(selectedTicket);
                  const doneChecks = selectedTicket.checklist.filter((c) => c.done).length;
                  const totalChecks = selectedTicket.checklist.length;
                  return (
                    <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 space-y-5 ${cardSurface}`}>
                      {/* Ticket Top Header */}
                      <div className="space-y-2 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
                            <span className="font-mono tabular-nums font-bold text-rose-500">
                              {selectedTicket.code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{selectedTicket.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatRelativeTimeES(selectedTicket.createdAtISO)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-mono tabular-nums ${slaTextColor(sla.state)}`}>
                              {sla.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteTicket(selectedTicket)}
                              title="Eliminar ticket"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <h2 className="text-lg font-bold leading-snug">{selectedTicket.title}</h2>
                        <p className={`text-xs leading-relaxed ${mutedText}`}>
                          {selectedTicket.description}
                        </p>

                        {/* Clean unboxed metadata strip */}
                        <div className={`pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${mutedText}`}>
                          <span>
                            Solicitante: <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>{selectedTicket.requesterName}</strong> ({selectedTicket.requesterRole})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Contacto: {selectedTicket.requesterContact}</span>
                          <span aria-hidden="true">·</span>
                          <span>Ubicación: {selectedTicket.location}</span>
                          {selectedTicket.linkedRef && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">Ref: {selectedTicket.linkedRef}</span>
                            </>
                          )}
                        </div>
                        <MediaAttachmentGallery entityId={selectedTicket.id} />
                      </div>

                      {/* Inline Operational Controls */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className={`block mb-1 font-medium ${mutedText}`}>Estado del Caso</label>
                          <select
                            value={selectedTicket.status}
                            onChange={(e) =>
                              handleStatusChange(selectedTicket, e.target.value as TicketStatus)
                            }
                            className={`w-full px-3 py-2 rounded-lg border font-medium ${subtleSurface}`}
                          >
                            {TICKET_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className={`block mb-1 font-medium ${mutedText}`}>Prioridad & SLA</label>
                          <select
                            value={selectedTicket.priority}
                            onChange={(e) =>
                              handlePriorityChange(selectedTicket, e.target.value as TicketPriority)
                            }
                            className={`w-full px-3 py-2 rounded-lg border font-medium ${subtleSurface}`}
                          >
                            {TICKET_PRIORITIES.map((p) => (
                              <option key={p} value={p}>
                                {p} (SLA {SLA_HOURS_BY_PRIORITY[p]}h)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className={`block mb-1 font-medium ${mutedText}`}>Área Derivada</label>
                          <select
                            value={selectedTicket.assigneeArea}
                            onChange={(e) => handleAssigneeChange(selectedTicket, e.target.value)}
                            className={`w-full px-3 py-2 rounded-lg border font-medium ${subtleSurface}`}
                          >
                            {ASSIGNEE_AREAS.map((a) => (
                              <option key={a.area} value={a.area}>
                                {a.area}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Escalation / Quick Cross-Module Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs py-2 border-y border-slate-200 dark:border-white/10">
                        <span className={mutedText}>
                          Responsable asignado: <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>{selectedTicket.assigneeName}</strong>
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              logAudit(
                                'Ticket escalado a Emergencias',
                                'mesa_ayuda',
                                `${selectedTicket.code} · ${selectedTicket.title}`
                              );
                              navigateTo('emergencias');
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-red-500/40 text-red-600 dark:text-red-400 font-medium flex items-center gap-1 cursor-pointer hover:bg-red-500/10"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Escalar a Emergencias</span>
                          </button>
                          {selectedTicket.status !== 'Resuelto' && selectedTicket.status !== 'Cerrado' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(selectedTicket, 'Resuelto')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                            >
                              Marcar Resuelto
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Resolution Checklist */}
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">Lista de Verificación Operativa</span>
                          <span className={`font-mono tabular-nums ${mutedText}`}>
                            {doneChecks}/{totalChecks} completados
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {selectedTicket.checklist.map((chk) => (
                            <label
                              key={chk.id}
                              className={`flex items-center gap-2.5 p-2 rounded-lg border cursor-pointer ${subtleSurface}`}
                            >
                              <input
                                type="checkbox"
                                checked={chk.done}
                                onChange={() => handleToggleChecklist(selectedTicket.id, chk.id)}
                                className="rounded accent-emerald-600 cursor-pointer"
                              />
                              <span className={chk.done ? 'line-through opacity-65' : ''}>
                                {chk.label}
                              </span>
                            </label>
                          ))}
                        </div>

                        <form onSubmit={handleAddChecklistItem} className="flex gap-2">
                          <input
                            type="text"
                            value={newChecklistLabel}
                            onChange={(e) => setNewChecklistLabel(e.target.value)}
                            placeholder="Agregar paso de verificación..."
                            className={`flex-1 px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                          />
                          <button
                            type="submit"
                            className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                          >
                            + Paso
                          </button>
                        </form>
                      </div>

                      {/* CSAT Rating when Resolved/Closed */}
                      {(selectedTicket.status === 'Resuelto' || selectedTicket.status === 'Cerrado') && (
                        <div className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${subtleSurface}`}>
                          <div>
                            <p className="font-semibold">Encuesta de Satisfacción (CSAT)</p>
                            <p className={mutedText}>
                              {selectedTicket.satisfactionRating
                                ? `Calificación registrada: ${selectedTicket.satisfactionRating}/5`
                                : 'Registrá la valoración del socio o solicitante al cierre.'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {([1, 2, 3, 4, 5] as const).map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => handleRateTicket(selectedTicket, star)}
                                className="p-1 cursor-pointer"
                                title={`Calificar ${star} de 5`}
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    (selectedTicket.satisfactionRating || 0) >= star
                                      ? 'text-amber-500 fill-amber-500'
                                      : 'text-slate-400'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Threaded Conversation */}
                      <div className="space-y-3 text-xs pt-2 border-t border-slate-200 dark:border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Historial de Conversación y Notas ({selectedTicket.comments.length})</span>
                          </span>
                        </div>

                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                          {selectedTicket.comments.map((cmt) => (
                            <div
                              key={cmt.id}
                              className={`p-3 rounded-lg border space-y-1 ${
                                cmt.isInternalNote
                                  ? isDark
                                    ? 'bg-amber-500/10 border-amber-500/30'
                                    : 'bg-amber-50 border-amber-200'
                                  : subtleSurface
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <span className="font-semibold flex items-center gap-1.5">
                                  {cmt.isInternalNote && <Lock className="w-3 h-3 text-amber-500" />}
                                  <span>{cmt.author}</span>
                                  <span aria-hidden="true" className={mutedText}>·</span>
                                  <span className={mutedText}>{cmt.role}</span>
                                </span>
                                <span className={`font-mono tabular-nums ${mutedText}`}>
                                  {formatDateTimeShortES(cmt.createdAtISO)}
                                </span>
                              </div>
                              <p className="leading-relaxed">{cmt.body}</p>
                              <MediaAttachmentGallery entityId={cmt.id} compact />
                            </div>
                          ))}
                        </div>

                        {/* Reply Composer with Macros */}
                        <div className="space-y-2 pt-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 dark:border-white/10">
                              <button
                                type="button"
                                onClick={() => setReplyInternal(false)}
                                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                                  !replyInternal
                                    ? 'bg-rose-600 text-white'
                                    : mutedText
                                }`}
                              >
                                Respuesta al Solicitante
                              </button>
                              <button
                                type="button"
                                onClick={() => setReplyInternal(true)}
                                className={`px-2.5 py-1 rounded-md font-medium flex items-center gap-1 cursor-pointer ${
                                  replyInternal
                                    ? 'bg-amber-600 text-white'
                                    : mutedText
                                }`}
                              >
                                <Lock className="w-3 h-3" />
                                <span>Nota Interna Staff</span>
                              </button>
                            </div>

                            <select
                              value=""
                              onChange={(e) => {
                                const mac = store.macros.find((m) => m.id === e.target.value);
                                if (mac) setReplyBody(mac.body);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border max-w-xs ${subtleSurface}`}
                            >
                              <option value="">Insertar macro / respuesta rápida...</option>
                              {store.macros.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.title}
                                </option>
                              ))}
                            </select>
                          </div>

                          <textarea
                            rows={3}
                            value={replyBody}
                            onChange={(e) => setReplyBody(e.target.value)}
                            placeholder={
                              replyInternal
                                ? 'Escribí una nota interna visible solo para el equipo...'
                                : 'Escribí una respuesta clara para el solicitante...'
                            }
                            className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                          />

                          <MediaAttachmentUploader
                            compact
                            isDark={isDark}
                            label="Adjuntar Foto, Video o GIF a la respuesta"
                            attachments={replyMedia}
                            onChange={setReplyMedia}
                          />

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={!replyBody.trim() && replyMedia.length === 0}
                              onClick={() => handleSendComment(false)}
                              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{replyInternal ? 'Guardar Nota Interna' : 'Enviar Respuesta'}</span>
                            </button>
                            {!replyInternal && selectedTicket.status !== 'Resuelto' && (
                              <button
                                type="button"
                                disabled={!replyBody.trim() && replyMedia.length === 0}
                                onClick={() => handleSendComment(true)}
                                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold cursor-pointer"
                              >
                                Enviar y Resolver
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: TABLERO KANBAN */}
      {activeTab === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {(
            [
              { status: 'Abierto' as TicketStatus, next: 'En Progreso' as TicketStatus, nextLabel: 'Tomar caso' },
              { status: 'En Progreso' as TicketStatus, next: 'Esperando Respuesta' as TicketStatus, nextLabel: 'Pedir respuesta' },
              { status: 'Esperando Respuesta' as TicketStatus, next: 'Resuelto' as TicketStatus, nextLabel: 'Resolver' },
              { status: 'Resuelto' as TicketStatus, next: 'Cerrado' as TicketStatus, nextLabel: 'Cerrar archivo' },
            ] as const
          ).map((col, idx) => {
            const colTickets = store.tickets.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                style={{ '--neon-accent': ['#C83246', '#3B7DDD', '#C68A32', '#2E8B6D'][idx % 4] } as React.CSSProperties}
                className={`overflow-hidden ${cardSurface}`}
              >
                <div className={`px-4 py-3 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between text-xs ${subtleSurface}`}>
                  <span className="font-bold">{col.status}</span>
                  <span className="font-mono tabular-nums font-semibold">{colTickets.length}</span>
                </div>

                <div className="p-3 space-y-2.5 min-h-[260px]">
                  {colTickets.length === 0 ? (
                    <p className={`text-xs text-center py-8 ${mutedText}`}>Sin tickets en esta columna.</p>
                  ) : (
                    colTickets.map((t) => {
                      const sla = getTicketSlaInfo(t);
                      return (
                        <div
                          key={t.id}
                          className={`p-3 rounded-xl border space-y-2 text-xs ${subtleSurface}`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono tabular-nums font-bold text-rose-500">
                              {t.code}
                            </span>
                            <span className={priorityTextColor(t.priority)}>{t.priority}</span>
                          </div>

                          <p className="font-semibold leading-snug">{t.title}</p>

                          <div className={`text-[11px] space-y-0.5 ${mutedText}`}>
                            <p className="truncate">{t.requesterName} · {t.location}</p>
                            <p className={`font-mono tabular-nums ${slaTextColor(sla.state)}`}>
                              {sla.label}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTicketId(t.id);
                                setActiveTab('bandeja');
                              }}
                              className="text-[11px] font-medium hover:underline cursor-pointer"
                            >
                              Abrir detalle
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(t, col.next)}
                              className="px-2 py-1 rounded bg-rose-500/10 text-rose-500 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <span>{col.nextLabel}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: BASE DE CONOCIMIENTO & MACROS */}
      {activeTab === 'conocimiento' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 Cols: FAQs & SOPs */}
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-7 p-5 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-display font-bold">Base de Conocimiento Institucional (SOPs & FAQ)</h2>
                <p className={`text-xs ${mutedText}`}>
                  Guías operativas para resolver consultas frecuentes antes de abrir un ticket.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewFaqForm((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Artículo</span>
              </button>
            </div>

            <div className="relative">
              <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                placeholder="Buscar guías por palabra clave, carnet QR, cuotas, mantenimiento..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${subtleSurface}`}
              />
            </div>

            {showNewFaqForm && (
              <form onSubmit={handleCreateFaq} className={`p-4 rounded-xl border space-y-2.5 text-xs ${subtleSurface}`}>
                <p className="font-semibold">Publicar Artículo en Base de Conocimiento</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={faqTitle}
                    onChange={(e) => setFaqTitle(e.target.value)}
                    placeholder="Título de la guía o pregunta"
                    className={`px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                  <select
                    value={faqCategory}
                    onChange={(e) => setFaqCategory(e.target.value as TicketCategory)}
                    className={`px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {TICKET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={faqSummary}
                  onChange={(e) => setFaqSummary(e.target.value)}
                  placeholder="Resumen corto de solución"
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
                <textarea
                  rows={3}
                  value={faqStepsRaw}
                  onChange={(e) => setFaqStepsRaw(e.target.value)}
                  placeholder="Pasos de resolución (uno por línea)"
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  Guardar Artículo
                </button>
              </form>
            )}

            <div className="divide-y divide-slate-200 dark:divide-white/[0.08] border border-slate-200 dark:border-white/[0.08] rounded-xl">
              {filteredFaqs.map((faq) => (
                <div key={faq.id} className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={mutedText}>{faq.category}</span>
                    <span className={`font-mono tabular-nums ${mutedText}`}>
                      {faq.helpfulCount} votos útiles
                    </span>
                  </div>
                  <h3 className="text-sm font-bold">{faq.title}</h3>
                  <p className={mutedText}>{faq.summary}</p>
                  <ol className="list-decimal list-inside space-y-1 pt-1">
                    {faq.steps.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ol>
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setStore((prev) => ({
                          ...prev,
                          faqs: prev.faqs.map((f) =>
                            f.id === faq.id ? { ...f, helpfulCount: f.helpfulCount + 1 } : f
                          ),
                        }))
                      }
                      className={`px-2.5 py-1 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                    >
                      Útil (+1)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormCategory(faq.category);
                        setFormTitle(`Consulta vinculada: ${faq.title}`);
                        setShowNewTicketModal(true);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 font-semibold cursor-pointer"
                    >
                      Abrir Ticket Relacionado
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 Cols: Canned Responses / Macros */}
          <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`lg:col-span-5 p-5 space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold">Macros y Respuestas Rápidas</h2>
                <p className={`text-xs ${mutedText}`}>
                  Plantillas listas para insertar en cualquier hilo de ticket.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewMacroForm((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer ${subtleSurface}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Macro</span>
              </button>
            </div>

            {showNewMacroForm && (
              <form onSubmit={handleCreateMacro} className={`p-3.5 rounded-xl border space-y-2 text-xs ${subtleSurface}`}>
                <input
                  type="text"
                  required
                  value={macroTitle}
                  onChange={(e) => setMacroTitle(e.target.value)}
                  placeholder="Nombre de la macro"
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
                <select
                  value={macroCategory}
                  onChange={(e) => setMacroCategory(e.target.value as TicketCategory | 'General')}
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                >
                  <option value="General">General (Todas las categorías)</option>
                  {TICKET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  required
                  value={macroBody}
                  onChange={(e) => setMacroBody(e.target.value)}
                  placeholder="Texto de respuesta..."
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  Guardar Macro
                </button>
              </form>
            )}

            <div className="space-y-2.5 text-xs">
              {store.macros.map((mac) => (
                <div key={mac.id} className={`p-3.5 rounded-xl border space-y-1.5 ${subtleSurface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{mac.title}</span>
                    <span className={mutedText}>{mac.category.split('&')[0].trim()}</span>
                  </div>
                  <p className={mutedText}>{mac.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: MÉTRICAS & SLA */}
      {activeTab === 'metricas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-7 p-5 space-y-4 ${cardSurface}`}>
            <div>
              <h2 className="text-base font-display font-bold">Volumen de Tickets por Categoría</h2>
              <p className={`text-xs ${mutedText}`}>
                Comparativa entre casos activos y resueltos por área institucional.
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="activos" name="Activos" fill="#C83246" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resueltos" name="Resueltos" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`lg:col-span-5 p-5 space-y-4 ${cardSurface}`}>
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-500" />
                <span>Carga por Responsable & SLA</span>
              </h2>
              <p className={`text-xs ${mutedText}`}>
                Distribución actual de tickets asignados al equipo operativo.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`border-b border-slate-200 dark:border-white/10 ${mutedText}`}>
                    <th className="py-2 pr-2 font-semibold">Responsable</th>
                    <th className="py-2 px-2 font-semibold text-right">Activos</th>
                    <th className="py-2 px-2 font-semibold text-right">Resueltos</th>
                    <th className="py-2 pl-2 font-semibold text-right">Vencidos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                  {workloadByAssignee.map((row) => (
                    <tr key={row.name}>
                      <td className="py-2.5 pr-2">
                        <p className="font-semibold">{row.name}</p>
                        <p className={`text-[11px] ${mutedText}`}>{row.area}</p>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold">
                        {row.active}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-500">
                        {row.resolved}
                      </td>
                      <td
                        className={`py-2.5 pl-2 text-right font-mono tabular-nums ${
                          row.breached > 0 ? 'text-red-500 font-bold' : mutedText
                        }`}
                      >
                        {row.breached}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={`p-3.5 rounded-xl border space-y-1.5 text-xs ${subtleSurface}`}>
              <p className="font-semibold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-rose-500" />
                <span>Política de Niveles de Servicio (SLA)</span>
              </p>
              <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums text-[11px]">
                {TICKET_PRIORITIES.map((p) => (
                  <div key={p} className="flex justify-between">
                    <span className={priorityTextColor(p)}>{p}</span>
                    <span>{SLA_HOURS_BY_PRIORITY[p]} hs</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NEW TICKET */}
      {showNewTicketModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className={`w-full max-w-2xl rounded-2xl p-5 sm:p-6 space-y-4 my-auto ${modalCard}`}>
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/[0.08]">
              <div>
                <h2 className="text-lg font-display font-bold">Crear Nuevo Ticket de Soporte</h2>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  Elegí una plantilla rápida o completá los datos para asignar área y SLA automático.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewTicketModal(false)}
                className="cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>



            <form onSubmit={handleCreateTicket} className="space-y-3 text-xs">
              <div>
                <label className={`block mb-1 font-semibold ${mutedText}`}>Asunto del Ticket</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ej. Falla en lector QR de molinete principal / Reclamo de cuota..."
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Categoría</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as TicketCategory)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {TICKET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Prioridad (SLA)</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as TicketPriority)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {TICKET_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p} — {SLA_HOURS_BY_PRIORITY[p]}h
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Canal de Ingreso</label>
                  <select
                    value={formChannel}
                    onChange={(e) => setFormChannel(e.target.value as TicketChannel)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {TICKET_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Solicitante</label>
                  {knownPeople.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) setFormRequesterName(e.target.value);
                      }}
                      className={`w-full px-3 py-1.5 rounded-lg border mb-1.5 ${subtleSurface}`}
                    >
                      <option value="">Elegir del padrón de socios/plantel...</option>
                      {knownPeople.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} — {p.category}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={formRequesterName}
                    onChange={(e) => setFormRequesterName(e.target.value)}
                    placeholder={`Nombre completo (por defecto ${currentUserName})`}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>

                <div className="space-y-2">
                  <div>
                    <label className={`block mb-1 font-semibold ${mutedText}`}>Perfil & Contacto</label>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={formRequesterRole}
                        onChange={(e) => setFormRequesterRole(e.target.value)}
                        className={`px-2.5 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        <option value="Deportista / Socio">Deportista / Socio</option>
                        <option value="Familia / Tutor">Familia / Tutor</option>
                        <option value="Staff Técnico">Staff Técnico</option>
                        <option value="Proveedor">Proveedor</option>
                      </select>
                      <input
                        type="text"
                        value={formRequesterContact}
                        onChange={(e) => setFormRequesterContact(e.target.value)}
                        placeholder="Tel / Email / Int."
                        className={`px-2.5 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Área Asignada</label>
                  <select
                    value={formAssigneeArea}
                    onChange={(e) => {
                      const area = e.target.value;
                      setFormAssigneeArea(area);
                      const found = ASSIGNEE_AREAS.find((a) => a.area === area);
                      if (found) setFormAssigneeName(found.defaultLead);
                    }}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {ASSIGNEE_AREAS.map((a) => (
                      <option key={a.area} value={a.area}>
                        {a.area}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Ubicación / Sector</label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Cancha, Sala, Recepción..."
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>

                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Código Ref / QR (Opcional)</label>
                  <input
                    type="text"
                    value={formLinkedRef}
                    onChange={(e) => setFormLinkedRef(e.target.value)}
                    placeholder="Ej. QR-MAC-02 / FAC-402"
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block mb-1 font-semibold ${mutedText}`}>
                  Descripción Detallada
                </label>
                <textarea
                  rows={3}
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Describí el problema, horarios afectados, síntomas o referencia para acelerar la resolución..."
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                isDark={isDark}
                label="Evidencia Multimedia del Ticket (Foto, Video o GIF)"
                attachments={newTicketMedia}
                onChange={setNewTicketMedia}
              />

              <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center gap-2 text-sky-700 dark:text-sky-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Responsable inicial: <strong>{formAssigneeName}</strong> · Vencimiento SLA automático en{' '}
                  <strong className="font-mono tabular-nums">{SLA_HOURS_BY_PRIORITY[formPriority]} hs</strong>.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewTicketModal(false)}
                  className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                >
                  Crear y Asignar Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
