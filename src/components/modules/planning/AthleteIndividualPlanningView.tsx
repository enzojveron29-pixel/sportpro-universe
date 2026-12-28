import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  MessageSquarePlus,
  Plus,
  Search,
  Target,
  TrendingUp,
  UserCheck,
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
import {
  PlanAssignment,
  PlannedSession,
  SessionExecutionLog,
  TrainingPlan,
} from '../../../lib/planningUtils';
import {
  PlanningAthleteNote,
  PlanningEvaluationLink,
  PlanningObjective,
} from '../../../lib/planningV3Store';
import { IntegratedPersonRecord } from '../../../lib/planningIntegration';
import { EvaluationTestRecord, ProgressionPRRecord } from '../../../lib/saludUtils';

interface AthleteIndividualPlanningViewProps {
  isDark: boolean;
  todayISO: string;
  actorName: string;
  actorRole: string;
  plans: TrainingPlan[];
  assignments: PlanAssignment[];
  sessions: PlannedSession[];
  executions: SessionExecutionLog[];
  objectives: PlanningObjective[];
  evaluationLinks: PlanningEvaluationLink[];
  athleteNotes: PlanningAthleteNote[];
  roster: IntegratedPersonRecord[];
  saludEvaluations: EvaluationTestRecord[];
  saludProgressions: ProgressionPRRecord[];
  canCreateEdit: boolean;
  onAddEvaluationLink: (ev: PlanningEvaluationLink) => void;
  onUpdateEvaluationLink: (id: string, patch: Partial<PlanningEvaluationLink>) => void;
  onAddAthleteNote: (note: PlanningAthleteNote) => void;
  onAddObjective: (obj: PlanningObjective) => void;
  onOpenPadronAthlete?: (athleteId: string) => void;
}

export const AthleteIndividualPlanningView: React.FC<AthleteIndividualPlanningViewProps> = ({
  isDark,
  todayISO,
  actorName,
  actorRole,
  plans,
  assignments,
  sessions,
  executions,
  objectives,
  evaluationLinks,
  athleteNotes,
  roster,
  saludEvaluations,
  saludProgressions,
  canCreateEdit,
  onAddEvaluationLink,
  onUpdateEvaluationLink,
  onAddAthleteNote,
  onAddObjective,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedAthleteId, setSelectedAthleteId] = useState<string>(roster[0]?.id || '');

  // Schedule evaluation form
  const [evalTestName, setEvalTestName] = useState('');
  const [evalBattery, setEvalBattery] = useState('Físico / Campo');
  const [evalDateISO, setEvalDateISO] = useState(todayISO);

  // Add note form
  const [noteFocus, setNoteFocus] = useState<PlanningAthleteNote['focusArea']>('General');
  const [noteText, setNoteText] = useState('');

  // Quick individual objective
  const [indObjTitle, setIndObjTitle] = useState('');
  const [indObjTarget, setIndObjTarget] = useState('');

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const categoriesList = useMemo(() => {
    const s = new Set<string>();
    roster.forEach((r) => r.category && s.add(r.category));
    return Array.from(s).sort();
  }, [roster]);

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roster.filter((r) => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.dni.toLowerCase().includes(q) ||
        r.legajoCode.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, roster, search]);

  const athlete = useMemo(
    () =>
      roster.find((r) => r.id === selectedAthleteId) ||
      filteredRoster[0] ||
      roster[0] ||
      null,
    [filteredRoster, roster, selectedAthleteId]
  );

  // Linked plans for selected athlete
  const athletePlans = useMemo(() => {
    if (!athlete) return [];
    const directPlanIds = new Set(
      assignments
        .filter(
          (a) =>
            (a.targetType === 'Deportista' &&
              (a.targetId === athlete.id ||
                a.targetLabel.toLowerCase() === athlete.fullName.toLowerCase())) ||
            (a.targetType === 'Categoría' && a.targetLabel === athlete.category)
        )
        .map((a) => a.planId)
    );
    return plans.filter(
      (p) =>
        p.assignedAthleteIds.includes(athlete.id) ||
        directPlanIds.has(p.id) ||
        p.categoryName === athlete.category
    );
  }, [assignments, athlete, plans]);

  const athleteObjectives = useMemo(() => {
    if (!athlete) return [];
    const planIds = new Set(athletePlans.map((p) => p.id));
    return objectives.filter(
      (o) =>
        o.athleteId === athlete.id ||
        o.athleteName?.toLowerCase() === athlete.fullName.toLowerCase() ||
        planIds.has(o.planId)
    );
  }, [athlete, athletePlans, objectives]);

  const athleteSessions = useMemo(() => {
    if (!athlete) return [];
    const planIds = new Set(athletePlans.map((p) => p.id));
    return sessions
      .filter((s) => (s.planId && planIds.has(s.planId)) || s.categoryName === athlete.category)
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [athlete, athletePlans, sessions]);

  const athleteExecutions = useMemo(() => {
    if (!athlete) return [];
    return executions
      .filter(
        (e) =>
          e.athleteId === athlete.id ||
          e.athleteName.toLowerCase() === athlete.fullName.toLowerCase()
      )
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [athlete, executions]);

  const athleteSaludEvals = useMemo(() => {
    if (!athlete) return [];
    return saludEvaluations
      .filter(
        (ev) =>
          ev.athleteId === athlete.id ||
          ev.athleteName.toLowerCase() === athlete.fullName.toLowerCase()
      )
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [athlete, saludEvaluations]);

  const athletePendingEvals = useMemo(() => {
    if (!athlete) return [];
    return evaluationLinks.filter(
      (ev) =>
        ev.athleteId === athlete.id ||
        ev.athleteName.toLowerCase() === athlete.fullName.toLowerCase()
    );
  }, [athlete, evaluationLinks]);

  const athleteNotesList = useMemo(() => {
    if (!athlete) return [];
    return athleteNotes
      .filter((n) => n.athleteId === athlete.id)
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [athlete, athleteNotes]);

  // Individual vs Category Comparison
  const comparisonData = useMemo(() => {
    if (!athlete) return null;
    const catPeers = roster.filter((r) => r.category === athlete.category);
    const peerAttendanceVals = catPeers
      .map((p) => p.attendancePct)
      .filter((v): v is number => typeof v === 'number');
    const teamAttAvg =
      peerAttendanceVals.length > 0
        ? Math.round(
            peerAttendanceVals.reduce((a, b) => a + b, 0) / peerAttendanceVals.length
          )
        : null;

    const indLoadAvg =
      athleteExecutions.length > 0
        ? Math.round(
            athleteExecutions.reduce((a, e) => a + e.actualLoadAu, 0) /
              athleteExecutions.length
          )
        : null;
    const catExecs = executions.filter((e) => e.categoryName === athlete.category);
    const teamLoadAvg =
      catExecs.length > 0
        ? Math.round(catExecs.reduce((a, e) => a + e.actualLoadAu, 0) / catExecs.length)
        : null;

    const indObjAvg =
      athleteObjectives.length > 0
        ? Math.round(
            athleteObjectives.reduce((a, o) => a + o.progressPct, 0) /
              athleteObjectives.length
          )
        : null;

    return {
      indAttendance: athlete.attendancePct,
      teamAttendance: teamAttAvg,
      indLoadAvg,
      teamLoadAvg,
      indObjAvg,
      evalChart: athleteSaludEvals
        .slice(0, 8)
        .reverse()
        .map((ev) => ({
          fecha: ev.dateISO.slice(5),
          valor: Number(ev.value) || 0,
          test: ev.testName,
        })),
    };
  }, [athlete, athleteExecutions, athleteObjectives, athleteSaludEvals, executions, roster]);

  const handleScheduleEval = (e: React.FormEvent) => {
    e.preventDefault();
    if (!athlete || !canCreateEdit || !evalTestName.trim()) return;
    onAddEvaluationLink({
      id: `evlink_${Date.now()}`,
      planId: athletePlans[0]?.id,
      athleteId: athlete.id,
      athleteName: athlete.fullName,
      categoryName: athlete.category,
      battery: evalBattery,
      testName: evalTestName.trim(),
      scheduledDateISO: evalDateISO,
      status: 'Pendiente',
      createdAtISO: new Date().toISOString(),
    });
    setEvalTestName('');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!athlete || !canCreateEdit || !noteText.trim()) return;
    onAddAthleteNote({
      id: `note_${Date.now()}`,
      athleteId: athlete.id,
      athleteName: athlete.fullName,
      planId: athletePlans[0]?.id,
      dateISO: todayISO,
      author: actorName,
      authorRole: actorRole,
      focusArea: noteFocus,
      note: noteText.trim(),
    });
    setNoteText('');
  };

  const handleQuickIndividualObjective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!athlete || !canCreateEdit || !indObjTitle.trim()) return;
    onAddObjective({
      id: `obj_ind_${Date.now()}`,
      planId: athletePlans[0]?.id || '',
      athleteId: athlete.id,
      athleteName: athlete.fullName,
      capacity: 'Capacidades Técnicas',
      title: indObjTitle.trim(),
      description: `Objetivo individual para ${athlete.fullName}`,
      indicatorName: 'Evaluación individual',
      baselineValue: '—',
      currentValue: '—',
      targetValue: indObjTarget.trim() || 'Cumplir meta',
      unit: '',
      progressPct: 0,
      targetDateISO: todayISO,
      responsible: actorName,
      status: 'En Progreso',
      updatedAtISO: new Date().toISOString(),
    });
    setIndObjTitle('');
    setIndObjTarget('');
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Left: Roster Picker from Padrón Central */}
      <div className={`xl:col-span-4 rounded-2xl border p-4 ${surfaceCls}`}>
        <div className="mb-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-blue-600" />
            Deportistas del Padrón Central ({filteredRoster.length})
          </h3>
          <p className={`text-[11px] ${mutedCls}`}>
            Conectado en tiempo real sin duplicar fichas ni legajos
          </p>
        </div>

        <div className="mb-3 space-y-2">
          <div className="relative">
            <Search className={`absolute left-3 top-2.5 h-3.5 w-3.5 ${mutedCls}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar deportista, DNI o legajo..."
              className={`${inputCls} pl-8`}
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={inputCls}
          >
            <option value="all">Todas las categorías</option>
            {categoriesList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="max-h-[660px] space-y-2 overflow-y-auto pr-1">
          {filteredRoster.length === 0 ? (
            <p className={`py-8 text-center text-xs ${mutedCls}`}>
              No hay deportistas registrados en el Padrón Central que coincidan con el filtro.
            </p>
          ) : (
            filteredRoster.map((person) => {
              const isSel = athlete?.id === person.id;
              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => setSelectedAthleteId(person.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    isSel
                      ? 'border-blue-600 bg-blue-500/10'
                      : isDark
                      ? 'border-white/[0.08] bg-[#0B0E14] hover:border-white/[0.16]'
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold">{person.fullName}</span>
                    <span className={`text-[10px] font-semibold tabular-nums ${mutedCls}`}>
                      {person.legajoCode}
                    </span>
                  </div>
                  <p className={`mt-1 text-[11px] ${mutedCls}`}>
                    {person.category} · {person.discipline} · Asist.{' '}
                    {person.attendancePct !== null ? `${person.attendancePct}%` : '—'}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: 360 Athlete Planning View */}
      <div className="xl:col-span-8 space-y-4">
        {!athlete ? (
          <div className={`rounded-2xl border p-12 text-center ${surfaceCls}`}>
            <p className="text-sm font-bold">Seleccioná un deportista del padrón</p>
          </div>
        ) : (
          <>
            {/* Identity Header */}
            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold">{athlete.fullName}</h3>
                  <p className={`mt-0.5 text-xs ${mutedCls}`}>
                    {athlete.category} · {athlete.discipline} · Legajo {athlete.legajoCode}
                    {athlete.dni ? ` · DNI ${athlete.dni}` : ''} · Apto: {athlete.medicalStatus}
                  </p>
                </div>
                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <p className={`text-[11px] ${mutedCls}`}>Asistencia Real</p>
                    <p className="font-bold tabular-nums">
                      {athlete.attendancePct !== null ? `${athlete.attendancePct}%` : '—'}
                      {athlete.attendanceTotalCount > 0
                        ? ` (${athlete.attendancePresentCount}/${athlete.attendanceTotalCount})`
                        : ''}
                    </p>
                  </div>
                  <div>
                    <p className={`text-[11px] ${mutedCls}`}>Planes vinculados</p>
                    <p className="font-bold tabular-nums">{athletePlans.length}</p>
                  </div>
                  <div>
                    <p className={`text-[11px] ${mutedCls}`}>Evaluaciones</p>
                    <p className="font-bold tabular-nums">
                      {athleteSaludEvals.length} realizadas /{' '}
                      {athletePendingEvals.filter((e) => e.status === 'Pendiente').length} pend.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Individual vs Team Comparison + Evaluations Chart */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
                <h4 className="mb-3 text-sm font-bold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                  Comparación Individual vs Categoría ({athlete.category})
                </h4>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b pb-2 border-slate-200 dark:border-white/[0.08]">
                    <span className={mutedCls}>Asistencia a entrenamientos</span>
                    <span className="font-bold tabular-nums">
                      Individual:{' '}
                      {comparisonData?.indAttendance !== null &&
                      comparisonData?.indAttendance !== undefined
                        ? `${comparisonData.indAttendance}%`
                        : '—'}{' '}
                      vs Categoría:{' '}
                      {comparisonData?.teamAttendance !== null &&
                      comparisonData?.teamAttendance !== undefined
                        ? `${comparisonData.teamAttendance}%`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b pb-2 border-slate-200 dark:border-white/[0.08]">
                    <span className={mutedCls}>Carga media por sesión ejecutada</span>
                    <span className="font-bold tabular-nums">
                      Individual:{' '}
                      {comparisonData?.indLoadAvg !== null &&
                      comparisonData?.indLoadAvg !== undefined
                        ? `${comparisonData.indLoadAvg} AU`
                        : '—'}{' '}
                      vs Categoría:{' '}
                      {comparisonData?.teamLoadAvg !== null &&
                      comparisonData?.teamLoadAvg !== undefined
                        ? `${comparisonData.teamLoadAvg} AU`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={mutedCls}>Avance promedio de objetivos</span>
                    <span className="font-bold tabular-nums">
                      {comparisonData?.indObjAvg !== null &&
                      comparisonData?.indObjAvg !== undefined
                        ? `${comparisonData.indObjAvg}%`
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
                <h4 className="mb-2 text-sm font-bold flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-600" />
                  Evolución de Evaluaciones Físicas (Salud Deportiva)
                </h4>
                {!comparisonData || comparisonData.evalChart.length === 0 ? (
                  <p className={`py-8 text-center text-xs ${mutedCls}`}>
                    Sin evaluaciones ejecutadas aún para este deportista. Programá o cargá evaluaciones abajo.
                  </p>
                ) : (
                  <div className="h-[140px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={comparisonData.evalChart}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="fecha" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="valor" name="Resultado" fill="#16A34A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Physical Evaluations: Programmed Pending & Realized */}
            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-blue-600" />
                  Evaluaciones Físicas Programadas y Realizadas
                </h4>
              </div>

              {canCreateEdit && (
                <form
                  onSubmit={handleScheduleEval}
                  className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-4"
                >
                  <input
                    type="text"
                    required
                    value={evalTestName}
                    onChange={(e) => setEvalTestName(e.target.value)}
                    placeholder="Test a programar (Ej. CMJ, Yo-Yo IR1)"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={evalBattery}
                    onChange={(e) => setEvalBattery(e.target.value)}
                    placeholder="Batería / Área"
                    className={inputCls}
                  />
                  <input
                    type="date"
                    value={evalDateISO}
                    onChange={(e) => setEvalDateISO(e.target.value)}
                    className={inputCls}
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Programar Evaluación
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div>
                  <p className={`mb-1.5 text-[11px] font-semibold ${mutedCls}`}>
                    Programadas en Planificación ({athletePendingEvals.length})
                  </p>
                  {athletePendingEvals.length === 0 ? (
                    <p className={mutedCls}>Sin evaluaciones programadas.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {athletePendingEvals.map((ev) => (
                        <div
                          key={ev.id}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                            isDark ? 'border-white/[0.08]' : 'border-slate-200'
                          }`}
                        >
                          <div>
                            <p className="font-semibold">{ev.testName}</p>
                            <p className={`text-[11px] ${mutedCls}`}>
                              {ev.battery} · Previsto: {ev.scheduledDateISO}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={!canCreateEdit}
                            onClick={() =>
                              onUpdateEvaluationLink(ev.id, {
                                status: ev.status === 'Pendiente' ? 'Realizada' : 'Pendiente',
                              })
                            }
                            className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                              ev.status === 'Realizada'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : 'bg-amber-500/15 text-amber-600'
                            }`}
                          >
                            {ev.status}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className={`mb-1.5 text-[11px] font-semibold ${mutedCls}`}>
                    Resultados Reales Registrados ({athleteSaludEvals.length})
                  </p>
                  {athleteSaludEvals.length === 0 ? (
                    <p className={mutedCls}>
                      No hay resultados cargados todavía (las evaluaciones pendientes no muestran valores simulados).
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {athleteSaludEvals.slice(0, 6).map((ev) => (
                        <div
                          key={ev.id}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                            isDark ? 'border-white/[0.08]' : 'border-slate-200'
                          }`}
                        >
                          <div>
                            <p className="font-semibold">{ev.testName}</p>
                            <p className={`text-[11px] ${mutedCls}`}>
                              {ev.dateISO} · {ev.evaluator || 'Staff'}
                            </p>
                          </div>
                          <span className="font-bold tabular-nums text-emerald-600">
                            {ev.value} {ev.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Individual Objectives + Coach Notes + Sessions */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
                <h4 className="mb-2 text-sm font-bold flex items-center gap-2">
                  <Target className="h-4 w-4 text-blue-600" />
                  Objetivos Individuales y del Plan ({athleteObjectives.length})
                </h4>
                {canCreateEdit && (
                  <form onSubmit={handleQuickIndividualObjective} className="mb-3 flex gap-2">
                    <input
                      type="text"
                      value={indObjTitle}
                      onChange={(e) => setIndObjTitle(e.target.value)}
                      placeholder="Nuevo objetivo individual..."
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={indObjTarget}
                      onChange={(e) => setIndObjTarget(e.target.value)}
                      placeholder="Meta"
                      className={`${inputCls} w-28`}
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white shrink-0"
                    >
                      +
                    </button>
                  </form>
                )}
                <div className="max-h-52 space-y-2 overflow-y-auto text-xs">
                  {athleteObjectives.length === 0 ? (
                    <p className={mutedCls}>Sin objetivos asignados.</p>
                  ) : (
                    athleteObjectives.map((obj) => (
                      <div
                        key={obj.id}
                        className={`rounded-xl border p-2.5 ${
                          isDark ? 'border-white/[0.08]' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">{obj.title}</span>
                          <span className="font-bold tabular-nums text-blue-600">
                            {obj.progressPct}%
                          </span>
                        </div>
                        <p className={`text-[11px] ${mutedCls}`}>
                          {obj.capacity} · Meta: {obj.targetValue} · {obj.status}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
                <h4 className="mb-2 text-sm font-bold flex items-center gap-2">
                  <MessageSquarePlus className="h-4 w-4 text-blue-600" />
                  Observaciones de Entrenadores ({athleteNotesList.length})
                </h4>
                {canCreateEdit && (
                  <form onSubmit={handleAddNote} className="mb-3 space-y-2">
                    <div className="flex gap-2">
                      <select
                        value={noteFocus}
                        onChange={(e) =>
                          setNoteFocus(e.target.value as PlanningAthleteNote['focusArea'])
                        }
                        className={`${inputCls} w-44`}
                      >
                        <option value="General">General</option>
                        <option value="Físico">Físico</option>
                        <option value="Técnico">Técnico</option>
                        <option value="Táctico">Táctico</option>
                        <option value="Carga / Bienestar">Carga / Bienestar</option>
                      </select>
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Nota u observación sobre el proceso..."
                        className={inputCls}
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white shrink-0"
                      >
                        Guardar
                      </button>
                    </div>
                  </form>
                )}
                <div className="max-h-52 space-y-2 overflow-y-auto text-xs">
                  {athleteNotesList.length === 0 ? (
                    <p className={mutedCls}>Sin observaciones cargadas.</p>
                  ) : (
                    athleteNotesList.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-2.5 ${
                          isDark ? 'border-white/[0.08]' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-blue-600">{n.focusArea}</span>
                          <span className={mutedCls}>
                            {n.dateISO} · {n.author}
                          </span>
                        </div>
                        <p className="mt-1">{n.note}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Assigned Sessions & Participation History */}
            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <h4 className="mb-2 text-sm font-bold flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                Sesiones Programadas e Historial de Participación ({athleteSessions.length})
              </h4>
              <div className="max-h-56 space-y-1.5 overflow-y-auto text-xs">
                {athleteSessions.length === 0 ? (
                  <p className={mutedCls}>Sin sesiones asignadas a su plan o categoría.</p>
                ) : (
                  athleteSessions.slice(0, 12).map((s) => {
                    const exec = athleteExecutions.find((e) => e.sessionId === s.id);
                    return (
                      <div
                        key={s.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                          isDark ? 'border-white/[0.08]' : 'border-slate-200'
                        }`}
                      >
                        <div>
                          <span className="font-bold">{s.dateISO}</span>
                          <span className={`mx-2 ${mutedCls}`}>·</span>
                          <span className="font-semibold">{s.title}</span>
                          <span className={`ml-2 text-[11px] ${mutedCls}`}>
                            ({s.durationMin} min · RPE {s.targetRpe})
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold">
                          {exec
                            ? `${exec.attendance} · ${exec.actualLoadAu} AU`
                            : s.status}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
