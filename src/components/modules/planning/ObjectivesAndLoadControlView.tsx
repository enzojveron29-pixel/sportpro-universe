import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Info,
  Plus,
  Settings2,
  Target,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ObjectiveStatus,
  PHYSICAL_CAPACITIES_CATALOG,
  PhysicalCapacityCategory,
  PlanningAlertConfig,
  PlanningObjective,
} from '../../../lib/planningV3Store';
import {
  PlannedSession,
  SessionExecutionLog,
  TrainingPlan,
  addDaysISO,
} from '../../../lib/planningUtils';
import {
  IntegratedPersonRecord,
  IntegratedStaffMember,
} from '../../../lib/planningIntegration';
import {
  GpsSessionRecord,
  SleepCircadianEntry,
  WellnessCheckIn,
} from '../../../lib/saludUtils';
import { Stage4CapabilityWorkbench } from '../shared/Stage4CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from '../shared/Stage9CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from '../shared/Stage10CapabilityWorkbench';
import { Stage11CapabilityWorkbench } from '../shared/Stage11CapabilityWorkbench';
import { Stage13CapabilityWorkbench } from '../shared/Stage13CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from '../shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from '../shared/Stage15CapabilityWorkbench';

interface ObjectivesAndLoadControlViewProps {
  isDark: boolean;
  todayISO: string;
  plans: TrainingPlan[];
  activePlan: TrainingPlan | null;
  sessions: PlannedSession[];
  executions: SessionExecutionLog[];
  objectives: PlanningObjective[];
  roster: IntegratedPersonRecord[];
  staff: IntegratedStaffMember[];
  wellnessLogs: WellnessCheckIn[];
  sleepLogs: SleepCircadianEntry[];
  gpsSessions: GpsSessionRecord[];
  alertConfig: PlanningAlertConfig;
  canCreateEdit: boolean;
  canLogExecution: boolean;
  onAddObjective: (obj: PlanningObjective) => void;
  onUpdateObjective: (id: string, patch: Partial<PlanningObjective>) => void;
  onDeleteObjective: (id: string) => void;
  onUpsertExecution: (exec: SessionExecutionLog) => void;
  onUpdateAlertConfig: (patch: Partial<PlanningAlertConfig>) => void;
}

export const ObjectivesAndLoadControlView: React.FC<ObjectivesAndLoadControlViewProps> = ({
  isDark,
  todayISO,
  plans,
  activePlan,
  sessions,
  executions,
  objectives,
  roster,
  staff,
  wellnessLogs,
  sleepLogs,
  gpsSessions,
  alertConfig,
  canCreateEdit,
  canLogExecution,
  onAddObjective,
  onUpdateObjective,
  onDeleteObjective,
  onUpsertExecution,
  onUpdateAlertConfig,
}) => {
  const [subTab, setSubTab] = useState<'objetivos' | 'carga'>('objetivos');
  const [capFilter, setCapFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [showSpecialists, setShowSpecialists] = useState(false);

  // Objective quick create state
  const [objTitle, setObjTitle] = useState('');
  const [objCapacity, setObjCapacity] = useState<PhysicalCapacityCategory>('Fuerza');
  const [objIndicator, setObjIndicator] = useState('');
  const [objBaseline, setObjBaseline] = useState('');
  const [objTarget, setObjTarget] = useState('');
  const [objUnit, setObjUnit] = useState('');
  const [objDate, setObjDate] = useState(addDaysISO(todayISO, 30));
  const [objResponsible, setObjResponsible] = useState(staff[0]?.fullName || '');

  // Execution log form state
  const [logSessionId, setLogSessionId] = useState(sessions[0]?.id || '');
  const [logAthleteName, setLogAthleteName] = useState(roster[0]?.fullName || 'Plantel General');
  const [logDurationMin, setLogDurationMin] = useState(75);
  const [logRpe, setLogRpe] = useState(6);
  const [logAttendance, setLogAttendance] =
    useState<SessionExecutionLog['attendance']>('Presente');
  const [logFeedback, setLogFeedback] = useState('');

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const filteredObjectives = useMemo(() => {
    return objectives.filter((o) => {
      if (planFilter !== 'all' && o.planId !== planFilter) return false;
      if (capFilter !== 'all' && o.capacity !== capFilter) return false;
      return true;
    });
  }, [capFilter, objectives, planFilter]);

  const capacityChartData = useMemo(() => {
    return PHYSICAL_CAPACITIES_CATALOG.map((cap) => {
      const items = objectives.filter(
        (o) => o.capacity === cap && (planFilter === 'all' || o.planId === planFilter)
      );
      const avg =
        items.length > 0
          ? Math.round(items.reduce((acc, i) => acc + i.progressPct, 0) / items.length)
          : 0;
      return {
        capacity: cap.replace('Capacidades ', ''),
        cumplimiento: avg,
        cantidad: items.length,
      };
    }).filter((d) => d.cantidad > 0);
  }, [objectives, planFilter]);

  // Transparent load math (computed strictly from actual existing data)
  const loadMetrics = useMemo(() => {
    const planSessions = sessions.filter(
      (s) => !s.isRestDay && (planFilter === 'all' || s.planId === planFilter)
    );
    const planSessionIds = new Set(planSessions.map((s) => s.id));
    const filteredExecs = executions.filter(
      (e) => planFilter === 'all' || e.planId === planFilter || planSessionIds.has(e.sessionId)
    );

    const plannedTotal = planSessions.reduce((acc, s) => acc + (s.loadAu || 0), 0);
    const realizedTotal = filteredExecs.reduce((acc, e) => acc + (e.actualLoadAu || 0), 0);
    const avgRpe =
      filteredExecs.length > 0
        ? Number(
            (
              filteredExecs.reduce((acc, e) => acc + (e.actualRpe || 0), 0) /
              filteredExecs.length
            ).toFixed(1)
          )
        : null;

    // 7d vs 28d ACWR strictly when logs exist in last 7 days
    const sevenAgo = addDaysISO(todayISO, -6);
    const twentyEightAgo = addDaysISO(todayISO, -27);
    const last7Loads: number[] = [];
    for (let i = 0; i < 7; i++) {
      const iso = addDaysISO(sevenAgo, i);
      const daySum = filteredExecs
        .filter((e) => e.dateISO === iso)
        .reduce((acc, e) => acc + (e.actualLoadAu || 0), 0);
      last7Loads.push(daySum);
    }
    const acuteSum = last7Loads.reduce((a, b) => a + b, 0);
    const chronicTotal = filteredExecs
      .filter((e) => e.dateISO >= twentyEightAgo && e.dateISO <= todayISO)
      .reduce((acc, e) => acc + (e.actualLoadAu || 0), 0);
    const chronicWeeklyAvg = chronicTotal / 4;
    const acwr =
      acuteSum > 0 && chronicWeeklyAvg > 0
        ? Number((acuteSum / chronicWeeklyAvg).toFixed(2))
        : null;

    const mean7 = acuteSum / 7;
    const variance7 =
      last7Loads.reduce((acc, val) => acc + Math.pow(val - mean7, 2), 0) / 7;
    const sd7 = Math.sqrt(variance7);
    const monotony = acuteSum > 0 && sd7 > 0 ? Number((mean7 / sd7).toFixed(2)) : null;
    const strain = monotony !== null ? Math.round(acuteSum * monotony) : null;

    return {
      plannedTotal,
      realizedTotal,
      compliancePct:
        plannedTotal > 0 && filteredExecs.length > 0
          ? Math.round((realizedTotal / plannedTotal) * 100)
          : null,
      avgRpe,
      acwr,
      monotony,
      strain,
      logsCount: filteredExecs.length,
    };
  }, [executions, planFilter, sessions, todayISO]);

  const loadComparisonData = useMemo(() => {
    const byDate = new Map<string, { date: string; planificada: number; realizada: number }>();
    sessions
      .filter((s) => !s.isRestDay && (planFilter === 'all' || s.planId === planFilter))
      .forEach((s) => {
        const curr = byDate.get(s.dateISO) || {
          date: s.dateISO.slice(5),
          planificada: 0,
          realizada: 0,
        };
        curr.planificada += s.loadAu || 0;
        byDate.set(s.dateISO, curr);
      });
    executions
      .filter((e) => planFilter === 'all' || e.planId === planFilter)
      .forEach((e) => {
        const curr = byDate.get(e.dateISO) || {
          date: e.dateISO.slice(5),
          planificada: 0,
          realizada: 0,
        };
        curr.realizada += e.actualLoadAu || 0;
        byDate.set(e.dateISO, curr);
      });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([, v]) => v);
  }, [executions, planFilter, sessions]);

  const handleCreateObjective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateEdit || !objTitle.trim()) return;
    const targetPlanId =
      planFilter !== 'all' ? planFilter : activePlan?.id || plans[0]?.id || 'default';
    onAddObjective({
      id: `obj_${Date.now()}`,
      planId: targetPlanId,
      capacity: objCapacity,
      title: objTitle.trim(),
      description: '',
      indicatorName: objIndicator.trim() || 'Indicador de rendimiento',
      baselineValue: objBaseline.trim() || '—',
      currentValue: objBaseline.trim() || '—',
      targetValue: objTarget.trim() || '—',
      unit: objUnit.trim(),
      progressPct: 0,
      targetDateISO: objDate,
      responsible: objResponsible || 'Cuerpo Técnico',
      status: 'En Progreso',
      updatedAtISO: new Date().toISOString(),
    });
    setObjTitle('');
    setObjIndicator('');
    setObjBaseline('');
    setObjTarget('');
    setObjUnit('');
  };

  const handleCreateExecution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canLogExecution) return;
    const ses = sessions.find((s) => s.id === logSessionId) || sessions[0];
    const athlete = roster.find((r) => r.fullName === logAthleteName);
    const actualLoadAu = logAttendance === 'Ausente' ? 0 : logDurationMin * logRpe;
    onUpsertExecution({
      id: `exec_${Date.now()}`,
      planId: ses?.planId || activePlan?.id || '',
      sessionId: ses?.id || `ses_manual_${Date.now()}`,
      sessionTitle: ses?.title || 'Sesión de entrenamiento',
      athleteId: athlete?.id || 'group_general',
      athleteName: logAthleteName || 'Plantel General',
      categoryName: ses?.categoryName || activePlan?.categoryName || 'General',
      groupName: ses?.groupName || 'Principal',
      dateISO: ses?.dateISO || todayISO,
      status: logAttendance === 'Ausente' ? 'Ausente' : 'Completada',
      attendance: logAttendance,
      plannedDurationMin: ses?.durationMin || logDurationMin,
      actualDurationMin: logDurationMin,
      plannedLoadAu: ses?.loadAu || 0,
      actualRpe: logRpe,
      actualLoadAu,
      completedSlotIds: [],
      exerciseActuals: {},
      athleteComment: '',
      coachFeedback: logFeedback.trim(),
      loggedAtISO: new Date().toISOString(),
    });
    setLogFeedback('');
  };

  return (
    <div className="space-y-4">
      {/* Top Switcher */}
      <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('objetivos')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                subTab === 'objetivos'
                  ? 'bg-blue-600 text-white'
                  : isDark
                  ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Target className="h-3.5 w-3.5" />
              Objetivos y Capacidades Físicas
            </button>
            <button
              type="button"
              onClick={() => setSubTab('carga')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                subTab === 'carga'
                  ? 'bg-blue-600 text-white'
                  : isDark
                  ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Control de Carga y Seguimiento
            </button>
          </div>

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className={`${inputCls} w-64`}
          >
            <option value="all">Todas las planificaciones</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* TAB 1: OBJETIVOS Y CAPACIDADES FISICAS */}
      {subTab === 'objetivos' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="xl:col-span-8 space-y-4">
            {/* Quick Add Objective */}
            {canCreateEdit && (
              <form
                onSubmit={handleCreateObjective}
                className={`rounded-2xl border p-4 ${surfaceCls}`}
              >
                <h4 className="mb-3 text-sm font-bold flex items-center gap-2">
                  <Plus className="h-4 w-4 text-blue-600" />
                  Nuevo Objetivo por Capacidad Física / Técnica / Táctica
                </h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                  <input
                    type="text"
                    required
                    value={objTitle}
                    onChange={(e) => setObjTitle(e.target.value)}
                    placeholder="Ej. Mejorar fuerza máxima en sentadilla"
                    className={`${inputCls} sm:col-span-2`}
                  />
                  <select
                    value={objCapacity}
                    onChange={(e) =>
                      setObjCapacity(e.target.value as PhysicalCapacityCategory)
                    }
                    className={inputCls}
                  >
                    {PHYSICAL_CAPACITIES_CATALOG.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={objDate}
                    onChange={(e) => setObjDate(e.target.value)}
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={objIndicator}
                    onChange={(e) => setObjIndicator(e.target.value)}
                    placeholder="Indicador (Ej. 1RM Back Squat)"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={objBaseline}
                    onChange={(e) => setObjBaseline(e.target.value)}
                    placeholder="Valor inicial (Ej. 90)"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={objTarget}
                    onChange={(e) => setObjTarget(e.target.value)}
                    placeholder="Meta (Ej. 110)"
                    className={inputCls}
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={objUnit}
                      onChange={(e) => setObjUnit(e.target.value)}
                      placeholder="Unid. (kg)"
                      className={inputCls}
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                    >
                      Crear
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Filter by Capacity + List */}
            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold">
                  Matriz de Objetivos ({filteredObjectives.length})
                </h4>
                <select
                  value={capFilter}
                  onChange={(e) => setCapFilter(e.target.value)}
                  className={`${inputCls} w-52`}
                >
                  <option value="all">Todas las capacidades</option>
                  {PHYSICAL_CAPACITIES_CATALOG.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {filteredObjectives.length === 0 ? (
                <p className={`py-10 text-center text-xs ${mutedCls}`}>
                  No hay objetivos cargados en esta selección. Creá objetivos arriba para medir el progreso de la temporada.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredObjectives.map((obj) => (
                    <div
                      key={obj.id}
                      className={`rounded-xl border p-3 ${
                        isDark
                          ? 'border-white/[0.08] bg-[#0B0E14]'
                          : 'border-slate-200 bg-slate-50/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-blue-600">{obj.capacity}</span>
                            <span className={mutedCls}>·</span>
                            <span className="font-bold">{obj.title}</span>
                          </div>
                          <p className={`mt-1 text-[11px] ${mutedCls}`}>
                            Indicador: {obj.indicatorName} · Inicial: {obj.baselineValue} {obj.unit} → Actual:{' '}
                            <strong>{obj.currentValue} {obj.unit}</strong> → Meta: {obj.targetValue}{' '}
                            {obj.unit} · Fecha: {obj.targetDateISO}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            disabled={!canCreateEdit}
                            value={obj.status}
                            onChange={(e) =>
                              onUpdateObjective(obj.id, {
                                status: e.target.value as ObjectiveStatus,
                                progressPct:
                                  e.target.value === 'Cumplido' ? 100 : obj.progressPct,
                              })
                            }
                            className={`${inputCls} w-32 py-1`}
                          >
                            <option value="Pendiente">Pendiente</option>
                            <option value="En Progreso">En Progreso</option>
                            <option value="Cumplido">Cumplido</option>
                            <option value="Atrasado">Atrasado</option>
                          </select>
                          {canCreateEdit && (
                            <button
                              type="button"
                              onClick={() => onDeleteObjective(obj.id)}
                              className="text-rose-500 p-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          disabled={!canCreateEdit}
                          value={obj.progressPct}
                          onChange={(e) =>
                            onUpdateObjective(obj.id, {
                              progressPct: Number(e.target.value),
                              status: Number(e.target.value) === 100 ? 'Cumplido' : obj.status,
                            })
                          }
                          className="w-full accent-blue-600"
                        />
                        <span className="w-10 text-right text-xs font-bold tabular-nums">
                          {obj.progressPct}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Chart: Capacity Progress */}
          <div className="xl:col-span-4 space-y-4">
            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <h4 className="mb-3 text-sm font-bold">Avance por Capacidad</h4>
              {capacityChartData.length === 0 ? (
                <p className={`py-12 text-center text-xs ${mutedCls}`}>
                  Agregá objetivos para graficar el cumplimiento por capacidad.
                </p>
              ) : (
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={capacityChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}
                      />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <YAxis
                        type="category"
                        dataKey="capacity"
                        width={90}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip />
                      <Bar
                        dataKey="cumplimiento"
                        name="% Avance"
                        fill="#2563EB"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONTROL DE CARGA Y SEGUIMIENTO */}
      {subTab === 'carga' && (
        <div className="space-y-4">
          {/* Non-clinical transparency notice */}
          <div
            className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
              isDark
                ? 'border-blue-500/30 bg-blue-500/10 text-blue-200'
                : 'border-blue-200 bg-blue-50/70 text-blue-900'
            }`}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div>
              <strong>Indicadores de carga (sRPE, Monotonía, Strain, Ratio Agudo/Crónico):</strong>{' '}
              Se calculan exclusivamente a partir de los entrenamientos planificados y los registros reales de duración y RPE ingresados por el cuerpo técnico o deportistas. Son métricas operativas de gestión deportiva y no constituyen diagnósticos médicos ni recomendaciones clínicas.
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {[
              {
                label: 'Carga Planificada',
                val: `${loadMetrics.plannedTotal} AU`,
              },
              {
                label: 'Carga Realizada',
                val: loadMetrics.logsCount > 0 ? `${loadMetrics.realizedTotal} AU` : '—',
              },
              {
                label: 'Cumplimiento',
                val: loadMetrics.compliancePct !== null ? `${loadMetrics.compliancePct}%` : '—',
              },
              {
                label: 'RPE Medio Real',
                val: loadMetrics.avgRpe !== null ? `${loadMetrics.avgRpe} / 10` : '—',
              },
              {
                label: 'Monotonía (7d)',
                val: loadMetrics.monotony !== null ? String(loadMetrics.monotony) : '—',
              },
              {
                label: 'Ratio 7d / 28d',
                val: loadMetrics.acwr !== null ? String(loadMetrics.acwr) : '—',
              },
            ].map((k) => (
              <div key={k.label} className={`rounded-2xl border p-3.5 ${surfaceCls}`}>
                <p className={`text-[11px] font-medium ${mutedCls}`}>{k.label}</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Log execution form */}
            {canLogExecution && (
              <form
                onSubmit={handleCreateExecution}
                className={`xl:col-span-5 rounded-2xl border p-4 space-y-3 ${surfaceCls}`}
              >
                <h4 className="text-sm font-bold">Registrar Carga / Ejecución Real</h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Sesión planificada
                    </label>
                    <select
                      value={logSessionId}
                      onChange={(e) => setLogSessionId(e.target.value)}
                      className={inputCls}
                    >
                      {sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.dateISO} · {s.title} ({s.loadAu} AU)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Deportista o Grupo
                    </label>
                    <select
                      value={logAthleteName}
                      onChange={(e) => setLogAthleteName(e.target.value)}
                      className={inputCls}
                    >
                      <option value="Plantel General">Plantel General</option>
                      {roster.map((r) => (
                        <option key={r.id} value={r.fullName}>
                          {r.fullName} ({r.category})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Asistencia
                    </label>
                    <select
                      value={logAttendance}
                      onChange={(e) =>
                        setLogAttendance(e.target.value as SessionExecutionLog['attendance'])
                      }
                      className={inputCls}
                    >
                      <option value="Presente">Presente</option>
                      <option value="Diferenciado">Diferenciado</option>
                      <option value="Ausente">Ausente</option>
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Duración real (min)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={logDurationMin}
                      onChange={(e) => setLogDurationMin(Number(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      RPE percibido (1-10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={logRpe}
                      onChange={(e) =>
                        setLogRpe(Math.min(10, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Observaciones del entrenador
                    </label>
                    <textarea
                      rows={2}
                      value={logFeedback}
                      onChange={(e) => setLogFeedback(e.target.value)}
                      placeholder="Percepción del grupo, fatiga, ajustes..."
                      className={inputCls}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Guardar Registro ({logAttendance === 'Ausente' ? 0 : logDurationMin * logRpe} AU)
                </button>
              </form>
            )}

            {/* Chart: Planned vs Realized */}
            <div
              className={`${canLogExecution ? 'xl:col-span-7' : 'xl:col-span-12'} rounded-2xl border p-4 ${surfaceCls}`}
            >
              <h4 className="mb-3 text-sm font-bold">
                Comparativa Planificada vs Realizada (Últimos registros)
              </h4>
              {loadComparisonData.length === 0 ? (
                <p className={`py-14 text-center text-xs ${mutedCls}`}>
                  Sin sesiones o registros de carga para graficar.
                </p>
              ) : (
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={loadComparisonData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}
                      />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="planificada" name="Planificada (AU)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="realizada" name="Realizada (AU)" fill="#16A34A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Wellness, Sleep & Alert Thresholds */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <h4 className="mb-2 text-sm font-bold">
                Recuperación, Descanso y Bienestar (Integrado con Salud Deportiva)
              </h4>
              {wellnessLogs.length === 0 && sleepLogs.length === 0 && gpsSessions.length === 0 ? (
                <p className={`py-6 text-xs ${mutedCls}`}>
                  No hay registros recientes de bienestar, sueño o GPS en el módulo Salud Deportiva. Cuando se carguen check-ins, aparecerán vinculados automáticamente aquí.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  {wellnessLogs.slice(0, 4).map((w) => (
                    <div
                      key={w.id}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                        isDark ? 'border-white/[0.08]' : 'border-slate-200'
                      }`}
                    >
                      <span>
                        <strong>{w.athleteName}</strong> · {w.dateISO}
                      </span>
                      <span className="tabular-nums">
                        Fatiga {w.fatigue}/5 · Sueño {w.sleepQuality}/5 · Estrés {w.stress}/5
                      </span>
                    </div>
                  ))}
                  {sleepLogs.slice(0, 3).map((sl) => (
                    <div
                      key={sl.id}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                        isDark ? 'border-white/[0.08]' : 'border-slate-200'
                      }`}
                    >
                      <span>
                        <strong>{sl.athleteName}</strong> · Descanso {sl.dateISO}
                      </span>
                      <span className="tabular-nums">
                        {sl.hoursSlept} hs · Calidad {sl.qualityScore}/10
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <h4 className="mb-2 text-sm font-bold flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-blue-600" />
                Umbrales Configurables de Alertas de Carga
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Umbral carga semanal elevada (AU)
                  </label>
                  <input
                    type="number"
                    value={alertConfig.highLoadAuThreshold}
                    onChange={(e) =>
                      onUpdateAlertConfig({
                        highLoadAuThreshold: Number(e.target.value) || 2000,
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Umbral ratio agudo/crónico
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={alertConfig.acwrDeviationRatio}
                    onChange={(e) =>
                      onUpdateAlertConfig({
                        acwrDeviationRatio: Number(e.target.value) || 1.35,
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Aviso inicio planificación (días)
                  </label>
                  <input
                    type="number"
                    value={alertConfig.upcomingDaysThreshold}
                    onChange={(e) =>
                      onUpdateAlertConfig({
                        upcomingDaysThreshold: Number(e.target.value) || 7,
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Aviso cierre etapa/período (días)
                  </label>
                  <input
                    type="number"
                    value={alertConfig.periodEndingDaysThreshold}
                    onChange={(e) =>
                      onUpdateAlertConfig({
                        periodEndingDaysThreshold: Number(e.target.value) || 7,
                      })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Optional collapsible institutional specialist workbenches (keeps 100% of existing Ax04/Stage functionality) */}
      <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
        <button
          type="button"
          onClick={() => setShowSpecialists((v) => !v)}
          className="flex w-full items-center justify-between text-left"
        >
          <div>
            <span className="text-xs font-bold">
              Herramientas Especializadas por Rubro (Gimnasio, Clases Grupales, Pedagógico, Danza, Natación, Artes Marciales)
            </span>
            <p className={`text-[11px] ${mutedCls}`}>
              Desplegar tableros específicos institucionales
            </p>
          </div>
          {showSpecialists ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>
        {showSpecialists && (
          <div className="mt-4 space-y-4">
            <Stage4CapabilityWorkbench
              defaultCategoryIds={['4.6', '4.7', '4.9', '4.10']}
              showAuditMatrix={true}
              title="Individualización de Cargas, Deportes y Monitoreo"
              subtitle="Escalado por nivel y disponibilidad, sustituciones operativas seguras y bibliotecas."
            />
            <Stage9CapabilityWorkbench
              defaultCategoryIds={['9.2']}
              showAuditMatrix={false}
              compactMode={true}
              title="Rutinas Individuales de Gimnasio, Casa y Bloques"
              subtitle="Generador determinístico por objetivo y equipamiento."
            />
            <Stage10CapabilityWorkbench
              defaultCategoryIds={['10.1', '10.2', '10.4', '10.5']}
              showAuditMatrix={false}
              compactMode={true}
              title="Clases Grupales: Secuencias Pilates/Yoga, Circuitos y Coreografías"
              subtitle="Diseño por nivel, respiración y rotación funcional."
            />
            <Stage11CapabilityWorkbench
              defaultCategoryIds={['11.1', '11.2']}
              showAuditMatrix={false}
              compactMode={true}
              title="Organización Pedagógica y Planes Anuales"
              subtitle="Mapa curricular por nivel/año y libro de clase digital."
            />
            <Stage13CapabilityWorkbench
              defaultCategoryIds={['13.1', '13.2', '13.3']}
              showAuditMatrix={false}
              compactMode={true}
              title="Planes de Danza, Repertorio Instrumental y Técnica Vocal"
              subtitle="Contenidos por estilo y acondicionamiento seguro."
            />
            <Stage14CapabilityWorkbench
              defaultCategoryIds={['14.1', '14.3']}
              showAuditMatrix={false}
              compactMode={true}
              title="Planes de Enseñanza Acuática y Natación"
              subtitle="Secuencia pedagógica de 4 estilos y zonas de ritmo."
            />
            <Stage15CapabilityWorkbench
              defaultCategoryIds={['15.1', '15.2']}
              showAuditMatrix={false}
              compactMode={true}
              title="Exámenes de Grado, Katas y Artes Marciales"
              subtitle="Matriz técnica por grado y formas tradicionales."
            />
          </div>
        )}
      </div>
    </div>
  );
};
