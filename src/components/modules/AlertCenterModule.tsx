import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Bell,
  BellOff,
  Bookmark,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Filter,
  Info,
  MailOpen,
  Moon,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  UserCheck,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { SYSTEM_MODULES } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import {
  EffectiveNotification,
  NotificationDigestMode,
  NotificationGroupMode,
  SnoozePreset,
} from '../../types/notifications';
import { AlertCategory, AlertStatus } from '../../types/sportpro';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';

type ViewTab = 'inbox' | 'reminders' | 'rules' | 'preferences' | 'history';
type StatusFilter = 'active' | 'unread' | 'pinned' | 'snoozed' | 'archived' | 'resolved' | 'all';

const ALERT_CATEGORIES: AlertCategory[] = [
  'Salud & Médica',
  'Tesorería & Cuotas',
  'Rendimiento & GPS',
  'Seguridad & SOS',
  'Infraestructura',
  'Asistencia',
  'Sistema',
];

const PERSONAL_TAGS = ['Urgente', 'Seguimiento', 'Médico', 'Tesorería', 'Reunión'];

const STAFF_ASSIGNEES = [
  'Administración',
  'Dirección Técnica',
  'Área Salud / Médica',
  'Brigada de Emergencias',
  'Sin asignar',
];

function formatRelativeTime(isoStr: string): string {
  const ts = Date.parse(isoStr);
  if (Number.isNaN(ts)) return 'Reciente';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `Hace ${diffHr} h`;
  return new Date(ts).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
}

function getLevelMeta(level: EffectiveNotification['level']) {
  if (level === 'critical') {
    return {
      label: 'Crítica',
      icon: ShieldAlert,
      textClass: 'text-red-600 dark:text-red-400',
    };
  }
  if (level === 'warning') {
    return {
      label: 'Advertencia',
      icon: AlertTriangle,
      textClass: 'text-amber-600 dark:text-amber-400',
    };
  }
  return {
    label: 'Operativa',
    icon: Info,
    textClass: 'text-sky-600 dark:text-sky-400',
  };
}

function getStatusLabel(status?: AlertStatus, archived?: boolean): string {
  if (archived) return 'Archivada';
  switch (status) {
    case 'acknowledged':
      return 'En seguimiento';
    case 'snoozed':
      return 'Pospuesta';
    case 'resolved':
      return 'Resuelta';
    default:
      return 'Pendiente';
  }
}

export const AlertCenterModule: React.FC = () => {
  const {
    user,
    activeInstitution,
    notifications,
    alertRules,
    unreadNotificationsCount,
    userNotifPrefs,
    isQuietHoursNow,
    alertCenterInitialTab,
    setAlertCenterInitialTab,
    updateUserNotifPrefs,
    resetUserNotifPrefs,
    togglePinNotification,
    snoozeNotification,
    unsnoozeNotification,
    archiveNotification,
    saveNotificationPersonalNote,
    createPersonalReminder,
    deletePersonalReminder,
    updatePersonalRuleOverride,
    playTestNotificationChime,
    markAllNotificationsRead,
    markNotificationRead,
    updateNotificationStatus,
    addNotification,
    dismissNotification,
    bulkUpdateNotifications,
    toggleAlertRule,
    activeEmergencyAlert,
    emergencyHistory,
    offlineQueue,
    syncOfflineQueue,
    moduleItems,
    auditLogs,
    navigateTo,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<ViewTab>(alertCenterInitialTab || 'inbox');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [levelFilter, setLevelFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AlertCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [resolutionDraft, setResolutionDraft] = useState('');
  const [personalNoteDraft, setPersonalNoteDraft] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Institutional Composer modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newLevel, setNewLevel] = useState<'info' | 'warning' | 'critical'>('warning');
  const [newCategory, setNewCategory] = useState<AlertCategory>('Salud & Médica');
  const [newAssignee, setNewAssignee] = useState(STAFF_ASSIGNEES[0]);
  const [newModuleId, setNewModuleId] = useState('ficha_medica');
  const [newMedia, setNewMedia] = useState<MediaAttachment[]>([]);

  // Private Personal Reminder form state
  const [remTitle, setRemTitle] = useState('');
  const [remBody, setRemBody] = useState('');
  const [remLevel, setRemLevel] = useState<'info' | 'warning' | 'critical'>('warning');
  const [remCategory, setRemCategory] = useState<AlertCategory>('Sistema');
  const [remModuleId, setRemModuleId] = useState('dashboard');
  const [remDueDate, setRemDueDate] = useState('');

  // Custom rule threshold editor
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleThresholdDraft, setRuleThresholdDraft] = useState('');

  // Browser desktop notification permission status
  const [desktopPerm, setDesktopPerm] = useState<NotificationPermission>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return window.Notification.permission;
    }
    return 'default';
  });

  useEffect(() => {
    if (alertCenterInitialTab) {
      setActiveTab(alertCenterInitialTab);
    }
  }, [alertCenterInitialTab]);

  useEffect(() => {
    if (!composerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setComposerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [composerOpen]);

  const showFeedback = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 3200);
  };

  // Notifications scoped to active institution (already personalized per user!)
  const institutionAlerts = useMemo(
    () =>
      notifications.filter(
        (n) => !n.institutionId || n.institutionId === activeInstitution.id
      ),
    [notifications, activeInstitution.id]
  );

  const personalRemindersList = useMemo(
    () => institutionAlerts.filter((a) => a.isPersonalReminder),
    [institutionAlerts]
  );

  // Operational radar items automatically detected from moduleItems in active institution
  const operationalSignals = useMemo(() => {
    const riskyStatuses = ['vence hoy', 'vencido', 'rehabilitación', 'mora', 'pendiente'];
    return moduleItems
      .filter(
        (item) =>
          !item.deleted &&
          item.institutionId === activeInstitution.id &&
          riskyStatuses.some((s) => item.status.toLowerCase().includes(s))
      )
      .slice(0, 6);
  }, [moduleItems, activeInstitution.id]);

  // Metrics (all tailored to this user's personal view)
  const pinnedOpenCount = useMemo(
    () => institutionAlerts.filter((a) => a.pinned && !a.archived && a.status !== 'resolved').length,
    [institutionAlerts]
  );
  const criticalOpenCount = useMemo(
    () =>
      institutionAlerts.filter((a) => a.level === 'critical' && !a.archived && a.status !== 'resolved').length +
      (activeEmergencyAlert ? 1 : 0),
    [institutionAlerts, activeEmergencyAlert]
  );
  const snoozedCount = useMemo(
    () => institutionAlerts.filter((a) => a.status === 'snoozed' && !a.archived).length,
    [institutionAlerts]
  );
  const resolvedOrArchivedCount = useMemo(
    () => institutionAlerts.filter((a) => a.status === 'resolved' || a.archived).length,
    [institutionAlerts]
  );

  // Filtered alert feed
  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return institutionAlerts.filter((a) => {
      const st = a.status ?? 'open';
      if (statusFilter === 'active' && (a.archived || st === 'resolved' || st === 'snoozed')) {
        return false;
      }
      if (statusFilter === 'unread' && (a.read || a.archived || st === 'resolved')) {
        return false;
      }
      if (statusFilter === 'pinned' && (!a.pinned || a.archived)) {
        return false;
      }
      if (statusFilter === 'snoozed' && st !== 'snoozed') return false;
      if (statusFilter === 'archived' && !a.archived) return false;
      if (statusFilter === 'resolved' && st !== 'resolved') return false;

      if (levelFilter !== 'all' && a.level !== levelFilter) return false;
      if (categoryFilter !== 'all' && (a.category ?? 'Sistema') !== categoryFilter) return false;

      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q) ||
        (a.assignee ?? '').toLowerCase().includes(q) ||
        (a.category ?? '').toLowerCase().includes(q) ||
        (a.personalNote ?? '').toLowerCase().includes(q) ||
        (a.source ?? '').toLowerCase().includes(q)
      );
    });
  }, [institutionAlerts, statusFilter, levelFilter, categoryFilter, searchQuery]);

  const activeSelectedAlert = useMemo(() => {
    if (selectedAlertId) {
      const found = institutionAlerts.find((a) => a.id === selectedAlertId);
      if (found) return found;
    }
    return filteredAlerts[0] ?? null;
  }, [selectedAlertId, institutionAlerts, filteredAlerts]);

  useEffect(() => {
    if (activeSelectedAlert) {
      setResolutionDraft(activeSelectedAlert.resolutionNote ?? '');
      setPersonalNoteDraft(activeSelectedAlert.personalNote ?? '');
    }
  }, [activeSelectedAlert?.id]);

  const alertAuditEntries = useMemo(
    () =>
      auditLogs
        .filter(
          (l) =>
            l.institutionId === activeInstitution.id &&
            (l.moduleId === 'alertas' || l.moduleId === 'emergencias')
        )
        .slice(0, 20),
    [auditLogs, activeInstitution.id]
  );

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAlert = (alert: EffectiveNotification) => {
    setSelectedAlertId(alert.id);
    setResolutionDraft(alert.resolutionNote ?? '');
    setPersonalNoteDraft(alert.personalNote ?? '');
    if (!alert.read && userNotifPrefs.autoMarkReadOnOpen) {
      markNotificationRead(alert.id, true);
    }
  };

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    addNotification({
      title: newTitle.trim(),
      body: newBody.trim(),
      level: newLevel,
      category: newCategory,
      assignee: newAssignee,
      moduleId: newModuleId,
      dueDate: new Date().toISOString().slice(0, 10),
      mediaAttachments: newMedia,
    });
    setNewTitle('');
    setNewBody('');
    setNewMedia([]);
    setComposerOpen(false);
    setActiveTab('inbox');
    setStatusFilter('active');
    showFeedback('Alerta emitida y distribuida.');
  };

  const handleCreatePersonalReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    createPersonalReminder({
      title: remTitle.trim(),
      body: remBody.trim() || 'Recordatorio privado creado desde el Centro de Notificaciones.',
      level: remLevel,
      category: remCategory,
      moduleId: remModuleId,
      dueAtISO: remDueDate ? new Date(remDueDate).toISOString() : undefined,
    });
    setRemTitle('');
    setRemBody('');
    setRemDueDate('');
    showFeedback('Recordatorio privado guardado solo para tu cuenta.');
  };

  const toggleCategoryMute = (cat: AlertCategory) => {
    const current = userNotifPrefs.mutedCategories;
    const exists = current.includes(cat);
    const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
    updateUserNotifPrefs({ mutedCategories: next });
    showFeedback(exists ? `Categoría "${cat}" reactivada en tu cuenta.` : `Categoría "${cat}" silenciada solo para ti.`);
  };

  const togglePersonalTag = (alert: EffectiveNotification, tag: string) => {
    const currentTags = alert.tags ?? [];
    const nextTags = currentTags.includes(tag)
      ? currentTags.filter((t) => t !== tag)
      : [...currentTags, tag].slice(0, 6);
    saveNotificationPersonalNote(alert.id, personalNoteDraft, nextTags);
  };

  const handleRequestDesktopPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showFeedback('Tu navegador actual no soporta avisos de escritorio.');
      return;
    }
    try {
      const perm = await window.Notification.requestPermission();
      setDesktopPerm(perm);
      if (perm === 'granted') {
        updateUserNotifPrefs({ desktopNotificationsEnabled: true });
        showFeedback('Avisos del navegador activados para tu sesión.');
      } else {
        updateUserNotifPrefs({ desktopNotificationsEnabled: false });
        showFeedback('Permiso de navegador denegado.');
      }
    } catch {
      showFeedback('No se pudo solicitar permiso al navegador.');
    }
  };

  const resetAllFilters = () => {
    setStatusFilter('all');
    setLevelFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
  };

  const surfaceCard = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const modalCard = isDark
    ? 'bg-[#121722] border border-white/[0.10] text-slate-100 shadow-2xl'
    : 'bg-white border border-slate-200 text-slate-900 shadow-2xl';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10]'
    : 'bg-slate-50/90 border-slate-200/90';

  const linkedModuleTitle = activeSelectedAlert?.moduleId
    ? SYSTEM_MODULES.find((m) => m.id === activeSelectedAlert.moduleId)?.title ??
      activeSelectedAlert.moduleId
    : null;

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      {/* Top Hero Banner */}
      <CrimsonSectionBanner
        helpId="alertas"
        title="Centro de Notificaciones"
        subtitle={`${activeInstitution.name} · ${activeInstitution.code} · Bandeja individual de ${user?.displayName || 'Usuario'}`}
        icon={<Bell className="w-5 h-5 text-rose-200" />}
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateUserNotifPrefs({ dndEnabled: !userNotifPrefs.dndEnabled })}
                className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  isQuietHoursNow
                    ? 'border-amber-400/50 bg-amber-500/25 text-amber-100'
                    : 'border-white/25 bg-black/25 hover:bg-black/40 text-white'
                }`}
              >
                {isQuietHoursNow ? <Moon className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                <span>{isQuietHoursNow ? 'No Molestar Activo' : 'No Molestar'}</span>
              </button>
              <HelpInfoButton helpId="alertas.btn_no_molestar" label="No Molestar" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('reminders');
                  setAlertCenterInitialTab('reminders');
                }}
                className="px-3 py-2 rounded-lg border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Recordatorio Privado</span>
              </button>
              <HelpInfoButton helpId="alertas.btn_recordatorio" label="Recordatorio Privado" size="xs" />
            </div>

            {unreadNotificationsCount > 0 && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="px-3 py-2 rounded-lg border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Marcar todo leído</span>
                </button>
                <HelpInfoButton helpId="alertas.btn_marcar_leido" label="Marcar todo leído" size="xs" />
              </div>
            )}

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Alerta</span>
              </button>
              <HelpInfoButton helpId="alertas.btn_nueva_alerta" label="Nueva Alerta" size="xs" />
            </div>
          </>
        }
      />

      {savedNotice && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            isDark
              ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </span>
          <button type="button" onClick={() => setSavedNotice(null)} className="cursor-pointer opacity-75 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Live Critical Banners */}
      {(activeEmergencyAlert || offlineQueue.length > 0 || isQuietHoursNow) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {activeEmergencyAlert && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                isDark
                  ? 'bg-red-950/30 border-red-500/40 text-red-200'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-red-500 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Emergencia SOS Activa · {activeEmergencyAlert.type}</span>
                </p>
                <p className="text-xs mt-1 truncate">
                  {activeEmergencyAlert.location} · {activeEmergencyAlert.emitterName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('emergencias')}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Protocolo
              </button>
            </div>
          )}

          {offlineQueue.length > 0 && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                isDark
                  ? 'bg-amber-950/25 border-amber-500/40 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-500 flex items-center gap-1.5">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>Cola Offline Pendiente</span>
                </p>
                <p className="text-xs mt-1 tabular-nums">
                  {offlineQueue.length} operaciones esperando sincronización.
                </p>
              </div>
              <button
                type="button"
                onClick={syncOfflineQueue}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Sincronizar
              </button>
            </div>
          )}

          {isQuietHoursNow && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                isDark
                  ? 'bg-slate-900/70 border-amber-500/35 text-amber-200'
                  : 'bg-amber-50/70 border-amber-200 text-amber-900'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-500 flex items-center gap-1.5">
                  <BellOff className="w-4 h-4 shrink-0" />
                  <span>Modo Silencioso Personal</span>
                </p>
                <p className="text-xs mt-1 truncate">
                  {userNotifPrefs.dndEnabled
                    ? 'Sonidos y avisos emergentes pausados para tu usuario.'
                    : `Horario silencioso programado (${userNotifPrefs.quietHoursStart} a ${userNotifPrefs.quietHoursEnd}).`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateUserNotifPrefs({ dndEnabled: false, quietHoursEnabled: false })}
                className="px-3 py-1.5 rounded-lg border border-amber-500/40 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Reanudar
              </button>
            </div>
          )}
        </div>
      )}

      {/* KPI Summary Strip (Strictly User-Scoped) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Sin leer (tu bandeja)"
          value={unreadNotificationsCount}
          subtitle={
            userNotifPrefs.mutedCategories.length > 0
              ? `${userNotifPrefs.mutedCategories.length} categorías silenciadas`
              : 'Según tu filtro personal'
          }
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="alerta notificación"
          indexSeed={0}
          icon={<Bell className="w-3.5 h-3.5" />}
          helpId="alertas.kpi_sin_leer"
        />
        <NeonKpiCard
          label="Críticas y Fijadas"
          value={criticalOpenCount}
          subtitle={`${pinnedOpenCount} fijadas arriba por ti`}
          subtitleAccent
          accentColor="#C83246"
          visualKey="emergencia sos disciplina"
          indexSeed={1}
          icon={<AlertCircle className="w-3.5 h-3.5" />}
          helpId="alertas.kpi_criticas"
        />
        <NeonKpiCard
          label="Pospuestas / Privadas"
          value={snoozedCount}
          subtitle={`${personalRemindersList.length} recordatorios privados`}
          subtitleAccent
          accentColor="#C68A32"
          visualKey="reloj gestión"
          indexSeed={2}
          icon={<Clock className="w-3.5 h-3.5" />}
          helpId="alertas.kpi_pospuestas"
        />
        <NeonKpiCard
          label="Resueltas y Archivadas"
          value={resolvedOrArchivedCount}
          subtitle="Cerradas o archivadas por ti"
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="cumplimiento matchday"
          indexSeed={3}
          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
          helpId="alertas.kpi_resueltas"
        />
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex flex-wrap items-center gap-0.5 p-1 rounded-xl border text-xs overflow-x-auto max-w-full ${
            isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200/80'
          }`}
        >
          {([
            {
              id: 'inbox',
              label: 'Bandeja Inteligente',
              count: institutionAlerts.filter((a) => !a.archived && a.status !== 'resolved').length,
              helpId: 'alertas.tab_inbox',
            },
            {
              id: 'reminders',
              label: 'Mis Recordatorios',
              count: personalRemindersList.filter((r) => !r.archived && r.status !== 'resolved').length,
              helpId: 'alertas.tab_reminders',
            },
            {
              id: 'rules',
              label: 'Reglas & Suscripciones',
              count: alertRules.filter((r) => r.enabled && !r.mutedForUser).length,
              helpId: 'alertas.tab_rules',
            },
            {
              id: 'preferences',
              label: 'Preferencias Personales',
              count: userNotifPrefs.mutedCategories.length,
              helpId: 'alertas.tab_prefs',
            },
            {
              id: 'history',
              label: 'Bitácora & SOS',
              count: alertAuditEntries.length,
              helpId: 'alertas.tab_history',
            },
          ] as const).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setAlertCenterInitialTab(tab.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 ${
                    active
                      ? isDark
                        ? 'bg-[#182032] border border-white/[0.08] text-white'
                        : 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id !== 'preferences' && (
                    <span className="font-mono text-[11px] tabular-nums opacity-75">{tab.count}</span>
                  )}
                </button>
                <HelpInfoButton helpId={tab.helpId} label={tab.label} size="xs" />
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {operationalSignals.length > 0 && (
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {operationalSignals.length} señales en {activeInstitution.code}
            </span>
          )}
          <HelpInfoButton helpId="alertas" size="sm" />
        </div>
      </div>

      {/* TAB 1: SMART PERSONAL INBOX */}
      {activeTab === 'inbox' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-3 flex flex-wrap items-center gap-2.5 ${surfaceCard}`}>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar alerta, nota privada, área o responsable..."
                className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs outline-none focus:border-rose-500 ${
                  isDark ? 'bg-[#0B0E14] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </div>

            {/* Status Segmented Filter */}
            <div
              className={`flex items-center p-0.5 rounded-lg border text-xs overflow-x-auto max-w-full ${
                isDark ? 'bg-[#0B0E14] border-white/10' : 'bg-slate-50 border-slate-200'
              }`}
            >
              {([
                { id: 'active', label: 'Activas' },
                { id: 'unread', label: 'Sin leer' },
                { id: 'pinned', label: 'Fijadas' },
                { id: 'snoozed', label: 'Pospuestas' },
                { id: 'archived', label: 'Archivadas' },
                { id: 'resolved', label: 'Resueltas' },
                { id: 'all', label: 'Todas' },
              ] as const).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === s.id
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Grouping / Ordering Selector */}
            <select
              aria-label="Orden personal de bandeja"
              value={userNotifPrefs.groupByMode}
              onChange={(e) =>
                updateUserNotifPrefs({ groupByMode: e.target.value as NotificationGroupMode })
              }
              className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                isDark ? 'bg-[#0B0E14] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <option value="unread_first">Orden: Sin leer primero</option>
              <option value="priority">Orden: Prioridad</option>
              <option value="category">Orden: Categoría</option>
              <option value="chronological">Orden: Más recientes</option>
            </select>

            {/* Level Select */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                aria-label="Filtrar por prioridad"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                  isDark ? 'bg-[#0B0E14] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <option value="all">Todas las prioridades</option>
                <option value="critical">Crítica</option>
                <option value="warning">Advertencia</option>
                <option value="info">Operativa</option>
              </select>
            </div>

            {/* Category Select */}
            <select
              aria-label="Filtrar por categoría"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | AlertCategory)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                isDark ? 'bg-[#0B0E14] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <option value="all">Todas las áreas</option>
              {ALERT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                  {userNotifPrefs.mutedCategories.includes(cat) ? ' (Silenciada)' : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                updateUserNotifPrefs({ compactDensity: !userNotifPrefs.compactDensity })
              }
              title="Cambiar densidad visual personal"
              className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer whitespace-nowrap shrink-0 ${
                userNotifPrefs.compactDensity
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-500 font-semibold'
                  : isDark
                  ? 'border-white/10 text-slate-300 hover:bg-white/5'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {userNotifPrefs.compactDensity ? 'Compacta' : 'Cómoda'}
            </button>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div
              className={`px-4 py-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                isDark ? 'bg-[#182032] border-rose-500/40' : 'bg-slate-50 border-slate-300'
              }`}
            >
              <span className="font-medium tabular-nums">
                {selectedIds.length} {selectedIds.length === 1 ? 'alerta seleccionada' : 'alertas seleccionadas'} (acciones en tu bandeja)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateNotifications(selectedIds, { read: true });
                    setSelectedIds([]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/[0.10] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  Marcar leídas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateNotifications(selectedIds, { pinned: true });
                    setSelectedIds([]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-amber-500/40 text-amber-600 dark:text-amber-400 cursor-pointer"
                >
                  Fijar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateNotifications(selectedIds, { archived: true });
                    setSelectedIds([]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/[0.10] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  Archivar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateNotifications(selectedIds, { status: 'resolved' });
                    setSelectedIds([]);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                >
                  Resolver
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                  aria-label="Limpiar selección"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Split-Pane Master-Detail */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Pane */}
            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-7 overflow-hidden ${surfaceCard}`}>
              {filteredAlerts.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">No hay notificaciones en esta vista</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                      Tu bandeja personal está al día para estos filtros o aún no hay novedades registradas.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                        isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
                      }`}
                    >
                      Ver todas
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reminders')}
                      className="px-3.5 py-2 rounded-xl border border-violet-500/40 text-violet-500 text-xs font-semibold cursor-pointer"
                    >
                      Nuevo recordatorio privado
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      Crear alerta
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                  {filteredAlerts.map((alert) => {
                    const meta = getLevelMeta(alert.level);
                    const LevelIcon = meta.icon;
                    const isSelected = activeSelectedAlert?.id === alert.id;
                    const isChecked = selectedIds.includes(alert.id);
                    const statusLabel = getStatusLabel(alert.status, alert.archived);

                    return (
                      <div
                        key={alert.id}
                        className={`${
                          userNotifPrefs.compactDensity ? 'px-3.5 py-2.5' : 'px-4 py-3.5'
                        } flex items-start gap-3 transition-colors ${
                          isSelected
                            ? isDark
                              ? 'bg-[#182032]'
                              : 'bg-slate-100/80'
                            : isDark
                            ? 'hover:bg-white/[0.03]'
                            : 'hover:bg-slate-50'
                        } ${alert.mutedByCategoryOrModule ? 'opacity-60' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelection(alert.id)}
                          aria-label={`Seleccionar ${alert.title}`}
                          className="mt-1 rounded border-slate-300 dark:border-slate-600 cursor-pointer accent-rose-500"
                        />

                        <button
                          type="button"
                          onClick={() => handleSelectAlert(alert)}
                          className="flex-1 min-w-0 text-left cursor-pointer space-y-1"
                        >
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className={`inline-flex items-center gap-1 font-semibold ${meta.textClass}`}>
                              <LevelIcon className="w-3.5 h-3.5" />
                              <span>{meta.label}</span>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{alert.category ?? 'Sistema'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{formatRelativeTime(alert.createdAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                alert.status === 'resolved'
                                  ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                  : alert.status === 'acknowledged'
                                  ? 'text-amber-600 dark:text-amber-400 font-medium'
                                  : alert.status === 'snoozed'
                                  ? 'text-sky-600 dark:text-sky-400 font-medium'
                                  : ''
                              }
                            >
                              {statusLabel}
                            </span>
                            {alert.pinned && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-500 font-semibold">Fijada</span>
                              </>
                            )}
                            {alert.isPersonalReminder && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-violet-500 font-semibold">Privada</span>
                              </>
                            )}
                            {alert.mutedByCategoryOrModule && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-400">Silenciada</span>
                              </>
                            )}
                            {!alert.read && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-rose-500 font-semibold">Nueva</span>
                              </>
                            )}
                          </div>

                          <p
                            className={`text-sm leading-snug truncate ${
                              !alert.read
                                ? 'font-semibold text-slate-900 dark:text-white'
                                : 'font-medium text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {alert.title}
                          </p>

                          {!userNotifPrefs.compactDensity && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                              {alert.body}
                            </p>
                          )}

                          {alert.personalNote && (
                            <p className="text-[11px] text-sky-600 dark:text-sky-400 truncate">
                              Nota personal: {alert.personalNote}
                            </p>
                          )}
                        </button>

                        {/* Quick Per-User Inline Actions */}
                        <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                          <button
                            type="button"
                            onClick={() => togglePinNotification(alert.id)}
                            title={alert.pinned ? 'Desfijar de mi bandeja' : 'Fijar arriba en mi bandeja'}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              alert.pinned
                                ? 'text-amber-500 bg-amber-500/10'
                                : 'text-slate-400 hover:text-amber-500 hover:bg-black/5 dark:hover:bg-white/10'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => markNotificationRead(alert.id)}
                            title={alert.read ? 'Marcar como no leída' : 'Marcar como leída'}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          >
                            {alert.read ? <Bell className="w-3.5 h-3.5" /> : <MailOpen className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => archiveNotification(alert.id)}
                            title={alert.archived ? 'Restaurar a bandeja activa' : 'Archivar para mí'}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10 cursor-pointer"
                          >
                            {alert.archived ? (
                              <ArchiveRestore className="w-3.5 h-3.5" />
                            ) : (
                              <Archive className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {alert.status !== 'resolved' && (
                            <button
                              type="button"
                              onClick={() => updateNotificationStatus(alert.id, 'resolved')}
                              title="Marcar resuelta"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Pane: Personal & Operational Inspector */}
            <div className="lg:col-span-5 space-y-4">
              {activeSelectedAlert ? (
                <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 space-y-5 ${surfaceCard}`}>
                  <div className="space-y-2 pb-4 border-b border-slate-200 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {activeSelectedAlert.category ?? 'Sistema'} · {activeSelectedAlert.source ?? 'SportPro'}
                      </span>
                      <span className="font-mono tabular-nums">
                        {new Date(activeSelectedAlert.createdAt).toLocaleTimeString('es-AR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        hs
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-lg font-display font-bold leading-snug">
                        {activeSelectedAlert.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => togglePinNotification(activeSelectedAlert.id)}
                        className={`p-1.5 rounded-lg border shrink-0 cursor-pointer ${
                          activeSelectedAlert.pinned
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                            : isDark
                            ? 'border-white/10 text-slate-400 hover:text-white'
                            : 'border-slate-200 text-slate-500 hover:text-slate-900'
                        }`}
                        title={activeSelectedAlert.pinned ? 'Desfijar' : 'Fijar arriba'}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeSelectedAlert.body}
                    </p>
                    <MediaAttachmentGallery entityId={activeSelectedAlert.id} />
                  </div>

                  {/* Per-User Snooze Presets */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Posponer solo en mi bandeja</span>
                      </span>
                      {activeSelectedAlert.snoozeActive && (
                        <button
                          type="button"
                          onClick={() => unsnoozeNotification(activeSelectedAlert.id)}
                          className="text-rose-500 font-medium hover:underline cursor-pointer"
                        >
                          Reactivar ahora
                        </button>
                      )}
                    </div>
                    {activeSelectedAlert.snoozeActive && activeSelectedAlert.snoozedUntil && (
                      <p className="text-[11px] font-mono text-amber-500 tabular-nums">
                        Pospuesta: {activeSelectedAlert.snoozedUntil}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {([
                        { id: '15m', label: '15 min' },
                        { id: '1h', label: '1 hora' },
                        { id: '4h', label: '4 horas' },
                        { id: 'tomorrow_9am', label: 'Mañana 09:00' },
                      ] as Array<{ id: SnoozePreset; label: string }>).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            snoozeNotification(activeSelectedAlert.id, p.id);
                            showFeedback(`Alerta pospuesta (${p.label}) en tu bandeja.`);
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                            isDark
                              ? 'border-white/10 hover:bg-white/5 text-slate-200'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Private Personal Note & Personal Tags */}
                  <div className={`p-3.5 rounded-xl border space-y-2.5 text-xs ${subtleSurface}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-sky-500" />
                        <span>Etiquetas y Nota Privada (solo visible para ti)</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {PERSONAL_TAGS.map((tag) => {
                        const active = (activeSelectedAlert.tags ?? []).includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => togglePersonalTag(activeSelectedAlert, tag)}
                            className={`px-2 py-0.5 rounded-md border text-[11px] cursor-pointer transition-colors ${
                              active
                                ? 'border-sky-500 bg-sky-500/15 text-sky-500 font-semibold'
                                : isDark
                                ? 'border-white/10 text-slate-400 hover:text-white'
                                : 'border-slate-200 text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            #{tag}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={personalNoteDraft}
                        onChange={(e) => setPersonalNoteDraft(e.target.value)}
                        placeholder="Apunte personal privado sobre esta alerta..."
                        className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs outline-none focus:border-sky-500 ${
                          isDark ? 'bg-[#121722] border-white/10 text-white' : 'bg-white border-slate-200'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          saveNotificationPersonalNote(activeSelectedAlert.id, personalNoteDraft);
                          showFeedback('Nota personal guardada en tu cuenta.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>

                  {/* Shared Metadata & Resolution */}
                  {!activeSelectedAlert.isPersonalReminder && (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-slate-500 dark:text-slate-400 mb-0.5">Estado personal</p>
                          <p className="font-semibold">
                            {getStatusLabel(activeSelectedAlert.status, activeSelectedAlert.archived)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500 dark:text-slate-400 mb-0.5">Prioridad</p>
                          <p className={`font-semibold ${getLevelMeta(activeSelectedAlert.level).textClass}`}>
                            {getLevelMeta(activeSelectedAlert.level).label}
                          </p>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="alert-assignee"
                          className="text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Responsable asignado</span>
                        </label>
                        <select
                          id="alert-assignee"
                          value={activeSelectedAlert.assignee ?? 'Sin asignar'}
                          onChange={(e) =>
                            updateNotificationStatus(
                              activeSelectedAlert.id,
                              activeSelectedAlert.status ?? 'acknowledged',
                              { assignee: e.target.value }
                            )
                          }
                          className={`w-full px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                            isDark
                              ? 'bg-[#0B0E14] border-white/10 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        >
                          {STAFF_ASSIGNEES.map((staff) => (
                            <option key={staff} value={staff}>
                              {staff}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="alert-resolution-note"
                          className="block text-slate-500 dark:text-slate-400 mb-1"
                        >
                          Nota operativa / cierre
                        </label>
                        <textarea
                          id="alert-resolution-note"
                          rows={2}
                          value={resolutionDraft}
                          onChange={(e) => setResolutionDraft(e.target.value)}
                          placeholder="Registra la acción tomada o motivo de seguimiento..."
                          className={`w-full px-3 py-2 rounded-lg border text-xs resize-none outline-none focus:border-rose-500 ${
                            isDark
                              ? 'bg-[#0B0E14] border-white/10 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Bottom Actions */}
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          updateNotificationStatus(activeSelectedAlert.id, 'acknowledged', {
                            resolutionNote: resolutionDraft,
                          })
                        }
                        className={`px-3 py-2 rounded-lg border font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isDark
                            ? 'border-amber-500/40 text-amber-300 hover:bg-amber-500/10'
                            : 'border-amber-300 text-amber-800 hover:bg-amber-50'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>En seguimiento</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => archiveNotification(activeSelectedAlert.id)}
                        className={`px-3 py-2 rounded-lg border font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isDark
                            ? 'border-white/15 text-slate-300 hover:bg-white/5'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {activeSelectedAlert.archived ? (
                          <>
                            <ArchiveRestore className="w-3.5 h-3.5" />
                            <span>Desarchivar</span>
                          </>
                        ) : (
                          <>
                            <Archive className="w-3.5 h-3.5" />
                            <span>Archivar para mí</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          updateNotificationStatus(activeSelectedAlert.id, 'resolved', {
                            resolutionNote: resolutionDraft || 'Resuelta desde Centro de Notificaciones',
                          })
                        }
                        className="flex-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Marcar Resuelta</span>
                      </button>

                      {activeSelectedAlert.moduleId && (
                        <button
                          type="button"
                          onClick={() => navigateTo(activeSelectedAlert.moduleId!)}
                          className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <span>Ir a {linkedModuleTitle}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          dismissNotification(activeSelectedAlert.id);
                          setSelectedAlertId(null);
                          showFeedback('Ocultada de tu bandeja personal.');
                        }}
                        title="Ocultar / eliminar de mi bandeja"
                        className={`p-2 rounded-lg border cursor-pointer ${
                          isDark
                            ? 'border-white/10 text-slate-400 hover:text-red-400 hover:border-red-500/40'
                            : 'border-slate-200 text-slate-500 hover:text-red-600'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-6 text-center text-xs text-slate-500 ${surfaceCard}`}>
                  Selecciona una notificación de la bandeja para ver sus opciones individuales.
                </div>
              )}

              {/* Live Operational Signals */}
              <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`p-4 space-y-3 ${surfaceCard}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-display font-bold">Señales de Módulos en Curso</h3>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {operationalSignals.length} detectadas
                  </span>
                </div>
                {operationalSignals.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sin vencimientos ni bloqueos pendientes en los módulos de {activeInstitution.code}.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-white/10">
                    {operationalSignals.map((item) => (
                      <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{item.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.status} · {item.category || item.moduleId}
                            {item.metricValue ? ` · ${item.metricValue}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateTo(item.moduleId)}
                          className="text-[11px] font-medium text-rose-500 hover:underline cursor-pointer shrink-0"
                        >
                          Abrir
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRIVATE PERSONAL REMINDERS */}
      {activeTab === 'reminders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <form
            onSubmit={handleCreatePersonalReminder}
            style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
            className={`lg:col-span-5 p-5 space-y-4 ${surfaceCard}`}
          >
            <div>
              <h2 className="text-base font-display font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-500" />
                <span>Nuevo Recordatorio Privado</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Estos recordatorios se guardan exclusivamente en tu perfil ({user?.displayName || 'Usuario'}) y no son visibles para otros miembros.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">Título</label>
                <input
                  type="text"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="Ej. Confirmar estudios médicos del plantel"
                  className={`w-full px-3 py-2 rounded-lg border outline-none focus:border-violet-500 ${subtleSurface}`}
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">Detalle o pasos a seguir</label>
                <textarea
                  rows={3}
                  value={remBody}
                  onChange={(e) => setRemBody(e.target.value)}
                  placeholder="Anotación privada para tu seguimiento..."
                  className={`w-full px-3 py-2 rounded-lg border resize-none outline-none focus:border-violet-500 ${subtleSurface}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Prioridad</label>
                  <select
                    value={remLevel}
                    onChange={(e) => setRemLevel(e.target.value as typeof remLevel)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    <option value="info">Operativo</option>
                    <option value="warning">Prioritario</option>
                    <option value="critical">Urgente</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Categoría</label>
                  <select
                    value={remCategory}
                    onChange={(e) => setRemCategory(e.target.value as AlertCategory)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {ALERT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Fecha objetivo (opcional)</label>
                  <input
                    type="datetime-local"
                    value={remDueDate}
                    onChange={(e) => setRemDueDate(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Módulo vinculado</label>
                  <select
                    value={remModuleId}
                    onChange={(e) => setRemModuleId(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {SYSTEM_MODULES.slice(0, 30).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Guardar Recordatorio Privado
            </button>
          </form>

          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-7 overflow-hidden ${surfaceCard}`}>
            <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-display font-bold">Mis Recordatorios Activos y Programados</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aislados por usuario y sede ({activeInstitution.code})
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {personalRemindersList.length} total
              </span>
            </div>

            {personalRemindersList.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Bookmark className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold">Sin recordatorios personales aún</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Crea uno desde el panel izquierdo para organizar tus tareas críticas sin mezclarlo con alertas de otros usuarios.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                {personalRemindersList.map((rem) => {
                  const meta = getLevelMeta(rem.level);
                  return (
                    <div key={rem.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className={`font-semibold ${meta.textClass}`}>{meta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rem.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{formatRelativeTime(rem.createdAt)}</span>
                          {rem.dueAtISO && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-violet-500">
                                Meta:{' '}
                                {new Date(rem.dueAtISO).toLocaleString('es-AR', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </>
                          )}
                        </div>
                        <p className={`text-sm font-semibold ${rem.status === 'resolved' ? 'line-through opacity-60' : ''}`}>
                          {rem.title}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">{rem.body}</p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => snoozeNotification(rem.id, '1h')}
                          title="Posponer 1h"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateNotificationStatus(rem.id, rem.status === 'resolved' ? 'open' : 'resolved')}
                          title={rem.status === 'resolved' ? 'Reabrir' : 'Completar'}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            rem.status === 'resolved'
                              ? 'text-emerald-500 bg-emerald-500/10'
                              : 'text-slate-400 hover:text-emerald-500'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        {rem.moduleId && (
                          <button
                            type="button"
                            onClick={() => navigateTo(rem.moduleId!)}
                            title="Abrir módulo vinculado"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            deletePersonalReminder(rem.id);
                            showFeedback('Recordatorio privado eliminado.');
                          }}
                          title="Eliminar recordatorio"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PERSONALIZED SUBSCRIPTIONS & AUTOMATED RULES */}
      {activeTab === 'rules' && (
        <div className="space-y-4">
          {/* Category Subscriptions */}
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 space-y-3 ${surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-display font-bold">Suscripciones Personales por Categoría</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Silencia canales completos solo para tu usuario sin afectar las alertas de tus colegas.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {ALERT_CATEGORIES.length - userNotifPrefs.mutedCategories.length}/{ALERT_CATEGORIES.length} activas
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {ALERT_CATEGORIES.map((cat) => {
                const muted = userNotifPrefs.mutedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategoryMute(cat)}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      muted
                        ? isDark
                          ? 'border-white/10 bg-[#0B0E14] text-slate-400'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                        : isDark
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-white'
                        : 'border-emerald-300 bg-emerald-50/70 text-slate-900'
                    }`}
                  >
                    <span className="text-xs font-medium truncate">{cat}</span>
                    <span className="text-[11px] font-semibold shrink-0">
                      {muted ? 'Silenciada' : 'Activa'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-User Rule Customizations */}
          <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`overflow-hidden ${surfaceCard}`}>
            <div className="p-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-rose-500" />
                  <span>Reglas Automáticas (Personalizadas por Usuario)</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Activa, silencia el sonido, ajusta tu umbral personal o prueba cada disparador en {activeInstitution.name}.
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10">
              {alertRules.map((rule) => {
                const meta = getLevelMeta(rule.level);
                const isEditingThreshold = editingRuleId === rule.id;
                return (
                  <div
                    key={rule.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1 min-w-[260px] flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className={`font-semibold ${meta.textClass}`}>{meta.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rule.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">Umbral: {rule.thresholdLabel}</span>
                        {rule.customizedByUser && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-sky-500 font-medium">Personalizada</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-semibold">{rule.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">{rule.description}</p>

                      {isEditingThreshold && (
                        <div className="flex items-center gap-2 pt-2">
                          <input
                            type="text"
                            value={ruleThresholdDraft}
                            onChange={(e) => setRuleThresholdDraft(e.target.value)}
                            placeholder="Tu umbral personal (ej. < 7 días)"
                            className={`px-2.5 py-1.5 rounded-lg border text-xs outline-none focus:border-sky-500 ${subtleSurface}`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updatePersonalRuleOverride(rule.id, {
                                customThreshold: ruleThresholdDraft.trim(),
                              });
                              setEditingRuleId(null);
                              showFeedback(`Umbral personal actualizado para "${rule.title}".`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
                          >
                            Aplicar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingRuleId(null)}
                            className="px-2 py-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRuleId(rule.id);
                          setRuleThresholdDraft(rule.thresholdLabel);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                          isDark
                            ? 'border-white/15 hover:bg-white/5 text-slate-200'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        Umbral
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          updatePersonalRuleOverride(rule.id, {
                            soundEnabled: !rule.soundEnabledForUser,
                          })
                        }
                        title={rule.soundEnabledForUser ? 'Silenciar sonido en esta regla' : 'Activar sonido en esta regla'}
                        className={`p-2 rounded-lg border cursor-pointer ${
                          isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {rule.soundEnabledForUser ? (
                          <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          addNotification({
                            title: `[Prueba] ${rule.title}`,
                            body: `Disparador verificado (${rule.thresholdLabel}): ${rule.description}`,
                            level: rule.level,
                            category: rule.category,
                            moduleId: rule.moduleId,
                            source: 'Simulador Personal',
                            targetUserId: user?.uid,
                          });
                          setActiveTab('inbox');
                          setStatusFilter('active');
                        }}
                        className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                          isDark
                            ? 'border-white/15 hover:bg-white/5 text-slate-200'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        Probar
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={rule.enabled}
                        onClick={() => toggleAlertRule(rule.id)}
                        className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors min-w-[84px] ${
                          rule.enabled
                            ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                            : isDark
                            ? 'bg-white/10 text-slate-400 hover:text-white'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {rule.enabled ? 'Activa' : 'Pausada'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STRICTLY PER-USER PREFERENCES */}
      {activeTab === 'preferences' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card 1: Quiet Hours & DND */}
          <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`p-5 space-y-4 ${surfaceCard}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold flex items-center gap-2">
                  <Moon className="w-4 h-4 text-amber-500" />
                  <span>No Molestar y Horario Silencioso</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Configuración individual para {user?.displayName || 'tu cuenta'}. No afecta al resto del club.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={userNotifPrefs.dndEnabled}
                onClick={() => updateUserNotifPrefs({ dndEnabled: !userNotifPrefs.dndEnabled })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  userNotifPrefs.dndEnabled
                    ? 'bg-amber-500 text-slate-950'
                    : isDark
                    ? 'bg-white/10 text-slate-300'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {userNotifPrefs.dndEnabled ? 'DND Activo' : 'DND Desactivado'}
              </button>
            </div>

            <div className={`p-3.5 rounded-xl border space-y-3 text-xs ${subtleSurface}`}>
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <span className="font-semibold block">Activar horario silencioso diario</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Pausa sonidos y notificaciones emergentes automáticamente en esta franja.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={userNotifPrefs.quietHoursEnabled}
                  onChange={(e) => updateUserNotifPrefs({ quietHoursEnabled: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Desde</label>
                  <input
                    type="time"
                    value={userNotifPrefs.quietHoursStart}
                    onChange={(e) => updateUserNotifPrefs({ quietHoursStart: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${
                      isDark ? 'bg-[#121722] border-white/10 text-white' : 'bg-white border-slate-200'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Hasta</label>
                  <input
                    type="time"
                    value={userNotifPrefs.quietHoursEnd}
                    onChange={(e) => updateUserNotifPrefs({ quietHoursEnd: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${
                      isDark ? 'bg-[#121722] border-white/10 text-white' : 'bg-white border-slate-200'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Sound & Desktop Alerts */}
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 space-y-4 ${surfaceCard}`}>
            <div>
              <h2 className="text-base font-display font-bold flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-sky-500" />
                <span>Sonido y Avisos del Navegador</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tonos diferenciados por prioridad para tu sesión actual.
              </p>
            </div>

            <div className={`p-3.5 rounded-xl border space-y-3 text-xs ${subtleSurface}`}>
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="font-semibold">Reproducir sonido ante nuevas alertas</span>
                <input
                  type="checkbox"
                  checked={userNotifPrefs.soundEnabled}
                  onChange={(e) => updateUserNotifPrefs({ soundEnabled: e.target.checked })}
                  className="w-4 h-4 accent-sky-500 cursor-pointer"
                />
              </label>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-slate-500 dark:text-slate-400">Volumen de campanilla</span>
                  <span className="font-mono tabular-nums font-semibold">{userNotifPrefs.soundVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={userNotifPrefs.soundVolume}
                  onChange={(e) => updateUserNotifPrefs({ soundVolume: Number(e.target.value) })}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-slate-500 dark:text-slate-400">Probar tono:</span>
                <button
                  type="button"
                  onClick={() => playTestNotificationChime('info')}
                  className="px-2.5 py-1 rounded-lg border border-sky-500/40 text-sky-500 font-medium cursor-pointer"
                >
                  Operativo
                </button>
                <button
                  type="button"
                  onClick={() => playTestNotificationChime('warning')}
                  className="px-2.5 py-1 rounded-lg border border-amber-500/40 text-amber-500 font-medium cursor-pointer"
                >
                  Advertencia
                </button>
                <button
                  type="button"
                  onClick={() => playTestNotificationChime('critical')}
                  className="px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-500 font-medium cursor-pointer"
                >
                  Crítica
                </button>
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${subtleSurface}`}>
              <div>
                <p className="font-semibold">Notificaciones de Escritorio (Navegador)</p>
                <p className="text-slate-500 dark:text-slate-400">
                  Estado permiso: <span className="font-mono">{desktopPerm}</span>
                </p>
              </div>
              {desktopPerm === 'granted' ? (
                <label className="flex items-center gap-2 cursor-pointer">
                  <span>Activas</span>
                  <input
                    type="checkbox"
                    checked={userNotifPrefs.desktopNotificationsEnabled}
                    onChange={(e) =>
                      updateUserNotifPrefs({ desktopNotificationsEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-500 cursor-pointer"
                  />
                </label>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestDesktopPermission}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                >
                  Solicitar permiso
                </button>
              )}
            </div>
          </div>

          {/* Card 3: Inbox & Badge Personalization */}
          <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`lg:col-span-2 p-5 space-y-4 ${surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-display font-bold flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-emerald-500" />
                  <span>Comportamiento de Tu Bandeja y Contador de Campana</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Personaliza qué alertas suman al contador superior y cómo se ordena tu bandeja.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetUserNotifPrefs();
                  showFeedback('Preferencias personales restauradas a valores de fábrica.');
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                  isDark ? 'border-white/15 hover:bg-white/5 text-slate-200' : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar preferencias</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">
                  Nivel mínimo en contador (campana)
                </label>
                <select
                  value={userNotifPrefs.minBadgeLevel}
                  onChange={(e) =>
                    updateUserNotifPrefs({
                      minBadgeLevel: e.target.value as typeof userNotifPrefs.minBadgeLevel,
                    })
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                >
                  <option value="all">Todas (Operativas, Advertencias y Críticas)</option>
                  <option value="warning">Solo Advertencias y Críticas</option>
                  <option value="critical">Solo Críticas</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">
                  Frecuencia de resumen / entrega
                </label>
                <select
                  value={userNotifPrefs.digestMode}
                  onChange={(e) =>
                    updateUserNotifPrefs({
                      digestMode: e.target.value as NotificationDigestMode,
                    })
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                >
                  <option value="instant">Instantáneo (tiempo real)</option>
                  <option value="hourly">Resumen cada hora</option>
                  <option value="daily">Resumen diario</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">
                  Orden predeterminado de bandeja
                </label>
                <select
                  value={userNotifPrefs.groupByMode}
                  onChange={(e) =>
                    updateUserNotifPrefs({
                      groupByMode: e.target.value as NotificationGroupMode,
                    })
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                >
                  <option value="unread_first">Sin leer primero</option>
                  <option value="priority">Por prioridad</option>
                  <option value="category">Por categoría</option>
                  <option value="chronological">Cronológico</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-1">
              {[
                {
                  key: 'autoMarkReadOnOpen' as const,
                  title: 'Marcar leída al abrir',
                  desc: 'Marca automáticamente como leída al seleccionar la alerta.',
                },
                {
                  key: 'showSnoozedInBadge' as const,
                  title: 'Incluir pospuestas en campana',
                  desc: 'Suma alertas pospuestas al contador de la barra superior.',
                },
                {
                  key: 'onlyAssignedToMeInBadge' as const,
                  title: 'Solo asignadas a mí / privadas',
                  desc: 'La campana solo cuenta tus recordatorios o alertas asignadas a tu nombre.',
                },
                {
                  key: 'compactDensity' as const,
                  title: 'Modo bandeja compacta',
                  desc: 'Reduce el alto de filas para ver más alertas simultáneamente.',
                },
                {
                  key: 'hideOtherUserTargets' as const,
                  title: 'Ocultar alertas de otros usuarios',
                  desc: 'Filtra avisos dirigidos puntualmente a otro miembro.',
                },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className={`p-3 rounded-xl border flex items-start justify-between gap-3 cursor-pointer ${subtleSurface}`}
                >
                  <span>
                    <span className="font-semibold block">{opt.title}</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{opt.desc}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(userNotifPrefs[opt.key])}
                    onChange={(e) => updateUserNotifPrefs({ [opt.key]: e.target.checked })}
                    className="w-4 h-4 mt-0.5 accent-emerald-500 cursor-pointer shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT & EMERGENCY RESPONSE HISTORY */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`overflow-hidden ${surfaceCard}`}>
            <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <h2 className="text-sm font-display font-bold flex items-center gap-2">
                <Archive className="w-4 h-4 text-rose-500" />
                <span>Bitácora de Acciones sobre Alertas</span>
              </h2>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {alertAuditEntries.length} registros
              </span>
            </div>
            {alertAuditEntries.length === 0 ? (
              <p className="p-6 text-xs text-slate-500">
                Aún no se registraron gestiones de alertas en esta sesión.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-white/10 max-h-[420px] overflow-y-auto">
                {alertAuditEntries.map((entry) => (
                  <div key={entry.id} className="p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {entry.action} · {entry.actorName}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(entry.createdAt)}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{entry.details}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`overflow-hidden ${surfaceCard}`}>
            <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <h2 className="text-sm font-display font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-500" />
                <span>Historial de Incidentes SOS</span>
              </h2>
              <button
                type="button"
                onClick={() => navigateTo('emergencias')}
                className="text-xs text-rose-500 font-medium hover:underline cursor-pointer"
              >
                Ir a Emergencias
              </button>
            </div>
            {emergencyHistory.length === 0 ? (
              <p className="p-6 text-xs text-slate-500">
                Sin alertas críticas SOS registradas en esta sede.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-white/10 max-h-[420px] overflow-y-auto">
                {emergencyHistory.map((ev) => (
                  <div key={ev.id} className="p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-red-500">{ev.type}</span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatRelativeTime(ev.createdAt)}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {ev.location} · Estado: {ev.status}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* NEW ALERT COMPOSER MODAL */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setComposerOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateAlert}
            className={`w-full max-w-lg rounded-2xl p-6 space-y-4 ${modalCard}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-display font-bold">Emitir Nueva Alerta Institucional</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Se notificará de inmediato en {activeInstitution.name} respetando las preferencias de cada usuario.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">Título de la alerta</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej. Revisión urgente de caldera vestuario norte"
                  className={`w-full px-3 py-2 rounded-lg border outline-none focus:border-rose-500 ${subtleSurface}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Prioridad</label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as typeof newLevel)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    <option value="critical">Crítica</option>
                    <option value="warning">Advertencia</option>
                    <option value="info">Operativa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Área / Categoría</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as AlertCategory)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {ALERT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Responsable</label>
                  <select
                    value={newAssignee}
                    onChange={(e) => setNewAssignee(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {STAFF_ASSIGNEES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Módulo vinculado</label>
                  <select
                    value={newModuleId}
                    onChange={(e) => setNewModuleId(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {SYSTEM_MODULES.slice(0, 25).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.shortTitle} — {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">Detalle operativo</label>
                <textarea
                  rows={3}
                  required
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Describe el contexto, personas involucradas y acción requerida..."
                  className={`w-full px-3 py-2 rounded-lg border resize-none outline-none focus:border-rose-500 ${subtleSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                isDark={isDark}
                label="Evidencia Multimedia (Foto, Video o GIF)"
                attachments={newMedia}
                onChange={setNewMedia}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className={`px-4 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                Publicar Alerta
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
