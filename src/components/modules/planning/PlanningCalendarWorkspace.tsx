import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Link2,
  MapPin,
  Plus,
  Users,
  X,
} from 'lucide-react';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  WEEK_DAYS_SHORT,
} from '../../../lib/categoriesUtils';
import { BookingSlot } from '../../../lib/bookingsUtils';
import {
  IntegratedExternalCompetition,
  IntegratedFacilitySpace,
  IntegratedStaffMember,
  detectScheduleAndVenueConflicts,
} from '../../../lib/planningIntegration';
import {
  PlannedSession,
  TrainingPlan,
  addDaysISO,
  getMondayISO,
} from '../../../lib/planningUtils';
import {
  PlanningCompetitionEvent,
  PlanningEvaluationLink,
  PlanningObjective,
} from '../../../lib/planningV3Store';

interface PlanningCalendarWorkspaceProps {
  isDark: boolean;
  todayISO: string;
  plans: TrainingPlan[];
  sessions: PlannedSession[];
  competitions: PlanningCompetitionEvent[];
  externalCompetitions: IntegratedExternalCompetition[];
  evaluationLinks: PlanningEvaluationLink[];
  objectives: PlanningObjective[];
  spaces: IntegratedFacilitySpace[];
  bookingSlots: BookingSlot[];
  disciplines: DisciplineRecord[];
  allCategories: CategoryDivisionRecord[];
  staff: IntegratedStaffMember[];
  canCreateEdit: boolean;
  onSelectSession: (sessionId: string) => void;
  onOpenSessionInStudio: (sessionId: string) => void;
  onRescheduleSession: (sessionId: string, newDateISO: string) => void;
  onQuickCreateSession: (dateISO: string) => void;
  onLinkSessionToTurnos: (session: PlannedSession) => void;
}

type CalendarViewMode = 'dia' | 'semana' | 'mes' | 'anio';
type ActivityTypeFilter =
  | 'all'
  | 'entrenamiento'
  | 'competencia'
  | 'evaluacion'
  | 'descanso'
  | 'objetivo';

interface CalendarEntry {
  id: string;
  dateISO: string;
  kind: 'entrenamiento' | 'competencia' | 'evaluacion' | 'descanso' | 'objetivo';
  title: string;
  subtitle: string;
  categoryName: string;
  discipline: string;
  responsible: string;
  timeRange: string;
  venue: string;
  sessionId?: string;
  draggable?: boolean;
  linkedBookingSlotId?: string;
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

function buildMonthGrid(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1);
  const startDow = firstDay.getDay();
  const offset = startDow === 0 ? -6 : 1 - startDow;
  const cells: Array<{ dateISO: string; dayNum: number; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(year, monthIndex, 1 + offset + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    cells.push({ dateISO: iso, dayNum: d.getDate(), inMonth: d.getMonth() === monthIndex });
  }
  return cells;
}

export const PlanningCalendarWorkspace: React.FC<PlanningCalendarWorkspaceProps> = ({
  isDark,
  todayISO,
  plans,
  sessions,
  competitions,
  externalCompetitions,
  evaluationLinks,
  objectives,
  spaces,
  bookingSlots,
  disciplines,
  allCategories,
  staff,
  canCreateEdit,
  onSelectSession,
  onOpenSessionInStudio,
  onRescheduleSession,
  onQuickCreateSession,
  onLinkSessionToTurnos,
}) => {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('mes');
  const [cursorISO, setCursorISO] = useState<string>(todayISO);
  const [disciplineFilter, setDisciplineFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [coachFilter, setCoachFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<ActivityTypeFilter>('all');
  const [selectedEntry, setSelectedEntry] = useState<CalendarEntry | null>(null);
  const [draggedSessionId, setDraggedSessionId] = useState<string | null>(null);
  const [pendingConflictMove, setPendingConflictMove] = useState<{
    session: PlannedSession;
    targetDateISO: string;
    conflicts: string[];
  } | null>(null);

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none'
    : 'rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const planById = useMemo(() => new Map(plans.map((p) => [p.id, p])), [plans]);

  const allEntries = useMemo<CalendarEntry[]>(() => {
    const items: CalendarEntry[] = [];

    sessions.forEach((s) => {
      if (planFilter !== 'all' && s.planId !== planFilter) return;
      const parentPlan = s.planId ? planById.get(s.planId) : undefined;
      const disc = parentPlan?.sport || '';
      const kind: CalendarEntry['kind'] = s.isRestDay
        ? 'descanso'
        : s.eventKind === 'Competencia' || s.eventKind === 'Partido'
        ? 'competencia'
        : s.eventKind === 'Evaluación'
        ? 'evaluacion'
        : 'entrenamiento';

      items.push({
        id: `ses_${s.id}`,
        dateISO: s.dateISO,
        kind,
        title: s.isRestDay ? `Descanso · ${s.title}` : s.title,
        subtitle: `${s.categoryName} · ${s.durationMin} min`,
        categoryName: s.categoryName,
        discipline: disc,
        responsible: s.responsible || parentPlan?.headCoach || '',
        timeRange: s.timeRange || 'Por definir',
        venue: s.venue || 'Por definir',
        sessionId: s.id,
        draggable: canCreateEdit,
        linkedBookingSlotId: s.linkedBookingSlotId,
      });
    });

    competitions.forEach((c) => {
      if (planFilter !== 'all' && c.planId !== planFilter) return;
      items.push({
        id: `comp_${c.id}`,
        dateISO: c.dateISO,
        kind: 'competencia',
        title: `${c.kind}: ${c.title}`,
        subtitle: `${c.categoryName} · ${c.opponentOrDetail || c.venue}`,
        categoryName: c.categoryName,
        discipline: c.discipline,
        responsible: '',
        timeRange: c.timeRange || 'Todo el día',
        venue: c.venue || 'Sede por definir',
      });
    });

    externalCompetitions.forEach((ec) => {
      items.push({
        id: ec.id,
        dateISO: ec.dateISO,
        kind: 'competencia',
        title: `${ec.kind}: ${ec.title}`,
        subtitle: `${ec.categoryName} (${ec.sourceModule})`,
        categoryName: ec.categoryName,
        discipline: ec.discipline,
        responsible: '',
        timeRange: 'Programado',
        venue: ec.venue,
      });
    });

    evaluationLinks.forEach((ev) => {
      if (planFilter !== 'all' && ev.planId !== planFilter) return;
      items.push({
        id: `ev_${ev.id}`,
        dateISO: ev.scheduledDateISO,
        kind: 'evaluacion',
        title: `Eval: ${ev.testName}`,
        subtitle: `${ev.athleteName} · ${ev.status}`,
        categoryName: ev.categoryName,
        discipline: '',
        responsible: '',
        timeRange: 'Evaluación física',
        venue: 'Gabinete / Campo',
      });
    });

    objectives.forEach((obj) => {
      if (planFilter !== 'all' && obj.planId !== planFilter) return;
      if (!obj.targetDateISO) return;
      items.push({
        id: `obj_${obj.id}`,
        dateISO: obj.targetDateISO,
        kind: 'objetivo',
        title: `Meta: ${obj.title}`,
        subtitle: `${obj.capacity} · ${obj.progressPct}%`,
        categoryName: obj.athleteName || 'Grupal',
        discipline: '',
        responsible: obj.responsible,
        timeRange: 'Fecha objetivo',
        venue: 'Seguimiento',
      });
    });

    return items.filter((it) => {
      if (typeFilter !== 'all' && it.kind !== typeFilter) return false;
      if (disciplineFilter !== 'all' && it.discipline && it.discipline !== disciplineFilter)
        return false;
      if (categoryFilter !== 'all' && it.categoryName !== categoryFilter) return false;
      if (coachFilter !== 'all' && it.responsible && !it.responsible.includes(coachFilter))
        return false;
      return true;
    });
  }, [
    canCreateEdit,
    categoryFilter,
    coachFilter,
    competitions,
    disciplineFilter,
    evaluationLinks,
    externalCompetitions,
    objectives,
    planById,
    planFilter,
    sessions,
    typeFilter,
  ]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    allEntries.forEach((e) => {
      const list = map.get(e.dateISO) || [];
      list.push(e);
      map.set(e.dateISO, list);
    });
    return map;
  }, [allEntries]);

  const cursorDate = new Date(`${cursorISO}T12:00:00`);
  const cursorYear = cursorDate.getFullYear();
  const cursorMonth = cursorDate.getMonth();

  const shiftCursor = (delta: number) => {
    if (viewMode === 'dia') {
      setCursorISO(addDaysISO(cursorISO, delta));
    } else if (viewMode === 'semana') {
      setCursorISO(addDaysISO(cursorISO, delta * 7));
    } else if (viewMode === 'mes') {
      const d = new Date(cursorYear, cursorMonth + delta, 1);
      setCursorISO(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
      );
    } else {
      setCursorISO(`${cursorYear + delta}-01-01`);
    }
  };

  const handleDropOnDate = (targetDateISO: string) => {
    if (!draggedSessionId || !canCreateEdit) return;
    const ses = sessions.find((s) => s.id === draggedSessionId);
    setDraggedSessionId(null);
    if (!ses || ses.dateISO === targetDateISO) return;

    const conflicts = detectScheduleAndVenueConflicts({
      sessions,
      bookingSlots,
      candidateSession: ses,
      targetDateISO,
    });

    if (conflicts.length > 0) {
      setPendingConflictMove({ session: ses, targetDateISO, conflicts });
      return;
    }
    onRescheduleSession(ses.id, targetDateISO);
  };

  const chipBg = (kind: CalendarEntry['kind']) => {
    switch (kind) {
      case 'entrenamiento':
        return 'bg-emerald-600 text-white';
      case 'competencia':
        return 'bg-rose-600 text-white';
      case 'evaluacion':
        return 'bg-cyan-600 text-white';
      case 'descanso':
        return 'bg-slate-500 text-white';
      case 'objetivo':
        return 'bg-violet-600 text-white';
    }
  };

  const selectedSession = useMemo(() => {
    if (!selectedEntry?.sessionId) return null;
    return sessions.find((s) => s.id === selectedEntry.sessionId) || null;
  }, [selectedEntry, sessions]);

  const monthCells = useMemo(
    () => buildMonthGrid(cursorYear, cursorMonth),
    [cursorYear, cursorMonth]
  );

  const weekDays = useMemo(() => {
    const mon = getMondayISO(cursorDate);
    return Array.from({ length: 7 }, (_, i) => addDaysISO(mon, i));
  }, [cursorISO]);

  return (
    <div className="space-y-4">
      {/* Toolbar + Filters */}
      <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftCursor(-1)}
              className={`rounded-xl border p-1.5 ${
                isDark ? 'border-white/[0.12] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorISO(todayISO)}
              className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                isDark ? 'border-white/[0.12] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => shiftCursor(1)}
              className={`rounded-xl border p-1.5 ${
                isDark ? 'border-white/[0.12] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <h3 className="ml-1 text-base font-bold">
              {viewMode === 'anio'
                ? `Año ${cursorYear}`
                : viewMode === 'dia'
                ? `Día ${cursorISO}`
                : `${MONTH_NAMES_ES[cursorMonth]} ${cursorYear}`}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex rounded-xl p-1 ${
                isDark ? 'bg-[#0B0E14]' : 'bg-slate-100'
              }`}
            >
              {(
                [
                  { id: 'dia', label: 'Día' },
                  { id: 'semana', label: 'Semana' },
                  { id: 'mes', label: 'Mes' },
                  { id: 'anio', label: 'Año' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    viewMode === m.id
                      ? 'bg-blue-600 text-white'
                      : isDark
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {canCreateEdit && (
              <button
                type="button"
                onClick={() => onQuickCreateSession(cursorISO)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Nueva sesión
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-5">
          <select
            value={disciplineFilter}
            onChange={(e) => setDisciplineFilter(e.target.value)}
            className={inputCls}
          >
            <option value="all">Todas las disciplinas</option>
            {disciplines.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={inputCls}
          >
            <option value="all">Todas las categorías</option>
            {allCategories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className={inputCls}
          >
            <option value="all">Todas las planificaciones</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={coachFilter}
            onChange={(e) => setCoachFilter(e.target.value)}
            className={inputCls}
          >
            <option value="all">Todo el cuerpo técnico</option>
            {staff.map((st) => (
              <option key={st.id} value={st.fullName}>
                {st.fullName}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ActivityTypeFilter)}
            className={inputCls}
          >
            <option value="all">Todos los tipos</option>
            <option value="entrenamiento">Entrenamientos</option>
            <option value="competencia">Competencias / Partidos</option>
            <option value="evaluacion">Evaluaciones</option>
            <option value="descanso">Días de descanso</option>
            <option value="objetivo">Hitos / Objetivos</option>
          </select>
        </div>
      </div>

      {/* Main Grid + Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className={`${selectedEntry ? 'xl:col-span-8' : 'xl:col-span-12'} rounded-2xl border p-4 ${surfaceCls}`}>
          {viewMode === 'mes' && (
            <div className="overflow-x-auto">
              <div className="min-w-[680px]">
                <div className="grid grid-cols-7 border-b border-slate-200 pb-2 text-center text-xs font-semibold dark:border-white/[0.08]">
                  {WEEK_DAYS_SHORT.map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 border-b border-l border-r border-slate-200 dark:divide-white/[0.06] dark:border-white/[0.06]">
                  {monthCells.map((cell) => {
                    const dayEntries = entriesByDate.get(cell.dateISO) || [];
                    const isToday = cell.dateISO === todayISO;
                    return (
                      <div
                        key={cell.dateISO}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropOnDate(cell.dateISO)}
                        className={`min-h-[96px] p-1.5 transition ${
                          !cell.inMonth
                            ? isDark
                              ? 'bg-[#0B0E14]/50 opacity-45'
                              : 'bg-slate-50/80 opacity-50'
                            : isDark
                            ? 'hover:bg-white/[0.02]'
                            : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between">
                          <span
                            className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-bold tabular-nums ${
                              isToday ? 'bg-blue-600 text-white' : ''
                            }`}
                          >
                            {cell.dayNum}
                          </span>
                          {canCreateEdit && cell.inMonth && (
                            <button
                              type="button"
                              onClick={() => onQuickCreateSession(cell.dateISO)}
                              title="Agregar sesión en esta fecha"
                              className={`rounded p-0.5 text-[11px] opacity-60 hover:opacity-100 ${mutedCls}`}
                            >
                              +
                            </button>
                          )}
                        </div>
                        <div className="space-y-1">
                          {dayEntries.slice(0, 3).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              draggable={Boolean(entry.draggable && entry.sessionId)}
                              onDragStart={() =>
                                entry.sessionId && setDraggedSessionId(entry.sessionId)
                              }
                              onClick={() => {
                                setSelectedEntry(entry);
                                if (entry.sessionId) onSelectSession(entry.sessionId);
                              }}
                              className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold ${chipBg(
                                entry.kind
                              )}`}
                              title={`${entry.title} · ${entry.timeRange} · ${entry.venue}`}
                            >
                              {entry.title}
                            </button>
                          ))}
                          {dayEntries.length > 3 && (
                            <button
                              type="button"
                              onClick={() => {
                                setCursorISO(cell.dateISO);
                                setViewMode('dia');
                              }}
                              className={`text-[10px] font-semibold ${mutedCls} hover:underline`}
                            >
                              +{dayEntries.length - 3} más
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {viewMode === 'semana' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
              {weekDays.map((iso, idx) => {
                const dayEntries = entriesByDate.get(iso) || [];
                const isToday = iso === todayISO;
                return (
                  <div
                    key={iso}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnDate(iso)}
                    className={`min-h-[260px] rounded-xl border p-2.5 ${
                      isToday
                        ? 'border-blue-600 bg-blue-500/5'
                        : isDark
                        ? 'border-white/[0.08] bg-[#0B0E14]'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between border-b pb-1.5 border-slate-200 dark:border-white/[0.08]">
                      <div>
                        <span className="text-xs font-bold">{WEEK_DAYS_SHORT[idx]}</span>
                        <span className={`ml-1.5 text-[11px] tabular-nums ${mutedCls}`}>
                          {iso.slice(5)}
                        </span>
                      </div>
                      {canCreateEdit && (
                        <button
                          type="button"
                          onClick={() => onQuickCreateSession(iso)}
                          className="text-xs font-bold text-blue-600"
                        >
                          +
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {dayEntries.map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          draggable={Boolean(entry.draggable && entry.sessionId)}
                          onDragStart={() =>
                            entry.sessionId && setDraggedSessionId(entry.sessionId)
                          }
                          onClick={() => {
                            setSelectedEntry(entry);
                            if (entry.sessionId) onSelectSession(entry.sessionId);
                          }}
                          className={`w-full rounded-lg p-2 text-left text-[11px] ${chipBg(entry.kind)}`}
                        >
                          <p className="font-bold line-clamp-2">{entry.title}</p>
                          <p className="mt-0.5 text-[10px] opacity-90">{entry.timeRange}</p>
                          <p className="text-[10px] opacity-85 truncate">{entry.venue}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'dia' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold">Agenda completa del {cursorISO}</h4>
                {canCreateEdit && (
                  <button
                    type="button"
                    onClick={() => onQuickCreateSession(cursorISO)}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar sesión
                  </button>
                )}
              </div>
              {(entriesByDate.get(cursorISO) || []).length === 0 ? (
                <p className={`py-10 text-center text-xs ${mutedCls}`}>
                  Sin actividades programadas para el {cursorISO}.
                </p>
              ) : (
                <div className="space-y-2">
                  {(entriesByDate.get(cursorISO) || []).map((entry) => (
                    <div
                      key={entry.id}
                      onClick={() => {
                        setSelectedEntry(entry);
                        if (entry.sessionId) onSelectSession(entry.sessionId);
                      }}
                      className={`cursor-pointer rounded-xl border p-3 transition ${
                        selectedEntry?.id === entry.id
                          ? 'border-blue-600 bg-blue-500/5'
                          : isDark
                          ? 'border-white/[0.08] hover:bg-white/[0.03]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${chipBg(entry.kind)}`}>
                            {entry.kind.toUpperCase()}
                          </span>
                          <span className="text-sm font-bold">{entry.title}</span>
                        </div>
                        <span className={`text-xs tabular-nums ${mutedCls}`}>
                          {entry.timeRange} · {entry.venue}
                        </span>
                      </div>
                      <p className={`mt-1 text-xs ${mutedCls}`}>
                        {entry.subtitle} {entry.responsible ? `· Resp: ${entry.responsible}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {viewMode === 'anio' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {MONTH_NAMES_ES.map((mName, mIdx) => {
                const prefix = `${cursorYear}-${String(mIdx + 1).padStart(2, '0')}`;
                const mEntries = allEntries.filter((e) => e.dateISO.startsWith(prefix));
                const entCount = mEntries.filter((e) => e.kind === 'entrenamiento').length;
                const compCount = mEntries.filter((e) => e.kind === 'competencia').length;
                const evalCount = mEntries.filter((e) => e.kind === 'evaluacion').length;
                return (
                  <button
                    key={mName}
                    type="button"
                    onClick={() => {
                      setCursorISO(`${prefix}-01`);
                      setViewMode('mes');
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      isDark
                        ? 'border-white/[0.08] bg-[#0B0E14] hover:border-blue-500'
                        : 'border-slate-200 bg-slate-50/70 hover:border-blue-500'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{mName}</span>
                      <span className="text-xs font-bold tabular-nums text-blue-600">
                        {mEntries.length}
                      </span>
                    </div>
                    <div className={`mt-2 space-y-0.5 text-[11px] tabular-nums ${mutedCls}`}>
                      <div>Entrenamientos: {entCount}</div>
                      <div>Competencias: {compCount}</div>
                      <div>Evaluaciones: {evalCount}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Inspector */}
        {selectedEntry && (
          <div className={`xl:col-span-4 rounded-2xl border p-4 ${surfaceCls}`}>
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${chipBg(selectedEntry.kind)}`}>
                  {selectedEntry.kind.toUpperCase()}
                </span>
                <h4 className="mt-1.5 text-sm font-bold">{selectedEntry.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className={`rounded-lg p-1 ${mutedCls}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-blue-600" />
                <span>Fecha: {selectedEntry.dateISO}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                <span>Horario: {selectedEntry.timeRange}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-blue-600" />
                <span>Espacio: {selectedEntry.venue}</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-blue-600" />
                <span>Categoría: {selectedEntry.categoryName}</span>
              </div>
              {selectedEntry.responsible && (
                <p className={mutedCls}>Responsable: {selectedEntry.responsible}</p>
              )}
            </div>

            {selectedSession && (
              <div className="mt-4 space-y-2 border-t pt-3 border-slate-200 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => onOpenSessionInStudio(selectedSession.id)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Abrir en Planificador de Sesiones
                </button>
                <button
                  type="button"
                  onClick={() => onLinkSessionToTurnos(selectedSession)}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    selectedSession.linkedBookingSlotId
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                      : isDark
                      ? 'border-white/[0.12] text-slate-200 hover:bg-white/[0.05]'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {selectedSession.linkedBookingSlotId
                    ? 'Sincronizado en Turnos (Actualizar)'
                    : 'Reservar / Vincular en Turnos'}
                </button>
              </div>
            )}

            {/* Available Spaces snapshot */}
            {spaces.length > 0 && (
              <div className="mt-4 border-t pt-3 border-slate-200 dark:border-white/[0.08]">
                <p className={`mb-1.5 text-[11px] font-semibold ${mutedCls}`}>
                  Espacios e Instalaciones ({spaces.length})
                </p>
                <div className="max-h-36 space-y-1 overflow-y-auto text-[11px]">
                  {spaces.map((sp) => (
                    <div key={sp.id} className="flex items-center justify-between">
                      <span className="truncate">{sp.name}</span>
                      <span className={sp.status === 'Operativa' ? 'text-emerald-600' : mutedCls}>
                        {sp.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Conflict Confirmation Modal */}
      {pendingConflictMove && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-2xl border p-5 ${surfaceCls}`}>
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <h4 className="text-sm font-bold">Conflicto detectado al reprogramar</h4>
                <p className={`mt-1 text-xs ${mutedCls}`}>
                  Mover "{pendingConflictMove.session.title}" al {pendingConflictMove.targetDateISO} presenta los siguientes avisos:
                </p>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              {pendingConflictMove.conflicts.map((c, idx) => (
                <li key={idx}>• {c}</li>
              ))}
            </ul>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingConflictMove(null)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  isDark ? 'border-white/[0.12] text-slate-300' : 'border-slate-200 text-slate-700'
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onRescheduleSession(
                    pendingConflictMove.session.id,
                    pendingConflictMove.targetDateISO
                  );
                  setPendingConflictMove(null);
                }}
                className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Reprogramar de todas formas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
