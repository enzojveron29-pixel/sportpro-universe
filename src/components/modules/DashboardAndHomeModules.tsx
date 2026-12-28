import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Calendar,
  CheckCircle2,
  Compass,
  CreditCard,
  Dumbbell,
  FileBarChart2,
  HardDrive,
  HeartPulse,
  History,
  MapPin,
  MessageSquare,
  Monitor,
  Music,
  Palette,
  Pause,
  Phone,
  Play,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  StickyNote,
  Timer,
  Trophy,
  Tv,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Wallet,
  Wifi,
  WifiOff,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ALL_ROLES, SYSTEM_AREAS, SYSTEM_MODULES } from '../../data/catalog';
import { SportProRole } from '../../types/sportpro';
import { useSportPro } from '../../context/SportProContext';
import { useOptionalUltraEditor } from '../../context/UltraEditorContext';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import {
  ATTENDANCE_UPDATED_EVENT,
  loadOrInitAttendanceSystem,
} from '../../lib/attendanceQuickSync';
import { formatMonthKey, resolveMonthSessions } from '../../lib/attendanceCalendar';
import { getModuleIcon, InstitutionCrestOrb } from '../AreaIcons';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  CrimsonSectionBanner,
  NeonArenaCard,
  NeonKpiCard,
  resolveModuleCardVisual,
} from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { openLiveMechanicsModal } from '../LiveMechanicsStudioModal';

function parseArsAmount(raw?: string): number {
  if (!raw) return 0;
  const match = raw.match(/[\d.,]+/);
  if (!match) return 0;
  const token = match[0];
  const normalized = token.includes(',')
    ? token.replace(/\./g, '').replace(',', '.')
    : token.replace(/\.(?=\d{3}(\D|$))/g, '');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDateTile(dateStr?: string, fallbackDate = new Date()): {
  weekday: string;
  day: string;
  month: string;
} {
  let d = fallbackDate;
  if (dateStr) {
    const isoCandidate = /^\d{4}-\d{2}-\d{2}/.test(dateStr) ? `${dateStr.slice(0, 10)}T12:00:00` : dateStr;
    const parsed = new Date(isoCandidate);
    if (!Number.isNaN(parsed.getTime())) {
      d = parsed;
    }
  }
  const weekdayRaw = d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '');
  const monthRaw = d.toLocaleDateString('es-AR', { month: 'short' }).replace('.', '');
  return {
    weekday: weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1, 3),
    day: String(d.getDate()).padStart(2, '0'),
    month: monthRaw.charAt(0).toUpperCase() + monthRaw.slice(1, 3),
  };
}

function openExternalSafe(href: string) {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.click();
}

export const DashboardAndHomeModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const {
    activeInstitution,
    institutions,
    switchInstitution,
    user,
    effectiveRole,
    simulatedRole,
    setSimulatedRole,
    dashboardWidgets,
    setDashboardCustomizerOpen,
    navigateTo,
    isModuleAllowed,
    moduleItems,
    createModuleItem,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    auditLogs,
    favoriteModuleIds,
    recentModuleIds,
    toggleFavorite,
    playlist,
    currentTrack,
    musicPlaying,
    toggleMusicPlay,
    selectTrack,
    activeEmergencyAlert,
    setGymTvModalOpen,
    setJornada360Open,
    setQrScannerOpen,
    setAiDrawerOpen,
    setQuickDrawerOpen,
    setQuickAttendanceOpen,
    setQuickEnrollmentOpen,
    setCalculatorsOpen,
    setBackupOfflineModalOpen,
    setCommandPaletteOpen,
    setTransitionsModalOpen,
    onlinePeersCount,
    wsConnected,
    offlineSimulated,
    setOfflineSimulated,
    offlineQueue,
    syncOfflineQueue,
    driveConnected,
    stopwatchRunning,
    stopwatchMs,
    hiitRunning,
    hiitSecondsLeft,
    hiitPhase,
    quickNotes,
    addQuickNote,
    chatMessages,
    sendChatMessage,
    startCall,
    theme,
  } = useSportPro();

  const ultra = useOptionalUltraEditor();
  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;
  const hiddenModuleIds = ultra?.effectiveMenus.hiddenModuleIds ?? [];
  const isModuleVisible = (id: string) =>
    isModuleAllowed(id) && (canAuditHidden || !hiddenModuleIds.includes(id));

  // Central real personas & requests registry
  const { persons, joinRequests } = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  // Interactive dashboard state
  const [nowClock, setNowClock] = useState(() => new Date());
  const [chartScope, setChartScope] = useState<'asistencia' | 'categorias' | 'areas'>('asistencia');
  const [attendanceRefreshTick, setAttendanceRefreshTick] = useState(0);
  const [completedAgendaIds, setCompletedAgendaIds] = useState<string[]>([]);
  const [showAgendaComposer, setShowAgendaComposer] = useState(false);
  const [newAgendaTime, setNewAgendaTime] = useState('17:30');
  const [newAgendaTitle, setNewAgendaTitle] = useState('');
  const [newAgendaSector, setNewAgendaSector] = useState('Cancha Principal · Entrenamiento');
  const [newAgendaMedia, setNewAgendaMedia] = useState<MediaAttachment[]>([]);
  const [dashQuickNote, setDashQuickNote] = useState('');
  const [dashNoteMedia, setDashNoteMedia] = useState<MediaAttachment[]>([]);
  const [squadFilter, setSquadFilter] = useState<'Todos' | 'Activo' | 'Diferenciado' | 'Pendiente'>('Todos');
  const [showQuickMember, setShowQuickMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberCat, setNewMemberCat] = useState('Sub-20');
  const [newMemberMedia, setNewMemberMedia] = useState<MediaAttachment[]>([]);
  const [matchChecklist, setMatchChecklist] = useState<string[]>(['Lista Buena Fe', 'Indumentaria']);
  const [dashChatChannel, setDashChatChannel] = useState<'general' | 'cuerpo_tecnico' | 'familias'>('general');
  const [dashChatInput, setDashChatInput] = useState('');
  const [dashChatMedia, setDashChatMedia] = useState<MediaAttachment[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowClock(new Date()), 30000);
    const onAttUpdated = () => setAttendanceRefreshTick((c) => c + 1);
    window.addEventListener(ATTENDANCE_UPDATED_EVENT, onAttUpdated);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(ATTENDANCE_UPDATED_EVENT, onAttUpdated);
    };
  }, []);

  const isDark = theme === 'dark';

  const scopedItems = useMemo(
    () => moduleItems.filter((i) => !i.deleted && i.institutionId === activeInstitution.id),
    [moduleItems, activeInstitution.id]
  );

  // Real attendance computation from stored attendance matrix + recent audit logs
  const attendanceStats = useMemo(() => {
    const sys = loadOrInitAttendanceSystem(activeInstitution.id, user?.displayName);
    const monthKey = formatMonthKey(sys.selectedYear, sys.selectedMonth);
    const monthMatrix = sys.attendanceMatrix[monthKey] ?? {};
    const cfg = sys.monthConfigs[monthKey] ?? {
      monthKey,
      trainingWeekdays: sys.defaultTrainingWeekdays,
      manualSessions: [],
      excludedSessionKeys: [],
      sessionOverrides: {},
    };
    const resolvedSessions = resolveMonthSessions(
      sys.selectedYear,
      sys.selectedMonth,
      cfg,
      sys.defaultTimeSlot
    );

    let presentCount = 0;
    let tardyCount = 0;
    let justifiedCount = 0;
    let absentCount = 0;

    const sessionSeries: Array<{ label: string; asistencia: number; presentes: number }> = [];

    resolvedSessions.forEach((ses) => {
      const sesMap = monthMatrix[ses.id];
      if (!sesMap) return;
      const cells = Object.values(sesMap);
      if (cells.length === 0) return;

      let sPresent = 0;
      let sTotal = 0;
      cells.forEach((cell) => {
        if (!cell?.mark) return;
        sTotal += 1;
        if (cell.mark === 'P') {
          presentCount += 1;
          sPresent += 1;
        } else if (cell.mark === 'T') {
          tardyCount += 1;
          sPresent += 1;
        } else if (cell.mark === 'J') {
          justifiedCount += 1;
        } else if (cell.mark === 'A') {
          absentCount += 1;
        }
      });

      if (sTotal > 0) {
        sessionSeries.push({
          label: ses.ddmm,
          asistencia: Math.round((sPresent / sTotal) * 100),
          presentes: sPresent,
        });
      }
    });

    const totalMarks = presentCount + tardyCount + justifiedCount + absentCount;
    const attendancePct =
      totalMarks > 0 ? Math.round(((presentCount + tardyCount) / totalMarks) * 1000) / 10 : 0;

    return {
      system: sys,
      presentCount,
      tardyCount,
      absentCount,
      totalMarks,
      attendancePct,
      sessionSeries: sessionSeries.slice(-8),
      recentEntries: sys.auditEntries.slice(0, 5),
      activePlayersCount: sys.players.filter((p) => p.activeOnSheet).length,
    };
  }, [activeInstitution.id, user?.displayName, attendanceRefreshTick]);

  // Real metrics derived from context & registries
  const pendingRequestsCount = useMemo(
    () => joinRequests.filter((r) => r.status === 'Pendiente').length,
    [joinRequests]
  );

  const activeSociosCount = useMemo(
    () => persons.filter((p) => p.status === 'Habilitado' || p.status === 'Activo').length,
    [persons]
  );

  const pendingFeesCount = useMemo(
    () => persons.filter((p) => p.feeStatus && !['Al día', 'Becado'].includes(p.feeStatus)).length,
    [persons]
  );

  const medicalReviewCount = useMemo(
    () => persons.filter((p) => p.medicalBadge && p.medicalBadge !== 'Vigente').length,
    [persons]
  );

  const collectionRatePct = useMemo(() => {
    if (persons.length === 0) return 100;
    return Math.max(0, Math.round(((persons.length - pendingFeesCount) / persons.length) * 100));
  }, [persons.length, pendingFeesCount]);

  const financialItems = useMemo(
    () =>
      scopedItems.filter((i) =>
        [
          'finanzas',
          'arqueo_caja',
          'bufet_cantina',
          'tienda_oficial',
          'presupuesto_actividades',
          'compras_proveedores',
          'patrocinios_sponsors',
        ].includes(i.moduleId)
      ),
    [scopedItems]
  );

  const realRevenueArs = useMemo(
    () => financialItems.reduce((sum, item) => sum + parseArsAmount(item.metricValue), 0),
    [financialItems]
  );

  const financeChartData = useMemo(() => {
    const groups = [
      { label: 'Cuotas', mods: ['finanzas', 'cuotas_planes_cobros'] },
      { label: 'Caja', mods: ['arqueo_caja', 'caja_chica_buffet_turnos'] },
      { label: 'Cantina', mods: ['bufet_cantina'] },
      { label: 'Tienda', mods: ['tienda_oficial'] },
      { label: 'Sponsors', mods: ['patrocinios_sponsors'] },
    ];
    return groups.map((g) => {
      const matching = scopedItems.filter((i) => g.mods.includes(i.moduleId));
      const ars = matching.reduce((acc, it) => acc + parseArsAmount(it.metricValue), 0);
      return {
        label: g.label,
        valor: ars > 0 ? Math.round(ars / 1000) : matching.length * 10,
        movimientos: matching.length,
      };
    });
  }, [scopedItems]);

  const scopedNotifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          (!n.institutionId || n.institutionId === activeInstitution.id) &&
          !n.archived &&
          n.status !== 'resolved'
      ),
    [notifications, activeInstitution.id]
  );

  const unreadAlertsCount = unreadNotificationsCount;

  const activeEmergencyItems = useMemo(
    () =>
      scopedItems.filter(
        (i) => i.moduleId === 'emergencias' && !String(i.status || '').toLowerCase().includes('resuelt')
      ),
    [scopedItems]
  );

  const activeEmergenciesCount =
    (activeEmergencyAlert && activeEmergencyAlert.status !== 'resolved' ? 1 : 0) +
    activeEmergencyItems.length;

  const calendarAndMatchItems = useMemo(() => {
    const matching = scopedItems.filter((i) =>
      ['calendario', 'partidos', 'entrenamientos', 'eventos', 'turnos'].includes(i.moduleId)
    );
    return matching.slice(0, 6);
  }, [scopedItems]);

  const upcomingMatchItem = useMemo(
    () => scopedItems.find((i) => i.moduleId === 'partidos'),
    [scopedItems]
  );

  const totalOperationsCount = auditLogs.length + attendanceStats.system.auditEntries.length;

  // Chart data strictly grounded in real records
  const categoryStatsData = useMemo(() => {
    const bucket = new Map<string, { count: number; attSum: number }>();
    persons.forEach((p) => {
      const key = p.categoryName || p.primaryDiscipline || 'General';
      const prev = bucket.get(key) ?? { count: 0, attSum: 0 };
      bucket.set(key, {
        count: prev.count + 1,
        attSum: prev.attSum + (p.attendancePct || 0),
      });
    });
    return Array.from(bucket.entries())
      .slice(0, 6)
      .map(([label, val]) => ({
        label: label.length > 14 ? `${label.slice(0, 13)}…` : label,
        personas: val.count,
        asistencia: val.count > 0 ? Math.round(val.attSum / val.count) : 0,
      }));
  }, [persons]);

  const areaStatsData = useMemo(() => {
    return SYSTEM_AREAS.filter((a) => a.id !== 'area_superadmin')
      .map((area) => {
        const count = scopedItems.filter((it) => it.areaId === area.id).length;
        return {
          label: area.shortName || area.name.split(' ')[0],
          registros: count,
        };
      })
      .filter((x) => x.registros > 0)
      .slice(0, 7);
  }, [scopedItems]);

  const hasActiveChartData =
    chartScope === 'categorias'
      ? categoryStatsData.length > 0
      : chartScope === 'areas'
      ? areaStatsData.length > 0
      : attendanceStats.sessionSeries.length > 0;

  const attendanceSparkline = useMemo(
    () => attendanceStats.sessionSeries.map((s) => s.asistencia),
    [attendanceStats.sessionSeries]
  );

  const cardSurface = isDark
    ? 'bg-[#162032] border-slate-800 text-slate-100 shadow-xs'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';

  const subCardSurface = isDark
    ? 'bg-[#0F172A]/80 border-slate-800 hover:border-slate-600'
    : 'bg-slate-50/80 border-slate-200/80 hover:border-slate-300';

  const inputSurface = isDark
    ? 'bg-[#0F172A] border-slate-700 text-white placeholder:text-slate-500'
    : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400';

  if (moduleId === 'favoritos') {
    return (
      <div className="space-y-5">
        <CrimsonSectionBanner
          icon={<Star className="w-5 h-5" />}
          title="Accesos Favoritos"
          subtitle="Módulos fijados para ingreso inmediato desde el tablero principal"
          helpId="favoritos"
          rightSlot={
            <span className="px-3 py-1 rounded-lg border border-white/20 bg-white/10 font-mono text-xs font-semibold text-white tabular-nums">
              {favoriteModuleIds.filter((id) => isModuleVisible(id)).length} fijados
            </span>
          }
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favoriteModuleIds
            .filter((id) => isModuleVisible(id))
            .map((id, idx) => {
              const mod = SYSTEM_MODULES.find((m) => m.id === id);
              if (!mod) return null;
            const visual = resolveModuleCardVisual(mod.id, mod.areaId, idx);
            return (
              <NeonArenaCard
                key={id}
                compact
                title={mod.title}
                subtitle={mod.description}
                eyebrow={mod.shortTitle}
                imageUrl={visual.imageUrl}
                accentColor={visual.accentHex}
                onClick={() => navigateTo(mod.id)}
                topLeftSlot={
                  <span className="h-8 w-8 rounded-lg border border-white/20 bg-white/10 flex items-center justify-center text-white">
                    {getModuleIcon(mod.id, 'w-4 h-4')}
                  </span>
                }
                topRightSlot={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(mod.id);
                    }}
                    title="Quitar de Favoritos"
                    className="p-1.5 rounded-lg bg-black/40 border border-white/15 text-amber-400 cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                  </button>
                }
              />
            );
          })}
        </div>
      </div>
    );
  }

  // External quick link handlers (using existing UltraEditor buttons or safe anchors)
  const handleOpenWhatsAppSede = () => {
    const waBtn = ultra?.liveBundle.buttons.find((b) => b.id === 'btn_quick_whatsapp_secretaria');
    if (waBtn && ultra?.executeUltraButton) {
      const res = ultra.executeUltraButton(waBtn);
      if (res.ok) return;
    }
    openExternalSafe('https://wa.me/5491148001100');
  };

  const handleOpenMapaPredio = () => {
    const mapBtn = ultra?.liveBundle.buttons.find((b) => b.id === 'btn_quick_maps_predio');
    if (mapBtn && ultra?.executeUltraButton) {
      const res = ultra.executeUltraButton(mapBtn);
      if (res.ok) return;
    }
    const query = encodeURIComponent(activeInstitution.address || activeInstitution.name);
    openExternalSafe(`https://maps.google.com/?q=${query}`);
  };

  const handleQuickCreateAgenda = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgendaTitle.trim()) return;
    await createModuleItem({
      moduleId: 'calendario',
      areaId: 'area_operacion',
      title: newAgendaTitle.trim(),
      subtitle: newAgendaSector.trim() || activeInstitution.name,
      category: 'Agenda Diaria',
      status: 'Programado',
      metricValue: newAgendaTime || 'Hoy',
      dateStr: nowClock.toISOString().slice(0, 10),
      mediaAttachments: newAgendaMedia,
    });
    setNewAgendaTitle('');
    setNewAgendaMedia([]);
    setShowAgendaComposer(false);
  };

  const handleQuickNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dashQuickNote.trim() && dashNoteMedia.length === 0) return;
    addQuickNote(dashQuickNote.trim(), dashNoteMedia);
    setDashQuickNote('');
    setDashNoteMedia([]);
  };

  const handleQuickMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    await createModuleItem({
      moduleId: 'personas',
      areaId: 'area_personas',
      title: newMemberName.trim(),
      subtitle: `${newMemberCat} · Apto Médico Vigente`,
      category: newMemberCat,
      status: 'Activo',
      metricValue: 'Registrado',
      mediaAttachments: newMemberMedia,
    });
    setNewMemberName('');
    setNewMemberMedia([]);
    setShowQuickMember(false);
  };

  const handleQuickChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dashChatInput.trim() && dashChatMedia.length === 0) return;
    await sendChatMessage(dashChatChannel, dashChatInput.trim(), { mediaAttachments: dashChatMedia });
    setDashChatInput('');
    setDashChatMedia([]);
  };

  // Unified roster preview combining central personas registry + legacy module items
  const rosterPreview = useMemo(() => {
    const centralRows = persons.map((p) => ({
      id: p.id,
      title: p.fullName,
      category: p.categoryName || p.primaryDiscipline,
      subtitle: `${p.medicalBadge} · Cuota: ${p.feeStatus}`,
      status: p.status === 'Habilitado' ? 'Activo' : p.status,
      isMedicalIssue: p.medicalBadge !== 'Vigente',
    }));
    const legacyRows = scopedItems
      .filter((i) => i.moduleId === 'personas')
      .map((i) => ({
        id: i.id,
        title: i.title,
        category: i.category || 'Plantel',
        subtitle: i.subtitle || 'Habilitado',
        status: i.status || 'Activo',
        isMedicalIssue: i.status === 'Diferenciado',
      }));
    const combined = [...centralRows, ...legacyRows];
    return combined.filter((row) =>
      squadFilter === 'Todos' ? true : row.status.toLowerCase().includes(squadFilter.toLowerCase())
    );
  }, [persons, scopedItems, squadFilter]);

  const recentActivityFeed = useMemo(() => {
    const appLogs = auditLogs.map((log) => ({
      id: log.id,
      title: log.action,
      detail: `${log.details} · ${log.actorName}`,
      moduleTag: log.moduleId,
      time: log.createdAt.slice(11, 16) || 'Hoy',
      sortKey: log.createdAt,
    }));
    const attLogs = attendanceStats.system.auditEntries.map((ae) => ({
      id: ae.id,
      title: `${ae.playerName} · ${ae.detail}`,
      detail: `${ae.method} · ${ae.actor}`,
      moduleTag: 'asistencia',
      time: ae.timestamp.slice(11, 16) || ae.sessionLabel,
      sortKey: ae.timestamp,
    }));
    return [...appLogs, ...attLogs]
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
      .slice(0, 5);
  }, [auditLogs, attendanceStats.system.auditEntries]);

  const scopedMessages = chatMessages
    .filter((m) => m.institutionId === activeInstitution.id && m.channelId === dashChatChannel)
    .slice(-3);

  const pinnedModules = favoriteModuleIds
    .filter((id) => isModuleVisible(id))
    .map((id) => SYSTEM_MODULES.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));
  const recentModules = recentModuleIds
    .filter((id) => isModuleVisible(id))
    .map((id) => SYSTEM_MODULES.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .slice(0, 4);
  const [specialToolsFilter, setSpecialToolsFilter] = useState<'Todas' | 'Operación' | 'Entreno & Táctica' | 'Comunidad & QR' | 'Sistema & Salud'>('Todas');

  const formatStopwatchShort = (ms: number) => {
    const sec = Math.floor(ms / 1000);
    const min = Math.floor(sec / 60);
    return `${String(min).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  };

  const heroHeading =
    moduleId === 'pulso_vivo'
      ? 'Pulso Vivo Institucional'
      : moduleId === 'comando_vivo'
      ? 'Radar Comando Vivo'
      : moduleId === 'portal_deportista'
      ? `Portal Deportivo · ${user?.displayName || 'Atleta'}`
      : moduleId === 'alertas'
      ? 'Centro de Emergencias y Alertas'
      : `¡Bienvenido, ${user?.displayName || 'Equipo CAV'}!`;

  const quickActions = [
    {
      id: 'qa_persona',
      helpId: 'dashboard.qa_persona',
      label: 'Registrar persona',
      icon: UserPlus,
      primary: true,
      onClick: () => setQuickEnrollmentOpen(true),
    },
    {
      id: 'qa_asistencia',
      helpId: 'dashboard.qa_asistencia',
      label: 'Registrar asistencia',
      icon: UserCheck,
      onClick: () => setQuickAttendanceOpen(true),
    },
    {
      id: 'qa_qr',
      helpId: 'dashboard.qa_qr',
      label: 'Escanear QR',
      icon: QrCode,
      onClick: () => setQrScannerOpen(true),
    },
    {
      id: 'qa_actividad',
      helpId: 'dashboard.qa_actividad',
      label: 'Crear actividad',
      icon: Plus,
      onClick: () => {
        setShowAgendaComposer(true);
        document.getElementById('panel-calendario')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    },
    {
      id: 'qa_pago',
      helpId: 'dashboard.qa_pago',
      label: 'Registrar pago',
      icon: CreditCard,
      onClick: () => navigateTo('finanzas'),
    },
    {
      id: 'qa_sos',
      helpId: 'dashboard.qa_sos',
      label: 'Consultar emergencias',
      icon: ShieldAlert,
      danger: true,
      onClick: () => navigateTo('emergencias'),
    },
    {
      id: 'qa_whatsapp',
      helpId: 'dashboard.qa_whatsapp',
      label: 'Abrir WhatsApp',
      icon: Phone,
      onClick: handleOpenWhatsAppSede,
    },
    {
      id: 'qa_mapa',
      helpId: 'dashboard.qa_mapa',
      label: 'Mapa del predio',
      icon: MapPin,
      onClick: handleOpenMapaPredio,
    },
    {
      id: 'qa_reportes',
      helpId: 'dashboard.qa_reportes',
      label: 'Consultar reportes',
      icon: FileBarChart2,
      onClick: () => navigateTo('reportes'),
    },
    {
      id: 'qa_mechanics',
      helpId: 'dashboard.qa_tools',
      label: 'Mecánicas de campo',
      icon: Zap,
      onClick: () => openLiveMechanicsModal('equipos'),
    },
    {
      id: 'qa_tools',
      helpId: 'dashboard.qa_tools',
      label: 'Herramientas especiales',
      icon: Wrench,
      onClick: () =>
        document.getElementById('herramientas-especiales')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    },
  ].filter((qa) => {
    const qaGate: Record<string, string | undefined> = {
      qa_asistencia: 'asistencia',
      qa_pago: 'finanzas',
      qa_sos: 'emergencias',
      qa_reportes: 'reportes',
    };
    const reqMod = qaGate[qa.id];
    return !reqMod || isModuleVisible(reqMod);
  });

  const specialTools = [
    {
      id: 'tool_jornada',
      helpId: 'pulso_vivo',
      domain: 'Operación' as const,
      title: 'Jornada 360°',
      desc: 'Apertura, control operativo y cierre de jornada.',
      icon: Zap,
      onClick: () => setJornada360Open(true),
    },
    {
      id: 'tool_asistencia',
      helpId: 'asistencia',
      domain: 'Operación' as const,
      title: 'Asistencia',
      desc: 'Planilla diaria y check-in inmediato en sede.',
      icon: UserCheck,
      onClick: () => setQuickAttendanceOpen(true),
    },
    {
      id: 'tool_qr',
      helpId: 'asistencia.escaner_qr',
      domain: 'Comunidad & QR' as const,
      title: 'Escáner QR',
      desc: 'Lectura de carnets, molinetes y pases digitales.',
      icon: QrCode,
      onClick: () => setQrScannerOpen(true),
    },
    {
      id: 'tool_ia',
      helpId: 'inteligencia_estrategica',
      domain: 'Sistema & Salud' as const,
      title: 'Copiloto IA',
      desc: 'Consultas operativas y análisis táctico asistido.',
      icon: Sparkles,
      onClick: () => navigateTo('inteligencia_estrategica'),
    },
    {
      id: 'tool_crono',
      helpId: 'entrenamientos.tab_campo',
      domain: 'Entreno & Táctica' as const,
      title: stopwatchRunning
        ? `Crono ${formatStopwatchShort(stopwatchMs)}`
        : hiitRunning
        ? `HIIT ${hiitPhase.toUpperCase()} ${hiitSecondsLeft}s`
        : 'Cronómetro e HIIT',
      desc: 'Control de intervalos, vueltas y bloques físicos.',
      icon: Timer,
      onClick: () => setQuickDrawerOpen(true),
    },
    {
      id: 'tool_calc',
      helpId: 'salud.btn_calculadoras',
      domain: 'Sistema & Salud' as const,
      title: 'Calculadoras',
      desc: '1RM, zonas FC, IMC y métricas de rendimiento.',
      icon: Activity,
      onClick: () => setCalculatorsOpen(true),
    },
    {
      id: 'tool_videolab',
      helpId: 'videolab',
      domain: 'Entreno & Táctica' as const,
      title: 'VideoLab PRO',
      desc: 'Análisis cuadro a cuadro y etiquetado de jugadas.',
      icon: Video,
      onClick: () => navigateTo('videolab'),
    },
    {
      id: 'tool_tv',
      helpId: 'instalaciones.btn_tv',
      domain: 'Operación' as const,
      title: 'Modo TV',
      desc: 'Proyección en pantallas de gimnasio y vestuarios.',
      icon: Tv,
      onClick: () => setGymTvModalOpen(true),
    },
    {
      id: 'tool_pizarra',
      helpId: 'tactica',
      domain: 'Entreno & Táctica' as const,
      title: 'Pizarra 2D/3D',
      desc: 'Diseño táctico, ABP y animaciones de campo.',
      icon: Compass,
      onClick: () => navigateTo('tactica'),
    },
    {
      id: 'tool_mapa',
      helpId: 'dashboard.qa_mapa',
      domain: 'Operación' as const,
      title: 'Mapa del predio',
      desc: 'Ubicación oficial y accesos de la sede.',
      icon: MapPin,
      onClick: handleOpenMapaPredio,
    },
    {
      id: 'tool_whatsapp',
      helpId: 'dashboard.qa_whatsapp',
      domain: 'Comunidad & QR' as const,
      title: 'WhatsApp Sede',
      desc: 'Contacto directo con secretaría institucional.',
      icon: Phone,
      onClick: handleOpenWhatsAppSede,
    },
    {
      id: 'tool_sync',
      helpId: 'mi_google_drive',
      domain: 'Sistema & Salud' as const,
      title: 'Sync Cloud',
      desc: driveConnected
        ? 'Drive conectado y respaldo en la nube activo.'
        : `Cola offline (${offlineQueue.length}) y copias locales.`,
      icon: HardDrive,
      onClick: () => setBackupOfflineModalOpen(true),
    },
    {
      id: 'tool_asistente',
      helpId: 'centro_ayuda',
      domain: 'Sistema & Salud' as const,
      title: 'Asistente Local',
      desc: 'Guía contextual y comandos rápidos SportPro.',
      icon: Bot,
      onClick: () => setAiDrawerOpen(true),
    },
    {
      id: 'tool_chat',
      helpId: 'chat',
      domain: 'Comunidad & QR' as const,
      title: 'Chat',
      desc: 'Mensajería por canales de cuerpo técnico y socios.',
      icon: MessageSquare,
      onClick: () => navigateTo('chat'),
    },
    {
      id: 'tool_sos',
      helpId: 'emergencias',
      domain: 'Sistema & Salud' as const,
      title: 'SOS',
      desc: 'Protocolo médico, alertas y despacho de emergencia.',
      icon: ShieldAlert,
      urgent: true,
      onClick: () => navigateTo('emergencias'),
    },
    {
      id: 'tool_design',
      helpId: 'personalizacion',
      domain: 'Sistema & Salud' as const,
      title: 'Diseño y 3D',
      desc: 'Identidad visual CAV y transiciones espaciales.',
      icon: Palette,
      onClick: () => navigateTo('personalizacion'),
      secondaryAction: {
        label: 'Vista 3D',
        onClick: () => setTransitionsModalOpen(true),
      },
    },
    {
      id: 'tool_ayuda_centro',
      helpId: 'centro_ayuda',
      domain: 'Sistema & Salud' as const,
      title: 'Centro de Ayuda (i)',
      desc: 'Manual interactivo, tutoriales guiados y preferencias.',
      icon: Compass,
      onClick: () => navigateTo('centro_ayuda'),
    },
  ];

  const toolModuleGate: Record<string, string | undefined> = {
    tool_ia: 'inteligencia_estrategica',
    tool_videolab: 'videolab',
    tool_pizarra: 'tactica',
    tool_chat: 'chat',
    tool_sos: 'emergencias',
    tool_design: 'personalizacion',
    tool_ayuda_centro: 'centro_ayuda',
    tool_sync: 'mi_google_drive',
  };

  const allowedSpecialTools = specialTools.filter((t) => {
    const reqMod = toolModuleGate[t.id];
    return !reqMod || isModuleVisible(reqMod);
  });

  const visibleSpecialTools =
    specialToolsFilter === 'Todas'
      ? allowedSpecialTools
      : allowedSpecialTools.filter((t) => t.domain === specialToolsFilter);

  return (
    <div className="space-y-6">
      {/* 1. Bienvenida y Presentación Institucional (Compacto CAV Navy) */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-[#0B1220] via-[#111C30] to-[#1A263C] px-5 py-5 sm:px-6 sm:py-5 text-white shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-20"
          style={{
            background:
              'linear-gradient(125deg, transparent 22%, rgba(255,255,255,0.08) 22.5%, transparent 45%, rgba(153,27,27,0.22) 68%, transparent 92%)',
          }}
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <InstitutionCrestOrb
              institution={activeInstitution}
              size="lg"
              unreadAlerts={unreadAlertsCount}
              active
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-slate-300">
                <span className="font-semibold tracking-wide text-white uppercase">
                  {activeInstitution.name}
                </span>
                <span className="text-slate-500">·</span>
                <span>{effectiveRole}</span>
                <span className="text-slate-500">·</span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      offlineSimulated
                        ? 'bg-amber-400'
                        : wsConnected
                        ? 'bg-emerald-400'
                        : 'bg-slate-400'
                    }`}
                  />
                  {offlineSimulated
                    ? 'Modo Offline activo'
                    : `Sistema en línea · ${onlinePeersCount} pantallas conectadas`}
                </span>
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-white truncate">
                  {heroHeading}
                </h1>
                <HelpInfoButton helpId={moduleId || 'dashboard'} label={heroHeading} size="sm" />
              </div>

              <p className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Juntos por un club más ordenado y conectado</span>
                <span className="text-slate-500">·</span>
                <span>{activeInstitution.rubro}</span>
                <span className="text-slate-500">·</span>
                <span className="tabular-nums">
                  {nowClock.toLocaleDateString('es-AR', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}{' '}
                  {nowClock.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {institutions.length > 1 && (
              <select
                aria-label="Cambiar institución activa"
                value={activeInstitution.id}
                onChange={(e) => switchInstitution(e.target.value)}
                className="px-3 py-2 rounded-lg border border-white/15 bg-white/10 text-xs font-medium text-white cursor-pointer hover:bg-white/15 transition-colors"
              >
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id} className="text-slate-900">
                    {inst.code} · {inst.name}
                  </option>
                ))}
              </select>
            )}
            {isModuleVisible('centro_ayuda') && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateTo('centro_ayuda')}
                  className="px-3 py-2 rounded-lg border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Compass className="w-3.5 h-3.5 text-sky-300" />
                  <span>Centro de Ayuda (i)</span>
                </button>
                <HelpInfoButton helpId="centro_ayuda" label="Centro de Ayuda" size="xs" />
              </div>
            )}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDashboardCustomizerOpen(true)}
                className="px-3 py-2 rounded-lg border border-white/20 bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Personalizar Tablero</span>
              </button>
              <HelpInfoButton helpId="dashboard.btn_personalizar" label="Personalizar Tablero" size="xs" />
            </div>
            {isModuleVisible('emergencias') && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateTo('emergencias')}
                  className="px-3.5 py-2 rounded-lg bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>EMERGENCIA SOS</span>
                </button>
                <HelpInfoButton helpId="emergencias" label="Emergencia SOS" isMandatoryWarning size="xs" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Indicadores Principales (100% Datos Reales) */}
      {dashboardWidgets.includes('kpis') && (
        <section aria-label="Indicadores principales" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Personas registradas"
            value={persons.length}
            subtitle={`${activeSociosCount} socios activos · ${pendingRequestsCount} solicitudes`}
            subtitleAccent
            accentColor="#0F172A"
            icon={<Users className="w-4 h-4" />}
            onClick={() => navigateTo('personas')}
            arrowDirection="right"
            helpId="dashboard.kpi_personas"
            sparkline={attendanceSparkline.length >= 2 ? attendanceSparkline : undefined}
          />

          <NeonKpiCard
            label="Asistencia registrada"
            value={attendanceStats.totalMarks > 0 ? `${attendanceStats.attendancePct}%` : `${attendanceStats.activePlayersCount} en lista`}
            subtitle={`${attendanceStats.presentCount} presentes · ${attendanceStats.recentEntries.length} recientes`}
            subtitleAccent
            accentColor="#0F766E"
            icon={<UserCheck className="w-4 h-4" />}
            onClick={() => navigateTo('asistencia')}
            arrowDirection="right"
            helpId="dashboard.kpi_asistencia"
            sparkline={attendanceSparkline.length >= 2 ? attendanceSparkline : undefined}
          />

          <NeonKpiCard
            label="Finanzas y recaudación"
            value={`ARS$ ${realRevenueArs.toLocaleString('es-AR')}`}
            subtitle={`${collectionRatePct}% al día · ${pendingFeesCount} cuotas pendientes`}
            subtitleAccent
            accentColor="#0F172A"
            icon={<Wallet className="w-4 h-4" />}
            onClick={() => navigateTo('finanzas')}
            arrowDirection="right"
            helpId="dashboard.kpi_finanzas"
          />

          <NeonKpiCard
            label="Emergencias y alertas"
            value={activeEmergenciesCount > 0 ? `${activeEmergenciesCount} SOS` : unreadAlertsCount}
            subtitle={
              activeEmergenciesCount > 0
                ? `${activeEmergenciesCount} activas · ${unreadAlertsCount} alertas sin leer`
                : `${scopedNotifications.length} alertas · ${medicalReviewCount} aptos por revisar`
            }
            subtitleAccent
            accentColor="#991B1B"
            icon={<ShieldAlert className="w-4 h-4" />}
            onClick={() => navigateTo(activeEmergenciesCount > 0 ? 'emergencias' : 'alertas')}
            arrowDirection="right"
            helpId="dashboard.kpi_emergencias"
          />

          <NeonKpiCard
            label="Socios activos"
            value={activeSociosCount}
            subtitle={
              persons.length > 0
                ? `${Math.round((activeSociosCount / persons.length) * 100)}% del padrón habilitado`
                : 'Padrón sincronizado'
            }
            accentColor="#0F172A"
            icon={<ShieldCheck className="w-4 h-4" />}
            onClick={() => navigateTo('personas')}
            arrowDirection="right"
            helpId="dashboard.kpi_socios"
          />

          <NeonKpiCard
            label="Cuotas pendientes"
            value={pendingFeesCount}
            subtitle={
              pendingFeesCount > 0
                ? `${pendingFeesCount} socios con saldo o vencimiento`
                : 'Sin cuotas vencidas pendientes'
            }
            subtitleAccent={pendingFeesCount > 0}
            accentColor={pendingFeesCount > 0 ? '#991B1B' : '#0F766E'}
            icon={<CreditCard className="w-4 h-4" />}
            onClick={() => navigateTo('finanzas')}
            arrowDirection="right"
            helpId="dashboard.kpi_cuotas"
          />

          <NeonKpiCard
            label="Pantallas conectadas"
            value={onlinePeersCount}
            subtitle={
              offlineSimulated
                ? 'Modo offline local'
                : wsConnected
                ? 'Sincronización WebSocket activa'
                : 'Esperando conexión en tiempo real'
            }
            accentColor="#1D4ED8"
            icon={<Monitor className="w-4 h-4" />}
            onClick={() => navigateTo('pulso_vivo')}
            arrowDirection="right"
            helpId="dashboard.kpi_pantallas"
          />

          <NeonKpiCard
            label="Actividad general"
            value={totalOperationsCount}
            subtitle={`${calendarAndMatchItems.length} actividades en agenda · ${scopedItems.length} registros`}
            accentColor="#0F172A"
            icon={<Activity className="w-4 h-4" />}
            onClick={() => navigateTo('auditoria')}
            arrowDirection="right"
            helpId="dashboard.kpi_actividad"
          />
        </section>
      )}

      {/* 3. Accesos Rápidos (Botones de Acción Directa) */}
      {dashboardWidgets.includes('accesos_rapidos') && (
        <section className={`rounded-xl border p-4 space-y-3 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-display font-bold flex items-center gap-2 text-slate-900 dark:text-white">
              <Zap className="w-4 h-4 text-[#991B1B]" />
              <span>Accesos Rápidos</span>
              <HelpInfoButton helpId="dashboard.accesos_rapidos" label="Accesos Rápidos" size="xs" />
            </h2>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Buscar cualquier módulo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <HelpInfoButton helpId="dashboard.btn_buscar_modulo" label="Buscar cualquier módulo" size="xs" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {quickActions.map((qa) => {
              const Icon = qa.icon;
              return (
                <div
                  key={qa.id}
                  className={`rounded-lg border flex items-center justify-between gap-1 pr-1.5 transition-colors ${
                    qa.primary
                      ? 'border-[#0F172A] bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold'
                      : qa.danger
                      ? isDark
                        ? 'border-rose-900/60 bg-rose-950/30 hover:bg-rose-950/50 text-rose-300'
                        : 'border-rose-200 bg-rose-50/70 hover:bg-rose-100/70 text-[#991B1B]'
                      : isDark
                      ? 'border-slate-800 bg-[#0F172A]/70 hover:border-slate-600 text-slate-200'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={qa.onClick}
                    className="flex-1 min-w-0 px-3 py-2.5 text-xs font-medium flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        qa.primary
                          ? 'text-white'
                          : qa.danger
                          ? 'text-[#991B1B] dark:text-rose-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    />
                    <span className="truncate">{qa.label}</span>
                  </button>
                  <HelpInfoButton
                    helpId={qa.helpId}
                    label={qa.label}
                    isMandatoryWarning={qa.danger}
                    size="xs"
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Panel de Estadísticas + Panel de Calendario */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {dashboardWidgets.includes('rendimiento_chart') && (
          <section className={`lg:col-span-7 rounded-xl border p-5 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-display font-bold flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#991B1B]" />
                  <span>Panel de Estadísticas · Resumen General</span>
                  <HelpInfoButton helpId="dashboard.estadisticas" label="Panel de Estadísticas" size="xs" />
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {chartScope === 'asistencia'
                    ? 'Evolución real de asistencia por sesión registrada'
                    : chartScope === 'categorias'
                    ? 'Distribución real de personas registradas por disciplina / categoría'
                    : 'Volumen real de registros operativos por área del club'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {([
                  { id: 'asistencia', label: 'Asistencia' },
                  { id: 'categorias', label: 'Categorías' },
                  { id: 'areas', label: 'Áreas' },
                ] as const).map((tab) => (
                  <div key={tab.id} className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setChartScope(tab.id)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                        chartScope === tab.id
                          ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900'
                          : isDark
                          ? 'border-slate-700 text-slate-400 hover:text-slate-200'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                    <HelpInfoButton
                      helpId={`dashboard.estadisticas_${tab.id}`}
                      label={`Gráfico ${tab.label}`}
                      size="xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="h-60 w-full">
              {hasActiveChartData ? (
                <ResponsiveContainer width="100%" height="100%">
                  {chartScope === 'asistencia' ? (
                    <AreaChart data={attendanceStats.sessionSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#0F172A' : '#ffffff',
                          borderColor: isDark ? '#334155' : '#e2e8f0',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: isDark ? '#f8fafc' : '#0f172a',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="asistencia"
                        name="Asistencia (%)"
                        stroke="#0F172A"
                        fill="#0F172A"
                        fillOpacity={isDark ? 0.35 : 0.12}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  ) : chartScope === 'categorias' ? (
                    <BarChart data={categoryStatsData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#0F172A' : '#ffffff',
                          borderColor: isDark ? '#334155' : '#e2e8f0',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: isDark ? '#f8fafc' : '#0f172a',
                        }}
                      />
                      <Bar dataKey="personas" name="Personas" fill="#0F172A" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="asistencia" name="Asistencia Prom. %" fill="#991B1B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  ) : (
                    <BarChart data={areaStatsData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#0F172A' : '#ffffff',
                          borderColor: isDark ? '#334155' : '#e2e8f0',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: isDark ? '#f8fafc' : '#0f172a',
                        }}
                      />
                      <Bar dataKey="registros" name="Registros" fill="#0F172A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  No hay datos estadísticos cargados aún para esta vista en {activeInstitution.name}.
                </div>
              )}
            </div>
          </section>
        )}

        {/* Panel de Calendario */}
        <section
          id="panel-calendario"
          className={`${dashboardWidgets.includes('rendimiento_chart') ? 'lg:col-span-5' : 'lg:col-span-12'} rounded-xl border p-5 space-y-3.5 ${cardSurface}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#991B1B]" />
              <span>Panel de Calendario</span>
              <HelpInfoButton helpId="dashboard.calendario" label="Panel de Calendario" size="xs" />
            </h2>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowAgendaComposer((v) => !v)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium flex items-center gap-1 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#991B1B]" />
                  <span>Nueva actividad</span>
                </button>
                <HelpInfoButton helpId="dashboard.calendario_nueva" label="Nueva actividad" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateTo('calendario')}
                  className="text-xs font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Ver todos →
                </button>
                <HelpInfoButton helpId="dashboard.calendario_todos" label="Ver calendario completo" size="xs" />
              </div>
            </div>
          </div>

          {showAgendaComposer && (
            <form
              onSubmit={handleQuickCreateAgenda}
              className={`p-3 rounded-lg border space-y-2 text-xs ${
                isDark ? 'bg-[#0F172A] border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newAgendaTime}
                  onChange={(e) => setNewAgendaTime(e.target.value)}
                  placeholder="Hora (17:30)"
                  className={`px-2.5 py-1.5 rounded-md border text-xs ${inputSurface}`}
                />
                <input
                  type="text"
                  value={newAgendaSector}
                  onChange={(e) => setNewAgendaSector(e.target.value)}
                  placeholder="Sector / Cancha"
                  className={`col-span-2 px-2.5 py-1.5 rounded-md border text-xs ${inputSurface}`}
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newAgendaTitle}
                  onChange={(e) => setNewAgendaTitle(e.target.value)}
                  placeholder="Título del partido, entrenamiento o evento..."
                  className={`flex-1 px-2.5 py-1.5 rounded-md border text-xs ${inputSurface}`}
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-semibold cursor-pointer transition-colors"
                >
                  Guardar
                </button>
              </div>
              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Adjuntar archivo o imagen"
                attachments={newAgendaMedia}
                onChange={setNewAgendaMedia}
              />
            </form>
          )}

          <div className="space-y-2.5 text-xs">
            {calendarAndMatchItems.length > 0 ? (
              calendarAndMatchItems.map((ev) => {
                const tile = formatDateTile(ev.dateStr || ev.createdAt, nowClock);
                const isDone = completedAgendaIds.includes(ev.id);
                return (
                  <div
                    key={ev.id}
                    className={`flex items-center justify-between gap-3 p-2.5 rounded-lg border transition-colors ${subCardSurface}`}
                  >
                    <button
                      type="button"
                      onClick={() => navigateTo(ev.moduleId)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="w-11 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-center shrink-0 tabular-nums">
                        <span className="block text-[9px] font-medium text-slate-400 uppercase">{tile.weekday}</span>
                        <span className="block text-sm font-display font-bold leading-tight text-slate-900 dark:text-white">
                          {tile.day}
                        </span>
                        <span className="block text-[9px] text-slate-500">{tile.month}</span>
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className={`font-semibold truncate ${isDone ? 'line-through text-slate-400' : ''}`}>
                          {ev.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {ev.subtitle || ev.category || 'Actividad programada'}
                          {ev.metricValue ? ` · ${ev.metricValue}` : ''}
                        </p>
                        <MediaAttachmentGallery entityId={ev.id} compact />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCompletedAgendaIds((prev) =>
                          prev.includes(ev.id) ? prev.filter((x) => x !== ev.id) : [...prev, ev.id]
                        )
                      }
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer shrink-0 transition-colors ${
                        isDone
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : isDark
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {isDone ? 'Hecho ✓' : ev.status || 'Programado'}
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500 dark:text-slate-400">
                No hay eventos ni partidos cargados en la agenda de {activeInstitution.name}.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 5. Panel Financiero + Panel de Actividad + Panel de Emergencias y Alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Panel Financiero */}
        {dashboardWidgets.includes('finanzas_resumen') && (
          <section className={`rounded-xl border p-5 space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-display font-bold flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#0F766E] dark:text-emerald-400" />
                <span>Panel Financiero</span>
                <HelpInfoButton helpId="dashboard.panel_finanzas" label="Panel Financiero" size="xs" />
              </h2>
              <button
                type="button"
                onClick={() => navigateTo('finanzas')}
                className="text-xs font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer"
              >
                Ver detalle →
              </button>
            </div>

            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-2xl font-display font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                  ARS$ {realRevenueArs.toLocaleString('es-AR')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {financialItems.length} movimientos registrados · {pendingFeesCount} cuotas pendientes
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {collectionRatePct}% al día
              </span>
            </div>

            <div className="h-24 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeChartData}>
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0F172A' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="valor" name="Volumen (miles / idx)" fill="#0F172A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div className={`rounded-lg border flex items-center justify-between gap-0.5 pr-1 ${subCardSurface}`}>
                <button
                  type="button"
                  onClick={() => navigateTo('arqueo_caja')}
                  className="flex-1 py-2 px-1.5 font-medium cursor-pointer text-center truncate"
                >
                  Arqueo Caja
                </button>
                <HelpInfoButton helpId="arqueo_caja" label="Arqueo de Caja" size="xs" />
              </div>
              <div className={`rounded-lg border flex items-center justify-between gap-0.5 pr-1 ${subCardSurface}`}>
                <button
                  type="button"
                  onClick={() => navigateTo('finanzas')}
                  className="flex-1 py-2 px-1.5 font-medium cursor-pointer text-center truncate"
                >
                  Cuotas
                </button>
                <HelpInfoButton helpId="cuotas_planes_cobros" label="Cuotas y Cobros" size="xs" />
              </div>
              <div className={`rounded-lg border flex items-center justify-between gap-0.5 pr-1 ${subCardSurface}`}>
                <button
                  type="button"
                  onClick={() => navigateTo('bufet_cantina')}
                  className="flex-1 py-2 px-1.5 font-medium cursor-pointer text-center truncate"
                >
                  Cantina POS
                </button>
                <HelpInfoButton helpId="bufet_cantina" label="Cantina POS" size="xs" />
              </div>
            </div>
          </section>
        )}

        {/* Panel de Actividad */}
        <section className={`rounded-xl border p-5 space-y-3.5 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-[#0F172A] dark:text-slate-300" />
              <span>Panel de Actividad</span>
              <HelpInfoButton helpId="dashboard.panel_actividad" label="Panel de Actividad" size="xs" />
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('auditoria')}
              className="text-xs font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer"
            >
              Ver todas →
            </button>
          </div>

          <div className="space-y-2 text-xs">
            {recentActivityFeed.length > 0 ? (
              recentActivityFeed.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate text-slate-900 dark:text-slate-100">{act.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {act.detail} · {act.moduleTag}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">{act.time}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-3">Sin operaciones recientes registradas aún.</p>
            )}
          </div>

          <form onSubmit={handleQuickNoteSubmit} className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <StickyNote className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dashQuickNote}
                  onChange={(e) => setDashQuickNote(e.target.value)}
                  placeholder="Nota operativa rápida..."
                  className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium cursor-pointer transition-colors"
              >
                Anotar
              </button>
            </div>
            <MediaAttachmentUploader
              compact
              isDark={isDark}
              label="Adjuntar archivo"
              attachments={dashNoteMedia}
              onChange={setDashNoteMedia}
            />
            {quickNotes.length > 0 && (
              <div className="space-y-1">
                {quickNotes.slice(0, 2).map((qn) => (
                  <div
                    key={qn.id}
                    className="px-2.5 py-1.5 rounded-md border border-amber-200 dark:border-amber-900/40 bg-amber-50/70 dark:bg-amber-950/20 text-[11px] text-amber-900 dark:text-amber-200"
                  >
                    <p>{qn.text}</p>
                    <MediaAttachmentGallery entityId={qn.id} compact />
                  </div>
                ))}
              </div>
            )}
          </form>
        </section>

        {/* Panel de Emergencias y Alertas */}
        <section
          className={`rounded-xl border p-5 space-y-3.5 ${
            isDark
              ? 'border-rose-900/50 bg-rose-950/20 text-slate-100'
              : 'border-rose-200/90 bg-rose-50/75 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#991B1B] dark:text-rose-400" />
              <span>Panel de Emergencias y Alertas</span>
              <HelpInfoButton helpId="dashboard.panel_alertas" label="Panel de Emergencias y Alertas" isMandatoryWarning size="xs" />
            </h2>
            <div className="flex items-center gap-2.5">
              {unreadAlertsCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Leer todo
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo('alertas')}
                className="text-xs font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer"
              >
                Ver todas →
              </button>
            </div>
          </div>

          {activeEmergencyAlert && activeEmergencyAlert.status !== 'resolved' && (
            <button
              type="button"
              onClick={() => navigateTo('emergencias')}
              className="w-full text-left p-3 rounded-lg border border-[#991B1B] bg-[#991B1B] text-white text-xs space-y-0.5 cursor-pointer"
            >
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>EMERGENCIA ACTIVA: {activeEmergencyAlert.title}</span>
              </p>
              <p className="text-rose-100 text-[11px]">{activeEmergencyAlert.location}</p>
            </button>
          )}

          <div className="space-y-2 text-xs max-h-48 overflow-y-auto pr-1">
            {scopedNotifications.slice(0, 4).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id, true);
                  navigateTo(n.moduleId ?? 'alertas');
                }}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#0F172A]/85 border-slate-800 hover:border-rose-700'
                    : 'bg-white border-rose-200/70 hover:border-rose-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold truncate">{n.title}</p>
                  {!n.read && (
                    <span className="text-[10px] font-semibold text-[#991B1B] dark:text-rose-400 shrink-0">
                      Nueva
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{n.body}</p>
              </button>
            ))}

            {scopedNotifications.length === 0 && activeEmergenciesCount === 0 && (
              <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-white/80 dark:bg-[#0F172A]/70 text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Sin emergencias ni alertas pendientes en esta sede.</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigateTo('emergencias')}
            className="w-full py-2 px-3 rounded-lg bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Ir al Sistema SOS y Protocolos</span>
          </button>
        </section>
      </div>

      {/* 6. Panel de Asistencia + Panel de Pantallas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Panel de Asistencia */}
        {dashboardWidgets.includes('plantel_disponibilidad') && (
          <section className={`rounded-xl border p-5 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-display font-bold flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#0F766E] dark:text-emerald-400" />
                  <span>Panel de Asistencia & Plantel</span>
                  <HelpInfoButton helpId="dashboard.panel_plantel" label="Panel de Asistencia y Plantel" size="xs" />
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {attendanceStats.attendancePct}% presentismo · {attendanceStats.presentCount} presentes ·{' '}
                  {attendanceStats.absentCount} ausentes registrados
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setQuickAttendanceOpen(true)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Tomar Asistencia</span>
                  </button>
                  <HelpInfoButton helpId="dashboard.qa_asistencia" label="Tomar Asistencia" size="xs" />
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowQuickMember((v) => !v)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#991B1B]" />
                    <span>Alta Rápida</span>
                  </button>
                  <HelpInfoButton helpId="dashboard.qa_persona" label="Alta Rápida" size="xs" />
                </div>
              </div>
            </div>

            {showQuickMember && (
              <form
                onSubmit={handleQuickMemberSubmit}
                className={`p-3 rounded-lg border space-y-2 text-xs ${
                  isDark ? 'bg-[#0F172A] border-slate-700' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Nombre completo del deportista o socio..."
                    className={`flex-1 min-w-[160px] px-2.5 py-1.5 rounded-md border text-xs ${inputSurface}`}
                  />
                  <select
                    value={newMemberCat}
                    onChange={(e) => setNewMemberCat(e.target.value)}
                    className={`px-2.5 py-1.5 rounded-md border text-xs ${inputSurface}`}
                  >
                    <option value="Primera">Primera</option>
                    <option value="Sub-20">Sub-20</option>
                    <option value="Sub-17">Sub-17</option>
                    <option value="Femenino">Femenino</option>
                    <option value="Smart Gym">Smart Gym</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-semibold cursor-pointer transition-colors"
                  >
                    Registrar
                  </button>
                </div>
                <MediaAttachmentUploader
                  compact
                  isDark={isDark}
                  label="Foto o documento"
                  attachments={newMemberMedia}
                  onChange={setNewMemberMedia}
                />
              </form>
            )}

            {/* Recent check-ins strip */}
            {attendanceStats.recentEntries.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                  Registros recientes de asistencia
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {attendanceStats.recentEntries.slice(0, 4).map((entry) => (
                    <div key={entry.id} className={`p-2.5 rounded-lg border ${subCardSurface}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold truncate">{entry.playerName}</span>
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                          {entry.timestamp.slice(11, 16) || entry.sessionLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {entry.detail} · {entry.method}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {(['Todos', 'Activo', 'Diferenciado', 'Pendiente'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSquadFilter(st)}
                    className={`px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                      squadFilter === st
                        ? 'border-[#0F172A] bg-[#0F172A] text-white font-semibold dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900'
                        : isDark
                        ? 'border-slate-700 text-slate-400 hover:text-slate-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => navigateTo('asistencia')}
                className="text-xs font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer"
              >
                Abrir planilla →
              </button>
            </div>

            <div className="space-y-2 text-xs max-h-48 overflow-y-auto pr-1">
              {rosterPreview.length > 0 ? (
                rosterPreview.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigateTo(p.isMedicalIssue ? 'ficha_medica' : 'personas')}
                    className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${subCardSurface}`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold truncate">{p.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {p.category} · {p.subtitle}
                      </p>
                      <MediaAttachmentGallery entityId={p.id} compact />
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        p.isMedicalIssue
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {p.status}
                    </span>
                  </button>
                ))
              ) : (
                <div className="p-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500">
                  Sin registros con el filtro "{squadFilter}".
                </div>
              )}
            </div>
          </section>
        )}

        {/* Panel de Pantallas, Dispositivos y Operación */}
        {(dashboardWidgets.includes('salas_estado') || dashboardWidgets.includes('musica_control')) && (
          <section className={`rounded-xl border p-5 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-display font-bold flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-[#0F172A] dark:text-slate-200" />
                  <span>Panel de Pantallas y Dispositivos</span>
                  <HelpInfoButton helpId="dashboard.panel_pantallas" label="Panel de Pantallas" size="xs" />
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {onlinePeersCount} dispositivos conectados ·{' '}
                  {offlineSimulated ? 'Modo Offline simulado' : wsConnected ? 'WebSocket conectado' : 'Reconectando'}
                </p>
              </div>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setGymTvModalOpen(true)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Tv className="w-3.5 h-3.5 text-[#991B1B]" />
                  <span>Abrir Modo TV</span>
                </button>
                <HelpInfoButton helpId="instalaciones.btn_tv" label="Modo TV" size="xs" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                {
                  title: 'Cartelería & Modo TV',
                  status: wsConnected && !offlineSimulated ? 'En línea' : 'Local',
                  detail: `${onlinePeersCount} terminales sincronizadas`,
                  onClick: () => setGymTvModalOpen(true),
                },
                {
                  title: 'Smart Gym & Molinetes',
                  status: 'Operativo',
                  detail: 'Control de accesos y sensores',
                  onClick: () => navigateTo('gimnasio'),
                },
                {
                  title: 'Radar Pulso Vivo',
                  status: 'Activo',
                  detail: 'Telemetría de salas y campo',
                  onClick: () => navigateTo('pulso_vivo'),
                },
                {
                  title: 'Sincronización Nube',
                  status: driveConnected ? 'Drive OK' : 'Local',
                  detail: `${offlineQueue.length} acciones en cola`,
                  onClick: () => setBackupOfflineModalOpen(true),
                },
              ].map((dev) => (
                <button
                  key={dev.title}
                  type="button"
                  onClick={dev.onClick}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${subCardSurface}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{dev.title}</span>
                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                      {dev.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{dev.detail}</p>
                </button>
              ))}
            </div>

            {/* Compact Audio Sede + Offline Sync + Role Simulator */}
            <div className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${subCardSurface}`}>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Music className="w-3 h-3 text-[#991B1B]" />
                  <span>{musicPlaying ? 'Audio Sede en reproducción' : 'Audio Sede en pausa'}</span>
                </p>
                <p className="text-xs font-semibold truncate mt-0.5">{currentTrack.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {currentTrack.artist} · {currentTrack.bpm} BPM
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Seleccionar pista"
                  value={currentTrack.id}
                  onChange={(e) => selectTrack(e.target.value)}
                  className={`max-w-[130px] px-2 py-1.5 rounded-md border text-[11px] cursor-pointer ${inputSurface}`}
                >
                  {playlist.map((trk) => (
                    <option key={trk.id} value={trk.id}>
                      {trk.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={toggleMusicPlay}
                  aria-label={musicPlaying ? 'Pausar audio' : 'Reproducir audio'}
                  className="w-8 h-8 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className={`p-2.5 rounded-lg border space-y-1.5 ${subCardSurface}`}>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Simular Vista de Rol</span>
                </label>
                <select
                  value={simulatedRole ?? ''}
                  onChange={(e) => setSimulatedRole(e.target.value ? (e.target.value as SportProRole) : null)}
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs cursor-pointer ${inputSurface}`}
                >
                  <option value="">Rol real ({user?.role})</option>
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className={`p-2.5 rounded-lg border space-y-1.5 ${subCardSurface}`}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    {offlineSimulated ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
                    Cola Offline ({offlineQueue.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setOfflineSimulated(!offlineSimulated)}
                    className="font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    {offlineSimulated ? 'Reconectar' : 'Modo Offline'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={syncOfflineQueue}
                  className={`w-full py-1.5 px-2.5 rounded-md border font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${inputSurface}`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{offlineQueue.length > 0 ? 'Sincronizar ahora' : 'Todo sincronizado'}</span>
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* 7. Competición & Chat Operativo (compacto y conectado) */}
      {(dashboardWidgets.includes('partidos_radar') || dashboardWidgets.includes('comunicacion_rapida')) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {dashboardWidgets.includes('partidos_radar') && (
            <section className={`rounded-xl border p-5 space-y-3.5 ${cardSurface}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-display font-bold flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#991B1B]" />
                  <span>Competición & Próximo Partido</span>
                  <HelpInfoButton helpId="dashboard.panel_partido" label="Competición y Próximo Partido" size="xs" />
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTo('partidos')}
                  className="text-xs font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Centro Partidos →
                </button>
              </div>

              {upcomingMatchItem ? (
                <div className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${subCardSurface}`}>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#991B1B] dark:text-rose-400">
                      {upcomingMatchItem.category || 'Torneo Oficial'}
                    </p>
                    <p className="text-sm font-display font-bold truncate mt-0.5">{upcomingMatchItem.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {upcomingMatchItem.subtitle}
                      {upcomingMatchItem.metricValue ? ` · ${upcomingMatchItem.metricValue}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0 tabular-nums">
                    {upcomingMatchItem.dateStr || upcomingMatchItem.status}
                  </span>
                </div>
              ) : (
                <div className={`p-3.5 rounded-lg border text-xs text-slate-500 dark:text-slate-400 ${subCardSurface}`}>
                  Sin próximos partidos programados. Creá o consultá fechas desde Centro Partidos.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs">
                {['Lista Buena Fe', 'Indumentaria', 'Hidratación & GPS', 'VideoLab Rival'].map((step) => {
                  const checked = matchChecklist.includes(step);
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() =>
                        setMatchChecklist((prev) =>
                          prev.includes(step) ? prev.filter((x) => x !== step) : [...prev, step]
                        )
                      }
                      className={`p-2 rounded-lg border text-left flex items-center justify-between cursor-pointer transition-colors ${
                        checked
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300 font-medium'
                          : subCardSurface
                      }`}
                    >
                      <span className="truncate">{step}</span>
                      <span>{checked ? '✓' : '○'}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {dashboardWidgets.includes('comunicacion_rapida') && (
            <section className={`rounded-xl border p-5 space-y-3 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-display font-bold flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#0F172A] dark:text-slate-200" />
                  <span>Comunicación y Llamadas</span>
                  <HelpInfoButton helpId="dashboard.panel_chat" label="Comunicación y Llamadas" size="xs" />
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startCall('audio', `Canal ${dashChatChannel}`, dashChatChannel)}
                    className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Llamada de audio"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startCall('video', `Sala ${activeInstitution.code}`, dashChatChannel)}
                    className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Videollamada"
                  >
                    <Video className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('chat')}
                    className="text-xs font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer ml-1"
                  >
                    Abrir Chat →
                  </button>
                </div>
              </div>

              <div className="flex gap-1.5 text-[11px]">
                {([
                  { id: 'general', label: '# General' },
                  { id: 'cuerpo_tecnico', label: '# Cuerpo Técnico' },
                  { id: 'familias', label: '# Familias' },
                ] as const).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setDashChatChannel(ch.id)}
                    className={`px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                      dashChatChannel === ch.id
                        ? 'border-[#0F172A] bg-[#0F172A] text-white font-semibold dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900'
                        : isDark
                        ? 'border-slate-700 text-slate-400 hover:text-slate-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 text-xs max-h-28 overflow-y-auto pr-1">
                {scopedMessages.length > 0 ? (
                  scopedMessages.map((msg) => (
                    <div key={msg.id} className={`p-2 rounded-lg border ${subCardSurface}`}>
                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {msg.senderName} · {msg.senderRole}
                        </span>
                        <span className="font-mono tabular-nums">{msg.createdAt.slice(11, 16)}</span>
                      </div>
                      <p className="mt-0.5 text-xs">{msg.body}</p>
                      <MediaAttachmentGallery entityId={msg.id} compact />
                    </div>
                  ))
                ) : (
                  <div className={`p-2.5 rounded-lg border text-xs text-slate-500 ${subCardSurface}`}>
                    Canal #{dashChatChannel} disponible para mensajería en tiempo real.
                  </div>
                )}
              </div>

              <form onSubmit={handleQuickChatSubmit} className="space-y-1.5 text-xs">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={dashChatInput}
                    onChange={(e) => setDashChatInput(e.target.value)}
                    placeholder={`Escribir en #${dashChatChannel}...`}
                    className={`flex-1 px-3 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enviar</span>
                  </button>
                </div>
                <MediaAttachmentUploader
                  compact
                  isDark={isDark}
                  label="Adjuntar multimedia"
                  attachments={dashChatMedia}
                  onChange={setDashChatMedia}
                />
              </form>
            </section>
          )}
        </div>
      )}

      {/* 8. Herramientas Especiales (Todos los 16 módulos preservados y organizados) */}
      <section id="herramientas-especiales" className={`rounded-xl border p-5 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#991B1B]" />
              <span>Herramientas Especiales</span>
              <HelpInfoButton helpId="dashboard.herramientas_especiales" label="Herramientas Especiales" size="xs" />
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Acceso directo a todas las utilidades tácticas, operativas, multimedia y de emergencia del club
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['Todas', 'Operación', 'Entreno & Táctica', 'Comunidad & QR', 'Sistema & Salud'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setSpecialToolsFilter(grp)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  specialToolsFilter === grp
                    ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900 font-semibold'
                    : isDark
                    ? 'border-slate-700 text-slate-400 hover:text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>

          {(pinnedModules.length > 0 || recentModules.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(pinnedModules.length > 0 ? pinnedModules : recentModules).slice(0, 3).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navigateTo(m.id)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                  <span>{m.shortTitle}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {visibleSpecialTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.id}
                className={`group rounded-lg border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                  tool.urgent
                    ? isDark
                      ? 'border-rose-900/60 bg-rose-950/25 hover:border-rose-700'
                      : 'border-rose-200 bg-rose-50/75 hover:border-rose-300'
                    : subCardSurface
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={tool.onClick}
                    className="flex-1 min-w-0 text-left flex items-start gap-3 cursor-pointer"
                  >
                    <span
                      className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${
                        tool.urgent
                          ? 'border-[#991B1B] bg-[#991B1B] text-white'
                          : isDark
                          ? 'border-slate-700 bg-slate-900 text-slate-200'
                          : 'border-slate-200 bg-white text-[#0F172A]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[9.5px] font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400">
                        {tool.domain}
                      </p>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold truncate text-slate-900 dark:text-white">
                          {tool.title}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-white shrink-0 transition-colors" />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {tool.desc}
                      </p>
                    </div>
                  </button>
                  <HelpInfoButton
                    helpId={tool.helpId}
                    label={tool.title}
                    isMandatoryWarning={tool.urgent}
                    size="xs"
                  />
                </div>

                {tool.secondaryAction && (
                  <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 flex justify-end">
                    <button
                      type="button"
                      onClick={tool.secondaryAction.onClick}
                      className="text-[11px] font-medium text-[#991B1B] dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      {tool.secondaryAction.label} →
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
