import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Dumbbell,
  ExternalLink,
  Film,
  GripVertical,
  Layers,
  Link2,
  PauseCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Unlink,
} from 'lucide-react';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  TrainingAreaRecord,
  getAreasForCategory,
  normalizeBindings,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import {
  ExerciseCatalogItem,
  ExerciseGroupingMode,
  MATCH_DAY_TAGS,
  MatchDayTag,
  PlannedSession,
  SessionBlock,
  SessionExerciseSlot,
  TRAINING_OBJECTIVES_CATALOG,
  getWeekDayShortFromISO,
  normalizeSessionBlocksAndSlots,
} from '../../../lib/planningUtils';
import { buildImmutableSessionSlotFromExercise } from '../../../lib/exerciseLibraryUtils';
import { ExerciseLibraryPickerModal } from './ExerciseLibraryPickerModal';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';

export interface LinkedWorkoutLite {
  id: string;
  code: string;
  title: string;
  dateISO: string;
  categoryId: string;
  categoryName: string;
  areaId?: string;
}

interface SessionBuilderTabProps {
  isDark: boolean;
  institutionId: string;
  sessions: PlannedSession[];
  activeSession: PlannedSession | null;
  categories: CategoryDivisionRecord[];
  allCategories?: CategoryDivisionRecord[];
  disciplines?: DisciplineRecord[];
  trainingAreas?: TrainingAreaRecord[];
  labWorkouts?: LinkedWorkoutLite[];
  exercises: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  onSelectSession: (sessionId: string) => void;
  onCreateSession: () => void;
  onDuplicateSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onUpdateSession: (sessionId: string, patch: Partial<PlannedSession>) => void;
  onPublishSession: (session: PlannedSession) => void;
  onCreateWorkoutInLab?: (session: PlannedSession) => void;
  onOpenWorkoutInLab?: (workoutId: string) => void;
  onToggleExerciseFavorite: (exerciseId: string) => void;
  onCreateCustomExercise: (exercise: ExerciseCatalogItem) => void;
  onOpenMediaPicker: (target: { type: 'session' | 'block' | 'slot'; sessionId: string; targetId: string }) => void;
  onOpenAIForSession: (session: PlannedSession) => void;
}

const BLOCK_COLOR_SWATCHES = ['#C68A32', '#3B7DDD', '#735EC2', '#C83246', '#2E8B6D', '#64748b'];

export const SessionBuilderTab: React.FC<SessionBuilderTabProps> = ({
  isDark,
  institutionId,
  sessions,
  activeSession,
  categories,
  allCategories,
  disciplines = [],
  trainingAreas = [],
  labWorkouts = [],
  exercises,
  mediaAssets,
  onSelectSession,
  onCreateSession,
  onDuplicateSession,
  onDeleteSession,
  onUpdateSession,
  onPublishSession,
  onCreateWorkoutInLab,
  onOpenWorkoutInLab,
  onToggleExerciseFavorite,
  onCreateCustomExercise,
  onOpenMediaPicker,
  onOpenAIForSession,
}) => {
  const lookupCategories = allCategories && allCategories.length > 0 ? allCategories : categories;
  const [pickerTargetBlockId, setPickerTargetBlockId] = useState<string | null>(null);
  const [newBlockName, setNewBlockName] = useState('');
  const [draggedSlotId, setDraggedSlotId] = useState<string | null>(null);
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);

  const cardCls = isDark
    ? 'sp-neon-card bg-[#0B0F18] text-slate-100'
    : 'sp-neon-card bg-white text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const currentIdx = activeSession
    ? sessions.findIndex((s) => s.id === activeSession.id)
    : -1;

  const commitBlocksAndSlots = (
    ses: PlannedSession,
    nextBlocks: SessionBlock[],
    nextSlots: SessionExerciseSlot[]
  ) => {
    const orderedBlocks = nextBlocks.map((b, i) => ({ ...b, order: i }));
    const blockSum = orderedBlocks.reduce((acc, b) => {
      const slotSum = nextSlots
        .filter((e) => e.blockId === b.id)
        .reduce((s, e) => s + (Number(e.durationMin) || 0), 0);
      return acc + Math.max(Number(b.durationMin) || 0, slotSum);
    }, 0);
    const totalDuration = Math.max(15, blockSum);
    onUpdateSession(ses.id, {
      blocks: orderedBlocks,
      exercises: nextSlots,
      durationMin: totalDuration,
      loadAu: totalDuration * (ses.targetRpe || 5),
      updatedAtISO: new Date().toISOString(),
    });
  };

  if (!activeSession) {
    return (
      <div className={`rounded-2xl border p-12 text-center ${cardCls}`}>
        <p className={`mb-4 text-sm ${mutedCls}`}>
          No hay ninguna sesión seleccionada en esta planificación.
        </p>
        <button
          type="button"
          onClick={onCreateSession}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-500"
        >
          <Plus className="h-4 w-4" />
          Crear Primera Sesión
        </button>
      </div>
    );
  }

  const normalized = normalizeSessionBlocksAndSlots(activeSession);
  const blocks = normalized.blocks;
  const slots = normalized.exercises;

  const handleAddBlock = (isPause = false) => {
    const name = isPause
      ? 'Pausa / Recuperación Activa'
      : newBlockName.trim() || `Bloque Personalizado ${blocks.length + 1}`;
    const newBlk: SessionBlock = {
      id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name,
      color: isPause ? '#64748b' : '#C83246',
      order: blocks.length,
      durationMin: isPause ? 5 : 15,
      isRestPause: isPause,
    };
    commitBlocksAndSlots(activeSession, [...blocks, newBlk], slots);
    if (!isPause) setNewBlockName('');
  };

  const handleMoveBlock = (blkId: string, dir: -1 | 1) => {
    const idx = blocks.findIndex((b) => b.id === blkId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    commitBlocksAndSlots(activeSession, copy, slots);
  };

  const handleDuplicateBlock = (blk: SessionBlock) => {
    const dupId = `blk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const dupBlock: SessionBlock = { ...blk, id: dupId, name: `${blk.name} (Copia)` };
    const dupSlots = slots
      .filter((s) => s.blockId === blk.id)
      .map((s, idx) => ({
        ...s,
        id: `slot_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        blockId: dupId,
      }));
    commitBlocksAndSlots(activeSession, [...blocks, dupBlock], [...slots, ...dupSlots]);
  };

  const handleDeleteBlock = (blkId: string) => {
    if (blocks.length <= 1) return;
    commitBlocksAndSlots(
      activeSession,
      blocks.filter((b) => b.id !== blkId),
      slots.filter((s) => s.blockId !== blkId)
    );
  };

  const handleAddExerciseToBlock = (ex: ExerciseCatalogItem) => {
    const targetBlk = pickerTargetBlockId || blocks[0].id;
    const orderIdx = slots.filter((s) => s.blockId === targetBlk).length;
    const newSlot = buildImmutableSessionSlotFromExercise(
      ex,
      targetBlk,
      orderIdx,
      activeSession.objective
    );
    commitBlocksAndSlots(activeSession, blocks, [...slots, newSlot]);
    setPickerTargetBlockId(null);
    setExpandedSlotId(newSlot.id);
  };

  const handleAddPauseSlot = (blockId: string) => {
    const pauseSlot: SessionExerciseSlot = {
      id: `slot_pause_${Date.now()}`,
      exerciseId: 'pause_internal',
      exerciseName: 'Pausa / Hidratación / Cambio de Estación',
      blockType: 'Recuperación',
      blockId,
      durationMin: 3,
      durationSec: 180,
      intensityRpe: 1,
      setsReps: '3 min pausa',
      isPauseSlot: true,
      notes: 'Hidratación y feedback técnico antes del siguiente estímulo.',
    };
    commitBlocksAndSlots(activeSession, blocks, [...slots, pauseSlot]);
  };

  const handleUpdateSlot = (slotId: string, patch: Partial<SessionExerciseSlot>) => {
    const nextSlots = slots.map((s) => (s.id === slotId ? { ...s, ...patch } : s));
    commitBlocksAndSlots(activeSession, blocks, nextSlots);
  };

  const handleDuplicateSlot = (slot: SessionExerciseSlot) => {
    const clone: SessionExerciseSlot = {
      ...slot,
      id: `slot_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    };
    commitBlocksAndSlots(activeSession, blocks, [...slots, clone]);
  };

  const handleDeleteSlot = (slotId: string) => {
    commitBlocksAndSlots(
      activeSession,
      blocks,
      slots.filter((s) => s.id !== slotId)
    );
  };

  const handleDropOnSlot = (targetSlotId: string, targetBlockId: string) => {
    if (!draggedSlotId || draggedSlotId === targetSlotId) return;
    const moving = slots.find((s) => s.id === draggedSlotId);
    if (!moving) return;
    const remaining = slots.filter((s) => s.id !== draggedSlotId);
    const targetIdx = remaining.findIndex((s) => s.id === targetSlotId);
    const updatedMoving = { ...moving, blockId: targetBlockId };
    if (targetIdx === -1) {
      remaining.push(updatedMoving);
    } else {
      remaining.splice(targetIdx, 0, updatedMoving);
    }
    setDraggedSlotId(null);
    commitBlocksAndSlots(activeSession, blocks, remaining);
  };

  const targetBlockForModal = blocks.find((b) => b.id === pickerTargetBlockId)?.name || 'Bloque';

  return (
    <div className="space-y-5">
      {/* Top Session Switcher + Navigation */}
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={currentIdx <= 0}
            onClick={() => currentIdx > 0 && onSelectSession(sessions[currentIdx - 1].id)}
            className={`rounded-xl border p-2 disabled:opacity-40 ${
              isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
            }`}
            title="Sesión anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <select
            value={activeSession.id}
            onChange={(e) => onSelectSession(e.target.value)}
            className={`${inputCls} w-72 font-semibold`}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.dateISO} ({s.mdTag}) · {s.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={currentIdx === -1 || currentIdx >= sessions.length - 1}
            onClick={() =>
              currentIdx < sessions.length - 1 && onSelectSession(sessions[currentIdx + 1].id)
            }
            className={`rounded-xl border p-2 disabled:opacity-40 ${
              isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
            }`}
            title="Siguiente sesión"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAIForSession(activeSession)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-600 hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Asistente IA Sesión
          </button>
          <button
            type="button"
            onClick={onCreateSession}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva Sesión
          </button>
          <button
            type="button"
            onClick={() => onDuplicateSession(activeSession.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
            }`}
          >
            <Copy className="h-3.5 w-3.5" />
            Duplicar
          </button>
          <button
            type="button"
            onClick={() => onPublishSession(activeSession)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Send className="h-3.5 w-3.5" />
            Publicar en Entrenamientos
          </button>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteSession(activeSession.id)}
              className="rounded-xl border border-rose-500/30 p-2 text-rose-500 hover:bg-rose-500/10"
              title="Eliminar sesión"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Session Details Card */}
      <div className={`rounded-2xl border p-5 ${cardCls}`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-bold text-rose-500">
              {activeSession.mdTag} · {activeSession.dayLabel}
            </span>
            <h3 className="font-display text-base font-bold">Configuración General de la Sesión</h3>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/10 px-3 py-1.5 font-bold text-rose-500">
              <Clock className="h-3.5 w-3.5" />
              Duración Total Auto: {normalized.totalDurationMin} min
            </span>
            <span className={`rounded-xl px-3 py-1.5 font-bold ${isDark ? 'bg-[#182032]' : 'bg-slate-100'}`}>
              Carga: {activeSession.loadAu} AU
            </span>
            <button
              type="button"
              onClick={() =>
                onOpenMediaPicker({
                  type: 'session',
                  sessionId: activeSession.id,
                  targetId: activeSession.id,
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold ${
                isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
              }`}
            >
              <Film className="h-3.5 w-3.5 text-rose-500" />
              Multimedia ({activeSession.mediaAssetIds?.length || 0})
            </button>
          </div>
        </div>

        <div className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link2 className="h-4 w-4 text-rose-500" />
            <span className="font-bold">Sincronización Training Lab:</span>
            {activeSession.linkedWorkoutId ? (
              <>
                <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-400">
                  Vinculado: {activeSession.linkedWorkoutTitle || activeSession.linkedWorkoutId}
                </span>
                {onOpenWorkoutInLab && (
                  <button
                    type="button"
                    onClick={() => onOpenWorkoutInLab(activeSession.linkedWorkoutId!)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Abrir en Training Lab
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSession(activeSession.id, {
                      linkedWorkoutId: undefined,
                      linkedWorkoutTitle: undefined,
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                    isDark ? 'border-white/[0.10] text-slate-300 hover:bg-[#182032]' : 'border-slate-200/90 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Unlink className="h-3 w-3" />
                  Desvincular
                </button>
              </>
            ) : (
              <span className={mutedCls}>Sin entrenamiento diario vinculado aún</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onCreateWorkoutInLab && (
              <button
                type="button"
                onClick={() => onCreateWorkoutInLab(activeSession)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-600 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Crear entrenamiento en Lab
              </button>
            )}
            {labWorkouts.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  const chosen = labWorkouts.find((w) => w.id === e.target.value);
                  if (!chosen) return;
                  onUpdateSession(activeSession.id, {
                    linkedWorkoutId: chosen.id,
                    linkedWorkoutTitle: `${chosen.code} · ${chosen.title}`,
                    status: 'Publicada en Entrenamientos',
                  });
                }}
                className={`${inputCls} w-60`}
              >
                <option value="">Vincular entrenamiento existente...</option>
                {labWorkouts
                  .slice()
                  .sort((a, b) => {
                    const aMatch = a.categoryId === activeSession.categoryId ? 0 : 1;
                    const bMatch = b.categoryId === activeSession.categoryId ? 0 : 1;
                    return aMatch - bMatch;
                  })
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.categoryId === activeSession.categoryId ? '★ ' : ''}
                      {w.code} · {w.title} ({w.dateISO})
                    </option>
                  ))}
              </select>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
              Nombre del entrenamiento
            </label>
            <input
              value={activeSession.title}
              onChange={(e) => onUpdateSession(activeSession.id, { title: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Fecha</label>
            <input
              type="date"
              value={activeSession.dateISO}
              onChange={(e) =>
                onUpdateSession(activeSession.id, {
                  dateISO: e.target.value,
                  dayLabel: getWeekDayShortFromISO(e.target.value),
                })
              }
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Horario</label>
            <input
              value={activeSession.timeRange}
              onChange={(e) => onUpdateSession(activeSession.id, { timeRange: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
              Lugar de entrenamiento
            </label>
            <input
              value={activeSession.venue}
              onChange={(e) => onUpdateSession(activeSession.id, { venue: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Responsable</label>
            <input
              value={activeSession.responsible || ''}
              onChange={(e) => onUpdateSession(activeSession.id, { responsible: e.target.value })}
              placeholder="Entrenador / PF"
              className={inputCls}
            />
          </div>
          {disciplines.length > 0 && (
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Disciplina</label>
              <select
                value={
                  activeSession.sportId ||
                  lookupCategories.find((c) => c.id === activeSession.categoryId)?.disciplineId ||
                  ''
                }
                onChange={(e) => {
                  const nextSportId = e.target.value;
                  const matchingCats = categories.filter((c) => c.disciplineId === nextSportId);
                  const fallbackCat = matchingCats.some((c) => c.id === activeSession.categoryId)
                    ? null
                    : matchingCats[0] || null;
                  onUpdateSession(activeSession.id, {
                    sportId: nextSportId || undefined,
                    ...(fallbackCat
                      ? {
                          categoryId: fallbackCat.id,
                          categoryName: fallbackCat.name,
                          categoryBindings: normalizeBindings({
                            sportId: nextSportId || fallbackCat.disciplineId,
                            categoryId: fallbackCat.id,
                            areaId: activeSession.areaId,
                            subareaId: activeSession.subareaId,
                            categoryBindings: activeSession.categoryBindings,
                          }),
                        }
                      : {}),
                  });
                }}
                className={inputCls}
              >
                <option value="">Todas las disciplinas</option>
                {disciplines.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Categoría (ID central)</label>
            <select
              value={activeSession.categoryId}
              onChange={(e) => {
                const cat = lookupCategories.find((c) => c.id === e.target.value);
                onUpdateSession(activeSession.id, {
                  categoryId: e.target.value,
                  categoryName: cat?.name || activeSession.categoryName,
                  sportId: cat?.disciplineId || activeSession.sportId,
                  venue: cat?.venue || activeSession.venue,
                  timeRange: cat?.timeRange || activeSession.timeRange,
                  responsible: cat?.headCoach || activeSession.responsible,
                  categoryBindings: normalizeBindings({
                    sportId: cat?.disciplineId || activeSession.sportId || '',
                    categoryId: e.target.value,
                    areaId: activeSession.areaId,
                    subareaId: activeSession.subareaId,
                    categoryBindings: activeSession.categoryBindings,
                  }),
                });
              }}
              className={inputCls}
            >
              {(() => {
                const activeCatObj = lookupCategories.find((c) => c.id === activeSession.categoryId);
                const list =
                  activeCatObj && !categories.some((c) => c.id === activeCatObj.id)
                    ? [activeCatObj, ...categories]
                    : categories;
                return list.map((c) => {
                  const resolved = resolveCanonicalCategoryName(c.id, c.name, lookupCategories);
                  return (
                    <option key={c.id} value={c.id}>
                      {resolved.name}
                      {resolved.isArchived ? ' (Archivada)' : ''}
                    </option>
                  );
                });
              })()}
            </select>
          </div>
          {trainingAreas.length > 0 && (() => {
            const activeCatObj =
              lookupCategories.find((c) => c.id === activeSession.categoryId) || null;
            const catAreas = getAreasForCategory(trainingAreas, activeCatObj);
            const selectedArea = catAreas.find((a) => a.id === activeSession.areaId);
            return (
              <>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Área de Entrenamiento
                  </label>
                  <select
                    value={activeSession.areaId || ''}
                    onChange={(e) =>
                      onUpdateSession(activeSession.id, {
                        areaId: e.target.value || undefined,
                        subareaId: undefined,
                      })
                    }
                    className={inputCls}
                  >
                    <option value="">General / Todas las áreas</option>
                    {catAreas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                {selectedArea && selectedArea.subareas.length > 0 && (
                  <div>
                    <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                      Subárea
                    </label>
                    <select
                      value={activeSession.subareaId || ''}
                      onChange={(e) =>
                        onUpdateSession(activeSession.id, {
                          subareaId: e.target.value || undefined,
                        })
                      }
                      className={inputCls}
                    >
                      <option value="">Todas las subáreas</option>
                      {selectedArea.subareas.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            );
          })()}
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
              Grupo asignado
            </label>
            {(() => {
              const catGroups =
                lookupCategories.find((c) => c.id === activeSession.categoryId)?.groups || [];
              if (catGroups.length > 0) {
                return (
                  <select
                    value={activeSession.groupName || ''}
                    onChange={(e) => onUpdateSession(activeSession.id, { groupName: e.target.value })}
                    className={inputCls}
                  >
                    <option value="Todos">Todos los grupos</option>
                    {catGroups.map((g) => (
                      <option key={g.id} value={g.name}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                );
              }
              return (
                <input
                  value={activeSession.groupName || ''}
                  onChange={(e) => onUpdateSession(activeSession.id, { groupName: e.target.value })}
                  placeholder="Grupo A / Titulares / Todos"
                  className={inputCls}
                />
              );
            })()}
          </div>

          <div className="sm:col-span-2">
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
              Objetivo principal
            </label>
            <input
              value={activeSession.objective}
              onChange={(e) => onUpdateSession(activeSession.id, { objective: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
              Intensidad prevista & RPE
            </label>
            <div className="flex gap-2">
              <select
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
              <input
                type="number"
                min={1}
                max={10}
                value={activeSession.targetRpe}
                onChange={(e) => {
                  const rpe = Math.max(1, Math.min(10, Number(e.target.value) || 5));
                  onUpdateSession(activeSession.id, {
                    targetRpe: rpe,
                    loadAu: normalized.totalDurationMin * rpe,
                  });
                }}
                className={`${inputCls} w-20 font-mono`}
                title="RPE 1-10"
              />
            </div>
          </div>
          <div>
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
              Etiqueta MD / Ciclo
            </label>
            <select
              value={activeSession.mdTag}
              onChange={(e) =>
                onUpdateSession(activeSession.id, { mdTag: e.target.value as MatchDayTag })
              }
              className={inputCls}
            >
              {MATCH_DAY_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
              Objetivos secundarios y observaciones de sesión
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  const curr = activeSession.secondaryObjectives || [];
                  if (!curr.includes(e.target.value)) {
                    onUpdateSession(activeSession.id, {
                      secondaryObjectives: [...curr, e.target.value],
                    });
                  }
                }}
                className={inputCls}
              >
                <option value="">
                  + Agregar objetivo secundario ({activeSession.secondaryObjectives?.join(', ') || 'ninguno'})
                </option>
                {TRAINING_OBJECTIVES_CATALOG.map((obj) => (
                  <option key={obj} value={obj}>
                    {obj}
                  </option>
                ))}
              </select>
              <input
                value={activeSession.observations || activeSession.coachNotes}
                onChange={(e) =>
                  onUpdateSession(activeSession.id, {
                    observations: e.target.value,
                    coachNotes: e.target.value,
                  })
                }
                placeholder="Observaciones operativas, equipamiento especial o aclaraciones..."
                className={inputCls}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Add Block Bar */}
      <CrimsonSectionBanner
        icon={<Layers className="h-4 w-4" />}
        title={`Bloques Editables de la Sesión (${blocks.length})`}
        subtitle="Organiza los bloques, tiempos y ejercicios con arrastre directo"
        helpId="planificaciones.bloques_sesion"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={newBlockName}
              onChange={(e) => setNewBlockName(e.target.value)}
              placeholder="Nombre de nuevo bloque..."
              className="w-52 rounded-xl border border-white/25 bg-black/40 px-3 py-1.5 text-xs text-white placeholder:text-rose-100/70 focus:outline-none focus:border-white"
            />
            <button
              type="button"
              onClick={() => handleAddBlock(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-black/40 border border-white/25 px-3 py-1.5 text-xs font-bold text-white hover:bg-black/60 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Crear Bloque
            </button>
            <button
              type="button"
              onClick={() => handleAddBlock(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-black/30 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/50 cursor-pointer"
            >
              <PauseCircle className="h-3.5 w-3.5 text-amber-300" />
              Bloque Pausa
            </button>
          </div>
        }
      />

      {/* Editable Blocks List */}
      <div className="space-y-4">
        {blocks.map((blk, blkIdx) => {
          const blkSlots = slots.filter((s) => s.blockId === blk.id);
          return (
            <div
              key={blk.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedSlotId && blkSlots.length === 0) {
                  handleDropOnSlot('', blk.id);
                }
              }}
              className={`overflow-hidden rounded-2xl border transition ${cardCls}`}
            >
              <div className="h-1 w-full opacity-85" style={{ backgroundColor: blk.color }} />
              <div className="p-4">
              {/* Block Header */}
              <div className={`mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold tabular-nums" style={{ color: blk.color }}>
                    #{blkIdx + 1}
                  </span>
                  <input
                    value={blk.name}
                    onChange={(e) =>
                      commitBlocksAndSlots(
                        activeSession,
                        blocks.map((b) => (b.id === blk.id ? { ...b, name: e.target.value } : b)),
                        slots
                      )
                    }
                    className={`${inputCls} w-56 font-bold`}
                  />
                  <div className="flex items-center gap-1">
                    {BLOCK_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          commitBlocksAndSlots(
                            activeSession,
                            blocks.map((b) => (b.id === blk.id ? { ...b, color: hex } : b)),
                            slots
                          )
                        }
                        className={`h-4 w-4 rounded-full border ${
                          blk.color === hex ? 'ring-2 ring-white' : 'border-transparent opacity-70'
                        }`}
                        style={{ backgroundColor: hex }}
                        title="Cambiar color de bloque"
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className={`text-[11px] ${mutedCls}`}>Duración (min):</span>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={blk.durationMin}
                      onChange={(e) =>
                        commitBlocksAndSlots(
                          activeSession,
                          blocks.map((b) =>
                            b.id === blk.id
                              ? { ...b, durationMin: Math.max(1, Number(e.target.value) || 1) }
                              : b
                          ),
                          slots
                        )
                      }
                      className={`${inputCls} w-16 font-mono`}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPickerTargetBlockId(blk.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    <Dumbbell className="h-3.5 w-3.5" />
                    AGREGAR EJERCICIO
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddPauseSlot(blk.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                      isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
                    }`}
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    + Pausa
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker({
                        type: 'block',
                        sessionId: activeSession.id,
                        targetId: blk.id,
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                      isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
                    }`}
                    title="Adjuntar multimedia al bloque"
                  >
                    <Film className="h-3.5 w-3.5 text-rose-500" />
                    {blk.mediaAssetIds?.length || 0}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveBlock(blk.id, -1)}
                    className={`rounded-lg border p-1.5 ${isDark ? 'border-white/[0.08] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'}`}
                    title="Subir bloque"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveBlock(blk.id, 1)}
                    className={`rounded-lg border p-1.5 ${isDark ? 'border-white/[0.08] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'}`}
                    title="Bajar bloque"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateBlock(blk)}
                    className={`rounded-lg border p-1.5 ${isDark ? 'border-white/[0.08] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'}`}
                    title="Duplicar bloque"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  {blocks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteBlock(blk.id)}
                      className="rounded-lg border border-rose-500/30 p-1.5 text-rose-500 hover:bg-rose-500/10"
                      title="Eliminar bloque"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Slots Inside Block */}
              {blkSlots.length === 0 ? (
                <div
                  className={`rounded-xl border border-dashed p-4 text-center text-xs ${mutedCls} ${isDark ? 'border-white/[0.10]' : 'border-slate-200'}`}
                >
                  Bloque sin ejercicios asignados. Presiona{' '}
                  <strong className="text-rose-500">AGREGAR EJERCICIO</strong> para incorporar desde la biblioteca compartida o arrastra un ejercicio aquí.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {blkSlots.map((slot) => {
                    const isExpanded = expandedSlotId === slot.id;
                    const linkedMedia = mediaAssets.filter((m) =>
                      slot.mediaAssetIds?.includes(m.id)
                    );
                    return (
                      <div
                        key={slot.id}
                        draggable
                        onDragStart={() => setDraggedSlotId(slot.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropOnSlot(slot.id, blk.id)}
                        className={`rounded-xl border p-3 transition ${
                          slot.isPauseSlot
                            ? 'border-amber-500/30 bg-amber-500/5'
                            : isDark
                            ? 'border-white/[0.08] bg-[#0B0E14]'
                            : 'border-slate-200/80 bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <GripVertical className={`h-4 w-4 shrink-0 cursor-grab ${mutedCls}`} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-bold">
                                  {slot.exerciseName}
                                </span>
                                {slot.groupMode && slot.groupMode !== 'normal' && (
                                  <span className="rounded-md bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-rose-500">
                                    {slot.groupMode} {slot.groupTag || ''}
                                  </span>
                                )}
                                {linkedMedia.length > 0 && (
                                  <span className="font-mono text-[10px] text-sky-400">
                                    {linkedMedia.length} media
                                  </span>
                                )}
                              </div>
                              <p className={`mt-0.5 font-mono text-[11px] tabular-nums ${mutedCls}`}>
                                {slot.sets || 3} series · {slot.reps || slot.setsReps} ·{' '}
                                {slot.loadKg ? `${slot.loadKg} kg · ` : ''}
                                {slot.loadPct ? `${slot.loadPct}% · ` : ''}
                                {slot.durationMin} min · Pausa {slot.restBetweenSetsSec || 90}s · RPE{' '}
                                {slot.intensityRpe}
                                {slot.rir !== undefined ? ` · RIR ${slot.rir}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenMediaPicker({
                                  type: 'slot',
                                  sessionId: activeSession.id,
                                  targetId: slot.id,
                                })
                              }
                              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                                isDark ? 'border-white/[0.08] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
                              }`}
                              title="Vincular video/imagen/GIF"
                            >
                              <Film className="h-3.5 w-3.5 text-rose-500" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setExpandedSlotId(isExpanded ? null : slot.id)}
                              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-600 hover:text-white"
                            >
                              {isExpanded ? 'Ocultar Params' : 'Configurar Carga'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateSlot(slot)}
                              className={`rounded-lg border p-1 ${isDark ? 'border-white/[0.08] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'}`}
                              title="Duplicar ejercicio"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSlot(slot.id)}
                              className="rounded-lg border border-rose-500/30 p-1 text-rose-500 hover:bg-rose-500/10"
                              title="Quitar de la sesión"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Adaptive Detailed Exercise Parameters */}
                        {isExpanded && (
                          <div className={`mt-3 grid grid-cols-2 gap-2.5 border-t pt-3 sm:grid-cols-4 lg:grid-cols-6 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Series
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={slot.sets ?? 3}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, { sets: Number(e.target.value) || 1 })
                                }
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Reps / Esquema
                              </label>
                              <input
                                value={slot.reps ?? slot.setsReps}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    reps: e.target.value,
                                    setsReps: e.target.value,
                                  })
                                }
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Carga (kg)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                value={slot.loadKg ?? ''}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    loadKg: e.target.value ? Number(e.target.value) : undefined,
                                  })
                                }
                                placeholder="Opcional"
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                % Carga / 1RM
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={110}
                                value={slot.loadPct ?? ''}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    loadPct: e.target.value ? Number(e.target.value) : undefined,
                                  })
                                }
                                placeholder="%"
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Duración (min)
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={slot.durationMin}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    durationMin: Math.max(1, Number(e.target.value) || 1),
                                  })
                                }
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Distancia (m)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={slot.distanceMeters ?? ''}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    distanceMeters: e.target.value ? Number(e.target.value) : undefined,
                                  })
                                }
                                placeholder="m"
                                className={`${inputCls} font-mono`}
                              />
                            </div>

                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Descanso series (s)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={slot.restBetweenSetsSec ?? 90}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    restBetweenSetsSec: Number(e.target.value) || 0,
                                  })
                                }
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Descanso ejer. (s)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={slot.restBetweenExercisesSec ?? 120}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    restBetweenExercisesSec: Number(e.target.value) || 0,
                                  })
                                }
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                RPE (1-10)
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={10}
                                value={slot.intensityRpe}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    intensityRpe: Math.max(1, Math.min(10, Number(e.target.value) || 5)),
                                  })
                                }
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                RIR
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={8}
                                value={slot.rir ?? ''}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    rir: e.target.value === '' ? undefined : Number(e.target.value),
                                  })
                                }
                                placeholder="0-5"
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Tempo / Cadencia
                              </label>
                              <input
                                value={slot.tempo ?? ''}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, { tempo: e.target.value })
                                }
                                placeholder="2-0-X-0"
                                className={`${inputCls} font-mono`}
                              />
                            </div>
                            <div>
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Velocidad (m/s)
                              </label>
                              <input
                                value={slot.velocityTarget ?? ''}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, { velocityTarget: e.target.value })
                                }
                                placeholder="0.75 m/s"
                                className={`${inputCls} font-mono`}
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Agrupamiento (Superserie / Circuito / Estación)
                              </label>
                              <div className="flex gap-2">
                                <select
                                  value={slot.groupMode || 'normal'}
                                  onChange={(e) =>
                                    handleUpdateSlot(slot.id, {
                                      groupMode: e.target.value as ExerciseGroupingMode,
                                    })
                                  }
                                  className={inputCls}
                                >
                                  <option value="normal">Serie tradicional</option>
                                  <option value="superserie">Superserie</option>
                                  <option value="circuito">Circuito</option>
                                  <option value="estacion">Estación</option>
                                </select>
                                <input
                                  value={slot.groupTag || ''}
                                  onChange={(e) =>
                                    handleUpdateSlot(slot.id, { groupTag: e.target.value })
                                  }
                                  placeholder="Etiqueta ej. SS-A"
                                  className={`${inputCls} w-28 font-mono`}
                                />
                              </div>
                            </div>

                            <div className="sm:col-span-2">
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Objetivo específico & Variante / Progresión
                              </label>
                              <input
                                value={slot.specificObjective || ''}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, { specificObjective: e.target.value })
                                }
                                placeholder="Objetivo o variante en esta sesión..."
                                className={inputCls}
                              />
                            </div>

                            <div className="sm:col-span-2 lg:col-span-6">
                              <label className={`mb-0.5 block text-[10px] font-semibold ${mutedCls}`}>
                                Indicaciones técnicas y notas (no modifica la biblioteca original)
                              </label>
                              <input
                                value={slot.technicalCues || slot.notes}
                                onChange={(e) =>
                                  handleUpdateSlot(slot.id, {
                                    technicalCues: e.target.value,
                                    notes: e.target.value,
                                  })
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
            </div>
          );
        })}
      </div>

      {/* Shared Exercise Library Smart Picker */}
      <ExerciseLibraryPickerModal
        isOpen={Boolean(pickerTargetBlockId)}
        isDark={isDark}
        institutionId={institutionId}
        exercises={exercises}
        mediaAssets={mediaAssets}
        targetBlockName={targetBlockForModal}
        centralDisciplines={disciplines}
        centralCategories={lookupCategories}
        centralAreas={trainingAreas}
        preferredSportId={
          activeSession.sportId ||
          lookupCategories.find((c) => c.id === activeSession.categoryId)?.disciplineId ||
          null
        }
        preferredCategoryId={activeSession.categoryId || null}
        preferredAreaId={activeSession.areaId || null}
        onClose={() => setPickerTargetBlockId(null)}
        onSelectExercise={handleAddExerciseToBlock}
        onToggleFavorite={onToggleExerciseFavorite}
        onCreateCustomExercise={onCreateCustomExercise}
      />
    </div>
  );
};
