import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Calendar,
  ChevronRight,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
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
import { CategoryDivisionRecord, resolveCanonicalCategoryName } from '../../../lib/categoriesUtils';
import {
  MESOCYCLE_PHASES,
  MICROCYCLE_TYPES,
  MacrocyclePlan,
  MesocycleBlock,
  MesocyclePhase,
  MicrocycleType,
  MicrocycleWeek,
  PERIODIZATION_MODELS,
  PeriodizationModel,
  PlannedSession,
  SessionExecutionLog,
  TrainingPlan,
  addDaysISO,
  diffDaysISO,
} from '../../../lib/planningUtils';
import {
  PHYSICAL_CAPACITIES_CATALOG,
  PlanningCompetitionEvent,
} from '../../../lib/planningV3Store';
import { IntegratedStaffMember } from '../../../lib/planningIntegration';

interface PeriodizationTimelineStudioProps {
  isDark: boolean;
  todayISO: string;
  plans: TrainingPlan[];
  activePlan: TrainingPlan | null;
  macrocycles: MacrocyclePlan[];
  mesocycles: MesocycleBlock[];
  microcycles: MicrocycleWeek[];
  sessions: PlannedSession[];
  executions: SessionExecutionLog[];
  competitions: PlanningCompetitionEvent[];
  staff: IntegratedStaffMember[];
  allCategories: CategoryDivisionRecord[];
  activeMacroId: string;
  activeMicroId: string;
  canCreateEdit: boolean;
  canDelete: boolean;
  onSelectMacro: (macroId: string) => void;
  onSelectMicro: (microId: string) => void;
  onCreateMacro: (macro: MacrocyclePlan) => void;
  onUpdateMacro: (macroId: string, patch: Partial<MacrocyclePlan>) => void;
  onCreateMeso: (meso: MesocycleBlock) => void;
  onUpdateMeso: (mesoId: string, patch: Partial<MesocycleBlock>) => void;
  onDeleteMeso: (mesoId: string) => void;
  onCreateMicro: (micro: MicrocycleWeek) => void;
  onUpdateMicro: (microId: string, patch: Partial<MicrocycleWeek>) => void;
  onDeleteMicro: (microId: string) => void;
  onAutoGenerateMicroSessions: (microId: string) => void;
  onSaveMesoToLibrary: (meso: MesocycleBlock) => void;
  onSaveMicroToLibrary: (micro: MicrocycleWeek) => void;
  onNavigateToSessions: (microId: string) => void;
}

const STAGE_OPTIONS: NonNullable<MesocycleBlock['stageType']>[] = [
  'Preparación General',
  'Preparación Específica',
  'Competitiva',
  'Transición',
  'Recuperación',
];

const STAGE_COLOR_MAP: Record<string, string> = {
  'Preparación General': '#2563EB',
  'Preparación Específica': '#0EA5E9',
  Competitiva: '#D97706',
  Transición: '#7C3AED',
  Recuperación: '#16A34A',
};

function inferStageFromPhase(phase: MesocyclePhase): NonNullable<MesocycleBlock['stageType']> {
  if (phase === 'Preparatorio General') return 'Preparación General';
  if (phase === 'Preparatorio Específico') return 'Preparación Específica';
  if (phase === 'Competitivo') return 'Competitiva';
  return 'Transición';
}

export const PeriodizationTimelineStudio: React.FC<PeriodizationTimelineStudioProps> = ({
  isDark,
  todayISO,
  plans,
  activePlan,
  macrocycles,
  mesocycles,
  microcycles,
  sessions,
  executions,
  competitions,
  staff,
  allCategories,
  activeMacroId,
  activeMicroId,
  canCreateEdit,
  canDelete,
  onSelectMacro,
  onSelectMicro,
  onCreateMacro,
  onUpdateMacro,
  onCreateMeso,
  onUpdateMeso,
  onDeleteMeso,
  onCreateMicro,
  onUpdateMicro,
  onDeleteMicro,
  onAutoGenerateMicroSessions,
  onSaveMesoToLibrary,
  onSaveMicroToLibrary,
  onNavigateToSessions,
}) => {
  const [editorFocus, setEditorFocus] = useState<'meso' | 'micro' | 'macro'>('meso');
  const [selectedMesoId, setSelectedMesoId] = useState<string>('');
  const [contentInput, setContentInput] = useState('');
  const [tacticalInput, setTacticalInput] = useState('');
  const [evalInput, setEvalInput] = useState('');

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const currentMacro = useMemo(() => {
    if (activePlan?.macrocycleId) {
      const byPlan = macrocycles.find((m) => m.id === activePlan.macrocycleId);
      if (byPlan) return byPlan;
    }
    return macrocycles.find((m) => m.id === activeMacroId) || macrocycles[0] || null;
  }, [activeMacroId, activePlan, macrocycles]);

  const macroMesos = useMemo(() => {
    if (!currentMacro) return [];
    return mesocycles
      .filter((m) => m.macrocycleId === currentMacro.id)
      .sort((a, b) => a.startWeek - b.startWeek);
  }, [currentMacro, mesocycles]);

  const activeMeso = useMemo(() => {
    return macroMesos.find((m) => m.id === selectedMesoId) || macroMesos[0] || null;
  }, [macroMesos, selectedMesoId]);

  const macroMicros = useMemo(() => {
    if (!currentMacro) return [];
    return microcycles
      .filter((m) => m.macrocycleId === currentMacro.id)
      .sort((a, b) => a.weekNumber - b.weekNumber);
  }, [currentMacro, microcycles]);

  const activeMicro = useMemo(() => {
    return macroMicros.find((m) => m.id === activeMicroId) || macroMicros[0] || null;
  }, [activeMicroId, macroMicros]);

  const macroSpanDays = useMemo(() => {
    if (!currentMacro) return 90;
    return Math.max(7, diffDaysISO(currentMacro.startDateISO, currentMacro.endDateISO));
  }, [currentMacro]);

  const weeklyLoadChartData = useMemo(() => {
    return macroMicros.map((mic) => {
      const micSessions = sessions.filter((s) => s.microcycleId === mic.id && !s.isRestDay);
      const sesIds = new Set(micSessions.map((s) => s.id));
      const planned = micSessions.reduce((acc, s) => acc + (s.loadAu || 0), 0) || mic.targetLoadAu || 0;
      const actual = executions
        .filter((e) => sesIds.has(e.sessionId))
        .reduce((acc, e) => acc + (e.actualLoadAu || 0), 0);
      return {
        name: `S${mic.weekNumber}`,
        fullTitle: mic.name,
        planificada: planned,
        realizada: actual,
      };
    });
  }, [executions, macroMicros, sessions]);

  const timelineCompetitions = useMemo(() => {
    if (!currentMacro) return [];
    return competitions.filter(
      (c) => c.dateISO >= currentMacro.startDateISO && c.dateISO <= currentMacro.endDateISO
    );
  }, [competitions, currentMacro]);

  const getTimelinePosition = (startISO?: string, endISO?: string) => {
    if (!currentMacro || !startISO) return { leftPct: 0, widthPct: 12 };
    const startOffset = Math.max(0, diffDaysISO(currentMacro.startDateISO, startISO) - 1);
    const dur = Math.max(1, diffDaysISO(startISO, endISO || startISO));
    const leftPct = Math.min(96, Math.max(0, (startOffset / macroSpanDays) * 100));
    const widthPct = Math.max(4, Math.min(100 - leftPct, (dur / macroSpanDays) * 100));
    return { leftPct, widthPct };
  };

  const handleAddMacro = () => {
    if (!canCreateEdit) return;
    const resolvedCat = activePlan
      ? resolveCanonicalCategoryName(activePlan.categoryId, activePlan.categoryName, allCategories)
      : null;
    const catId = activePlan?.categoryId || allCategories[0]?.id || 'cat_1';
    const catName = resolvedCat?.name || allCategories[0]?.name || 'Plantel Superior';
    const start = activePlan?.startDateISO || todayISO;
    const end = activePlan?.endDateISO || addDaysISO(start, 89);
    const newMacro: MacrocyclePlan = {
      id: `macro_${Date.now()}`,
      code: `MAC-${new Date().getFullYear()}-${macrocycles.length + 1}`,
      title: `Macrociclo ${catName} ${new Date().getFullYear()}`,
      seasonYear: new Date().getFullYear(),
      categoryId: catId,
      categoryName: catName,
      disciplineName: activePlan?.sport || 'Multi-deporte',
      headCoach: activePlan?.headCoach || staff[0]?.fullName || 'DT Principal',
      fitnessCoach: activePlan?.fitnessCoach || 'Preparador Físico',
      modelType: 'ATR (Acumulación-Transformación-Realización)',
      startDateISO: start,
      endDateISO: end,
      primaryObjective: 'Desarrollo integral de temporada.',
      competitions: 'Torneo Oficial',
      status: 'Planificado',
    };
    onCreateMacro(newMacro);
    onSelectMacro(newMacro.id);
    setEditorFocus('macro');
  };

  const handleAddMeso = () => {
    if (!canCreateEdit || !currentMacro) return;
    const nextStartWeek =
      macroMesos.length > 0
        ? Math.max(...macroMesos.map((m) => m.startWeek + m.weeksCount))
        : 1;
    const lastEnd =
      macroMesos.length > 0 && macroMesos[macroMesos.length - 1].endDateISO
        ? addDaysISO(macroMesos[macroMesos.length - 1].endDateISO!, 1)
        : currentMacro.startDateISO;
    const newMeso: MesocycleBlock = {
      id: `meso_${Date.now()}`,
      macrocycleId: currentMacro.id,
      name: `Etapa ${macroMesos.length + 1} · Nueva`,
      phase: 'Preparatorio Específico',
      stageType: 'Preparación Específica',
      startWeek: nextStartWeek,
      weeksCount: 4,
      startDateISO: lastEnd,
      endDateISO: addDaysISO(lastEnd, 27),
      focusVolumePct: 70,
      focusIntensityPct: 75,
      targetAcwrMin: 0.85,
      targetAcwrMax: 1.25,
      objective: 'Objetivo de etapa / mesociclo.',
      physicalCapacities: ['Fuerza', 'Resistencia'],
      technicalContents: [],
      tacticalContents: [],
      intensityLabel: 'Media-Alta',
      volumeLabel: 'Moderado',
      weeklyFrequency: 4,
      plannedLoadAu: 2000,
      plannedEvaluations: [],
      observations: '',
    };
    onCreateMeso(newMeso);
    setSelectedMesoId(newMeso.id);
    setEditorFocus('meso');
  };

  const handleAddMicro = () => {
    if (!canCreateEdit || !currentMacro) return;
    const targetMeso = activeMeso || macroMesos[0];
    if (!targetMeso) return;
    const nextNum =
      macroMicros.length > 0 ? Math.max(...macroMicros.map((m) => m.weekNumber)) + 1 : 1;
    const startISO =
      macroMicros.length > 0
        ? addDaysISO(macroMicros[macroMicros.length - 1].endDateISO, 1)
        : targetMeso.startDateISO || currentMacro.startDateISO;
    const newMicro: MicrocycleWeek = {
      id: `micro_${Date.now()}`,
      macrocycleId: currentMacro.id,
      mesocycleId: targetMeso.id,
      code: `MIC-${String(nextNum).padStart(2, '0')}`,
      name: `Semana ${nextNum}`,
      weekNumber: nextNum,
      startDateISO: startISO,
      endDateISO: addDaysISO(startISO, 6),
      microType: 'Carga / Impacto',
      matchDayLabel: 'Competencia fin de semana',
      targetLoadAu: 1850,
      status: 'Borrador',
      objectives: '',
      physicalCapacities: targetMeso.physicalCapacities || [],
      technicalContents: [],
      tacticalContents: [],
      intensityLabel: 'Media',
      volumeLabel: 'Medio',
      weeklyFrequency: 4,
      plannedEvaluations: [],
      observations: '',
    };
    onCreateMicro(newMicro);
    onSelectMicro(newMicro.id);
    setEditorFocus('micro');
  };

  const toggleMesoCapacity = (cap: string) => {
    if (!activeMeso || !canCreateEdit) return;
    const list = activeMeso.physicalCapacities || [];
    const next = list.includes(cap) ? list.filter((c) => c !== cap) : [...list, cap];
    onUpdateMeso(activeMeso.id, { physicalCapacities: next });
  };

  const toggleMicroCapacity = (cap: string) => {
    if (!activeMicro || !canCreateEdit) return;
    const list = activeMicro.physicalCapacities || [];
    const next = list.includes(cap) ? list.filter((c) => c !== cap) : [...list, cap];
    onUpdateMicro(activeMicro.id, { physicalCapacities: next });
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                Macrociclo / Estructura activa
              </label>
              <select
                value={currentMacro?.id || ''}
                onChange={(e) => onSelectMacro(e.target.value)}
                className={`${inputCls} min-w-[260px]`}
              >
                {macrocycles.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.startDateISO} → {m.endDateISO})
                  </option>
                ))}
              </select>
            </div>
            {currentMacro && (
              <div className="pt-4 text-xs">
                <span className={mutedCls}>Modelo: </span>
                <span className="font-semibold">{currentMacro.modelType}</span>
                <span className={`mx-2 ${mutedCls}`}>·</span>
                <span className={mutedCls}>Categoría: </span>
                <span className="font-semibold">{currentMacro.categoryName}</span>
                <span className={`mx-2 ${mutedCls}`}>·</span>
                <span className={mutedCls}>Duración: </span>
                <span className="font-semibold tabular-nums">{macroSpanDays} días</span>
              </div>
            )}
          </div>

          {canCreateEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddMacro}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'border-white/[0.12] bg-[#171C28] text-slate-200 hover:bg-white/[0.06]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                Macrociclo
              </button>
              <button
                type="button"
                onClick={handleAddMeso}
                disabled={!currentMacro}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Mesociclo / Etapa
              </button>
              <button
                type="button"
                onClick={handleAddMicro}
                disabled={!currentMacro || macroMesos.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Microciclo / Semana
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Visual Chronological Gantt Timeline */}
      {currentMacro ? (
        <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                Línea de Tiempo Cronológica del Macrociclo
              </h3>
              <p className={`text-xs ${mutedCls}`}>
                {currentMacro.startDateISO} hasta {currentMacro.endDateISO} · Hacé clic en cualquier etapa o semana para editar sus parámetros sin perder vinculaciones
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              {STAGE_OPTIONS.map((st) => (
                <span key={st} className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STAGE_COLOR_MAP[st] }}
                  />
                  {st}
                </span>
              ))}
            </div>
          </div>

          <div
            className={`relative rounded-xl border p-3 ${
              isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            {/* Competition markers strip */}
            {timelineCompetitions.length > 0 && (
              <div className="mb-2 border-b border-dashed border-slate-300/60 pb-2 dark:border-white/[0.08]">
                <div className={`mb-1 text-[10px] font-semibold uppercase tracking-wide ${mutedCls}`}>
                  Hitos y Competencias
                </div>
                <div className="relative h-6 w-full">
                  {timelineCompetitions.map((comp) => {
                    const pos = getTimelinePosition(comp.dateISO, comp.endDateISO || comp.dateISO);
                    return (
                      <div
                        key={comp.id}
                        style={{ left: `${pos.leftPct}%` }}
                        title={`${comp.dateISO}: ${comp.title}`}
                        className="absolute top-0 -translate-x-1/2 rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm whitespace-nowrap"
                      >
                        {comp.title.slice(0, 16)} ({comp.dateISO.slice(5)})
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mesocycles row */}
            <div className={`mb-1 text-[10px] font-semibold uppercase tracking-wide ${mutedCls}`}>
              Etapas y Mesociclos ({macroMesos.length})
            </div>
            <div className="relative mb-4 h-12 w-full rounded-lg bg-slate-200/50 dark:bg-white/[0.04]">
              {macroMesos.length === 0 ? (
                <div className={`flex h-full items-center justify-center text-xs ${mutedCls}`}>
                  Sin mesociclos cargados aún. Creá uno con "+ Mesociclo / Etapa".
                </div>
              ) : (
                macroMesos.map((meso, idx) => {
                  const estStart =
                    meso.startDateISO || addDaysISO(currentMacro.startDateISO, (meso.startWeek - 1) * 7);
                  const estEnd =
                    meso.endDateISO || addDaysISO(estStart, Math.max(1, meso.weeksCount) * 7 - 1);
                  const pos = getTimelinePosition(estStart, estEnd);
                  const st = meso.stageType || inferStageFromPhase(meso.phase);
                  const color = STAGE_COLOR_MAP[st] || '#2563EB';
                  const isSel = activeMeso?.id === meso.id && editorFocus === 'meso';
                  return (
                    <button
                      key={meso.id}
                      type="button"
                      onClick={() => {
                        setSelectedMesoId(meso.id);
                        setEditorFocus('meso');
                      }}
                      style={{
                        left: `${pos.leftPct}%`,
                        width: `${pos.widthPct}%`,
                        backgroundColor: color,
                      }}
                      title={`${meso.name} (${estStart} → ${estEnd})`}
                      className={`absolute top-1 bottom-1 flex flex-col justify-center overflow-hidden rounded-lg px-2 text-left text-white transition ${
                        isSel ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 z-10' : 'opacity-90 hover:opacity-100'
                      }`}
                    >
                      <span className="truncate text-[11px] font-bold">
                        {idx + 1}. {meso.name}
                      </span>
                      <span className="truncate text-[10px] opacity-85 tabular-nums">
                        Vol {meso.focusVolumePct}% · Int {meso.focusIntensityPct}%
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Microcycles row */}
            <div className={`mb-1 text-[10px] font-semibold uppercase tracking-wide ${mutedCls}`}>
              Microciclos / Semanas ({macroMicros.length})
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {macroMicros.map((mic) => {
                const isSel = activeMicro?.id === mic.id && editorFocus === 'micro';
                const sesCount = sessions.filter((s) => s.microcycleId === mic.id && !s.isRestDay).length;
                return (
                  <button
                    key={mic.id}
                    type="button"
                    onClick={() => {
                      onSelectMicro(mic.id);
                      setEditorFocus('micro');
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      isSel
                        ? 'border-blue-600 bg-blue-500/10 ring-1 ring-blue-600'
                        : isDark
                        ? 'border-white/[0.08] bg-[#121722] hover:border-white/[0.16]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold tabular-nums">{mic.code}</span>
                      <span
                        className={`text-[10px] font-semibold ${
                          mic.status === 'Completado'
                            ? 'text-emerald-600'
                            : mic.status === 'Publicado'
                            ? 'text-blue-600'
                            : mutedCls
                        }`}
                      >
                        {mic.status}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium">{mic.name}</p>
                    <p className={`mt-1 text-[10px] tabular-nums ${mutedCls}`}>
                      {mic.startDateISO.slice(5)} → {mic.endDateISO.slice(5)}
                    </p>
                    <p className={`mt-0.5 text-[10px] tabular-nums ${mutedCls}`}>
                      {sesCount} ses. · {mic.targetLoadAu} AU
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className={`rounded-2xl border p-8 text-center ${surfaceCls}`}>
          <Layers className="mx-auto mb-2 h-8 w-8 text-blue-500" />
          <p className="text-sm font-bold">Sin macrociclos configurados</p>
          <p className={`mt-1 text-xs ${mutedCls}`}>
            Creá un macrociclo para estructurar etapas, mesociclos y semanas de entrenamiento.
          </p>
        </div>
      )}

      {/* Split Editor + Load Distribution */}
      {currentMacro && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Left: Structured Editor */}
          <div className={`xl:col-span-7 rounded-2xl border p-4 ${surfaceCls}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3 border-slate-200 dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                {(
                  [
                    { id: 'meso', label: 'Mesociclo / Etapa' },
                    { id: 'micro', label: 'Microciclo / Semana' },
                    { id: 'macro', label: 'Macrociclo' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditorFocus(t.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                      editorFocus === t.id
                        ? 'bg-blue-600 text-white'
                        : isDark
                        ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {editorFocus === 'meso' && activeMeso && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveMesoToLibrary(activeMeso)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                      isDark
                        ? 'border-white/[0.12] text-slate-200 hover:bg-white/[0.05]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Guardar en Biblioteca
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteMeso(activeMeso.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              {editorFocus === 'micro' && activeMicro && (
                <div className="flex flex-wrap items-center gap-2">
                  {canCreateEdit && (
                    <button
                      type="button"
                      onClick={() => onAutoGenerateMicroSessions(activeMicro.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Auto-generar sesiones
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigateToSessions(activeMicro.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                      isDark
                        ? 'border-white/[0.12] text-slate-200 hover:bg-white/[0.05]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Ir a sesiones
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveMicroToLibrary(activeMicro)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                      isDark
                        ? 'border-white/[0.12] text-slate-200 hover:bg-white/[0.05]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteMicro(activeMicro.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* MESOCYCLE FORM */}
            {editorFocus === 'meso' && activeMeso && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Nombre de la etapa / mesociclo
                    </label>
                    <input
                      type="text"
                      disabled={!canCreateEdit}
                      value={activeMeso.name}
                      onChange={(e) => onUpdateMeso(activeMeso.id, { name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Tipo de etapa
                    </label>
                    <select
                      disabled={!canCreateEdit}
                      value={activeMeso.stageType || inferStageFromPhase(activeMeso.phase)}
                      onChange={(e) => {
                        const stageType = e.target.value as NonNullable<MesocycleBlock['stageType']>;
                        const mappedPhase: MesocyclePhase =
                          stageType === 'Preparación General'
                            ? 'Preparatorio General'
                            : stageType === 'Preparación Específica'
                            ? 'Preparatorio Específico'
                            : stageType === 'Competitiva'
                            ? 'Competitivo'
                            : 'Transición / Descarga';
                        onUpdateMeso(activeMeso.id, { stageType, phase: mappedPhase });
                      }}
                      className={inputCls}
                    >
                      {STAGE_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Fecha inicio
                    </label>
                    <input
                      type="date"
                      disabled={!canCreateEdit}
                      value={activeMeso.startDateISO || currentMacro.startDateISO}
                      onChange={(e) => {
                        const startDateISO = e.target.value;
                        const endDateISO =
                          activeMeso.endDateISO && activeMeso.endDateISO >= startDateISO
                            ? activeMeso.endDateISO
                            : addDaysISO(startDateISO, activeMeso.weeksCount * 7 - 1);
                        const weeksCount = Math.max(1, Math.ceil(diffDaysISO(startDateISO, endDateISO) / 7));
                        onUpdateMeso(activeMeso.id, { startDateISO, endDateISO, weeksCount });
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Fecha fin ({activeMeso.weeksCount} sem.)
                    </label>
                    <input
                      type="date"
                      disabled={!canCreateEdit}
                      value={
                        activeMeso.endDateISO ||
                        addDaysISO(
                          activeMeso.startDateISO || currentMacro.startDateISO,
                          activeMeso.weeksCount * 7 - 1
                        )
                      }
                      onChange={(e) => {
                        const endDateISO = e.target.value;
                        const start = activeMeso.startDateISO || currentMacro.startDateISO;
                        const weeksCount = Math.max(1, Math.ceil(diffDaysISO(start, endDateISO) / 7));
                        onUpdateMeso(activeMeso.id, { endDateISO, weeksCount });
                      }}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Objetivos de la etapa
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canCreateEdit}
                    value={activeMeso.objective}
                    onChange={(e) => onUpdateMeso(activeMeso.id, { objective: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={`mb-1.5 block text-[11px] font-semibold ${mutedCls}`}>
                    Capacidades físicas prioritarias
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PHYSICAL_CAPACITIES_CATALOG.map((cap) => {
                      const active = (activeMeso.physicalCapacities || []).includes(cap);
                      return (
                        <button
                          key={cap}
                          type="button"
                          disabled={!canCreateEdit}
                          onClick={() => toggleMesoCapacity(cap)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : isDark
                              ? 'border-white/[0.10] text-slate-300 hover:bg-white/[0.04]'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {cap}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Volumen (%)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      disabled={!canCreateEdit}
                      value={activeMeso.focusVolumePct}
                      onChange={(e) =>
                        onUpdateMeso(activeMeso.id, { focusVolumePct: Number(e.target.value) || 0 })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Intensidad (%)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      disabled={!canCreateEdit}
                      value={activeMeso.focusIntensityPct}
                      onChange={(e) =>
                        onUpdateMeso(activeMeso.id, { focusIntensityPct: Number(e.target.value) || 0 })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Frec. semanal
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={14}
                      disabled={!canCreateEdit}
                      value={activeMeso.weeklyFrequency ?? 4}
                      onChange={(e) =>
                        onUpdateMeso(activeMeso.id, { weeklyFrequency: Number(e.target.value) || 1 })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Carga prevista (AU)
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canCreateEdit}
                      value={activeMeso.plannedLoadAu ?? 2000}
                      onChange={(e) =>
                        onUpdateMeso(activeMeso.id, { plannedLoadAu: Number(e.target.value) || 0 })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Technical & Tactical contents + Evaluations */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Contenidos técnicos
                    </label>
                    <div className="flex gap-1.5 mb-1.5">
                      <input
                        type="text"
                        value={contentInput}
                        onChange={(e) => setContentInput(e.target.value)}
                        placeholder="Ej. Control orientado, pase..."
                        className={inputCls}
                      />
                      {canCreateEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!contentInput.trim()) return;
                            onUpdateMeso(activeMeso.id, {
                              technicalContents: [...(activeMeso.technicalContents || []), contentInput.trim()],
                            });
                            setContentInput('');
                          }}
                          className="rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white"
                        >
                          +
                        </button>
                      )}
                    </div>
                    <ul className="space-y-1 text-xs">
                      {(activeMeso.technicalContents || []).map((c, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-2">
                          <span>· {c}</span>
                          {canCreateEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateMeso(activeMeso.id, {
                                  technicalContents: (activeMeso.technicalContents || []).filter((_, i) => i !== idx),
                                })
                              }
                              className="text-rose-500 text-[11px]"
                            >
                              Quitar
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Contenidos tácticos
                    </label>
                    <div className="flex gap-1.5 mb-1.5">
                      <input
                        type="text"
                        value={tacticalInput}
                        onChange={(e) => setTacticalInput(e.target.value)}
                        placeholder="Ej. Presión tras pérdida..."
                        className={inputCls}
                      />
                      {canCreateEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!tacticalInput.trim()) return;
                            onUpdateMeso(activeMeso.id, {
                              tacticalContents: [...(activeMeso.tacticalContents || []), tacticalInput.trim()],
                            });
                            setTacticalInput('');
                          }}
                          className="rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white"
                        >
                          +
                        </button>
                      )}
                    </div>
                    <ul className="space-y-1 text-xs">
                      {(activeMeso.tacticalContents || []).map((c, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-2">
                          <span>· {c}</span>
                          {canCreateEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateMeso(activeMeso.id, {
                                  tacticalContents: (activeMeso.tacticalContents || []).filter((_, i) => i !== idx),
                                })
                              }
                              className="text-rose-500 text-[11px]"
                            >
                              Quitar
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Evaluaciones previstas en esta etapa
                  </label>
                  <div className="flex gap-1.5 mb-1.5">
                    <input
                      type="text"
                      value={evalInput}
                      onChange={(e) => setEvalInput(e.target.value)}
                      placeholder="Ej. Yo-Yo IR1, CMJ, 30m Sprint..."
                      className={inputCls}
                    />
                    {canCreateEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!evalInput.trim()) return;
                          onUpdateMeso(activeMeso.id, {
                            plannedEvaluations: [...(activeMeso.plannedEvaluations || []), evalInput.trim()],
                          });
                          setEvalInput('');
                        }}
                        className="rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white"
                      >
                        +
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {(activeMeso.plannedEvaluations || []).map((ev, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1.5 font-medium">
                        • {ev}
                        {canCreateEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMeso(activeMeso.id, {
                                plannedEvaluations: (activeMeso.plannedEvaluations || []).filter((_, i) => i !== idx),
                              })
                            }
                            className="text-rose-500 text-[11px]"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Observaciones metodológicas
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canCreateEdit}
                    value={activeMeso.observations || ''}
                    onChange={(e) => onUpdateMeso(activeMeso.id, { observations: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            {/* MICROCYCLE FORM */}
            {editorFocus === 'micro' && activeMicro && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Nombre del microciclo
                    </label>
                    <input
                      type="text"
                      disabled={!canCreateEdit}
                      value={activeMicro.name}
                      onChange={(e) => onUpdateMicro(activeMicro.id, { name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Orientación / Tipo
                    </label>
                    <select
                      disabled={!canCreateEdit}
                      value={activeMicro.microType}
                      onChange={(e) =>
                        onUpdateMicro(activeMicro.id, { microType: e.target.value as MicrocycleType })
                      }
                      className={inputCls}
                    >
                      {MICROCYCLE_TYPES.map((mt) => (
                        <option key={mt} value={mt}>
                          {mt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Etapa / Mesociclo padre
                    </label>
                    <select
                      disabled={!canCreateEdit}
                      value={activeMicro.mesocycleId}
                      onChange={(e) =>
                        onUpdateMicro(activeMicro.id, { mesocycleId: e.target.value })
                      }
                      className={inputCls}
                    >
                      {macroMesos.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.phase})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Estado
                    </label>
                    <select
                      disabled={!canCreateEdit}
                      value={activeMicro.status}
                      onChange={(e) =>
                        onUpdateMicro(activeMicro.id, {
                          status: e.target.value as MicrocycleWeek['status'],
                        })
                      }
                      className={inputCls}
                    >
                      <option value="Borrador">Borrador</option>
                      <option value="Publicado">Publicado</option>
                      <option value="Completado">Completado</option>
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Inicio de semana
                    </label>
                    <input
                      type="date"
                      disabled={!canCreateEdit}
                      value={activeMicro.startDateISO}
                      onChange={(e) =>
                        onUpdateMicro(activeMicro.id, { startDateISO: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Fin de semana
                    </label>
                    <input
                      type="date"
                      disabled={!canCreateEdit}
                      value={activeMicro.endDateISO}
                      onChange={(e) =>
                        onUpdateMicro(activeMicro.id, { endDateISO: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Carga objetivo (AU)
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canCreateEdit}
                      value={activeMicro.targetLoadAu}
                      onChange={(e) =>
                        onUpdateMicro(activeMicro.id, { targetLoadAu: Number(e.target.value) || 0 })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Frecuencia semanal / Evento MD
                    </label>
                    <input
                      type="text"
                      disabled={!canCreateEdit}
                      value={activeMicro.matchDayLabel}
                      onChange={(e) =>
                        onUpdateMicro(activeMicro.id, { matchDayLabel: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Objetivos de la semana
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canCreateEdit}
                    value={activeMicro.objectives || ''}
                    onChange={(e) =>
                      onUpdateMicro(activeMicro.id, { objectives: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={`mb-1.5 block text-[11px] font-semibold ${mutedCls}`}>
                    Capacidades físicas semanales
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PHYSICAL_CAPACITIES_CATALOG.map((cap) => {
                      const active = (activeMicro.physicalCapacities || []).includes(cap);
                      return (
                        <button
                          key={cap}
                          type="button"
                          disabled={!canCreateEdit}
                          onClick={() => toggleMicroCapacity(cap)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : isDark
                              ? 'border-white/[0.10] text-slate-300 hover:bg-white/[0.04]'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {cap}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Observaciones del microciclo
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canCreateEdit}
                    value={activeMicro.observations || ''}
                    onChange={(e) =>
                      onUpdateMicro(activeMicro.id, { observations: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            {/* MACROCYCLE FORM */}
            {editorFocus === 'macro' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Título del Macrociclo
                    </label>
                    <input
                      type="text"
                      disabled={!canCreateEdit}
                      value={currentMacro.title}
                      onChange={(e) => onUpdateMacro(currentMacro.id, { title: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Modelo de periodización
                    </label>
                    <select
                      disabled={!canCreateEdit}
                      value={currentMacro.modelType}
                      onChange={(e) =>
                        onUpdateMacro(currentMacro.id, {
                          modelType: e.target.value as PeriodizationModel,
                        })
                      }
                      className={inputCls}
                    >
                      {PERIODIZATION_MODELS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Fecha inicio
                    </label>
                    <input
                      type="date"
                      disabled={!canCreateEdit}
                      value={currentMacro.startDateISO}
                      onChange={(e) =>
                        onUpdateMacro(currentMacro.id, { startDateISO: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Fecha fin
                    </label>
                    <input
                      type="date"
                      disabled={!canCreateEdit}
                      value={currentMacro.endDateISO}
                      onChange={(e) =>
                        onUpdateMacro(currentMacro.id, { endDateISO: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Objetivo principal del macrociclo
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canCreateEdit}
                    value={currentMacro.primaryObjective}
                    onChange={(e) =>
                      onUpdateMacro(currentMacro.id, { primaryObjective: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Competencias / Torneos objetivo
                  </label>
                  <input
                    type="text"
                    disabled={!canCreateEdit}
                    value={currentMacro.competitions}
                    onChange={(e) =>
                      onUpdateMacro(currentMacro.id, { competitions: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right: Weekly Planned vs Realized Chart + Stage Summary */}
          <div className="xl:col-span-5 space-y-4">
            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                  Carga por Microciclo (Planificada vs Realizada)
                </h4>
              </div>
              {weeklyLoadChartData.length === 0 ? (
                <p className={`py-10 text-center text-xs ${mutedCls}`}>
                  Agregá microciclos para visualizar la distribución semanal de carga.
                </p>
              ) : (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyLoadChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#0B0E14' : '#FFFFFF',
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="planificada" name="Planificada (AU)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="realizada" name="Realizada (AU)" fill="#16A34A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
              <h4 className="mb-2.5 text-sm font-bold">Resumen de Mesociclos</h4>
              <div className="space-y-2">
                {macroMesos.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedMesoId(m.id);
                      setEditorFocus('meso');
                    }}
                    className={`w-full rounded-xl border p-2.5 text-left transition ${
                      activeMeso?.id === m.id
                        ? 'border-blue-600 bg-blue-500/5'
                        : isDark
                        ? 'border-white/[0.08] hover:bg-white/[0.03]'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{m.name}</span>
                      <span className={`text-[11px] tabular-nums ${mutedCls}`}>
                        {m.weeksCount} sem. · Vol {m.focusVolumePct}% / Int {m.focusIntensityPct}%
                      </span>
                    </div>
                    <p className={`mt-1 line-clamp-1 text-[11px] ${mutedCls}`}>{m.objective}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
