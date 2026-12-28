import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  ClipboardPaste,
  Copy,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  CategoryDivisionRecord,
  TrainingAreaRecord,
  WEEK_DAYS_SHORT,
  WeekDayShort,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import {
  PlannedSession,
  addDaysISO,
  getMondayISO,
  getWeekDayShortFromISO,
} from '../../../lib/planningUtils';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface WeeklyMonthlyCalendarTabProps {
  isDark: boolean;
  sessions: PlannedSession[];
  allCategories?: CategoryDivisionRecord[];
  trainingAreas?: TrainingAreaRecord[];
  onOpenSession: (sessionId: string) => void;
  onCreateSessionOnDate: (dateISO: string, options?: { isRestDay?: boolean; competitionLabel?: string }) => void;
  onUpdateSession: (sessionId: string, patch: Partial<PlannedSession>) => void;
  onDuplicateSessionToDate: (session: PlannedSession, targetDateISO: string) => void;
  onCopyPasteWeek: (sourceMondayISO: string, targetMondayISO: string) => void;
  onOpenAIWeekly: (weekMondayISO: string) => void;
  onCreateWorkoutInLab?: (session: PlannedSession) => void;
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

export const WeeklyMonthlyCalendarTab: React.FC<WeeklyMonthlyCalendarTabProps> = ({
  isDark,
  sessions,
  allCategories = [],
  trainingAreas = [],
  onOpenSession,
  onCreateSessionOnDate,
  onUpdateSession,
  onDuplicateSessionToDate,
  onCopyPasteWeek,
  onOpenAIWeekly,
  onCreateWorkoutInLab,
}) => {
  const [subMode, setSubMode] = useState<'weekly' | 'monthly'>('weekly');
  const [weekMondayISO, setWeekMondayISO] = useState<string>(() => getMondayISO());
  const [copiedWeekISO, setCopiedWeekISO] = useState<string | null>(null);
  const [draggedSessionId, setDraggedSessionId] = useState<string | null>(null);
  const [areaFilter, setAreaFilter] = useState<string>('all');

  const now = new Date();
  const [monthCursor, setMonthCursor] = useState<{ year: number; month: number }>({
    year: now.getFullYear(),
    month: now.getMonth(),
  });

  const cardCls = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const weekDays = useMemo(
    () =>
      WEEK_DAYS_SHORT.map((label, idx) => ({
        dayLabel: label,
        dateISO: addDaysISO(weekMondayISO, idx),
      })),
    [weekMondayISO]
  );

  const prevWeekISO = addDaysISO(weekMondayISO, -7);

  const visibleSessions = useMemo(
    () =>
      areaFilter === 'all'
        ? sessions
        : sessions.filter((s) => s.areaId === areaFilter),
    [sessions, areaFilter]
  );

  const currentWeekSessions = useMemo(
    () =>
      visibleSessions.filter(
        (s) => s.dateISO >= weekMondayISO && s.dateISO <= addDaysISO(weekMondayISO, 6)
      ),
    [visibleSessions, weekMondayISO]
  );

  const prevWeekSessions = useMemo(
    () =>
      visibleSessions.filter(
        (s) => s.dateISO >= prevWeekISO && s.dateISO <= addDaysISO(prevWeekISO, 6)
      ),
    [visibleSessions, prevWeekISO]
  );

  // Automations for current week
  const weekAutomation = useMemo(() => {
    const activeTrainingSessions = currentWeekSessions.filter((s) => !s.isRestDay);
    const totalMinutes = activeTrainingSessions.reduce((sum, s) => sum + (s.durationMin || 0), 0);
    const totalLoadAu = activeTrainingSessions.reduce((sum, s) => sum + (s.loadAu || 0), 0);
    const prevMinutes = prevWeekSessions
      .filter((s) => !s.isRestDay)
      .reduce((sum, s) => sum + (s.durationMin || 0), 0);
    const prevLoadAu = prevWeekSessions
      .filter((s) => !s.isRestDay)
      .reduce((sum, s) => sum + (s.loadAu || 0), 0);

    const daysWithAny = new Set(currentWeekSessions.map((s) => s.dateISO));
    const emptyDays = weekDays.filter((d) => !daysWithAny.has(d.dateISO)).map((d) => d.dayLabel);

    const objCount: Record<string, number> = {};
    activeTrainingSessions.forEach((s) => {
      const key = s.mdTag || 'General';
      objCount[key] = (objCount[key] || 0) + 1;
    });

    return {
      sessionCount: activeTrainingSessions.length,
      totalMinutes,
      totalLoadAu,
      deltaLoadAu: totalLoadAu - prevLoadAu,
      deltaMin: totalMinutes - prevMinutes,
      emptyDays,
      objDistribution: Object.entries(objCount),
    };
  }, [currentWeekSessions, prevWeekSessions, weekDays]);

  // Monthly grid computation
  const monthGridCells = useMemo(() => {
    const firstDay = new Date(monthCursor.year, monthCursor.month, 1);
    const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const cells: Array<{ dateISO: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ dateISO: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(monthCursor.month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateISO: `${monthCursor.year}-${mm}-${dd}`, dayNum: d });
    }
    while (cells.length % 7 !== 0) cells.push({ dateISO: null, dayNum: null });
    return cells;
  }, [monthCursor]);

  const handleDropToDate = (targetDateISO: string, targetDayLabel?: WeekDayShort) => {
    if (!draggedSessionId) return;
    onUpdateSession(draggedSessionId, {
      dateISO: targetDateISO,
      dayLabel: targetDayLabel || getWeekDayShortFromISO(targetDateISO),
    });
    setDraggedSessionId(null);
  };

  return (
    <div className="space-y-5">
      {/* Mode Switch & Controls */}
      <div
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        className={`flex flex-wrap items-center justify-between gap-3 p-4 ${cardCls}`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubMode('weekly')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              subMode === 'weekly'
                ? 'bg-rose-600 text-white'
                : isDark
                ? 'bg-[#0B0E14] text-slate-300 hover:bg-[#182032]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Planificador Semanal (7 Días)
          </button>
          <button
            type="button"
            onClick={() => setSubMode('monthly')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              subMode === 'monthly'
                ? 'bg-rose-600 text-white'
                : isDark
                ? 'bg-[#0B0E14] text-slate-300 hover:bg-[#182032]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Calendario Mensual
          </button>
        </div>

        {subMode === 'weekly' ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekMondayISO(addDaysISO(weekMondayISO, -7))}
              className={`rounded-xl border p-2 ${isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs font-bold tabular-nums">
              Semana {weekMondayISO} → {addDaysISO(weekMondayISO, 6)}
            </span>
            <button
              type="button"
              onClick={() => setWeekMondayISO(addDaysISO(weekMondayISO, 7))}
              className={`rounded-xl border p-2 ${isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCopiedWeekISO(weekMondayISO)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
              }`}
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              Copiar Semana
            </button>
            {copiedWeekISO && copiedWeekISO !== weekMondayISO && (
              <button
                type="button"
                onClick={() => onCopyPasteWeek(copiedWeekISO, weekMondayISO)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Pegar desde {copiedWeekISO}
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenAIWeekly(weekMondayISO)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-600 hover:text-white transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Distribución IA
            </button>
            {trainingAreas.length > 0 && (
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                  isDark ? 'border-white/[0.10] bg-[#0B0E14] text-slate-200' : 'border-slate-200/90 bg-white text-slate-800'
                }`}
              >
                <option value="all">Todas las áreas</option>
                {trainingAreas.map((a) => (
                  <option key={a.id} value={a.id}>
                    Área: {a.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setMonthCursor((c) =>
                  c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }
                )
              }
              className={`rounded-xl border p-2 ${isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[160px] text-center font-display text-sm font-bold">
              {MONTH_NAMES_ES[monthCursor.month]} {monthCursor.year}
            </span>
            <button
              type="button"
              onClick={() =>
                setMonthCursor((c) =>
                  c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }
                )
              }
              className={`rounded-xl border p-2 ${isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {subMode === 'weekly' && (
        <>
          {/* Weekly Automations & Week-over-Week Comparison */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
            <NeonKpiCard
              label="Sesiones Semana"
              value={weekAutomation.sessionCount}
              accentColor="#C83246"
              visualKey="sesiones entrenamiento"
              indexSeed={0}
              helpId="planificaciones.kpi_sem_sesiones"
            />
            <NeonKpiCard
              label="Suma Minutos"
              value={`${weekAutomation.totalMinutes} min`}
              subtitle={`${weekAutomation.deltaMin >= 0 ? `+${weekAutomation.deltaMin}` : weekAutomation.deltaMin} min vs sem. ant.`}
              subtitleAccent
              accentColor="#3B7DDD"
              visualKey="calendario tiempo"
              indexSeed={1}
              helpId="planificaciones.kpi_sem_minutos"
            />
            <NeonKpiCard
              label="Volumen Semanal"
              value={`${weekAutomation.totalLoadAu.toLocaleString()} AU`}
              subtitle={`${weekAutomation.deltaLoadAu >= 0 ? `+${weekAutomation.deltaLoadAu}` : weekAutomation.deltaLoadAu} AU vs anterior`}
              subtitleAccent
              accentColor="#2E8B6D"
              visualKey="volumen carga velocidad"
              indexSeed={2}
              helpId="planificaciones.kpi_sem_volumen"
            />
            <NeonKpiCard
              label="Distribución MD"
              value={weekAutomation.objDistribution.map(([k, v]) => `${k}:${v}`).join(' · ') || 'Sin carga'}
              valueClassName="text-sm sm:text-base leading-snug"
              accentColor="#735EC2"
              visualKey="táctica pizarra"
              indexSeed={3}
              helpId="planificaciones.kpi_sem_md"
            />
            <NeonKpiCard
              label="Días sin actividad"
              value={weekAutomation.emptyDays.length > 0 ? weekAutomation.emptyDays.join(', ') : 'Semana completa'}
              valueClassName="text-sm sm:text-base leading-snug"
              accentColor="#C96846"
              visualKey="alerta descanso"
              indexSeed={4}
              helpId="planificaciones.kpi_sem_libres"
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
            />
          </div>

          {/* 7-Day Interactive Board */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-7">
            {weekDays.map((day, dIdx) => {
              const daySessions = currentWeekSessions.filter((s) => s.dateISO === day.dateISO);
              const dayLoad = daySessions.reduce((a, b) => a + (b.isRestDay ? 0 : b.loadAu), 0);
              const dayAccents = ['#C83246', '#2E8B6D', '#3B7DDD', '#735EC2', '#C96846', '#2B8499', '#C68A32'];
              return (
                <div
                  key={day.dateISO}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropToDate(day.dateISO, day.dayLabel)}
                  style={{ '--neon-accent': dayAccents[dIdx % dayAccents.length] } as React.CSSProperties}
                  className={`flex min-h-[340px] flex-col justify-between p-3 ${cardCls}`}
                >
                  <div>
                    <div className={`mb-2 flex items-center justify-between border-b pb-2 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                      <div>
                        <p className="font-display text-sm font-bold">{day.dayLabel}</p>
                        <p className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>{day.dateISO}</p>
                      </div>
                      <span className="font-mono text-[11px] font-bold tabular-nums text-rose-500">
                        {dayLoad} AU
                      </span>
                    </div>

                    <div className="space-y-2">
                      {daySessions.map((ses) => {
                        const canon = resolveCanonicalCategoryName(
                          ses.categoryId,
                          ses.categoryName,
                          allCategories
                        );
                        const areaObj = trainingAreas.find((a) => a.id === ses.areaId);
                        return (
                          <div
                            key={ses.id}
                            draggable
                            onDragStart={() => setDraggedSessionId(ses.id)}
                            className={`cursor-grab rounded-xl border p-2.5 text-xs transition ${
                              ses.isRestDay
                                ? 'border-emerald-500/30 bg-emerald-500/10'
                                : isDark
                                ? 'border-white/[0.08] bg-[#0B0E14] hover:border-rose-500/60'
                                : 'border-slate-200/80 bg-slate-50 hover:border-rose-500/60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="font-mono text-[10px] font-bold text-rose-500">
                                  {ses.isRestDay ? 'DESCANSO' : ses.mdTag}
                                </span>
                                {ses.linkedWorkoutId && (
                                  <span className="rounded bg-emerald-500/15 px-1 py-0.5 font-mono text-[9px] font-bold text-emerald-400">
                                    Lab
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                {!ses.isRestDay && !ses.linkedWorkoutId && onCreateWorkoutInLab && (
                                  <button
                                    type="button"
                                    onClick={() => onCreateWorkoutInLab(ses)}
                                    title="Crear entrenamiento en Training Lab"
                                    className="rounded px-1 py-0.5 font-mono text-[9px] font-bold text-rose-500 hover:bg-rose-500/15"
                                  >
                                    +Lab
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDuplicateSessionToDate(ses, addDaysISO(ses.dateISO, 1))}
                                  title="Duplicar al día siguiente"
                                  className={mutedCls}
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenSession(ses.id)}
                              className="mt-1 block w-full text-left font-bold hover:text-rose-500"
                            >
                              {ses.title}
                            </button>
                            <p className={`mt-0.5 truncate text-[10px] ${mutedCls}`}>
                              {canon.name}
                              {areaObj ? ` · ${areaObj.name}` : ''}
                            </p>
                            <p className={`mt-1 font-mono text-[10px] tabular-nums ${mutedCls}`}>
                              {ses.timeRange} · {ses.durationMin}m · RPE {ses.targetRpe}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`mt-3 flex gap-1.5 border-t pt-2 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                    <button
                      type="button"
                      onClick={() => onCreateSessionOnDate(day.dateISO)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-500/15 py-1.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-600 hover:text-white"
                    >
                      <Plus className="h-3 w-3" />
                      Sesión
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateSessionOnDate(day.dateISO, { isRestDay: true })}
                      className={`rounded-lg border px-2 py-1.5 text-[10px] font-semibold ${
                        isDark ? 'border-white/[0.08] text-slate-400 hover:bg-[#182032]' : 'border-slate-200/90 text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Marcar día de descanso"
                    >
                      Desc.
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {subMode === 'monthly' && (
        <div
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className={`p-4 ${cardCls}`}
        >
          <div className="mb-2 grid grid-cols-7 gap-2 text-center text-xs font-bold uppercase text-rose-500">
            {WEEK_DAYS_SHORT.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {monthGridCells.map((cell, idx) => {
              if (!cell.dateISO) {
                return (
                  <div
                    key={`empty_${idx}`}
                    className={`min-h-[104px] rounded-xl border border-dashed opacity-30 ${
                      isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
                    }`}
                  />
                );
              }
              const daySessions = visibleSessions.filter((s) => s.dateISO === cell.dateISO);
              return (
                <div
                  key={cell.dateISO}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => cell.dateISO && handleDropToDate(cell.dateISO)}
                  className={`flex min-h-[112px] flex-col justify-between rounded-xl border p-2 ${
                    isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-mono text-xs font-bold tabular-nums">{cell.dayNum}</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => cell.dateISO && onCreateSessionOnDate(cell.dateISO)}
                          className="rounded p-0.5 text-rose-500 hover:bg-rose-500/15"
                          title="Nueva sesión"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            cell.dateISO &&
                            onCreateSessionOnDate(cell.dateISO, { competitionLabel: 'Competencia / Partido' })
                          }
                          className="rounded p-0.5 text-amber-400 hover:bg-amber-500/15"
                          title="Agregar competencia/evento"
                        >
                          <CalendarIcon className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      {daySessions.map((ses) => (
                        <button
                          key={ses.id}
                          type="button"
                          draggable
                          onDragStart={() => setDraggedSessionId(ses.id)}
                          onClick={() => onOpenSession(ses.id)}
                          className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold ${
                            ses.competitionLabel
                              ? 'bg-amber-500/20 text-amber-300'
                              : ses.isRestDay
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-rose-500/15 text-rose-500'
                          }`}
                        >
                          {ses.isRestDay ? 'Descanso' : `${ses.mdTag} · ${ses.title}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
