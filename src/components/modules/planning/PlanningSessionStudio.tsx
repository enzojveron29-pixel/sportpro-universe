import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Dumbbell,
  Film,
  Image as ImageIcon,
  Layers,
  Link2,
  Plus,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import {
  CategoryDivisionRecord,
  TrainingAreaRecord,
  DisciplineRecord,
  WEEK_DAYS_SHORT,
} from '../../../lib/categoriesUtils';
import {
  EXERCISE_BLOCK_TYPES,
  ExerciseBlockType,
  ExerciseCatalogItem,
  MATCH_DAY_TAGS,
  MatchDayTag,
  MicrocycleWeek,
  PlannedSession,
  SessionBlock,
  SessionExerciseSlot,
  TrainingPlan,
  createDefaultSessionBlocks,
  getWeekDayShortFromISO,
  normalizeSessionBlocksAndSlots,
} from '../../../lib/planningUtils';
import { PHYSICAL_CAPACITIES_CATALOG } from '../../../lib/planningV3Store';
import {
  IntegratedFacilitySpace,
  IntegratedStaffMember,
} from '../../../lib/planningIntegration';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import { ExerciseLibraryPickerModal } from './ExerciseLibraryPickerModal';

interface PlanningSessionStudioProps {
  isDark: boolean;
  institutionId: string;
  todayISO: string;
  plans: TrainingPlan[];
  activePlan: TrainingPlan | null;
  microcycles: MicrocycleWeek[];
  sessions: PlannedSession[];
  activeSessionId: string;
  exercises: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  disciplines: DisciplineRecord[];
  allCategories: CategoryDivisionRecord[];
  trainingAreas: TrainingAreaRecord[];
  spaces: IntegratedFacilitySpace[];
  staff: IntegratedStaffMember[];
  canCreateEdit: boolean;
  canDelete: boolean;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: (dateISO?: string) => void;
  onUpdateSession: (sessionId: string, patch: Partial<PlannedSession>) => void;
  onDuplicateSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onPublishToTrainings: (session: PlannedSession) => void;
  onLinkToTurnos: (session: PlannedSession) => void;
  onOpenInTrainingLab: (session: PlannedSession) => void;
  onSaveSessionToLibrary: (session: PlannedSession) => void;
  onSaveExerciseToLibrary: (slot: SessionExerciseSlot) => void;
  onToggleExerciseFavorite: (exerciseId: string) => void;
  onCreateCustomExercise: (exercise: ExerciseCatalogItem) => void;
  onAddMediaAssets: (assets: PlanningMediaAsset[]) => void;
  onOpenMediaPickerForSession: (sessionId: string) => void;
}

export const PlanningSessionStudio: React.FC<PlanningSessionStudioProps> = ({
  isDark,
  institutionId,
  todayISO,
  plans,
  activePlan,
  microcycles,
  sessions,
  activeSessionId,
  exercises,
  mediaAssets,
  disciplines,
  allCategories,
  trainingAreas,
  spaces,
  staff,
  canCreateEdit,
  canDelete,
  onSelectSession,
  onCreateSession,
  onUpdateSession,
  onDuplicateSession,
  onDeleteSession,
  onPublishToTrainings,
  onLinkToTurnos,
  onOpenInTrainingLab,
  onSaveSessionToLibrary,
  onSaveExerciseToLibrary,
  onToggleExerciseFavorite,
  onCreateCustomExercise,
  onAddMediaAssets,
  onOpenMediaPickerForSession,
}) => {
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [pickerBlockId, setPickerBlockId] = useState<string | null>(null);
  const [newSecondaryObj, setNewSecondaryObj] = useState('');
  const [newMaterial, setNewMaterial] = useState('');
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions
      .filter((s) => {
        if (planFilter !== 'all' && s.planId !== planFilter) return false;
        if (!q) return true;
        return (
          s.title.toLowerCase().includes(q) ||
          s.categoryName.toLowerCase().includes(q) ||
          s.objective.toLowerCase().includes(q) ||
          s.dateISO.includes(q)
        );
      })
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [planFilter, search, sessions]);

  const activeSession = useMemo(
    () =>
      sessions.find((s) => s.id === activeSessionId) ||
      filteredSessions[0] ||
      sessions[0] ||
      null,
    [activeSessionId, filteredSessions, sessions]
  );

  const normalized = useMemo(() => {
    if (!activeSession) return null;
    return normalizeSessionBlocksAndSlots(activeSession);
  }, [activeSession]);

  const activePickerBlock = useMemo(() => {
    if (!normalized || !pickerBlockId) return null;
    return normalized.blocks.find((b) => b.id === pickerBlockId) || null;
  }, [normalized, pickerBlockId]);

  const handleUpdateSlot = (slotId: string, patch: Partial<SessionExerciseSlot>) => {
    if (!activeSession || !canCreateEdit) return;
    const nextExercises = (activeSession.exercises || []).map((ex) =>
      ex.id === slotId ? { ...ex, ...patch } : ex
    );
    const totalDur = nextExercises.reduce((acc, e) => acc + (e.durationMin || 0), 0);
    onUpdateSession(activeSession.id, {
      exercises: nextExercises,
      durationMin: totalDur > 0 ? Math.max(activeSession.durationMin, totalDur) : activeSession.durationMin,
      loadAu:
        (totalDur > 0 ? Math.max(activeSession.durationMin, totalDur) : activeSession.durationMin) *
        (activeSession.targetRpe || 6),
    });
  };

  const handleRemoveSlot = (slotId: string) => {
    if (!activeSession || !canCreateEdit) return;
    onUpdateSession(activeSession.id, {
      exercises: (activeSession.exercises || []).filter((e) => e.id !== slotId),
    });
  };

  const handleAddManualExercise = (block: SessionBlock) => {
    if (!activeSession || !canCreateEdit) return;
    const slot: SessionExerciseSlot = {
      id: `slot_${Date.now()}`,
      exerciseId: `custom_${Date.now()}`,
      exerciseName: 'Nuevo ejercicio / tarea',
      blockType:
        block.name.toLowerCase().includes('calor') || block.name.toLowerCase().includes('movilidad')
          ? 'Activación / Movilidad'
          : block.name.toLowerCase().includes('calma')
          ? 'Recuperación'
          : 'Técnico-Táctico',
      blockId: block.id,
      order: (activeSession.exercises || []).length,
      setsReps: '3 x 10',
      sets: 3,
      reps: '10',
      durationMin: 12,
      intensityRpe: activeSession.targetRpe || 6,
      intensityLabel: 'Media',
      physicalCapacity: 'Fuerza',
      restBetweenSetsSec: 90,
      materialRequired: '',
      technicalCues: '',
      specificObjective: '',
      notes: '',
    };
    onUpdateSession(activeSession.id, {
      exercises: [...(activeSession.exercises || []), slot],
    });
    setExpandedSlotId(slot.id);
  };

  const handleAddFromLibrary = (ex: ExerciseCatalogItem, blockId: string) => {
    if (!activeSession || !canCreateEdit) return;
    const slot: SessionExerciseSlot = {
      id: `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: ex.id,
      exerciseName: ex.name,
      blockType: ex.blockType,
      blockId,
      order: (activeSession.exercises || []).length,
      exerciseType: ex.exerciseType,
      setsReps: `${ex.recommendedParams?.sets || 3} x ${ex.recommendedParams?.reps || '10'}`,
      sets: ex.recommendedParams?.sets || 3,
      reps: ex.recommendedParams?.reps || '10',
      durationMin: ex.defaultDurationMin || 12,
      intensityRpe: ex.defaultRpe || activeSession.targetRpe || 6,
      intensityLabel: ex.recommendedParams?.intensity || 'Media',
      physicalCapacity: ex.exerciseType || ex.muscleGroup,
      materialRequired: ex.equipment,
      restBetweenSetsSec: 90,
      technicalCues: ex.technicalRecommendations || ex.instructions,
      specificObjective: ex.primaryObjective || '',
      referenceImageUrl: ex.imageUrl,
      referenceVideoUrl: ex.videoUrl,
      notes: ex.description || ex.instructions || '',
      librarySnapshot: {
        code: ex.code,
        name: ex.name,
        nameEn: ex.nameEn,
        discipline: ex.discipline,
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment,
        imageUrl: ex.imageUrl,
        gifUrl: ex.gifUrl,
        videoUrl: ex.videoUrl,
        technicalCues: ex.technicalRecommendations,
        capturedAtISO: new Date().toISOString(),
      },
    };
    onUpdateSession(activeSession.id, {
      exercises: [...(activeSession.exercises || []), slot],
    });
  };

  const handleAddBlock = () => {
    if (!activeSession || !normalized || !canCreateEdit) return;
    const newBlock: SessionBlock = {
      id: `blk_${Date.now()}`,
      name: `Bloque ${normalized.blocks.length + 1}`,
      color: '#2563EB',
      order: normalized.blocks.length,
      durationMin: 15,
    };
    onUpdateSession(activeSession.id, {
      blocks: [...normalized.blocks, newBlock],
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Left Sidebar: Session List */}
      <div className={`xl:col-span-4 rounded-2xl border p-4 ${surfaceCls}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">Sesiones de Entrenamiento</h3>
            <p className={`text-[11px] ${mutedCls}`}>{filteredSessions.length} sesiones</p>
          </div>
          {canCreateEdit && (
            <button
              type="button"
              onClick={() => onCreateSession(todayISO)}
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva
            </button>
          )}
        </div>

        <div className="mb-3 space-y-2">
          <div className="relative">
            <Search className={`absolute left-3 top-2.5 h-3.5 w-3.5 ${mutedCls}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar sesión, fecha o categoría..."
              className={`${inputCls} pl-8`}
            />
          </div>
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
        </div>

        <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
          {filteredSessions.length === 0 ? (
            <p className={`py-8 text-center text-xs ${mutedCls}`}>
              No hay sesiones con ese filtro.
            </p>
          ) : (
            filteredSessions.map((ses) => {
              const isSel = activeSession?.id === ses.id;
              return (
                <button
                  key={ses.id}
                  type="button"
                  onClick={() => onSelectSession(ses.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    isSel
                      ? 'border-blue-600 bg-blue-500/10'
                      : isDark
                      ? 'border-white/[0.08] bg-[#0B0E14] hover:border-white/[0.16]'
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tabular-nums text-blue-600">
                      {ses.dateISO} ({ses.dayLabel})
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        ses.status === 'Completada'
                          ? 'text-emerald-600'
                          : ses.status === 'Publicada en Entrenamientos'
                          ? 'text-blue-600'
                          : mutedCls
                      }`}
                    >
                      {ses.status}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-bold">{ses.title}</p>
                  <p className={`mt-0.5 text-[11px] tabular-nums ${mutedCls}`}>
                    {ses.categoryName} · {ses.durationMin} min · RPE {ses.targetRpe} ·{' '}
                    {ses.exercises.length} ej.
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Main: Full Session Editor */}
      <div className={`xl:col-span-8 rounded-2xl border p-5 ${surfaceCls}`}>
        {!activeSession || !normalized ? (
          <div className="py-16 text-center">
            <Dumbbell className="mx-auto mb-2 h-8 w-8 text-blue-500" />
            <p className="text-sm font-bold">Seleccioná o creá una sesión de entrenamiento</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Session Header Actions */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4 border-slate-200 dark:border-white/[0.08]">
              <div>
                <h3 className="text-base font-bold">{activeSession.title}</h3>
                <p className={`text-xs ${mutedCls}`}>
                  {activeSession.dateISO} · {activeSession.timeRange} · {activeSession.venue} · Carga prevista{' '}
                  <strong className="tabular-nums">{activeSession.loadAu} AU</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canCreateEdit && (
                  <>
                    <button
                      type="button"
                      onClick={() => onPublishToTrainings(activeSession)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Publicar en Entrenamientos
                    </button>
                    <button
                      type="button"
                      onClick={() => onLinkToTurnos(activeSession)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                        activeSession.linkedBookingSlotId
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                          : isDark
                          ? 'border-white/[0.12] text-slate-200 hover:bg-white/[0.05]'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      {activeSession.linkedBookingSlotId ? 'Turno Vinculado' : 'Reservar Turno'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInTrainingLab(activeSession)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                        isDark
                          ? 'border-white/[0.12] text-slate-200 hover:bg-white/[0.05]'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Dumbbell className="h-3.5 w-3.5" />
                      Training Lab
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveSessionToLibrary(activeSession)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                        isDark ? 'border-white/[0.12]' : 'border-slate-200'
                      }`}
                      title="Guardar sesión en biblioteca reutilizable"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateSession(activeSession.id)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                        isDark ? 'border-white/[0.12]' : 'border-slate-200'
                      }`}
                      title="Duplicar sesión"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => onDeleteSession(activeSession.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2">
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Nombre de la sesión
                </label>
                <input
                  type="text"
                  disabled={!canCreateEdit}
                  value={activeSession.title}
                  onChange={(e) => onUpdateSession(activeSession.id, { title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Tipo de actividad
                </label>
                <select
                  disabled={!canCreateEdit}
                  value={activeSession.eventKind || 'Entrenamiento'}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, {
                      eventKind: e.target.value as PlannedSession['eventKind'],
                      isRestDay: e.target.value === 'Descanso',
                    })
                  }
                  className={inputCls}
                >
                  <option value="Entrenamiento">Entrenamiento</option>
                  <option value="Evaluación">Evaluación</option>
                  <option value="Competencia">Competencia</option>
                  <option value="Partido">Partido</option>
                  <option value="Concentración">Concentración</option>
                  <option value="Descanso">Día de descanso</option>
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Fecha
                </label>
                <input
                  type="date"
                  disabled={!canCreateEdit}
                  value={activeSession.dateISO}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, {
                      dateISO: e.target.value,
                      dayLabel: getWeekDayShortFromISO(e.target.value),
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Horario
                </label>
                <input
                  type="text"
                  disabled={!canCreateEdit}
                  value={activeSession.timeRange}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { timeRange: e.target.value })
                  }
                  placeholder="17:00 - 18:30"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Sede / Espacio
                </label>
                <input
                  type="text"
                  list="planning-spaces-list"
                  disabled={!canCreateEdit}
                  value={activeSession.venue}
                  onChange={(e) => onUpdateSession(activeSession.id, { venue: e.target.value })}
                  className={inputCls}
                />
                <datalist id="planning-spaces-list">
                  {spaces.map((sp) => (
                    <option key={sp.id} value={sp.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Categoría
                </label>
                <select
                  disabled={!canCreateEdit}
                  value={activeSession.categoryId}
                  onChange={(e) => {
                    const cat = allCategories.find((c) => c.id === e.target.value);
                    onUpdateSession(activeSession.id, {
                      categoryId: e.target.value,
                      categoryName: cat?.name || activeSession.categoryName,
                    });
                  }}
                  className={inputCls}
                >
                  {allCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  {!allCategories.some((c) => c.id === activeSession.categoryId) && (
                    <option value={activeSession.categoryId}>{activeSession.categoryName}</option>
                  )}
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Grupo / Equipo
                </label>
                <input
                  type="text"
                  disabled={!canCreateEdit}
                  value={activeSession.groupName || ''}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { groupName: e.target.value })
                  }
                  placeholder="División A / Grupo Principal"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Entrenador responsable
                </label>
                <input
                  type="text"
                  list="planning-staff-list"
                  disabled={!canCreateEdit}
                  value={activeSession.responsible || ''}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { responsible: e.target.value })
                  }
                  className={inputCls}
                />
                <datalist id="planning-staff-list">
                  {staff.map((st) => (
                    <option key={st.id} value={st.fullName} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Duración (min)
                </label>
                <input
                  type="number"
                  min={5}
                  disabled={!canCreateEdit}
                  value={activeSession.durationMin}
                  onChange={(e) => {
                    const durationMin = Math.max(5, Number(e.target.value) || 0);
                    onUpdateSession(activeSession.id, {
                      durationMin,
                      loadAu: durationMin * (activeSession.targetRpe || 6),
                    });
                  }}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  RPE objetivo (1-10) / Intensidad
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={10}
                    disabled={!canCreateEdit}
                    value={activeSession.targetRpe}
                    onChange={(e) => {
                      const targetRpe = Math.min(10, Math.max(1, Number(e.target.value) || 1));
                      onUpdateSession(activeSession.id, {
                        targetRpe,
                        loadAu: (activeSession.durationMin || 60) * targetRpe,
                      });
                    }}
                    className={`${inputCls} w-20`}
                  />
                  <select
                    disabled={!canCreateEdit}
                    value={activeSession.intensityLabel || 'Media'}
                    onChange={(e) =>
                      onUpdateSession(activeSession.id, {
                        intensityLabel: e.target.value as PlannedSession['intensityLabel'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="Muy Baja">Muy Baja</option>
                    <option value="Baja">Baja</option>
                    <option value="Media">Media</option>
                    <option value="Alta">Alta</option>
                    <option value="Máxima">Máxima</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Volumen / Pausas generales
                </label>
                <input
                  type="text"
                  disabled={!canCreateEdit}
                  value={activeSession.volumeLabel || ''}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { volumeLabel: e.target.value })
                  }
                  placeholder="Ej. 4500m / Pausas 90s"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Etiqueta MD / Microciclo
                </label>
                <div className="flex gap-2">
                  <select
                    disabled={!canCreateEdit}
                    value={activeSession.mdTag}
                    onChange={(e) =>
                      onUpdateSession(activeSession.id, {
                        mdTag: e.target.value as MatchDayTag,
                      })
                    }
                    className={`${inputCls} w-28`}
                  >
                    {MATCH_DAY_TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <select
                    disabled={!canCreateEdit}
                    value={activeSession.microcycleId}
                    onChange={(e) =>
                      onUpdateSession(activeSession.id, { microcycleId: e.target.value })
                    }
                    className={inputCls}
                  >
                    {microcycles.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} · {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Estado de la sesión
                </label>
                <select
                  disabled={!canCreateEdit}
                  value={activeSession.status}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, {
                      status: e.target.value as PlannedSession['status'],
                    })
                  }
                  className={inputCls}
                >
                  <option value="Planificada">Planificada</option>
                  <option value="Publicada en Entrenamientos">Publicada en Entrenamientos</option>
                  <option value="Completada">Completada</option>
                </select>
              </div>
            </div>

            {/* Objectives & Materials */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Objetivo principal de la sesión
                </label>
                <textarea
                  rows={2}
                  disabled={!canCreateEdit}
                  value={activeSession.objective}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { objective: e.target.value })
                  }
                  className={inputCls}
                />
                <label className={`mt-2 mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Objetivos secundarios
                </label>
                <div className="flex gap-1.5 mb-1.5">
                  <input
                    type="text"
                    value={newSecondaryObj}
                    onChange={(e) => setNewSecondaryObj(e.target.value)}
                    placeholder="Agregar objetivo secundario..."
                    className={inputCls}
                  />
                  {canCreateEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSecondaryObj.trim()) return;
                        onUpdateSession(activeSession.id, {
                          secondaryObjectives: [
                            ...(activeSession.secondaryObjectives || []),
                            newSecondaryObj.trim(),
                          ],
                        });
                        setNewSecondaryObj('');
                      }}
                      className="rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white"
                    >
                      +
                    </button>
                  )}
                </div>
                <div className="space-y-1 text-xs">
                  {(activeSession.secondaryObjectives || []).map((so, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <span>• {so}</span>
                      {canCreateEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSession(activeSession.id, {
                              secondaryObjectives: (activeSession.secondaryObjectives || []).filter(
                                (_, idx) => idx !== i
                              ),
                            })
                          }
                          className="text-rose-500 text-[11px]"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Materiales necesarios
                </label>
                <div className="flex gap-1.5 mb-1.5">
                  <input
                    type="text"
                    value={newMaterial}
                    onChange={(e) => setNewMaterial(e.target.value)}
                    placeholder="Conos, pecheras, vallas, balones..."
                    className={inputCls}
                  />
                  {canCreateEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!newMaterial.trim()) return;
                        onUpdateSession(activeSession.id, {
                          materials: [...(activeSession.materials || []), newMaterial.trim()],
                        });
                        setNewMaterial('');
                      }}
                      className="rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white"
                    >
                      +
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-xs mb-2">
                  {(activeSession.materials || []).map((mat, i) => (
                    <span key={i} className="inline-flex items-center gap-1 font-medium">
                      • {mat}
                      {canCreateEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSession(activeSession.id, {
                              materials: (activeSession.materials || []).filter((_, idx) => idx !== i),
                            })
                          }
                          className="text-rose-500"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Observaciones / Indicaciones del entrenador
                </label>
                <textarea
                  rows={2}
                  disabled={!canCreateEdit}
                  value={activeSession.coachNotes}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { coachNotes: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            {/* 3 Phases Overview */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className={`mb-1 block text-[11px] font-semibold text-amber-600`}>
                  1. Entrada en calor (Resumen)
                </label>
                <textarea
                  rows={2}
                  disabled={!canCreateEdit}
                  value={activeSession.warmupNotes || ''}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { warmupNotes: e.target.value })
                  }
                  placeholder="Movilidad, activación neuromuscular..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold text-blue-600`}>
                  2. Parte principal (Resumen)
                </label>
                <textarea
                  rows={2}
                  disabled={!canCreateEdit}
                  value={activeSession.mainPartNotes || ''}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { mainPartNotes: e.target.value })
                  }
                  placeholder="Contenido central físico/técnico-táctico..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold text-emerald-600`}>
                  3. Vuelta a la calma (Resumen)
                </label>
                <textarea
                  rows={2}
                  disabled={!canCreateEdit}
                  value={activeSession.cooldownNotes || ''}
                  onChange={(e) =>
                    onUpdateSession(activeSession.id, { cooldownNotes: e.target.value })
                  }
                  placeholder="Estiramientos, respiración, feedback..."
                  className={inputCls}
                />
              </div>
            </div>

            {/* Structured Blocks & Exercises */}
            <div className="border-t pt-4 border-slate-200 dark:border-white/[0.08]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <Layers className="h-4 w-4 text-blue-600" />
                    Bloques y Ejercicios ({normalized.exercises.length})
                  </h4>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Configurá series, repeticiones, distancia, intensidad, recuperación, material y multimedia por ejercicio
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenMediaPickerForSession(activeSession.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                      isDark ? 'border-white/[0.12]' : 'border-slate-200'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Adjuntos ({activeSession.mediaAssetIds?.length || 0})
                  </button>
                  {canCreateEdit && (
                    <button
                      type="button"
                      onClick={handleAddBlock}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                        isDark ? 'border-white/[0.12]' : 'border-slate-200'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Bloque
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {normalized.blocks.map((block) => {
                  const blockSlots = normalized.exercises.filter((e) => e.blockId === block.id);
                  return (
                    <div
                      key={block.id}
                      className={`rounded-xl border p-3 ${
                        isDark
                          ? 'border-white/[0.08] bg-[#0B0E14]'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: block.color }}
                          />
                          <input
                            type="text"
                            disabled={!canCreateEdit}
                            value={block.name}
                            onChange={(e) => {
                              const nextBlocks = normalized.blocks.map((b) =>
                                b.id === block.id ? { ...b, name: e.target.value } : b
                              );
                              onUpdateSession(activeSession.id, { blocks: nextBlocks });
                            }}
                            className="bg-transparent text-xs font-bold focus:outline-none"
                          />
                          <span className={`text-[11px] tabular-nums ${mutedCls}`}>
                            ({blockSlots.length} ejercicios)
                          </span>
                        </div>
                        {canCreateEdit && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPickerBlockId(block.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                            >
                              <Dumbbell className="h-3 w-3" />
                              + Biblioteca
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAddManualExercise(block)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                                isDark
                                  ? 'border-white/[0.12] text-slate-200'
                                  : 'border-slate-200 bg-white text-slate-700'
                              }`}
                            >
                              <Plus className="h-3 w-3" />
                              Manual
                            </button>
                          </div>
                        )}
                      </div>

                      {blockSlots.length === 0 ? (
                        <p className={`py-2 text-[11px] ${mutedCls}`}>
                          Sin ejercicios en este bloque. Usá "+ Biblioteca" o "+ Manual".
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {blockSlots.map((slot) => {
                            const isExp = expandedSlotId === slot.id;
                            return (
                              <div
                                key={slot.id}
                                className={`rounded-xl border p-2.5 ${
                                  isDark
                                    ? 'border-white/[0.08] bg-[#121722]'
                                    : 'border-slate-200 bg-white'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedSlotId(isExp ? null : slot.id)
                                      }
                                      className={`rounded p-0.5 ${mutedCls}`}
                                    >
                                      {isExp ? (
                                        <ChevronUp className="h-4 w-4" />
                                      ) : (
                                        <ChevronDown className="h-4 w-4" />
                                      )}
                                    </button>
                                    <input
                                      type="text"
                                      disabled={!canCreateEdit}
                                      value={slot.exerciseName}
                                      onChange={(e) =>
                                        handleUpdateSlot(slot.id, { exerciseName: e.target.value })
                                      }
                                      className="bg-transparent text-xs font-bold focus:outline-none min-w-[180px]"
                                    />
                                    <span className={`text-[11px] tabular-nums ${mutedCls}`}>
                                      {slot.sets || 3}x{slot.reps || slot.setsReps} ·{' '}
                                      {slot.durationMin} min · RPE {slot.intensityRpe}
                                      {slot.distanceLabel ? ` · ${slot.distanceLabel}` : ''}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onSaveExerciseToLibrary(slot)}
                                      title="Guardar ejercicio en Biblioteca Central"
                                      className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                                        isDark ? 'border-white/[0.12]' : 'border-slate-200'
                                      }`}
                                    >
                                      <BookmarkPlus className="h-3 w-3" />
                                    </button>
                                    {canCreateEdit && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveSlot(slot.id)}
                                        className="rounded-lg border border-rose-500/30 px-2 py-1 text-[10px] font-semibold text-rose-500 hover:bg-rose-500/10"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {isExp && (
                                  <div className="mt-3 grid grid-cols-2 gap-2.5 border-t pt-3 border-slate-200 dark:border-white/[0.08] sm:grid-cols-4">
                                    <div>
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Capacidad física
                                      </label>
                                      <select
                                        disabled={!canCreateEdit}
                                        value={slot.physicalCapacity || ''}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            physicalCapacity: e.target.value,
                                          })
                                        }
                                        className={inputCls}
                                      >
                                        <option value="">Seleccionar...</option>
                                        {PHYSICAL_CAPACITIES_CATALOG.map((c) => (
                                          <option key={c} value={c}>
                                            {c}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div>
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Series
                                      </label>
                                      <input
                                        type="number"
                                        min={1}
                                        disabled={!canCreateEdit}
                                        value={slot.sets || 3}
                                        onChange={(e) => {
                                          const sets = Number(e.target.value) || 1;
                                          handleUpdateSlot(slot.id, {
                                            sets,
                                            setsReps: `${sets} x ${slot.reps || '10'}`,
                                          });
                                        }}
                                        className={inputCls}
                                      />
                                    </div>
                                    <div>
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Repeticiones
                                      </label>
                                      <input
                                        type="text"
                                        disabled={!canCreateEdit}
                                        value={slot.reps || slot.setsReps || ''}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            reps: e.target.value,
                                            setsReps: `${slot.sets || 3} x ${e.target.value}`,
                                          })
                                        }
                                        className={inputCls}
                                      />
                                    </div>
                                    <div>
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Distancia / Volumen
                                      </label>
                                      <input
                                        type="text"
                                        disabled={!canCreateEdit}
                                        value={slot.distanceLabel || ''}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            distanceLabel: e.target.value,
                                          })
                                        }
                                        placeholder="Ej. 4 x 30m"
                                        className={inputCls}
                                      />
                                    </div>
                                    <div>
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Duración (min)
                                      </label>
                                      <input
                                        type="number"
                                        min={1}
                                        disabled={!canCreateEdit}
                                        value={slot.durationMin}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            durationMin: Number(e.target.value) || 1,
                                          })
                                        }
                                        className={inputCls}
                                      />
                                    </div>
                                    <div>
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Intensidad (RPE / Zona)
                                      </label>
                                      <input
                                        type="text"
                                        disabled={!canCreateEdit}
                                        value={slot.intensityLabel || `RPE ${slot.intensityRpe}`}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            intensityLabel: e.target.value,
                                          })
                                        }
                                        className={inputCls}
                                      />
                                    </div>
                                    <div>
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Recuperación (seg)
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        disabled={!canCreateEdit}
                                        value={slot.restBetweenSetsSec ?? 90}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            restBetweenSetsSec: Number(e.target.value) || 0,
                                          })
                                        }
                                        className={inputCls}
                                      />
                                    </div>
                                    <div>
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Material necesario
                                      </label>
                                      <input
                                        type="text"
                                        disabled={!canCreateEdit}
                                        value={slot.materialRequired || ''}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            materialRequired: e.target.value,
                                          })
                                        }
                                        className={inputCls}
                                      />
                                    </div>
                                    <div className="sm:col-span-2">
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Objetivo específico & Consignas técnicas
                                      </label>
                                      <input
                                        type="text"
                                        disabled={!canCreateEdit}
                                        value={slot.technicalCues || ''}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            technicalCues: e.target.value,
                                          })
                                        }
                                        placeholder="Postura, ritmo, control de caída..."
                                        className={inputCls}
                                      />
                                    </div>
                                    <div className="sm:col-span-2">
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        URL Imagen / Video de referencia
                                      </label>
                                      <input
                                        type="text"
                                        disabled={!canCreateEdit}
                                        value={slot.referenceVideoUrl || slot.referenceImageUrl || ''}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, {
                                            referenceVideoUrl: e.target.value,
                                          })
                                        }
                                        placeholder="https://..."
                                        className={inputCls}
                                      />
                                    </div>
                                    <div className="sm:col-span-4">
                                      <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                        Descripción / Notas del ejercicio
                                      </label>
                                      <textarea
                                        rows={2}
                                        disabled={!canCreateEdit}
                                        value={slot.notes}
                                        onChange={(e) =>
                                          handleUpdateSlot(slot.id, { notes: e.target.value })
                                        }
                                        className={inputCls}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Exercise Library Picker */}
      {activePickerBlock && (
        <ExerciseLibraryPickerModal
          isOpen={Boolean(activePickerBlock)}
          isDark={isDark}
          institutionId={institutionId}
          exercises={exercises}
          mediaAssets={mediaAssets}
          targetBlockName={activePickerBlock.name}
          multiSelectMode={true}
          centralDisciplines={disciplines}
          centralCategories={allCategories}
          centralAreas={trainingAreas}
          preferredSportId={activePlan?.sportId || null}
          preferredCategoryId={activeSession?.categoryId || activePlan?.categoryId || null}
          onClose={() => setPickerBlockId(null)}
          onSelectExercise={(ex) => {
            handleAddFromLibrary(ex, activePickerBlock.id);
            setPickerBlockId(null);
          }}
          onSelectMultiple={(exs) => {
            exs.forEach((ex) => handleAddFromLibrary(ex, activePickerBlock.id));
            setPickerBlockId(null);
          }}
          onToggleFavorite={onToggleExerciseFavorite}
          onCreateCustomExercise={onCreateCustomExercise}
          onAddMediaAssets={onAddMediaAssets}
        />
      )}
    </div>
  );
};
