import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import { printUniversalDocument } from '../../lib/universalExporters';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Dumbbell,
  Edit3,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Play,
  Plus,
  Printer,
  Repeat,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { ResizableModal } from '../shared/ResizableModal';
import {
  CategoryAreaBinding,
  WEEK_DAYS_SHORT,
  WeekDayShort,
  normalizeBindings,
} from '../../lib/categoriesUtils';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { MediaAttachment, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { CategoryExercisesWindowTarget } from '../../lib/categoryExerciseResolver';
import { HelpInfoButton } from '../help/HelpInfoButton';
import {
  getExercisePermissionsForRole,
  loadExerciseLibraryProStore,
  saveExerciseLibraryProStore,
  syncExerciseToFirestore,
} from '../../lib/exerciseLibraryUtils';
import {
  PlanningMediaAsset,
  deletePlanningMediaAsset,
  loadLocalMediaAssets,
  resolveMediaPreviewUrl,
  saveLocalMediaAssets,
} from '../../lib/planningMedia';
import { CategoryExercisesFullWindow } from './exercises/CategoryExercisesFullWindow';
import { ExerciseEditorModal } from './exercises/ExerciseEditorModal';
import { ExerciseMediaLightboxModal } from './exercises/ExerciseMediaLightboxModal';
import { SportToolTab, SportToolsModal } from './exercises/SportToolsModal';
import {
  ExerciseMediaItem,
  getEmbedVideoInfo,
  resolveExerciseMediaSummary,
} from './exercises/exerciseMediaHelper';
import {
  EXERCISE_BLOCK_TYPES,
  ExerciseBlockType,
  ExerciseCatalogItem,
  MATCH_DAY_TAGS,
  MatchDayTag,
  PlannedSession,
  PlanningStoreState,
  SessionExerciseSlot,
  addDaysISO,
  loadSharedExercises,
  saveSharedExercises,
} from '../../lib/planningUtils';
import {
  AthleteSessionLog,
  AthleteSessionStatus,
  TRAINING_MODALITIES,
  TRAINING_QUICK_PRESETS,
  TrainingQuickPreset,
  buildDefaultAthleteLogs,
  classifyTrainingLoad,
  computeBlockMinutesBreakdown,
  deriveWeekDayFromISO,
  exportTrainingsCSV,
  loadPlanningSnapshot,
  savePlanningSnapshot,
} from '../../lib/trainingsUtils';
import {
  DailyWorkoutLab,
  LabWorkoutBlock,
  LabWorkoutExercise,
  TrainingLabStore,
  buildAdaptiveExerciseSlotForBlock,
  buildBlankDailyWorkout,
  buildDefaultMaterialsFromWorkout,
  computeEndTimeFromStart,
  computePlannedVsActualSummary,
  loadTrainingLabStore,
  saveTrainingLabStore,
  syncWorkoutLabToFirestore,
} from '../../lib/trainingLabUtils';
import { LabWorkspaceView, TrainingLabWorkspace } from './trainings/TrainingLabWorkspace';
import {
  CrimsonSectionBanner,
  NeonArenaCard,
  NeonKpiCard,
  resolveSportCardVisual,
} from './shared/NeonArenaCard';
import { Stage3CapabilityWorkbench } from './shared/Stage3CapabilityWorkbench';
import { Stage4CapabilityWorkbench } from './shared/Stage4CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from './shared/Stage9CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';

type TrainingsTab = 'resumen' | 'entrenamientos' | 'calendario' | 'campo' | 'biblioteca' | 'plantillas' | 'asistencia' | 'seguimiento' | 'informes' | 'historial' | 'configuracion' | 'lab' | 'analitica' | 'evaluacion_ax03' | 'pf_ax04' | 'pt_ax09' | 'estudio_ax10' | 'acuatico_ax14' | 'marcial_ax15' | 'wellness_ax17' | 'colonia_ax20';
type MediaFilterKind = 'all' | 'with_media' | 'video' | 'gif' | 'image';

const BLOCK_COLOR_BY_TYPE: Record<ExerciseBlockType, string> = {
  'Activación / Movilidad': '#C68A32',
  'Fuerza & Potencia': '#C83246',
  'Metabólico / Resistencia': '#3B7DDD',
  'Técnico-Táctico': '#2E8B6D',
  'ABP / Balón Parado': '#C96846',
  Recuperación: '#735EC2',
};

export const TrainingsModule: React.FC = () => {
  const {
    theme,
    user,
    effectiveRole,
    canEditContent,
    activeInstitution,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    navigateTo,
    moduleHandoff,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';

  const [planningStore, setPlanningStore] = useState<PlanningStoreState>(() =>
    loadPlanningSnapshot(activeInstitution.id)
  );
  const [exercises, setExercises] = useState<ExerciseCatalogItem[]>(() =>
    loadSharedExercises(activeInstitution.id)
  );
  const registry = useUnifiedCategoryRegistry(activeInstitution.id);
  const categoriesSnap = useMemo(
    () => ({
      disciplines: registry.disciplines,
      categories: registry.categories,
    }),
    [registry.disciplines, registry.categories]
  );

  const defaultParticipants = useMemo(
    () => buildDefaultAthleteLogs(moduleItems, activeInstitution.id, 6),
    [moduleItems, activeInstitution.id]
  );

  const [labStore, setLabStore] = useState<TrainingLabStore>(() =>
    loadTrainingLabStore(
      activeInstitution.id,
      activeInstitution.name,
      planningStore.sessions,
      defaultParticipants,
      exercises
    )
  );

  const [mediaRevision, setMediaRevision] = useState(0);
  const [mediaAssets, setMediaAssets] = useState<PlanningMediaAsset[]>(() =>
    loadLocalMediaAssets(activeInstitution.id)
  );
  const [resolvedMediaUrls, setResolvedMediaUrls] = useState<Record<string, string>>({});

  const [proLibMeta, setProLibMeta] = useState(() =>
    loadExerciseLibraryProStore(activeInstitution.id, exercises)
  );
  const exerciseCapabilities = useMemo(
    () => getExercisePermissionsForRole(effectiveRole, canEditContent),
    [effectiveRole, canEditContent]
  );
  const canEditExercises = canEditContent && !exerciseCapabilities.isAthleteViewOnly;

  useEffect(() => {
    const snap = loadPlanningSnapshot(activeInstitution.id);
    const sharedEx = loadSharedExercises(activeInstitution.id);
    setPlanningStore(snap);
    setExercises(sharedEx);
    setMediaAssets(loadLocalMediaAssets(activeInstitution.id));
    setProLibMeta(loadExerciseLibraryProStore(activeInstitution.id, sharedEx));
    setLabStore(
      loadTrainingLabStore(
        activeInstitution.id,
        activeInstitution.name,
        snap.sessions,
        defaultParticipants,
        sharedEx
      )
    );
  }, [activeInstitution.id, activeInstitution.name, defaultParticipants]);

  useEffect(() => {
    const onExUpdate = () => {
      const next = loadSharedExercises(activeInstitution.id);
      setExercises(next);
      setProLibMeta(loadExerciseLibraryProStore(activeInstitution.id, next));
    };
    const onPlanUpdate = () => {
      const nextPlan = loadPlanningSnapshot(activeInstitution.id);
      setPlanningStore(nextPlan);
    };
    const onLabUpdate = () => {
      setLabStore(
        loadTrainingLabStore(
          activeInstitution.id,
          activeInstitution.name,
          loadPlanningSnapshot(activeInstitution.id).sessions,
          defaultParticipants,
          loadSharedExercises(activeInstitution.id)
        )
      );
    };
    const onMediaUpdate = () => {
      setMediaRevision((r) => r + 1);
      setMediaAssets(loadLocalMediaAssets(activeInstitution.id));
    };
    window.addEventListener('sportpro-exercises-updated', onExUpdate);
    window.addEventListener('sportpro-planning-updated', onPlanUpdate);
    window.addEventListener('sportpro-training-lab-updated', onLabUpdate);
    window.addEventListener('sportpro-media-updated', onMediaUpdate);
    return () => {
      window.removeEventListener('sportpro-exercises-updated', onExUpdate);
      window.removeEventListener('sportpro-planning-updated', onPlanUpdate);
      window.removeEventListener('sportpro-training-lab-updated', onLabUpdate);
      window.removeEventListener('sportpro-media-updated', onMediaUpdate);
    };
  }, [activeInstitution.id, activeInstitution.name, defaultParticipants]);

  // Resolve IndexedDB / local media URLs for exercise cards
  useEffect(() => {
    let cancelled = false;
    if (mediaAssets.length === 0) {
      setResolvedMediaUrls({});
      return;
    }
    const resolveAll = async () => {
      const next: Record<string, string> = {};
      for (const asset of mediaAssets) {
        next[asset.id] = await resolveMediaPreviewUrl(asset).catch(() => asset.downloadUrl);
      }
      if (!cancelled) setResolvedMediaUrls(next);
    };
    void resolveAll();
    return () => {
      cancelled = true;
    };
  }, [mediaAssets]);

  const [activeTab, setActiveTab] = useState<TrainingsTab>('lab');
  const [labWorkoutToOpen, setLabWorkoutToOpen] = useState<string | null>(null);
  const [labNewBlankTrigger, setLabNewBlankTrigger] = useState(0);
  const [labLiveTrigger, setLabLiveTrigger] = useState(0);
  const [externalLabViewReq, setExternalLabViewReq] = useState<{
    view: LabWorkspaceView;
    workoutId?: string | null;
    stamp: number;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [sportToolOpen, setSportToolOpen] = useState(false);
  const [sportToolTab, setSportToolTab] = useState<SportToolTab>('1rm');

  useEffect(() => {
    if (moduleHandoff && moduleHandoff.targetModuleId === 'entrenamientos') {
      setActiveTab('lab');
    }
  }, [moduleHandoff]);

  // Exercise Catalog Filters & Lightbox
  const [exSearch, setExSearch] = useState('');
  const [exBlockFilter, setExBlockFilter] = useState<'Todos' | ExerciseBlockType>('Todos');
  const [exMediaFilter, setExMediaFilter] = useState<MediaFilterKind>('all');
  const [categoryWindowTarget, setCategoryWindowTarget] =
    useState<CategoryExercisesWindowTarget | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    title: string;
    subtitle?: string;
    items: ExerciseMediaItem[];
    index: number;
  } | null>(null);

  // Full 4-tab Multimedia Exercise Editor Modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseCatalogItem | null>(null);

  // Quick Linked Session Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [newCategoryId, setNewCategoryId] = useState<string>(
    () => categoriesSnap.categories[0]?.id || ''
  );
  const [newMicroId, setNewMicroId] = useState<string>(
    () => planningStore.microcycles[0]?.id || ''
  );
  const [newDay, setNewDay] = useState<WeekDayShort>(() =>
    deriveWeekDayFromISO(new Date().toISOString().slice(0, 10))
  );
  const [newMdTag, setNewMdTag] = useState<MatchDayTag>('MD-3');
  const [newDateISO, setNewDateISO] = useState(new Date().toISOString().slice(0, 10));
  const [newTime, setNewTime] = useState(
    () => categoriesSnap.categories[0]?.timeRange || '09:00 - 10:30'
  );
  const [newVenue, setNewVenue] = useState(
    () => categoriesSnap.categories[0]?.venue || 'Cancha Principal'
  );
  const [newModality, setNewModality] = useState<string>(TRAINING_MODALITIES[0]);
  const [newCoaches, setNewCoaches] = useState<string>(() => {
    const c = categoriesSnap.categories[0];
    return c ? [c.headCoach, c.fitnessCoach].filter(Boolean).join(' · ') : '';
  });
  const [newEquipment, setNewEquipment] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newObjective, setNewObjective] = useState('');
  const [newCoachNotes, setNewCoachNotes] = useState('');
  const [newRpe, setNewRpe] = useState(7);
  const [newDuration, setNewDuration] = useState(80);
  const [newSelectedExercises, setNewSelectedExercises] = useState<SessionExerciseSlot[]>([]);
  const [newExSearch, setNewExSearch] = useState('');
  const [newExBlockFilter, setNewExBlockFilter] = useState<'Todos' | ExerciseBlockType>('Todos');
  const [newRepeatMode, setNewRepeatMode] = useState<'single' | 'weekly' | 'category_days'>('single');
  const [newRepeatWeeks, setNewRepeatWeeks] = useState(2);
  const [newPublishCalendar, setNewPublishCalendar] = useState(true);
  const [newReserveFacility, setNewReserveFacility] = useState(true);
  const [newNotifyStaff, setNewNotifyStaff] = useState(true);
  const [newOpenQrAfter, setNewOpenQrAfter] = useState(false);
  const [newSessionMedia, setNewSessionMedia] = useState<MediaAttachment[]>([]);
  const [newRosterSelection, setNewRosterSelection] = useState<AthleteSessionLog[]>([]);
  const [showRosterPanel, setShowRosterPanel] = useState(false);
  const [cloneSourceId, setCloneSourceId] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  const persistPlanning = (updater: (prev: PlanningStoreState) => PlanningStoreState) => {
    setPlanningStore((prev) => {
      const next = updater(prev);
      savePlanningSnapshot(activeInstitution.id, next);
      return next;
    });
  };

  const filteredExercises = useMemo(() => {
    const q = exSearch.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (exBlockFilter !== 'Todos' && ex.blockType !== exBlockFilter) return false;
      if (exMediaFilter !== 'all') {
        const sum = resolveExerciseMediaSummary(ex, mediaAssets, resolvedMediaUrls);
        if (exMediaFilter === 'with_media' && !sum.hasCustomMedia) return false;
        if (exMediaFilter === 'video' && !sum.hasVideo) return false;
        if (exMediaFilter === 'gif' && !sum.hasGif) return false;
        if (exMediaFilter === 'image' && !sum.hasImage) return false;
      }
      if (!q) return true;
      return `${ex.name} ${ex.code} ${ex.muscleGroup} ${ex.blockType} ${ex.discipline}`
        .toLowerCase()
        .includes(q);
    });
  }, [exercises, exSearch, exBlockFilter, exMediaFilter, mediaAssets, resolvedMediaUrls]);

  // Unified KPIs combining TrainingLabStore + PlanningStore
  const kpis = useMemo(() => {
    const workouts = labStore.workouts;
    const total = Math.max(workouts.length, planningStore.sessions.length);
    const completed = workouts.filter((w) => w.status === 'Finalizado').length;
    const published = planningStore.sessions.filter(
      (s) => s.status === 'Publicada en Entrenamientos'
    ).length;

    const avgLoad =
      workouts.length > 0
        ? Math.round(workouts.reduce((acc, w) => acc + (w.loadAu || 0), 0) / workouts.length)
        : planningStore.sessions.length > 0
        ? Math.round(
            planningStore.sessions.reduce((acc, s) => acc + s.loadAu, 0) /
              planningStore.sessions.length
          )
        : 0;

    const activeW = workouts[0];
    const parts = activeW?.participants || defaultParticipants;
    const presentCount = parts.filter((p) => p.status !== 'Ausente').length;
    const attendancePct =
      parts.length > 0 ? Math.round((presentCount / parts.length) * 100) : 100;

    const exercisesWithMediaCount = exercises.filter(
      (ex) => resolveExerciseMediaSummary(ex, mediaAssets, resolvedMediaUrls).hasCustomMedia
    ).length;

    return {
      total,
      completed,
      published,
      avgLoad,
      attendancePct,
      exercisesCount: exercises.length,
      exercisesWithMediaCount,
    };
  }, [
    labStore.workouts,
    planningStore.sessions,
    defaultParticipants,
    exercises,
    mediaAssets,
    resolvedMediaUrls,
  ]);

  // Rich Analytics Datasets (Planned vs Real AU, Block Minutes, RPE & Attendance Trend, ACWR)
  const analyticsData = useMemo(() => {
    const workouts = labStore.workouts
      .slice()
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO));

    const sessionComparisons = workouts.slice(-12).map((w) => {
      const sum = computePlannedVsActualSummary(w);
      const totalParts = w.participants.length;
      const presentParts = w.participants.filter((p) => p.status !== 'Ausente').length;
      const attendancePct =
        totalParts > 0 ? Math.round((presentParts / totalParts) * 100) : 100;
      return {
        id: w.id,
        name: `${w.dayLabel || deriveWeekDayFromISO(w.dateISO)} ${w.mdTag}`,
        fullTitle: w.title || w.code,
        dateISO: w.dateISO,
        teamName: w.teamName,
        status: w.status,
        cargaPlanAU: sum.plannedLoadAu,
        cargaRealAU: w.status === 'Finalizado' || w.execution.completedExerciseIds.length > 0 ? sum.actualLoadAu : sum.plannedLoadAu,
        rpePlan: sum.plannedRpe,
        rpeReal: sum.actualRpe,
        cumplimientoPct: sum.compliancePct,
        asistenciaPct: attendancePct,
      };
    });

    const totalPlannedAu = sessionComparisons.reduce((acc, s) => acc + s.cargaPlanAU, 0);
    const totalActualAu = sessionComparisons.reduce((acc, s) => acc + s.cargaRealAU, 0);
    const avgCompliancePct =
      sessionComparisons.length > 0
        ? Math.round(
            sessionComparisons.reduce((acc, s) => acc + s.cumplimientoPct, 0) /
              sessionComparisons.length
          )
        : 100;
    const avgRealRpe =
      sessionComparisons.length > 0
        ? Number(
            (
              sessionComparisons.reduce((acc, s) => acc + s.rpeReal, 0) /
              sessionComparisons.length
            ).toFixed(1)
          )
        : 0;

    // Acute (last 4 sessions ~7d) vs Chronic (all ~28d average per 4-session block)
    const acuteSlice = sessionComparisons.slice(-4);
    const acuteLoad = acuteSlice.reduce((acc, s) => acc + s.cargaRealAU, 0);
    const chronicAvgPerWeek =
      sessionComparisons.length > 0
        ? (totalActualAu / Math.max(1, sessionComparisons.length)) * Math.min(4, sessionComparisons.length)
        : 1;
    const acwrRatio =
      chronicAvgPerWeek > 0 ? Number((acuteLoad / chronicAvgPerWeek).toFixed(2)) : 1.0;

    return {
      sessionComparisons,
      totalPlannedAu,
      totalActualAu,
      avgCompliancePct,
      avgRealRpe,
      acwrRatio,
      blockBreakdownChart: computeBlockMinutesBreakdown(planningStore.sessions),
    };
  }, [labStore.workouts, planningStore.sessions]);

  // Helper: Jump to Training Lab Studio or Field Cockpit
  const openLabView = (view: LabWorkspaceView, workoutId?: string | null) => {
    setActiveTab(view === 'field' ? 'campo' : 'lab');
    setExternalLabViewReq({
      view,
      workoutId: workoutId ?? null,
      stamp: Date.now(),
    });
  };

  // Add an exercise directly into the active DailyWorkoutLab (or create one if missing)
  const handleAddExerciseToLabSession = (ex: ExerciseCatalogItem) => {
    const currentStore = loadTrainingLabStore(
      activeInstitution.id,
      activeInstitution.name,
      planningStore.sessions,
      defaultParticipants,
      exercises
    );

    let targetWorkout = currentStore.workouts[0];
    let nextWorkouts = [...currentStore.workouts];

    if (!targetWorkout) {
      const cat = registry.categories[0];
      targetWorkout = buildBlankDailyWorkout({
        institutionId: activeInstitution.id,
        institutionName: activeInstitution.name,
        categoryId: cat?.id || 'cat_1',
        categoryName: cat?.name || 'Plantel Principal',
        headCoach: cat?.headCoach || user?.displayName || 'Entrenador Principal',
        fitnessCoach: cat?.fitnessCoach || 'Preparador Físico',
        venue: cat?.venue || 'Cancha Principal',
        existingCount: 0,
        participants: defaultParticipants,
      });
      nextWorkouts = [targetWorkout];
    }

    const matchingBlock =
      targetWorkout.blocks.find((b) =>
        b.name.toLowerCase().includes(ex.blockType.split(' ')[0].toLowerCase())
      ) || targetWorkout.blocks[0];
    const blockId = matchingBlock?.id || 'blk_main';
    const order = targetWorkout.exercises.filter((e) => e.blockId === blockId).length;
    const slot = buildAdaptiveExerciseSlotForBlock(
      ex,
      blockId,
      order,
      targetWorkout.mainObjective
    );
    const nextExercises = [...targetWorkout.exercises, slot];
    const autoMats = buildDefaultMaterialsFromWorkout(
      targetWorkout.blocks,
      nextExercises,
      exercises,
      targetWorkout.participantCount,
      targetWorkout.groups.length
    );
    const customMats = targetWorkout.materials.filter((m) => !m.autoCalculated);
    const mergedMats = [
      ...autoMats,
      ...customMats.filter((cm) => !autoMats.some((am) => am.name === cm.name)),
    ];

    const updatedWorkout: DailyWorkoutLab = {
      ...targetWorkout,
      exercises: nextExercises,
      materials: mergedMats,
      updatedAtISO: new Date().toISOString(),
      lastUsedAtISO: new Date().toISOString(),
    };

    const nextStore: TrainingLabStore = {
      ...currentStore,
      workouts: nextWorkouts.map((w) => (w.id === updatedWorkout.id ? updatedWorkout : w)),
    };
    saveTrainingLabStore(activeInstitution.id, nextStore);
    setLabStore(nextStore);

    const nowISO = new Date().toISOString();
    const nextLib = exercises.map((item) =>
      item.id === ex.id ? { ...item, lastUsedAtISO: nowISO } : item
    );
    setExercises(nextLib);
    saveSharedExercises(activeInstitution.id, nextLib);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-training-lab-updated'));
    }

    showToast(`"${ex.name}" agregado a "${updatedWorkout.title || updatedWorkout.code}".`);
    openLabView('builder', updatedWorkout.id);
  };

  // Full 4-tab Multimedia Exercise Editor Actions
  const openCreateExercise = () => {
    if (!canEditExercises) return;
    setEditingExercise(null);
    setEditorOpen(true);
  };

  const openEditExercise = (ex: ExerciseCatalogItem) => {
    if (!canEditExercises) return;
    setEditingExercise(ex);
    setEditorOpen(true);
  };

  const handleSaveExerciseFromEditor = (saved: ExerciseCatalogItem, isNew: boolean) => {
    if (!canEditExercises) return;
    const exists = exercises.some((e) => e.id === saved.id);
    const next = exists
      ? exercises.map((e) => (e.id === saved.id ? saved : e))
      : [saved, ...exercises];
    setExercises(next);
    saveSharedExercises(activeInstitution.id, next);
    syncExerciseToFirestore(activeInstitution.id, saved).catch(() => undefined);

    if (isNew && createModalOpen) {
      handleToggleExerciseInNewModal(saved);
    }
    showToast(
      isNew
        ? `Ejercicio "${saved.name}" creado con multimedia en la Biblioteca.`
        : `Ejercicio "${saved.name}" actualizado.`
    );
    setEditorOpen(false);
  };

  // Create New Linked Session Modal Helpers
  const openCreateTrainingModal = () => {
    const defaultCat =
      categoriesSnap.categories.find((c) => c.id === newCategoryId) ||
      categoriesSnap.categories[0];
    if (defaultCat) {
      setNewCategoryId(defaultCat.id);
      setNewTime(defaultCat.timeRange);
      setNewVenue(defaultCat.venue);
      setNewCoaches([defaultCat.headCoach, defaultCat.fitnessCoach].filter(Boolean).join(' · '));
    }
    const todayISO = new Date().toISOString().slice(0, 10);
    setNewDateISO(todayISO);
    setNewDay(deriveWeekDayFromISO(todayISO));
    setNewRosterSelection(
      buildDefaultAthleteLogs(moduleItems, activeInstitution.id, newRpe)
    );
    setNewExSearch('');
    setNewExBlockFilter('Todos');
    setCloneSourceId('');
    setShowRosterPanel(false);
    setWizardStep(1);
    setCreateModalOpen(true);
  };

  const handleCategoryChangeInModal = (catId: string) => {
    setNewCategoryId(catId);
    const cat = categoriesSnap.categories.find((c) => c.id === catId);
    if (cat) {
      setNewTime(cat.timeRange);
      setNewVenue(cat.venue);
      setNewCoaches([cat.headCoach, cat.fitnessCoach].filter(Boolean).join(' · '));
      if (cat.days[0]) setNewDay(cat.days[0]);
    }
  };

  const handleDateChangeInModal = (iso: string) => {
    setNewDateISO(iso);
    if (iso) setNewDay(deriveWeekDayFromISO(iso));
  };

  const compileEquipmentFromSlots = (slots: SessionExerciseSlot[]): string => {
    const items = new Set<string>();
    slots.forEach((slot) => {
      const ex = exercises.find((e) => e.id === slot.exerciseId);
      if (ex?.equipment) {
        ex.equipment
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((item) => items.add(item));
      }
    });
    return Array.from(items).join(', ');
  };

  const handleAutoFillEquipment = () => {
    const compiled = compileEquipmentFromSlots(newSelectedExercises);
    if (!compiled) {
      showToast('Seleccioná al menos un ejercicio con equipamiento definido.');
      return;
    }
    setNewEquipment(compiled);
    showToast('Materiales autocompletados desde los ejercicios elegidos.');
  };

  const handleApplyPreset = (preset: TrainingQuickPreset) => {
    setNewMdTag(preset.mdTag);
    setNewTitle(preset.title);
    setNewObjective(preset.objective);
    setNewModality(preset.modality);
    setNewDuration(preset.durationMin);
    setNewRpe(preset.targetRpe);
    setNewCoachNotes(preset.coachNotes);

    const pickedSlots: SessionExerciseSlot[] = [];
    preset.preferredBlocks.forEach((blk) => {
      const candidate = exercises.find(
        (e) => e.blockType === blk && !pickedSlots.some((s) => s.exerciseId === e.id)
      );
      if (candidate) {
        pickedSlots.push({
          id: `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          exerciseId: candidate.id,
          exerciseName: candidate.name,
          blockType: candidate.blockType,
          setsReps: candidate.targetMetric,
          durationMin: candidate.defaultDurationMin,
          intensityRpe: candidate.defaultRpe,
          notes: candidate.instructions,
        });
      }
    });
    setNewSelectedExercises(pickedSlots);
    const eq = compileEquipmentFromSlots(pickedSlots);
    if (eq) setNewEquipment(eq);
    showToast(`Plantilla "${preset.label}" aplicada con ${pickedSlots.length} ejercicios.`);
  };

  const handleCloneSessionIntoModal = (sessionId: string) => {
    setCloneSourceId(sessionId);
    const src = planningStore.sessions.find((s) => s.id === sessionId);
    if (!src) return;
    setNewTitle(`${src.title} (Copia)`);
    setNewObjective(src.objective);
    setNewMdTag(src.mdTag);
    setNewTime(src.timeRange);
    setNewVenue(src.venue);
    setNewDuration(src.durationMin);
    setNewRpe(src.targetRpe);
    setNewModality(src.modality || TRAINING_MODALITIES[0]);
    if (src.assignedCoaches) setNewCoaches(src.assignedCoaches);
    if (src.equipmentList) setNewEquipment(src.equipmentList);
    setNewCoachNotes(src.coachNotes || '');
    if (categoriesSnap.categories.some((c) => c.id === src.categoryId)) {
      setNewCategoryId(src.categoryId);
    }
    if (planningStore.microcycles.some((m) => m.id === src.microcycleId)) {
      setNewMicroId(src.microcycleId);
    }
    const clonedSlots: SessionExerciseSlot[] = src.exercises.map((slot, idx) => ({
      ...slot,
      id: `slot_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    }));
    setNewSelectedExercises(clonedSlots);
    showToast(`Estructura clonada desde "${src.title}".`);
  };

  const handleToggleExerciseInNewModal = (ex: ExerciseCatalogItem) => {
    const exists = newSelectedExercises.some((s) => s.exerciseId === ex.id);
    if (exists) {
      setNewSelectedExercises((prev) => prev.filter((s) => s.exerciseId !== ex.id));
      return;
    }
    const slot: SessionExerciseSlot = {
      id: `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: ex.id,
      exerciseName: ex.name,
      blockType: ex.blockType,
      setsReps: ex.targetMetric,
      durationMin: ex.defaultDurationMin,
      intensityRpe: ex.defaultRpe,
      notes: ex.instructions,
    };
    const next = [...newSelectedExercises, slot];
    setNewSelectedExercises(next);
    const totalDrillMin = next.reduce((acc, s) => acc + s.durationMin, 0);
    if (totalDrillMin > newDuration) setNewDuration(totalDrillMin);
    if (!newEquipment.trim()) {
      const compiled = compileEquipmentFromSlots(next);
      if (compiled) setNewEquipment(compiled);
    }
  };

  const handleMoveNewSlot = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= newSelectedExercises.length) return;
    setNewSelectedExercises((prev) => {
      const copy = prev.slice();
      const [removed] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, removed);
      return copy;
    });
  };

  const handleUpdateNewSlot = (slotId: string, patch: Partial<SessionExerciseSlot>) => {
    setNewSelectedExercises((prev) =>
      prev.map((sl) => (sl.id === slotId ? { ...sl, ...patch } : sl))
    );
  };

  const handleRemoveNewSlot = (slotId: string) => {
    setNewSelectedExercises((prev) => prev.filter((sl) => sl.id !== slotId));
  };

  const handleUpdateRosterInModal = (
    athleteId: string,
    patch: Partial<AthleteSessionLog>
  ) => {
    setNewRosterSelection((prev) =>
      prev.map((row) => (row.athleteId === athleteId ? { ...row, ...patch } : row))
    );
  };

  const modalFilteredExercises = useMemo(() => {
    const q = newExSearch.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (newExBlockFilter !== 'Todos' && ex.blockType !== newExBlockFilter) return false;
      if (!q) return true;
      return `${ex.name} ${ex.code} ${ex.muscleGroup} ${ex.blockType} ${ex.discipline}`
        .toLowerCase()
        .includes(q);
    });
  }, [exercises, newExSearch, newExBlockFilter]);

  const modalExercisesTotalMin = useMemo(
    () => newSelectedExercises.reduce((acc, s) => acc + Math.max(0, s.durationMin), 0),
    [newSelectedExercises]
  );

  const modalEstimatedLoadAu = useMemo(
    () => Math.max(10, newDuration) * Math.min(10, Math.max(1, newRpe)),
    [newDuration, newRpe]
  );

  const modalLoadBadge = useMemo(
    () => classifyTrainingLoad(modalEstimatedLoadAu),
    [modalEstimatedLoadAu]
  );

  const handleCreateNewTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const cat =
      categoriesSnap.categories.find((c) => c.id === newCategoryId) ||
      categoriesSnap.categories[0];
    const micro =
      planningStore.microcycles.find((m) => m.id === newMicroId) ||
      planningStore.microcycles[0];
    const disc = cat
      ? registry.allDisciplines.find((d) => d.id === cat.disciplineId)
      : undefined;

    const safeDur = Math.max(15, newDuration);
    const safeRpe = Math.min(10, Math.max(1, newRpe));
    const loadAu = safeDur * safeRpe;

    const weekDayOffset: Record<WeekDayShort, number> = {
      Lun: 0,
      Mar: 1,
      Mié: 2,
      Jue: 3,
      Vie: 4,
      Sáb: 5,
      Dom: 6,
    };

    const occurrences: Array<{ dateISO: string; dayLabel: WeekDayShort }> = [];
    if (newRepeatMode === 'weekly') {
      const count = Math.min(6, Math.max(2, newRepeatWeeks));
      for (let i = 0; i < count; i += 1) {
        const dISO = addDaysISO(newDateISO, i * 7);
        occurrences.push({ dateISO: dISO, dayLabel: deriveWeekDayFromISO(dISO) });
      }
    } else if (newRepeatMode === 'category_days' && cat && cat.days.length > 0) {
      const baseDayIdx = weekDayOffset[deriveWeekDayFromISO(newDateISO)] ?? 0;
      cat.days.forEach((dLabel) => {
        const diff = (weekDayOffset[dLabel] ?? 0) - baseDayIdx;
        const dISO = addDaysISO(newDateISO, diff >= 0 ? diff : diff + 7);
        occurrences.push({ dateISO: dISO, dayLabel: dLabel });
      });
      occurrences.sort((a, b) => a.dateISO.localeCompare(b.dateISO));
    } else {
      occurrences.push({ dateISO: newDateISO, dayLabel: newDay });
    }

    const createdSessions: PlannedSession[] = [];
    const createdLabWorkouts: DailyWorkoutLab[] = [];
    const baseStamp = Date.now();
    const exSummary = newSelectedExercises
      .map((ex) => `${ex.exerciseName} (${ex.setsReps})`)
      .join(' · ');

    const currentLabStore = loadTrainingLabStore(
      activeInstitution.id,
      activeInstitution.name,
      planningStore.sessions,
      defaultParticipants,
      exercises
    );

    const [rawStartTime, rawEndTime] = (newTime || '09:00 - 10:30')
      .split('-')
      .map((s) => s.trim());
    const startTime = /^\d{2}:\d{2}$/.test(rawStartTime) ? rawStartTime : '09:00';
    const endTime =
      rawEndTime && /^\d{2}:\d{2}$/.test(rawEndTime)
        ? rawEndTime
        : computeEndTimeFromStart(startTime, safeDur);

    for (let idx = 0; idx < occurrences.length; idx += 1) {
      const occ = occurrences[idx];
      const id = `ses_${baseStamp}_${idx}`;
      const clonedExercises: SessionExerciseSlot[] = newSelectedExercises.map((sl, sIdx) => ({
        ...sl,
        id: `slot_${baseStamp}_${idx}_${sIdx}`,
      }));

      const titleText =
        occurrences.length > 1 && newRepeatMode === 'weekly'
          ? `${newTitle.trim()} (Sem ${idx + 1})`
          : newTitle.trim();

      const created: PlannedSession = {
        id,
        microcycleId: micro?.id || 'micro_custom',
        macrocycleId: micro?.macrocycleId || planningStore.macrocycles[0]?.id || 'macro_1',
        categoryId: cat?.id || 'cat_custom',
        categoryName: cat?.name || 'Plantel General',
        dayLabel: occ.dayLabel,
        mdTag: newMdTag,
        dateISO: occ.dateISO,
        timeRange: newTime,
        venue: newVenue,
        title: titleText,
        objective: newObjective.trim() || 'Sesión planificada con ejercicios de biblioteca.',
        targetRpe: safeRpe,
        durationMin: safeDur,
        loadAu,
        status: newPublishCalendar ? 'Publicada en Entrenamientos' : 'Planificada',
        coachNotes:
          newCoachNotes.trim() ||
          `Diseñada en Entrenamientos (${clonedExercises.length} ejercicios vinculados).`,
        exercises: clonedExercises,
        modality: newModality,
        assignedCoaches: newCoaches.trim() || undefined,
        equipmentList: newEquipment.trim() || undefined,
      };

      if (newSessionMedia.length > 0) {
        saveEntityMedia(id, newSessionMedia);
      }

      if (newPublishCalendar) {
        const itemId = await createModuleItem({
          moduleId: 'entrenamientos',
          areaId: 'area_entrenamiento',
          title: `${created.categoryName} · ${created.title}`.slice(0, 180),
          subtitle: `${created.dayLabel} ${created.timeRange} · ${created.venue}${
            exSummary ? ` · ${exSummary}` : ''
          }`.slice(0, 240),
          category: created.mdTag.slice(0, 80),
          status: 'Programado',
          metricValue: `${created.durationMin} min · RPE ${created.targetRpe} (${created.loadAu} AU)`.slice(0, 64),
          dateStr: created.dateISO,
          mediaAttachments: newSessionMedia,
        });
        created.syncedModuleItemId = itemId;
      }

      if (newReserveFacility) {
        await createModuleItem({
          moduleId: 'turnos',
          areaId: 'area_operaciones',
          title: `Reserva Entreno: ${created.venue} (${created.categoryName})`.slice(0, 180),
          subtitle: `${created.timeRange} · ${created.title}`.slice(0, 240),
          category: 'Espacio Deportivo',
          status: 'Confirmado',
          metricValue: `${created.durationMin} min`.slice(0, 64),
          dateStr: created.dateISO,
        });
      }

      // Build hydrated DailyWorkoutLab synchronized with Planning Session
      const baseLab = buildBlankDailyWorkout({
        institutionId: activeInstitution.id,
        institutionName: activeInstitution.name,
        categoryId: created.categoryId,
        categoryName: created.categoryName,
        headCoach: newCoaches.trim() || cat?.headCoach || user?.displayName || 'Entrenador Principal',
        fitnessCoach: cat?.fitnessCoach || 'Preparador Físico',
        venue: created.venue,
        existingCount: currentLabStore.workouts.length + idx,
        participants:
          newRosterSelection.length > 0
            ? newRosterSelection.map((r) => ({ ...r, rpe: safeRpe }))
            : defaultParticipants,
      });

      // Group selected exercises into clean Lab blocks
      const uniqueBlockTypes = Array.from(
        new Set(clonedExercises.map((sl) => sl.blockType))
      );
      const labBlocks: LabWorkoutBlock[] =
        uniqueBlockTypes.length > 0
          ? uniqueBlockTypes.map((bt, bIdx) => {
              const exInBlk = clonedExercises.filter((sl) => sl.blockType === bt);
              const blkDur = Math.max(
                10,
                exInBlk.reduce((sum, sl) => sum + (sl.durationMin || 10), 0)
              );
              return {
                id: `${id}_blk_${bIdx}`,
                name: bt,
                color: BLOCK_COLOR_BY_TYPE[bt] || '#C83246',
                order: bIdx,
                durationMin: blkDur,
                description: `Bloque metodológico · ${bt}`,
                objective: created.objective,
                intensityLabel: safeRpe >= 8 ? 'Alta' : safeRpe >= 5 ? 'Media' : 'Baja',
                isCollapsed: false,
                groupMode: 'normal',
              };
            })
          : baseLab.blocks;

      const labSlots: LabWorkoutExercise[] = clonedExercises.map((sl, sIdx) => {
        const blk =
          labBlocks.find((b) => b.name === sl.blockType) || labBlocks[0];
        const catItem = exercises.find((item) => item.id === sl.exerciseId);
        if (catItem) {
          const adaptive = buildAdaptiveExerciseSlotForBlock(
            catItem,
            blk.id,
            sIdx,
            created.objective
          );
          return {
            ...adaptive,
            id: sl.id,
            setsReps: sl.setsReps || adaptive.setsReps,
            reps: sl.setsReps || adaptive.reps,
            durationMin: sl.durationMin || adaptive.durationMin,
            intensityRpe: sl.intensityRpe || adaptive.intensityRpe,
            notes: sl.notes || adaptive.notes,
          };
        }
        return {
          ...sl,
          blockId: blk.id,
          order: sIdx,
          exerciseType: 'Técnico-Táctico',
        };
      });

      const autoMaterials = buildDefaultMaterialsFromWorkout(
        labBlocks,
        labSlots,
        exercises,
        baseLab.participantCount,
        baseLab.groups.length
      );
      const customEquipItems = newEquipment
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .filter((n) => !autoMaterials.some((m) => m.name.toLowerCase() === n.toLowerCase()))
        .map((n, mIdx) => ({
          id: `${id}_mat_eq_${mIdx}`,
          name: n,
          quantity: 1,
          unit: 'set',
          autoCalculated: false,
          ready: false,
        }));

      const labWorkout: DailyWorkoutLab = {
        ...baseLab,
        id,
        title: created.title,
        sportId: disc?.id || cat?.disciplineId,
        sport: disc?.name || baseLab.sport,
        division: cat?.division || cat?.birthYear || baseLab.division,
        dateISO: created.dateISO,
        dayLabel: created.dayLabel,
        mdTag: created.mdTag,
        startTime,
        endTime,
        estimatedDurationMin: safeDur,
        venue: created.venue,
        mainObjective: created.objective,
        targetRpe: safeRpe,
        loadAu,
        modality: created.modality || newModality,
        generalObservations: created.coachNotes,
        microcycleId: created.microcycleId,
        macrocycleId: created.macrocycleId,
        linkedPlanSessionId: created.id,
        syncedModuleItemId: created.syncedModuleItemId,
        status: newPublishCalendar ? 'Programado' : 'En preparación',
        blocks: labBlocks,
        exercises: labSlots,
        materials: [...autoMaterials, ...customEquipItems],
        categoryBindings: cat
          ? [{ sportId: disc?.id || cat.disciplineId, categoryId: cat.id }]
          : baseLab.categoryBindings,
      };

      createdSessions.push(created);
      createdLabWorkouts.push(labWorkout);
      syncWorkoutLabToFirestore(activeInstitution.id, labWorkout).catch(() => undefined);
    }

    const nextLabStore: TrainingLabStore = {
      ...currentLabStore,
      workouts: [...createdLabWorkouts, ...currentLabStore.workouts],
    };
    saveTrainingLabStore(activeInstitution.id, nextLabStore);
    setLabStore(nextLabStore);

    persistPlanning((prev) => ({
      ...prev,
      sessions: [...createdSessions, ...prev.sessions],
    }));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-training-lab-updated'));
    }

    const primaryCreated = createdSessions[0];
    setNewTitle('');
    setNewObjective('');
    setNewCoachNotes('');
    setNewEquipment('');
    setNewSelectedExercises([]);
    setNewSessionMedia([]);
    setNewRepeatMode('single');
    setCreateModalOpen(false);
    openLabView('builder', primaryCreated.id);

    if (newNotifyStaff) {
      addNotification({
        title:
          createdSessions.length > 1
            ? `${createdSessions.length} Entrenamientos Programados`
            : 'Nuevo Entrenamiento Creado',
        body: `${primaryCreated.title} (${primaryCreated.categoryName}) · ${primaryCreated.venue} · ${primaryCreated.exercises.length} ejercicios · ${loadAu} AU.`,
        level: loadAu >= 650 || safeRpe >= 9 ? 'warning' : 'info',
        moduleId: 'entrenamientos',
      });
    }

    logAudit(
      'Entrenamiento Creado',
      `${primaryCreated.title} (${primaryCreated.categoryName}) · ${createdSessions.length} sesión(es) · ${primaryCreated.exercises.length} ejercicios`,
      'entrenamientos'
    );
    showToast(
      createdSessions.length > 1
        ? `${createdSessions.length} entrenamientos creados en Training Lab y Planificación.`
        : `Entrenamiento "${primaryCreated.title}" creado y abierto en Constructor Pro.`
    );

    if (newOpenQrAfter) {
      openSmartQR({
        code: `SPORTPRO-ENT:${primaryCreated.id}`,
        type: 'attendance',
        institutionId: activeInstitution.id,
        targetId: primaryCreated.id,
        title: `Check-In Entrenamiento · ${primaryCreated.categoryName}`,
        subtitle: `${primaryCreated.title} · ${primaryCreated.dateISO} ${primaryCreated.timeRange}`,
        metadata: {
          Cancha: primaryCreated.venue,
          Duracion: `${primaryCreated.durationMin} min`,
          CargaAU: String(primaryCreated.loadAu),
        },
      });
    }
  };

  // Surfaces
  const cardSurface = isDark
    ? 'bg-[#121722] border-white/[0.08] text-white shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50/90 border-slate-200/80 text-slate-800';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-white placeholder:text-slate-500 focus:border-rose-500 focus:outline-none'
    : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const tooltipStyle = isDark
    ? {
        backgroundColor: '#121722',
        borderColor: '#C83246',
        borderRadius: '12px',
        color: '#F8FAFC',
        fontSize: '12px',
      }
    : {
        backgroundColor: '#FFFFFF',
        borderColor: '#CBD5E1',
        borderRadius: '12px',
        color: '#0F172A',
        fontSize: '12px',
      };
  const gridStroke = isDark ? '#334155' : '#E2E8F0';
  const axisStroke = isDark ? '#94A3B8' : '#64748B';

  void mediaRevision;

  const isLabOrFieldTab = activeTab === 'lab' || activeTab === 'campo' || activeTab === 'resumen' || activeTab === 'entrenamientos' || activeTab === 'calendario' || activeTab === 'plantillas' || activeTab === 'asistencia' || activeTab === 'historial' || activeTab === 'configuracion';
  const isAnalyticsTab = activeTab === 'analitica' || activeTab === 'informes' || activeTab === 'seguimiento';

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div
        className={`rounded-2xl border p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${cardSurface}`}
      >
        <div className="space-y-1 min-w-0">
          <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
            <span className="font-semibold text-rose-500">Entrenamiento y Táctica</span>
            <span aria-hidden="true">·</span>
            <span>{activeInstitution.name}</span>
            <span aria-hidden="true">·</span>
            <span>Diseño Pro, Campo Vivo, Multimedia y Carga ACWR</span>
          </div>
          <h1 className="text-2xl font-display font-extrabold tracking-tight flex items-center gap-2.5">
            <Dumbbell className="w-6 h-6 text-rose-500 shrink-0" />
            <span>Entrenamientos y Ejecución de Campo</span>
            <HelpInfoButton helpId="entrenamientos" label="Entrenamientos y Ejecución de Campo" size="sm" />
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => exportTrainingsCSV(planningStore.sessions)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:border-rose-500/50 transition-colors ${cardSurface}`}
              title="Exportar sesiones a CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <HelpInfoButton helpId="entrenamientos.btn_csv" label="Exportar CSV" size="xs" />
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                printUniversalDocument(
                  {
                    fileBaseName: `entrenamientos_${activeInstitution.code}`,
                    title: 'Sesiones de Entrenamiento',
                    subtitle: `${activeInstitution.name} · ${planningStore.sessions.length} sesiones registradas`,
                    institutionName: activeInstitution.name,
                    institutionInitials: activeInstitution.crestInitials,
                    institutionPrimaryColor: activeInstitution.primaryColor,
                    institutionLogoUrl: activeInstitution.logoUrl,
                    metadata: [
                      { label: 'Institución', value: activeInstitution.name },
                      { label: 'Sesiones', value: String(planningStore.sessions.length) },
                    ],
                    kpis: [
                      { label: 'Total sesiones', value: String(planningStore.sessions.length) },
                      {
                        label: 'Ejercicios cargados',
                        value: String(
                          planningStore.sessions.reduce((acc, s) => acc + s.exercises.length, 0)
                        ),
                      },
                      {
                        label: 'Minutos totales',
                        value: `${planningStore.sessions.reduce((acc, s) => acc + (s.durationMin || 0), 0)} min`,
                      },
                    ],
                    columns: [
                      { key: 'dateISO', label: 'Fecha', width: 14 },
                      { key: 'title', label: 'Sesión', width: 28 },
                      { key: 'category', label: 'Categoría', width: 18 },
                      { key: 'objective', label: 'Objetivo', width: 32 },
                      { key: 'durationMin', label: 'Min', width: 8 },
                      { key: 'targetRpe', label: 'RPE', width: 8 },
                      { key: 'status', label: 'Estado', width: 18 },
                    ],
                    rows: planningStore.sessions.map((s) => ({
                      dateISO: s.dateISO,
                      title: s.title,
                      category: s.categoryName || '-',
                      objective: s.objective || '-',
                      durationMin: s.durationMin,
                      targetRpe: s.targetRpe,
                      status: s.status,
                    })),
                    blankRowCount: 16,
                    signatureLabels: ['Director Técnico', 'Preparador Físico', 'Fecha y Sello'],
                  },
                  { orientation: 'landscape', includeChecklist: false, includeSignatures: true }
                )
              }
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:border-rose-500/50 transition-colors ${cardSurface}`}
              title="Imprimir"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>
            <HelpInfoButton helpId="entrenamientos.btn_imprimir" label="Imprimir" size="xs" />
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigateTo('planificaciones')}
              className="px-3 py-2 rounded-xl border border-sky-500/40 text-sky-500 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:bg-sky-500/10"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Planificaciones</span>
            </button>
            <HelpInfoButton helpId="entrenamientos.btn_planificaciones" label="Ir a Planificaciones" size="xs" />
          </div>

          <button
            type="button"
            onClick={() => {
              setSportToolTab('ramp');
              setSportToolOpen(true);
            }}
            className="px-3 py-2 rounded-xl border border-amber-500/40 text-amber-500 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:bg-amber-500/10"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Herramientas Pro</span>
          </button>

          {canEditExercises && (
            <>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={openCreateTrainingModal}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:border-rose-500/50 transition-colors ${cardSurface}`}
                >
                  <Plus className="w-3.5 h-3.5 text-rose-500" />
                  <span>Sesión Rápida</span>
                </button>
                <HelpInfoButton helpId="entrenamientos.btn_sesion_rapida" label="Sesión Rápida" size="xs" />
              </div>

              <BulkImportButton
                moduleId="ejercicios_planificaciones"
                variant="light"
              />

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('lab');
                    setLabNewBlankTrigger((v) => v + 1);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nuevo Entrenamiento</span>
                </button>
                <HelpInfoButton helpId="entrenamientos.btn_nuevo" label="Nuevo Entrenamiento" size="xs" />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-500 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toastMsg}
          </span>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            className="p-1 rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Sesiones Programadas"
          value={kpis.total}
          secondaryValue={`${kpis.completed} finalizadas`}
          subtitle={`${kpis.published} publicadas en Calendario`}
          subtitleAccent
          accentColor="#C83246"
          visualKey="sesiones entrenamiento"
          indexSeed={0}
          icon={<Calendar className="w-3.5 h-3.5" />}
          onClick={() => openLabView('home')}
          showArrowButton
          helpId="entrenamientos.kpi_sesiones"
        />
        <NeonKpiCard
          label="Carga Media por Sesión"
          value={`${kpis.avgLoad.toLocaleString('es-AR')} AU`}
          subtitle={`ACWR actual ${analyticsData.acwrRatio} · ${analyticsData.avgCompliancePct}% cumpl.`}
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="volumen carga velocidad"
          indexSeed={1}
          icon={<Activity className="w-3.5 h-3.5" />}
          onClick={() => setActiveTab('analitica')}
          showArrowButton
          helpId="entrenamientos.kpi_carga"
        />
        <NeonKpiCard
          label="Ejecución & Asistencia"
          value={`${kpis.attendancePct}%`}
          subtitle="Cabina de campo, series y sRPE vivo"
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="asistencia campo"
          indexSeed={2}
          icon={<Users className="w-3.5 h-3.5" />}
          onClick={() => openLabView('field', labStore.workouts[0]?.id || null)}
          showArrowButton
          helpId="entrenamientos.kpi_ejecucion"
        />
        <NeonKpiCard
          label="Ejercicios & Multimedia"
          value={kpis.exercisesCount}
          secondaryValue={`${kpis.exercisesWithMediaCount} con GIF/Video/Foto`}
          subtitle="Biblioteca compartida e interactiva"
          subtitleAccent
          accentColor="#C96846"
          visualKey="ejercicios gym fuerza"
          indexSeed={3}
          icon={<Dumbbell className="w-3.5 h-3.5" />}
          onClick={() => setActiveTab('biblioteca')}
          showArrowButton
          helpId="entrenamientos.kpi_ejercicios"
        />
      </div>

      {/* Unified 12-Section Menu Navigation */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 p-2 rounded-2xl border ${cardSurface}`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['resumen', '1. Resumen general', Wand2, 'entrenamientos.tab_resumen', false],
              ['entrenamientos', '2. Entrenamientos', Calendar, 'entrenamientos.tab_entrenamientos', false],
              ['crear', '3. Crear entrenamiento', Plus, 'entrenamientos.tab_crear', false],
              ['calendario', '4. Calendario', Calendar, 'entrenamientos.tab_calendario', false],
              ['campo', '5. Ejecución de campo', Play, 'entrenamientos.tab_campo', false],
              ['biblioteca', '6. Ejercicios y actividades', Dumbbell, 'entrenamientos.tab_biblioteca', false],
              ['plantillas', '7. Plantillas', Copy, 'entrenamientos.tab_plantillas', false],
              ['asistencia', '8. Asistencia y participación', UserCheck, 'entrenamientos.tab_asistencia', false],
              ['seguimiento', '9. Seguimiento y evaluación', Activity, 'entrenamientos.tab_seguimiento', false],
              ['informes', '10. Informes y estadísticas', BarChart3, 'entrenamientos.tab_informes', false],
              ['historial', '11. Historial', Clock, 'entrenamientos.tab_historial', false],
              ['configuracion', '12. Configuración', Wrench, 'entrenamientos.tab_configuracion', false],
            ] as const
          ).map(([tabId, label, Icon, helpId, isWarn]) => {
            const active = activeTab === tabId;
            return (
              <div key={tabId} className="inline-flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (tabId === 'crear') {
                      openCreateTrainingModal();
                    } else if (tabId === 'campo') {
                      openLabView('field', labStore.workouts[0]?.id || null);
                    } else if (tabId === 'resumen' || tabId === 'entrenamientos' || tabId === 'calendario' || tabId === 'plantillas' || tabId === 'asistencia' || tabId === 'seguimiento' || tabId === 'historial' || tabId === 'configuracion') {
                      setActiveTab(tabId as TrainingsTab);
                    } else {
                      setActiveTab(tabId as TrainingsTab);
                    }
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-rose-600 text-white shadow-sm'
                      : isDark
                      ? 'text-slate-300 hover:bg-[#182032]'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
                <HelpInfoButton helpId={helpId} label={label} isMandatoryWarning={isWarn} size="xs" />
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pr-1">
          {activeTab === 'campo' && labStore.workouts.length > 0 && (
            <select
              value={externalLabViewReq?.workoutId || labWorkoutToOpen || labStore.workouts[0]?.id || ''}
              onChange={(e) => openLabView('field', e.target.value)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold max-w-[260px] ${inputSurface}`}
            >
              {labStore.workouts.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.dateISO} · {w.teamName} · {w.title || w.code}
                </option>
              ))}
            </select>
          )}
          {canEditExercises && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateExercise}
                className="px-3 py-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 hover:bg-rose-500/15 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" />
                <span>+ Ejercicio Multimedia</span>
              </button>
              <HelpInfoButton helpId="entrenamientos.btn_ejercicio_multimedia" label="Ejercicio Multimedia" size="xs" />
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED TRAINING LAB & FIELD EXECUTION WORKSPACE */}
      {isLabOrFieldTab && (
        <TrainingLabWorkspace
          planningStore={planningStore}
          exercises={exercises}
          onExercisesUpdated={(next) => setExercises(next)}
          onPlanningStoreUpdated={(next) => setPlanningStore(next)}
          initialWorkoutIdToOpen={labWorkoutToOpen}
          initialOpenNewBlankTrigger={labNewBlankTrigger}
          initialOpenLiveTrigger={labLiveTrigger}
          externalViewRequest={externalLabViewReq}
        />
      )}

      {/* TAB: BIBLIOTECA DE EJERCICIOS MULTIMEDIA */}
      {activeTab === 'biblioteca' && (
        <div className="space-y-4 text-xs">
          <div className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exSearch}
                  onChange={(e) => setExSearch(e.target.value)}
                  placeholder="Buscar ejercicio por nombre, código, músculo o disciplina..."
                  className={`w-full pl-9 pr-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <select
                value={exBlockFilter}
                onChange={(e) =>
                  setExBlockFilter(e.target.value as 'Todos' | ExerciseBlockType)
                }
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                <option value="Todos">Todos los bloques</option>
                {EXERCISE_BLOCK_TYPES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                value={exMediaFilter}
                onChange={(e) => setExMediaFilter(e.target.value as MediaFilterKind)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                <option value="all">Toda la multimedia</option>
                <option value="with_media">Con Demo Multimedia</option>
                <option value="video">Solo con Video</option>
                <option value="gif">Solo con GIF</option>
                <option value="image">Solo con Imagen</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCategoryWindowTarget({
                    kind: 'scope',
                    scope: 'all',
                    title: 'Todos los Ejercicios Completos',
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Ver Todos Completos ({exercises.length})</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('ejercicios')}
                className={`px-3 py-2 rounded-xl border font-medium cursor-pointer whitespace-nowrap shrink-0 ${subSurface}`}
              >
                Biblioteca Pro
              </button>
              {canEditExercises && (
                <button
                  type="button"
                  onClick={openCreateExercise}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear Ejercicio Multimedia</span>
                </button>
              )}
            </div>
          </div>

          {/* Clickable Categories & Blocks */}
          <div className={`rounded-2xl border p-4 space-y-3.5 ${cardSurface}`}>
            <CrimsonSectionBanner
              title="Entrar a Categoría con Ejercicios Completos"
              subtitle="Tocá cualquier bloque técnico o categoría del club para abrir la vista completa o filtrar por disciplina."
              icon={<Dumbbell className="h-4 w-4" />}
              helpId="entrenamientos"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {EXERCISE_BLOCK_TYPES.map((blk, blkIdx) => {
                const cnt = exercises.filter((e) => e.blockType === blk).length;
                const visual = resolveSportCardVisual(blk, undefined, blkIdx);
                return (
                  <NeonArenaCard
                    key={blk}
                    compact
                    eyebrow="BLOQUE TÉCNICO"
                    title={blk}
                    subtitle={`${cnt} ejercicio(s) disponibles`}
                    accentColor={visual.accentHex}
                    imageUrl={visual.imageUrl}
                    onClick={() =>
                      setCategoryWindowTarget({
                        kind: 'exercise_block',
                        categoryName: blk,
                        description: `${cnt} ejercicio(s) en este bloque técnico`,
                      })
                    }
                  />
                );
              })}
            </div>
            {registry.categories.length > 0 && (
              <div
                className={`flex flex-wrap gap-1.5 pt-2 border-t ${
                  isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
                }`}
              >
                {registry.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setCategoryWindowTarget({
                        kind: 'institutional_category',
                        categoryId: cat.id,
                        sportId: cat.disciplineId,
                      })
                    }
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold hover:border-rose-500 cursor-pointer transition-colors ${subSurface}`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Multimedia Exercise Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredExercises.map((ex, exIdx) => {
              const mediaSummary = resolveExerciseMediaSummary(
                ex,
                mediaAssets,
                resolvedMediaUrls
              );
              const coverItem = mediaSummary.primaryPreview || mediaSummary.referenceFallback;
              const embedInfo =
                coverItem.kind === 'video' ? getEmbedVideoInfo(coverItem.url) : null;
              const visual = resolveSportCardVisual(
                `${ex.discipline} ${ex.blockType}`,
                undefined,
                exIdx
              );
              const coverSrc =
                embedInfo?.thumbnailUrl ||
                (coverItem.kind !== 'video' ? coverItem.url : visual.imageUrl);

              return (
                <div
                  key={ex.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all hover:border-rose-500/50 ${cardSurface}`}
                >
                  {/* Visual Media Cover */}
                  <div>
                    <div className="relative h-44 w-full bg-slate-950 overflow-hidden group">
                      {coverItem.kind === 'video' && !embedInfo ? (
                        <video
                          src={coverItem.url}
                          muted
                          loop
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={coverSrc}
                          alt={ex.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                      {/* Media Badges */}
                      <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1">
                        {mediaSummary.hasGif && (
                          <span className="rounded-md bg-emerald-600/90 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            GIF
                          </span>
                        )}
                        {mediaSummary.hasVideo && (
                          <span className="rounded-md bg-rose-600/90 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            VIDEO
                          </span>
                        )}
                        {mediaSummary.hasImage && (
                          <span className="rounded-md bg-sky-600/90 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            FOTO
                          </span>
                        )}
                        {mediaSummary.hasPdf && (
                          <span className="rounded-md bg-amber-600/90 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            PDF
                          </span>
                        )}
                        {!mediaSummary.hasCustomMedia && (
                          <span className="rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                            Referencia
                          </span>
                        )}
                      </div>

                      {/* Top Right Actions */}
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                        {mediaSummary.items.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxState({
                                title: ex.name,
                                subtitle: `${ex.code} · ${ex.discipline}`,
                                items: mediaSummary.items,
                                index: 0,
                              })
                            }
                            className="rounded-lg bg-black/70 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-600 flex items-center gap-1 cursor-pointer"
                            title="Ver Demo Multimedia en Pantalla Completa"
                          >
                            <Maximize2 className="w-3 h-3" />
                            <span>Demo ({mediaSummary.items.length})</span>
                          </button>
                        )}
                        {canEditExercises && (
                          <button
                            type="button"
                            onClick={() => openEditExercise(ex)}
                            className="rounded-lg bg-black/70 p-1.5 text-white hover:bg-rose-600 cursor-pointer"
                            title="Editar ejercicio y multimedia"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Title overlay */}
                      <div className="absolute bottom-2.5 left-3 right-3 text-white">
                        <p className="font-mono text-[10px] font-bold text-rose-400 truncate">
                          {ex.code} · {ex.blockType}
                        </p>
                        <h3 className="font-display text-sm font-extrabold truncate">
                          {ex.name}
                        </h3>
                      </div>
                    </div>

                    <div className="p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className={mutedText}>
                          {ex.discipline} · {ex.muscleGroup}
                        </span>
                        <span className="font-mono font-bold text-rose-500">
                          {ex.targetMetric} · {ex.defaultDurationMin}m · RPE {ex.defaultRpe}
                        </span>
                      </div>
                      <p className={`text-[11px] line-clamp-2 ${mutedText}`}>
                        {ex.instructions}
                      </p>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  {canEditExercises && (
                    <div
                      className={`px-3.5 py-2.5 border-t flex items-center justify-between gap-2 ${
                        isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openEditExercise(ex)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:border-rose-500 ${subSurface}`}
                      >
                        <ImageIcon className="w-3 h-3 text-sky-400" />
                        <span>Editar / Media</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddExerciseToLabSession(ex)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        + Usar en Sesión Lab
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: ANALÍTICA, INFORMES & SEGUIMIENTO DE CARGA & ACWR */}
      {isAnalyticsTab && (
        <div className="space-y-4 text-xs">
          {/* Analytics Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>
                Carga Planificada vs Real
              </p>
              <p className="mt-1 font-mono text-xl font-black tabular-nums">
                {analyticsData.totalActualAu.toLocaleString('es-AR')}{' '}
                <span className={`text-xs font-normal ${mutedText}`}>
                  / {analyticsData.totalPlannedAu.toLocaleString('es-AR')} AU
                </span>
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>
                Cumplimiento de Bloques
              </p>
              <p className="mt-1 font-mono text-xl font-black tabular-nums text-emerald-500">
                {analyticsData.avgCompliancePct}%
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>
                RPE Promedio Real
              </p>
              <p className="mt-1 font-mono text-xl font-black tabular-nums text-sky-500">
                {analyticsData.avgRealRpe} / 10
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>
                Ratio ACWR (Aguda : Crónica)
              </p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="font-mono text-xl font-black tabular-nums">
                  {analyticsData.acwrRatio}
                </p>
                <span
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                    analyticsData.acwrRatio > 1.35
                      ? 'bg-rose-500/15 text-rose-500'
                      : analyticsData.acwrRatio < 0.8
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-emerald-500/15 text-emerald-500'
                  }`}
                >
                  {analyticsData.acwrRatio > 1.35
                    ? 'Alerta Sobrecarga'
                    : analyticsData.acwrRatio < 0.8
                    ? 'Subcarga'
                    : 'Zona Óptima'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
              <h3 className="font-display text-sm font-bold">
                Carga Planificada vs Carga Real (AU) por Sesión
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsData.sessionComparisons}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} opacity={0.5} />
                    <XAxis dataKey="name" stroke={axisStroke} fontSize={11} />
                    <YAxis stroke={axisStroke} fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      dataKey="cargaPlanAU"
                      name="Planificada (AU)"
                      fill="#C83246"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="cargaRealAU"
                      name="Real Ejecutada (AU)"
                      fill="#3B7DDD"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
              <h3 className="font-display text-sm font-bold">
                Minutos Totales por Bloque de Entrenamiento
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsData.blockBreakdownChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} opacity={0.5} />
                    <XAxis dataKey="block" stroke={axisStroke} fontSize={11} />
                    <YAxis stroke={axisStroke} fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="minutos" name="Minutos" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
            <h3 className="font-display text-sm font-bold">
              Tendencia de Cumplimiento (%) y Asistencia (%)
            </h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analyticsData.sessionComparisons}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} opacity={0.5} />
                  <XAxis dataKey="name" stroke={axisStroke} fontSize={11} />
                  <YAxis domain={[0, 100]} stroke={axisStroke} fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line
                    type="monotone"
                    dataKey="cumplimientoPct"
                    name="Cumplimiento Ejercicios (%)"
                    stroke="#C83246"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="asistenciaPct"
                    name="Asistencia (%)"
                    stroke="#2E8B6D"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sessions Evaluation Quick Table */}
          <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
            <div className="px-4 py-3 border-b border-inherit flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">
                Resumen de Sesiones y Control Post-Entreno
              </h3>
              <span className={mutedText}>{analyticsData.sessionComparisons.length} sesiones</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'} ${subSurface}`}>
                    <th className="py-2.5 px-3">Fecha / Sesión</th>
                    <th className="py-2.5 px-3">Plantel</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3 text-right">Plan (AU)</th>
                    <th className="py-2.5 px-3 text-right">Real (AU)</th>
                    <th className="py-2.5 px-3 text-right">Asistencia</th>
                    <th className="py-2.5 px-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className={`divide-y tabular-nums ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200/70'}`}>
                  {analyticsData.sessionComparisons.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 px-3">
                        <p className="font-semibold">{row.fullTitle}</p>
                        <p className={`text-[10px] font-mono ${mutedText}`}>
                          {row.dateISO} · {row.name}
                        </p>
                      </td>
                      <td className="py-2.5 px-3">{row.teamName}</td>
                      <td className="py-2.5 px-3">
                        <span className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-500">
                          {row.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{row.cargaPlanAU}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-sky-500">
                        {row.cargaRealAU}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{row.asistenciaPct}%</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openLabView('execution', row.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Post-Entreno
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'evaluacion_ax03' && (
        <Stage3CapabilityWorkbench
          defaultCategoryIds={['3.1', '3.7']}
          showAuditMatrix={false}
          title="Preparación Semanal & Evaluación del Entrenamiento"
          subtitle="Tiempo útil real, desvío plan vs real, aprovechamiento de espacios, encuestas post-sesión, impacto del clima, materiales faltantes e informe de cierre semanal."
        />
      )}

      {activeTab === 'pf_ax04' && (
        <Stage4CapabilityWorkbench
          defaultCategoryIds={['4.1', '4.2', '4.3', '4.4', '4.5', '4.9']}
          showAuditMatrix={true}
          title="Preparación Física y Acondicionamiento"
          subtitle="Fuerza, metabólico, velocidad, pliometría, movilidad, control motor y monitoreo con envío directo de bloques al Training Lab."
        />
      )}

      {activeTab === 'pt_ax09' && (
        <Stage9CapabilityWorkbench
          defaultCategoryIds={['9.2', '9.3', '9.4', '9.7', '9.8']}
          showAuditMatrix={false}
          compactMode={true}
          title="Sesiones 1-a-1, Programas Personalizados, Sala y Remoto"
          subtitle="Comparador plan vs real en sesión individual, generador de rutinas en sala o casa, alternativas ante máquina ocupada y ajuste por fatiga."
        />
      )}

      {activeTab === 'estudio_ax10' && (
        <Stage10CapabilityWorkbench
          defaultCategoryIds={['10.1', '10.2', '10.3', '10.4', '10.5', '10.8']}
          showAuditMatrix={false}
          compactMode={true}
          title="Pilates, Yoga, Ciclismo Indoor, Circuitos Funcionales en Grupo y Ritmos"
          subtitle="Constructor de secuencias con resortes/respiración, bloques %FTP/RPM, rotación por estaciones con timer, bloques 8/32 y salas."
        />
      )}

      {activeTab === 'acuatico_ax14' && (
        <Stage14CapabilityWorkbench
          defaultCategoryIds={['14.3', '14.7']}
          showAuditMatrix={false}
          compactMode={true}
          title="Entrenamiento Acuático, Series Send-Off, SWOLF, Aquagym, Triatlón y Programas Especiales"
          subtitle="Constructor de series en pileta, patada y técnica, eficiencia SWOLF, Aquagym, adultos, movilidad no clínica y embarazo con apto obstétrico."
        />
      )}

      {activeTab === 'marcial_ax15' && (
        <Stage15CapabilityWorkbench
          defaultCategoryIds={['15.2', '15.3', '15.4']}
          showAuditMatrix={false}
          compactMode={true}
          title="Técnica Marcial, Combate Controlado y Preparación Física por Asaltos"
          subtitle="Guardias, desplazamientos, combinaciones, defensas, caídas/ukemi, sparring seguro con emparejamiento por peso/nivel y bloques específicos por asaltos."
        />
      )}

      {activeTab === 'wellness_ax17' && (
        <Stage17CapabilityWorkbench
          lockedCapabilityCodes={['AX-17-042', 'AX-17-074']}
          showAuditMatrix={false}
          compactMode={true}
          title="Estaciones de Movilidad Suave y Coordinación con Preparador Físico"
          subtitle="Secuencias regenerativas post-esfuerzo y sincronización no clínica de descarga con cargas en campo."
        />
      )}

      {activeTab === 'colonia_ax20' && (
        <Stage20CapabilityWorkbench
          lockedCapabilityCodes={['AX-20-012', 'AX-20-013', 'AX-20-014', 'AX-20-018', 'AX-20-020', 'AX-20-074', 'AX-20-078', 'AX-20-079']}
          showAuditMatrix={false}
          compactMode={true}
          title="Talleres, Juegos Cooperativos, Orientación, Bajo Impacto, No Rastro y Brújula"
          subtitle="Secuencias recreativas por edad, objetivos educativos, prácticas Sin Rastro y ejercicios con mapa y brújula."
        />
      )}

      {/* MODAL: NUEVO ENTRENAMIENTO RÁPIDO VINCULADO A TRAINING LAB */}
      {createModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCreateModalOpen(false)}
        >
          <form
            onSubmit={handleCreateNewTraining}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border p-6 space-y-5 text-xs shadow-2xl ${
              isDark
                ? 'border-white/[0.12] bg-[#121722] text-white'
                : 'border-slate-200/90 bg-white text-slate-900'
            }`}
          >
            {/* Header */}
            <div
              className={`flex items-start justify-between gap-4 border-b pb-3 ${
                isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
              }`}
            >
              <div className="space-y-0.5">
                <p className={`text-[11px] font-mono ${mutedText}`}>
                  Training Lab · Planificación · Calendario · Reserva · Asistencia QR
                </p>
                <h2 className="text-lg font-display font-extrabold tracking-tight">
                  Sesión Rápida &amp; Recurrencia Multi-Módulo
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Cerrar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Plantillas Rápidas y Clonación */}
            <div className={`rounded-xl border p-3.5 space-y-3 ${subSurface}`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Wand2 className="w-3.5 h-3.5 text-rose-500" />
                  <span>Plantillas Rápidas por Carga MD</span>
                </div>

                <div className="flex items-center gap-2">
                  <Copy className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <select
                    value={cloneSourceId}
                    onChange={(e) => handleCloneSessionIntoModal(e.target.value)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                  >
                    <option value="">Clonar de sesión existente...</option>
                    {planningStore.sessions.map((ses) => (
                      <option key={ses.id} value={ses.id}>
                        {ses.dateISO} · {ses.mdTag} · {ses.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TRAINING_QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className={`px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors hover:border-rose-500 whitespace-nowrap ${cardSurface}`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Datos Generales */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Título del Entrenamiento *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej: Bloque Fuerza Explosiva + Transiciones 8v8"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría Vinculada</label>
                <select
                  value={newCategoryId}
                  onChange={(e) => handleCategoryChangeInModal(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {categoriesSnap.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Microciclo Planificación</label>
                <select
                  value={newMicroId}
                  onChange={(e) => setNewMicroId(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {planningStore.microcycles.map((mc) => (
                    <option key={mc.id} value={mc.id}>
                      {mc.code} · {mc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Fecha</label>
                <input
                  type="date"
                  value={newDateISO}
                  onChange={(e) => handleDateChangeInModal(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Día / Etiqueta MD</label>
                <div className="flex gap-2">
                  <select
                    value={newDay}
                    onChange={(e) => setNewDay(e.target.value as WeekDayShort)}
                    className={`w-1/2 px-2 py-2 rounded-lg border ${inputSurface}`}
                  >
                    {WEEK_DAYS_SHORT.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newMdTag}
                    onChange={(e) => setNewMdTag(e.target.value as MatchDayTag)}
                    className={`w-1/2 px-2 py-2 rounded-lg border ${inputSurface}`}
                  >
                    {MATCH_DAY_TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Horario</label>
                <input
                  type="text"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Cancha / Sala</label>
                <input
                  type="text"
                  value={newVenue}
                  onChange={(e) => setNewVenue(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Modalidad / Entorno</label>
                <select
                  value={newModality}
                  onChange={(e) => setNewModality(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {TRAINING_MODALITIES.map((mod) => (
                    <option key={mod} value={mod}>
                      {mod}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Cuerpo Técnico Asignado</label>
                <input
                  type="text"
                  value={newCoaches}
                  onChange={(e) => setNewCoaches(e.target.value)}
                  placeholder="DT Principal · PF"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div className="flex gap-2">
                <div className="w-1/2">
                  <label className={`block mb-1 ${mutedText}`}>Minutos</label>
                  <input
                    type="number"
                    min={15}
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className={`w-full px-2.5 py-2 rounded-lg border font-mono ${inputSurface}`}
                  />
                </div>
                <div className="w-1/2">
                  <label className={`block mb-1 ${mutedText}`}>RPE (1-10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newRpe}
                    onChange={(e) => setNewRpe(Number(e.target.value))}
                    className={`w-full px-2.5 py-2 rounded-lg border font-mono ${inputSurface}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Carga Estimada en Vivo</label>
                <div
                  className={`px-3 py-2 rounded-lg border flex items-center justify-between font-mono tabular-nums ${subSurface}`}
                >
                  <span className="font-bold text-sm">{modalEstimatedLoadAu} AU</span>
                  <span className={`text-[11px] font-sans font-semibold ${modalLoadBadge.toneClass}`}>
                    {modalLoadBadge.label}
                  </span>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Objetivo Técnico-Físico</label>
                <input
                  type="text"
                  value={newObjective}
                  onChange={(e) => setNewObjective(e.target.value)}
                  placeholder="Principio táctico, objetivo condicional o preventivo..."
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className={mutedText}>Material y Equipamiento</label>
                  <button
                    type="button"
                    onClick={handleAutoFillEquipment}
                    className="text-[11px] text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Wrench className="w-3 h-3" />
                    <span>Autocompletar desde ejercicios</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={newEquipment}
                  onChange={(e) => setNewEquipment(e.target.value)}
                  placeholder="Conos, petos, balones, vallas, encoder VBT..."
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className={`block mb-1 ${mutedText}`}>
                  Consignas del Cuerpo Técnico (Notas para Campo y Plantel)
                </label>
                <textarea
                  rows={2}
                  value={newCoachNotes}
                  onChange={(e) => setNewCoachNotes(e.target.value)}
                  placeholder="Indicaciones clave, pausas, reglas de puntuación o cuidados médicos..."
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            {modalEstimatedLoadAu >= 650 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-[11px] text-amber-500 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Carga elevada ({modalEstimatedLoadAu} AU). Se recomienda monitoreo post-sesión con Ciencias del Deporte y control de ACWR.
                </span>
              </div>
            )}

            {/* 3. Selector + Editor Inline de Ejercicios de Biblioteca */}
            <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="font-semibold text-sm">
                    Biblioteca &amp; Dosificación de Bloques ({newSelectedExercises.length} ejercicios · {modalExercisesTotalMin} min)
                  </span>
                  {newSelectedExercises.length > 0 && modalExercisesTotalMin !== newDuration && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className={mutedText}>
                        La suma de ejercicios ({modalExercisesTotalMin}m) difiere de la sesión ({newDuration}m).
                      </span>
                      <button
                        type="button"
                        onClick={() => setNewDuration(Math.max(15, modalExercisesTotalMin))}
                        className="text-sky-400 font-semibold hover:underline cursor-pointer"
                      >
                        Ajustar sesión a {modalExercisesTotalMin}m
                      </button>
                    </div>
                  )}
                </div>

                {canEditExercises && (
                  <button
                    type="button"
                    onClick={openCreateExercise}
                    className="px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-500 font-semibold cursor-pointer flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>+ Crear Ejercicio con Foto/Video/GIF</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                <div className="lg:col-span-6 space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={newExSearch}
                        onChange={(e) => setNewExSearch(e.target.value)}
                        placeholder="Buscar por nombre, código o grupo..."
                        className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg border ${inputSurface}`}
                      />
                    </div>
                    <select
                      value={newExBlockFilter}
                      onChange={(e) =>
                        setNewExBlockFilter(e.target.value as 'Todos' | ExerciseBlockType)
                      }
                      className={`px-2 py-1.5 rounded-lg border ${inputSurface}`}
                    >
                      <option value="Todos">Todos</option>
                      {EXERCISE_BLOCK_TYPES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                    {modalFilteredExercises.length === 0 ? (
                      <p className={`p-4 text-center ${mutedText}`}>
                        Sin ejercicios para ese filtro.
                      </p>
                    ) : (
                      modalFilteredExercises.map((ex) => {
                        const picked = newSelectedExercises.some(
                          (s) => s.exerciseId === ex.id
                        );
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => handleToggleExerciseInNewModal(ex)}
                            className={`w-full text-left rounded-lg border p-2.5 flex items-center justify-between gap-2 cursor-pointer ${
                              picked
                                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                                : cardSurface
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{ex.name}</p>
                              <p className={`text-[10px] ${mutedText}`}>
                                {ex.code} · {ex.blockType} · {ex.targetMetric} ({ex.defaultDurationMin}m · RPE {ex.defaultRpe})
                              </p>
                            </div>
                            <span className="font-mono text-[11px] shrink-0">
                              {picked ? '✓ Quitar' : '+ Sumar'}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-semibold ${mutedText}`}>
                      Orden y Dosificación en la Sesión
                    </span>
                    {newSelectedExercises.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setNewSelectedExercises([])}
                        className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                      >
                        Vaciar lista
                      </button>
                    )}
                  </div>

                  {newSelectedExercises.length === 0 ? (
                    <div className={`rounded-lg border p-5 text-center ${cardSurface} ${mutedText}`}>
                      Elegí ejercicios desde la Biblioteca a la izquierda para armar la secuencia y dosificar series, minutos y RPE.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {newSelectedExercises.map((slot, idx) => (
                        <div
                          key={slot.id}
                          className={`rounded-lg border p-2.5 space-y-1.5 ${cardSurface}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className={`text-[10px] font-mono ${mutedText}`}>
                                #{idx + 1} · {slot.blockType}
                              </span>
                              <p className="font-semibold truncate">{slot.exerciseName}</p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveNewSlot(idx, -1)}
                                className={`p-1 rounded border cursor-pointer disabled:opacity-30 ${subSurface}`}
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === newSelectedExercises.length - 1}
                                onClick={() => handleMoveNewSlot(idx, 1)}
                                className={`p-1 rounded border cursor-pointer disabled:opacity-30 ${subSurface}`}
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveNewSlot(slot.id)}
                                className="p-1 rounded border text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-12 gap-1.5">
                            <input
                              type="text"
                              value={slot.setsReps}
                              onChange={(e) =>
                                handleUpdateNewSlot(slot.id, { setsReps: e.target.value })
                              }
                              placeholder="Series/Reps"
                              className={`col-span-6 px-2 py-1 rounded border text-[11px] ${inputSurface}`}
                            />
                            <input
                              type="number"
                              min={1}
                              value={slot.durationMin}
                              onChange={(e) =>
                                handleUpdateNewSlot(slot.id, {
                                  durationMin: Math.max(1, Number(e.target.value)),
                                })
                              }
                              className={`col-span-3 px-2 py-1 rounded border font-mono text-[11px] ${inputSurface}`}
                            />
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={slot.intensityRpe}
                              onChange={(e) =>
                                handleUpdateNewSlot(slot.id, {
                                  intensityRpe: Math.min(10, Math.max(1, Number(e.target.value))),
                                })
                              }
                              className={`col-span-3 px-2 py-1 rounded border font-mono text-[11px] ${inputSurface}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 4. Recurrencia Semanal & Pre-Convocatoria */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className={`rounded-xl border p-3.5 space-y-2.5 ${subSurface}`}>
                <div className="flex items-center gap-1.5 font-semibold">
                  <Repeat className="w-3.5 h-3.5 text-sky-400" />
                  <span>Recurrencia y Programación</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['single', 'Sesión única'],
                      ['weekly', 'Repetir semanas'],
                      ['category_days', 'Días de la categoría'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setNewRepeatMode(mode)}
                      className={`px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                        newRepeatMode === mode
                          ? 'bg-rose-600 text-white border-rose-600'
                          : cardSurface
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {newRepeatMode === 'weekly' && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className={mutedText}>Cantidad de semanas consecutivas:</span>
                    <select
                      value={newRepeatWeeks}
                      onChange={(e) => setNewRepeatWeeks(Number(e.target.value))}
                      className={`px-2.5 py-1 rounded-lg border font-mono ${inputSurface}`}
                    >
                      {[2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} semanas
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className={`rounded-xl border p-3.5 space-y-2.5 ${subSurface}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>
                      Pre-Convocatoria ({newRosterSelection.filter((r) => r.status === 'Presente').length} convocados ·{' '}
                      {newRosterSelection.filter((r) => r.status === 'Diferenciado').length} diferenciados)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRosterPanel((v) => !v)}
                    className="text-sky-400 font-semibold hover:underline cursor-pointer"
                  >
                    {showRosterPanel ? 'Ocultar lista' : 'Gestionar plantel'}
                  </button>
                </div>

                {showRosterPanel ? (
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {newRosterSelection.map((ath) => (
                      <div
                        key={ath.athleteId}
                        className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 ${cardSurface}`}
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{ath.athleteName}</p>
                          <p className={`text-[10px] truncate ${mutedText}`}>{ath.roleOrCat}</p>
                        </div>
                        <select
                          value={ath.status}
                          onChange={(e) =>
                            handleUpdateRosterInModal(ath.athleteId, {
                              status: e.target.value as AthleteSessionStatus,
                            })
                          }
                          className={`px-2 py-1 rounded border text-[11px] ${inputSurface}`}
                        >
                          <option value="Presente">Convocado</option>
                          <option value="Diferenciado">Diferenciado</option>
                          <option value="Ausente">No convocado</option>
                        </select>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={`text-[11px] ${mutedText}`}>
                    Podés marcar jugadores diferenciados o bajas médicas antes de iniciar el entrenamiento.
                  </p>
                )}
              </div>
            </div>

            {/* 5. Adjuntos Multimedia */}
            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video de Tareas o GIF para este entrenamiento"
              attachments={newSessionMedia}
              onChange={setNewSessionMedia}
            />

            {/* 6. Vinculación Cruzada Multi-Módulo */}
            <div className={`rounded-xl border p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${subSurface}`}>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPublishCalendar}
                  onChange={(e) => setNewPublishCalendar(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Publicar en Calendario y Portal del Deportista</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newReserveFacility}
                  onChange={(e) => setNewReserveFacility(e.target.checked)}
                  className="accent-sky-500"
                />
                <span>Reservar cancha / espacio en Turnos</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newNotifyStaff}
                  onChange={(e) => setNewNotifyStaff(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>Notificar al Cuerpo Técnico y Plantel</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newOpenQrAfter}
                  onChange={(e) => setNewOpenQrAfter(e.target.checked)}
                  className="accent-rose-600"
                />
                <span>Abrir Check-In QR de Asistencia al guardar</span>
              </label>
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t ${
                isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
              }`}
            >
              <span className={`text-[11px] font-mono tabular-nums ${mutedText}`}>
                {newRepeatMode === 'single'
                  ? 'Se creará 1 sesión en Training Lab y Planificación'
                  : newRepeatMode === 'weekly'
                  ? `Se crearán ${newRepeatWeeks} sesiones semanales`
                  : 'Se creará una serie por días de la categoría'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className={`px-4 py-2 rounded-xl border cursor-pointer ${cardSurface}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  Guardar y Abrir en Lab
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* FULL 4-TAB MULTIMEDIA EXERCISE EDITOR MODAL */}
      <ExerciseEditorModal
        isOpen={editorOpen}
        isDark={isDark}
        institutionId={activeInstitution.id}
        actorName={user?.displayName || 'Cuerpo Técnico'}
        initialExercise={editingExercise}
        categories={proLibMeta.categories}
        tagsCatalog={proLibMeta.tags}
        progressionLevels={proLibMeta.progressionLevels}
        mediaAssets={mediaAssets}
        capabilities={exerciseCapabilities}
        existingCount={exercises.length}
        disciplines={registry.allDisciplines}
        activeCategories={registry.categories}
        allCategories={registry.allCategories}
        trainingAreas={registry.areas}
        onClose={() => setEditorOpen(false)}
        onSaveExercise={handleSaveExerciseFromEditor}
        onAddMediaAssets={(newAssets) => {
          setMediaAssets((prev) => {
            const map = new Map(prev.map((m) => [m.id, m]));
            newAssets.forEach((a) => map.set(a.id, a));
            const next = Array.from(map.values());
            saveLocalMediaAssets(activeInstitution.id, next);
            return next;
          });
        }}
        onUpdateMediaAsset={(assetId, patch) => {
          setMediaAssets((prev) => {
            const next = prev.map((m) => (m.id === assetId ? { ...m, ...patch } : m));
            saveLocalMediaAssets(activeInstitution.id, next);
            return next;
          });
        }}
        onDeleteMediaAsset={(asset) => {
          void deletePlanningMediaAsset(activeInstitution.id, asset);
          setMediaAssets((prev) => {
            const next = prev.filter((m) => m.id !== asset.id);
            saveLocalMediaAssets(activeInstitution.id, next);
            return next;
          });
        }}
        onCreateCategory={(name) => {
          const created = {
            id: `${activeInstitution.id}_cat_${Date.now()}`,
            institutionId: activeInstitution.id,
            name,
            color: '#C83246',
            description: 'Categoría creada desde Entrenamientos',
            scope: 'institutional' as const,
            status: 'active' as const,
            createdAtISO: new Date().toISOString(),
          };
          const next = { ...proLibMeta, categories: [...proLibMeta.categories, created] };
          setProLibMeta(next);
          saveExerciseLibraryProStore(activeInstitution.id, next);
        }}
        onCreateTag={(name) => {
          const created = {
            id: `${activeInstitution.id}_tag_${Date.now()}`,
            institutionId: activeInstitution.id,
            name,
            color: '#3B7DDD',
            description: 'Etiqueta técnica',
            status: 'active' as const,
            createdAtISO: new Date().toISOString(),
          };
          const next = { ...proLibMeta, tags: [...proLibMeta.tags, created] };
          setProLibMeta(next);
          saveExerciseLibraryProStore(activeInstitution.id, next);
        }}
        onOpenAIForExercise={() => {
          setEditorOpen(false);
          navigateTo('ejercicios');
        }}
      />

      {/* LIGHTBOX MULTIMEDIA PARA EJERCICIOS */}
      {lightboxState && (
        <ExerciseMediaLightboxModal
          isOpen={true}
          title={lightboxState.title}
          subtitle={lightboxState.subtitle}
          items={lightboxState.items}
          initialIndex={lightboxState.index}
          onClose={() => setLightboxState(null)}
        />
      )}

      {/* DRILL-DOWN FULL CATEGORY EXERCISES WINDOW */}
      <CategoryExercisesFullWindow
        isOpen={Boolean(categoryWindowTarget)}
        isDark={isDark}
        target={categoryWindowTarget}
        exercises={exercises}
        mediaAssets={mediaAssets}
        disciplines={registry.allDisciplines}
        categories={registry.allCategories}
        areas={registry.areas}
        collections={proLibMeta.collections}
        progressions={proLibMeta.progressions}
        variants={proLibMeta.variants}
        capabilities={exerciseCapabilities}
        useExerciseLabel="+ Usar en Sesión Lab"
        onClose={() => setCategoryWindowTarget(null)}
        onToggleFavorite={(exId) => {
          if (!canEditExercises) return;
          const next = exercises.map((e) =>
            e.id === exId ? { ...e, isFavorite: !e.isFavorite } : e
          );
          setExercises(next);
          saveSharedExercises(activeInstitution.id, next);
        }}
        onBindToCategory={(exId, binding: CategoryAreaBinding) => {
          if (!canEditExercises) return;
          const next = exercises.map((e) => {
            if (e.id !== exId) return e;
            const prevBindings = normalizeBindings(e);
            const exists = prevBindings.some(
              (b) =>
                b.categoryId === binding.categoryId &&
                (b.areaId || '') === (binding.areaId || '') &&
                (b.subareaId || '') === (binding.subareaId || '')
            );
            const merged = exists ? prevBindings : [...prevBindings, binding];
            return {
              ...e,
              sportId: e.sportId || binding.sportId,
              categoryId: e.categoryId || binding.categoryId,
              areaId: e.areaId || binding.areaId,
              subareaId: e.subareaId || binding.subareaId,
              categoryBindings: merged,
            };
          });
          setExercises(next);
          saveSharedExercises(activeInstitution.id, next);
        }}
        onCreateNewInContext={() => {
          if (!canEditExercises) return;
          setCategoryWindowTarget(null);
          openCreateExercise();
        }}
        onEdit={(ex) => {
          if (!canEditExercises) return;
          setCategoryWindowTarget(null);
          openEditExercise(ex);
        }}
        onUseExercise={(ex) => {
          if (!canEditExercises) return;
          setCategoryWindowTarget(null);
          handleAddExerciseToLabSession(ex);
        }}
        onNavigateModule={(mod) => {
          setCategoryWindowTarget(null);
          navigateTo(mod);
        }}
      />

      <SportToolsModal
        isOpen={sportToolOpen}
        isDark={isDark}
        initialTab={sportToolTab}
        onClose={() => setSportToolOpen(false)}
      />
    </div>
  );
};
