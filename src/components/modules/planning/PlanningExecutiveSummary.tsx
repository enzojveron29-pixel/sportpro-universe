import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  Flag,
  Layers,
  Plus,
  Target,
  TrendingUp,
  Trophy,
  Users,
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
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  WEEK_DAYS_SHORT,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import {
  MacrocyclePlan,
  MesocycleBlock,
  PlannedSession,
  PlanningProStoreState,
  PlanningStoreState,
  TrainingPlan,
  addDaysISO,
  getMondayISO,
} from '../../../lib/planningUtils';
import {
  ComputedPlanningAlert,
  PlanningCompetitionEvent,
  PlanningEvaluationLink,
  PlanningObjective,
  computeEffectivePlanStatus,
} from '../../../lib/planningV3Store';
import {
  IntegratedExternalCompetition,
  IntegratedPersonRecord,
} from '../../../lib/planningIntegration';

interface PlanningExecutiveSummaryProps {
  isDark: boolean;
  todayISO: string;
  store: PlanningStoreState;
  proStore: PlanningProStoreState;
  activePlan: TrainingPlan | null;
  objectives: PlanningObjective[];
  competitions: PlanningCompetitionEvent[];
  externalCompetitions: IntegratedExternalCompetition[];
  evaluationLinks: PlanningEvaluationLink[];
  alerts: ComputedPlanningAlert[];
  roster: IntegratedPersonRecord[];
  disciplines: DisciplineRecord[];
  allCategories: CategoryDivisionRecord[];
  onSelectPlan: (planId: string) => void;
  onSelectSession: (sessionId: string) => void;
  onNavigateSection: (section: string) => void;
  onOpenWizard: () => void;
  onQuickCreateSession: (dateISO?: string) => void;
  onDuplicatePlan: (planId: string) => void;
  onOpenExportModal: () => void;
  onResolveAlert: (alertKey: string) => void;
}

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function buildMonthGrid(year: number, monthIndex: number): Array<{ dateISO: string; dayNum: number; inMonth: boolean }> {
  const firstDay = new Date(year, monthIndex, 1);
  const startDow = firstDay.getDay(); // 0=Sun..6=Sat
  const offset = startDow === 0 ? -6 : 1 - startDow;
  const cells: Array<{ dateISO: string; dayNum: number; inMonth: boolean }> = [];
  for (let i = 0; i < 35; i++) {
    const d = new Date(year, monthIndex, 1 + offset + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    cells.push({
      dateISO: iso,
      dayNum: d.getDate(),
      inMonth: d.getMonth() === monthIndex,
    });
  }
  return cells;
}

export const PlanningExecutiveSummary: React.FC<PlanningExecutiveSummaryProps> = ({
  isDark,
  todayISO,
  store,
  proStore,
  activePlan,
  objectives,
  competitions,
  externalCompetitions,
  evaluationLinks,
  alerts,
  roster,
  allCategories,
  onSelectPlan,
  onSelectSession,
  onNavigateSection,
  onOpenWizard,
  onQuickCreateSession,
  onDuplicatePlan,
  onOpenExportModal,
  onResolveAlert,
}) => {
  const [calMode, setCalMode] = useState<'Día' | 'Semana' | 'Mes' | 'Año'>('Mes');
  const [calCursor, setCalCursor] = useState(() => {
    const d = new Date(`${todayISO}T12:00:00`);
    return { year: d.getFullYear(), month: d.getMonth(), dateISO: todayISO };
  });
  const [detailTab, setDetailTab] = useState<'periodizacion' | 'objetivos' | 'sesiones' | 'deportistas' | 'estadisticas'>('periodizacion');
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const subSurfaceCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.07]'
    : 'bg-slate-50/80 border-slate-200/70';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  // Real Status Breakdown
  const planStatusCounts = useMemo(() => {
    let activas = 0;
    let pendientes = 0;
    let finalizadas = 0;
    let archivadas = 0;
    proStore.plans.forEach((p) => {
      const eff = computeEffectivePlanStatus(p, todayISO);
      if (eff === 'Activa') activas += 1;
      else if (eff === 'Finalizada') finalizadas += 1;
      else if (eff === 'Archivada') archivadas += 1;
      else pendientes += 1; // Borrador / Pendiente
    });
    return { activas, pendientes, finalizadas, archivadas, total: proStore.plans.length };
  }, [proStore.plans, todayISO]);

  // Distinct athletes included across plans & assignments
  const includedAthletesCount = useMemo(() => {
    const idSet = new Set<string>();
    proStore.plans.forEach((p) => {
      (p.assignedAthleteIds || []).forEach((id) => idSet.add(id));
      roster
        .filter((r) => r.category && r.category.toLowerCase() === (p.categoryName || '').toLowerCase())
        .forEach((r) => idSet.add(r.id));
    });
    proStore.assignments.forEach((a) => {
      if (a.targetType === 'Deportista') idSet.add(a.targetId);
    });
    return idSet.size;
  }, [proStore.plans, proStore.assignments, roster]);

  // Objective compliance %
  const objectiveStats = useMemo(() => {
    if (objectives.length === 0) return { pct: 0, completed: 0, total: 0 };
    const completed = objectives.filter((o) => o.status === 'Cumplido').length;
    const avgPct = Math.round(
      objectives.reduce((acc, o) => acc + (o.status === 'Cumplido' ? 100 : o.progressPct || 0), 0) /
        objectives.length
    );
    return { pct: avgPct, completed, total: objectives.length };
  }, [objectives]);

  // Adherence / Evolution %
  const evolutionPct = useMemo(() => {
    const nonRest = store.sessions.filter((s) => !s.isRestDay);
    if (nonRest.length === 0 && proStore.executions.length === 0) return null;
    if (proStore.executions.length > 0) {
      const done = proStore.executions.filter((e) => e.status === 'Completada').length;
      return Math.round((done / proStore.executions.length) * 100);
    }
    const completedSes = nonRest.filter((s) => s.status === 'Completada').length;
    return Math.round((completedSes / nonRest.length) * 100);
  }, [store.sessions, proStore.executions]);

  // Weekly Load Chart (Mon-Sun)
  const weeklyLoadData = useMemo(() => {
    const monday = getMondayISO(new Date(`${todayISO}T12:00:00`));
    return WEEK_DAYS_SHORT.map((day, idx) => {
      const dt = addDaysISO(monday, idx);
      const daySessions = store.sessions.filter((s) => !s.isRestDay && s.dateISO === dt);
      const planned = daySessions.reduce((acc, s) => acc + (s.loadAu || 0), 0);
      const dayExecs = proStore.executions.filter((e) => e.dateISO === dt);
      const realized = dayExecs.reduce((acc, e) => acc + (e.actualLoadAu || 0), 0);
      return {
        day,
        dateISO: dt,
        planificada: planned,
        realizada: realized,
      };
    });
  }, [store.sessions, proStore.executions, todayISO]);

  // Upcoming Events (real sessions + competitions + pending evaluations)
  const upcomingEvents = useMemo(() => {
    const list: Array<{
      id: string;
      kind: 'Competencia' | 'Entrenamiento' | 'Evaluación' | 'Concentración' | 'Partido';
      title: string;
      dateISO: string;
      timeLabel: string;
      onClick: () => void;
    }> = [];

    competitions
      .filter((c) => c.dateISO >= todayISO)
      .forEach((c) => {
        list.push({
          id: `comp_${c.id}`,
          kind: c.kind === 'Concentración' ? 'Concentración' : c.kind === 'Partido' ? 'Partido' : 'Competencia',
          title: c.title,
          dateISO: c.dateISO,
          timeLabel: c.timeRange || 'Todo el día',
          onClick: () => onNavigateSection('competencias'),
        });
      });

    externalCompetitions
      .filter((c) => c.dateISO >= todayISO)
      .forEach((c) => {
        list.push({
          id: c.id,
          kind: c.kind === 'Partido' ? 'Partido' : 'Competencia',
          title: c.title,
          dateISO: c.dateISO,
          timeLabel: c.venue,
          onClick: () => onNavigateSection('competencias'),
        });
      });

    store.sessions
      .filter((s) => !s.isRestDay && s.dateISO >= todayISO)
      .forEach((s) => {
        list.push({
          id: `ses_${s.id}`,
          kind: s.eventKind === 'Evaluación' ? 'Evaluación' : s.eventKind === 'Partido' ? 'Partido' : s.eventKind === 'Competencia' ? 'Competencia' : 'Entrenamiento',
          title: s.title,
          dateISO: s.dateISO,
          timeLabel: s.timeRange || 'Horario a definir',
          onClick: () => {
            onSelectSession(s.id);
            onNavigateSection('sesiones');
          },
        });
      });

    evaluationLinks
      .filter((e) => e.status === 'Pendiente' && e.scheduledDateISO >= todayISO)
      .forEach((e) => {
        list.push({
          id: `ev_${e.id}`,
          kind: 'Evaluación',
          title: `${e.testName} · ${e.athleteName}`,
          dateISO: e.scheduledDateISO,
          timeLabel: e.battery,
          onClick: () => onNavigateSection('deportistas'),
        });
      });

    return list.sort((a, b) => a.dateISO.localeCompare(b.dateISO)).slice(0, 5);
  }, [competitions, externalCompetitions, store.sessions, evaluationLinks, todayISO, onNavigateSection, onSelectSession]);

  // Calendar events map by dateISO
  const calendarEventsByDate = useMemo(() => {
    const map = new Map<
      string,
      Array<{ id: string; label: string; kind: 'entrenamiento' | 'evaluacion' | 'competencia' | 'partido' | 'concentracion'; onClick: () => void }>
    >();
    const pushItem = (
      dateISO: string,
      item: { id: string; label: string; kind: 'entrenamiento' | 'evaluacion' | 'competencia' | 'partido' | 'concentracion'; onClick: () => void }
    ) => {
      const arr = map.get(dateISO) || [];
      arr.push(item);
      map.set(dateISO, arr);
    };

    store.sessions.forEach((s) => {
      const kind = s.eventKind === 'Evaluación'
        ? 'evaluacion'
        : s.eventKind === 'Competencia'
        ? 'competencia'
        : s.eventKind === 'Partido'
        ? 'partido'
        : s.eventKind === 'Concentración'
        ? 'concentracion'
        : 'entrenamiento';
      pushItem(s.dateISO, {
        id: s.id,
        label: s.isRestDay ? 'Descanso' : s.title,
        kind,
        onClick: () => {
          onSelectSession(s.id);
          onNavigateSection('sesiones');
        },
      });
    });

    competitions.forEach((c) => {
      pushItem(c.dateISO, {
        id: c.id,
        label: c.title,
        kind: c.kind === 'Concentración' ? 'concentracion' : c.kind === 'Partido' ? 'partido' : 'competencia',
        onClick: () => onNavigateSection('competencias'),
      });
    });

    evaluationLinks.forEach((ev) => {
      pushItem(ev.scheduledDateISO, {
        id: ev.id,
        label: `Eval: ${ev.testName}`,
        kind: 'evaluacion',
        onClick: () => onNavigateSection('deportistas'),
      });
    });

    return map;
  }, [store.sessions, competitions, evaluationLinks, onNavigateSection, onSelectSession]);

  const monthCells = useMemo(
    () => buildMonthGrid(calCursor.year, calCursor.month),
    [calCursor.year, calCursor.month]
  );

  // Selected plan details
  const selectedPlanMacro: MacrocyclePlan | null = useMemo(() => {
    if (!activePlan) return store.macrocycles[0] || null;
    return store.macrocycles.find((m) => m.id === activePlan.macrocycleId) || store.macrocycles[0] || null;
  }, [activePlan, store.macrocycles]);

  const selectedPlanMesos: MesocycleBlock[] = useMemo(() => {
    if (!selectedPlanMacro) return store.mesocycles.slice(0, 4);
    return store.mesocycles.filter((m) => m.macrocycleId === selectedPlanMacro.id).slice(0, 4);
  }, [selectedPlanMacro, store.mesocycles]);

  const selectedPlanSessions: PlannedSession[] = useMemo(() => {
    if (!activePlan) return store.sessions;
    const byPlan = store.sessions.filter((s) => s.planId === activePlan.id);
    return byPlan.length > 0 ? byPlan : store.sessions.filter((s) => s.categoryId === activePlan.categoryId);
  }, [activePlan, store.sessions]);

  const selectedPlanObjectives = useMemo(() => {
    if (!activePlan) return objectives;
    return objectives.filter((o) => o.planId === activePlan.id);
  }, [activePlan, objectives]);

  const selectedPlanMetrics = useMemo(() => {
    const plannedHours = Math.round(
      (selectedPlanSessions.reduce((a, s) => a + (s.durationMin || 0), 0) / 60) * 10
    ) / 10;
    const completedExecs = proStore.executions.filter(
      (e) => !activePlan || e.planId === activePlan.id
    );
    const realizedHours = Math.round(
      (completedExecs.reduce((a, e) => a + (e.actualDurationMin || 0), 0) / 60) * 10
    ) / 10;
    const pctHours = plannedHours > 0 ? Math.min(100, Math.round((realizedHours / plannedHours) * 100)) : 0;
    const objComp =
      selectedPlanObjectives.length > 0
        ? Math.round(
            selectedPlanObjectives.reduce((a, o) => a + (o.status === 'Cumplido' ? 100 : o.progressPct || 0), 0) /
              selectedPlanObjectives.length
          )
        : 0;
    const athletesInPlan = activePlan
      ? Math.max(
          activePlan.assignedAthleteIds?.length || 0,
          roster.filter((r) => r.category.toLowerCase() === (activePlan.categoryName || '').toLowerCase()).length
        )
      : roster.length;
    return { plannedHours, realizedHours, pctHours, objComp, athletesInPlan };
  }, [selectedPlanSessions, proStore.executions, activePlan, selectedPlanObjectives, roster]);

  // SVG Donut ring geometry
  const donutSegments = useMemo(() => {
    const { activas, pendientes, finalizadas, archivadas, total } = planStatusCounts;
    if (total === 0) return [];
    const r = 44;
    const c = 2 * Math.PI * r;
    const entries = [
      { key: 'activas', value: activas, color: '#2563EB' },
      { key: 'pendientes', value: pendientes, color: '#F59E0B' },
      { key: 'finalizadas', value: finalizadas, color: '#10B981' },
      { key: 'archivadas', value: archivadas, color: '#94A3B8' },
    ];
    let accOffset = 0;
    return entries
      .filter((e) => e.value > 0)
      .map((e) => {
        const len = (e.value / total) * c;
        const seg = { ...e, dashArray: `${Math.max(4, len - 3)} ${c}`, dashOffset: -accOffset };
        accOffset += len;
        return seg;
      });
  }, [planStatusCounts]);

  const activeAlertsList = alerts.filter((a) => !a.resolved);

  const shiftMonth = (delta: number) => {
    const d = new Date(calCursor.year, calCursor.month + delta, 1);
    setCalCursor({
      year: d.getFullYear(),
      month: d.getMonth(),
      dateISO: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`,
    });
  };

  const chipStyle = (kind: 'entrenamiento' | 'evaluacion' | 'competencia' | 'partido' | 'concentracion') => {
    if (kind === 'competencia') return 'bg-gradient-to-r from-rose-500 to-rose-400 text-white';
    if (kind === 'partido') return 'bg-gradient-to-r from-blue-600 to-blue-500 text-white';
    if (kind === 'evaluacion') return 'bg-gradient-to-r from-cyan-600 to-sky-500 text-white';
    if (kind === 'concentracion') return 'bg-gradient-to-r from-violet-500 to-purple-400 text-white';
    return 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-white';
  };

  return (
    <div className="space-y-4">
      {/* Row 1: 5 KPI Cards matching screenshot layout */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => onNavigateSection('planificaciones')}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition hover:border-blue-500/40 ${surfaceCls}`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Calendar className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-2xl font-extrabold tabular-nums leading-none">
              {planStatusCounts.activas}
            </p>
            <p className={`mt-1 truncate text-xs font-medium ${mutedCls}`}>Planificaciones Activas</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('deportistas')}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition hover:border-emerald-500/40 ${surfaceCls}`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-2xl font-extrabold tabular-nums leading-none">
              {includedAthletesCount || roster.length}
            </p>
            <p className={`mt-1 truncate text-xs font-medium ${mutedCls}`}>Deportistas Incluidos</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('sesiones')}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition hover:border-violet-500/40 ${surfaceCls}`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500 text-white">
            <Trophy className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-2xl font-extrabold tabular-nums leading-none">
              {store.sessions.filter((s) => !s.isRestDay).length}
            </p>
            <p className={`mt-1 truncate text-xs font-medium ${mutedCls}`}>Entrenamientos Programados</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('objetivos_cargas')}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition hover:border-amber-500/40 ${surfaceCls}`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
            <Target className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-2xl font-extrabold tabular-nums leading-none">
              {objectiveStats.total > 0 ? `${objectiveStats.pct}%` : '—'}
            </p>
            <p className={`mt-1 truncate text-xs font-medium ${mutedCls}`}>Cumplimiento de Objetivos</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('objetivos_cargas')}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition hover:border-teal-500/40 ${surfaceCls}`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-2xl font-extrabold tabular-nums leading-none">
              {evolutionPct !== null ? `${evolutionPct}%` : '—'}
            </p>
            <p className={`mt-1 truncate text-xs font-medium ${mutedCls}`}>Adherencia / Evolución</p>
          </div>
        </button>
      </div>

      {/* Row 2: 4 Analytical & Action Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 1. Estado General (Donut) */}
        <div className={`rounded-2xl border p-4 lg:col-span-3 ${surfaceCls}`}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold">Estado General</h2>
            <button
              type="button"
              onClick={() => onNavigateSection('planificaciones')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Gestionar
            </button>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r="44"
                  fill="none"
                  stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}
                  strokeWidth="12"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.key}
                    cx="55"
                    cy="55"
                    r="44"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-xl font-extrabold tabular-nums">
                  {planStatusCounts.total}
                </span>
                <span className={`text-[11px] font-medium ${mutedCls}`}>Total</span>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                  Activas
                </span>
                <span className="font-bold tabular-nums">{planStatusCounts.activas}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  Pendientes
                </span>
                <span className="font-bold tabular-nums">{planStatusCounts.pendientes}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Finalizadas
                </span>
                <span className="font-bold tabular-nums">{planStatusCounts.finalizadas}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                  Archivadas
                </span>
                <span className="font-bold tabular-nums">{planStatusCounts.archivadas}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Carga de Entrenamiento (Line/Area Chart) */}
        <div className={`rounded-2xl border p-4 lg:col-span-4 ${surfaceCls}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold">Carga de Entrenamiento</h2>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400">
                <span className="h-2 w-2 rounded-full bg-blue-600" /> Planificada
              </span>
              <span className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Realizada
              </span>
            </div>
          </div>

          <div className="mt-2 h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyLoadData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="spLoadPlan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="spLoadReal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(255,255,255,0.06)' : '#E2E8F0'}
                />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: isDark ? '#94A3B8' : '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    fontSize: 11,
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="planificada"
                  name="Planificada (AU)"
                  stroke="#2563EB"
                  strokeWidth={2.2}
                  fill="url(#spLoadPlan)"
                />
                <Area
                  type="monotone"
                  dataKey="realizada"
                  name="Realizada (AU)"
                  stroke="#10B981"
                  strokeWidth={2.2}
                  fill="url(#spLoadReal)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Próximos Eventos */}
        <div className={`rounded-2xl border p-4 lg:col-span-2 ${surfaceCls}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold">Próximos Eventos</h2>
            <button
              type="button"
              onClick={() => onNavigateSection('calendario')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Ver todos <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {upcomingEvents.length === 0 ? (
              <div className={`rounded-xl border p-3 text-center text-xs ${subSurfaceCls} ${mutedCls}`}>
                No hay eventos próximos programados.
                <button
                  type="button"
                  onClick={() => onQuickCreateSession(todayISO)}
                  className="mt-2 block w-full rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  + Programar Sesión
                </button>
              </div>
            ) : (
              upcomingEvents.slice(0, 4).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={ev.onClick}
                  className={`flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition ${
                    isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      ev.kind === 'Competencia' || ev.kind === 'Partido'
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : ev.kind === 'Evaluación'
                        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                        : ev.kind === 'Concentración'
                        ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                        : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    {ev.kind === 'Competencia' || ev.kind === 'Partido' ? (
                      <Trophy className="h-4 w-4" />
                    ) : ev.kind === 'Evaluación' ? (
                      <ClipboardList className="h-4 w-4" />
                    ) : ev.kind === 'Concentración' ? (
                      <Users className="h-4 w-4" />
                    ) : (
                      <Dumbbell className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold">{ev.title}</p>
                    <p className={`truncate text-[11px] tabular-nums ${mutedCls}`}>
                      {ev.dateISO} · {ev.timeLabel}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* 4. Alertas y Tareas Pendientes (Cobalt Header Bar matching screenshot) */}
        <div className={`overflow-hidden rounded-2xl border lg:col-span-3 ${surfaceCls}`}>
          <div className="flex items-center justify-between bg-[#1D4ED8] px-4 py-2.5 text-white">
            <h2 className="font-display text-sm font-bold">Alertas y Tareas Pendientes</h2>
            <button
              type="button"
              onClick={() => onNavigateSection('informes')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-blue-100 hover:text-white"
            >
              Ver todas <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="divide-y divide-slate-200/70 p-2 dark:divide-white/[0.06]">
            {activeAlertsList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                <p className="mt-1.5 text-xs font-semibold">Sin alertas pendientes</p>
                <p className={`text-[11px] ${mutedCls}`}>Todas las tareas planificadas están al día.</p>
              </div>
            ) : (
              activeAlertsList.slice(0, 5).map((al) => (
                <div
                  key={al.key}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-xs transition ${
                    isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateSection(al.targetTab)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <AlertCircle
                      className={`h-4 w-4 shrink-0 ${
                        al.severity === 'critical'
                          ? 'text-rose-600'
                          : al.severity === 'warning'
                          ? 'text-amber-500'
                          : 'text-blue-500'
                      }`}
                    />
                    <span className="truncate font-semibold">{al.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveAlert(al.key)}
                    title="Marcar alerta como atendida"
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      isDark
                        ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                        : 'text-slate-500 hover:bg-slate-200/80 hover:text-slate-900'
                    }`}
                  >
                    Atender
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Calendario de Planificación (left) + Detalle de Planificación (right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Calendario de Planificación */}
        <div className={`rounded-2xl border p-4 lg:col-span-7 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold">Calendario de Planificación</h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className={`rounded-lg border p-1.5 ${
                    isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                  }`}
                  aria-label="Mes anterior"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[110px] text-center text-xs font-bold">
                  {MONTH_NAMES_ES[calCursor.month]} {calCursor.year}
                </span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className={`rounded-lg border p-1.5 ${
                    isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                  }`}
                  aria-label="Mes siguiente"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div
                className={`inline-flex rounded-xl border p-0.5 ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-100'
                }`}
              >
                {(['Día', 'Semana', 'Mes', 'Año'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setCalMode(m);
                      if (m !== 'Mes') onNavigateSection('calendario');
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                      calMode === m
                        ? 'bg-[#1D4ED8] text-white shadow-sm'
                        : isDark
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="grid grid-cols-7 border-b border-slate-200/80 pb-2 text-center text-xs font-bold dark:border-white/[0.08]">
                {WEEK_DAYS_SHORT.map((d) => (
                  <div key={d} className={mutedCls}>
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/70 border-b border-l border-r border-slate-200/70 dark:divide-white/[0.06] dark:border-white/[0.06]">
                {monthCells.map((cell) => {
                  const evs = calendarEventsByDate.get(cell.dateISO) || [];
                  const isToday = cell.dateISO === todayISO;
                  return (
                    <div
                      key={cell.dateISO}
                      onClick={() => onQuickCreateSession(cell.dateISO)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onQuickCreateSession(cell.dateISO);
                      }}
                      className={`min-h-[72px] p-1.5 text-left transition cursor-pointer ${
                        !cell.inMonth
                          ? isDark
                            ? 'bg-white/[0.01] text-slate-600'
                            : 'bg-slate-50/60 text-slate-400'
                          : isDark
                          ? 'hover:bg-white/[0.03]'
                          : 'hover:bg-blue-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                            isToday ? 'bg-[#1E3A8A] text-white' : ''
                          }`}
                        >
                          {cell.dayNum}
                        </span>
                      </div>
                      <div className="mt-1 space-y-1">
                        {evs.slice(0, 2).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              ev.onClick();
                            }}
                            className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold ${chipStyle(
                              ev.kind
                            )}`}
                          >
                            {ev.label}
                          </button>
                        ))}
                        {evs.length > 2 && (
                          <span className={`block text-[10px] font-semibold ${mutedCls}`}>
                            +{evs.length - 2} más
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Detalle de Planificación */}
        <div className={`flex flex-col justify-between rounded-2xl border p-4 lg:col-span-5 ${surfaceCls}`}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold">Detalle de Planificación</h2>
              <button
                type="button"
                onClick={() => onNavigateSection('planificaciones')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Ver detalle <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {!activePlan ? (
              <div className={`mt-6 rounded-2xl border p-6 text-center ${subSurfaceCls}`}>
                <Layers className="mx-auto h-8 w-8 text-blue-600" />
                <p className="mt-2 text-sm font-bold">Todavía no hay planificaciones creadas</p>
                <p className={`mt-1 text-xs ${mutedCls}`}>
                  Creá tu primera planificación anual, por categoría o desde plantilla para comenzar.
                </p>
                <button
                  type="button"
                  onClick={onOpenWizard}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Nueva Planificación
                </button>
              </div>
            ) : (
              <>
                {/* Selected Plan Card Header */}
                <div className={`mt-3 flex items-start justify-between gap-3 rounded-xl border p-3 ${subSurfaceCls}`}>
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1D4ED8] text-white">
                      <Activity className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <select
                          value={activePlan.id}
                          onChange={(e) => onSelectPlan(e.target.value)}
                          aria-label="Seleccionar planificación activa"
                          className={`max-w-[230px] truncate bg-transparent font-display text-sm font-extrabold focus:outline-none ${
                            isDark ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {proStore.plans.map((p) => (
                            <option key={p.id} value={p.id} className={isDark ? 'bg-[#121722]' : 'bg-white'}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className={`mt-0.5 truncate text-xs ${mutedCls}`}>
                        Categoría: {resolveCanonicalCategoryName(activePlan.categoryId, activePlan.categoryName, allCategories).name} · Equipo: {activePlan.groupName}
                      </p>
                      <p className={`truncate text-xs ${mutedCls}`}>
                        Entrenador: {activePlan.headCoach || 'Sin asignar'} · PF: {activePlan.fitnessCoach || 'Sin asignar'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold ${
                      computeEffectivePlanStatus(activePlan, todayISO) === 'Activa'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : computeEffectivePlanStatus(activePlan, todayISO) === 'Finalizada'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {computeEffectivePlanStatus(activePlan, todayISO)}
                  </span>
                </div>

                {/* Sub-tabs inside Detail Card */}
                <div className="mt-3 flex flex-wrap gap-3 border-b border-slate-200/80 pb-2 text-xs font-semibold dark:border-white/[0.08]">
                  {(
                    [
                      { id: 'periodizacion', label: 'Periodización' },
                      { id: 'objetivos', label: 'Objetivos' },
                      { id: 'sesiones', label: 'Sesiones' },
                      { id: 'deportistas', label: 'Deportistas' },
                      { id: 'estadisticas', label: 'Estadísticas' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDetailTab(t.id)}
                      className={`pb-1 transition whitespace-nowrap ${
                        detailTab === t.id
                          ? 'border-b-2 border-[#1D4ED8] text-[#1D4ED8] dark:border-blue-400 dark:text-blue-400'
                          : mutedCls
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* Sub-tab Body */}
                <div className="mt-3 min-h-[120px]">
                  {detailTab === 'periodizacion' && (
                    <div>
                      {selectedPlanMesos.length === 0 ? (
                        <div className={`rounded-xl border p-3 text-xs ${subSurfaceCls} ${mutedCls}`}>
                          Esta planificación aún no tiene etapas/mesociclos configurados.{' '}
                          <button
                            type="button"
                            onClick={() => onNavigateSection('periodizacion')}
                            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                          >
                            Estructurar períodos →
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {selectedPlanMesos.map((mes, idx) => {
                            const barColors = ['bg-blue-600', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
                            return (
                              <div key={mes.id} className="space-y-1.5 text-center">
                                <div className="relative flex items-center justify-center">
                                  <div className={`h-1.5 w-full rounded-full ${barColors[idx % barColors.length]}`} />
                                </div>
                                <p className="truncate text-[11px] font-bold">{mes.name}</p>
                                <p className={`text-[10px] tabular-nums ${mutedCls}`}>
                                  {mes.startDateISO ? `${mes.startDateISO.slice(5)} / ${mes.endDateISO?.slice(5) || ''}` : `${mes.weeksCount} sem.`}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {detailTab === 'objetivos' && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium">{activePlan.generalObjective}</p>
                      {selectedPlanObjectives.length === 0 ? (
                        <p className={`text-xs ${mutedCls}`}>
                          Sin objetivos medibles cargados aún. Agrégalos desde Objetivos y Cargas.
                        </p>
                      ) : (
                        selectedPlanObjectives.slice(0, 3).map((obj) => (
                          <div key={obj.id} className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${subSurfaceCls}`}>
                            <span className="truncate font-semibold">{obj.title}</span>
                            <span className="font-mono font-bold tabular-nums text-blue-600 dark:text-blue-400">
                              {obj.progressPct}%
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {detailTab === 'sesiones' && (
                    <div className="space-y-1.5">
                      {selectedPlanSessions.length === 0 ? (
                        <p className={`text-xs ${mutedCls}`}>Sin sesiones asignadas a esta planificación.</p>
                      ) : (
                        selectedPlanSessions.slice(0, 3).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              onSelectSession(s.id);
                              onNavigateSection('sesiones');
                            }}
                            className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs ${subSurfaceCls}`}
                          >
                            <span className="truncate font-semibold">{s.title}</span>
                            <span className={`tabular-nums ${mutedCls}`}>{s.dateISO}</span>
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  {detailTab === 'deportistas' && (
                    <div className="space-y-1.5 text-xs">
                      <p className={mutedCls}>
                        Deportistas vinculados: <strong className={isDark ? 'text-white' : 'text-slate-900'}>{selectedPlanMetrics.athletesInPlan}</strong>
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('deportistas')}
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Abrir seguimiento individual →
                      </button>
                    </div>
                  )}

                  {detailTab === 'estadisticas' && (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className={`rounded-lg border p-2 ${subSurfaceCls}`}>
                        <span className={mutedCls}>Sesiones Totales</span>
                        <p className="font-bold tabular-nums">{selectedPlanSessions.length}</p>
                      </div>
                      <div className={`rounded-lg border p-2 ${subSurfaceCls}`}>
                        <span className={mutedCls}>Duración Planificada</span>
                        <p className="font-bold tabular-nums">{activePlan.totalDays} días</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Indicadores Clave */}
                <div className="mt-3">
                  <p className="text-xs font-bold">Indicadores Clave</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className={`rounded-xl border p-2.5 ${subSurfaceCls}`}>
                      <p className={`text-[11px] ${mutedCls}`}>Carga Planificada</p>
                      <p className="mt-0.5 font-display text-sm font-extrabold tabular-nums">
                        {selectedPlanMetrics.plannedHours} h
                      </p>
                    </div>
                    <div className={`rounded-xl border p-2.5 ${subSurfaceCls}`}>
                      <p className={`text-[11px] ${mutedCls}`}>Carga Realizada</p>
                      <p className="mt-0.5 font-display text-sm font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {selectedPlanMetrics.realizedHours} h ({selectedPlanMetrics.pctHours}%)
                      </p>
                    </div>
                    <div className={`rounded-xl border p-2.5 ${subSurfaceCls}`}>
                      <p className={`text-[11px] ${mutedCls}`}>Objetivos Cumplidos</p>
                      <p className="mt-0.5 font-display text-sm font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                        {selectedPlanObjectives.length > 0 ? `${selectedPlanMetrics.objComp}%` : '—'}
                      </p>
                    </div>
                    <div className={`rounded-xl border p-2.5 ${subSurfaceCls}`}>
                      <p className={`text-[11px] ${mutedCls}`}>Deportistas</p>
                      <p className="mt-0.5 font-display text-sm font-extrabold tabular-nums text-violet-600 dark:text-violet-400">
                        {selectedPlanMetrics.athletesInPlan}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Bottom Acciones Rápidas Dropdown Button */}
          {activePlan && (
            <div className="relative mt-4">
              <button
                type="button"
                onClick={() => setQuickMenuOpen((v) => !v)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-600"
              >
                <span>Acciones Rápidas</span>
                <ChevronDown className="h-4 w-4" />
              </button>
              {quickMenuOpen && (
                <div
                  className={`absolute bottom-12 left-0 right-0 z-30 rounded-xl border p-1.5 shadow-xl ${
                    isDark ? 'border-white/[0.12] bg-[#162032]' : 'border-slate-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      onQuickCreateSession(todayISO);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                      isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5 text-blue-600" />
                    Agregar Sesión de Entrenamiento
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      onDuplicatePlan(activePlan.id);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                      isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5 text-emerald-600" />
                    Duplicar Planificación
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      onNavigateSection('objetivos_cargas');
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                      isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5 text-amber-600" />
                    Registrar Carga / Objetivos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      onOpenExportModal();
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                      isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                    }`}
                  >
                    <ClipboardList className="h-3.5 w-3.5 text-rose-600" />
                    Exportar PDF / Excel / Imprimir
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
