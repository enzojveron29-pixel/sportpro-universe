import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Trash2,
  UserCheck,
  Users,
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
import { CategoryDivisionRecord } from '../../../lib/categoriesUtils';
import {
  PlanAssignment,
  PlannedSession,
  SessionExecutionLog,
  TrainingPlan,
} from '../../../lib/planningUtils';
import { CrimsonSectionBanner, NeonKpiCard } from '../shared/NeonArenaCard';

interface AssignmentsTrackingTabProps {
  isDark: boolean;
  mode: 'assignments' | 'tracking';
  userName: string;
  canAssign: boolean;
  canLogExecution: boolean;
  plans: TrainingPlan[];
  sessions: PlannedSession[];
  categories: CategoryDivisionRecord[];
  rosterNames: string[];
  assignments: PlanAssignment[];
  executions: SessionExecutionLog[];
  onCreateAssignment: (asg: PlanAssignment) => void;
  onDeleteAssignment: (id: string) => void;
  onUpsertExecution: (exec: SessionExecutionLog) => void;
}

export const AssignmentsTrackingTab: React.FC<AssignmentsTrackingTabProps> = ({
  isDark,
  mode,
  userName,
  canAssign,
  canLogExecution,
  plans,
  sessions,
  categories,
  rosterNames,
  assignments,
  executions,
  onCreateAssignment,
  onDeleteAssignment,
  onUpsertExecution,
}) => {
  const [viewPersona, setViewPersona] = useState<'coach' | 'athlete'>('coach');
  const [planId, setPlanId] = useState<string>(plans[0]?.id || '');
  const [targetType, setTargetType] = useState<PlanAssignment['targetType']>('Categoría');
  const [targetLabel, setTargetLabel] = useState<string>(categories[0]?.name || 'Plantel Superior');
  const [allowAthleteEdit, setAllowAthleteEdit] = useState(true);

  // Athlete execution logging
  const [selectedSessionId, setSelectedSessionId] = useState<string>(sessions[0]?.id || '');
  const [selectedAthleteName, setSelectedAthleteName] = useState<string>(
    rosterNames[0] || userName || 'Deportista Activo'
  );
  const [actualDurationMin, setActualDurationMin] = useState<number>(
    sessions[0]?.durationMin || 75
  );
  const [actualRpe, setActualRpe] = useState<number>(sessions[0]?.targetRpe || 7);
  const [attendance, setAttendance] = useState<SessionExecutionLog['attendance']>('Presente');
  const [checkedSlots, setCheckedSlots] = useState<string[]>([]);
  const [athleteComment, setAthleteComment] = useState('');
  const [actualWeights, setActualWeights] = useState<Record<string, number>>({});

  // Tracking filter
  const [trackingGroupFilter, setTrackingGroupFilter] = useState<string>('all');

  const cardCls = isDark
    ? 'sp-neon-card bg-[#0B0F18] text-slate-100'
    : 'sp-neon-card bg-white text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || sessions[0] || null;

  const filteredExecutions = useMemo(() => {
    if (trackingGroupFilter === 'all') return executions;
    return executions.filter(
      (e) =>
        e.categoryName === trackingGroupFilter ||
        e.groupName === trackingGroupFilter ||
        e.athleteName === trackingGroupFilter
    );
  }, [executions, trackingGroupFilter]);

  const trackingStats = useMemo(() => {
    const plannedCount = sessions.filter((s) => !s.isRestDay).length;
    const completedCount = filteredExecutions.filter((e) => e.status === 'Completada').length;
    const pendingCount = Math.max(0, plannedCount - completedCount);
    const totalPlannedAu = filteredExecutions.reduce((s, e) => s + (e.plannedLoadAu || 0), 0);
    const totalActualAu = filteredExecutions.reduce((s, e) => s + (e.actualLoadAu || 0), 0);
    const avgRpe =
      filteredExecutions.length > 0
        ? (
            filteredExecutions.reduce((s, e) => s + (e.actualRpe || 0), 0) /
            filteredExecutions.length
          ).toFixed(1)
        : '0.0';
    const avgDur =
      filteredExecutions.length > 0
        ? Math.round(
            filteredExecutions.reduce((s, e) => s + (e.actualDurationMin || 0), 0) /
              filteredExecutions.length
          )
        : 0;

    return {
      plannedCount,
      completedCount,
      pendingCount,
      compliancePct: plannedCount > 0 ? Math.min(100, Math.round((completedCount / plannedCount) * 100)) : 0,
      totalPlannedAu,
      totalActualAu,
      avgRpe,
      avgDur,
    };
  }, [sessions, filteredExecutions]);

  const chartComparison = useMemo(
    () =>
      filteredExecutions.slice(0, 10).map((e) => ({
        name: e.athleteName.split(' ')[0] || e.dateISO.slice(5),
        Planificado: e.plannedLoadAu,
        Ejecutado: e.actualLoadAu,
      })),
    [filteredExecutions]
  );

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAssign || !targetLabel.trim()) return;
    const plan = plans.find((p) => p.id === planId) || plans[0];
    if (!plan) return;
    const matchedCat =
      targetType === 'Categoría' || targetType === 'División'
        ? categories.find((c) => c.name.toLowerCase() === targetLabel.trim().toLowerCase())
        : undefined;
    const safeEnd =
      plan.endDateISO < plan.startDateISO ? plan.startDateISO : plan.endDateISO;
    onCreateAssignment({
      id: `asg_${Date.now()}`,
      planId: plan.id,
      planName: plan.name,
      targetType,
      targetId: matchedCat?.id || targetLabel.toLowerCase().replace(/\s+/g, '_'),
      targetLabel: matchedCat?.name || targetLabel.trim(),
      startDateISO: plan.startDateISO,
      endDateISO: safeEnd,
      allowAthleteLoadEdit: allowAthleteEdit,
      status: 'Activa',
      assignedBy: userName,
      assignedAtISO: new Date().toISOString(),
    });
  };

  const handleLogExecutionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSession || !canLogExecution) return;
    const safeDuration = Math.max(1, Number(actualDurationMin) || 1);
    const safeRpe = Math.min(10, Math.max(1, Number(actualRpe) || 1));
    const actualsMap: SessionExecutionLog['exerciseActuals'] = {};
    Object.entries(actualWeights).forEach(([slotId, kg]) => {
      actualsMap[slotId] = { actualLoadKg: Math.max(0, Number(kg) || 0), actualRpe: safeRpe };
    });

    const isFull =
      checkedSlots.length >= selectedSession.exercises.length &&
      selectedSession.exercises.length > 0;

    onUpsertExecution({
      id: `exec_${selectedSession.id}_${selectedAthleteName.replace(/\s+/g, '_')}`,
      planId: selectedSession.planId || plans[0]?.id || 'plan_1',
      sessionId: selectedSession.id,
      sessionTitle: selectedSession.title,
      athleteId: selectedAthleteName.toLowerCase().replace(/\s+/g, '_'),
      athleteName: selectedAthleteName,
      categoryName: selectedSession.categoryName,
      groupName: selectedSession.groupName || 'Principal',
      dateISO: selectedSession.dateISO,
      status: attendance === 'Ausente' ? 'Ausente' : isFull || checkedSlots.length === 0 ? 'Completada' : 'Parcial',
      attendance,
      plannedDurationMin: selectedSession.durationMin,
      actualDurationMin: safeDuration,
      plannedLoadAu: selectedSession.loadAu,
      actualRpe: safeRpe,
      actualLoadAu: safeDuration * safeRpe,
      completedSlotIds: checkedSlots,
      exerciseActuals: actualsMap,
      athleteComment,
      coachFeedback: '',
      loggedAtISO: new Date().toISOString(),
    });
    setAthleteComment('');
  };

  const targetSuggestions = useMemo(() => {
    if (targetType === 'Deportista') return rosterNames;
    if (targetType === 'Categoría' || targetType === 'División') return categories.map((c) => c.name);
    if (targetType === 'Grupo') return ['Grupo A · Titulares', 'Grupo B · Rotación', 'Grupo Rehabilitación'];
    return ['Plantel Institucional Completo'];
  }, [targetType, rosterNames, categories]);

  return (
    <div className="space-y-5">
      {mode === 'assignments' && (
        <>
          {/* Coach vs Athlete View Switch */}
          <CrimsonSectionBanner
            icon={<Users className="h-4 w-4" />}
            title="Asignación de Planificaciones & Vista Dual"
            subtitle="Asigna planes a categorías o registra ejecución real sin alterar el plan maestro"
            helpId="planificaciones.asignaciones"
            rightSlot={
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setViewPersona('coach')}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer border ${
                    viewPersona === 'coach'
                      ? 'bg-white text-rose-700 border-white'
                      : 'bg-black/35 text-white border-white/25 hover:bg-black/55'
                  }`}
                >
                  Vista Entrenador (Asignaciones)
                </button>
                <button
                  type="button"
                  onClick={() => setViewPersona('athlete')}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer border ${
                    viewPersona === 'athlete'
                      ? 'bg-white text-rose-700 border-white'
                      : 'bg-black/35 text-white border-white/25 hover:bg-black/55'
                  }`}
                >
                  Vista Deportista (Ejecución & Registro)
                </button>
              </div>
            }
          />

          {viewPersona === 'coach' ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <form
                onSubmit={handleAssignSubmit}
                className={`space-y-3 rounded-2xl border p-5 lg:col-span-5 ${cardCls}`}
              >
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-rose-500">
                  Nueva Asignación de Planificación
                </h3>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Planificación</label>
                  <select value={planId} onChange={(e) => setPlanId(e.target.value)} className={inputCls}>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Destinatario</label>
                  <select
                    value={targetType}
                    onChange={(e) => {
                      const nextType = e.target.value as PlanAssignment['targetType'];
                      setTargetType(nextType);
                    }}
                    className={inputCls}
                  >
                    <option value="Deportista">Deportista individual</option>
                    <option value="Equipo">Equipo</option>
                    <option value="Categoría">Categoría</option>
                    <option value="División">División</option>
                    <option value="Grupo">Grupo</option>
                    <option value="Institución">Institución completa</option>
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>
                    Nombre / Selección de Destinatario
                  </label>
                  <input
                    list="sp_assign_targets"
                    value={targetLabel}
                    onChange={(e) => setTargetLabel(e.target.value)}
                    className={inputCls}
                  />
                  <datalist id="sp_assign_targets">
                    {targetSuggestions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={allowAthleteEdit}
                    onChange={(e) => setAllowAthleteEdit(e.target.checked)}
                    className="accent-rose-600"
                  />
                  Permitir al deportista registrar cargas reales y RPE sin alterar plan maestro
                </label>
                <button
                  type="submit"
                  disabled={!canAssign}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  Asignar Planificación
                </button>
              </form>

              <div className={`rounded-2xl border p-5 lg:col-span-7 ${cardCls}`}>
                <h3 className="mb-3 font-display text-sm font-bold">Asignaciones Vigentes ({assignments.length})</h3>
                <div className="space-y-2.5">
                  {assignments.map((a) => (
                    <div
                      key={a.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                        isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'
                      }`}
                    >
                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase text-rose-500">
                          {a.targetType} · {a.status}
                        </span>
                        <p className="text-sm font-bold">{a.targetLabel}</p>
                        <p className={`tabular-nums ${mutedCls}`}>
                          {a.planName} · {a.startDateISO} → {a.endDateISO}
                        </p>
                      </div>
                      {canAssign && (
                        <button
                          type="button"
                          onClick={() => onDeleteAssignment(a.id)}
                          className="rounded p-1.5 text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Athlete Execution View (non-destructive logging) */
            <form onSubmit={handleLogExecutionSubmit} className={`space-y-4 rounded-2xl border p-5 ${cardCls}`}>
              <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                <div>
                  <h3 className="font-display text-base font-bold">
                    Vista de Ejecución del Deportista (No modifica el plan maestro)
                  </h3>
                  <p className={`text-xs ${mutedCls}`}>
                    Marca ejercicios completados, registra cargas reales utilizadas, RPE percibido y comentarios.
                  </p>
                </div>
                <select
                  value={selectedAthleteName}
                  onChange={(e) => setSelectedAthleteName(e.target.value)}
                  className={`${inputCls} w-60 font-semibold`}
                >
                  {(rosterNames.length > 0 ? rosterNames : userName ? [userName] : []).map(
                    (n) => (
                      <option key={n} value={n}>{n}</option>
                    )
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Sesión asignada</label>
                  <select
                    value={selectedSession?.id || ''}
                    onChange={(e) => {
                      setSelectedSessionId(e.target.value);
                      const ses = sessions.find((s) => s.id === e.target.value);
                      if (ses) {
                        setActualDurationMin(ses.durationMin);
                        setActualRpe(ses.targetRpe);
                      }
                    }}
                    className={inputCls}
                  >
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.dateISO} · {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Duración Real (min)</label>
                  <input
                    type="number"
                    min={1}
                    value={actualDurationMin}
                    onChange={(e) => setActualDurationMin(Number(e.target.value) || 0)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>RPE Percibido (1-10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={actualRpe}
                    onChange={(e) => setActualRpe(Math.max(1, Math.min(10, Number(e.target.value) || 5)))}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>

              {selectedSession && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-rose-500">
                    Ejercicios de la Sesión ({selectedSession.exercises.length})
                  </p>
                  {selectedSession.exercises.map((slot) => {
                    const checked = checkedSlots.includes(slot.id);
                    return (
                      <div
                        key={slot.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                          isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'
                        }`}
                      >
                        <label className="flex flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCheckedSlots((prev) =>
                                prev.includes(slot.id)
                                  ? prev.filter((id) => id !== slot.id)
                                  : [...prev, slot.id]
                              )
                            }
                            className="h-4 w-4 accent-rose-600"
                          />
                          <div>
                            <p className="font-bold">{slot.exerciseName}</p>
                            <p className={mutedCls}>
                              Planificado: {slot.sets || 3}x{slot.reps || slot.setsReps} ·{' '}
                              {slot.technicalCues || slot.notes}
                            </p>
                          </div>
                        </label>
                        <div className="flex items-center gap-2">
                          <span className={mutedCls}>Carga real (kg):</span>
                          <input
                            type="number"
                            step="0.5"
                            value={actualWeights[slot.id] ?? ''}
                            onChange={(e) =>
                              setActualWeights((prev) => ({
                                ...prev,
                                [slot.id]: Number(e.target.value) || 0,
                              }))
                            }
                            placeholder={slot.loadKg ? String(slot.loadKg) : 'kg'}
                            className={`${inputCls} w-20 font-mono`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Asistencia</label>
                  <select
                    value={attendance}
                    onChange={(e) => setAttendance(e.target.value as SessionExecutionLog['attendance'])}
                    className={inputCls}
                  >
                    <option value="Presente">Presente</option>
                    <option value="Diferenciado">Diferenciado</option>
                    <option value="Ausente">Ausente</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Comentarios y sensaciones</label>
                  <input
                    value={athleteComment}
                    onChange={(e) => setAthleteComment(e.target.value)}
                    placeholder="Sensación de piernas, fatiga, dolor localizado o feedback..."
                    className={inputCls}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!canLogExecution}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4" />
                Registrar Ejecución Real (Carga: {actualDurationMin * actualRpe} AU)
              </button>
            </form>
          )}
        </>
      )}

      {mode === 'tracking' && (
        <>
          {/* Planned vs Executed Header & Filters */}
          <CrimsonSectionBanner
            icon={<ClipboardCheck className="h-4 w-4" />}
            title="Seguimiento & Control: Planificado vs Ejecutado"
            subtitle="Cumplimiento de sesiones, cargas AU y feedback real del plantel"
            helpId="planificaciones.seguimiento"
            rightSlot={
              <select
                value={trackingGroupFilter}
                onChange={(e) => setTrackingGroupFilter(e.target.value)}
                className="w-64 rounded-xl border border-white/25 bg-black/40 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-white"
              >
                <option value="all">Todos los grupos y deportistas</option>
                {Array.from(
                  new Set(executions.flatMap((e) => [e.categoryName, e.athleteName]).filter(Boolean))
                ).map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            }
          />

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { helpId: 'planificaciones.kpi_planificadas', label: 'Sesiones Planificadas', val: trackingStats.plannedCount, neon: '#3B7DDD' },
              { helpId: 'planificaciones.kpi_realizadas', label: 'Sesiones Realizadas', val: trackingStats.completedCount, neon: '#2E8B6D' },
              { helpId: 'planificaciones.kpi_pendientes', label: 'Pendientes', val: trackingStats.pendingCount, neon: '#C96846' },
              { helpId: 'planificaciones.kpi_cumplimiento', label: 'Cumplimiento %', val: `${trackingStats.compliancePct}%`, neon: '#C83246' },
              { helpId: 'planificaciones.kpi_rpe', label: 'RPE Promedio Real', val: trackingStats.avgRpe, neon: '#735EC2' },
              { helpId: 'planificaciones.kpi_duracion', label: 'Duración Media Real', val: `${trackingStats.avgDur} min`, neon: '#C68A32' },
            ].map((k, idx) => (
              <NeonKpiCard
                key={k.label}
                label={k.label}
                value={k.val}
                accentColor={k.neon}
                indexSeed={idx}
                helpId={k.helpId}
              />
            ))}
          </div>

          {/* Chart Planificado vs Ejecutado */}
          <div className={`rounded-2xl border p-5 ${cardCls}`}>
            <h3 className="mb-3 font-display text-sm font-bold">
              Comparativa Volumen & Carga Planificada vs Ejecutada (AU)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: isDark ? '#f1f5f9' : '#0f172a',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="Planificado" fill="#64748b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Ejecutado" fill="#C83246" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Execution History Table */}
          <div className={`rounded-2xl border p-5 ${cardCls}`}>
            <h3 className="mb-3 font-display text-sm font-bold">
              Historial de Cumplimiento y Registros ({filteredExecutions.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className={mutedCls}>
                  <tr className={`border-b ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                    <th className="py-2 pr-3">Fecha</th>
                    <th className="py-2 pr-3">Deportista</th>
                    <th className="py-2 pr-3">Sesión</th>
                    <th className="py-2 pr-3">Asistencia</th>
                    <th className="py-2 pr-3">Duración (Plan/Real)</th>
                    <th className="py-2 pr-3">Carga (Plan/Real)</th>
                    <th className="py-2 pr-3">RPE</th>
                    <th className="py-2">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExecutions.map((ex) => (
                    <tr key={ex.id} className={`border-b ${isDark ? 'border-white/[0.06]' : 'border-slate-200/70'}`}>
                      <td className="py-2.5 pr-3 font-mono">{ex.dateISO}</td>
                      <td className="py-2.5 pr-3 font-semibold">{ex.athleteName}</td>
                      <td className="py-2.5 pr-3">{ex.sessionTitle}</td>
                      <td className="py-2.5 pr-3">{ex.attendance}</td>
                      <td className="py-2.5 pr-3 font-mono">
                        {ex.plannedDurationMin}m / {ex.actualDurationMin}m
                      </td>
                      <td className="py-2.5 pr-3 font-mono">
                        {ex.plannedLoadAu} / {ex.actualLoadAu} AU
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{ex.actualRpe}/10</td>
                      <td className="py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            ex.status === 'Completada'
                              ? 'text-emerald-400'
                              : ex.status === 'Ausente'
                              ? 'text-rose-400'
                              : 'text-amber-400'
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          {ex.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
