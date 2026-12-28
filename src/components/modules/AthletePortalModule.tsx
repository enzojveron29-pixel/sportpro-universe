import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Activity,
  ArrowUpRight,
  Award,
  Calculator,
  Calendar,
  CheckCircle2,
  CreditCard,
  Droplets,
  Dumbbell,
  FileCheck2,
  Film,
  Flame,
  HeartPulse,
  Moon,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage3CapabilityWorkbench } from './shared/Stage3CapabilityWorkbench';
import { Stage4CapabilityWorkbench } from './shared/Stage4CapabilityWorkbench';
import { Stage5CapabilityWorkbench } from './shared/Stage5CapabilityWorkbench';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from './shared/Stage9CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import athleteAvatarImg from '../../assets/images/sportpro_athlete_avatar_1796738276176.jpg';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import { useConvocatoriasRegistry } from '../../lib/convocatoriasFirestore';
import {
  RSVP_STATUS_META,
  SELECTION_STATUS_META,
  computePlayerConvocatoriaStats,
  formatSpanishDateLabel,
  matchesPersonEntry,
  resolveEffectivePlayers,
} from '../../lib/convocatoriasPure';
import { loadVideoLabWorkspace } from '../../lib/videolabStorage';
import { canViewerAccessClip, canViewerAccessPlaylist, getVideoLabPermissions } from '../../lib/videolabPermissions';
import { formatTimecode } from '../../lib/videoLabUtils';

type PortalTab = 'resumen' | 'rutinas' | 'metricas' | 'credencial' | 'seguimiento_ax03' | 'pf_ax04' | 'kine_ax05' | 'nutri_ax06' | 'cocina_ax07' | 'pt_ax09' | 'clases_ax10';

interface RoutineItem {
  id: string;
  day: 'Lun' | 'Mar' | 'Mié' | 'Jue' | 'Vie' | 'Sáb';
  title: string;
  detail: string;
  duration: string;
  rpeTarget: number;
  rpeLogged?: number;
  done: boolean;
}

const INITIAL_ROUTINES: RoutineItem[] = [];

const PERFORMANCE_SERIES: Array<{ week: string; carga: number; vo2: number; potencia: number }> = [];

const PERSONAL_RECORDS: Array<{ metric: string; current: string; target: string; delta: string }> = [];

export const AthletePortalModule: React.FC = () => {
  const {
    user,
    effectiveRole,
    activeInstitution,
    openSmartQR,
    navigateTo,
    navigateWithContext,
    moduleItems,
    createModuleItem,
    setCalculatorsOpen,
    setSignaturePadOpen,
    lastSignatureDataUrl,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<PortalTab>('resumen');
  const [routines, setRoutines] = useState<RoutineItem[]>(INITIAL_ROUTINES);
  const [selectedDay, setSelectedDay] = useState<RoutineItem['day']>('Lun');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [taskMedia, setTaskMedia] = useState<MediaAttachment[]>([]);
  const [showAddTask, setShowAddTask] = useState(false);

  // Interactive Wellness & Hydration Check-in
  const [sleepScore, setSleepScore] = useState(8);
  const [energyScore, setEnergyScore] = useState(8);
  const [sorenessScore, setSorenessScore] = useState(3); // lower = better
  const [stressScore, setStressScore] = useState(3); // lower = better
  const [hydrationMl, setHydrationMl] = useState(0);
  const [wellnessMedia, setWellnessMedia] = useState<MediaAttachment[]>([]);
  const [lastWellnessId, setLastWellnessId] = useState<string | null>(null);
  const [wellnessSaved, setWellnessSaved] = useState(false);

  // Confirmed upcoming match/event attendance
  const [confirmedAgendaIds, setConfirmedAgendaIds] = useState<string[]>([]);
  const [metricChartMode, setMetricChartMode] = useState<'carga' | 'vo2'>('carga');
  const [avatarFailed, setAvatarFailed] = useState(false);

  const athleteCode = user?.officialId ?? '';
  const qrValue = `${window.location.origin}/?qr=${encodeURIComponent(athleteCode || activeInstitution.code)}`;
  const displayName = user?.displayName || '';

  const { persons } = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );
  const { convocatorias, respondToConvocatoria } = useConvocatoriasRegistry(
    activeInstitution.id,
    activeInstitution.name,
    user,
    effectiveRole,
    persons
  );
  const myPersonRecord = useMemo(
    () =>
      persons.find(
        (p) =>
          (user?.uid && p.linkedUserId === user.uid) ||
          p.fullName.toLowerCase() === displayName.toLowerCase()
      ) ||
      persons.find((p) => p.profileKind === 'Deportista') ||
      null,
    [persons, user?.uid, displayName]
  );
  const authorizedVideoLab = useMemo(() => {
    const ws = loadVideoLabWorkspace(activeInstitution.id, activeInstitution.name);
    const perms = getVideoLabPermissions(effectiveRole);
    const athIds = Array.from(
      new Set([user?.uid, myPersonRecord?.id, myPersonRecord?.linkedUserId].filter((x): x is string => Boolean(x)))
    );
    const clips = ws.clips.filter((c) => {
      const parent = ws.videos.find((v) => v.id === c.videoId);
      return canViewerAccessClip(c, parent, perms, athIds);
    });
    const playlists = ws.playlists.filter((pl) => canViewerAccessPlaylist(pl, perms, athIds));
    return { clips, playlists };
  }, [activeInstitution.id, activeInstitution.name, effectiveRole, user?.uid, myPersonRecord]);
  const mySeasonConvStats = useMemo(
    () =>
      computePlayerConvocatoriaStats(convocatorias, {
        id: myPersonRecord?.id,
        linkedUserId: user?.uid,
        fullName: myPersonRecord?.fullName || displayName,
      }),
    [convocatorias, myPersonRecord, user?.uid, displayName]
  );
  const openPlayerCallups = useMemo(() => {
    return convocatorias
      .filter((c) => c.status !== 'Finalizada')
      .map((conv) => {
        const eff = resolveEffectivePlayers(conv);
        const entry =
          eff.find((p) =>
            matchesPersonEntry(p, {
              id: myPersonRecord?.id,
              linkedUserId: user?.uid,
              fullName: myPersonRecord?.fullName || displayName,
            })
          ) || eff.find((p) => p.selectionStatus !== 'no_convocado');
        return { conv, entry };
      })
      .filter((x) => Boolean(x.entry));
  }, [convocatorias, myPersonRecord, user?.uid, displayName]);
  const initials = displayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const readinessScore = useMemo(() => {
    const positive = sleepScore + energyScore; // max 20
    const inverted = (11 - sorenessScore) + (11 - stressScore); // max 20
    return Math.min(99, Math.max(35, Math.round(((positive + inverted) / 40) * 100)));
  }, [sleepScore, energyScore, sorenessScore, stressScore]);

  const readinessLabel =
    readinessScore >= 80
      ? { text: 'Óptimo', colorClass: 'text-emerald-600 dark:text-emerald-400' }
      : readinessScore >= 60
      ? { text: 'Moderado', colorClass: 'text-amber-600 dark:text-amber-400' }
      : { text: 'Carga Reducida', colorClass: 'text-red-600 dark:text-red-400' };

  const todayRoutines = useMemo(
    () => routines.filter((r) => r.day === 'Lun'),
    [routines]
  );
  const dayFilteredRoutines = useMemo(
    () => routines.filter((r) => r.day === selectedDay),
    [routines, selectedDay]
  );

  const completedToday = todayRoutines.filter((r) => r.done).length;
  const completionPct = todayRoutines.length
    ? Math.round((completedToday / todayRoutines.length) * 100)
    : 0;

  const upcomingEvents = useMemo(() => {
    const dynamic = moduleItems
      .filter(
        (i) =>
          !i.deleted &&
          i.institutionId === activeInstitution.id &&
          ['partidos', 'calendario', 'turnos', 'eventos'].includes(i.moduleId)
      )
      .slice(0, 3)
      .map((i) => ({
        id: i.id,
        when: i.dateStr ? `${i.dateStr} · ${i.metricValue || 'Confirmar'}` : i.metricValue || 'Hoy',
        title: i.title,
        place: i.subtitle || i.category || activeInstitution.name,
        mod: i.moduleId,
      }));

    return dynamic;
  }, [moduleItems, activeInstitution.id, activeInstitution.name]);

  const toggleRoutineDone = (id: string) => {
    setRoutines((prev) =>
      prev.map((rt) =>
        rt.id === id
          ? { ...rt, done: !rt.done, rpeLogged: !rt.done ? rt.rpeTarget : undefined }
          : rt
      )
    );
  };

  const setRoutineRpe = (id: string, rpe: number) => {
    setRoutines((prev) =>
      prev.map((rt) => (rt.id === id ? { ...rt, rpeLogged: rpe, done: true } : rt))
    );
  };

  const handleAddPersonalTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() && taskMedia.length === 0) return;
    const newId = `rt_${Date.now()}`;
    if (taskMedia.length > 0) {
      saveEntityMedia(newId, taskMedia);
    }
    setRoutines((prev) => [
      ...prev,
      {
        id: newId,
        day: activeTab === 'rutinas' ? selectedDay : 'Lun',
        title: newTaskTitle.trim() || `Bloque multimedia (${taskMedia.length})`,
        detail: 'Bloque personal agregado desde Mi Portal Deportivo',
        duration: '25 min',
        rpeTarget: 5,
        done: false,
      },
    ]);
    setNewTaskTitle('');
    setTaskMedia([]);
    setShowAddTask(false);
  };

  const handleSaveWellness = async () => {
    const createdId = await createModuleItem({
      moduleId: 'recuperacion_wellness',
      areaId: 'area_salud',
      title: `Wellness Diario — ${displayName}`,
      subtitle: `Sueño ${sleepScore}/10 · Energía ${energyScore}/10 · Dolor ${sorenessScore}/10 · Hidratación ${hydrationMl} ml`,
      category: 'Autoevaluación Deportista',
      status: readinessScore >= 75 ? 'Óptimo' : 'Seguimiento',
      metricValue: `${readinessScore}%`,
      mediaAttachments: wellnessMedia,
    });
    setLastWellnessId(createdId);
    setWellnessMedia([]);
    setWellnessSaved(true);
    window.setTimeout(() => setWellnessSaved(false), 4000);
  };

  const triggerSmartQR = () => {
    openSmartQR({
      code: athleteCode,
      type: 'athlete',
      institutionId: activeInstitution.id,
      targetId: athleteCode,
      title: `Carnet Oficial — ${displayName}`,
      subtitle: `${activeInstitution.name} · ${effectiveRole}`,
      metadata: {
        Sede: activeInstitution.name,
        Cuota: user?.feeStatus ?? 'Vigente',
        Apto: 'Vigente 2027-06',
        Readiness: `${readinessScore}% (${readinessLabel.text})`,
      },
    });
  };

  const surfaceCard = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08]'
    : 'bg-slate-50 border-slate-200';

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Athlete Identity Hero Banner */}
      <CrimsonSectionBanner
        title={`Mi Portal Deportivo — ${displayName}`}
        subtitle={`${athleteCode} · ${activeInstitution.name} · ${effectiveRole}`}
        helpId="portal_deportista"
        icon={
          !avatarFailed ? (
            <img
              src={user?.avatarUrl || athleteAvatarImg}
              alt={`Foto de perfil de ${displayName}`}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-xl object-cover"
            />
          ) : (
            <span className="font-display font-bold text-xs text-white">{initials}</span>
          )
        }
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigateTo('asistencia')}
                className="px-3.5 py-2 rounded-lg border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mi Asistencia</span>
              </button>
              <HelpInfoButton helpId="portal_deportista.btn_asistencia" label="Mi Asistencia" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={triggerSmartQR}
                className="px-4 py-2 rounded-lg bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Carnet Smart QR</span>
              </button>
              <HelpInfoButton helpId="portal_deportista.btn_qr" label="Carnet Smart QR" size="xs" />
            </div>
          </>
        }
      />

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Readiness de Hoy"
          value={`${readinessScore}%`}
          subtitle={`Estado: ${readinessLabel.text}`}
          subtitleAccent
          accentColor="#C83246"
          visualKey="readiness rendimiento"
          indexSeed={0}
          icon={<Activity className="w-3.5 h-3.5" />}
          helpId="portal_deportista.kpi_readiness"
        />

        <NeonKpiCard
          label="Asistencia Mensual"
          value={mySeasonConvStats.totalConvocatorias > 0 ? `${Math.round((mySeasonConvStats.asistenciasCount / mySeasonConvStats.totalConvocatorias) * 100)}%` : '0%'}
          subtitle={`${mySeasonConvStats.asistenciasCount} de ${mySeasonConvStats.totalConvocatorias} citaciones`}
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="asistencia entrenamiento campo"
          indexSeed={1}
          icon={<Calendar className="w-3.5 h-3.5" />}
          helpId="portal_deportista.kpi_asistencia"
        />

        <NeonKpiCard
          label="Cuota / Membresía"
          value={user?.feeStatus ?? 'Sin datos'}
          subtitle="Estado administrativo actual"
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="cuota apto salud"
          indexSeed={2}
          icon={<CreditCard className="w-3.5 h-3.5" />}
          onClick={() => navigateTo('finanzas')}
          showArrowButton
          helpId="portal_deportista.kpi_cuota"
        />

        <NeonKpiCard
          label="Racha & Rewards"
          value="0 días"
          subtitle="0 pts disponibles"
          subtitleAccent
          accentColor="#C68A32"
          visualKey="trofeo rewards racha"
          indexSeed={3}
          icon={<Flame className="w-3.5 h-3.5" />}
          onClick={() => navigateTo('rewards')}
          showArrowButton
          helpId="portal_deportista.kpi_rewards"
        />
      </div>

      {/* Navigation Segmented Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex flex-wrap items-center gap-0.5 p-1 rounded-lg border text-xs ${
            isDark ? 'bg-[#0B0E14] border-white/10' : 'bg-slate-100 border-slate-200'
          }`}
        >
          {([
            { id: 'resumen', label: 'Resumen de Hoy' },
            { id: 'rutinas', label: 'Plan Semanal & Cargas' },
            { id: 'metricas', label: 'Evolución & Marcas' },
            { id: 'credencial', label: 'Carnet & Documentos' },
            { id: 'seguimiento_ax03', label: 'Mi Seguimiento & Encuesta' },
            { id: 'pf_ax04', label: 'Mi Prep. Física' },
            { id: 'kine_ax05', label: 'Mi Kinesiología' },
            { id: 'nutri_ax06', label: 'Mi Nutrición e Hidratación' },
            { id: 'cocina_ax07', label: 'Comedor, Menús & Cocina' },
            { id: 'pt_ax09', label: 'Mi Entreno Personal' },
            { id: 'clases_ax10', label: 'Clases Grupales & Estudio' },
          ] as const).map((tab) => (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[38px] ${
                  activeTab === tab.id
                    ? isDark
                      ? 'bg-[#182032] text-white'
                      : 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
              <HelpInfoButton helpId={`portal_deportista.tab_${tab.id}`} label={tab.label} size="xs" />
            </div>
          ))}
        </div>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCalculatorsOpen(true)}
            className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              isDark
                ? 'border-white/10 hover:border-white/25 text-slate-300'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 text-rose-500" />
            <span>Calculadoras 1RM / Zonas FC</span>
          </button>
          <HelpInfoButton helpId="salud.btn_calculadoras" label="Calculadoras 1RM / Zonas FC" size="xs" />
        </div>
      </div>

      {/* TAB 1: RESUMEN DE HOY */}
      {activeTab === 'resumen' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Main Column */}
          <div className="lg:col-span-8 space-y-5">
            {/* Today's Sessions & Completion Bar */}
            <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 space-y-4 ${surfaceCard}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-display font-bold">
                    Sesiones y Bloques de Hoy
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {completedToday} de {todayRoutines.length} completados · {completionPct}% de avance
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddTask((v) => !v)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar bloque</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('entrenamientos')}
                    className="text-xs font-medium text-rose-500 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Ver plan completo
                  </button>
                </div>
              </div>

              {/* Clean Progress Track */}
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>

              {showAddTask && (
                <form onSubmit={handleAddPersonalTask} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Ej. 15 min movilidad de tobillo o rodillo..."
                      className={`flex-1 px-3 py-2 rounded-lg border text-xs outline-none focus:border-rose-500 transition-colors ${subtleSurface}`}
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
                    >
                      Agregar
                    </button>
                  </div>
                  <MediaAttachmentUploader
                    compact
                    isDark={isDark}
                    label="Adjuntar Foto, Video o GIF al bloque"
                    attachments={taskMedia}
                    onChange={setTaskMedia}
                  />
                </form>
              )}

              <div className="divide-y divide-slate-200 dark:divide-white/10">
                {todayRoutines.map((rt) => (
                  <div
                    key={rt.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => toggleRoutineDone(rt.id)}
                      className="flex-1 min-w-[240px] flex items-start gap-3 text-left cursor-pointer"
                    >
                      <CheckCircle2
                        className={`w-5 h-5 mt-0.5 shrink-0 transition-colors ${
                          rt.done ? 'text-emerald-500' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0 space-y-1">
                        <p
                          className={`text-sm font-medium ${
                            rt.done
                              ? 'line-through text-slate-400'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {rt.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {rt.detail} · <span className="font-mono tabular-nums">{rt.duration}</span> · RPE objetivo{' '}
                          <span className="font-mono tabular-nums">{rt.rpeTarget}/10</span>
                        </p>
                        <MediaAttachmentGallery entityId={rt.id} compact />
                      </div>
                    </button>

                    {/* Quick RPE feedback selector */}
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-slate-400 mr-1">RPE:</span>
                      {[5, 7, 9].map((rpeVal) => (
                        <button
                          key={rpeVal}
                          type="button"
                          onClick={() => setRoutineRpe(rt.id, rpeVal)}
                          className={`min-w-[32px] h-8 rounded-lg border font-mono tabular-nums cursor-pointer transition-colors ${
                            rt.rpeLogged === rpeVal
                              ? 'border-rose-500 bg-rose-600 text-white font-semibold'
                              : isDark
                              ? 'border-white/10 text-slate-400 hover:border-white/25'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {rpeVal}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Daily Wellness & Hydration Check-in */}
            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 space-y-4 ${surfaceCard}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-display font-bold flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-rose-500" />
                    <span>Check-in Wellness & Hidratación</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Reporta tu estado matutino al cuerpo técnico antes de la práctica.
                  </p>
                </div>
                <span className={`text-sm font-mono font-bold tabular-nums ${readinessLabel.colorClass}`}>
                  Readiness {readinessScore}% · {readinessLabel.text}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className={`p-3.5 rounded-xl border space-y-2 ${subtleSurface}`}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Moon className="w-3.5 h-3.5 text-sky-500" /> Calidad de Sueño
                    </span>
                    <span className="font-mono font-bold tabular-nums">{sleepScore}/10</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={sleepScore}
                    onChange={(e) => setSleepScore(Number(e.target.value))}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>

                <div className={`p-3.5 rounded-xl border space-y-2 ${subtleSurface}`}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Zap className="w-3.5 h-3.5 text-amber-500" /> Nivel de Energía
                    </span>
                    <span className="font-mono font-bold tabular-nums">{energyScore}/10</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={energyScore}
                    onChange={(e) => setEnergyScore(Number(e.target.value))}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>

                <div className={`p-3.5 rounded-xl border space-y-2 ${subtleSurface}`}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Activity className="w-3.5 h-3.5 text-rose-500" /> Dolor Muscular (1 bajo - 10 alto)
                    </span>
                    <span className="font-mono font-bold tabular-nums">{sorenessScore}/10</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={sorenessScore}
                    onChange={(e) => setSorenessScore(Number(e.target.value))}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>

                <div className={`p-3.5 rounded-xl border space-y-2 ${subtleSurface}`}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Sparkles className="w-3.5 h-3.5 text-violet-500" /> Estrés / Fatiga Mental
                    </span>
                    <span className="font-mono font-bold tabular-nums">{stressScore}/10</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={stressScore}
                    onChange={(e) => setStressScore(Number(e.target.value))}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Adjuntar Foto, Video o GIF de chequeo físico"
                attachments={wellnessMedia}
                onChange={setWellnessMedia}
              />

              {lastWellnessId && <MediaAttachmentGallery entityId={lastWellnessId} compact />}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Droplets className="w-4 h-4 text-sky-500" />
                    <span className="font-mono tabular-nums font-bold">{hydrationMl} ml</span>
                    <span className="text-slate-400">/ 3000 ml</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setHydrationMl((h) => Math.min(4000, h + 250))}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono cursor-pointer ${
                      isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    +250 ml
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSaveWellness}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors min-h-[38px]"
                >
                  {wellnessSaved ? 'Wellness registrado ✓' : 'Registrar Wellness de Hoy'}
                </button>
              </div>
            </div>
          </div>

          {/* Right / Secondary Column */}
          <div className="lg:col-span-4 space-y-5">
            {/* Digital Credential & Quick Scan */}
            <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 flex flex-col items-center text-center space-y-3.5 ${surfaceCard}`}>
              <div className="w-full flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">Credencial de Acceso</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                  Habilitada
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <QRCodeSVG value={qrValue} size={132} />
              </div>

              <div>
                <p className="font-display font-bold text-base">{displayName}</p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {athleteCode} · {activeInstitution.code}
                </p>
              </div>

              <div className="w-full grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={triggerSmartQR}
                  className="py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                >
                  Ampliar QR
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('lockers_accesos')}
                  className={`py-2 px-3 rounded-lg border font-medium cursor-pointer ${
                    isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Mi Locker #14
                </button>
              </div>
            </div>

            {/* Upcoming Schedule & Convocations */}
            <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-5 space-y-3 ${surfaceCard}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-display font-bold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-rose-500" />
                  <span>Próximas Convocatorias</span>
                </h3>
                <button
                  type="button"
                  onClick={() => navigateTo('convocatorias_citaciones')}
                  className="text-xs text-rose-500 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Ver todas
                </button>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                <span>Temporada: {mySeasonConvStats.totalConvocatorias} citaciones</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{mySeasonConvStats.titularCount} titular</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{mySeasonConvStats.suplenteCount} suplente</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{mySeasonConvStats.asistenciasCount} asistencias</span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-white/10">
                {openPlayerCallups.map(({ conv, entry }) => {
                  if (!entry) return null;
                  const selMeta = SELECTION_STATUS_META[entry.selectionStatus];
                  const rsvpMeta = RSVP_STATUS_META[entry.rsvpStatus];
                  return (
                    <div key={conv.id} className="py-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold">
                          📢 {entry.selectionStatus === 'no_convocado' ? 'Lista publicada' : 'Fuiste convocado'}
                        </p>
                        <span className="text-[11px] font-semibold">
                          {selMeta.dot} {selMeta.short}
                        </span>
                      </div>
                      <p className="font-semibold">
                        {conv.eventType}: {conv.localTeam} vs. {conv.visitorTeam}
                      </p>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 tabular-nums">
                        <p>
                          Fecha: {conv.dateLabel || formatSpanishDateLabel(conv.dateISO)} · Presentación: {conv.presentationTime} hs
                        </p>
                        <p>
                          Lugar: {conv.venue} · Vestimenta: {conv.attire}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            void respondToConvocatoria(conv.id, {
                              personId: entry.personId,
                              playerName: entry.name,
                              status: 'confirmado',
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                            entry.rsvpStatus === 'confirmado'
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : isDark
                              ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/50'
                              : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                          }`}
                        >
                          ✅ CONFIRMAR
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void respondToConvocatoria(conv.id, {
                              personId: entry.personId,
                              playerName: entry.name,
                              status: 'no_asiste',
                              reason: 'Aviso desde Portal del Deportista',
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                            entry.rsvpStatus === 'no_asiste'
                              ? 'bg-rose-600 border-rose-500 text-white'
                              : isDark
                              ? 'border-rose-500/40 text-rose-300 hover:bg-rose-950/50'
                              : 'border-rose-300 text-rose-800 hover:bg-rose-50'
                          }`}
                        >
                          ❌ NO PUEDO ASISTIR
                        </button>
                        {entry.rsvpStatus !== 'pendiente' && (
                          <button
                            type="button"
                            onClick={() =>
                              void respondToConvocatoria(conv.id, {
                                personId: entry.personId,
                                playerName: entry.name,
                                status: 'pendiente',
                                reason: '',
                              })
                            }
                            className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                              isDark
                                ? 'border-white/15 text-slate-300 hover:bg-white/10'
                                : 'border-slate-300 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            Eliminar respuesta
                          </button>
                        )}
                        <span className="text-[11px] text-slate-400 ml-auto">
                          {rsvpMeta.icon} {rsvpMeta.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {upcomingEvents.slice(0, 2).map((ev) => {
                  const confirmed = confirmedAgendaIds.includes(ev.id);
                  return (
                    <div key={ev.id} className="py-3 space-y-1.5 text-xs">
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {ev.when}
                      </p>
                      <p className="font-semibold">{ev.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">{ev.place}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmedAgendaIds((prev) =>
                              prev.includes(ev.id) ? prev : [...prev, ev.id]
                            )
                          }
                          className={`px-2.5 py-1 rounded-md border font-medium cursor-pointer ${
                            confirmed
                              ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                              : isDark
                              ? 'border-white/15 hover:bg-white/5'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {confirmed ? 'Asistencia confirmada ✓' : 'Confirmar asistencia'}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTo(ev.mod)}
                          className="text-rose-500 hover:underline cursor-pointer"
                        >
                          Detalle
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Area Links */}
            <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`p-4 divide-y divide-slate-200 dark:divide-white/10 text-xs ${surfaceCard}`}>
              {[
                { label: 'Ficha Médica & Apto', sub: 'Consultar documentación médica', mod: 'ficha_medica', icon: HeartPulse, color: 'text-emerald-500' },
                { label: 'Plan de Nutrición', sub: 'Seguimiento nutricional e hidratación', mod: 'nutricion', icon: Droplets, color: 'text-sky-500' },
                { label: 'Objetivos & Progreso 360°', sub: 'Evaluaciones y metas registradas', mod: 'progreso_360', icon: Target, color: 'text-amber-500' },
                { label: 'Mis Cuotas & Comprobantes', sub: `Estado: ${user?.feeStatus ?? 'Sin datos'}`, mod: 'finanzas', icon: CreditCard, color: 'text-rose-500' },
              ].map((link) => {
                const IconComp = link.icon;
                return (
                  <button
                    key={link.mod}
                    type="button"
                    onClick={() => navigateTo(link.mod)}
                    className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-80 transition-opacity"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <IconComp className={`w-4 h-4 shrink-0 ${link.color}`} />
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{link.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{link.sub}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* VideoLab PRO · Clips & Playlists Autorizados */}
            <div className={`p-4 space-y-3 text-xs ${surfaceCard}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-sky-400 shrink-0" />
                  <h4 className="font-bold tracking-tight">VideoLab PRO · Material Autorizado</h4>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigateWithContext({
                      targetModuleId: 'videolab',
                      athleteId: myPersonRecord?.id || user?.uid,
                      section: 'playlists',
                    })
                  }
                  className="text-[11px] font-semibold text-sky-400 hover:underline cursor-pointer"
                >
                  Abrir Estudio
                </button>
              </div>

              {authorizedVideoLab.playlists.length === 0 && authorizedVideoLab.clips.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  Aún no hay playlists ni clips compartidos específicamente para tu perfil.
                </p>
              ) : (
                <div className="space-y-2">
                  {authorizedVideoLab.playlists.slice(0, 2).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() =>
                        navigateWithContext({
                          targetModuleId: 'videolab',
                          section: 'playlists',
                        })
                      }
                      className={`w-full p-2.5 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isDark
                          ? 'border-white/10 bg-white/[0.02] hover:bg-white/[0.06]'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{pl.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          Playlist · {pl.clipIds.length} clips
                        </p>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                  {authorizedVideoLab.clips.slice(0, 3).map((clip) => (
                    <button
                      key={clip.id}
                      type="button"
                      onClick={() =>
                        navigateWithContext({
                          targetModuleId: 'videolab',
                          videoId: clip.videoId,
                          clipId: clip.id,
                          athleteId: myPersonRecord?.id || user?.uid,
                          section: 'reproductor',
                        })
                      }
                      className={`w-full p-2.5 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isDark
                          ? 'border-white/10 bg-white/[0.02] hover:bg-white/[0.06]'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{clip.title}</p>
                        <p className="text-[11px] font-mono text-slate-400 truncate">
                          {formatTimecode(clip.startSec)} – {formatTimecode(clip.endSec)}
                        </p>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLAN SEMANAL & CARGAS */}
      {activeTab === 'rutinas' && (
        <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 space-y-5 ${surfaceCard}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-display font-bold flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-rose-500" />
                <span>Microciclo Semanal Asignado</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Selecciona un día para consultar tus bloques de trabajo o marcar cumplimiento.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTo('ejercicios')}
                className={`px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                Biblioteca de Ejercicios
              </button>
              <button
                type="button"
                onClick={() => setShowAddTask((v) => !v)}
                className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
              >
                + Bloque Extra
              </button>
            </div>
          </div>

          {/* Horizontal Touch-Friendly Day Scroller */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const).map((day) => {
              const countForDay = routines.filter((r) => r.day === day).length;
              const doneForDay = routines.filter((r) => r.day === day && r.done).length;
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors shrink-0 min-h-[44px] flex items-center gap-2 ${
                    active
                      ? 'border-rose-500 bg-rose-600 text-white font-semibold'
                      : isDark
                      ? 'border-white/10 bg-[#0B0E14] text-slate-300 hover:border-white/25'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{day}</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-80">
                    {doneForDay}/{countForDay}
                  </span>
                </button>
              );
            })}
          </div>

          {showAddTask && (
            <form onSubmit={handleAddPersonalTask} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder={`Nuevo bloque para ${selectedDay}...`}
                  className={`flex-1 px-3 py-2 rounded-lg border text-xs outline-none focus:border-rose-500 transition-colors ${subtleSurface}`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
                >
                  Guardar
                </button>
              </div>
              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Adjuntar Foto, Video o GIF al bloque"
                attachments={taskMedia}
                onChange={setTaskMedia}
              />
            </form>
          )}

          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {dayFilteredRoutines.map((rt) => (
              <div key={rt.id} className="py-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleRoutineDone(rt.id)}
                  className="flex-1 min-w-[240px] flex items-start gap-3 text-left cursor-pointer"
                >
                  <CheckCircle2
                    className={`w-5 h-5 mt-0.5 shrink-0 ${
                      rt.done ? 'text-emerald-500' : 'text-slate-400'
                    }`}
                  />
                  <div className="space-y-1">
                    <p className={`text-sm font-semibold ${rt.done ? 'line-through text-slate-400' : ''}`}>
                      {rt.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {rt.detail} · <span className="font-mono tabular-nums">{rt.duration}</span> · RPE objetivo{' '}
                      <span className="font-mono tabular-nums">{rt.rpeTarget}/10</span>
                    </p>
                    <MediaAttachmentGallery entityId={rt.id} compact />
                  </div>
                </button>

                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {rt.done ? `Completado · RPE ${rt.rpeLogged ?? rt.rpeTarget}/10` : 'Pendiente'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: EVOLUCIÓN & MARCAS */}
      {activeTab === 'metricas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-7 p-5 space-y-4 ${surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold">Curva de Progresión (6 Semanas)</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Seguimiento de carga semanal y capacidad aeróbica VO2máx.
                </p>
              </div>
              <div
                className={`flex items-center p-0.5 rounded-lg border text-xs ${
                  isDark ? 'bg-[#0B0E14] border-white/10' : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setMetricChartMode('carga')}
                  className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                    metricChartMode === 'carga'
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Carga (UA)
                </button>
                <button
                  type="button"
                  onClick={() => setMetricChartMode('vo2')}
                  className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                    metricChartMode === 'vo2'
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  VO2máx
                </button>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={PERFORMANCE_SERIES}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'} />
                  <XAxis dataKey="week" stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                  <YAxis stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={metricChartMode}
                    name={metricChartMode === 'carga' ? 'Carga Semanal (UA)' : 'VO2máx (ml/kg/min)'}
                    stroke="#C83246"
                    fill="#C83246"
                    fillOpacity={0.18}
                    strokeWidth={2.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`lg:col-span-5 p-5 space-y-4 ${surfaceCard}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-bold flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Marcas Personales & Metas</span>
              </h2>
              <button
                type="button"
                onClick={() => navigateTo('progreso_360')}
                className="text-xs text-rose-500 hover:underline cursor-pointer"
              >
                Progreso 360°
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10 text-xs">
              {PERSONAL_RECORDS.map((rec) => (
                <div key={rec.metric} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{rec.metric}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Meta: {rec.target}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold tabular-nums text-sm">{rec.current}</p>
                    <p className="text-[11px] font-mono tabular-nums text-emerald-500">{rec.delta}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CARNET & DOCUMENTOS */}
      {activeTab === 'credencial' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-5 p-6 space-y-4 ${surfaceCard}`}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-mono text-rose-500">CARNET FEDERADO DIGITAL</p>
              <span className="text-xs font-semibold text-emerald-500 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" /> Vigente
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 shrink-0">
                <QRCodeSVG value={qrValue} size={108} />
              </div>
              <div className="space-y-1 text-xs min-w-0">
                <p className="text-base font-display font-bold truncate">{displayName}</p>
                <p className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">{athleteCode}</p>
                <p className="text-slate-500 dark:text-slate-400">{activeInstitution.name}</p>
                <p className="text-slate-500 dark:text-slate-400">Rol: {effectiveRole}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-white/10 text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Cuota Social</p>
                <p className="font-semibold text-emerald-500 mt-0.5">{user?.feeStatus ?? 'Sin datos'}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Apto Médico</p>
                <p className="font-semibold font-mono tabular-nums mt-0.5">—</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Grupo Sanguíneo</p>
                <p className="font-semibold font-mono mt-0.5">—</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Nivel Rewards</p>
                <p className="font-semibold flex items-center gap-1 mt-0.5">
                  <Award className="w-3.5 h-3.5 text-amber-500" /> Base
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={triggerSmartQR}
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
            >
              Presentar Carnet en Molinete / Cancha
            </button>
          </div>

          <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`lg:col-span-7 p-6 space-y-4 ${surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-rose-500" />
                  <span>Documentación & Deslindes</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Estado de tus certificados médicos, autorizaciones y firma digital.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSignaturePadOpen(true)}
                className="px-3.5 py-2 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer hover:bg-rose-500/10 transition-colors"
              >
                {lastSignatureDataUrl ? 'Actualizar Firma Digital' : 'Firmar Deslinde'}
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10 text-xs">
              {[
                { name: 'Certificado de Aptitud Física', status: 'Sin archivo cargado', mod: 'ficha_medica' },
                { name: 'Autorización de Uso de Imagen y Viajes', status: lastSignatureDataUrl ? 'Firmado digitalmente ✓' : 'Pendiente de firma', mod: 'documentos' },
                { name: 'Cobertura Seguro Deportivo & ART', status: 'Sin cobertura registrada', mod: 'seguros_cumplimiento' },
                { name: 'Control Anti-Dopaje / Clean Sport', status: 'Sin registros', mod: 'antidopaje' },
              ].map((docItem) => (
                <div key={docItem.name} className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{docItem.name}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">{docItem.status}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo(docItem.mod)}
                    className="text-rose-500 font-medium hover:underline cursor-pointer shrink-0"
                  >
                    Ver
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'seguimiento_ax03' && (
        <Stage3CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-03-011',
            'AX-03-020',
            'AX-03-038',
            'AX-03-039',
            'AX-03-061',
            'AX-03-068',
            'AX-03-097',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Mis Objetivos Técnicos, Devoluciones y Encuesta Post-Sesión"
          subtitle="Consultá tus metas individuales, acuerdos de mejora y registrá tu percepción de la sesión (solo tus registros habilitados)."
        />
      )}

      {activeTab === 'pf_ax04' && (
        <Stage4CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-04-005',
            'AX-04-039',
            'AX-04-041',
            'AX-04-079',
            'AX-04-082',
            'AX-04-088',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Mi Preparación Física, Movilidad y Devoluciones"
          subtitle="Consultá tu fuerza unilateral, simetría LSI, mapa de movilidad y devolución individual habilitada por tu Preparador Físico."
        />
      )}

      {activeTab === 'kine_ax05' && (
        <Stage5CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-05-005',
            'AX-05-024',
            'AX-05-030',
            'AX-05-031',
            'AX-05-033',
            'AX-05-038',
            'AX-05-039',
            'AX-05-063',
            'AX-05-066',
            'AX-05-069',
            'AX-05-076',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Mi Plan Domiciliario, Diario de Síntomas y Kinesiología"
          subtitle="Consultá tus ejercicios domiciliarios, resumen entregado, recordatorios y registrá tu diario de dolor/rigidez y tolerancia entre sesiones."
        />
      )}

      {activeTab === 'nutri_ax06' && (
        <Stage6CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-06-022',
            'AX-06-025',
            'AX-06-043',
            'AX-06-045',
            'AX-06-051',
            'AX-06-052',
            'AX-06-053',
            'AX-06-054',
            'AX-06-055',
            'AX-06-056',
            'AX-06-057',
            'AX-06-071',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Mi Plan Alimentario, Diario e Hidratación"
          subtitle="Consultá tu plan validado con fuentes y equivalencias, recordatorios de hidratación y registrá tu diario de comidas, sed y adherencia."
        />
      )}

      {activeTab === 'cocina_ax07' && (
        <Stage7CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-07-061',
            'AX-07-067',
            'AX-07-070',
            'AX-07-081',
            'AX-07-082',
            'AX-07-083',
            'AX-07-097',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Mi Comedor, Reservas, Preferencias y Educación Culinaria"
          subtitle="Reservá turno en comedor, calificá platos del menú semanal, declarà preferencias y accedé a recetas saludables prácticas."
        />
      )}

      {activeTab === 'pt_ax09' && (
        <Stage9CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-09-009',
            'AX-09-020',
            'AX-09-048',
            'AX-09-061',
            'AX-09-062',
            'AX-09-063',
            'AX-09-065',
            'AX-09-066',
            'AX-09-067',
            'AX-09-081',
            'AX-09-082',
            'AX-09-083',
            'AX-09-086',
            'AX-09-088',
            'AX-09-090',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Mi Entrenamiento Personal, Check-In Remoto y Guías Prácticas"
          subtitle="Consultá tu rutina personalizada, registrá tus entrenamientos remotos y hábitos diarios, enviá videos técnicos HTTPS y respondé encuestas de satisfacción."
        />
      )}

      {activeTab === 'clases_ax10' && (
        <Stage10CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-10-010',
            'AX-10-014',
            'AX-10-016',
            'AX-10-020',
            'AX-10-028',
            'AX-10-063',
            'AX-10-064',
            'AX-10-065',
            'AX-10-068',
            'AX-10-069',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Mis Clases Grupales: Pilates, Yoga, Ciclismo Indoor, Funcional y Ritmos"
          subtitle="Guía de primera clase, constancia de asistencia, preferencias de horario/intensidad, diario de práctica consciente y alternativas ante cupo lleno."
        />
      )}
    </div>
  );
};
