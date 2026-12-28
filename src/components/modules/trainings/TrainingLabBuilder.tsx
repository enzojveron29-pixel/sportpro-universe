import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Clipboard,
  ClipboardPaste,
  Clock,
  Copy,
  Dumbbell,
  Film,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  LayoutList,
  Layers,
  ListChecks,
  Maximize2,
  Package,
  Palette,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Save,
  Sliders,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { MediaAttachment, getEntityMedia, saveEntityMedia, urlToMediaAttachment } from '../../../lib/mediaUtils';
import {
  PlanningMediaAsset,
  resolveMediaPreviewUrl,
  uploadPlanningMediaAsset,
  validateMediaFile,
} from '../../../lib/planningMedia';
import { ExerciseMediaLightboxModal } from '../exercises/ExerciseMediaLightboxModal';
import { ExerciseMediaItem, resolveExerciseMediaSummary } from '../exercises/exerciseMediaHelper';
import {
  ExerciseCatalogItem,
  MATCH_DAY_TAGS,
  SPORTS_DISCIPLINES_CATALOG,
  TRAINING_OBJECTIVES_CATALOG,
} from '../../../lib/planningUtils';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  TrainingAreaRecord,
  getAreasForCategory,
  normalizeBindings,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import {
  DailyWorkoutLab,
  LabCircuitConfig,
  LabMaterialItem,
  LabWorkoutBlock,
  LabWorkoutExercise,
  LabWorkoutGroup,
  PREDEFINED_TRAINING_BLOCKS,
  STANDARD_MATERIALS_CATALOG,
  WORKOUT_LEVELS,
  WORKOUT_STATUS_LIST,
  WorkoutExerciseConfigPreset,
  WorkoutLevel,
  WorkoutStatus,
  WorkoutViewMode,
  buildDefaultMaterialsFromWorkout,
  computeEndTimeFromStart,
  getAdaptiveFieldsForExerciseType,
  timeDiffMinutes,
} from '../../../lib/trainingLabUtils';

interface TrainingLabBuilderProps {
  isDark: boolean;
  canEdit: boolean;
  institutionId?: string;
  actorName?: string;
  workout: DailyWorkoutLab;
  exerciseCatalog: ExerciseCatalogItem[];
  mediaAssets?: PlanningMediaAsset[];
  savedConfigs: WorkoutExerciseConfigPreset[];
  clipboardBlock: { block: LabWorkoutBlock; exercises: LabWorkoutExercise[] } | null;
  availablePlans: Array<{ id: string; name: string }>;
  availableTeams: string[];
  centralDisciplines?: DisciplineRecord[];
  centralActiveCategories?: CategoryDivisionRecord[];
  centralAllCategories?: CategoryDivisionRecord[];
  centralAreas?: TrainingAreaRecord[];
  onChangeWorkout: (updater: (prev: DailyWorkoutLab) => DailyWorkoutLab) => void;
  onOpenExercisePickerForBlock: (blockId: string, blockName: string) => void;
  onCopyBlockToClipboard: (block: LabWorkoutBlock, exercises: LabWorkoutExercise[]) => void;
  onPasteBlockFromClipboard: () => void;
  onSaveExerciseConfigPreset: (preset: WorkoutExerciseConfigPreset) => void;
  onRegisterNewMediaAsset?: (asset: PlanningMediaAsset) => void;
}

type BuilderSubTab = 'ficha' | 'bloques' | 'timeline_grupos' | 'materiales_equipo';

const BLOCK_COLOR_PALETTE = [
  '#C83246',
  '#C68A32',
  '#B63A4E',
  '#2E8B6D',
  '#3B7DDD',
  '#735EC2',
  '#6E5DC6',
  '#2B8499',
];

const FIELD_LABELS: Record<string, string> = {
  sets: 'Series',
  reps: 'Repeticiones',
  loadKg: 'Carga (kg)',
  loadPct: '% Carga',
  durationSec: 'Tiempo (seg)',
  distanceMeters: 'Distancia (m)',
  rest: 'Descanso (seg)',
  intensity: 'Intensidad',
  rpe: 'RPE (1-10)',
  rir: 'RIR',
  tempo: 'Tempo / Ritmo',
  speedTarget: 'Velocidad',
  frequency: 'Frecuencia',
  rounds: 'Rondas',
  stations: 'Estaciones',
  roundRest: 'Pausa Ronda (seg)',
};

export const TrainingLabBuilder: React.FC<TrainingLabBuilderProps> = ({
  isDark,
  canEdit,
  institutionId = 'inst_sportpro',
  actorName = 'Entrenador',
  workout,
  exerciseCatalog,
  mediaAssets = [],
  savedConfigs,
  clipboardBlock,
  availablePlans,
  availableTeams,
  centralDisciplines = [],
  centralActiveCategories = [],
  centralAllCategories = [],
  centralAreas = [],
  onChangeWorkout,
  onOpenExercisePickerForBlock,
  onCopyBlockToClipboard,
  onPasteBlockFromClipboard,
  onSaveExerciseConfigPreset,
  onRegisterNewMediaAsset,
}) => {
  const [subTab, setSubTab] = useState<BuilderSubTab>('bloques');
  const [dragBlockId, setDragBlockId] = useState<string | null>(null);
  const [expandedAllFieldsIds, setExpandedAllFieldsIds] = useState<Record<string, boolean>>({});
  const [newSecondaryObj, setNewSecondaryObj] = useState('');
  const [newTag, setNewTag] = useState('');
  const [extraBindingCategoryId, setExtraBindingCategoryId] = useState('');
  const [extraBindingAreaId, setExtraBindingAreaId] = useState('');
  const [customBlockName, setCustomBlockName] = useState('');
  const [customMatName, setCustomMatName] = useState('');
  const [customMatQty, setCustomMatQty] = useState(4);
  const [customMatUnit, setCustomMatUnit] = useState('unidades');
  const [participantScopeFilter, setParticipantScopeFilter] = useState<'all' | 'Presente' | 'Diferenciado' | 'Ausente'>('all');
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [lightboxState, setLightboxState] = useState<{
    title: string;
    subtitle?: string;
    items: ExerciseMediaItem[];
    index: number;
  } | null>(null);
  const [slotMediaTargetId, setSlotMediaTargetId] = useState<string | null>(null);
  const [slotUrlInput, setSlotUrlInput] = useState('');
  const [slotUrlKind, setSlotUrlKind] = useState<'image' | 'gif' | 'video'>('gif');
  const [slotUploadBusy, setSlotUploadBusy] = useState(false);
  const [slotMediaRevision, setSlotMediaRevision] = useState(0);
  const slotFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const neededIds = new Set<string>(workout.mediaAssetIds || []);
    workout.exercises.forEach((slot) => (slot.mediaAssetIds || []).forEach((id) => neededIds.add(id)));
    const targetAssets = mediaAssets.filter((m) => neededIds.has(m.id));
    if (targetAssets.length === 0) return;
    const run = async () => {
      const next: Record<string, string> = {};
      for (const a of targetAssets) {
        next[a.id] = await resolveMediaPreviewUrl(a).catch(() => a.downloadUrl);
      }
      if (!cancelled) setResolvedUrls((prev) => ({ ...prev, ...next }));
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [mediaAssets, workout.mediaAssetIds, workout.exercises]);

  const resolveSlotMedia = (slot: LabWorkoutExercise) => {
    const catalogMatch =
      exerciseCatalog.find((e) => e.id === slot.exerciseId) || slot.librarySnapshot;
    const mergedItem = {
      ...(catalogMatch || {
        id: slot.exerciseId,
        code: 'EJ',
        name: slot.exerciseName,
        nameEn: slot.exerciseName,
        blockType: slot.blockType,
        discipline: workout.sport,
        muscleGroup: 'Multimuscular',
        equipment: 'Campo',
        targetMetric: slot.reps || slot.setsReps || '3x10',
        defaultDurationMin: slot.durationMin || 10,
        defaultRpe: slot.intensityRpe || 6,
        prRecord: '',
        progressionLabel: '',
        instructions: slot.technicalCues || '',
        progressionHistory: [],
      }),
      mediaAssetIds: Array.from(
        new Set([
          ...((catalogMatch && 'mediaAssetIds' in catalogMatch ? catalogMatch.mediaAssetIds : undefined) || []),
          ...(slot.mediaAssetIds || []),
        ])
      ),
    } as ExerciseCatalogItem;
    const summary = resolveExerciseMediaSummary(mergedItem, mediaAssets, resolvedUrls);
    const slotAttachments = getEntityMedia(slot.id);
    if (slotAttachments.length > 0) {
      const existing = new Set(summary.items.map((x) => x.url));
      const extra: ExerciseMediaItem[] = slotAttachments
        .filter((att) => Boolean(att.dataUrl) && !existing.has(att.dataUrl))
        .map((att) => ({
          id: att.id,
          kind: att.kind === 'video' ? 'video' : att.kind === 'gif' ? 'gif' : 'image',
          url: att.dataUrl,
          title: att.name,
          subtitle: 'Adjunto en sesión',
        }));
      if (extra.length > 0) {
        const mergedItems = [...extra, ...summary.items];
        return {
          ...summary,
          items: mergedItems,
          primaryPreview: mergedItems.find((x) => x.kind !== 'pdf') || summary.primaryPreview,
          hasGif: summary.hasGif || extra.some((x) => x.kind === 'gif'),
          hasVideo: summary.hasVideo || extra.some((x) => x.kind === 'video'),
          hasImage: summary.hasImage || extra.some((x) => x.kind === 'image'),
          hasCustomMedia: true,
        };
      }
    }
    return summary;
  };

  const handleAttachSlotFiles = async (slot: LabWorkoutExercise, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSlotUploadBusy(true);
    try {
      const addedAssetIds: string[] = [];
      for (const file of Array.from(files)) {
        const val = validateMediaFile(file, 80);
        if (val.valid === false) continue;
        const localId = `slot_up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const asset = await uploadPlanningMediaAsset({
          localId,
          file,
          institutionId,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: `Demo de ${slot.exerciseName}`,
          folderId: 'folder_exercises',
          sport: workout.sport || 'Multi-deporte',
          category: slot.blockType,
          tags: [workout.sport],
          relatedExerciseIds: [slot.exerciseId],
          uploadedByName: actorName,
          maxFileSizeMB: 80,
          onProgress: () => undefined,
        });
        onRegisterNewMediaAsset?.(asset);
        addedAssetIds.push(asset.id);
      }
      if (addedAssetIds.length > 0) {
        onChangeWorkout((prev) => ({
          ...prev,
          mediaAssetIds: Array.from(new Set([...prev.mediaAssetIds, ...addedAssetIds])),
          exercises: prev.exercises.map((item) =>
            item.id === slot.id
              ? {
                  ...item,
                  mediaAssetIds: Array.from(new Set([...(item.mediaAssetIds || []), ...addedAssetIds])),
                }
              : item
          ),
        }));
      }
      setSlotMediaTargetId(null);
    } finally {
      setSlotUploadBusy(false);
    }
  };

  const handleAttachSlotUrl = (slot: LabWorkoutExercise) => {
    const clean = slotUrlInput.trim();
    if (!clean) return;
    const att: MediaAttachment | null = urlToMediaAttachment(clean, slotUrlKind);
    if (!att) return;
    const current = getEntityMedia(slot.id);
    saveEntityMedia(slot.id, [att, ...current]);
    setSlotMediaRevision((r) => r + 1);
    setSlotUrlInput('');
    setSlotMediaTargetId(null);
  };

  const resolvedCategoryInfo = useMemo(
    () =>
      resolveCanonicalCategoryName(
        workout.categoryId,
        workout.categoryName || workout.teamName,
        centralAllCategories
      ),
    [workout.categoryId, workout.categoryName, workout.teamName, centralAllCategories]
  );

  const selectedDisciplineObj = useMemo(() => {
    if (workout.sportId) {
      const byId = centralDisciplines.find((d) => d.id === workout.sportId);
      if (byId) return byId;
    }
    return (
      centralDisciplines.find(
        (d) => d.name.toLowerCase() === (workout.sport || '').toLowerCase()
      ) || null
    );
  }, [centralDisciplines, workout.sportId, workout.sport]);

  const disciplineFilteredCategories = useMemo(() => {
    if (!selectedDisciplineObj) return centralActiveCategories;
    const matched = centralActiveCategories.filter(
      (c) => c.disciplineId === selectedDisciplineObj.id
    );
    return matched.length > 0 ? matched : centralActiveCategories;
  }, [centralActiveCategories, selectedDisciplineObj]);

  const availableWorkoutAreas = useMemo(
    () =>
      centralAreas.length > 0
        ? getAreasForCategory(
            centralAreas,
            resolvedCategoryInfo.category || null,
            selectedDisciplineObj
          )
        : [],
    [centralAreas, resolvedCategoryInfo.category, selectedDisciplineObj]
  );

  const selectedAreaObj = useMemo(
    () => availableWorkoutAreas.find((a) => a.id === workout.areaId) || null,
    [availableWorkoutAreas, workout.areaId]
  );

  const currentBindings = useMemo(() => normalizeBindings(workout), [workout]);

  const cardBg = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const subCardBg = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50/90 border-slate-200/80 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none disabled:opacity-60'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none disabled:opacity-60';

  const totalBlocksMin = useMemo(
    () => workout.blocks.reduce((acc, b) => acc + Math.max(1, Number(b.durationMin || 0)), 0),
    [workout.blocks]
  );

  const scheduleDiffMin = useMemo(
    () => timeDiffMinutes(workout.startTime, workout.endTime),
    [workout.startTime, workout.endTime]
  );

  const scheduleMismatch =
    Math.abs(totalBlocksMin - workout.estimatedDurationMin) > 2 ||
    (scheduleDiffMin > 0 && Math.abs(totalBlocksMin - scheduleDiffMin) > 2);

  // Timeline segments with HH:MM start/end
  const timelineSegments = useMemo(() => {
    const [sh, sm] = (workout.startTime || '09:00').split(':').map(Number);
    let cursorMin = (Number.isNaN(sh) ? 9 : sh) * 60 + (Number.isNaN(sm) ? 0 : sm);
    const totalSafe = Math.max(1, totalBlocksMin);
    return workout.blocks.map((blk) => {
      const dur = Math.max(1, blk.durationMin || 10);
      const startStr = `${String(Math.floor((cursorMin % 1440) / 60)).padStart(2, '0')}:${String(cursorMin % 60).padStart(2, '0')}`;
      cursorMin += dur;
      const endStr = `${String(Math.floor((cursorMin % 1440) / 60)).padStart(2, '0')}:${String(cursorMin % 60).padStart(2, '0')}`;
      return {
        block: blk,
        pct: Math.max(6, Math.round((dur / totalSafe) * 100)),
        startStr,
        endStr,
        exerciseCount: workout.exercises.filter((e) => e.blockId === blk.id).length,
      };
    });
  }, [workout.blocks, workout.exercises, workout.startTime, totalBlocksMin]);

  const recalcMaterials = (nextBlocks: LabWorkoutBlock[], nextExercises: LabWorkoutExercise[], nextParticipantsCount: number, nextGroupsCount: number): LabMaterialItem[] => {
    const customOnly = workout.materials.filter((m) => !m.autoCalculated);
    const autoList = buildDefaultMaterialsFromWorkout(
      nextBlocks,
      nextExercises,
      exerciseCatalog,
      nextParticipantsCount,
      nextGroupsCount
    );
    const merged = [...autoList];
    customOnly.forEach((cm) => {
      if (!merged.some((a) => a.name.toLowerCase() === cm.name.toLowerCase())) {
        merged.push(cm);
      }
    });
    return merged;
  };

  // Block operations
  const handleAddPredefinedBlock = (presetKey: string) => {
    if (!canEdit) return;
    const preset = PREDEFINED_TRAINING_BLOCKS.find((p) => p.key === presetKey);
    if (!preset) return;
    const newBlock: LabWorkoutBlock = {
      id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: preset.name,
      color: preset.color,
      order: workout.blocks.length,
      durationMin: preset.defaultDurationMin,
      description: preset.description,
      objective: preset.objective,
      intensityLabel: preset.defaultIntensity,
      isCollapsed: false,
      groupMode: 'normal',
    };
    onChangeWorkout((prev) => {
      const blocks = [...prev.blocks, newBlock];
      const estimatedDurationMin = blocks.reduce((acc, b) => acc + Math.max(1, b.durationMin || 0), 0);
      return {
        ...prev,
        blocks,
        estimatedDurationMin,
        endTime: computeEndTimeFromStart(prev.startTime, estimatedDurationMin),
        loadAu: estimatedDurationMin * prev.targetRpe,
      };
    });
  };

  const handleAddCustomBlock = () => {
    if (!canEdit || !customBlockName.trim()) return;
    const newBlock: LabWorkoutBlock = {
      id: `blk_custom_${Date.now()}`,
      name: customBlockName.trim(),
      color: '#C83246',
      order: workout.blocks.length,
      durationMin: 15,
      description: 'Bloque personalizado configurado por el cuerpo técnico.',
      objective: workout.mainObjective || 'Objetivo específico del bloque.',
      intensityLabel: 'Media',
      isCollapsed: false,
      groupMode: 'normal',
    };
    onChangeWorkout((prev) => {
      const blocks = [...prev.blocks, newBlock];
      const estimatedDurationMin = blocks.reduce((acc, b) => acc + Math.max(1, b.durationMin || 0), 0);
      return {
        ...prev,
        blocks,
        estimatedDurationMin,
        endTime: computeEndTimeFromStart(prev.startTime, estimatedDurationMin),
        loadAu: estimatedDurationMin * prev.targetRpe,
      };
    });
    setCustomBlockName('');
  };

  const handleUpdateBlock = (blockId: string, patch: Partial<LabWorkoutBlock>) => {
    if (!canEdit) return;
    onChangeWorkout((prev) => {
      const blocks = prev.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b));
      const estimatedDurationMin = blocks.reduce((acc, b) => acc + Math.max(1, b.durationMin || 0), 0);
      return {
        ...prev,
        blocks,
        estimatedDurationMin,
        endTime: computeEndTimeFromStart(prev.startTime, estimatedDurationMin),
        loadAu: estimatedDurationMin * prev.targetRpe,
      };
    });
  };

  const handleDuplicateBlock = (blk: LabWorkoutBlock) => {
    if (!canEdit) return;
    const newBlockId = `blk_${Date.now()}_dup`;
    const newBlk: LabWorkoutBlock = {
      ...blk,
      id: newBlockId,
      name: `${blk.name} (Copia)`,
      order: workout.blocks.length,
    };
    const clonedSlots: LabWorkoutExercise[] = workout.exercises
      .filter((e) => e.blockId === blk.id)
      .map((e, idx) => ({
        ...e,
        id: `slot_${Date.now()}_dup_${idx}`,
        blockId: newBlockId,
      }));
    onChangeWorkout((prev) => {
      const blocks = [...prev.blocks, newBlk];
      const exercises = [...prev.exercises, ...clonedSlots];
      const estimatedDurationMin = blocks.reduce((acc, b) => acc + Math.max(1, b.durationMin || 0), 0);
      return {
        ...prev,
        blocks,
        exercises,
        estimatedDurationMin,
        endTime: computeEndTimeFromStart(prev.startTime, estimatedDurationMin),
        materials: recalcMaterials(blocks, exercises, prev.participantCount, prev.groups.length),
      };
    });
  };

  const handleDeleteBlock = (blockId: string) => {
    if (!canEdit) return;
    onChangeWorkout((prev) => {
      const blocks = prev.blocks
        .filter((b) => b.id !== blockId)
        .map((b, idx) => ({ ...b, order: idx }));
      const exercises = prev.exercises.filter((e) => e.blockId !== blockId);
      const estimatedDurationMin = blocks.reduce((acc, b) => acc + Math.max(1, b.durationMin || 0), 0);
      return {
        ...prev,
        blocks,
        exercises,
        estimatedDurationMin,
        endTime: computeEndTimeFromStart(prev.startTime, estimatedDurationMin),
        materials: recalcMaterials(blocks, exercises, prev.participantCount, prev.groups.length),
      };
    });
  };

  const handleMoveBlockOrder = (fromIdx: number, toIdx: number) => {
    if (!canEdit || toIdx < 0 || toIdx >= workout.blocks.length || fromIdx === toIdx) return;
    onChangeWorkout((prev) => {
      const next = [...prev.blocks];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return {
        ...prev,
        blocks: next.map((b, idx) => ({ ...b, order: idx })),
      };
    });
  };

  // Exercise slot operations (isolated strictly to this workout; NEVER mutates ExerciseCatalogItem)
  const handleUpdateSlot = (slotId: string, patch: Partial<LabWorkoutExercise>) => {
    if (!canEdit) return;
    onChangeWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((s) => (s.id === slotId ? { ...s, ...patch } : s)),
    }));
  };

  const handleDuplicateSlot = (slot: LabWorkoutExercise) => {
    if (!canEdit) return;
    const copy: LabWorkoutExercise = {
      ...slot,
      id: `slot_${Date.now()}_dup`,
      order: workout.exercises.length,
    };
    onChangeWorkout((prev) => ({
      ...prev,
      exercises: [...prev.exercises, copy],
    }));
  };

  const handleDeleteSlot = (slotId: string) => {
    if (!canEdit) return;
    onChangeWorkout((prev) => {
      const exercises = prev.exercises.filter((e) => e.id !== slotId);
      return {
        ...prev,
        exercises,
        materials: recalcMaterials(prev.blocks, exercises, prev.participantCount, prev.groups.length),
      };
    });
  };

  const handleMoveSlotWithinOrAcrossBlocks = (slotId: string, direction: 'up' | 'down', blockId: string) => {
    if (!canEdit) return;
    onChangeWorkout((prev) => {
      const blockSlots = prev.exercises.filter((e) => e.blockId === blockId);
      const others = prev.exercises.filter((e) => e.blockId !== blockId);
      const idx = blockSlots.findIndex((e) => e.id === slotId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= blockSlots.length) return prev;
      const copy = [...blockSlots];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return {
        ...prev,
        exercises: [...others, ...copy.map((c, i) => ({ ...c, order: i }))],
      };
    });
  };

  const handleToggleCircuitOnBlock = (blk: LabWorkoutBlock) => {
    if (!canEdit) return;
    const enabled = !blk.circuit?.enabled;
    const blockExercisesCount = Math.max(
      2,
      workout.exercises.filter((e) => e.blockId === blk.id).length || 4
    );
    const defaultCircuit: LabCircuitConfig = blk.circuit || {
      enabled,
      circuitName: `Circuito ${blk.name}`,
      stationsCount: blockExercisesCount,
      stationDurationSec: 40,
      stationRestSec: 20,
      roundsCount: 3,
      roundRestSec: 90,
      autoRotateGroups: true,
    };
    handleUpdateBlock(blk.id, {
      circuit: { ...defaultCircuit, enabled },
    });
  };

  const handleSyncScheduleToBlocks = () => {
    if (!canEdit) return;
    onChangeWorkout((prev) => {
      const dur = prev.blocks.reduce((acc, b) => acc + Math.max(1, b.durationMin || 0), 0);
      return {
        ...prev,
        estimatedDurationMin: dur,
        endTime: computeEndTimeFromStart(prev.startTime, dur),
        loadAu: dur * prev.targetRpe,
      };
    });
  };

  const handleDistributeBlocksToSchedule = () => {
    if (!canEdit || workout.blocks.length === 0) return;
    const targetTotal = Math.max(15, scheduleDiffMin || workout.estimatedDurationMin);
    const currentTotal = Math.max(1, totalBlocksMin);
    onChangeWorkout((prev) => {
      const blocks = prev.blocks.map((b) => ({
        ...b,
        durationMin: Math.max(3, Math.round((b.durationMin / currentTotal) * targetTotal)),
      }));
      const actualSum = blocks.reduce((acc, b) => acc + b.durationMin, 0);
      if (blocks.length > 0 && actualSum !== targetTotal) {
        blocks[blocks.length - 1].durationMin = Math.max(
          3,
          blocks[blocks.length - 1].durationMin + (targetTotal - actualSum)
        );
      }
      return {
        ...prev,
        blocks,
        estimatedDurationMin: targetTotal,
        loadAu: targetTotal * prev.targetRpe,
      };
    });
  };

  // Work Group Operations
  const handleAddGroup = () => {
    if (!canEdit) return;
    const letter = String.fromCharCode(65 + workout.groups.length);
    const newGrp: LabWorkoutGroup = {
      id: `grp_${Date.now()}`,
      name: `Grupo ${letter}`,
      color: BLOCK_COLOR_PALETTE[workout.groups.length % BLOCK_COLOR_PALETTE.length],
      responsible: workout.fitnessCoach || workout.headCoach,
      scheduleNote: `${workout.startTime} - ${workout.endTime}`,
      venueZone: `Estación ${workout.groups.length + 1}`,
      materialsNote: '',
      durationMin: workout.estimatedDurationMin,
      observations: '',
      sameAsMain: false,
      assignedStation: workout.groups.length + 1,
      athleteIds: [],
    };
    onChangeWorkout((prev) => ({
      ...prev,
      groups: [...prev.groups, newGrp],
    }));
  };

  const renderExerciseCard = (slot: LabWorkoutExercise, blockId: string, indexInBlock: number, totalInBlock: number) => {
    const adaptiveFields = getAdaptiveFieldsForExerciseType(slot.exerciseType);
    const showAll = Boolean(expandedAllFieldsIds[slot.id]);
    const fieldsToShow = showAll
      ? (Object.keys(FIELD_LABELS) as Array<keyof typeof FIELD_LABELS>)
      : adaptiveFields;
    const matchingPresets = savedConfigs.filter((c) => c.exerciseId === slot.exerciseId);

    const renderFieldInput = (field: string) => {
      switch (field) {
        case 'sets':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Series</label>
              <input
                type="number"
                min={1}
                disabled={!canEdit}
                value={slot.sets ?? 3}
                onChange={(e) => handleUpdateSlot(slot.id, { sets: Math.max(1, Number(e.target.value) || 1) })}
                className={inputCls}
              />
            </div>
          );
        case 'reps':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Reps / Objetivo</label>
              <input
                type="text"
                disabled={!canEdit}
                value={slot.reps ?? slot.setsReps ?? ''}
                onChange={(e) => handleUpdateSlot(slot.id, { reps: e.target.value, setsReps: e.target.value })}
                className={inputCls}
              />
            </div>
          );
        case 'loadKg':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Peso (kg)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                disabled={!canEdit}
                value={slot.loadKg ?? ''}
                placeholder="Ej. 60"
                onChange={(e) => handleUpdateSlot(slot.id, { loadKg: e.target.value === '' ? undefined : Number(e.target.value) })}
                className={inputCls}
              />
            </div>
          );
        case 'loadPct':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>% 1RM / Carga</label>
              <input
                type="number"
                min={0}
                max={120}
                disabled={!canEdit}
                value={slot.loadPct ?? ''}
                placeholder="Ej. 75"
                onChange={(e) => handleUpdateSlot(slot.id, { loadPct: e.target.value === '' ? undefined : Number(e.target.value) })}
                className={inputCls}
              />
            </div>
          );
        case 'durationSec':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Tiempo (seg)</label>
              <input
                type="number"
                min={0}
                disabled={!canEdit}
                value={slot.durationSec ?? ''}
                placeholder="Ej. 30"
                onChange={(e) => handleUpdateSlot(slot.id, { durationSec: e.target.value === '' ? undefined : Number(e.target.value) })}
                className={inputCls}
              />
            </div>
          );
        case 'distanceMeters':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Distancia (m)</label>
              <input
                type="number"
                min={0}
                disabled={!canEdit}
                value={slot.distanceMeters ?? ''}
                placeholder="Ej. 20"
                onChange={(e) => handleUpdateSlot(slot.id, { distanceMeters: e.target.value === '' ? undefined : Number(e.target.value) })}
                className={inputCls}
              />
            </div>
          );
        case 'rest':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Descanso (seg)</label>
              <input
                type="number"
                min={0}
                disabled={!canEdit}
                value={slot.restBetweenSetsSec ?? 60}
                onChange={(e) => handleUpdateSlot(slot.id, { restBetweenSetsSec: Math.max(0, Number(e.target.value) || 0) })}
                className={inputCls}
              />
            </div>
          );
        case 'intensity':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Intensidad</label>
              <select
                disabled={!canEdit}
                value={slot.intensityLabel || 'Media'}
                onChange={(e) =>
                  handleUpdateSlot(slot.id, {
                    intensityLabel: e.target.value as LabWorkoutExercise['intensityLabel'],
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
          );
        case 'rpe':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>RPE (1-10)</label>
              <input
                type="number"
                min={1}
                max={10}
                disabled={!canEdit}
                value={slot.intensityRpe}
                onChange={(e) => handleUpdateSlot(slot.id, { intensityRpe: Math.min(10, Math.max(1, Number(e.target.value) || 5)) })}
                className={inputCls}
              />
            </div>
          );
        case 'rir':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>RIR</label>
              <input
                type="number"
                min={0}
                max={10}
                disabled={!canEdit}
                value={slot.rir ?? ''}
                placeholder="Ej. 2"
                onChange={(e) => handleUpdateSlot(slot.id, { rir: e.target.value === '' ? undefined : Number(e.target.value) })}
                className={inputCls}
              />
            </div>
          );
        case 'tempo':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Tempo</label>
              <input
                type="text"
                disabled={!canEdit}
                value={slot.tempo ?? ''}
                placeholder="3-0-1-0"
                onChange={(e) => handleUpdateSlot(slot.id, { tempo: e.target.value })}
                className={inputCls}
              />
            </div>
          );
        case 'speedTarget':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Velocidad</label>
              <input
                type="text"
                disabled={!canEdit}
                value={slot.speedTarget ?? ''}
                placeholder="> 90% Vmax"
                onChange={(e) => handleUpdateSlot(slot.id, { speedTarget: e.target.value })}
                className={inputCls}
              />
            </div>
          );
        case 'frequency':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Frecuencia</label>
              <input
                type="text"
                disabled={!canEdit}
                value={slot.frequencyLabel ?? ''}
                placeholder="1x bloque"
                onChange={(e) => handleUpdateSlot(slot.id, { frequencyLabel: e.target.value })}
                className={inputCls}
              />
            </div>
          );
        case 'rounds':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Rondas</label>
              <input
                type="number"
                min={1}
                disabled={!canEdit}
                value={slot.roundsCount ?? 1}
                onChange={(e) => handleUpdateSlot(slot.id, { roundsCount: Math.max(1, Number(e.target.value) || 1) })}
                className={inputCls}
              />
            </div>
          );
        case 'stations':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Estación N°</label>
              <input
                type="number"
                min={1}
                disabled={!canEdit}
                value={slot.stationNumber ?? 1}
                onChange={(e) => handleUpdateSlot(slot.id, { stationNumber: Math.max(1, Number(e.target.value) || 1) })}
                className={inputCls}
              />
            </div>
          );
        case 'roundRest':
          return (
            <div key={field}>
              <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Pausa Ronda (s)</label>
              <input
                type="number"
                min={0}
                disabled={!canEdit}
                value={slot.roundRestSec ?? 90}
                onChange={(e) => handleUpdateSlot(slot.id, { roundRestSec: Math.max(0, Number(e.target.value) || 0) })}
                className={inputCls}
              />
            </div>
          );
        default:
          return null;
      }
    };

    const slotMedia = resolveSlotMedia(slot);
    void slotMediaRevision;

    return (
      <div
        key={slot.id}
        className={`rounded-xl border p-4 transition ${
          isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50/90'
        }`}
      >
        {/* Top Row */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {slotMedia.primaryPreview ? (
              <button
                type="button"
                onClick={() =>
                  setLightboxState({
                    title: slot.exerciseName,
                    subtitle: `${slotMedia.items.length} recursos visuales`,
                    items: slotMedia.items,
                    index: 0,
                  })
                }
                title="Abrir demostración multimedia"
                className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-rose-500/35 bg-black/50 cursor-pointer"
              >
                {slotMedia.primaryPreview.kind === 'video' ? (
                  <div className="flex h-full w-full items-center justify-center bg-slate-900 text-rose-500">
                    <Play className="h-5 w-5 fill-current" />
                  </div>
                ) : (
                  <img
                    src={slotMedia.primaryPreview.url}
                    alt={slot.exerciseName}
                    className="h-full w-full object-cover"
                  />
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                  <Maximize2 className="h-4 w-4 text-white" />
                </span>
              </button>
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
                <Dumbbell className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-bold text-rose-500">
                  {slot.librarySnapshot?.code || 'EJ'} · {slot.exerciseType || 'General'}
                </span>
                {slotMedia.hasGif && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-400">GIF</span>
                )}
                {slotMedia.hasVideo && (
                  <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold text-rose-400">VIDEO</span>
                )}
                {slotMedia.hasImage && (
                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-400">FOTO</span>
                )}
                {slot.variantLabel && (
                  <span className={`text-[10px] ${mutedCls}`}>Variante: {slot.variantLabel}</span>
                )}
                {slot.progressionLabel && (
                  <span className={`text-[10px] ${mutedCls}`}>Nivel: {slot.progressionLabel}</span>
                )}
              </div>
              <h5 className="font-display text-sm font-bold">{slot.exerciseName}</h5>
              <p className={`text-[11px] ${mutedCls}`}>
                {slot.librarySnapshot?.muscleGroup || 'Multimuscular'} · {slot.librarySnapshot?.equipment || 'Campo'} · Copia independiente en sesión
              </p>
            </div>
          </div>

          {/* Slot Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            {slotMedia.items.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxState({
                    title: slot.exerciseName,
                    subtitle: `${slotMedia.items.length} archivos multimedia`,
                    items: slotMedia.items,
                    index: 0,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-400 hover:bg-sky-500/20 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="h-3 w-3" /> Demo ({slotMedia.items.length})
              </button>
            )}
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSlotMediaTargetId((curr) => (curr === slot.id ? null : slot.id))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-500/20 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Adjuntar imagen, GIF o video a este ejercicio"
                >
                  <Film className="h-3 w-3" /> + Media
                </button>
                <select
                  value={slot.blockId}
                  onChange={(e) => handleUpdateSlot(slot.id, { blockId: e.target.value })}
                  title="Mover ejercicio a otro bloque"
                  className={`rounded-lg border px-2 py-1 text-[11px] ${
                    isDark ? 'border-white/[0.10] bg-[#121722] text-slate-300' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {workout.blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      Mover a: {b.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={indexInBlock === 0}
                  onClick={() => handleMoveSlotWithinOrAcrossBlocks(slot.id, 'up', blockId)}
                  className={`rounded-lg border p-1 disabled:opacity-30 ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}
                  title="Subir"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={indexInBlock >= totalInBlock - 1}
                  onClick={() => handleMoveSlotWithinOrAcrossBlocks(slot.id, 'down', blockId)}
                  className={`rounded-lg border p-1 disabled:opacity-30 ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}
                  title="Bajar"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateSlot(slot)}
                  className={`rounded-lg border p-1 ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}
                  title="Duplicar ejercicio en bloque"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSlot(slot.id)}
                  className="rounded-lg border border-rose-500/30 p-1 text-rose-400 hover:bg-rose-500/15"
                  title="Quitar ejercicio"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Inline Quick Media Attach Panel for this slot */}
        {canEdit && slotMediaTargetId === slot.id && (
          <div
            className={`mt-3 flex flex-wrap items-center gap-2 rounded-xl border p-3 ${
              isDark ? 'border-rose-500/30 bg-[#121722]' : 'border-rose-200 bg-white'
            }`}
          >
            <input
              ref={slotFileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,.gif,.pdf"
              className="hidden"
              onChange={(e) => {
                void handleAttachSlotFiles(slot, e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={slotUploadBusy}
              onClick={() => slotFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              {slotUploadBusy ? 'Subiendo...' : 'Subir Foto / GIF / Video'}
            </button>
            <select
              value={slotUrlKind}
              onChange={(e) => setSlotUrlKind(e.target.value as 'image' | 'gif' | 'video')}
              className={`rounded-lg border px-2 py-1.5 text-[11px] ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14] text-slate-100' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <option value="gif">GIF URL</option>
              <option value="image">Foto URL</option>
              <option value="video">Video / YouTube URL</option>
            </select>
            <input
              type="url"
              value={slotUrlInput}
              onChange={(e) => setSlotUrlInput(e.target.value)}
              placeholder="https://... (GIF, imagen o YouTube)"
              className={`min-w-[180px] flex-1 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14] text-slate-100' : 'border-slate-200 bg-slate-50'
              }`}
            />
            <button
              type="button"
              onClick={() => handleAttachSlotUrl(slot)}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Adjuntar URL
            </button>
            <button
              type="button"
              onClick={() => setSlotMediaTargetId(null)}
              className="rounded-lg p-1 text-slate-400 hover:text-rose-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Adaptive Parameters Grid */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {fieldsToShow.map((f) => renderFieldInput(f))}
        </div>

        {/* Technical Cues, Notes, Group Target & Presets */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>
              Indicaciones técnicas (solo esta sesión)
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={slot.technicalCues ?? ''}
              onChange={(e) => handleUpdateSlot(slot.id, { technicalCues: e.target.value })}
              placeholder="Ej. Mantener cadera neutra, salida reactiva..."
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-4">
            <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Notas del bloque / deportista</label>
            <input
              type="text"
              disabled={!canEdit}
              value={slot.notes ?? ''}
              onChange={(e) => handleUpdateSlot(slot.id, { notes: e.target.value })}
              placeholder="Observaciones puntuales"
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-3">
            <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Grupo asignado</label>
            <select
              disabled={!canEdit}
              value={slot.groupId || 'all'}
              onChange={(e) => handleUpdateSlot(slot.id, { groupId: e.target.value === 'all' ? undefined : e.target.value })}
              className={inputCls}
            >
              <option value="all">Todos los grupos</option>
              {workout.groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Bottom Config Presets & Expand All Fields */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setExpandedAllFieldsIds((prev) => ({ ...prev, [slot.id]: !prev[slot.id] }))
              }
              className="inline-flex items-center gap-1 font-semibold text-sky-400 hover:underline"
            >
              <Sliders className="h-3 w-3" />
              {showAll ? 'Modo adaptativo compacto' : 'Mostrar todos los parámetros'}
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() =>
                  onSaveExerciseConfigPreset({
                    id: `cfg_${Date.now()}`,
                    label: `${slot.exerciseName} (${slot.sets ?? 3}x${slot.reps || '-'})`,
                    exerciseId: slot.exerciseId,
                    sets: slot.sets,
                    reps: slot.reps,
                    loadKg: slot.loadKg,
                    durationSec: slot.durationSec,
                    distanceMeters: slot.distanceMeters,
                    restBetweenSetsSec: slot.restBetweenSetsSec,
                    intensityLabel: slot.intensityLabel,
                    loadPct: slot.loadPct,
                    rpe: slot.intensityRpe,
                    rir: slot.rir,
                    tempo: slot.tempo,
                    velocityTarget: slot.speedTarget,
                    frequencyLabel: slot.frequencyLabel,
                    roundsCount: slot.roundsCount,
                    stationsCount: slot.stationsCount,
                    roundRestSec: slot.roundRestSec,
                    technicalCues: slot.technicalCues,
                    notes: slot.notes,
                  })
                }
                className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:underline"
              >
                <Save className="h-3 w-3" />
                Guardar config personalizada
              </button>
            )}
          </div>
          {canEdit && matchingPresets.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                const chosen = matchingPresets.find((p) => p.id === e.target.value);
                if (!chosen) return;
                handleUpdateSlot(slot.id, {
                  sets: chosen.sets,
                  reps: chosen.reps,
                  setsReps: chosen.reps,
                  loadKg: chosen.loadKg,
                  durationSec: chosen.durationSec,
                  distanceMeters: chosen.distanceMeters,
                  restBetweenSetsSec: chosen.restBetweenSetsSec,
                  loadPct: chosen.loadPct,
                  intensityRpe: chosen.rpe,
                  rir: chosen.rir,
                  tempo: chosen.tempo,
                  speedTarget: chosen.velocityTarget,
                  frequencyLabel: chosen.frequencyLabel,
                  roundsCount: chosen.roundsCount,
                  stationsCount: chosen.stationsCount,
                  roundRestSec: chosen.roundRestSec,
                  technicalCues: chosen.technicalCues,
                  notes: chosen.notes,
                });
              }}
              className={`rounded-lg border px-2 py-1 text-[11px] ${
                isDark ? 'border-white/[0.10] bg-[#121722] text-slate-200' : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              <option value="">Aplicar preset guardado ({matchingPresets.length})</option>
              {matchingPresets.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation inside Builder */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className={`inline-flex flex-wrap gap-1 rounded-xl border p-1 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-100'}`}>
          {(
            [
              { id: 'ficha', label: 'Ficha General' },
              { id: 'bloques', label: `Bloques & Ejercicios (${workout.blocks.length})` },
              { id: 'timeline_grupos', label: `Timeline & Grupos (${workout.groups.length})` },
              { id: 'materiales_equipo', label: `Materiales & Plantel (${workout.participantCount})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                subTab === t.id
                  ? 'bg-rose-600 text-white'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#182032]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 4 View Modes Switcher */}
        <div className={`inline-flex items-center gap-1 rounded-xl border p-1 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-100'}`}>
          {(
            [
              { id: 'lista', label: 'Lista', Icon: LayoutList },
              { id: 'tarjetas', label: 'Tarjetas', Icon: LayoutGrid },
              { id: 'circuito', label: 'Circuito', Icon: RotateCw },
              { id: 'estaciones', label: 'Estaciones', Icon: Layers },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() =>
                onChangeWorkout((prev) => ({ ...prev, viewMode: id as WorkoutViewMode }))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                workout.viewMode === id
                  ? isDark
                    ? 'bg-[#182032] text-rose-500'
                    : 'bg-white text-rose-600 shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* SUB-TAB 1: COMPLETE GENERAL METADATA */}
      {subTab === 'ficha' && (
        <div
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className={`p-5 ${cardBg}`}
        >
          <h3 className="font-display mb-4 text-sm font-extrabold uppercase tracking-wider text-rose-500">
            Información General de la Sesión
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Nombre del entrenamiento *</label>
              <input
                type="text"
                disabled={!canEdit}
                value={workout.title}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ej. Sesión Táctica MD-3: Presión Tras Pérdida + Velocidad"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Código automático</label>
              <input
                type="text"
                disabled={!canEdit}
                value={workout.code}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, code: e.target.value }))}
                className={`${inputCls} font-mono font-bold tabular-nums text-rose-500`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Estado de la sesión</label>
              <select
                disabled={!canEdit}
                value={workout.status}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, status: e.target.value as WorkoutStatus }))}
                className={inputCls}
              >
                {WORKOUT_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Disciplina (Fuente Central)</label>
              {centralDisciplines.length > 0 ? (
                <select
                  disabled={!canEdit}
                  value={selectedDisciplineObj?.id || ''}
                  onChange={(e) => {
                    const nextSportId = e.target.value;
                    const disc = centralDisciplines.find((d) => d.id === nextSportId);
                    const firstCat = centralActiveCategories.find((c) => c.disciplineId === nextSportId);
                    onChangeWorkout((p) => ({
                      ...p,
                      sportId: nextSportId || undefined,
                      sport: disc?.name || p.sport,
                      categoryId: firstCat ? firstCat.id : p.categoryId,
                      categoryName: firstCat ? firstCat.name : p.categoryName,
                      teamName: firstCat ? firstCat.name : p.teamName,
                      division: firstCat?.division || p.division,
                    }));
                  }}
                  className={inputCls}
                >
                  <option value="">{workout.sport || 'Seleccionar disciplina'}</option>
                  {centralDisciplines.map((sp) => (
                    <option key={sp.id} value={sp.id}>{sp.name}</option>
                  ))}
                </select>
              ) : (
                <select
                  disabled={!canEdit}
                  value={workout.sport}
                  onChange={(e) => onChangeWorkout((p) => ({ ...p, sport: e.target.value }))}
                  className={inputCls}
                >
                  {SPORTS_DISCIPLINES_CATALOG.map((sp) => (
                    <option key={sp} value={sp}>{sp}</option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Categoría / Plantel (Sincronizado)
                {resolvedCategoryInfo.isArchived && (
                  <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-400">
                    Archivada
                  </span>
                )}
              </label>
              {centralActiveCategories.length > 0 ? (
                <select
                  disabled={!canEdit}
                  value={workout.categoryId}
                  onChange={(e) => {
                    const cid = e.target.value;
                    const cat = centralAllCategories.find((c) => c.id === cid);
                    const disc = cat
                      ? centralDisciplines.find((d) => d.id === cat.disciplineId)
                      : undefined;
                    onChangeWorkout((p) => {
                      const prevBindings = normalizeBindings(p).filter(
                        (b) => b.categoryId !== cid
                      );
                      return {
                        ...p,
                        categoryId: cid,
                        categoryName: cat?.name || p.categoryName,
                        teamName: cat?.name || p.teamName,
                        division: cat?.division || cat?.birthYear || p.division,
                        sportId: disc?.id || cat?.disciplineId || p.sportId,
                        sport: disc?.name || p.sport,
                        venue: cat?.venue || p.venue,
                        headCoach: cat?.headCoach || p.headCoach,
                        fitnessCoach: cat?.fitnessCoach || p.fitnessCoach,
                        categoryBindings: [
                          {
                            sportId: disc?.id || cat?.disciplineId || p.sportId || '',
                            categoryId: cid,
                            areaId: p.areaId,
                            subareaId: p.subareaId,
                          },
                          ...prevBindings,
                        ],
                      };
                    });
                  }}
                  className={inputCls}
                >
                  {resolvedCategoryInfo.isArchived && resolvedCategoryInfo.category && (
                    <option value={resolvedCategoryInfo.category.id}>
                      {resolvedCategoryInfo.category.name} (Archivada)
                    </option>
                  )}
                  {!centralActiveCategories.some((c) => c.id === workout.categoryId) &&
                    !resolvedCategoryInfo.isArchived &&
                    workout.categoryId && (
                      <option value={workout.categoryId}>
                        {resolvedCategoryInfo.name}
                      </option>
                    )}
                  {disciplineFilteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.division ? `· ${c.division}` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  disabled={!canEdit}
                  value={workout.teamName}
                  onChange={(e) =>
                    onChangeWorkout((p) => ({
                      ...p,
                      teamName: e.target.value,
                      categoryName: e.target.value,
                    }))
                  }
                  className={inputCls}
                >
                  {[workout.teamName, ...availableTeams]
                    .filter((v, i, arr) => v && arr.indexOf(v) === i)
                    .map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                </select>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Área de Entrenamiento</label>
              <select
                disabled={!canEdit}
                value={workout.areaId || ''}
                onChange={(e) => {
                  const aid = e.target.value || undefined;
                  onChangeWorkout((p) => ({
                    ...p,
                    areaId: aid,
                    subareaId: undefined,
                  }));
                }}
                className={inputCls}
              >
                <option value="">Sesión general / Multi-área</option>
                {availableWorkoutAreas.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Subárea & Grupo Interno</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  disabled={!canEdit || !selectedAreaObj}
                  value={workout.subareaId || ''}
                  onChange={(e) =>
                    onChangeWorkout((p) => ({ ...p, subareaId: e.target.value || undefined }))
                  }
                  className={inputCls}
                >
                  <option value="">Todas subáreas</option>
                  {(selectedAreaObj?.subareas || []).map((sa) => (
                    <option key={sa.id} value={sa.id}>{sa.name}</option>
                  ))}
                </select>
                {resolvedCategoryInfo.category?.groups &&
                resolvedCategoryInfo.category.groups.length > 0 ? (
                  <select
                    disabled={!canEdit}
                    value={workout.groupName}
                    onChange={(e) =>
                      onChangeWorkout((p) => ({ ...p, groupName: e.target.value }))
                    }
                    className={inputCls}
                  >
                    <option value="Plantel Completo">Plantel Completo</option>
                    {resolvedCategoryInfo.category.groups.map((g) => (
                      <option key={g.id} value={g.name}>{g.name}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={workout.groupName}
                    onChange={(e) => onChangeWorkout((p) => ({ ...p, groupName: e.target.value }))}
                    className={inputCls}
                  />
                )}
              </div>
            </div>

            {centralActiveCategories.length > 0 && (
              <div className={`sm:col-span-2 lg:col-span-4 rounded-xl border p-3 ${subCardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-rose-500">
                      Vínculos Cruzados Multi-Categoría / Multi-Área (Sin duplicar sesión)
                    </p>
                    <p className={`text-[11px] ${mutedCls}`}>
                      Vincula esta sesión con otras categorías o áreas para compartir programación oficial.
                    </p>
                  </div>
                  {canEdit && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={extraBindingCategoryId}
                        onChange={(e) => setExtraBindingCategoryId(e.target.value)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] ${isDark ? 'border-white/[0.10] bg-[#121722] text-slate-200' : 'border-slate-200 bg-white text-slate-800'}`}
                      >
                        <option value="">+ Elegir categoría...</option>
                        {centralActiveCategories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <select
                        value={extraBindingAreaId}
                        onChange={(e) => setExtraBindingAreaId(e.target.value)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] ${isDark ? 'border-white/[0.10] bg-[#121722] text-slate-200' : 'border-slate-200 bg-white text-slate-800'}`}
                      >
                        <option value="">Área opcional...</option>
                        {centralAreas.map((a) => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!extraBindingCategoryId}
                        onClick={() => {
                          if (!extraBindingCategoryId) return;
                          const cat = centralAllCategories.find((c) => c.id === extraBindingCategoryId);
                          if (!cat) return;
                          onChangeWorkout((p) => {
                            const existing = normalizeBindings(p);
                            const dup = existing.some(
                              (b) =>
                                b.categoryId === cat.id &&
                                (b.areaId || '') === (extraBindingAreaId || '')
                            );
                            if (dup) return p;
                            return {
                              ...p,
                              categoryBindings: [
                                ...existing,
                                {
                                  sportId: cat.disciplineId,
                                  categoryId: cat.id,
                                  areaId: extraBindingAreaId || undefined,
                                },
                              ],
                            };
                          });
                          setExtraBindingCategoryId('');
                          setExtraBindingAreaId('');
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-rose-500 disabled:opacity-40"
                      >
                        Vincular
                      </button>
                    </div>
                  )}
                </div>
                {currentBindings.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {currentBindings.map((b, idx) => {
                      const catInfo = resolveCanonicalCategoryName(b.categoryId, b.categoryId, centralAllCategories);
                      const areaObj = b.areaId ? centralAreas.find((a) => a.id === b.areaId) : null;
                      return (
                        <span
                          key={`${b.categoryId}_${b.areaId || 'all'}_${idx}`}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                            isDark ? 'border-white/[0.10] bg-[#121722] text-slate-200' : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: catInfo.color || '#C83246' }}
                          />
                          {catInfo.name}
                          {areaObj ? ` · ${areaObj.name}` : ''}
                          {canEdit && currentBindings.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeWorkout((p) => ({
                                  ...p,
                                  categoryBindings: normalizeBindings(p).filter((_, i) => i !== idx),
                                }))
                              }
                              className="ml-0.5 text-rose-400 hover:text-rose-300"
                            >
                              ×
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold">Fecha</label>
              <input
                type="date"
                disabled={!canEdit}
                value={workout.dateISO}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, dateISO: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Hora inicio / Hora fin</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="time"
                  disabled={!canEdit}
                  value={workout.startTime}
                  onChange={(e) => onChangeWorkout((p) => ({ ...p, startTime: e.target.value }))}
                  className={inputCls}
                />
                <input
                  type="time"
                  disabled={!canEdit}
                  value={workout.endTime}
                  onChange={(e) => onChangeWorkout((p) => ({ ...p, endTime: e.target.value }))}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Duración estimada (min) & MD</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={10}
                  disabled={!canEdit}
                  value={workout.estimatedDurationMin}
                  onChange={(e) => {
                    const dur = Math.max(10, Number(e.target.value) || 60);
                    onChangeWorkout((p) => ({
                      ...p,
                      estimatedDurationMin: dur,
                      endTime: computeEndTimeFromStart(p.startTime, dur),
                      loadAu: dur * p.targetRpe,
                    }));
                  }}
                  className={inputCls}
                />
                <select
                  disabled={!canEdit}
                  value={workout.mdTag}
                  onChange={(e) => onChangeWorkout((p) => ({ ...p, mdTag: e.target.value as DailyWorkoutLab['mdTag'] }))}
                  className={inputCls}
                >
                  {MATCH_DAY_TAGS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Lugar / Cancha / Gimnasio</label>
              <input
                type="text"
                disabled={!canEdit}
                value={workout.venue}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, venue: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Entrenador responsable</label>
              <input
                type="text"
                disabled={!canEdit}
                value={workout.headCoach}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, headCoach: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Preparador físico</label>
              <input
                type="text"
                disabled={!canEdit}
                value={workout.fitnessCoach}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, fitnessCoach: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Nivel & Deportistas</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  disabled={!canEdit}
                  value={workout.level}
                  onChange={(e) => onChangeWorkout((p) => ({ ...p, level: e.target.value as WorkoutLevel }))}
                  className={inputCls}
                >
                  {WORKOUT_LEVELS.map((lv) => (
                    <option key={lv} value={lv}>{lv}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  disabled={!canEdit}
                  value={workout.participantCount}
                  onChange={(e) => onChangeWorkout((p) => ({ ...p, participantCount: Math.max(1, Number(e.target.value) || 1) }))}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Objetivo principal</label>
              <input
                type="text"
                list="sportpro-obj-suggestions"
                disabled={!canEdit}
                value={workout.mainObjective}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, mainObjective: e.target.value }))}
                className={inputCls}
              />
              <datalist id="sportpro-obj-suggestions">
                {TRAINING_OBJECTIVES_CATALOG.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Intensidad esperada & RPE</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  disabled={!canEdit}
                  value={workout.expectedIntensity}
                  onChange={(e) =>
                    onChangeWorkout((p) => ({
                      ...p,
                      expectedIntensity: e.target.value as DailyWorkoutLab['expectedIntensity'],
                    }))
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
                  disabled={!canEdit}
                  value={workout.targetRpe}
                  onChange={(e) => {
                    const rpe = Math.min(10, Math.max(1, Number(e.target.value) || 5));
                    onChangeWorkout((p) => ({ ...p, targetRpe: rpe, loadAu: p.estimatedDurationMin * rpe }));
                  }}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Vincular a Planificación</label>
              <select
                disabled={!canEdit}
                value={workout.planId || ''}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, planId: e.target.value || undefined }))}
                className={inputCls}
              >
                <option value="">Sesión independiente / sin macroplan</option>
                {availablePlans.map((pl) => (
                  <option key={pl.id} value={pl.id}>{pl.name}</option>
                ))}
              </select>
            </div>

            {/* Secondary objectives & tags */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Objetivos secundarios</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={!canEdit}
                  value={newSecondaryObj}
                  onChange={(e) => setNewSecondaryObj(e.target.value)}
                  placeholder="Agregar objetivo secundario..."
                  className={inputCls}
                />
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!newSecondaryObj.trim()) return;
                      onChangeWorkout((p) => ({
                        ...p,
                        secondaryObjectives: [...p.secondaryObjectives, newSecondaryObj.trim()],
                      }));
                      setNewSecondaryObj('');
                    }}
                    className="shrink-0 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-500"
                  >
                    +
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {workout.secondaryObjectives.map((obj, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] ${
                      isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50/90'
                    }`}
                  >
                    {obj}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeWorkout((p) => ({
                            ...p,
                            secondaryObjectives: p.secondaryObjectives.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-rose-400"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Etiquetas personalizadas</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={!canEdit}
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Ej. Alta Velocidad, Rondo, Prevención..."
                  className={inputCls}
                />
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTag.trim()) return;
                      onChangeWorkout((p) => ({
                        ...p,
                        customTags: [...p.customTags, newTag.trim()],
                      }));
                      setNewTag('');
                    }}
                    className="shrink-0 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-500"
                  >
                    +
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {workout.customTags.map((t, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-500"
                  >
                    #{t}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeWorkout((p) => ({
                            ...p,
                            customTags: p.customTags.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="mb-1 block text-xs font-semibold">Observaciones generales de sesión</label>
              <textarea
                rows={3}
                disabled={!canEdit}
                value={workout.generalObservations}
                onChange={(e) => onChangeWorkout((p) => ({ ...p, generalObservations: e.target.value }))}
                placeholder="Notas logísticas, control de carga médica, hidratación o consignas de apertura..."
                className={inputCls}
              />
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: VISUAL BLOCK CONSTRUCTOR + 4 VIEW MODES */}
      {subTab === 'bloques' && (
        <div className="space-y-4">
          {/* Predefined 13 Blocks Palette + Custom Block + Paste */}
          {canEdit && (
            <div
              style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
              className={`p-4 ${cardBg}`}
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="font-display text-xs font-extrabold uppercase tracking-wider text-rose-500">
                  Constructor Rápido de Bloques ({PREDEFINED_TRAINING_BLOCKS.length} plantillas + personalizados)
                </p>
                {clipboardBlock && (
                  <button
                    type="button"
                    onClick={onPasteBlockFromClipboard}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    Pegar Bloque "{clipboardBlock.block.name}"
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PREDEFINED_TRAINING_BLOCKS.map((pb) => (
                  <button
                    key={pb.key}
                    type="button"
                    onClick={() => handleAddPredefinedBlock(pb.key)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      isDark
                        ? 'border-white/[0.08] bg-[#0B0E14] hover:border-rose-500'
                        : 'border-slate-200/80 bg-slate-50/90 hover:border-rose-500'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: pb.color }}
                    />
                    + {pb.name}
                  </button>
                ))}
              </div>
              <div className={`mt-3 flex flex-wrap items-center gap-2 border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                <input
                  type="text"
                  value={customBlockName}
                  onChange={(e) => setCustomBlockName(e.target.value)}
                  placeholder="Nombre de bloque personalizado (ej. Finalización ABP)..."
                  className={`${inputCls} max-w-sm`}
                />
                <button
                  type="button"
                  onClick={handleAddCustomBlock}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  + Bloque Personalizado
                </button>
              </div>
            </div>
          )}

          {/* VIEW MODE: ESTACIONES */}
          {workout.viewMode === 'estaciones' ? (
            <div
              style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
              className={`p-5 ${cardBg}`}
            >
              <h4 className="font-display mb-4 text-sm font-extrabold uppercase tracking-wider text-rose-500">
                Vista Matriz de Estaciones
              </h4>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {Array.from(
                  {
                    length: Math.max(
                      3,
                      ...workout.exercises.map((e) => e.stationNumber || 1),
                      workout.groups.length
                    ),
                  },
                  (_, i) => i + 1
                ).map((stNum) => {
                  const stExercises = workout.exercises.filter(
                    (e) => (e.stationNumber || 1) === stNum
                  );
                  const stGroups = workout.groups.filter((g) => g.assignedStation === stNum);
                  return (
                    <div key={stNum} className={`rounded-xl border p-4 ${subCardBg}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-black tabular-nums text-rose-500">
                          ESTACIÓN {stNum}
                        </span>
                        <span className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                          {stExercises.length} ej.
                        </span>
                      </div>
                      {stGroups.length > 0 && (
                        <p className="mt-1 text-[11px] font-semibold text-sky-400">
                          Inicia: {stGroups.map((g) => g.name).join(', ')}
                        </p>
                      )}
                      <div className="mt-3 space-y-2">
                        {stExercises.length === 0 ? (
                          <p className={`text-xs ${mutedCls}`}>Sin ejercicios asignados aún a esta estación.</p>
                        ) : (
                          stExercises.map((ex) => {
                            const exMedia = resolveSlotMedia(ex);
                            return (
                              <div
                                key={ex.id}
                                className={`flex items-center gap-2 rounded-lg border p-2.5 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200/80 bg-white'}`}
                              >
                                {exMedia.primaryPreview && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setLightboxState({
                                        title: ex.exerciseName,
                                        items: exMedia.items,
                                        index: 0,
                                      })
                                    }
                                    className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-rose-500/30"
                                  >
                                    {exMedia.primaryPreview.kind === 'video' ? (
                                      <div className="flex h-full w-full items-center justify-center bg-black text-rose-500">
                                        <Play className="h-3.5 w-3.5 fill-current" />
                                      </div>
                                    ) : (
                                      <img src={exMedia.primaryPreview.url} alt={ex.exerciseName} className="h-full w-full object-cover" />
                                    )}
                                  </button>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold">{ex.exerciseName}</p>
                                  <p className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                                    {ex.sets ?? 3}x{ex.reps || '-'} · {ex.durationSec ? `${ex.durationSec}s` : `RPE ${ex.intensityRpe}`}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : workout.viewMode === 'tarjetas' ? (
            /* VIEW MODE: TARJETAS COMPACTAS */
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {workout.blocks.map((blk) => {
                const blockExercises = workout.exercises.filter((e) => e.blockId === blk.id);
                return (
                  <div
                    key={blk.id}
                    style={{ '--neon-accent': blk.color || '#C83246' } as React.CSSProperties}
                    className={`p-4 ${cardBg}`}
                  >
                    <div className={`flex items-center justify-between gap-2 border-b pb-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: blk.color }} />
                        <h4 className="font-display text-sm font-bold">{blk.name}</h4>
                        <span className="font-mono text-xs tabular-nums text-rose-500">{blk.durationMin}m</span>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onOpenExercisePickerForBlock(blk.id, blk.name)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-rose-500"
                        >
                          + Agregar Ejercicio
                        </button>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2">
                      {blockExercises.map((ex) => {
                        const exMedia = resolveSlotMedia(ex);
                        return (
                          <div key={ex.id} className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${subCardBg}`}>
                            <div className="flex min-w-0 items-center gap-2.5">
                              {exMedia.primaryPreview && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightboxState({
                                      title: ex.exerciseName,
                                      items: exMedia.items,
                                      index: 0,
                                    })
                                  }
                                  className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-rose-500/30 cursor-pointer"
                                >
                                  {exMedia.primaryPreview.kind === 'video' ? (
                                    <div className="flex h-full w-full items-center justify-center bg-black text-rose-500">
                                      <Play className="h-4 w-4 fill-current" />
                                    </div>
                                  ) : (
                                    <img src={exMedia.primaryPreview.url} alt={ex.exerciseName} className="h-full w-full object-cover" />
                                  )}
                                </button>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold">{ex.exerciseName}</p>
                                <p className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                                  {ex.sets ?? 3}x{ex.reps || ex.setsReps} · Desc {ex.restBetweenSetsSec ?? 60}s · RPE {ex.intensityRpe}
                                </p>
                              </div>
                            </div>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSlot(ex.id)}
                                className="text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                      {blockExercises.length === 0 && (
                        <p className={`py-4 text-center text-xs ${mutedCls}`}>Sin ejercicios en este bloque</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* VIEW MODE: LISTA (FULL EDITABLE CONSTRUCTOR) OR CIRCUITO */
            <div className="space-y-4">
              {workout.blocks.map((blk, blkIndex) => {
                const blockExercises = workout.exercises.filter((e) => e.blockId === blk.id);
                const circuitEnabled = Boolean(blk.circuit?.enabled) || workout.viewMode === 'circuito';
                return (
                  <div
                    key={blk.id}
                    draggable={canEdit}
                    onDragStart={() => setDragBlockId(blk.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (!dragBlockId || dragBlockId === blk.id) return;
                      const fromIdx = workout.blocks.findIndex((b) => b.id === dragBlockId);
                      handleMoveBlockOrder(fromIdx, blkIndex);
                      setDragBlockId(null);
                    }}
                    style={{ '--neon-accent': blk.color || '#C83246' } as React.CSSProperties}
                    className={`p-4 sm:p-5 ${cardBg}`}
                  >
                    {/* Block Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {canEdit && (
                          <GripVertical className={`h-4 w-4 shrink-0 cursor-grab ${mutedCls}`} />
                        )}
                        <button
                          type="button"
                          onClick={() => handleUpdateBlock(blk.id, { isCollapsed: !blk.isCollapsed })}
                          className={`rounded p-1 ${isDark ? 'hover:bg-[#182032]' : 'hover:bg-slate-100'}`}
                        >
                          {blk.isCollapsed ? (
                            <ChevronRight className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full"
                          style={{ backgroundColor: blk.color }}
                        />
                        {canEdit ? (
                          <input
                            type="text"
                            value={blk.name}
                            onChange={(e) => handleUpdateBlock(blk.id, { name: e.target.value })}
                            className={`font-display rounded-lg border border-transparent bg-transparent px-2 py-1 text-base font-bold focus:border-rose-500 focus:outline-none ${isDark ? 'hover:border-white/[0.12]' : 'hover:border-slate-300'}`}
                          />
                        ) : (
                          <h4 className="font-display text-base font-bold">{blk.name}</h4>
                        )}
                        <span className="font-mono text-xs font-bold tabular-nums text-rose-500">
                          {blk.durationMin} min · {blockExercises.length} ejercicios
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenExercisePickerForBlock(blk.id, blk.name)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                                isDark ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20'
                              }`}
                              title="Importar ejercicios o multimedia a este bloque"
                            >
                              <Upload className="h-3 w-3" />
                              Importar
                            </button>
                            {/* Color Picker dots */}
                            <div className={`hidden items-center gap-1 rounded-lg border px-2 py-1 sm:flex ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                              <Palette className={`h-3 w-3 ${mutedCls}`} />
                              {BLOCK_COLOR_PALETTE.map((col) => (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={() => handleUpdateBlock(blk.id, { color: col })}
                                  className={`h-3 w-3 rounded-full transition ${
                                    blk.color === col ? 'ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                                  }`}
                                  style={{ backgroundColor: col }}
                                />
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleCircuitOnBlock(blk)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                                blk.circuit?.enabled
                                  ? 'border-sky-500 bg-sky-500/15 text-sky-400'
                                  : isDark
                                  ? 'border-white/[0.10] bg-[#0B0E14] text-slate-300'
                                  : 'border-slate-200 bg-white text-slate-700'
                              }`}
                            >
                              <RotateCw className="h-3 w-3" />
                              {blk.circuit?.enabled ? 'Circuito Activo' : 'Modo Circuito'}
                            </button>
                            <button
                              type="button"
                              disabled={blkIndex === 0}
                              onClick={() => handleMoveBlockOrder(blkIndex, blkIndex - 1)}
                              className={`rounded-lg border p-1.5 disabled:opacity-30 ${isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-200 bg-white'}`}
                              title="Subir bloque"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={blkIndex >= workout.blocks.length - 1}
                              onClick={() => handleMoveBlockOrder(blkIndex, blkIndex + 1)}
                              className={`rounded-lg border p-1.5 disabled:opacity-30 ${isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-200 bg-white'}`}
                              title="Bajar bloque"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onCopyBlockToClipboard(blk, blockExercises)}
                              className={`rounded-lg border p-1.5 ${isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-200 bg-white'}`}
                              title="Copiar bloque para pegar en otra sesión"
                            >
                              <Clipboard className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateBlock(blk)}
                              className={`rounded-lg border p-1.5 ${isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-200 bg-white'}`}
                              title="Duplicar bloque"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBlock(blk.id)}
                              className="rounded-lg border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/15"
                              title="Eliminar bloque"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Block Body */}
                    {!blk.isCollapsed && (
                      <div className="mt-4 space-y-4">
                        {/* Block Metadata Bar */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                          <div className="sm:col-span-2">
                            <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Duración (min)</label>
                            <input
                              type="number"
                              min={1}
                              disabled={!canEdit}
                              value={blk.durationMin}
                              onChange={(e) =>
                                handleUpdateBlock(blk.id, {
                                  durationMin: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className={inputCls}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Intensidad</label>
                            <select
                              disabled={!canEdit}
                              value={blk.intensityLabel}
                              onChange={(e) =>
                                handleUpdateBlock(blk.id, {
                                  intensityLabel: e.target.value as LabWorkoutBlock['intensityLabel'],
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
                          <div className="sm:col-span-4">
                            <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Objetivo del bloque</label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={blk.objective}
                              onChange={(e) => handleUpdateBlock(blk.id, { objective: e.target.value })}
                              className={inputCls}
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Descripción / Notas</label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={blk.description}
                              onChange={(e) => handleUpdateBlock(blk.id, { description: e.target.value })}
                              className={inputCls}
                            />
                          </div>
                        </div>

                        {/* Circuit Constructor Panel when circuit active or circuit view */}
                        {circuitEnabled && (
                          <div className={`rounded-xl border border-sky-500/30 p-4 ${isDark ? 'bg-sky-950/15' : 'bg-sky-50/70'}`}>
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
                                <RotateCw className="h-3.5 w-3.5" />
                                Constructor de Circuito & Estaciones ({blk.circuit?.circuitName || blk.name})
                              </p>
                              <span className="font-mono text-xs text-sky-300">
                                Total Circuito:{' '}
                                {Math.round(
                                  (((blk.circuit?.stationDurationSec || 40) + (blk.circuit?.stationRestSec || 20)) *
                                    (blk.circuit?.stationsCount || 4) *
                                    (blk.circuit?.roundsCount || 3) +
                                    (blk.circuit?.roundRestSec || 90) * Math.max(0, (blk.circuit?.roundsCount || 3) - 1)) /
                                    60
                                )}{' '}
                                min
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
                              <div>
                                <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Estaciones</label>
                                <input
                                  type="number"
                                  min={1}
                                  disabled={!canEdit}
                                  value={blk.circuit?.stationsCount ?? Math.max(2, blockExercises.length)}
                                  onChange={(e) =>
                                    handleUpdateBlock(blk.id, {
                                      circuit: {
                                        ...(blk.circuit || {
                                          enabled: true,
                                          circuitName: `Circuito ${blk.name}`,
                                          stationsCount: 4,
                                          stationDurationSec: 40,
                                          stationRestSec: 20,
                                          roundsCount: 3,
                                          roundRestSec: 90,
                                          autoRotateGroups: true,
                                        }),
                                        enabled: true,
                                        stationsCount: Math.max(1, Number(e.target.value) || 1),
                                      },
                                    })
                                  }
                                  className={inputCls}
                                />
                              </div>
                              <div>
                                <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Trabajo/Est (s)</label>
                                <input
                                  type="number"
                                  min={5}
                                  disabled={!canEdit}
                                  value={blk.circuit?.stationDurationSec ?? 40}
                                  onChange={(e) =>
                                    handleUpdateBlock(blk.id, {
                                      circuit: {
                                        ...(blk.circuit || {
                                          enabled: true,
                                          circuitName: `Circuito ${blk.name}`,
                                          stationsCount: 4,
                                          stationDurationSec: 40,
                                          stationRestSec: 20,
                                          roundsCount: 3,
                                          roundRestSec: 90,
                                          autoRotateGroups: true,
                                        }),
                                        enabled: true,
                                        stationDurationSec: Math.max(5, Number(e.target.value) || 40),
                                      },
                                    })
                                  }
                                  className={inputCls}
                                />
                              </div>
                              <div>
                                <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Transición (s)</label>
                                <input
                                  type="number"
                                  min={0}
                                  disabled={!canEdit}
                                  value={blk.circuit?.stationRestSec ?? 20}
                                  onChange={(e) =>
                                    handleUpdateBlock(blk.id, {
                                      circuit: {
                                        ...(blk.circuit || {
                                          enabled: true,
                                          circuitName: `Circuito ${blk.name}`,
                                          stationsCount: 4,
                                          stationDurationSec: 40,
                                          stationRestSec: 20,
                                          roundsCount: 3,
                                          roundRestSec: 90,
                                          autoRotateGroups: true,
                                        }),
                                        enabled: true,
                                        stationRestSec: Math.max(0, Number(e.target.value) || 0),
                                      },
                                    })
                                  }
                                  className={inputCls}
                                />
                              </div>
                              <div>
                                <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Rondas / Vueltas</label>
                                <input
                                  type="number"
                                  min={1}
                                  disabled={!canEdit}
                                  value={blk.circuit?.roundsCount ?? 3}
                                  onChange={(e) =>
                                    handleUpdateBlock(blk.id, {
                                      circuit: {
                                        ...(blk.circuit || {
                                          enabled: true,
                                          circuitName: `Circuito ${blk.name}`,
                                          stationsCount: 4,
                                          stationDurationSec: 40,
                                          stationRestSec: 20,
                                          roundsCount: 3,
                                          roundRestSec: 90,
                                          autoRotateGroups: true,
                                        }),
                                        enabled: true,
                                        roundsCount: Math.max(1, Number(e.target.value) || 1),
                                      },
                                    })
                                  }
                                  className={inputCls}
                                />
                              </div>
                              <div>
                                <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Pausa Ronda (s)</label>
                                <input
                                  type="number"
                                  min={0}
                                  disabled={!canEdit}
                                  value={blk.circuit?.roundRestSec ?? 90}
                                  onChange={(e) =>
                                    handleUpdateBlock(blk.id, {
                                      circuit: {
                                        ...(blk.circuit || {
                                          enabled: true,
                                          circuitName: `Circuito ${blk.name}`,
                                          stationsCount: 4,
                                          stationDurationSec: 40,
                                          stationRestSec: 20,
                                          roundsCount: 3,
                                          roundRestSec: 90,
                                          autoRotateGroups: true,
                                        }),
                                        enabled: true,
                                        roundRestSec: Math.max(0, Number(e.target.value) || 0),
                                      },
                                    })
                                  }
                                  className={inputCls}
                                />
                              </div>
                              <div className="flex items-end">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                                  <input
                                    type="checkbox"
                                    disabled={!canEdit}
                                    checked={blk.circuit?.autoRotateGroups ?? true}
                                    onChange={(e) =>
                                      handleUpdateBlock(blk.id, {
                                        circuit: {
                                          ...(blk.circuit || {
                                            enabled: true,
                                            circuitName: `Circuito ${blk.name}`,
                                            stationsCount: 4,
                                            stationDurationSec: 40,
                                            stationRestSec: 20,
                                            roundsCount: 3,
                                            roundRestSec: 90,
                                            autoRotateGroups: true,
                                          }),
                                          enabled: true,
                                          autoRotateGroups: e.target.checked,
                                        },
                                      })
                                    }
                                  />
                                  Rotación auto
                                </label>
                              </div>
                            </div>

                            {/* Visual Circuit Station Ring */}
                            {blockExercises.length > 0 && (
                              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {blockExercises.map((ex, sIdx) => (
                                  <div
                                    key={ex.id}
                                    className={`rounded-lg border p-2 text-xs ${
                                      isDark ? 'border-sky-500/30 bg-[#0B0E14]' : 'border-sky-200 bg-white'
                                    }`}
                                  >
                                    <span className="font-mono text-[10px] font-bold text-sky-400">
                                      ESTACIÓN {ex.stationNumber || sIdx + 1} →
                                    </span>
                                    <p className="truncate font-bold">{ex.exerciseName}</p>
                                    <p className={`font-mono text-[10px] tabular-nums ${mutedCls}`}>
                                      {blk.circuit?.stationDurationSec ?? 40}s ON / {blk.circuit?.stationRestSec ?? 20}s OFF
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Exercises List in Block */}
                        <div className="space-y-3">
                          {blockExercises.map((slot, sIdx) =>
                            renderExerciseCard(slot, blk.id, sIdx, blockExercises.length)
                          )}
                        </div>

                        {/* Prominent + AGREGAR EJERCICIO CTA per block */}
                        {canEdit && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => onOpenExercisePickerForBlock(blk.id, blk.name)}
                              className="inline-flex items-center gap-2 rounded-xl border border-rose-500 bg-rose-500/10 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-rose-500 transition hover:bg-rose-600 hover:text-white"
                            >
                              <Plus className="h-4 w-4" />
                              + AGREGAR EJERCICIO A "{blk.name}"
                            </button>
                            <span className={`text-[11px] ${mutedCls}`}>
                              Selección múltiple habilitada · Sin límite de ejercicios
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: PROPORTIONAL TIMELINE + WORK GROUPS */}
      {subTab === 'timeline_grupos' && (
        <div className="space-y-5">
          {/* Proportional Timeline */}
          <section
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            className={`p-5 ${cardBg}`}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-rose-500">
                  <Clock className="h-4 w-4" />
                  Línea de Tiempo Visual Proporcional ({workout.startTime} – {workout.endTime})
                </h3>
                <p className={`text-xs ${mutedCls}`}>
                  Suma de bloques: <strong className="font-mono tabular-nums">{totalBlocksMin} min</strong> · Agenda declarada: <strong className="font-mono tabular-nums">{scheduleDiffMin} min</strong>
                </p>
              </div>
              {canEdit && scheduleMismatch && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncScheduleToBlocks}
                    className="rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-400 hover:bg-amber-500/30"
                  >
                    Ajustar Fin a {totalBlocksMin} min
                  </button>
                  <button
                    type="button"
                    onClick={handleDistributeBlocksToSchedule}
                    className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-400 hover:bg-sky-500/30"
                  >
                    Distribuir Bloques a {scheduleDiffMin} min
                  </button>
                </div>
              )}
            </div>

            {scheduleMismatch && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                La duración acumulada de los bloques ({totalBlocksMin} min) no coincide con el horario general ({scheduleDiffMin} min). Puedes ajustar automáticamente arriba.
              </div>
            )}

            {/* Proportional Bar */}
            <div className="flex w-full gap-1.5 overflow-x-auto pb-2">
              {timelineSegments.map(({ block, pct, startStr, endStr, exerciseCount }) => (
                <div
                  key={block.id}
                  style={{ width: `${pct}%`, minWidth: '120px' }}
                  className={`flex flex-col justify-between rounded-xl border p-3 ${subCardBg}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: block.color }}
                      />
                      <span className="font-mono text-[10px] font-bold tabular-nums text-rose-500">
                        {startStr}–{endStr}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-bold">{block.name}</p>
                    <p className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                      {block.durationMin} min · {exerciseCount} ej.
                    </p>
                  </div>
                  {canEdit && (
                    <input
                      type="range"
                      min={3}
                      max={60}
                      value={block.durationMin}
                      onChange={(e) =>
                        handleUpdateBlock(block.id, { durationMin: Number(e.target.value) })
                      }
                      className="mt-2 w-full accent-rose-600"
                    />
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Work Groups Organization */}
          <section
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`p-5 ${cardBg}`}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
                  <Users className="h-4 w-4 text-sky-400" />
                  Organización por Grupos de Trabajo ({workout.groups.length})
                </h3>
                <p className={`text-xs ${mutedCls}`}>
                  Divide en Grupo A, B, C, D... o configura un entrenamiento unificado para todo el plantel
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={handleAddGroup}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  + Agregar Grupo
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {workout.groups.map((grp, gIdx) => (
                <div key={grp.id} className={`rounded-xl border p-4 ${subCardBg}`}>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: grp.color }}
                      />
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={grp.name}
                        onChange={(e) =>
                          onChangeWorkout((p) => ({
                            ...p,
                            groups: p.groups.map((g) =>
                              g.id === grp.id ? { ...g, name: e.target.value } : g
                            ),
                          }))
                        }
                        className="bg-transparent text-sm font-bold focus:outline-none"
                      />
                    </div>
                    {canEdit && workout.groups.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeWorkout((p) => ({
                            ...p,
                            groups: p.groups.filter((g) => g.id !== grp.id),
                          }))
                        }
                        className="text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Responsable</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={grp.responsible}
                        onChange={(e) =>
                          onChangeWorkout((p) => ({
                            ...p,
                            groups: p.groups.map((g) =>
                              g.id === grp.id ? { ...g, responsible: e.target.value } : g
                            ),
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Zona / Estación Inicial</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={grp.venueZone}
                          onChange={(e) =>
                            onChangeWorkout((p) => ({
                              ...p,
                              groups: p.groups.map((g) =>
                                g.id === grp.id ? { ...g, venueZone: e.target.value } : g
                              ),
                            }))
                          }
                          className={inputCls}
                        />
                        <input
                          type="number"
                          min={1}
                          disabled={!canEdit}
                          value={grp.assignedStation}
                          onChange={(e) =>
                            onChangeWorkout((p) => ({
                              ...p,
                              groups: p.groups.map((g) =>
                                g.id === grp.id
                                  ? { ...g, assignedStation: Math.max(1, Number(e.target.value) || 1) }
                                  : g
                              ),
                            }))
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>
                    <div>
                      <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Horario</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={grp.scheduleNote}
                        onChange={(e) =>
                          onChangeWorkout((p) => ({
                            ...p,
                            groups: p.groups.map((g) =>
                              g.id === grp.id ? { ...g, scheduleNote: e.target.value } : g
                            ),
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Material específico</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={grp.materialsNote}
                        onChange={(e) =>
                          onChangeWorkout((p) => ({
                            ...p,
                            groups: p.groups.map((g) =>
                              g.id === grp.id ? { ...g, materialsNote: e.target.value } : g
                            ),
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={`mb-1 block text-[10px] font-semibold uppercase ${mutedCls}`}>Observaciones grupo</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={grp.observations}
                        onChange={(e) =>
                          onChangeWorkout((p) => ({
                            ...p,
                            groups: p.groups.map((g) =>
                              g.id === grp.id ? { ...g, observations: e.target.value } : g
                            ),
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <p className={`mt-2 text-[11px] ${mutedCls}`}>
                    Estación de rotación ronda 1: #{grp.assignedStation} · Ronda 2: #{(grp.assignedStation % Math.max(1, workout.groups.length)) + 1} (Grupo #{gIdx + 1})
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 4: MATERIALS INVENTORY & PARTICIPANTS */}
      {subTab === 'materiales_equipo' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Materials Inventory */}
          <section
            style={{ '--neon-accent': '#C96846' } as React.CSSProperties}
            className={`p-5 lg:col-span-6 ${cardBg}`}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-rose-500">
                  <Package className="h-4 w-4" />
                  Materiales Necesarios ({workout.materials.length})
                </h3>
                <p className={`text-xs ${mutedCls}`}>
                  Cálculo automático desde ejercicios, estaciones y plantel
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeWorkout((p) => ({
                      ...p,
                      materials: recalcMaterials(
                        p.blocks,
                        p.exercises,
                        p.participantCount,
                        p.groups.length
                      ),
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-400 hover:bg-sky-500/20"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Recalcular Auto
                </button>
              )}
            </div>

            {canEdit && (
              <>
                <div className="mb-3 flex flex-wrap gap-1">
                  {STANDARD_MATERIALS_CATALOG.map((matName) => (
                    <button
                      key={matName}
                      type="button"
                      onClick={() =>
                        onChangeWorkout((p) => {
                          if (p.materials.some((m) => m.name === matName)) return p;
                          return {
                            ...p,
                            materials: [
                              ...p.materials,
                              {
                                id: `mat_${Date.now()}_${matName}`,
                                name: matName,
                                quantity: 4,
                                unit: 'unidades',
                                autoCalculated: false,
                              },
                            ],
                          };
                        })
                      }
                      className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                        isDark ? 'border-white/[0.08] bg-[#0B0E14] hover:border-rose-500' : 'border-slate-200/80 bg-slate-50/90 hover:border-rose-500'
                      }`}
                    >
                      + {matName}
                    </button>
                  ))}
                </div>
                <div className="mb-4 grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={customMatName}
                    onChange={(e) => setCustomMatName(e.target.value)}
                    placeholder="Material personalizado..."
                    className={`${inputCls} col-span-6`}
                  />
                  <input
                    type="number"
                    min={1}
                    value={customMatQty}
                    onChange={(e) => setCustomMatQty(Math.max(1, Number(e.target.value) || 1))}
                    className={`${inputCls} col-span-2`}
                  />
                  <input
                    type="text"
                    value={customMatUnit}
                    onChange={(e) => setCustomMatUnit(e.target.value)}
                    placeholder="unid."
                    className={`${inputCls} col-span-2`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!customMatName.trim()) return;
                      onChangeWorkout((p) => ({
                        ...p,
                        materials: [
                          ...p.materials,
                          {
                            id: `mat_cust_${Date.now()}`,
                            name: customMatName.trim(),
                            quantity: customMatQty,
                            unit: customMatUnit.trim() || 'unidades',
                            autoCalculated: false,
                            isCustom: true,
                          },
                        ],
                      }));
                      setCustomMatName('');
                    }}
                    className="col-span-2 rounded-xl bg-rose-600 text-xs font-bold text-white transition-colors hover:bg-rose-500"
                  >
                    +
                  </button>
                </div>
              </>
            )}

            {workout.materials.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs">
                <span className="font-semibold text-emerald-400">
                  Checklist de Preparación: {workout.materials.filter((m) => m.ready).length} / {workout.materials.length} listos
                </span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      const allReady = workout.materials.every((m) => m.ready);
                      onChangeWorkout((p) => ({
                        ...p,
                        materials: p.materials.map((m) => ({ ...m, ready: !allReady })),
                      }));
                    }}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    {workout.materials.every((m) => m.ready) ? 'Desmarcar todos' : 'Marcar todos listos'}
                  </button>
                )}
              </div>
            )}

            <div className="space-y-2">
              {workout.materials.length === 0 ? (
                <p className={`py-6 text-center text-xs ${mutedCls}`}>
                  Agrega ejercicios o pulsa "Recalcular Auto" para generar el inventario.
                </p>
              ) : (
                workout.materials.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${subCardBg} ${
                      m.ready ? 'border-emerald-500/45 bg-emerald-500/5' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={Boolean(m.ready)}
                        onChange={(e) =>
                          onChangeWorkout((p) => ({
                            ...p,
                            materials: p.materials.map((item) =>
                              item.id === m.id ? { ...item, ready: e.target.checked } : item
                            ),
                          }))
                        }
                        className="h-4 w-4 shrink-0 accent-emerald-500 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p className={`truncate text-xs font-bold ${m.ready ? 'line-through opacity-75' : ''}`}>{m.name}</p>
                        <p className={`truncate text-[10px] ${mutedCls}`}>
                          {m.autoCalculated ? 'Auto-calculado' : 'Manual'} {m.notes ? `· ${m.notes}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        disabled={!canEdit}
                        value={m.quantity}
                        onChange={(e) =>
                          onChangeWorkout((p) => ({
                            ...p,
                            materials: p.materials.map((item) =>
                              item.id === m.id
                                ? { ...item, quantity: Math.max(1, Number(e.target.value) || 1), autoCalculated: false }
                                : item
                            ),
                          }))
                        }
                        className={`w-16 rounded-lg border px-2 py-1 text-center font-mono text-xs tabular-nums ${
                          isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'
                        }`}
                      />
                      <span className={`text-[11px] ${mutedCls}`}>{m.unit}</span>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeWorkout((p) => ({
                              ...p,
                              materials: p.materials.filter((item) => item.id !== m.id),
                            }))
                          }
                          className="text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Participants & Attendance Selector */}
          <section
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
            className={`p-5 lg:col-span-6 ${cardBg}`}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-emerald-400">
                  <ListChecks className="h-4 w-4" />
                  Deportistas Asignados & Asistencia ({workout.participants.length})
                </h3>
                <p className={`text-xs ${mutedCls}`}>
                  Control directo de convocados, diferenciados y ausencias conectado a Asistencia
                </p>
              </div>
              <select
                value={participantScopeFilter}
                onChange={(e) => setParticipantScopeFilter(e.target.value as typeof participantScopeFilter)}
                className={`rounded-xl border px-3 py-1.5 text-xs focus:border-rose-500 focus:outline-none ${isDark ? 'border-white/[0.10] bg-[#0B0E14] text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}
              >
                <option value="all">Todos</option>
                <option value="Presente">Presentes</option>
                <option value="Diferenciado">Diferenciados</option>
                <option value="Ausente">Ausentes</option>
              </select>
            </div>

            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {workout.participants
                .filter((pt) =>
                  participantScopeFilter === 'all' ? true : pt.status === participantScopeFilter
                )
                .map((pt) => (
                  <div
                    key={pt.athleteId}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${subCardBg}`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{pt.athleteName}</p>
                      <p className={`text-[11px] ${mutedCls}`}>
                        {pt.roleOrCat} · RPE Real: <strong className="font-mono">{pt.rpe ?? '-'}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['Presente', 'Diferenciado', 'Ausente'] as const).map((statusLabel) => (
                        <button
                          key={statusLabel}
                          type="button"
                          disabled={!canEdit}
                          onClick={() =>
                            onChangeWorkout((p) => {
                              const nextParts = p.participants.map((item) =>
                                item.athleteId === pt.athleteId
                                  ? { ...item, status: statusLabel }
                                  : item
                              );
                              return {
                                ...p,
                                participants: nextParts,
                                participantCount: nextParts.filter((x) => x.status !== 'Ausente').length,
                              };
                            })
                          }
                          className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                            pt.status === statusLabel
                              ? statusLabel === 'Presente'
                                ? 'bg-emerald-600 text-white'
                                : statusLabel === 'Diferenciado'
                                ? 'bg-amber-500 text-black'
                                : 'bg-rose-600 text-white'
                              : isDark
                              ? 'bg-slate-800/70 text-slate-400 hover:text-white'
                              : 'bg-slate-200 text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {statusLabel === 'Presente' && <Check className="mr-0.5 inline h-2.5 w-2.5" />}
                          {statusLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </section>
        </div>
      )}

      {lightboxState && (
        <ExerciseMediaLightboxModal
          isOpen={Boolean(lightboxState)}
          title={lightboxState.title}
          subtitle={lightboxState.subtitle}
          items={lightboxState.items}
          initialIndex={lightboxState.index}
          onClose={() => setLightboxState(null)}
        />
      )}
    </div>
  );
};
