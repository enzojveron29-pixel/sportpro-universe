import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  CalendarCheck,
  CheckCircle2,
  Copy,
  Eye,
  FileDown,
  Film,
  History,
  PenTool,
  Play,
  QrCode,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  PlanningMediaAsset,
  loadLocalMediaAssets,
  saveLocalMediaAssets,
} from '../../../lib/planningMedia';
import {
  ExerciseCatalogItem,
  PlanningProStoreState,
  PlanningStoreState,
  saveSharedExercises,
} from '../../../lib/planningUtils';
import {
  CategoryAreaBinding,
  CategoryDivisionRecord,
  TaxonomyBindableLite,
  getEffectiveArchiveStatus,
  normalizeBindings,
} from '../../../lib/categoriesUtils';
import { CategoryExercisesWindowTarget } from '../../../lib/categoryExerciseResolver';
import { loadExerciseLibraryProStore } from '../../../lib/exerciseLibraryUtils';
import { CategoryExercisesFullWindow } from '../exercises/CategoryExercisesFullWindow';
import { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';
import {
  DailyWorkoutLab,
  LabWorkoutBlock,
  LabWorkoutExercise,
  TrainingLabStore,
  WorkoutExerciseConfigPreset,
  WorkoutHistoryItem,
  WorkoutTemplateLab,
  buildAdaptiveExerciseSlotForBlock,
  buildBlankDailyWorkout,
  buildDefaultMaterialsFromWorkout,
  computeEndTimeFromStart,
  deleteWorkoutLabFromFirestore,
  fetchRemoteDailyWorkouts,
  labWorkoutToPlannedSession,
  loadTrainingLabStore,
  saveTrainingLabStore,
  syncWorkoutLabToFirestore,
  syncWorkoutTemplateToFirestore,
} from '../../../lib/trainingLabUtils';
import { buildDefaultAthleteLogs, savePlanningSnapshot } from '../../../lib/trainingsUtils';
import { ExerciseLibraryPickerModal } from '../planning/ExerciseLibraryPickerModal';
import {
  AiTrainingLabProposal,
  TrainingLabAIModal,
  TrainingLabExportModal,
} from './TrainingLabAIAndExportModals';
import { TrainingLabBuilder } from './TrainingLabBuilder';
import { TrainingLabHome } from './TrainingLabHome';
import { TrainingLabMediaPanel } from './TrainingLabMediaPanel';
import {
  TrainingLabPostExecutionPanel,
  TrainingLabPreviewModal,
} from './TrainingLabPostExecutionAndPreview';
import {
  FieldExecutionCockpit,
  IndependentTimersPanel,
  LiveTrainingHUD,
} from './TrainingLabTimersAndLive';
import { TrainingLabWhiteboard } from './TrainingLabWhiteboard';

export type LabWorkspaceView =
  | 'home'
  | 'builder'
  | 'field'
  | 'whiteboard'
  | 'multimedia'
  | 'execution'
  | 'history';

interface TrainingLabWorkspaceProps {
  planningStore: PlanningStoreState;
  exercises: ExerciseCatalogItem[];
  onExercisesUpdated: (next: ExerciseCatalogItem[]) => void;
  onPlanningStoreUpdated: (next: PlanningStoreState) => void;
  initialWorkoutIdToOpen?: string | null;
  initialOpenNewBlankTrigger?: number;
  initialOpenLiveTrigger?: number;
  externalViewRequest?: {
    view: LabWorkspaceView;
    workoutId?: string | null;
    stamp: number;
  } | null;
}

const STAFF_EDIT_ROLES = new Set([
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
  'Profesor',
  'Entrenador',
  'Director Técnico (DT)',
  'Preparador Físico',
  'Nutricionista',
  'Fisioterapeuta',
]);

export const TrainingLabWorkspace: React.FC<TrainingLabWorkspaceProps> = ({
  planningStore,
  exercises,
  onExercisesUpdated,
  onPlanningStoreUpdated,
  initialWorkoutIdToOpen,
  initialOpenNewBlankTrigger = 0,
  initialOpenLiveTrigger = 0,
  externalViewRequest = null,
}) => {
  const {
    theme,
    user,
    effectiveRole,
    activeInstitution,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    navigateTo,
    moduleHandoff,
    clearModuleHandoff,
    navigateWithContext,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const canEdit = STAFF_EDIT_ROLES.has(effectiveRole);
  const isAthleteRole = !canEdit;

  const registry = useUnifiedCategoryRegistry(activeInstitution.id);
  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [selectedSubareaId, setSelectedSubareaId] = useState<string | null>(null);
  const [plansLite, setPlansLite] = useState<TaxonomyBindableLite[]>([]);

  const reloadPlansLite = useCallback(() => {
    try {
      const raw = localStorage.getItem(`sportpro_planning_pro_v1_${activeInstitution.id}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PlanningProStoreState>;
        if (Array.isArray(parsed.plans)) {
          setPlansLite(
            parsed.plans.map((p) => ({
              id: p.id,
              title: p.name,
              name: p.name,
              sportId: p.sportId,
              sport: p.sport,
              categoryId: p.categoryId,
              categoryName: p.categoryName,
              areaId: p.areaId,
              subareaId: p.subareaId,
              categoryBindings: p.categoryBindings,
              updatedAtISO: p.updatedAtISO,
              status: p.status,
            }))
          );
          return;
        }
      }
    } catch {
      // ignore
    }
    setPlansLite(
      planningStore.macrocycles.map((m) => ({
        id: m.id,
        title: m.title,
        name: m.title,
        categoryId: m.categoryId,
        sportId: m.sportId,
        areaId: m.areaId,
        categoryBindings: m.categoryBindings,
        status: m.status,
      }))
    );
  }, [activeInstitution.id, planningStore.macrocycles]);

  useEffect(() => {
    reloadPlansLite();
    const handler = () => reloadPlansLite();
    window.addEventListener('sportpro-planning-updated', handler);
    return () => window.removeEventListener('sportpro-planning-updated', handler);
  }, [reloadPlansLite]);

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
  const [mediaAssets, setMediaAssets] = useState<PlanningMediaAsset[]>(() =>
    loadLocalMediaAssets(activeInstitution.id)
  );

  const [view, setView] = useState<LabWorkspaceView>('home');
  const [sessionWindowOpen, setSessionWindowOpen] = useState(false);
  const [activeWorkoutId, setActiveWorkoutId] = useState<string>(
    () => labStore.workouts[0]?.id || ''
  );
  const [autosaveStatus, setAutosaveStatus] = useState<string>('');
  const [clipboardBlock, setClipboardBlock] = useState<{
    block: LabWorkoutBlock;
    exercises: LabWorkoutExercise[];
  } | null>(null);

  // Modals
  const [pickerBlock, setPickerBlock] = useState<{ id: string; name: string } | null>(null);
  const [liveHudOpen, setLiveHudOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [templateNameDraft, setTemplateNameDraft] = useState('');
  const [templateScopeDraft, setTemplateScopeDraft] = useState<'personal' | 'institutional'>('personal');
  const [categoryWindowTarget, setCategoryWindowTarget] =
    useState<CategoryExercisesWindowTarget | null>(null);
  const exerciseProMeta = useMemo(
    () => loadExerciseLibraryProStore(activeInstitution.id, exercises),
    [activeInstitution.id, exercises]
  );

  const closeSessionWindow = useCallback(() => {
    setSessionWindowOpen(false);
    setView('home');
  }, []);

  useEffect(() => {
    if (!sessionWindowOpen) return;
    const hasChildOverlay =
      Boolean(pickerBlock) ||
      liveHudOpen ||
      previewOpen ||
      exportOpen ||
      aiModalOpen ||
      saveTemplateOpen ||
      Boolean(categoryWindowTarget);
    if (hasChildOverlay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSessionWindow();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    sessionWindowOpen,
    pickerBlock,
    liveHudOpen,
    previewOpen,
    exportOpen,
    aiModalOpen,
    saveTemplateOpen,
    categoryWindowTarget,
    closeSessionWindow,
  ]);

  // Rehydrate store when institution changes
  useEffect(() => {
    const loaded = loadTrainingLabStore(
      activeInstitution.id,
      activeInstitution.name,
      planningStore.sessions,
      defaultParticipants,
      exercises
    );
    setLabStore(loaded);
    setMediaAssets(loadLocalMediaAssets(activeInstitution.id));
    setActiveWorkoutId(loaded.workouts[0]?.id || '');

    fetchRemoteDailyWorkouts(activeInstitution.id)
      .then((remoteList) => {
        if (remoteList.length === 0) return;
        setLabStore((prev) => {
          const map = new Map(prev.workouts.map((w) => [w.id, w]));
          remoteList.forEach((rw) => {
            if (rw.id && !map.has(rw.id) && rw.blocks) {
              map.set(rw.id, rw as DailyWorkoutLab);
            }
          });
          return { ...prev, workouts: Array.from(map.values()) };
        });
      })
      .catch(() => undefined);
  }, [activeInstitution.id]);

  // Sync when external quick-session modal or another module updates Training Lab store
  useEffect(() => {
    const reloadLabFromDisk = () => {
      const reloaded = loadTrainingLabStore(
        activeInstitution.id,
        activeInstitution.name,
        planningStore.sessions,
        defaultParticipants,
        exercises
      );
      setLabStore(reloaded);
      setMediaAssets(loadLocalMediaAssets(activeInstitution.id));
    };
    window.addEventListener('sportpro-training-lab-updated', reloadLabFromDisk);
    return () => window.removeEventListener('sportpro-training-lab-updated', reloadLabFromDisk);
  }, [activeInstitution.id, activeInstitution.name, planningStore.sessions, defaultParticipants, exercises]);

  // External triggers from TrainingsModule
  useEffect(() => {
    if (initialWorkoutIdToOpen) {
      setActiveWorkoutId(initialWorkoutIdToOpen);
      setView('builder');
      setSessionWindowOpen(true);
    }
  }, [initialWorkoutIdToOpen]);

  useEffect(() => {
    if (!externalViewRequest) return;
    if (externalViewRequest.workoutId) {
      setActiveWorkoutId(externalViewRequest.workoutId);
    }
    setView(externalViewRequest.view);
    setSessionWindowOpen(externalViewRequest.view === 'builder');
  }, [externalViewRequest]);

  useEffect(() => {
    if (initialOpenNewBlankTrigger > 0 && canEdit) {
      handleCreateBlankWorkout();
    }
  }, [initialOpenNewBlankTrigger]);

  useEffect(() => {
    if (initialOpenLiveTrigger > 0) {
      setView('field');
      setSessionWindowOpen(false);
      setLiveHudOpen(true);
    }
  }, [initialOpenLiveTrigger]);

  const activeWorkout = useMemo(
    () =>
      labStore.workouts.find((w) => w.id === activeWorkoutId) ||
      labStore.workouts[0] ||
      null,
    [labStore.workouts, activeWorkoutId]
  );

  // Sync to localStorage & Planning store cleanly (including linkedPlanSessionId back-reference)
  const persistStoreAndPlanning = useCallback(
    (nextStore: TrainingLabStore, touchedWorkout?: DailyWorkoutLab) => {
      saveTrainingLabStore(activeInstitution.id, nextStore);
      if (touchedWorkout) {
        const mapped = labWorkoutToPlannedSession(touchedWorkout);
        const exists = planningStore.sessions.some((s) => s.id === mapped.id);
        let nextSessions = exists
          ? planningStore.sessions.map((s) => (s.id === mapped.id ? mapped : s))
          : [mapped, ...planningStore.sessions];
        if (touchedWorkout.linkedPlanSessionId) {
          nextSessions = nextSessions.map((s) =>
            s.id === touchedWorkout.linkedPlanSessionId
              ? {
                  ...s,
                  linkedWorkoutId: touchedWorkout.id,
                  linkedWorkoutTitle: touchedWorkout.title || touchedWorkout.code,
                }
              : s
          );
        }
        const nextPlanning = { ...planningStore, sessions: nextSessions };
        savePlanningSnapshot(activeInstitution.id, nextPlanning);
        onPlanningStoreUpdated(nextPlanning);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sportpro-planning-updated'));
          window.dispatchEvent(new CustomEvent('sportpro-planning-external-updated'));
        }
      }
    },
    [activeInstitution.id, planningStore, onPlanningStoreUpdated]
  );

  // Debounced autosave draft every 2.5s on builder edits
  const autosaveTimerRef = useRef<number | null>(null);
  const appendHistory = useCallback(
    (
      workout: DailyWorkoutLab,
      action: WorkoutHistoryItem['action'],
      summary: string
    ): WorkoutHistoryItem => ({
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      workoutId: workout.id,
      workoutTitle: workout.title || workout.code,
      action,
      actorName: user?.displayName || workout.headCoach || 'Cuerpo Técnico',
      actorRole: effectiveRole,
      summary,
      version: workout.version,
      createdAtISO: new Date().toISOString(),
    }),
    [user?.displayName, effectiveRole]
  );

  const handleChangeActiveWorkout = (
    updater: (prev: DailyWorkoutLab) => DailyWorkoutLab
  ) => {
    if (!activeWorkout) return;
    setLabStore((prev) => {
      const target = prev.workouts.find((w) => w.id === activeWorkout.id);
      if (!target) return prev;
      const updated = updater(target);
      const stamped: DailyWorkoutLab = {
        ...updated,
        updatedAtISO: new Date().toISOString(),
        lastUsedAtISO: new Date().toISOString(),
      };
      const nextStore: TrainingLabStore = {
        ...prev,
        workouts: prev.workouts.map((w) => (w.id === stamped.id ? stamped : w)),
      };
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
      setAutosaveStatus('Guardando borrador...');
      autosaveTimerRef.current = window.setTimeout(() => {
        persistStoreAndPlanning(nextStore, stamped);
        setAutosaveStatus(`Autoguardado ${new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`);
      }, 900);
      return nextStore;
    });
  };

  const handleSaveManualNow = async () => {
    if (!activeWorkout || !canEdit) return;
    const bumped: DailyWorkoutLab = {
      ...activeWorkout,
      version: (activeWorkout.version || 1) + 1,
      updatedAtISO: new Date().toISOString(),
      lastUsedAtISO: new Date().toISOString(),
    };
    const hItem = appendHistory(
      bumped,
      'editado',
      `Versión v${bumped.version} guardada (${bumped.blocks.length} bloques, ${bumped.exercises.length} ejercicios)`
    );
    const nextStore: TrainingLabStore = {
      ...labStore,
      workouts: labStore.workouts.map((w) => (w.id === bumped.id ? bumped : w)),
      history: [hItem, ...labStore.history].slice(0, 120),
    };
    setLabStore(nextStore);
    persistStoreAndPlanning(nextStore, bumped);
    setAutosaveStatus(`Guardado oficial v${bumped.version}`);
    syncWorkoutLabToFirestore(activeInstitution.id, bumped, hItem).catch(() => undefined);
    logAudit(
      'Training Lab Guardado',
      `${bumped.title || bumped.code} (v${bumped.version})`,
      'entrenamientos'
    );
  };

  const createWorkoutWithContext = useCallback(
    (ctx?: {
      sportId?: string | null;
      categoryId?: string | null;
      areaId?: string | null;
      subareaId?: string | null;
    }) => {
      if (!canEdit) return;
      const targetCatId = ctx?.categoryId ?? selectedCategoryId;
      const requestedCat = targetCatId
        ? registry.allCategories.find((c) => c.id === targetCatId)
        : undefined;
      const cat =
        (requestedCat && (ctx?.categoryId || getEffectiveArchiveStatus(requestedCat) === 'active')
          ? requestedCat
          : undefined) ||
        (selectedSportId || ctx?.sportId
          ? registry.categories.find((c) => c.disciplineId === (ctx?.sportId || selectedSportId))
          : undefined) ||
        registry.categories[0];
      const targetSportId = ctx?.sportId || cat?.disciplineId || selectedSportId || undefined;
      const disc = targetSportId
        ? registry.allDisciplines.find((d) => d.id === targetSportId)
        : undefined;
      const targetAreaId = ctx?.areaId ?? selectedAreaId ?? undefined;
      const targetSubareaId = ctx?.subareaId ?? selectedSubareaId ?? undefined;

      const base = buildBlankDailyWorkout({
        institutionId: activeInstitution.id,
        institutionName: activeInstitution.name,
        categoryId: cat?.id || 'cat_1',
        categoryName: cat?.name || 'Plantel Principal',
        headCoach: cat?.headCoach || user?.displayName || 'Entrenador Principal',
        fitnessCoach: cat?.fitnessCoach || 'Preparador Físico',
        venue: cat?.venue || 'Cancha Principal',
        existingCount: labStore.workouts.length,
        participants: defaultParticipants,
      });
      const blank: DailyWorkoutLab = {
        ...base,
        sportId: targetSportId,
        sport: disc?.name || base.sport,
        division: cat?.division || cat?.birthYear || base.division,
        areaId: targetAreaId,
        subareaId: targetSubareaId,
        categoryBindings: cat
          ? [
              {
                sportId: targetSportId || cat.disciplineId,
                categoryId: cat.id,
                areaId: targetAreaId,
                subareaId: targetSubareaId,
              },
            ]
          : base.categoryBindings,
      };
      const hItem = appendHistory(blank, 'creado', `Nueva sesión iniciada en ${cat?.name || 'Training Lab'}`);
      const nextStore: TrainingLabStore = {
        ...labStore,
        workouts: [blank, ...labStore.workouts],
        history: [hItem, ...labStore.history].slice(0, 120),
      };
      setLabStore(nextStore);
      persistStoreAndPlanning(nextStore, blank);
      setActiveWorkoutId(blank.id);
      setView('builder');
      setSessionWindowOpen(true);
    },
    [
      canEdit,
      selectedCategoryId,
      selectedSportId,
      selectedAreaId,
      selectedSubareaId,
      registry.allCategories,
      registry.categories,
      registry.allDisciplines,
      activeInstitution.id,
      activeInstitution.name,
      user?.displayName,
      labStore,
      defaultParticipants,
      appendHistory,
      persistStoreAndPlanning,
    ]
  );

  const handleCreateBlankWorkout = () => {
    createWorkoutWithContext();
  };

  // Consume cross-module navigation handoffs (from Categorías, Biblioteca o Planificación)
  useEffect(() => {
    if (!moduleHandoff || moduleHandoff.targetModuleId !== 'entrenamientos') return;
    if (moduleHandoff.sportId) setSelectedSportId(moduleHandoff.sportId);
    if (moduleHandoff.categoryId) setSelectedCategoryId(moduleHandoff.categoryId);
    if (moduleHandoff.areaId !== undefined) setSelectedAreaId(moduleHandoff.areaId || null);
    if (moduleHandoff.subareaId !== undefined) setSelectedSubareaId(moduleHandoff.subareaId || null);

    if (moduleHandoff.action === 'open_workout' && moduleHandoff.workoutId) {
      setActiveWorkoutId(moduleHandoff.workoutId);
      setView('builder');
      setSessionWindowOpen(true);
    } else if (moduleHandoff.action === 'create_workout' && canEdit) {
      createWorkoutWithContext({
        sportId: moduleHandoff.sportId || null,
        categoryId: moduleHandoff.categoryId || null,
        areaId: moduleHandoff.areaId || null,
        subareaId: moduleHandoff.subareaId || null,
      });
    } else if (
      moduleHandoff.action === 'create_workout_from_session' &&
      moduleHandoff.workoutPrefillFromSession &&
      canEdit
    ) {
      const prefill = moduleHandoff.workoutPrefillFromSession;
      const existing = labStore.workouts.find(
        (w) => w.linkedPlanSessionId === prefill.sessionId || w.id === prefill.sessionId
      );
      if (existing) {
        setActiveWorkoutId(existing.id);
        setView('builder');
        setSessionWindowOpen(true);
      } else {
        const cat = registry.allCategories.find((c) => c.id === prefill.categoryId);
        const sportId = prefill.sportId || cat?.disciplineId || moduleHandoff.sportId || undefined;
        const disc = sportId ? registry.allDisciplines.find((d) => d.id === sportId) : undefined;
        const [rawStart, rawEnd] = (prefill.timeRange || '17:00 - 18:30').split('-').map((s) => s.trim());
        const duration = prefill.durationMin || 75;
        const targetRpe = prefill.targetRpe || 6;
        const base = buildBlankDailyWorkout({
          institutionId: activeInstitution.id,
          institutionName: activeInstitution.name,
          categoryId: cat?.id || prefill.categoryId,
          categoryName: cat?.name || 'Categoría Planificada',
          headCoach: cat?.headCoach || user?.displayName || 'Entrenador Principal',
          fitnessCoach: cat?.fitnessCoach || 'Preparador Físico',
          venue: prefill.venue || cat?.venue || 'Cancha Principal',
          existingCount: labStore.workouts.length,
          participants: defaultParticipants,
        });
        const created: DailyWorkoutLab = {
          ...base,
          title: prefill.title || base.title,
          dateISO: prefill.dateISO || base.dateISO,
          startTime: rawStart || base.startTime,
          endTime: rawEnd || computeEndTimeFromStart(rawStart || base.startTime, duration),
          estimatedDurationMin: duration,
          targetRpe,
          loadAu: duration * targetRpe,
          mainObjective: prefill.objective || base.mainObjective,
          sportId,
          sport: disc?.name || base.sport,
          division: cat?.division || cat?.birthYear || base.division,
          areaId: prefill.areaId || undefined,
          subareaId: prefill.subareaId || undefined,
          planId: prefill.planId,
          linkedPlanSessionId: prefill.sessionId,
          status: 'En preparación',
          categoryBindings: [
            {
              sportId: sportId || '',
              categoryId: cat?.id || prefill.categoryId,
              areaId: prefill.areaId || undefined,
              subareaId: prefill.subareaId || undefined,
            },
          ],
        };
        const hItem = appendHistory(
          created,
          'creado',
          `Creado desde sesión planificada "${prefill.title}"`
        );
        const nextStore: TrainingLabStore = {
          ...labStore,
          workouts: [created, ...labStore.workouts],
          history: [hItem, ...labStore.history].slice(0, 120),
        };
        setLabStore(nextStore);
        persistStoreAndPlanning(nextStore, created);
        setActiveWorkoutId(created.id);
        setView('builder');
        setSessionWindowOpen(true);
      }
    } else if (moduleHandoff.action === 'open_category') {
      setSessionWindowOpen(false);
      setView('home');
    } else if (
      moduleHandoff.action === 'open_category_exercises' &&
      moduleHandoff.categoryId
    ) {
      const cat = registry.allCategories.find((c) => c.id === moduleHandoff.categoryId);
      if (cat) {
        setCategoryWindowTarget({
          kind: 'institutional_category',
          categoryId: cat.id,
          sportId: cat.disciplineId,
          areaId: moduleHandoff.areaId || null,
          subareaId: moduleHandoff.subareaId || null,
        });
      }
    }

    clearModuleHandoff();
  }, [
    moduleHandoff,
    canEdit,
    labStore,
    registry.allCategories,
    registry.allDisciplines,
    activeInstitution.id,
    activeInstitution.name,
    user?.displayName,
    defaultParticipants,
    appendHistory,
    persistStoreAndPlanning,
    createWorkoutWithContext,
    clearModuleHandoff,
  ]);

  const handleCreateFromTemplate = (tpl: WorkoutTemplateLab) => {
    if (!canEdit) return;
    const cat =
      (selectedCategoryId ? registry.allCategories.find((c) => c.id === selectedCategoryId) : undefined) ||
      registry.categories[0];
    const disc = cat ? registry.allDisciplines.find((d) => d.id === cat.disciplineId) : undefined;
    const base = buildBlankDailyWorkout({
      institutionId: activeInstitution.id,
      institutionName: activeInstitution.name,
      categoryId: cat?.id || 'cat_1',
      categoryName: cat?.name || 'Plantel Principal',
      headCoach: cat?.headCoach || user?.displayName || 'Entrenador Principal',
      fitnessCoach: cat?.fitnessCoach || 'Preparador Físico',
      venue: cat?.venue || 'Cancha Principal',
      existingCount: labStore.workouts.length,
      participants: defaultParticipants,
    });
    const created: DailyWorkoutLab = {
      ...base,
      title: `${tpl.name}`,
      sportId: disc?.id || cat?.disciplineId,
      sport: disc?.name || tpl.sport,
      areaId: selectedAreaId || undefined,
      subareaId: selectedSubareaId || undefined,
      categoryBindings: cat
        ? [
            {
              sportId: disc?.id || cat.disciplineId,
              categoryId: cat.id,
              areaId: selectedAreaId || undefined,
              subareaId: selectedSubareaId || undefined,
            },
          ]
        : base.categoryBindings,
      level: tpl.level,
      estimatedDurationMin: tpl.estimatedDurationMin,
      endTime: computeEndTimeFromStart(base.startTime, tpl.estimatedDurationMin),
      targetRpe: tpl.targetRpe,
      loadAu: tpl.estimatedDurationMin * tpl.targetRpe,
      blocks: tpl.blocks.map((b, idx) => ({ ...b, id: `blk_${Date.now()}_${idx}` })),
      exercises: tpl.exercises.map((e, idx) => ({
        ...e,
        id: `slot_${Date.now()}_${idx}`,
      })),
      materials: tpl.materials.map((m, idx) => ({ ...m, id: `mat_${Date.now()}_${idx}` })),
      customTags: [...tpl.tags],
      status: 'En preparación',
    };
    const hItem = appendHistory(created, 'plantilla', `Creado desde plantilla "${tpl.name}"`);
    const nextStore: TrainingLabStore = {
      ...labStore,
      workouts: [created, ...labStore.workouts],
      history: [hItem, ...labStore.history].slice(0, 120),
    };
    setLabStore(nextStore);
    persistStoreAndPlanning(nextStore, created);
    setActiveWorkoutId(created.id);
    setView('builder');
    setSessionWindowOpen(true);
    syncWorkoutLabToFirestore(activeInstitution.id, created, hItem).catch(() => undefined);
  };

  const handleDuplicateWorkout = (src: DailyWorkoutLab) => {
    if (!canEdit) return;
    const newId = `ses_lab_dup_${Date.now()}`;
    const blockIdMap = new Map<string, string>();
    const newBlocks = src.blocks.map((b, idx) => {
      const nb = `${newId}_b${idx}`;
      blockIdMap.set(b.id, nb);
      return { ...b, id: nb };
    });
    const newExercises = src.exercises.map((e, idx) => ({
      ...e,
      id: `${newId}_e${idx}`,
      blockId: blockIdMap.get(e.blockId) || newBlocks[0]?.id || 'blk_1',
    }));
    const cloned: DailyWorkoutLab = {
      ...src,
      id: newId,
      code: `ENT-${String(labStore.workouts.length + 1).padStart(3, '0')}`,
      title: `${src.title || 'Sesión'} (Copia)`,
      status: 'Borrador',
      version: 1,
      blocks: newBlocks,
      exercises: newExercises,
      createdAtISO: new Date().toISOString(),
      updatedAtISO: new Date().toISOString(),
      execution: {
        actualStartTime: src.startTime,
        actualEndTime: src.endTime,
        actualDurationMin: src.estimatedDurationMin,
        completedExerciseIds: [],
        skippedExerciseIds: [],
        modifiedExerciseNotes: {},
        perceivedTeamRpe: src.targetRpe,
        organizationalIncidents: '',
        generalObservations: '',
      },
    };
    const hItem = appendHistory(cloned, 'duplicado', `Duplicado desde "${src.title || src.code}"`);
    const nextStore: TrainingLabStore = {
      ...labStore,
      workouts: [cloned, ...labStore.workouts],
      history: [hItem, ...labStore.history].slice(0, 120),
    };
    setLabStore(nextStore);
    persistStoreAndPlanning(nextStore, cloned);
    setActiveWorkoutId(cloned.id);
    setView('builder');
    setSessionWindowOpen(true);
  };

  const handleDeleteWorkout = (target: DailyWorkoutLab) => {
    if (!canEdit) return;
    requestDoubleConfirm({
      title: 'Eliminar Entrenamiento',
      description: `Se eliminará "${target.title || target.code}" de Training Lab y de Planificaciones vinculadas.`,
      confirmLabel: 'Eliminar Definitivamente',
      onConfirm: () => {
        const hItem = appendHistory(target, 'eliminado', `Sesión eliminada (${target.code})`);
        const nextWorkouts = labStore.workouts.filter((w) => w.id !== target.id);
        const nextStore: TrainingLabStore = {
          ...labStore,
          workouts: nextWorkouts,
          history: [hItem, ...labStore.history].slice(0, 120),
        };
        setLabStore(nextStore);
        saveTrainingLabStore(activeInstitution.id, nextStore);
        const nextPlanning: PlanningStoreState = {
          ...planningStore,
          sessions: planningStore.sessions
            .filter((s) => s.id !== target.id)
            .map((s) =>
              s.linkedWorkoutId === target.id || s.id === target.linkedPlanSessionId
                ? { ...s, linkedWorkoutId: undefined, linkedWorkoutTitle: undefined }
                : s
            ),
        };
        savePlanningSnapshot(activeInstitution.id, nextPlanning);
        onPlanningStoreUpdated(nextPlanning);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sportpro-planning-external-updated'));
        }
        deleteWorkoutLabFromFirestore(activeInstitution.id, target.id).catch(() => undefined);
        if (activeWorkoutId === target.id) {
          setActiveWorkoutId(nextWorkouts[0]?.id || '');
          setSessionWindowOpen(false);
          setView('home');
        }
      },
    });
  };

  const handleBatchAddExercisesToBlock = (pickedList: ExerciseCatalogItem[]) => {
    if (!pickerBlock || !activeWorkout) return;
    handleChangeActiveWorkout((prev) => {
      const currentBlockCount = prev.exercises.filter((e) => e.blockId === pickerBlock.id).length;
      const newSlots = pickedList.map((ex, i) =>
        buildAdaptiveExerciseSlotForBlock(ex, pickerBlock.id, currentBlockCount + i, prev.mainObjective)
      );
      const nextExercises = [...prev.exercises, ...newSlots];
      const autoMats = buildDefaultMaterialsFromWorkout(
        prev.blocks,
        nextExercises,
        exercises,
        prev.participantCount,
        prev.groups.length
      );
      const customMats = prev.materials.filter((m) => !m.autoCalculated);
      const mergedMats = [...autoMats, ...customMats.filter((cm) => !autoMats.some((am) => am.name === cm.name))];
      return {
        ...prev,
        exercises: nextExercises,
        materials: mergedMats,
      };
    });

    // Update lastUsedAtISO on the library items cleanly
    const now = new Date().toISOString();
    const pickedIds = new Set(pickedList.map((p) => p.id));
    const nextLib = exercises.map((ex) =>
      pickedIds.has(ex.id) ? { ...ex, lastUsedAtISO: now } : ex
    );
    onExercisesUpdated(nextLib);
    saveSharedExercises(activeInstitution.id, nextLib);
  };

  const handleEnterCategoryExercisesWindow = (
    cat: CategoryDivisionRecord,
    context?: { areaId?: string | null; subareaId?: string | null }
  ) => {
    setCategoryWindowTarget({
      kind: 'institutional_category',
      categoryId: cat.id,
      sportId: cat.disciplineId,
      areaId: context?.areaId || null,
      subareaId: context?.subareaId || null,
    });
  };

  const handleOpenBlockExercisesWindow = (blockType: string) => {
    if (blockType === 'Todos') {
      setCategoryWindowTarget({
        kind: 'scope',
        scope: 'all',
        title: 'Todos los Ejercicios Completos',
      });
      return;
    }
    setCategoryWindowTarget({
      kind: 'exercise_block',
      categoryName: blockType,
      description: 'Bloque técnico · Ejercicios completos para Training Lab',
    });
  };

  const handleBindExerciseToCategory = (
    exerciseId: string,
    binding: CategoryAreaBinding
  ) => {
    const next = exercises.map((e) => {
      if (e.id !== exerciseId) return e;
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
    onExercisesUpdated(next);
    saveSharedExercises(activeInstitution.id, next);
  };

  const handleUseExerciseInLab = (ex: ExerciseCatalogItem) => {
    if (activeWorkout) {
      const targetBlock = activeWorkout.blocks[0];
      if (targetBlock) {
        handleChangeActiveWorkout((prev) => {
          const blk = prev.blocks[0];
          if (!blk) return prev;
          const count = prev.exercises.filter((e) => e.blockId === blk.id).length;
          const slot = buildAdaptiveExerciseSlotForBlock(ex, blk.id, count, prev.mainObjective);
          const nextExercises = [...prev.exercises, slot];
          const autoMats = buildDefaultMaterialsFromWorkout(
            prev.blocks,
            nextExercises,
            exercises,
            prev.participantCount,
            prev.groups.length
          );
          const customMats = prev.materials.filter((m) => !m.autoCalculated);
          const mergedMats = [
            ...autoMats,
            ...customMats.filter((cm) => !autoMats.some((am) => am.name === cm.name)),
          ];
          return {
            ...prev,
            exercises: nextExercises,
            materials: mergedMats,
          };
        });
      }
      addNotification({
        title: 'Ejercicio agregado en Training Lab',
        body: `"${ex.name}" incorporado a "${activeWorkout.title || activeWorkout.code}".`,
        level: 'info',
        moduleId: 'entrenamientos',
      });
    } else if (canEdit) {
      const targetSportId =
        categoryWindowTarget && 'sportId' in categoryWindowTarget
          ? categoryWindowTarget.sportId || null
          : null;
      const targetCategoryId =
        categoryWindowTarget && 'categoryId' in categoryWindowTarget
          ? categoryWindowTarget.categoryId || null
          : null;
      const targetAreaId =
        categoryWindowTarget && 'areaId' in categoryWindowTarget
          ? categoryWindowTarget.areaId || null
          : null;
      const targetSubareaId =
        categoryWindowTarget && 'subareaId' in categoryWindowTarget
          ? categoryWindowTarget.subareaId || null
          : null;
      createWorkoutWithContext({
        sportId: targetSportId || ex.sportId || null,
        categoryId: targetCategoryId || ex.categoryId || null,
        areaId: targetAreaId || ex.areaId || null,
        subareaId: targetSubareaId || ex.subareaId || null,
      });
    }
    const now = new Date().toISOString();
    const nextLib = exercises.map((item) =>
      item.id === ex.id ? { ...item, lastUsedAtISO: now } : item
    );
    onExercisesUpdated(nextLib);
    saveSharedExercises(activeInstitution.id, nextLib);
  };

  const handlePublishToCalendarAndPortal = async () => {
    if (!activeWorkout) return;
    const syncedId = await createModuleItem({
      moduleId: 'entrenamientos',
      areaId: 'area_entrenamiento',
      title: `${activeWorkout.teamName} · ${activeWorkout.title || activeWorkout.code}`,
      subtitle: `${activeWorkout.dateISO} ${activeWorkout.startTime}-${activeWorkout.endTime} · ${activeWorkout.venue} · ${activeWorkout.exercises.length} ejercicios`,
      category: activeWorkout.mdTag,
      status: activeWorkout.status === 'Finalizado' ? 'Completado' : 'Programado',
      metricValue: `${activeWorkout.estimatedDurationMin} min · RPE ${activeWorkout.targetRpe} (${activeWorkout.loadAu} AU)`,
      dateStr: activeWorkout.dateISO,
    });
    await createModuleItem({
      moduleId: 'turnos',
      areaId: 'area_operaciones',
      title: `Cancha/Sala: ${activeWorkout.venue} (${activeWorkout.teamName})`,
      subtitle: `${activeWorkout.startTime}-${activeWorkout.endTime} · ${activeWorkout.title || activeWorkout.code}`,
      category: 'Espacio Deportivo',
      status: 'Confirmado',
      metricValue: `${activeWorkout.estimatedDurationMin} min`,
      dateStr: activeWorkout.dateISO,
    });
    handleChangeActiveWorkout((p) => ({
      ...p,
      status: p.status === 'Borrador' || p.status === 'En preparación' ? 'Programado' : p.status,
      syncedModuleItemId: syncedId,
    }));
    addNotification({
      title: 'Entrenamiento Publicado en Calendario y Portal',
      body: `${activeWorkout.title || activeWorkout.code} (${activeWorkout.dateISO} ${activeWorkout.startTime}) sincronizado en Calendario, Reservas y Portal Deportista.`,
      level: 'info',
      moduleId: 'calendario',
    });
    setAutosaveStatus('Sincronizado con Calendario y Portal Deportista');
  };

  const handleFinalizeSession = () => {
    if (!activeWorkout || !canEdit) return;
    const finalized: DailyWorkoutLab = {
      ...activeWorkout,
      status: 'Finalizado',
      execution: {
        ...activeWorkout.execution,
        finalizedAtISO: new Date().toISOString(),
      },
      version: activeWorkout.version + 1,
      updatedAtISO: new Date().toISOString(),
    };
    const hItem = appendHistory(
      finalized,
      'finalizado',
      `Finalizado (${finalized.execution.completedExerciseIds.length}/${finalized.exercises.length} ej., RPE real ${finalized.execution.perceivedTeamRpe}/10)`
    );
    const nextStore: TrainingLabStore = {
      ...labStore,
      workouts: labStore.workouts.map((w) => (w.id === finalized.id ? finalized : w)),
      history: [hItem, ...labStore.history].slice(0, 120),
    };
    setLabStore(nextStore);
    persistStoreAndPlanning(nextStore, finalized);
    syncWorkoutLabToFirestore(activeInstitution.id, finalized, hItem).catch(() => undefined);
    addNotification({
      title: `Sesión Finalizada: ${finalized.title || finalized.code}`,
      body: `Cumplimiento registrado · RPE equipo ${finalized.execution.perceivedTeamRpe}/10 · ${finalized.execution.actualDurationMin} min reales.`,
      level: 'info',
      moduleId: 'telemetria_gps',
    });
    setLiveHudOpen(false);
    setView('execution');
  };

  const handleApplyAiProposal = (proposal: AiTrainingLabProposal) => {
    const targetWorkout =
      activeWorkout ||
      buildBlankDailyWorkout({
        institutionId: activeInstitution.id,
        institutionName: activeInstitution.name,
        categoryId: 'cat_1',
        categoryName: 'Plantel Principal',
        headCoach: user?.displayName || 'Entrenador Principal',
        fitnessCoach: 'Preparador Físico',
        venue: 'Cancha Principal',
        existingCount: labStore.workouts.length,
        participants: defaultParticipants,
      });

    const newBlocks: LabWorkoutBlock[] = [];
    const newExercises: LabWorkoutExercise[] = [];

    if (proposal.proposedBlocks && proposal.proposedBlocks.length > 0) {
      proposal.proposedBlocks.forEach((pb, bIdx) => {
        const bId = `ai_blk_${Date.now()}_${bIdx}`;
        newBlocks.push({
          id: bId,
          name: pb.name,
          color: pb.colorHex || '#C83246',
          order: bIdx,
          durationMin: pb.durationMin || 15,
          description: pb.objective || pb.blockCategory || '',
          objective: pb.objective || 'Objetivo metodológico propuesto',
          intensityLabel: 'Media',
          isCollapsed: false,
          groupMode: 'normal',
        });

        (pb.exercises || []).forEach((pex, eIdx) => {
          const libMatch =
            exercises.find((e) => e.id === pex.libraryId || e.code === pex.code) ||
            exercises.find((e) => e.name.toLowerCase() === pex.name.toLowerCase());
          if (libMatch) {
            const slot = buildAdaptiveExerciseSlotForBlock(libMatch, bId, eIdx, pb.objective || '');
            newExercises.push({
              ...slot,
              sets: pex.sets ?? slot.sets,
              reps: pex.reps || slot.reps,
              setsReps: pex.reps || slot.setsReps,
              restBetweenSetsSec: pex.restSec ?? slot.restBetweenSetsSec,
              intensityRpe: pex.rpeTarget ?? slot.intensityRpe,
              technicalCues: pex.technicalCues || slot.technicalCues,
              notes: pex.notes || slot.notes,
            });
          } else {
            newExercises.push({
              id: `ai_slot_${Date.now()}_${bIdx}_${eIdx}`,
              exerciseId: `ai_${pex.name.toLowerCase().replace(/\s+/g, '_')}`,
              exerciseName: pex.name,
              blockType: 'Técnico-Táctico',
              blockId: bId,
              order: eIdx,
              exerciseType: (pex.exerciseType as LabWorkoutExercise['exerciseType']) || 'Técnico-Táctico',
              setsReps: pex.reps || '3x8',
              sets: pex.sets ?? 3,
              reps: pex.reps || '8',
              durationSec: pex.durationSec,
              distanceMeters: pex.distanceMeters ? Number(pex.distanceMeters) || undefined : undefined,
              restBetweenSetsSec: pex.restSec ?? 60,
              durationMin: 10,
              intensityRpe: pex.rpeTarget ?? 7,
              technicalCues: pex.technicalCues || '',
              notes: pex.notes || '',
            });
          }
        });
      });
    }

    const dur =
      newBlocks.reduce((acc, b) => acc + b.durationMin, 0) ||
      proposal.proposedDurationMin ||
      targetWorkout.estimatedDurationMin;

    const updated: DailyWorkoutLab = {
      ...targetWorkout,
      title: proposal.proposedTitle || targetWorkout.title || proposal.headline,
      sport: proposal.proposedSport || targetWorkout.sport,
      mainObjective: proposal.proposedMainObjective || targetWorkout.mainObjective,
      secondaryObjectives:
        proposal.proposedSecondaryObjectives && proposal.proposedSecondaryObjectives.length > 0
          ? proposal.proposedSecondaryObjectives
          : targetWorkout.secondaryObjectives,
      generalObservations: proposal.proposedObservations || targetWorkout.generalObservations,
      estimatedDurationMin: dur,
      endTime: computeEndTimeFromStart(targetWorkout.startTime, dur),
      blocks: newBlocks.length > 0 ? newBlocks : targetWorkout.blocks,
      exercises: newExercises.length > 0 ? newExercises : targetWorkout.exercises,
      materials:
        proposal.proposedMaterials && proposal.proposedMaterials.length > 0
          ? proposal.proposedMaterials.map((m, i) => ({
              id: `ai_mat_${Date.now()}_${i}`,
              name: m.name,
              quantity: m.quantity || 4,
              unit: m.unit || 'unidades',
              autoCalculated: false,
              notes: m.notes,
            }))
          : targetWorkout.materials,
      status: 'En preparación',
      version: targetWorkout.version + 1,
      updatedAtISO: new Date().toISOString(),
    };

    const hItem = appendHistory(updated, 'ia_aplicada', `Propuesta IA aplicada: ${proposal.headline}`);
    const exists = labStore.workouts.some((w) => w.id === updated.id);
    const nextStore: TrainingLabStore = {
      ...labStore,
      workouts: exists
        ? labStore.workouts.map((w) => (w.id === updated.id ? updated : w))
        : [updated, ...labStore.workouts],
      history: [hItem, ...labStore.history].slice(0, 120),
    };
    setLabStore(nextStore);
    persistStoreAndPlanning(nextStore, updated);
    setActiveWorkoutId(updated.id);
    setView('builder');
    setSessionWindowOpen(true);
  };

  const handleSaveAsTemplate = () => {
    if (!activeWorkout || !templateNameDraft.trim()) return;
    const tpl: WorkoutTemplateLab = {
      id: `${activeInstitution.id}_tpl_${Date.now()}`,
      institutionId: activeInstitution.id,
      name: templateNameDraft.trim(),
      description: activeWorkout.mainObjective || activeWorkout.title,
      sport: activeWorkout.sport,
      level: activeWorkout.level,
      scope: templateScopeDraft,
      isFavorite: true,
      ownerUid: user?.uid || 'staff_local',
      ownerName: user?.displayName || activeWorkout.headCoach,
      blocks: activeWorkout.blocks,
      exercises: activeWorkout.exercises,
      materials: activeWorkout.materials,
      tags: activeWorkout.customTags,
      estimatedDurationMin: activeWorkout.estimatedDurationMin,
      targetRpe: activeWorkout.targetRpe,
      createdAtISO: new Date().toISOString(),
    };
    const nextStore: TrainingLabStore = {
      ...labStore,
      templates: [tpl, ...labStore.templates],
    };
    setLabStore(nextStore);
    saveTrainingLabStore(activeInstitution.id, nextStore);
    syncWorkoutTemplateToFirestore(activeInstitution.id, tpl).catch(() => undefined);
    setSaveTemplateOpen(false);
    setTemplateNameDraft('');
    setAutosaveStatus('Plantilla guardada en Training Lab');
  };

  const cardBg = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const isConstrainedWindow = sessionWindowOpen && view !== 'home' && Boolean(activeWorkout);

  const renderStudioHeaderBar = () => {
    if (!activeWorkout) return null;
    return (
      <div
        className={`p-4 ${isConstrainedWindow ? (isDark ? 'border-b border-white/[0.10] bg-[#101520] text-slate-100' : 'border-b border-slate-200/90 bg-white text-slate-900') : cardBg}`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={closeSessionWindow}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-[#182032]' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Inicio Lab
            </button>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-bold tabular-nums text-rose-500">
                {activeWorkout.code} · {activeWorkout.status} · v{activeWorkout.version}
                {autosaveStatus ? ` · ${autosaveStatus}` : ''}
              </p>
              <h2 className="font-display truncate text-lg font-extrabold tracking-tight">
                {activeWorkout.title || 'Nueva Sesión en Diseño'}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {canEdit && (
              <button
                type="button"
                onClick={handleSaveManualNow}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-500 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" /> Guardar
              </button>
            )}
            <button
              type="button"
              onClick={() => setLiveHudOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-500 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" /> Modo Vivo
            </button>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-[#182032]' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <Eye className="h-3.5 w-3.5" /> Vista Previa
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-[#182032]' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <FileDown className="h-3.5 w-3.5" /> Exportar
            </button>
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => setAiModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-500 transition-colors hover:bg-rose-500/15 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" /> IA Lab
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTemplateNameDraft(activeWorkout.title || `Plantilla ${activeWorkout.sport}`);
                    setSaveTemplateOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-[#182032]' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <BookmarkPlus className="h-3.5 w-3.5" /> Plantilla
                </button>
                <button
                  type="button"
                  onClick={handlePublishToCalendarAndPortal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-400 transition-colors hover:bg-sky-500/15 cursor-pointer"
                >
                  <CalendarCheck className="h-3.5 w-3.5" /> Publicar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openSmartQR({
                      code: `SPORTPRO-ENT:${activeWorkout.id}`,
                      type: 'attendance',
                      institutionId: activeInstitution.id,
                      targetId: activeWorkout.id,
                      title: `Check-In · ${activeWorkout.teamName}`,
                      subtitle: `${activeWorkout.title || activeWorkout.code} · ${activeWorkout.dateISO}`,
                      metadata: {
                        Lugar: activeWorkout.venue,
                        Duracion: `${activeWorkout.estimatedDurationMin} min`,
                      },
                    })
                  }
                  className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                    isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-[#182032]' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                  title="QR Asistencia Deportistas"
                >
                  <QrCode className="h-4 w-4" />
                </button>
              </>
            )}
            {isConstrainedWindow && (
              <button
                type="button"
                onClick={closeSessionWindow}
                title="Cerrar ventana de planificación"
                aria-label="Cerrar ventana de planificación"
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isDark
                    ? 'border-white/[0.12] bg-[#0B0E14] text-slate-300 hover:bg-[#182032] hover:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <X className="h-4 w-4" />
                <span className="hidden sm:inline">Cerrar</span>
              </button>
            )}
          </div>
        </div>

        {/* Studio View Switcher */}
        <div className={`mt-3 flex flex-wrap gap-1.5 border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          {(
            [
              { id: 'builder', label: 'Constructor de Sesión', Icon: Save },
              { id: 'field', label: 'Ejecución en Campo', Icon: Play },
              { id: 'whiteboard', label: `Pizarra Táctica (${activeWorkout.diagrams.length})`, Icon: PenTool },
              { id: 'multimedia', label: `Multimedia (${activeWorkout.mediaAssetIds.length})`, Icon: Film },
              { id: 'execution', label: 'Seguimiento Post-Entreno', Icon: CheckCircle2 },
              { id: 'history', label: `Historial & Versiones (${labStore.history.length})`, Icon: History },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === id
                  ? 'bg-rose-600 text-white'
                  : isDark
                  ? 'bg-[#0B0E14] text-slate-300 hover:bg-[#182032]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderActiveStudioViewBody = () => {
    if (!activeWorkout || view === 'home') return null;
    return (
      <>
        <IndependentTimersPanel
          isDark={isDark}
          timers={activeWorkout.timers}
          onAddCustomTimer={(tm) =>
            handleChangeActiveWorkout((p) => ({ ...p, timers: [...p.timers, tm] }))
          }
        />

        {view === 'builder' && (
          <TrainingLabBuilder
            isDark={isDark}
            canEdit={canEdit}
            institutionId={activeInstitution.id}
            actorName={user?.displayName || activeWorkout.headCoach}
            workout={activeWorkout}
            exerciseCatalog={exercises}
            mediaAssets={mediaAssets}
            savedConfigs={labStore.savedExerciseConfigs}
            clipboardBlock={clipboardBlock}
            availablePlans={planningStore.macrocycles.map((m) => ({ id: m.id, name: m.title }))}
            availableTeams={registry.categories.map((c) => c.name)}
            centralDisciplines={registry.disciplines}
            centralActiveCategories={registry.categories}
            centralAllCategories={registry.allCategories}
            centralAreas={registry.areas}
            onChangeWorkout={handleChangeActiveWorkout}
            onOpenExercisePickerForBlock={(blockId, blockName) =>
              setPickerBlock({ id: blockId, name: blockName })
            }
            onCopyBlockToClipboard={(blk, exs) => {
              setClipboardBlock({ block: blk, exercises: exs });
              setAutosaveStatus(`Bloque "${blk.name}" copiado al portapapeles`);
            }}
            onPasteBlockFromClipboard={() => {
              if (!clipboardBlock || !canEdit) return;
              const newBlockId = `blk_paste_${Date.now()}`;
              handleChangeActiveWorkout((prev) => {
                const pastedBlk: LabWorkoutBlock = {
                  ...clipboardBlock.block,
                  id: newBlockId,
                  order: prev.blocks.length,
                };
                const pastedSlots: LabWorkoutExercise[] = clipboardBlock.exercises.map(
                  (e, i) => ({
                    ...e,
                    id: `slot_paste_${Date.now()}_${i}`,
                    blockId: newBlockId,
                  })
                );
                const blocks = [...prev.blocks, pastedBlk];
                const dur = blocks.reduce((acc, b) => acc + b.durationMin, 0);
                return {
                  ...prev,
                  blocks,
                  exercises: [...prev.exercises, ...pastedSlots],
                  estimatedDurationMin: dur,
                  endTime: computeEndTimeFromStart(prev.startTime, dur),
                };
              });
            }}
            onSaveExerciseConfigPreset={(preset: WorkoutExerciseConfigPreset) => {
              setLabStore((prev) => {
                const next: TrainingLabStore = {
                  ...prev,
                  savedExerciseConfigs: [preset, ...prev.savedExerciseConfigs].slice(0, 50),
                };
                saveTrainingLabStore(activeInstitution.id, next);
                return next;
              });
              setAutosaveStatus(`Preset "${preset.label}" guardado`);
            }}
            onRegisterNewMediaAsset={(asset) => {
              setMediaAssets((prev) => {
                const next = [asset, ...prev];
                saveLocalMediaAssets(activeInstitution.id, next);
                return next;
              });
            }}
          />
        )}

        {view === 'field' && (
          <FieldExecutionCockpit
            isDark={isDark}
            canEdit={canEdit}
            workout={activeWorkout}
            exerciseCatalog={exercises}
            mediaAssets={mediaAssets}
            isFullscreen={false}
            onUpdateWorkout={handleChangeActiveWorkout}
            onFinishWorkoutOpenSummary={handleFinalizeSession}
            onOpenFullscreenHUD={() => setLiveHudOpen(true)}
            onOpenSmartQR={() =>
              openSmartQR({
                code: `SPORTPRO-ENT:${activeWorkout.id}`,
                type: 'attendance',
                institutionId: activeInstitution.id,
                targetId: activeWorkout.id,
                title: `Check-In Campo · ${activeWorkout.teamName}`,
                subtitle: `${activeWorkout.title || activeWorkout.code} · ${activeWorkout.dateISO}`,
                metadata: {
                  Lugar: activeWorkout.venue,
                  Duracion: `${activeWorkout.estimatedDurationMin} min`,
                },
              })
            }
            onSendLoadToScience={(avgRpe, actualLoadAu, presentCount) => {
              void createModuleItem({
                moduleId: 'telemetria_gps',
                areaId: 'area_rendimiento',
                title: `Carga Campo · ${activeWorkout.teamName} (${activeWorkout.code})`,
                subtitle: `${presentCount} atletas presentes · RPE medio ${avgRpe}/10 · ${activeWorkout.venue}`,
                category: activeWorkout.mdTag,
                status: avgRpe >= 8.5 ? 'Atención Carga' : 'Registrado',
                metricValue: `${actualLoadAu} AU`,
                dateStr: activeWorkout.dateISO,
              });
              addNotification({
                title: `Carga enviada a Ciencias del Deporte (${activeWorkout.teamName})`,
                body: `${presentCount} atletas evaluados · RPE ${avgRpe}/10 · ${actualLoadAu} AU totales.`,
                level: avgRpe >= 8.5 ? 'warning' : 'info',
                moduleId: 'telemetria_gps',
              });
              setAutosaveStatus(`Carga ${actualLoadAu} AU enviada a Ciencias del Deporte`);
            }}
          />
        )}

        {view === 'whiteboard' && (
          <TrainingLabWhiteboard
            isDark={isDark}
            canEdit={canEdit}
            diagrams={activeWorkout.diagrams}
            onSaveDiagram={(diag) =>
              handleChangeActiveWorkout((p) => {
                const exists = p.diagrams.some((d) => d.id === diag.id);
                return {
                  ...p,
                  diagrams: exists
                    ? p.diagrams.map((d) => (d.id === diag.id ? diag : d))
                    : [diag, ...p.diagrams],
                };
              })
            }
            onDeleteDiagram={(id) =>
              handleChangeActiveWorkout((p) => ({
                ...p,
                diagrams: p.diagrams.filter((d) => d.id !== id),
              }))
            }
            onToggleAttachDiagram={(id) =>
              handleChangeActiveWorkout((p) => ({
                ...p,
                diagrams: p.diagrams.map((d) =>
                  d.id === id ? { ...d, attachedToWorkout: !d.attachedToWorkout } : d
                ),
              }))
            }
          />
        )}

        {view === 'multimedia' && (
          <TrainingLabMediaPanel
            isDark={isDark}
            canEdit={canEdit}
            institutionId={activeInstitution.id}
            uploadedByName={user?.displayName || activeWorkout.headCoach}
            workout={activeWorkout}
            allMediaAssets={mediaAssets}
            onRegisterNewMediaAsset={(asset) => {
              setMediaAssets((prev) => {
                const next = [asset, ...prev];
                saveLocalMediaAssets(activeInstitution.id, next);
                return next;
              });
            }}
            onReplaceMediaAsset={(oldId, newAsset) => {
              setMediaAssets((prev) => {
                const next = prev.map((m) => (m.id === oldId ? newAsset : m));
                saveLocalMediaAssets(activeInstitution.id, next);
                return next;
              });
            }}
            onUpdateWorkoutMedia={(nextIds, nextLinks) =>
              handleChangeActiveWorkout((p) => ({
                ...p,
                mediaAssetIds: nextIds,
                mediaLinks: nextLinks,
              }))
            }
            onUpdateAssetMetadata={(id, patch) => {
              setMediaAssets((prev) => {
                const next = prev.map((m) => (m.id === id ? { ...m, ...patch } : m));
                saveLocalMediaAssets(activeInstitution.id, next);
                return next;
              });
            }}
          />
        )}

        {view === 'execution' && (
          <TrainingLabPostExecutionPanel
            isDark={isDark}
            canEdit={canEdit}
            isAthleteRole={isAthleteRole}
            athleteUid={user?.uid || user?.displayName || ''}
            workout={activeWorkout}
            onChangeWorkout={handleChangeActiveWorkout}
            onFinalizeSession={handleFinalizeSession}
          />
        )}

        {view === 'history' && (
          <div
            className={`p-5 ${cardBg}`}
            style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
          >
            <h3 className="font-display mb-3 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-rose-500">
              <History className="h-4 w-4" />
              Historial de Versiones & Cambios
            </h3>
            {labStore.history.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Aún no se registraron movimientos de auditoría en Training Lab.
              </p>
            ) : (
              <div className="space-y-2">
                {labStore.history.map((h) => (
                  <div
                    key={h.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                      isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50/90'
                    }`}
                  >
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tabular-nums text-rose-500">
                        {h.action} · v{h.version}
                      </span>
                      <p className="font-bold">{h.workoutTitle}</p>
                      <p className="text-slate-400">{h.summary}</p>
                    </div>
                    <div className="text-right text-[11px] text-slate-400">
                      <p>{h.actorName} ({h.actorRole})</p>
                      <p className="font-mono tabular-nums">{h.createdAtISO.slice(0, 16).replace('T', ' ')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <div className="space-y-5">
      {/* HOME DASHBOARD (stays mounted behind the constrained Session Design floating window) */}
      {(view === 'home' || isConstrainedWindow) && (
        <TrainingLabHome
          isDark={isDark}
          canEdit={canEdit}
          institutionId={activeInstitution.id}
          institutionName={activeInstitution.name}
          workouts={labStore.workouts}
          templates={labStore.templates}
          exerciseCount={exercises.length}
          mediaCount={mediaAssets.length}
          disciplines={registry.disciplines}
          activeCategories={registry.categories}
          allCategories={registry.allCategories}
          trainingAreas={registry.areas}
          moduleItems={moduleItems}
          exercises={exercises}
          plans={plansLite}
          plannedSessions={planningStore.sessions}
          selectedSportId={selectedSportId}
          selectedCategoryId={selectedCategoryId}
          selectedAreaId={selectedAreaId}
          selectedSubareaId={selectedSubareaId}
          onSelectSport={setSelectedSportId}
          onSelectCategory={setSelectedCategoryId}
          onSelectArea={(aid, sid) => {
            setSelectedAreaId(aid);
            setSelectedSubareaId(sid ?? null);
          }}
          onOpenExternalModule={(targetMod, ctx) =>
            navigateWithContext({
              targetModuleId: targetMod,
              sportId: ctx.sportId,
              categoryId: ctx.categoryId,
              areaId: ctx.areaId,
              subareaId: ctx.subareaId,
              action: ctx.action || 'open_category',
            })
          }
          onConfigureAreas={(catId) =>
            navigateWithContext({
              targetModuleId: 'categorias',
              categoryId: catId,
              action: 'open_category',
            })
          }
          onCreateNew={handleCreateBlankWorkout}
          onCreateFromTemplate={handleCreateFromTemplate}
          onOpenWorkout={(id, startLive) => {
            setActiveWorkoutId(id);
            setView('builder');
            setSessionWindowOpen(true);
            if (startLive) setLiveHudOpen(true);
          }}
          onDuplicateWorkout={handleDuplicateWorkout}
          onDeleteWorkout={handleDeleteWorkout}
          onToggleFavoriteWorkout={(id) => {
            setLabStore((prev) => {
              const next: TrainingLabStore = {
                ...prev,
                workouts: prev.workouts.map((w) =>
                  w.id === id ? { ...w, isFavorite: !w.isFavorite } : w
                ),
              };
              saveTrainingLabStore(activeInstitution.id, next);
              return next;
            });
          }}
          onToggleFavoriteTemplate={(tplId) => {
            setLabStore((prev) => {
              const next: TrainingLabStore = {
                ...prev,
                templates: prev.templates.map((t) =>
                  t.id === tplId ? { ...t, isFavorite: !t.isFavorite } : t
                ),
              };
              saveTrainingLabStore(activeInstitution.id, next);
              return next;
            });
          }}
          onDeleteTemplate={(tpl) => {
            setLabStore((prev) => {
              const next: TrainingLabStore = {
                ...prev,
                templates: prev.templates.filter((t) => t.id !== tpl.id),
              };
              saveTrainingLabStore(activeInstitution.id, next);
              return next;
            });
          }}
          onOpenExerciseLibrary={() =>
            navigateWithContext({
              targetModuleId: 'ejercicios',
              sportId: selectedSportId || undefined,
              categoryId: selectedCategoryId || undefined,
              areaId: selectedAreaId || undefined,
              action: 'open_category',
            })
          }
          onOpenMultimediaCenter={() => {
            if (activeWorkout) {
              setView('multimedia');
              setSessionWindowOpen(true);
            } else {
              navigateTo('planificaciones');
            }
          }}
          onOpenAiDraftModal={() => setAiModalOpen(true)}
          onEnterCategoryExercises={handleEnterCategoryExercisesWindow}
          onOpenBlockExercises={handleOpenBlockExercisesWindow}
        />
      )}

      {/* CONSTRAINED FLOATING WINDOW FOR SESSION PLANNING & DESIGN */}
      {isConstrainedWindow && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Planificación y Diseño de Sesión"
        >
          <div
            className={`flex max-h-[90vh] w-[min(94vw,1060px)] max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${
              isDark
                ? 'border-white/[0.12] bg-[#0B0E14] text-slate-100'
                : 'border-slate-200/90 bg-slate-50 text-slate-900'
            }`}
          >
            <div className="shrink-0">{renderStudioHeaderBar()}</div>
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
              {renderActiveStudioViewBody()}
            </div>
          </div>
        </div>
      )}

      {/* INLINE STUDIO VIEW (Direct field execution / non-windowed studio views) */}
      {view !== 'home' && !isConstrainedWindow && activeWorkout && (
        <div className="space-y-5">
          {renderStudioHeaderBar()}
          {renderActiveStudioViewBody()}
        </div>
      )}

      {/* MULTI-SELECT EXERCISE PICKER MODAL */}
      {pickerBlock && (
        <ExerciseLibraryPickerModal
          isOpen={Boolean(pickerBlock)}
          isDark={isDark}
          institutionId={activeInstitution.id}
          exercises={exercises}
          mediaAssets={mediaAssets}
          targetBlockName={pickerBlock.name}
          multiSelectMode={true}
          centralDisciplines={registry.disciplines}
          centralCategories={registry.categories}
          centralAreas={registry.areas}
          preferredSportId={activeWorkout?.sportId || selectedSportId || null}
          preferredCategoryId={activeWorkout?.categoryId || selectedCategoryId || null}
          preferredAreaId={activeWorkout?.areaId || selectedAreaId || null}
          onClose={() => setPickerBlock(null)}
          onSelectExercise={(ex) => {
            handleBatchAddExercisesToBlock([ex]);
            setPickerBlock(null);
          }}
          onSelectMultiple={(list) => {
            handleBatchAddExercisesToBlock(list);
          }}
          onToggleFavorite={(exId) => {
            const next = exercises.map((e) =>
              e.id === exId ? { ...e, isFavorite: !e.isFavorite } : e
            );
            onExercisesUpdated(next);
            saveSharedExercises(activeInstitution.id, next);
          }}
          onCreateCustomExercise={(created) => {
            const next = [created, ...exercises];
            onExercisesUpdated(next);
            saveSharedExercises(activeInstitution.id, next);
          }}
          onAddMediaAssets={(newAssets) => {
            setMediaAssets((prev) => {
              const map = new Map(prev.map((m) => [m.id, m]));
              newAssets.forEach((a) => map.set(a.id, a));
              const next = Array.from(map.values());
              saveLocalMediaAssets(activeInstitution.id, next);
              return next;
            });
          }}
        />
      )}

      {/* FULL-SCREEN LIVE TRAINING HUD */}
      {activeWorkout && (
        <LiveTrainingHUD
          isOpen={liveHudOpen}
          workout={activeWorkout}
          exerciseCatalog={exercises}
          mediaAssets={mediaAssets}
          onClose={() => setLiveHudOpen(false)}
          onUpdateWorkout={handleChangeActiveWorkout}
          onFinishWorkoutOpenSummary={() => {
            setLiveHudOpen(false);
            handleFinalizeSession();
          }}
          onOpenSmartQR={() =>
            openSmartQR({
              code: `SPORTPRO-ENT:${activeWorkout.id}`,
              type: 'attendance',
              institutionId: activeInstitution.id,
              targetId: activeWorkout.id,
              title: `Check-In Campo · ${activeWorkout.teamName}`,
              subtitle: `${activeWorkout.title || activeWorkout.code} · ${activeWorkout.dateISO}`,
              metadata: {
                Lugar: activeWorkout.venue,
                Duracion: `${activeWorkout.estimatedDurationMin} min`,
              },
            })
          }
          onSendLoadToScience={(avgRpe, actualLoadAu, presentCount) => {
            void createModuleItem({
              moduleId: 'telemetria_gps',
              areaId: 'area_rendimiento',
              title: `Carga Campo · ${activeWorkout.teamName} (${activeWorkout.code})`,
              subtitle: `${presentCount} atletas presentes · RPE medio ${avgRpe}/10 · ${activeWorkout.venue}`,
              category: activeWorkout.mdTag,
              status: avgRpe >= 8.5 ? 'Atención Carga' : 'Registrado',
              metricValue: `${actualLoadAu} AU`,
              dateStr: activeWorkout.dateISO,
            });
            addNotification({
              title: `Carga enviada a Ciencias del Deporte (${activeWorkout.teamName})`,
              body: `${presentCount} atletas evaluados · RPE ${avgRpe}/10 · ${actualLoadAu} AU totales.`,
              level: avgRpe >= 8.5 ? 'warning' : 'info',
              moduleId: 'telemetria_gps',
            });
          }}
        />
      )}

      {/* PREVIEW MODAL */}
      {activeWorkout && (
        <TrainingLabPreviewModal
          isOpen={previewOpen}
          isDark={isDark}
          workout={activeWorkout}
          mediaAssets={mediaAssets}
          crestUrl={activeInstitution.logoUrl}
          onClose={() => setPreviewOpen(false)}
        />
      )}

      {/* EXPORT MODAL */}
      {activeWorkout && (
        <TrainingLabExportModal
          isOpen={exportOpen}
          isDark={isDark}
          workout={activeWorkout}
          mediaAssets={mediaAssets}
          crestUrl={activeInstitution.logoUrl}
          onClose={() => setExportOpen(false)}
          onExportComplete={(fmt) =>
            setAutosaveStatus(`Exportado ${fmt} (${activeWorkout.code})`)
          }
        />
      )}

      {/* AI TRAINING LAB MODAL */}
      {activeWorkout && (
        <TrainingLabAIModal
          isOpen={aiModalOpen}
          isDark={isDark}
          institutionName={activeInstitution.name}
          userKey={user?.uid || 'coach'}
          workout={activeWorkout}
          exerciseCatalog={exercises}
          onClose={() => setAiModalOpen(false)}
          onConfirmApplyProposal={handleApplyAiProposal}
        />
      )}

      {/* SAVE AS TEMPLATE MODAL */}
      {saveTemplateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${
              isDark ? 'border-white/[0.12] bg-[#121722] text-slate-100' : 'border-slate-200/90 bg-white text-slate-900'
            }`}
          >
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-rose-500">
              Guardar Entrenamiento como Plantilla
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold">Nombre de plantilla</label>
                <input
                  type="text"
                  value={templateNameDraft}
                  onChange={(e) => setTemplateNameDraft(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 focus:border-rose-500 focus:outline-none ${
                    isDark ? 'border-white/[0.10] bg-[#0B0E14] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Ámbito</label>
                <select
                  value={templateScopeDraft}
                  onChange={(e) => setTemplateScopeDraft(e.target.value as 'personal' | 'institutional')}
                  className={`w-full rounded-xl border px-3 py-2 focus:border-rose-500 focus:outline-none ${
                    isDark ? 'border-white/[0.10] bg-[#0B0E14] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  <option value="personal">Personal (Solo mi biblioteca)</option>
                  <option value="institutional">Institucional (Cuerpo técnico del club)</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveTemplateOpen(false)}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  isDark ? 'border-white/[0.10] bg-[#0B0E14] text-slate-300 hover:bg-[#182032]' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveAsTemplate}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-500"
              >
                Guardar Plantilla
              </button>
            </div>
          </div>
        </div>
      )}

      <CategoryExercisesFullWindow
        isOpen={Boolean(categoryWindowTarget)}
        isDark={isDark}
        target={categoryWindowTarget}
        exercises={exercises}
        mediaAssets={mediaAssets}
        disciplines={registry.allDisciplines}
        categories={registry.allCategories}
        areas={registry.areas}
        collections={exerciseProMeta.collections}
        progressions={exerciseProMeta.progressions}
        variants={exerciseProMeta.variants}
        useExerciseLabel={
          activeWorkout
            ? `+ Usar en "${activeWorkout.title || activeWorkout.code}"`
            : '+ Crear Sesión en Lab'
        }
        onClose={() => setCategoryWindowTarget(null)}
        onToggleFavorite={(exId) => {
          const next = exercises.map((e) =>
            e.id === exId ? { ...e, isFavorite: !e.isFavorite } : e
          );
          onExercisesUpdated(next);
          saveSharedExercises(activeInstitution.id, next);
        }}
        onBindToCategory={handleBindExerciseToCategory}
        onCreateNewInContext={(ctx) => {
          setCategoryWindowTarget(null);
          navigateWithContext({
            targetModuleId: 'ejercicios',
            sportId: ctx.sportId || undefined,
            categoryId: ctx.categoryId || undefined,
            areaId: ctx.areaId || undefined,
            subareaId: ctx.subareaId || undefined,
            action: 'create_exercise',
          });
        }}
        onUseExercise={handleUseExerciseInLab}
        onNavigateModule={(mod, ctx) => {
          setCategoryWindowTarget(null);
          navigateWithContext({
            targetModuleId: mod,
            sportId: ctx.sportId,
            categoryId: ctx.categoryId,
            areaId: ctx.areaId,
            subareaId: ctx.subareaId,
            action: 'open_category',
          });
        }}
      />
    </div>
  );
};
