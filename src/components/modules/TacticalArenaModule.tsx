import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookmarkPlus,
  Camera,
  ChevronDown,
  ChevronRight,
  Circle,
  Compass,
  Copy,
  Crosshair,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Flag,
  FolderOpen,
  Grid,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer,
  MoveRight,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Settings2,
  Shield,
  SkipBack,
  SkipForward,
  Sliders,
  Square,
  Target,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import {
  BallKeypoint,
  CameraPresetId,
  FieldObjectKind,
  GraphicsQualityTier,
  LightingTimeMode,
  PlayerActionType,
  PlayerLineGroup,
  SPORT_FIELD_SPECS,
  SavedCameraBookmark,
  StadiumEnvironmentType,
  StagePlaybackSpeed,
  TacticalAnimationStage,
  TacticalArenaProject,
  TacticalBall,
  TacticalFieldObject,
  TacticalPlayer,
  TacticalSportId,
  buildTeamFromFormation,
  calculateProgrammedAnalytics,
  compressTacticalDataUrl,
  convertExerciseItemToArenaProject,
  createEmptyTacticalProject,
  deleteTacticalArenaProject,
  deleteTacticalArenaProjectFromFirestore,
  evaluateSimulationAtTime,
  loadTacticalArenaProjects,
  loadTacticalArenaProjectsFromFirestore,
  mergeTacticalProjectsByRecency,
  renderTacticalProjectThumbnailDataUrl,
  saveArenaProjectToSharedExercises,
  saveTacticalArenaProjects,
  syncTacticalArenaProjectToFirestore,
  upsertTacticalArenaProject,
} from '../../lib/tacticalArenaUtils';
import {
  applyStartStateFromPreviousStage,
  buildSequenceMergedProject,
  computeSequenceTimeline,
  createNextStageFromStage,
  deleteStageById,
  duplicateProjectWithSequence,
  duplicateStage,
  ensureProjectHasStages,
  pasteStageAfter,
  projectStageToArenaProject,
  propagateContinuityFrom,
  reorderStages,
  rescaleStageDuration,
  setPlayerStageSpeedType,
  syncProjectWithActiveStage,
  togglePlayerStationaryInStage,
} from '../../lib/tacticalSequenceUtils';
import { loadSharedExercises } from '../../lib/planningUtils';
import {
  ArenaToolId,
  SelectedEntityRef,
  TacticalArena3DHandle,
  TacticalArena3DStage,
} from './tactical/TacticalArena3DStage';
import { TacticalArena2DBoard } from './tactical/TacticalArena2DBoard';
import {
  TacticalArenaAnalyticsModal,
  TacticalArenaDetailsModal,
  TacticalArenaExportModal,
  TacticalArenaHubModal,
} from './tactical/TacticalArenaHubAndModals';
import {
  TacticalSequenceInspectorTab,
  TacticalSequenceStrip,
} from './tactical/TacticalSequencePanel';

interface TacticalArenaModuleProps {
  moduleId: 'tactica' | 'abp_balon_parado';
}

function formatTimeSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export const TacticalArenaModule: React.FC<TacticalArenaModuleProps> = ({ moduleId }) => {
  const {
    user,
    activeInstitution,
    createModuleItem,
    updateModuleItem,
    moduleItems,
    moduleHandoff,
    clearModuleHandoff,
    navigateWithContext,
  } = useSportPro();

  const { categories } = useUnifiedCategoryRegistry(activeInstitution.id);
  const readOnly =
    user?.role === 'Atleta/Deportista' || user?.role === 'Alumno' || user?.role === 'Cliente';

  // Projects store
  const buildFallbackEmpty = useCallback(
    () =>
      createEmptyTacticalProject(
        activeInstitution.id,
        activeInstitution.name,
        activeInstitution.crestInitials,
        activeInstitution.primaryColor,
        moduleId
      ),
    [
      activeInstitution.id,
      activeInstitution.name,
      activeInstitution.crestInitials,
      activeInstitution.primaryColor,
      moduleId,
    ]
  );

  const [projects, setProjects] = useState<TacticalArenaProject[]>(() =>
    loadTacticalArenaProjects(
      activeInstitution.id,
      activeInstitution.name,
      activeInstitution.crestInitials,
      activeInstitution.primaryColor,
      moduleId
    )
  );
  const [project, setProject] = useState<TacticalArenaProject>(() => {
    const list = loadTacticalArenaProjects(
      activeInstitution.id,
      activeInstitution.name,
      activeInstitution.crestInitials,
      activeInstitution.primaryColor,
      moduleId
    );
    const chosen =
      moduleId === 'abp_balon_parado'
        ? list.find((p) => p.moduleOrigin === 'abp_balon_parado') || list[0] || buildFallbackEmpty()
        : list[0] || buildFallbackEmpty();
    return ensureProjectHasStages(chosen).project;
  });
  const hasDirtyProjectRef = useRef(false);
  const lastCloudSyncRef = useRef<string>('');

  // Reload projects when activeInstitution changes (local + Firestore merge)
  useEffect(() => {
    const localList = loadTacticalArenaProjects(
      activeInstitution.id,
      activeInstitution.name,
      activeInstitution.crestInitials,
      activeInstitution.primaryColor,
      moduleId
    );
    hasDirtyProjectRef.current = false;
    setProjects(localList);
    const chosen =
      moduleId === 'abp_balon_parado'
        ? localList.find((p) => p.moduleOrigin === 'abp_balon_parado') || localList[0] || buildFallbackEmpty()
        : localList[0] || buildFallbackEmpty();
    setProject(ensureProjectHasStages(chosen).project);

    let cancelled = false;
    loadTacticalArenaProjectsFromFirestore(activeInstitution.id)
      .then((cloudList) => {
        if (cancelled || cloudList.length === 0) return;
        const merged = mergeTacticalProjectsByRecency(localList, cloudList);
        saveTacticalArenaProjects(activeInstitution.id, merged);
        setProjects(merged);
        if (!hasDirtyProjectRef.current) {
          setProject((prev) => {
            const updatedCurrent = merged.find((m) => m.id === prev.id);
            if (updatedCurrent) return ensureProjectHasStages(updatedCurrent).project;
            if (localList.length === 0) {
              const pick =
                moduleId === 'abp_balon_parado'
                  ? merged.find((p) => p.moduleOrigin === 'abp_balon_parado') || merged[0] || prev
                  : merged[0] || prev;
              return ensureProjectHasStages(pick).project;
            }
            return ensureProjectHasStages(prev).project;
          });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [activeInstitution.id, moduleId, buildFallbackEmpty]);

  // Undo / Redo Stacks
  const undoStackRef = useRef<TacticalArenaProject[]>([]);
  const redoStackRef = useRef<TacticalArenaProject[]>([]);
  const [historyTick, setHistoryTick] = useState(0);

  const commitProject = useCallback(
    (updater: (prev: TacticalArenaProject) => TacticalArenaProject, recordHistory = true) => {
      hasDirtyProjectRef.current = true;
      setProject((prev) => {
        const ensuredPrev = ensureProjectHasStages(prev).project;
        if (recordHistory) {
          undoStackRef.current = [...undoStackRef.current.slice(-29), ensuredPrev];
          redoStackRef.current = [];
          setHistoryTick((t) => t + 1);
        }
        const rawNext = updater(ensuredPrev);
        const nowISO = new Date().toISOString();
        // If updater directly mutated stages, keep it as-is (normalized).
        if (rawNext.stages !== ensuredPrev.stages) {
          return { ...ensureProjectHasStages(rawNext).project, updatedAtISO: nowISO };
        }
        // Otherwise mirror root entity changes into the active stage and propagate forward continuity!
        const rootEntitiesChanged =
          rawNext.players !== ensuredPrev.players ||
          rawNext.balls !== ensuredPrev.balls ||
          rawNext.objects !== ensuredPrev.objects ||
          rawNext.zones !== ensuredPrev.zones ||
          rawNext.strokes !== ensuredPrev.strokes ||
          rawNext.durationSec !== ensuredPrev.durationSec;
        if (rootEntitiesChanged && rawNext.stages && rawNext.stages.length > 0) {
          const activeId = rawNext.activeStageId || rawNext.stages[0].id;
          const activeIdx = Math.max(
            0,
            rawNext.stages.findIndex((s) => s.id === activeId)
          );
          const updatedStages = rawNext.stages.map((st, idx) =>
            idx === activeIdx
              ? {
                  ...st,
                  durationSec: rawNext.durationSec,
                  players: rawNext.players,
                  balls: rawNext.balls,
                  objects: rawNext.objects,
                  zones: rawNext.zones,
                  strokes: rawNext.strokes,
                }
              : st
          );
          const finalStages =
            rawNext.players !== ensuredPrev.players || rawNext.balls !== ensuredPrev.balls
              ? propagateContinuityFrom(updatedStages, activeIdx, rawNext.sportId)
              : updatedStages;
          return {
            ...rawNext,
            stages: finalStages,
            activeStageId: activeId,
            updatedAtISO: nowISO,
          };
        }
        return { ...rawNext, updatedAtISO: nowISO };
      });
    },
    []
  );

  // Auto-persist active project into localStorage safely debounced (only after user edit)
  useEffect(() => {
    if (!hasDirtyProjectRef.current) return;
    const t = window.setTimeout(() => {
      const updated = upsertTacticalArenaProject(activeInstitution.id, project);
      setProjects(updated);
    }, 500);
    return () => window.clearTimeout(t);
  }, [project, activeInstitution.id]);

  // Auto-sync dirty changes to Firestore debounced (2.5s) skipping duplicate payloads
  useEffect(() => {
    if (!hasDirtyProjectRef.current || readOnly) return;
    const sig = `${project.id}:${project.updatedAtISO}:${project.stages?.length || 1}`;
    if (lastCloudSyncRef.current === sig) return;
    const t = window.setTimeout(() => {
      lastCloudSyncRef.current = sig;
      void syncTacticalArenaProjectToFirestore(activeInstitution.id, project).catch(() => undefined);
    }, 2500);
    return () => window.clearTimeout(t);
  }, [project, activeInstitution.id, readOnly]);

  // Consume Module Handoff (e.g., opening an Exercise in Pizarra Táctica PRO)
  useEffect(() => {
    if (!moduleHandoff) return;
    if (moduleHandoff.targetModuleId !== 'tactica' && moduleHandoff.targetModuleId !== 'abp_balon_parado') {
      return;
    }
    if (moduleHandoff.exerciseId) {
      const exList = loadSharedExercises(activeInstitution.id);
      const ex = exList.find((e) => e.id === moduleHandoff.exerciseId);
      if (ex) {
        const conv = convertExerciseItemToArenaProject(
          ex,
          activeInstitution.id,
          activeInstitution.name,
          activeInstitution.crestInitials,
          activeInstitution.primaryColor
        );
        setProject(conv);
        clearModuleHandoff();
        return;
      }
    }
    clearModuleHandoff();
  }, [moduleHandoff, activeInstitution.id, clearModuleHandoff]);

  // Viewport & Playback State
  const stage3DRef = useRef<TacticalArena3DHandle | null>(null);
  const arenaRootRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [topNavTab, setTopNavTab] = useState<'vista' | 'simulacion' | 'analisis'>('vista');
  const [activeTool, setActiveTool] = useState<ArenaToolId>('move');
  const [drawColor, setDrawColor] = useState('#C83246');
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntityRef | null>(null);
  const [newKeypointAction, setNewKeypointAction] = useState<PlayerActionType>('correr');
  const [newKeypointDirection, setNewKeypointDirection] = useState<'derecha' | 'izquierda' | 'arriba' | 'abajo' | 'arriba-derecha' | 'arriba-izquierda' | 'abajo-derecha' | 'abajo-izquierda'>('derecha');

  // Timeline / Sequential Simulation State
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playMode, setPlayMode] = useState<'sequence' | 'single'>('sequence');
  const [playbackSpeed, setPlaybackSpeed] = useState<StagePlaybackSpeed>(
    () => (project.sequencePlaybackSpeed || 1) as StagePlaybackSpeed
  );
  const [simMode, setSimMode] = useState<'Normal' | 'Bucle' | 'Cinematica'>('Normal');
  const [simEnabled, setSimEnabled] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingSequence, setIsRecordingSequence] = useState(false);
  const [isInTransitionPause, setIsInTransitionPause] = useState(false);
  const [pauseRemainingSec, setPauseRemainingSec] = useState(0);
  const [sequenceFinished, setSequenceFinished] = useState(false);
  const [transitionOverlayAlpha, setTransitionOverlayAlpha] = useState(0);
  const [clipboardStage, setClipboardStage] = useState<TacticalAnimationStage | null>(null);
  const [copyDrawingsOnNewStage, setCopyDrawingsOnNewStage] = useState(false);

  // Camera & HUD Panels
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('general');
  const [camAllowZoom, setCamAllowZoom] = useState(true);
  const [camAllowRotate, setCamAllowRotate] = useState(true);
  const [camAllowPan, setCamAllowPan] = useState(true);
  const [showCamWidget, setShowCamWidget] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(false);
  const [showPlaybookPanel, setShowPlaybookPanel] = useState(false);
  const [rightPanelTab, setRightPanelTab] = useState<'plantel' | 'editor' | 'secuencia' | 'estadio'>('plantel');
  const [zenMode, setZenMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [collapsedLines, setCollapsedLines] = useState<Record<string, boolean>>({});

  // Modals & Toast
  const [hubOpen, setHubOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 2800);
  };

  // Derived active stage & sequence timeline (always valid even for legacy plays)
  const stageState = useMemo(() => ensureProjectHasStages(project), [project]);
  const stages = stageState.stages;
  const activeStage = stageState.activeStage;
  const activeStageIndex = stageState.activeStageIndex;
  const activeStageAsProject = useMemo(
    () => projectStageToArenaProject(project, activeStage),
    [project, activeStage]
  );
  const timelineSummary = useMemo(
    () => computeSequenceTimeline(stages, playbackSpeed),
    [stages, playbackSpeed]
  );

  // Refs for smooth sequential RAF engine without stale closures
  const stagesRef = useRef(stages);
  stagesRef.current = stages;
  const activeStageIdxRef = useRef(activeStageIndex);
  activeStageIdxRef.current = activeStageIndex;
  const pauseRemRef = useRef(pauseRemainingSec);
  pauseRemRef.current = pauseRemainingSec;
  const isInPauseRef = useRef(isInTransitionPause);
  isInPauseRef.current = isInTransitionPause;
  const isRecSeqRef = useRef(isRecordingSequence);
  isRecSeqRef.current = isRecordingSequence;
  const currentTimeRef = useRef(currentTimeSec);
  currentTimeRef.current = currentTimeSec;

  const triggerTransitionFlash = useCallback((type: TacticalAnimationStage['transitionType']) => {
    if (type === 'fundido') setTransitionOverlayAlpha(0.58);
    else if (type === 'suave') setTransitionOverlayAlpha(0.24);
  }, []);

  // Decay transition fade overlay smoothly
  useEffect(() => {
    if (transitionOverlayAlpha <= 0.01) return;
    const t = window.setTimeout(() => {
      setTransitionOverlayAlpha((a) => (a < 0.04 ? 0 : a * 0.55));
    }, 32);
    return () => window.clearTimeout(t);
  }, [transitionOverlayAlpha]);

  const stopAndDownloadSequenceRecording = useCallback(async () => {
    if (!stage3DRef.current) return;
    const blob = await stage3DRef.current.stopRecordingWebM();
    setIsRecording(false);
    setIsRecordingSequence(false);
    if (blob && blob.size > 0) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.title.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}_secuencia.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Video WebM de la secuencia completa descargado.');
    }
  }, [project.title]);

  const activateStageByIndex = useCallback((idx: number, resetTime = true) => {
    const list = stagesRef.current;
    const clamped = Math.max(0, Math.min(list.length - 1, idx));
    const target = list[clamped];
    if (!target) return;
    setProject((prev) => syncProjectWithActiveStage(prev, stagesRef.current, target.id));
    if (resetTime) {
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
    }
  }, []);

  // Sequential Playback Loop synced cleanly across 2D & 3D
  useEffect(() => {
    if (!isPlaying || !simEnabled) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const list = stagesRef.current;
      const curIdx = activeStageIdxRef.current;
      const curStage = list[curIdx];
      if (!curStage) {
        setIsPlaying(false);
        return;
      }

      if (isInPauseRef.current) {
        const nextPause = pauseRemRef.current - rawDt * playbackSpeed;
        if (nextPause <= 0) {
          isInPauseRef.current = false;
          setIsInTransitionPause(false);
          setPauseRemainingSec(0);
          triggerTransitionFlash(curStage.transitionType);
          activateStageByIndex(curIdx + 1, true);
        } else {
          pauseRemRef.current = nextPause;
          setPauseRemainingSec(nextPause);
        }
        raf = requestAnimationFrame(tick);
        return;
      }

      const effSpeed = Math.max(0.25, (curStage.speedMultiplier || 1) * playbackSpeed);
      const nextT = currentTimeRef.current + rawDt * effSpeed;

      if (nextT >= curStage.durationSec) {
        if (playMode === 'single') {
          if (simMode === 'Bucle' || simMode === 'Cinematica') {
            currentTimeRef.current = 0;
            setCurrentTimeSec(0);
          } else {
            currentTimeRef.current = curStage.durationSec;
            setCurrentTimeSec(curStage.durationSec);
            setIsPlaying(false);
            return;
          }
        } else {
          // Sequential mode
          if (curIdx < list.length - 1) {
            if (curStage.pauseAfterSec > 0) {
              currentTimeRef.current = curStage.durationSec;
              setCurrentTimeSec(curStage.durationSec);
              isInPauseRef.current = true;
              pauseRemRef.current = curStage.pauseAfterSec;
              setIsInTransitionPause(true);
              setPauseRemainingSec(curStage.pauseAfterSec);
            } else {
              triggerTransitionFlash(curStage.transitionType);
              activateStageByIndex(curIdx + 1, true);
            }
          } else {
            // Reached end of final stage
            if (isRecSeqRef.current) {
              currentTimeRef.current = curStage.durationSec;
              setCurrentTimeSec(curStage.durationSec);
              setIsPlaying(false);
              setSequenceFinished(true);
              void stopAndDownloadSequenceRecording();
              return;
            }
            if (simMode === 'Bucle' || simMode === 'Cinematica') {
              triggerTransitionFlash(curStage.transitionType);
              activateStageByIndex(0, true);
            } else {
              currentTimeRef.current = curStage.durationSec;
              setCurrentTimeSec(curStage.durationSec);
              setIsPlaying(false);
              setSequenceFinished(true);
              return;
            }
          }
        }
      } else {
        currentTimeRef.current = nextT;
        setCurrentTimeSec(nextT);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [
    isPlaying,
    simEnabled,
    playbackSpeed,
    playMode,
    simMode,
    activateStageByIndex,
    triggerTransitionFlash,
    stopAndDownloadSequenceRecording,
  ]);

  // Sequence Action Handlers
  const handleSelectStage = useCallback(
    (stageId: string) => {
      setIsInTransitionPause(false);
      setPauseRemainingSec(0);
      setSequenceFinished(false);
      setIsPlaying(false);
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
      setProject((prev) => syncProjectWithActiveStage(prev, ensureProjectHasStages(prev).stages, stageId));
    },
    []
  );

  const handlePlayAll = useCallback(() => {
    const first = stagesRef.current[0];
    if (!first) return;
    setSimEnabled(true);
    setPlayMode('sequence');
    setSequenceFinished(false);
    setIsInTransitionPause(false);
    setPauseRemainingSec(0);
    setProject((prev) => syncProjectWithActiveStage(prev, ensureProjectHasStages(prev).stages, first.id));
    currentTimeRef.current = 0;
    setCurrentTimeSec(0);
    setIsPlaying(true);
  }, []);

  const handlePlaySingle = useCallback(() => {
    setSimEnabled(true);
    setPlayMode('single');
    setSequenceFinished(false);
    setIsInTransitionPause(false);
    setPauseRemainingSec(0);
    if (currentTimeRef.current >= activeStage.durationSec) {
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
    }
    setIsPlaying(true);
  }, [activeStage.durationSec]);

  const handlePauseResume = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (sequenceFinished) {
      handlePlayAll();
      return;
    }
    if (currentTimeRef.current >= activeStage.durationSec) {
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
    }
    setSimEnabled(true);
    setIsPlaying(true);
  }, [isPlaying, sequenceFinished, activeStage.durationSec, handlePlayAll]);

  const handleStopSequence = useCallback(() => {
    setIsPlaying(false);
    setIsInTransitionPause(false);
    setPauseRemainingSec(0);
    setSequenceFinished(false);
    currentTimeRef.current = 0;
    setCurrentTimeSec(0);
    if (isRecSeqRef.current) {
      void stopAndDownloadSequenceRecording();
    }
  }, [stopAndDownloadSequenceRecording]);

  const handleRestartSequence = useCallback(() => {
    const first = stagesRef.current[0];
    if (!first) return;
    setIsPlaying(false);
    setIsInTransitionPause(false);
    setPauseRemainingSec(0);
    setSequenceFinished(false);
    setProject((prev) => syncProjectWithActiveStage(prev, ensureProjectHasStages(prev).stages, first.id));
    currentTimeRef.current = 0;
    setCurrentTimeSec(0);
  }, []);

  const handlePrevStage = useCallback(() => {
    if (activeStageIndex <= 0) return;
    setIsPlaying(false);
    setIsInTransitionPause(false);
    setSequenceFinished(false);
    activateStageByIndex(activeStageIndex - 1, true);
  }, [activeStageIndex, activateStageByIndex]);

  const handleNextStage = useCallback(() => {
    if (activeStageIndex >= stages.length - 1) return;
    setIsPlaying(false);
    setIsInTransitionPause(false);
    setSequenceFinished(false);
    activateStageByIndex(activeStageIndex + 1, true);
  }, [activeStageIndex, stages.length, activateStageByIndex]);

  const handleGlobalSpeedChange = useCallback(
    (sp: StagePlaybackSpeed) => {
      setPlaybackSpeed(sp);
      commitProject((prev) => ({ ...prev, sequencePlaybackSpeed: sp }), false);
    },
    [commitProject]
  );

  const handleAddStage = useCallback(() => {
    if (readOnly) return;
    commitProject((prev) => {
      const { stages: curStages, activeStage: curActive, activeStageIndex: curIdx } =
        ensureProjectHasStages(prev);
      const newStage = createNextStageFromStage(curActive, curIdx + 1, prev.sportId, {
        copyDrawings: copyDrawingsOnNewStage,
      });
      const nextList = [...curStages];
      nextList.splice(curIdx + 1, 0, newStage);
      const propagated = propagateContinuityFrom(nextList, curIdx, prev.sportId);
      return syncProjectWithActiveStage(prev, propagated, newStage.id);
    });
    currentTimeRef.current = 0;
    setCurrentTimeSec(0);
    setSequenceFinished(false);
    showToast('Nueva etapa encadenada desde las posiciones finales anteriores.');
  }, [readOnly, commitProject, copyDrawingsOnNewStage]);

  const handleDuplicateStage = useCallback(
    (stageId: string) => {
      if (readOnly) return;
      commitProject((prev) => {
        const { stages: curStages } = ensureProjectHasStages(prev);
        const idx = curStages.findIndex((s) => s.id === stageId);
        if (idx < 0) return prev;
        const dup = duplicateStage(curStages[idx], idx + 1);
        const nextList = [...curStages];
        nextList.splice(idx + 1, 0, dup);
        const propagated = propagateContinuityFrom(nextList, idx + 1, prev.sportId);
        return syncProjectWithActiveStage(prev, propagated, dup.id);
      });
      showToast('Etapa duplicada.');
    },
    [readOnly, commitProject]
  );

  const handleCopyStage = useCallback(
    (stageId: string) => {
      const found = stages.find((s) => s.id === stageId);
      if (!found) return;
      setClipboardStage(JSON.parse(JSON.stringify(found)) as TacticalAnimationStage);
      showToast(`"${found.name}" copiada. Usá Pegar para insertarla.`);
    },
    [stages]
  );

  const handlePasteStage = useCallback(() => {
    if (readOnly || !clipboardStage) return;
    commitProject((prev) => {
      const { stages: curStages, activeStageIndex: curIdx } = ensureProjectHasStages(prev);
      const { stages: nextList, insertedStage } = pasteStageAfter(
        curStages,
        clipboardStage,
        curIdx,
        prev.sportId
      );
      return syncProjectWithActiveStage(prev, nextList, insertedStage.id);
    });
    showToast('Etapa pegada manteniendo continuidad.');
  }, [readOnly, clipboardStage, commitProject]);

  const handleDeleteStage = useCallback(
    (stageId: string) => {
      if (readOnly || stages.length <= 1) return;
      commitProject((prev) => {
        const { stages: curStages } = ensureProjectHasStages(prev);
        const { stages: nextList, nextActiveStageId } = deleteStageById(
          curStages,
          stageId,
          prev.sportId
        );
        return syncProjectWithActiveStage(prev, nextList, nextActiveStageId);
      });
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
      showToast('Etapa eliminada.');
    },
    [readOnly, stages.length, commitProject]
  );

  const handleReorderStages = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (readOnly || fromIdx === toIdx) return;
      commitProject((prev) => {
        const { stages: curStages, activeStage: curActive } = ensureProjectHasStages(prev);
        const reordered = reorderStages(curStages, fromIdx, toIdx, prev.sportId, false);
        return syncProjectWithActiveStage(prev, reordered, curActive.id);
      });
      showToast('Orden de secuencia actualizado.');
    },
    [readOnly, commitProject]
  );

  const handleUpdateStageMeta = useCallback(
    (
      stageId: string,
      patch: Partial<
        Pick<
          TacticalAnimationStage,
          | 'name'
          | 'description'
          | 'objective'
          | 'notes'
          | 'durationSec'
          | 'speedMultiplier'
          | 'pauseAfterSec'
          | 'transitionType'
          | 'inheritPositionsFromPrev'
          | 'manualStartOverride'
        >
      >
    ) => {
      commitProject(
        (prev) => {
          const { stages: curStages, activeStage: curActive } = ensureProjectHasStages(prev);
          const nextStages = curStages.map((s) => (s.id === stageId ? { ...s, ...patch } : s));
          return syncProjectWithActiveStage(prev, nextStages, curActive.id);
        },
        false
      );
    },
    [commitProject]
  );

  const handleRescaleStageDuration = useCallback(
    (stageId: string, newDurationSec: number, scaleKeypoints: boolean) => {
      commitProject((prev) => {
        const { stages: curStages, activeStage: curActive } = ensureProjectHasStages(prev);
        const nextStages = curStages.map((s) =>
          s.id === stageId ? rescaleStageDuration(s, newDurationSec, scaleKeypoints) : s
        );
        return syncProjectWithActiveStage(prev, nextStages, curActive.id);
      });
      if (scaleKeypoints) showToast(`Hitos reescalados a ${newDurationSec}s.`);
    },
    [commitProject]
  );

  const handleSyncFromPrevStage = useCallback(
    (stageId: string) => {
      if (readOnly) return;
      commitProject((prev) => {
        const { stages: curStages, activeStage: curActive } = ensureProjectHasStages(prev);
        const idx = curStages.findIndex((s) => s.id === stageId);
        if (idx <= 0) return prev;
        const synced = applyStartStateFromPreviousStage(curStages[idx - 1], curStages[idx], prev.sportId);
        const nextList = curStages.map((s, i) =>
          i === idx ? { ...synced, inheritPositionsFromPrev: true, manualStartOverride: false } : s
        );
        const propagated = propagateContinuityFrom(nextList, idx, prev.sportId);
        return syncProjectWithActiveStage(prev, propagated, curActive.id);
      });
      showToast('Posiciones iniciales sincronizadas con la etapa anterior.');
    },
    [readOnly, commitProject]
  );

  const handleTogglePlayerVisibilityInStage = useCallback(
    (playerId: string) => {
      commitProject((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === playerId ? { ...p, visible: !p.visible } : p)),
      }));
    },
    [commitProject]
  );

  const handleTogglePlayerStationaryInStage = useCallback(
    (playerId: string, makeStationary: boolean) => {
      commitProject((prev) => {
        const { stages: curStages, activeStage: curActive } = ensureProjectHasStages(prev);
        const updated = togglePlayerStationaryInStage(curActive, playerId, makeStationary);
        const nextList = curStages.map((s) => (s.id === curActive.id ? updated : s));
        const idx = nextList.findIndex((s) => s.id === curActive.id);
        const propagated = propagateContinuityFrom(nextList, idx, prev.sportId);
        return syncProjectWithActiveStage(prev, propagated, curActive.id);
      });
    },
    [commitProject]
  );

  const handleSetPlayerSpeedTypeInStage = useCallback(
    (playerId: string, speedType: 'lento' | 'medio' | 'rapido' | 'sprint') => {
      commitProject((prev) => {
        const { stages: curStages, activeStage: curActive } = ensureProjectHasStages(prev);
        const updated = setPlayerStageSpeedType(curActive, playerId, speedType);
        const nextList = curStages.map((s) => (s.id === curActive.id ? updated : s));
        return syncProjectWithActiveStage(prev, nextList, curActive.id);
      });
    },
    [commitProject]
  );

  const handleRecordFullSequence = useCallback(async () => {
    if (viewMode !== '3d' || !stage3DRef.current) {
      showToast('Cambiá a vista 3D para exportar la secuencia completa en video WebM.');
      return;
    }
    if (isRecordingSequence || isRecording) {
      await stopAndDownloadSequenceRecording();
      return;
    }
    const ok = stage3DRef.current.startRecordingWebM();
    if (!ok) {
      showToast('El navegador no soporta grabación WebM en este dispositivo.');
      return;
    }
    setIsRecording(true);
    setIsRecordingSequence(true);
    isRecSeqRef.current = true;
    handlePlayAll();
    showToast('Grabando secuencia completa desde Animación 1...');
  }, [viewMode, isRecordingSequence, isRecording, stopAndDownloadSequenceRecording, handlePlayAll]);

  const analytics = useMemo(
    () => calculateProgrammedAnalytics(activeStageAsProject),
    [activeStageAsProject]
  );
  const sequenceAnalytics = useMemo(
    () => calculateProgrammedAnalytics(buildSequenceMergedProject(project)),
    [project]
  );
  const evaluatedNow = useMemo(
    () => evaluateSimulationAtTime(activeStageAsProject, currentTimeSec),
    [activeStageAsProject, currentTimeSec]
  );

  const handleUndo = () => {
    if (undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    redoStackRef.current = [...redoStackRef.current, project];
    setProject(prev);
    setHistoryTick((t) => t + 1);
  };

  const handleRedo = () => {
    if (redoStackRef.current.length === 0) return;
    const next = redoStackRef.current[redoStackRef.current.length - 1];
    redoStackRef.current = redoStackRef.current.slice(0, -1);
    undoStackRef.current = [...undoStackRef.current, project];
    setProject(next);
    setHistoryTick((t) => t + 1);
  };

  // Entity Manipulation Handlers (synchronized 2D <-> 3D)
  const handleMovePlayer = useCallback(
    (playerId: string, nx: number, nz: number) => {
      commitProject(
        (prev) => ({
          ...prev,
          players: prev.players.map((pl) => {
            if (pl.id !== playerId || pl.locked) return pl;
            // If currentTimeSec < 0.25 or only 1 keypoint exists, move base & t=0 keypoint cleanly;
            // otherwise update nearest keypoint or add/update keypoint at currentTimeSec!
            const kps = [...(pl.keypoints || [])];
            const nearIdx = kps.findIndex((k) => Math.abs(k.timeSec - currentTimeSec) < 0.45);
            if (nearIdx >= 0) {
              kps[nearIdx] = { ...kps[nearIdx], x: nx, z: nz };
            } else {
              kps.push({
                id: `kp_${Date.now().toString(36)}`,
                timeSec: Number(currentTimeSec.toFixed(1)),
                x: nx,
                z: nz,
                action: 'correr',
              });
            }
            const isAtZero = currentTimeSec < 0.35;
            return {
              ...pl,
              x: isAtZero ? nx : pl.x,
              z: isAtZero ? nz : pl.z,
              keypoints: kps.sort((a, b) => a.timeSec - b.timeSec),
            };
          }),
        }),
        false
      );
    },
    [commitProject, currentTimeSec]
  );

  const handleMovePlayerKeypoint = useCallback(
    (playerId: string, keypointId: string, nx: number, nz: number) => {
      commitProject((prev) => ({
        ...prev,
        players: prev.players.map((player) => {
          if (player.id !== playerId) return player;
          const keypoints = (player.keypoints || []).map((keypoint) =>
            keypoint.id === keypointId ? { ...keypoint, x: nx, z: nz } : keypoint
          );
          const moved = keypoints.find((keypoint) => keypoint.id === keypointId);
          return {
            ...player,
            ...(moved && moved.timeSec <= 0.35 ? { x: nx, z: nz } : {}),
            keypoints,
          };
        }),
      }), false);
    },
    [commitProject]
  );

  const handleMoveBall = useCallback(
    (ballId: string, nx: number, nz: number) => {
      commitProject(
        (prev) => ({
          ...prev,
          balls: prev.balls.map((b) => {
            if (b.id !== ballId) return b;
            const kps = [...(b.keypoints || [])];
            const nearIdx = kps.findIndex((k) => Math.abs(k.timeSec - currentTimeSec) < 0.45);
            if (nearIdx >= 0) {
              kps[nearIdx] = { ...kps[nearIdx], x: nx, z: nz };
            } else {
              kps.push({
                id: `bk_${Date.now().toString(36)}`,
                timeSec: Number(currentTimeSec.toFixed(1)),
                x: nx,
                y: b.y,
                z: nz,
                style: 'pase',
              });
            }
            return {
              ...b,
              x: currentTimeSec < 0.35 ? nx : b.x,
              z: currentTimeSec < 0.35 ? nz : b.z,
              keypoints: kps.sort((a, c) => a.timeSec - c.timeSec),
            };
          }),
        }),
        false
      );
    },
    [commitProject, currentTimeSec]
  );

  const handleMoveObject = useCallback(
    (objId: string, nx: number, nz: number) => {
      commitProject(
        (prev) => ({
          ...prev,
          objects: prev.objects.map((o) => (o.id === objId && !o.locked ? { ...o, x: nx, z: nz } : o)),
        }),
        false
      );
    },
    [commitProject]
  );

  const handlePlacePlayer = useCallback(
    (team: 'A' | 'B', nx: number, nz: number) => {
      const nextNum = String(project.players.filter((p) => p.team === team).length + 1);
      const id = `pl_${team}_${Date.now().toString(36)}`;
      const newP: TacticalPlayer = {
        id,
        name: `Jugador #${nextNum}`,
        number: nextNum,
        roleLabel: 'JUG',
        lineGroup: 'Mediocampistas',
        team,
        visible: true,
        x: nx,
        z: nz,
        yawDeg: team === 'A' ? 90 : -90,
        keypoints: [{ id: `kp0_${id}`, timeSec: 0, x: nx, z: nz, action: 'quieto' }],
      };
      commitProject((prev) => ({ ...prev, players: [...prev.players, newP] }));
      setSelectedEntity({ type: 'player', id });
      setActiveTool('move');
    },
    [commitProject, project.players]
  );

  const handlePlaceObject = useCallback(
    (kind: FieldObjectKind, nx: number, nz: number) => {
      const id = `obj_${Date.now().toString(36)}`;
      const defaultCol: Record<FieldObjectKind, string> = {
        cono: '#C96846',
        valla: '#C83246',
        escalera: '#C68A32',
        aro: '#5A9BE2',
        dummy: '#C68A32',
        maniqui: '#C68A32',
        porteria: '#ffffff',
        miniporteria: '#5A9BE2',
        barrera: '#C83246',
        pica: '#2E8B6D',
      };
      const newObj: TacticalFieldObject = {
        id,
        kind,
        label: `${kind.charAt(0).toUpperCase() + kind.slice(1)}`,
        x: nx,
        z: nz,
        rotationDeg: 0,
        scale: 1,
        color: defaultCol[kind] || '#C96846',
        visible: true,
      };
      commitProject((prev) => ({ ...prev, objects: [...prev.objects, newObj] }));
      setSelectedEntity({ type: 'object', id });
      setActiveTool('move');
    },
    [commitProject]
  );

  const handlePlaceBall = useCallback(
    (nx: number, nz: number) => {
      const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;
      const id = `ball_${Date.now().toString(36)}`;
      const newB: TacticalBall = {
        id,
        label: `Balón ${project.balls.length + 1}`,
        x: nx,
        y: spec.ballRadiusM,
        z: nz,
        color: '#ffffff',
        visible: true,
        keypoints: [{ id: `bk0_${id}`, timeSec: 0, x: nx, y: spec.ballRadiusM, z: nz, style: 'suelo' }],
      };
      commitProject((prev) => ({ ...prev, balls: [...prev.balls, newB] }));
      setSelectedEntity({ type: 'ball', id });
      setActiveTool('move');
    },
    [commitProject, project.sportId, project.balls.length]
  );

  const handleAddStroke = useCallback(
    (
      kind: 'arrow' | 'dashed' | 'shot' | 'line' | 'freehand' | 'text',
      pts: Array<{ x: number; z: number }>,
      text?: string
    ) => {
      const id = `st_${Date.now().toString(36)}`;
      commitProject((prev) => ({
        ...prev,
        strokes: [
          ...prev.strokes,
          { id, kind, color: drawColor, width: kind === 'shot' ? 3 : 2.5, points: pts, text, visible: true },
        ],
      }));
    },
    [commitProject, drawColor]
  );

  const handleAddZone = useCallback(
    (kind: 'rect' | 'circle', p0: { x: number; z: number }, p1: { x: number; z: number }) => {
      const id = `zn_${Date.now().toString(36)}`;
      commitProject((prev) => ({
        ...prev,
        zones: [
          ...prev.zones,
          { id, kind, label: 'Zona Táctica', color: drawColor, opacity: 0.22, points: [p0, p1], visible: true },
        ],
      }));
    },
    [commitProject, drawColor]
  );

  const handleDeleteEntity = useCallback(
    (entity: SelectedEntityRef) => {
      if (readOnly) return;
      commitProject((prev) => {
        if (entity.type === 'player') {
          return { ...prev, players: prev.players.filter((p) => p.id !== entity.id) };
        }
        if (entity.type === 'ball') {
          return { ...prev, balls: prev.balls.filter((b) => b.id !== entity.id) };
        }
        if (entity.type === 'object') {
          return { ...prev, objects: prev.objects.filter((o) => o.id !== entity.id) };
        }
        if (entity.type === 'zone') {
          return { ...prev, zones: prev.zones.filter((z) => z.id !== entity.id) };
        }
        if (entity.type === 'stroke') {
          return { ...prev, strokes: prev.strokes.filter((s) => s.id !== entity.id) };
        }
        return prev;
      });
      if (selectedEntity?.id === entity.id) setSelectedEntity(null);
    },
    [commitProject, readOnly, selectedEntity?.id]
  );

  const handleSelectEntity = useCallback((entity: SelectedEntityRef | null) => {
    setSelectedEntity(entity);
    if (entity) setRightPanelTab('editor');
  }, []);

  const handleLoadPlaybookScenario = useCallback(
    (scenarioKey: 'presion_alta' | 'salida_fondo' | 'bloque_bajo' | 'counter_3v2') => {
      let fA = '4-3-3';
      let fB = '4-4-2';
      if (scenarioKey === 'salida_fondo') {
        fA = '3-5-2';
        fB = '4-2-3-1';
      } else if (scenarioKey === 'bloque_bajo') {
        fA = '5-4-1';
        fB = '4-3-3';
      } else if (scenarioKey === 'counter_3v2') {
        fA = '4-3-3';
        fB = '3-4-3';
      }
      commitProject((prev) => ({
        ...prev,
        players: [
          ...buildTeamFromFormation(prev.sportId, fA, 'A'),
          ...buildTeamFromFormation(prev.sportId, fB, 'B'),
        ],
      }));
      showToast(`Escenario táctico PRO cargado: ${scenarioKey.replace('_', ' ').toUpperCase()}`);
    },
    [commitProject]
  );

  const captureBestProjectThumbnail = async (): Promise<string | undefined> => {
    const rawSnap =
      (viewMode === '3d' ? stage3DRef.current?.captureSnapshot('jpg') : null) ||
      renderTacticalProjectThumbnailDataUrl(project);
    if (!rawSnap) return project.thumbnailDataUrl;
    return compressTacticalDataUrl(rawSnap, 960, 0.84);
  };

  const handleManualSaveProject = async () => {
    if (readOnly) return;
    const thumb = await captureBestProjectThumbnail();
    const projectWithThumb: TacticalArenaProject = {
      ...project,
      thumbnailDataUrl: thumb || project.thumbnailDataUrl,
      updatedAtISO: new Date().toISOString(),
    };
    const savedList = upsertTacticalArenaProject(activeInstitution.id, projectWithThumb);
    setProjects(savedList);
    setProject(projectWithThumb);
    void syncTacticalArenaProjectToFirestore(activeInstitution.id, projectWithThumb).catch(() => undefined);

    const subtitle = `${SPORT_FIELD_SPECS[project.sportId]?.label || 'Fútbol'} · ${project.players.length} jug · ${project.durationSec}s sim`.slice(
      0,
      235
    );
    const existingItem = moduleItems.find((i) => i.id === project.linkedModuleItemId && !i.deleted);
    if (existingItem) {
      await updateModuleItem(existingItem.id, {
        title: project.title.slice(0, 175),
        subtitle,
        category: (project.categoryName || 'General').slice(0, 75),
        metricValue: `${project.durationMin} min`,
        status: 'Guardado',
      });
    } else {
      const newItemId = await createModuleItem({
        moduleId,
        areaId: moduleId === 'abp_balon_parado' ? 'area_competicion' : 'area_entrenamiento',
        title: project.title.slice(0, 175),
        subtitle,
        category: (project.categoryName || 'General').slice(0, 75),
        metricValue: `${project.durationMin} min`,
        status: 'Guardado',
      });
      commitProject((prev) => ({ ...prev, linkedModuleItemId: newItemId, thumbnailDataUrl: thumb || prev.thumbnailDataUrl }), false);
    }
    showToast('Escenario 2D/3D guardado correctamente.');
  };

  const handleSaveToExerciseLibrary = async () => {
    const thumb = await captureBestProjectThumbnail();
    const projectWithThumb: TacticalArenaProject = {
      ...project,
      thumbnailDataUrl: thumb || project.thumbnailDataUrl,
    };
    const savedEx = saveArenaProjectToSharedExercises(activeInstitution.id, projectWithThumb, thumb);
    commitProject((prev) => ({ ...prev, linkedExerciseId: savedEx.id, thumbnailDataUrl: thumb || prev.thumbnailDataUrl }), false);
    void syncTacticalArenaProjectToFirestore(activeInstitution.id, {
      ...projectWithThumb,
      linkedExerciseId: savedEx.id,
    }).catch(() => undefined);
    showToast(`Ejercicio "${savedEx.name}" guardado en Biblioteca.`);
  };

  const handleSendToTrainings = async () => {
    const thumb = await captureBestProjectThumbnail();
    const savedEx = saveArenaProjectToSharedExercises(activeInstitution.id, project, thumb);
    navigateWithContext({
      targetModuleId: 'entrenamientos',
      sportId: project.sportId,
      categoryId: project.categoryId,
      areaId: project.areaId,
      exerciseId: savedEx.id,
      action: 'create_workout',
    });
  };

  const handleSendToPlanning = async () => {
    const thumb = await captureBestProjectThumbnail();
    const savedEx = saveArenaProjectToSharedExercises(activeInstitution.id, project, thumb);
    navigateWithContext({
      targetModuleId: 'planificaciones',
      sportId: project.sportId,
      categoryId: project.categoryId,
      areaId: project.areaId,
      exerciseId: savedEx.id,
      action: 'open_category_exercises',
    });
  };

  const handleToggleRecordWebM = async () => {
    if (viewMode !== '3d' || !stage3DRef.current) {
      showToast('Cambiá a vista 3D para grabar video WebM del estadio.');
      return;
    }
    if (!isRecording) {
      const ok = stage3DRef.current.startRecordingWebM();
      if (ok) {
        setIsRecording(true);
        if (!isPlaying) setIsPlaying(true);
        showToast('Grabando simulación 3D en video...');
      } else {
        showToast('El navegador no soporta grabación WebM en este dispositivo.');
      }
    } else {
      const blob = await stage3DRef.current.stopRecordingWebM();
      setIsRecording(false);
      if (blob && blob.size > 0) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.title.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('Video WebM descargado.');
      }
    }
  };

  const handleSaveCurrentCameraBookmark = () => {
    if (!stage3DRef.current) return;
    const st = stage3DRef.current.getCurrentCameraState();
    const bm: SavedCameraBookmark = {
      id: `cam_${Date.now().toString(36)}`,
      name: `Cámara ${project.savedCameras.length + 1}`,
      position: st.position,
      target: st.target,
      fov: st.fov,
    };
    commitProject((prev) => ({ ...prev, savedCameras: [...prev.savedCameras, bm] }));
    showToast(`${bm.name} guardada en el proyecto.`);
  };

  const handleToggleFullscreen = () => {
    const el = arenaRootRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => setZenMode((z) => !z));
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Selected entity lookup
  const selectedPlayer =
    selectedEntity?.type === 'player'
      ? project.players.find((p) => p.id === selectedEntity.id) || null
      : null;
  const selectedBall =
    selectedEntity?.type === 'ball'
      ? project.balls.find((b) => b.id === selectedEntity.id) || null
      : null;
  const selectedObject =
    selectedEntity?.type === 'object'
      ? project.objects.find((o) => o.id === selectedEntity.id) || null
      : null;

  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;

  const lineGroups: Array<{ group: PlayerLineGroup; colorDot: string }> = [
    { group: 'Arquero', colorDot: 'bg-emerald-500' },
    { group: 'Defensores', colorDot: 'bg-blue-500' },
    { group: 'Mediocampistas', colorDot: 'bg-rose-500' },
    { group: 'Delanteros', colorDot: 'bg-amber-500' },
  ];

  const leftTools: Array<{ id: ArenaToolId; label: string; icon: React.ReactNode }> = [
    { id: 'move', label: 'Mover', icon: <MousePointer className="w-4 h-4" /> },
    { id: 'playerA', label: 'Jug. A', icon: <Users className="w-4 h-4 text-sky-400" /> },
    { id: 'playerB', label: 'Jug. B', icon: <Users className="w-4 h-4 text-rose-400" /> },
    { id: 'ball', label: 'Balón', icon: <Circle className="w-4 h-4" /> },
    { id: 'cono', label: 'Conos', icon: <Triangle className="w-4 h-4" /> },
    { id: 'porteria', label: 'Porterías', icon: <Shield className="w-4 h-4" /> },
    { id: 'miniporteria', label: 'Mini-arco', icon: <Target className="w-4 h-4" /> },
    { id: 'valla', label: 'Vallas', icon: <Sliders className="w-4 h-4" /> },
    { id: 'escalera', label: 'Escalera', icon: <Grid className="w-4 h-4" /> },
    { id: 'aro', label: 'Aros', icon: <Crosshair className="w-4 h-4" /> },
    { id: 'dummy', label: 'Dummies', icon: <Flag className="w-4 h-4" /> },
    { id: 'barrera', label: 'Barrera', icon: <Square className="w-4 h-4" /> },
    { id: 'zone', label: 'Zonas', icon: <Layers className="w-4 h-4" /> },
    { id: 'arrow', label: 'Flechas', icon: <MoveRight className="w-4 h-4" /> },
    { id: 'dashed', label: 'Desmarq.', icon: <Activity className="w-4 h-4" /> },
    { id: 'shot', label: 'Remate', icon: <Compass className="w-4 h-4 text-rose-500" /> },
    { id: 'line', label: 'Líneas', icon: <Minus className="w-4 h-4" /> },
    { id: 'text', label: 'Texto', icon: <Type className="w-4 h-4" /> },
    { id: 'draw', label: 'Dibujar', icon: <Pencil className="w-4 h-4" /> },
    { id: 'erase', label: 'Borrar', icon: <Eraser className="w-4 h-4 text-rose-400" /> },
  ];

  const cameraPresetButtons: Array<{ id: CameraPresetId; label: string }> = [
    { id: 'general', label: 'Vista General' },
    { id: 'lateral', label: 'Vista Lateral' },
    { id: 'aerea', label: 'Vista Aérea' },
    { id: 'arco', label: 'Vista Arco' },
    { id: 'mediocampo', label: 'Vista Táctica' },
    { id: 'entrenador', label: 'Entrenador' },
    { id: 'seguimiento_balon', label: 'Seguir Balón' },
    { id: 'cinematica', label: 'Vista 360°' },
  ];

  return (
    <div
      ref={arenaRootRef}
      className="relative w-full h-[calc(100vh-112px)] min-h-[690px] rounded-2xl border border-slate-800 bg-[#070a10] text-slate-100 overflow-hidden select-none flex flex-col shadow-2xl"
    >
      {/* Top Futuristic Command Bar */}
      <header className="relative z-30 h-14 px-3 sm:px-4 border-b border-white/[0.08] bg-[#0B0E14] flex items-center justify-between gap-2 shrink-0">
        {/* Brand + Hub */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-rose-600 flex items-center justify-center font-display font-black italic text-sm text-white shadow-lg">
              SP
            </div>
            <div className="hidden sm:block leading-tight">
              <p className="font-display text-xs font-black tracking-wide text-white">SPORTPRO</p>
              <p className="text-[9px] font-mono tracking-widest text-slate-400">
                {moduleId === 'abp_balon_parado' ? 'ABP TACTICAL ARENA' : 'TACTICAL ARENA PRO'}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setHubOpen(true)}
              className="px-2.5 py-1.5 rounded-xl border border-white/[0.08] bg-[#121722] hover:border-slate-600 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-rose-500" />
              <span className="hidden md:inline">Proyectos</span>
            </button>
            <HelpInfoButton helpId="tactica" label="Centro Táctico 2D / 3D" size="xs" />
          </div>
        </div>

        {/* Center 2D / 3D Switch + Mode Nav */}
        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 shrink-0">
            <div className="p-0.5 rounded-xl bg-[#070a10] border border-slate-800 flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === '2d'
                    ? 'bg-rose-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                2D
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === '3d'
                    ? 'bg-rose-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                3D
              </button>
            </div>
            <HelpInfoButton helpId="tactica.btn_2d_3d" label="Vista 2D / 3D" size="xs" />
          </div>

          <div className="hidden lg:flex items-center gap-1 rounded-xl bg-[#070a10] border border-slate-800 p-0.5 text-xs shrink-0">
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setTopNavTab('vista')}
                className={`px-3 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                  topNavTab === 'vista' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Vista
              </button>
              <HelpInfoButton helpId="tactica.tab_vista" label="Vista táctica" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  setTopNavTab('simulacion');
                  setIsPlaying((p) => !p);
                }}
                className={`px-3 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                  topNavTab === 'simulacion' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Simulación
              </button>
              <HelpInfoButton helpId="tactica.tab_simulacion" label="Simulación animada" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  setTopNavTab('analisis');
                  setAnalyticsOpen(true);
                }}
                className={`px-3 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                  topNavTab === 'analisis' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Análisis
              </button>
              <HelpInfoButton helpId="tactica.tab_analisis" label="Análisis táctico" size="xs" />
            </div>
            {!readOnly && (
              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={handleManualSaveProject}
                  className="px-3 py-1 rounded-lg text-slate-200 hover:bg-rose-600 hover:text-white font-semibold cursor-pointer whitespace-nowrap transition-colors"
                >
                  Guardar
                </button>
                <HelpInfoButton helpId="tactica.btn_guardar" label="Guardar pizarra" size="xs" />
              </div>
            )}
          </div>
        </div>

        {/* Right Actions & Institutional Context */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => setSnapToGrid((g) => !g)}
                title="Ajustar a grilla"
                className={`p-1.5 rounded-lg border text-xs cursor-pointer hidden sm:flex items-center ${
                  snapToGrid ? 'border-rose-500 bg-rose-500/20 text-white' : 'border-slate-800 text-slate-400'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoStackRef.current.length === 0}
                title="Deshacer"
                className="p-1.5 rounded-lg border border-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer hidden md:flex"
                data-tick={historyTick}
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStackRef.current.length === 0}
                title="Rehacer"
                className="p-1.5 rounded-lg border border-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer hidden md:flex"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-[#121722] hover:border-rose-500 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-rose-500" />
              <span className="hidden sm:inline">Exportar</span>
            </button>
            <HelpInfoButton helpId="tactica.btn_exportar" label="Exportar pizarra" size="xs" />
          </div>

          <button
            type="button"
            onClick={() => setZenMode((z) => !z)}
            title={zenMode ? 'Mostrar paneles HUD' : 'Ocultar paneles HUD'}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              zenMode ? 'border-rose-500 bg-rose-600 text-white' : 'border-slate-800 text-slate-300'
            }`}
          >
            {zenMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title="Pantalla completa"
            className="p-1.5 rounded-lg border border-slate-800 text-slate-300 hover:border-slate-600 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-800">
            <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-black text-white">
              {activeInstitution.crestInitials}
            </div>
            <div className="leading-tight text-right">
              <p className="text-[11px] font-bold text-white truncate max-w-[130px]">
                {activeInstitution.name}
              </p>
              <p className="text-[10px] text-slate-400 truncate max-w-[130px]">
                {project.categoryName || 'Primera División'} · {user?.role || 'DT'}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Canvas Stage (3D or 2D) */}
      <div className="relative flex-1 min-h-0">
        {viewMode === '3d' ? (
          <TacticalArena3DStage
            ref={stage3DRef}
            project={activeStageAsProject}
            currentTimeSec={currentTimeSec}
            isPlaying={isPlaying}
            activeTool={activeTool}
            drawColor={drawColor}
            snapToGrid={snapToGrid}
            selectedEntity={selectedEntity}
            cameraPreset={cameraPreset}
            camAllowZoom={camAllowZoom}
            camAllowRotate={camAllowRotate}
            camAllowPan={camAllowPan}
            readOnly={readOnly}
            onSelectEntity={handleSelectEntity}
            onMovePlayer={handleMovePlayer}
            onMovePlayerKeypoint={handleMovePlayerKeypoint}
            onMoveBall={handleMoveBall}
            onMoveObject={handleMoveObject}
            onPlacePlayer={handlePlacePlayer}
            onPlaceObject={handlePlaceObject}
            onPlaceBall={handlePlaceBall}
            onAddStroke={handleAddStroke}
            onAddZone={handleAddZone}
            onDeleteEntity={handleDeleteEntity}
          />
        ) : (
          <TacticalArena2DBoard
            project={activeStageAsProject}
            currentTimeSec={currentTimeSec}
            activeTool={activeTool}
            drawColor={drawColor}
            snapToGrid={snapToGrid}
            selectedEntity={selectedEntity}
            readOnly={readOnly}
            onSelectEntity={handleSelectEntity}
            onMovePlayer={handleMovePlayer}
            onMovePlayerKeypoint={handleMovePlayerKeypoint}
            onMoveBall={handleMoveBall}
            onMoveObject={handleMoveObject}
            onPlacePlayer={handlePlacePlayer}
            onPlaceObject={handlePlaceObject}
            onPlaceBall={handlePlaceBall}
            onAddStroke={handleAddStroke}
            onAddZone={handleAddZone}
            onDeleteEntity={handleDeleteEntity}
          />
        )}

        {/* Smooth Stage Transition Fade Overlay */}
        {transitionOverlayAlpha > 0.01 && (
          <div
            style={{ opacity: transitionOverlayAlpha }}
            className="pointer-events-none absolute inset-0 z-10 bg-black transition-opacity duration-75"
          />
        )}

        {/* Toast Banner */}
        {toastMsg && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-[#0B0E14] border border-rose-500 text-xs font-semibold text-white shadow-xl">
            {toastMsg}
          </div>
        )}

        {/* Floating Exercise Info Card + Collapsible PRO Playbook Stack (Top-Left beside Tool Rail) */}
        {!zenMode && (
          <div
            className={`absolute top-3 z-20 ${
              !readOnly ? 'left-3 md:left-[86px] max-w-[calc(100%-112px)] md:max-w-[calc(100%-98px)]' : 'left-3 max-w-[calc(100%-24px)]'
            } sm:max-w-[270px] md:max-w-[330px] flex flex-col items-start gap-2 pointer-events-none`}
          >
            <div className="w-full pointer-events-auto rounded-xl border border-white/[0.12] bg-[#101722]/90 backdrop-blur-md px-3 py-2 shadow-lg space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-xs font-bold text-white truncate">
                    {project.title}
                  </p>
                  <p className="hidden sm:block text-[11px] text-slate-300 line-clamp-1 mt-0.5">
                    Objetivo: {project.objective}
                  </p>
                </div>
              </div>
              <div className="hidden sm:flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <span>Duración: {project.durationMin} min</span>
                <span>·</span>
                <span className="text-rose-500 font-semibold">Intensidad: {project.intensity}</span>
                <span>·</span>
                <span>{spec.label}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => setDetailsOpen(true)}
                  className="px-2.5 py-1 rounded-lg border border-rose-500/60 bg-rose-500/15 hover:bg-rose-600 text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap transition-colors"
                >
                  Ver detalles
                </button>
                <button
                  type="button"
                  onClick={() => setAnalyticsOpen(true)}
                  className="px-2 py-1 rounded-md border border-slate-700 bg-[#121722] hover:border-slate-500 text-[11px] text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <BarChart3 className="w-3 h-3 text-sky-400" />
                  <span>Métricas</span>
                </button>
                {!readOnly && (
                  <select
                    value={project.sportId}
                    onChange={(e) => {
                      const s = e.target.value as TacticalSportId;
                      const fKey = Object.keys(SPORT_FIELD_SPECS[s].formations)[0];
                      commitProject((prev) => ({
                        ...prev,
                        sportId: s,
                        players: [
                          ...buildTeamFromFormation(s, fKey, 'A'),
                          ...buildTeamFromFormation(s, fKey, 'B'),
                        ],
                        stadium: {
                          ...prev.stadium,
                          environment: SPORT_FIELD_SPECS[s].defaultEnvironment,
                        },
                      }));
                    }}
                    className="px-2 py-1 rounded-md border border-slate-700 bg-[#121722] text-[11px] text-slate-200 cursor-pointer"
                    title="Cambiar disciplina y cancha"
                  >
                    {Object.values(SPORT_FIELD_SPECS).map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {!readOnly && (
              showPlaybookPanel ? (
                <div className="hidden sm:block w-full pointer-events-auto rounded-xl border border-slate-800 bg-[#0B0E14]/94 backdrop-blur-md p-2.5 shadow-xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Layers className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="font-mono text-[11px] text-rose-400 font-bold truncate">
                        PRO Playbook
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPlaybookPanel(false)}
                      title="Ocultar PRO Playbook"
                      className="px-1.5 py-0.5 rounded-md border border-slate-800 bg-[#121722] hover:border-slate-600 text-[10px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    >
                      <EyeOff className="w-3 h-3" />
                      <span>Ocultar</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => handleLoadPlaybookScenario('presion_alta')}
                      className="px-2 py-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-600 text-slate-200 hover:text-white font-medium text-left leading-tight cursor-pointer transition-colors"
                    >
                      Presión Alta (4-3-3 vs 4-4-2)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadPlaybookScenario('salida_fondo')}
                      className="px-2 py-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-600 text-slate-200 hover:text-white font-medium text-left leading-tight cursor-pointer transition-colors"
                    >
                      Salida de Balón (3-5-2)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadPlaybookScenario('bloque_bajo')}
                      className="px-2 py-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-600 text-slate-200 hover:text-white font-medium text-left leading-tight cursor-pointer transition-colors"
                    >
                      Bloque Bajo (5-4-1)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadPlaybookScenario('counter_3v2')}
                      className="px-2 py-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-600 text-slate-200 hover:text-white font-medium text-left leading-tight cursor-pointer transition-colors"
                    >
                      Contraataque (3v2)
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPlaybookPanel(true)}
                  title="Mostrar PRO Playbook"
                  className="hidden sm:inline-flex pointer-events-auto px-2.5 py-1.5 rounded-xl border border-slate-700/90 bg-[#0B0E14]/92 hover:border-rose-500/70 text-[11px] font-semibold text-slate-200 items-center gap-1.5 cursor-pointer shadow-xl transition-colors"
                >
                  <Layers className="w-3.5 h-3.5 text-rose-500" />
                  <span className="font-mono text-rose-400 font-bold">PRO Playbook</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>
              )
            )}
          </div>
        )}

        {/* Left Floating Tool Rail */}
        {!zenMode && !readOnly && (
          <aside className="absolute bottom-[112px] left-3 right-3 md:top-3 md:bottom-3 md:left-2.5 md:right-auto z-20 md:w-[68px] rounded-xl border border-slate-700/80 bg-[#101722]/95 backdrop-blur-md flex flex-row md:flex-col items-center p-1 md:py-2 shadow-xl overflow-x-auto md:overflow-x-hidden md:overflow-y-auto no-scrollbar gap-1">
            {leftTools.map((tool) => {
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className={`w-[56px] py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-medium cursor-pointer shrink-0 transition-colors ${
                    active
                      ? 'bg-rose-600 text-white font-bold shadow-md'
                      : 'text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  {tool.icon}
                  <span className="truncate w-full text-center">{tool.label}</span>
                </button>
              );
            })}
            <div className="pt-1.5 mt-1 border-t border-slate-800 flex flex-wrap justify-center gap-1 px-1">
              {['#C83246', '#ffffff', '#5A9BE2', '#2E8B6D', '#C68A32'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setDrawColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${
                    drawColor === c ? 'border-white scale-125' : 'border-slate-700 opacity-75'
                  }`}
                  title="Color de herramienta"
                />
              ))}
            </div>
          </aside>
        )}

        {/* Right Floating Collapsible Inspector + Minimap */}
        {!zenMode && showRightPanel && (
          <aside className="absolute top-3 right-3 bottom-[148px] z-30 w-[min(274px,calc(100%-24px))] rounded-xl border border-slate-700/80 bg-[#101722]/95 backdrop-blur-md flex flex-col overflow-hidden shadow-2xl">
            <div className="px-2 py-2 border-b border-slate-800 flex items-center justify-between gap-1">
              <div className="flex gap-0.5 text-[10.5px]">
                <button
                  type="button"
                  onClick={() => setRightPanelTab('plantel')}
                  className={`px-1.5 py-1 rounded-md cursor-pointer ${
                    rightPanelTab === 'plantel' ? 'bg-rose-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Plantel
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('editor')}
                  className={`px-1.5 py-1 rounded-md cursor-pointer ${
                    rightPanelTab === 'editor' ? 'bg-rose-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Editor
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('secuencia')}
                  className={`px-1.5 py-1 rounded-md cursor-pointer ${
                    rightPanelTab === 'secuencia' ? 'bg-rose-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Etapas
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('estadio')}
                  className={`px-1.5 py-1 rounded-md cursor-pointer ${
                    rightPanelTab === 'estadio' ? 'bg-rose-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Estadio
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowRightPanel(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                title="Contraer panel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-3 text-xs">
              {rightPanelTab === 'plantel' && (
                <>
                  {/* Jugadores */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="font-bold text-slate-200">
                        Jugadores ({project.players.length})
                      </p>
                      {!readOnly && (
                        <select
                          value=""
                          onChange={(e) => {
                            if (!e.target.value) return;
                            commitProject((prev) => ({
                              ...prev,
                              players: [
                                ...buildTeamFromFormation(prev.sportId, e.target.value, 'A'),
                                ...prev.players.filter((p) => p.team !== 'A'),
                              ],
                            }));
                          }}
                          className="px-1.5 py-0.5 rounded bg-[#121722] border border-slate-700 text-[10px] text-slate-300"
                        >
                          <option value="">Formación A...</option>
                          {Object.keys(spec.formations).map((fk) => (
                            <option key={fk} value={fk}>
                              {fk}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className="space-y-1">
                      {lineGroups.map((lg) => {
                        const groupPlayers = project.players.filter((p) => p.lineGroup === lg.group);
                        const isCollapsed = collapsedLines[lg.group];
                        return (
                          <div key={lg.group} className="rounded-lg bg-[#121722] border border-slate-800/80">
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedLines((prev) => ({ ...prev, [lg.group]: !prev[lg.group] }))
                              }
                              className="w-full px-2 py-1.5 flex items-center justify-between text-[11px] cursor-pointer"
                            >
                              <span className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${lg.colorDot}`} />
                                <span className="font-medium text-slate-200">
                                  {lg.group} ({groupPlayers.length})
                                </span>
                              </span>
                              {isCollapsed ? (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                              )}
                            </button>
                            {!isCollapsed && groupPlayers.length > 0 && (
                              <div className="px-2 pb-1.5 flex flex-wrap gap-1">
                                {groupPlayers.map((pl) => (
                                  <button
                                    key={pl.id}
                                    type="button"
                                    onClick={() => handleSelectEntity({ type: 'player', id: pl.id })}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                                      selectedEntity?.id === pl.id
                                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                                        : pl.team === 'A'
                                        ? 'border-blue-500/40 bg-blue-500/10 text-blue-200'
                                        : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                                    }`}
                                  >
                                    #{pl.number} {pl.roleLabel}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Equipos */}
                  <div className="pt-2 border-t border-slate-800 space-y-1.5">
                    <p className="font-bold text-slate-200">Equipos</p>
                    {(['A', 'B'] as const).map((tk) => {
                      const team = project.teams[tk];
                      return (
                        <div
                          key={tk}
                          className="px-2 py-1.5 rounded-lg bg-[#121722] border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="color"
                              disabled={readOnly}
                              value={team.primaryColor}
                              onChange={(e) =>
                                commitProject((prev) => ({
                                  ...prev,
                                  teams: {
                                    ...prev.teams,
                                    [tk]: { ...prev.teams[tk], primaryColor: e.target.value },
                                  },
                                }))
                              }
                              className="w-4 h-4 rounded-full border-0 bg-transparent cursor-pointer shrink-0"
                            />
                            <span className="truncate text-[11px]">{team.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              commitProject((prev) => ({
                                ...prev,
                                teams: {
                                  ...prev.teams,
                                  [tk]: { ...prev.teams[tk], visible: !prev.teams[tk].visible },
                                },
                              }))
                            }
                            className="text-slate-400 hover:text-white cursor-pointer"
                          >
                            {team.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Capas */}
                  <div className="pt-2 border-t border-slate-800 space-y-1">
                    <p className="font-bold text-slate-200">Capas</p>
                    {([
                      { key: 'trajectories', label: 'Trayectorias' },
                      { key: 'zones', label: 'Zonas' },
                      { key: 'indications', label: 'Indicaciones' },
                      { key: 'markers', label: 'Marcadores' },
                      { key: 'distances', label: 'Distancias' },
                      { key: 'influence', label: 'Áreas Influencia' },
                      { key: 'names', label: 'Nombres y Dorsales' },
                    ] as const).map((ly) => {
                      const checked = project.layers[ly.key];
                      return (
                        <button
                          key={ly.key}
                          type="button"
                          onClick={() =>
                            commitProject((prev) => ({
                              ...prev,
                              layers: { ...prev.layers, [ly.key]: !prev.layers[ly.key] },
                            }))
                          }
                          className="w-full px-2 py-1 rounded hover:bg-slate-800/60 flex items-center justify-between text-[11px] cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                                checked ? 'bg-rose-600 border-rose-500 text-white' : 'border-slate-600'
                              }`}
                            >
                              {checked ? '✓' : ''}
                            </span>
                            <span>{ly.label}</span>
                          </span>
                          {checked ? (
                            <Eye className="w-3 h-3 text-slate-400" />
                          ) : (
                            <EyeOff className="w-3 h-3 text-slate-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {rightPanelTab === 'editor' && (
                <div className="space-y-2.5">
                  {!selectedEntity && (
                    <div className="p-3 rounded-lg bg-[#121722] border border-slate-800 text-slate-400 text-[11px]">
                      Seleccioná cualquier jugador, balón o material en la cancha 2D/3D para editar sus propiedades y programar su secuencia temporal.
                    </div>
                  )}

                  {selectedPlayer && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-cyan-400">
                          Jugador #{selectedPlayer.number}
                        </span>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => handleDeleteEntity({ type: 'player', id: selectedPlayer.id })}
                            className="p-1 text-rose-400 hover:bg-rose-500/15 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          disabled={readOnly}
                          value={selectedPlayer.number}
                          onChange={(e) =>
                            commitProject((prev) => ({
                              ...prev,
                              players: prev.players.map((p) =>
                                p.id === selectedPlayer.id ? { ...p, number: e.target.value } : p
                              ),
                            }))
                          }
                          placeholder="#"
                          className="px-2 py-1 rounded bg-[#121722] border border-slate-800 text-[11px]"
                        />
                        <input
                          disabled={readOnly}
                          value={selectedPlayer.name}
                          onChange={(e) =>
                            commitProject((prev) => ({
                              ...prev,
                              players: prev.players.map((p) =>
                                p.id === selectedPlayer.id ? { ...p, name: e.target.value } : p
                              ),
                            }))
                          }
                          placeholder="Nombre"
                          className="col-span-2 px-2 py-1 rounded bg-[#121722] border border-slate-800 text-[11px]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          disabled={readOnly}
                          value={selectedPlayer.lineGroup}
                          onChange={(e) =>
                            commitProject((prev) => ({
                              ...prev,
                              players: prev.players.map((p) =>
                                p.id === selectedPlayer.id
                                  ? { ...p, lineGroup: e.target.value as PlayerLineGroup }
                                  : p
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded bg-[#121722] border border-slate-800 text-[11px]"
                        >
                          <option value="Arquero">Arquero</option>
                          <option value="Defensores">Defensor</option>
                          <option value="Mediocampistas">Mediocampista</option>
                          <option value="Delanteros">Delantero</option>
                        </select>
                        <select
                          disabled={readOnly}
                          value={selectedPlayer.team}
                          onChange={(e) =>
                            commitProject((prev) => ({
                              ...prev,
                              players: prev.players.map((p) =>
                                p.id === selectedPlayer.id
                                  ? { ...p, team: e.target.value as 'A' | 'B' | 'neutral' }
                                  : p
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded bg-[#121722] border border-slate-800 text-[11px]"
                        >
                          <option value="A">Equipo A</option>
                          <option value="B">Equipo B</option>
                          <option value="neutral">Comodín</option>
                        </select>
                      </div>

                      {/* Keypoint Timeline Editor for Selected Player */}
                      <div className="pt-2 border-t border-slate-800 space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-300">Hitos de Movimiento</span>
                          {!readOnly && (
                            <div className="flex items-center gap-1">
                              <select
                                value={newKeypointAction}
                                onChange={(event) => setNewKeypointAction(event.target.value as PlayerActionType)}
                                aria-label="Acción del nuevo hito"
                                className="max-w-[92px] bg-[#121722] border border-slate-700 rounded px-1 py-0.5 text-[9px] text-slate-200"
                              >
                                  {(['caminar', 'correr', 'esprintar', 'girar', 'recibir', 'pasar', 'conducir', 'patear', 'saltar', 'marcar', 'desmarcarse', 'quieto'] as PlayerActionType[]).map((action) => (
                                  <option key={action} value={action}>{action}</option>
                                ))}
                              </select>
                              <select
                                value={newKeypointDirection}
                                onChange={(event) => setNewKeypointDirection(event.target.value as typeof newKeypointDirection)}
                                aria-label="Dirección del nuevo hito"
                                title="Elegí hacia dónde va a correr el jugador"
                                className="max-w-[92px] bg-[#121722] border border-slate-700 rounded px-1 py-0.5 text-[9px] text-slate-200"
                              >
                                <option value="derecha">→ Derecha</option>
                                <option value="izquierda">← Izquierda</option>
                                <option value="arriba">↑ Arriba</option>
                                <option value="abajo">↓ Abajo</option>
                                <option value="arriba-derecha">↗ Arriba der.</option>
                                <option value="arriba-izquierda">↖ Arriba izq.</option>
                                <option value="abajo-derecha">↘ Abajo der.</option>
                                <option value="abajo-izquierda">↙ Abajo izq.</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  const ev = evaluatedNow.players[selectedPlayer.id];
                                  const currentX = ev ? ev.x : selectedPlayer.x;
                                  const currentZ = ev ? ev.z : selectedPlayer.z;
                                  const durationSec = Math.max(1, activeStage.durationSec);
                                  const existingKeypoints = [...(selectedPlayer.keypoints || [])].sort((a, b) => a.timeSec - b.timeSec);
                                  const lastKeypoint = existingKeypoints.at(-1);
                                  const useLastPoint = Boolean(lastKeypoint && (lastKeypoint.timeSec >= currentTimeSec || currentTimeSec >= durationSec - 0.05));
                                  const anchorTimeSec = useLastPoint
                                    ? lastKeypoint!.timeSec
                                    : Math.min(currentTimeSec, durationSec);
                                  const anchorX = useLastPoint ? lastKeypoint!.x : currentX;
                                  const anchorZ = useLastPoint ? lastKeypoint!.z : currentZ;
                                  const anchor = existingKeypoints.find((keypoint) => Math.abs(keypoint.timeSec - anchorTimeSec) < 0.05) || {
                                    id: `kp_start_${Date.now().toString(36)}`,
                                    timeSec: Number(anchorTimeSec.toFixed(2)),
                                    x: anchorX,
                                    z: anchorZ,
                                    action: 'quieto' as PlayerActionType,
                                  };
                                  const nextTimeSec = Math.min(durationSec, anchorTimeSec + Math.min(2, durationSec));
                                  if (nextTimeSec <= anchorTimeSec + 0.05) {
                                    showToast('No queda tiempo en esta etapa para agregar otro hito. Aumentá la duración o elegí otra etapa.');
                                    return;
                                  }
                                  const directionDelta: Record<typeof newKeypointDirection, [number, number]> = {
                                    derecha: [10, 0],
                                    izquierda: [-10, 0],
                                    arriba: [0, -10],
                                    abajo: [0, 10],
                                    'arriba-derecha': [8, -8],
                                    'arriba-izquierda': [-8, -8],
                                    'abajo-derecha': [8, 8],
                                    'abajo-izquierda': [-8, 8],
                                  };
                                  const [deltaX, deltaZ] = directionDelta[newKeypointDirection];
                                  const destination = {
                                    id: `kp_${Date.now().toString(36)}`,
                                    timeSec: Number(nextTimeSec.toFixed(2)),
                                    x: Math.max(2, Math.min(98, anchor.x + deltaX)),
                                    z: Math.max(2, Math.min(98, anchor.z + deltaZ)),
                                    action: newKeypointAction,
                                  };
                                  commitProject((prev) => ({
                                    ...prev,
                                    players: prev.players.map((p) =>
                                      p.id === selectedPlayer.id
                                        ? {
                                            ...p,
                                            keypoints: [
                                              ...(p.keypoints || []).filter(
                                                (keypoint) =>
                                                  Math.abs(keypoint.timeSec - destination.timeSec) >= 0.05
                                              ),
                                              anchor,
                                              destination,
                                            ].sort((a, b) => a.timeSec - b.timeSec),
                                          }
                                        : p
                                    ),
                                  }));
                                  showToast(`Hito ${existingKeypoints.length + 1} agregado: ${anchor.timeSec.toFixed(1)}s → ${destination.timeSec.toFixed(1)}s (${newKeypointDirection}).`);
                                }}
                                disabled={activeStage.durationSec <= 0.1}
                                title="Agrega otro hito después del último; la dirección seleccionada define el siguiente tramo."
                                className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                + Agregar
                              </button>
                            </div>
                          )}
                        </div>
                        <p className="text-[9px] text-slate-500">Para cambiar un tramo ya creado, tocá su tiempo y arrastrá al jugador a la nueva posición.</p>
                        <div className="space-y-1 max-h-36 overflow-y-auto">
                          {selectedPlayer.keypoints.map((kp) => (
                            <div
                              key={kp.id}
                              className="px-2 py-1 rounded bg-[#121722] border border-slate-800 flex items-center justify-between gap-1 text-[10px]"
                            >
                              <button
                                type="button"
                                onClick={() => setCurrentTimeSec(kp.timeSec)}
                                className="font-mono text-sky-400 cursor-pointer"
                              >
                                {kp.timeSec.toFixed(1)}s
                              </button>
                              <select
                                disabled={readOnly}
                                value={kp.action}
                                onChange={(e) =>
                                  commitProject((prev) => ({
                                    ...prev,
                                    players: prev.players.map((p) =>
                                      p.id === selectedPlayer.id
                                        ? {
                                            ...p,
                                            keypoints: p.keypoints.map((k) =>
                                              k.id === kp.id
                                                ? { ...k, action: e.target.value as PlayerActionType }
                                                : k
                                            ),
                                          }
                                        : p
                                    ),
                                  }))
                                }
                                className="bg-transparent text-slate-200 border border-slate-700 rounded px-1 py-0.5"
                              >
                                {(
                                  [
                                    'quieto',
                                    'caminar',
                                    'correr',
                                    'esprintar',
                                    'girar',
                                    'recibir',
                                    'pasar',
                                    'conducir',
                                    'patear',
                                    'saltar',
                                    'marcar',
                                    'desmarcarse',
                                  ] as PlayerActionType[]
                                ).map((act) => (
                                  <option key={act} value={act} className="bg-[#121722]">
                                    {act}
                                  </option>
                                ))}
                              </select>
                              {!readOnly && (
                                <select
                                  value={kp.speedType || 'medio'}
                                  onChange={(e) =>
                                    commitProject((prev) => ({
                                      ...prev,
                                      players: prev.players.map((p) =>
                                        p.id === selectedPlayer.id
                                          ? {
                                              ...p,
                                              keypoints: p.keypoints.map((k) =>
                                                k.id === kp.id
                                                  ? {
                                                      ...k,
                                                      speedType: e.target.value as
                                                        | 'lento'
                                                        | 'medio'
                                                        | 'rapido'
                                                        | 'sprint',
                                                    }
                                                  : k
                                              ),
                                            }
                                          : p
                                      ),
                                    }))
                                  }
                                  title="Velocidad individual de este movimiento"
                                  className="bg-transparent text-sky-300 border border-slate-700 rounded px-0.5 py-0.5 text-[9px]"
                                >
                                  <option value="lento" className="bg-[#121722]">L</option>
                                  <option value="medio" className="bg-[#121722]">M</option>
                                  <option value="rapido" className="bg-[#121722]">R</option>
                                  <option value="sprint" className="bg-[#121722]">S</option>
                                </select>
                              )}
                              {!readOnly && selectedPlayer.keypoints.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    commitProject((prev) => ({
                                      ...prev,
                                      players: prev.players.map((p) =>
                                        p.id === selectedPlayer.id
                                          ? { ...p, keypoints: p.keypoints.filter((k) => k.id !== kp.id) }
                                          : p
                                      ),
                                    }))
                                  }
                                  className="text-rose-400 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              handleTogglePlayerStationaryInStage(
                                selectedPlayer.id,
                                !selectedPlayer.locked
                              )
                            }
                            className={`w-full py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                              selectedPlayer.locked
                                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                                : 'border-slate-700 bg-[#121722] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {selectedPlayer.locked
                              ? 'Jugador quieto en esta etapa (clic para mover)'
                              : 'Fijar jugador quieto en esta etapa'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedBall && (
                    <div className="space-y-2">
                      <p className="font-bold text-amber-400">Balón: {selectedBall.label}</p>
                      <div className="space-y-1">
                        {selectedBall.keypoints.map((bk) => (
                          <div
                            key={bk.id}
                            className="px-2 py-1 rounded bg-[#121722] border border-slate-800 flex items-center justify-between gap-1 text-[10px]"
                          >
                            <button
                              type="button"
                              onClick={() => setCurrentTimeSec(bk.timeSec)}
                              className="font-mono text-amber-400 cursor-pointer"
                            >
                              {bk.timeSec.toFixed(1)}s
                            </button>
                            <select
                              disabled={readOnly}
                              value={bk.style}
                              onChange={(e) =>
                                commitProject((prev) => ({
                                  ...prev,
                                  balls: prev.balls.map((b) =>
                                    b.id === selectedBall.id
                                      ? {
                                          ...b,
                                          keypoints: b.keypoints.map((k) =>
                                            k.id === bk.id
                                              ? { ...k, style: e.target.value as BallKeypoint['style'] }
                                              : k
                                          ),
                                        }
                                      : b
                                  ),
                                }))
                              }
                              className="bg-transparent text-slate-200 border border-slate-700 rounded px-1 py-0.5"
                            >
                              <option value="suelo" className="bg-[#121722]">suelo</option>
                              <option value="pase" className="bg-[#121722]">pase raso</option>
                              <option value="conduccion" className="bg-[#121722]">conducción</option>
                              <option value="elevado" className="bg-[#121722]">pase elevado</option>
                              <option value="remate" className="bg-[#121722]">remate</option>
                            </select>
                            {!readOnly && selectedBall.keypoints.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  commitProject((prev) => ({
                                    ...prev,
                                    balls: prev.balls.map((b) =>
                                      b.id === selectedBall.id
                                        ? { ...b, keypoints: b.keypoints.filter((k) => k.id !== bk.id) }
                                        : b
                                    ),
                                  }))
                                }
                                className="text-rose-400 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedObject && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-400">{selectedObject.label}</span>
                        {!readOnly && (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const dup: TacticalFieldObject = {
                                  ...selectedObject,
                                  id: `obj_${Date.now().toString(36)}`,
                                  x: Math.min(96, selectedObject.x + 4),
                                  z: Math.min(96, selectedObject.z + 4),
                                };
                                commitProject((prev) => ({ ...prev, objects: [...prev.objects, dup] }));
                              }}
                              className="p-1 text-sky-400 hover:bg-sky-500/15 rounded cursor-pointer"
                              title="Duplicar"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEntity({ type: 'object', id: selectedObject.id })}
                              className="p-1 text-rose-400 hover:bg-rose-500/15 rounded cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">
                          Rotación: {selectedObject.rotationDeg}°
                        </label>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          disabled={readOnly}
                          value={selectedObject.rotationDeg}
                          onChange={(e) =>
                            commitProject((prev) => ({
                              ...prev,
                              objects: prev.objects.map((o) =>
                                o.id === selectedObject.id
                                  ? { ...o, rotationDeg: Number(e.target.value) }
                                  : o
                              ),
                            }))
                          }
                          className="w-full accent-rose-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">
                          Escala: {selectedObject.scale.toFixed(1)}x
                        </label>
                        <input
                          type="range"
                          min={0.5}
                          max={2.2}
                          step={0.1}
                          disabled={readOnly}
                          value={selectedObject.scale}
                          onChange={(e) =>
                            commitProject((prev) => ({
                              ...prev,
                              objects: prev.objects.map((o) =>
                                o.id === selectedObject.id ? { ...o, scale: Number(e.target.value) } : o
                              ),
                            }))
                          }
                          className="w-full accent-rose-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {rightPanelTab === 'secuencia' && (
                <TacticalSequenceInspectorTab
                  stages={stages}
                  activeStage={activeStage}
                  activeStageIndex={activeStageIndex}
                  hasClipboardStage={Boolean(clipboardStage)}
                  sequenceFinished={sequenceFinished}
                  timelineSummary={timelineSummary}
                  copyDrawingsOnNewStage={copyDrawingsOnNewStage}
                  onToggleCopyDrawingsOnNewStage={() => setCopyDrawingsOnNewStage((v) => !v)}
                  readOnly={readOnly}
                  onSelectStage={handleSelectStage}
                  onAddStage={handleAddStage}
                  onDuplicateStage={handleDuplicateStage}
                  onCopyStage={handleCopyStage}
                  onPasteStage={handlePasteStage}
                  onDeleteStage={handleDeleteStage}
                  onReorderStages={handleReorderStages}
                  onUpdateStageMeta={handleUpdateStageMeta}
                  onRescaleStageDuration={handleRescaleStageDuration}
                  onSyncFromPrevStage={handleSyncFromPrevStage}
                  onTogglePlayerVisibility={handleTogglePlayerVisibilityInStage}
                  onTogglePlayerStationary={handleTogglePlayerStationaryInStage}
                  onSetPlayerSpeedType={handleSetPlayerSpeedTypeInStage}
                  onPlaySingle={handlePlaySingle}
                  onPlayAll={handlePlayAll}
                  onRecordFullSequence={viewMode === '3d' ? handleRecordFullSequence : undefined}
                  isRecordingSequence={isRecordingSequence}
                />
              )}

              {rightPanelTab === 'estadio' && (
                <div className="space-y-2.5 text-[11px]">
                  <div>
                    <label className="text-slate-400 block mb-1">Escenario 3D</label>
                    <select
                      value={project.stadium.environment}
                      onChange={(e) =>
                        commitProject((prev) => ({
                          ...prev,
                          stadium: {
                            ...prev.stadium,
                            environment: e.target.value as StadiumEnvironmentType,
                          },
                        }))
                      }
                      className="w-full px-2 py-1.5 rounded bg-[#121722] border border-slate-800"
                    >
                      <option value="estadio_profesional">Estadio Profesional</option>
                      <option value="cancha_entrenamiento">Cancha Entrenamiento</option>
                      <option value="complejo_deportivo">Complejo Deportivo</option>
                      <option value="cancha_reducida">Cancha Reducida</option>
                      <option value="campo_abierto">Campo sin Tribunas</option>
                      <option value="gimnasio_cubierto">Gimnasio Cubierto</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-slate-400 block mb-1">Iluminación</label>
                      <select
                        value={project.stadium.lighting}
                        onChange={(e) =>
                          commitProject((prev) => ({
                            ...prev,
                            stadium: { ...prev.stadium, lighting: e.target.value as LightingTimeMode },
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[#121722] border border-slate-800"
                      >
                        <option value="noche">Noche Estadio</option>
                        <option value="dia">Día</option>
                        <option value="atardecer">Atardecer</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Calidad Gráfica</label>
                      <select
                        value={project.stadium.quality}
                        onChange={(e) =>
                          commitProject((prev) => ({
                            ...prev,
                            stadium: { ...prev.stadium, quality: e.target.value as GraphicsQualityTier },
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[#121722] border border-slate-800"
                      >
                        <option value="alta">Alta</option>
                        <option value="media">Media</option>
                        <option value="rendimiento">Rendimiento</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Nombre Estadio / Cartel</label>
                    <input
                      disabled={readOnly}
                      value={project.stadium.stadiumName}
                      onChange={(e) =>
                        commitProject((prev) => ({
                          ...prev,
                          stadium: { ...prev.stadium, stadiumName: e.target.value },
                        }))
                      }
                      className="w-full px-2 py-1 rounded bg-[#121722] border border-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {([
                      { key: 'showCrowd', label: 'Público / Butacas' },
                      { key: 'showPerimeterAds', label: 'Cartelería LED' },
                      { key: 'showScoreboard', label: 'Pantalla Club' },
                      { key: 'showFloodlights', label: 'Reflectores' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          commitProject((prev) => ({
                            ...prev,
                            stadium: { ...prev.stadium, [opt.key]: !prev.stadium[opt.key] },
                          }))
                        }
                        className={`px-2 py-1 rounded border text-left cursor-pointer ${
                          project.stadium[opt.key]
                            ? 'border-rose-500 bg-rose-600/15 text-white'
                            : 'border-slate-800 text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {categories.length > 0 && (
                    <div>
                      <label className="text-slate-400 block mb-1">Categoría Vinculada</label>
                      <select
                        disabled={readOnly}
                        value={project.categoryId || ''}
                        onChange={(e) => {
                          const cat = categories.find((c) => c.id === e.target.value);
                          commitProject((prev) => ({
                            ...prev,
                            categoryId: cat?.id,
                            categoryName: cat?.name || prev.categoryName,
                          }));
                        }}
                        className="w-full px-2 py-1 rounded bg-[#121722] border border-slate-800"
                      >
                        <option value="">General</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live 2D Tactical Minimap at Bottom of Right Inspector */}
            <div className="p-2 border-t border-slate-800 bg-[#121722]">
              <div
                onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
                title="Clic para alternar entre vista 2D y 3D"
                className="relative w-full aspect-[16/10] rounded-lg border border-emerald-500/40 bg-emerald-950/90 overflow-hidden cursor-pointer"
              >
                <div className="absolute inset-1 border border-emerald-400/40 pointer-events-none">
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-emerald-400/40" />
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border border-emerald-400/40" />
                </div>
                {project.players.map((pl) => {
                  const ev = evaluatedNow.players[pl.id];
                  const px = ev ? ev.x : pl.x;
                  const pz = ev ? ev.z : pl.z;
                  if (!pl.visible) return null;
                  return (
                    <span
                      key={`mm_${pl.id}`}
                      style={{ left: `${px}%`, top: `${pz}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${
                        pl.team === 'A' ? 'bg-sky-400' : pl.team === 'B' ? 'bg-rose-500' : 'bg-amber-400'
                      }`}
                    />
                  );
                })}
                {project.balls.map((b) => {
                  const ev = evaluatedNow.balls[b.id];
                  return (
                    <span
                      key={`mmb_${b.id}`}
                      style={{ left: `${ev ? ev.x : b.x}%`, top: `${ev ? ev.z : b.z}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white border border-black"
                    />
                  );
                })}
              </div>
            </div>
          </aside>
        )}

        {/* Re-open right panel pill if collapsed */}
        {!zenMode && !showRightPanel && (
          <button
            type="button"
            onClick={() => setShowRightPanel(true)}
            className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#0b0e14]/92 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xl"
          >
            <Settings2 className="w-3.5 h-3.5 text-rose-500" />
            <span>Plantel y ajustes</span>
          </button>
        )}

        {/* Bottom-Left Compact Camera Navigation D-Pad (3D only) */}
        {!zenMode && viewMode === '3d' && showCamWidget && (
          <div className="hidden md:block absolute bottom-3 left-[86px] z-20 w-[232px] rounded-xl border border-slate-800 bg-[#0b0e14]/94 p-2.5 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-200">Controles de Cámara</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleSaveCurrentCameraBookmark}
                  title="Guardar cámara actual"
                  className="p-1 rounded hover:bg-slate-800 text-rose-500 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowCamWidget(false)}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Circular D-Pad */}
              <div className="relative w-20 h-20 rounded-full border border-slate-700 bg-[#121722] flex items-center justify-center shrink-0">
                <button
                  type="button"
                  onClick={() => stage3DRef.current?.nudgeCamera('up')}
                  className="absolute top-1 left-1/2 -translate-x-1/2 p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stage3DRef.current?.nudgeCamera('down')}
                  className="absolute bottom-1 left-1/2 -translate-x-1/2 p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stage3DRef.current?.nudgeCamera('left')}
                  className="absolute left-1 top-1/2 -translate-y-1/2 p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stage3DRef.current?.nudgeCamera('right')}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stage3DRef.current?.nudgeCamera('reset')}
                  title="Restablecer cámara"
                  className="w-7 h-7 rounded-full border border-slate-700 bg-slate-800 hover:bg-rose-600 flex items-center justify-center text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>

              {/* Zoom / Rotate / Pan Toggles */}
              <div className="flex-1 space-y-1.5 text-[11px]">
                {([
                  { label: 'Zoom', val: camAllowZoom, set: setCamAllowZoom },
                  { label: 'Rotar', val: camAllowRotate, set: setCamAllowRotate },
                  { label: 'Mover', val: camAllowPan, set: setCamAllowPan },
                ] as const).map((tog) => (
                  <div key={tog.label} className="flex items-center justify-between">
                    <span className="text-slate-300">{tog.label}</span>
                    <button
                      type="button"
                      onClick={() => tog.set(!tog.val)}
                      className={`w-8 h-4 rounded-full p-0.5 transition-colors cursor-pointer ${
                        tog.val ? 'bg-rose-600' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block w-3 h-3 rounded-full bg-white transition-transform ${
                          tog.val ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!zenMode && viewMode === '3d' && !showCamWidget && (
          <button
            type="button"
            onClick={() => setShowCamWidget(true)}
            className="hidden md:flex absolute bottom-3 left-[86px] z-20 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#0b0e14]/92 text-[11px] items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-rose-500" />
            <span>Cámara</span>
          </button>
        )}

        {/* Bottom-Center Camera Presets, Stage Sequence Strip & Scrubber Dock */}
        {!zenMode && (
          <div className={`absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 w-[min(780px,calc(100%-24px))] ${showCamWidget ? 'md:w-[min(760px,calc(100%-610px))]' : 'md:w-[min(760px,calc(100%-390px))]'} max-h-[100px] md:max-h-none overflow-y-auto no-scrollbar space-y-1.5`}>
            {/* Camera Presets + Saved Bookmarks */}
            {viewMode === '3d' && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {cameraPresetButtons.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => {
                      setCameraPreset(cp.id);
                      stage3DRef.current?.applyCameraPreset(cp.id);
                    }}
                    className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                      cameraPreset === cp.id
                        ? 'border-rose-500 bg-rose-600/25 text-white font-semibold'
                        : 'border-slate-700/80 bg-[#0b0e14]/92 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {cp.label}
                  </button>
                ))}
                {project.savedCameras.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-center rounded-lg border border-sky-500/40 bg-[#0b0e14]/92 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => stage3DRef.current?.applyBookmark(bm)}
                      className="px-2 py-0.5 text-[10.5px] text-sky-300 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      {bm.name}
                    </button>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() =>
                          commitProject((prev) => ({
                            ...prev,
                            savedCameras: prev.savedCameras.filter((c) => c.id !== bm.id),
                          }))
                        }
                        className="pr-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Secuencia de Animaciones Panel */}
            <TacticalSequenceStrip
              stages={stages}
              activeStageIndex={activeStageIndex}
              currentTimeSec={currentTimeSec}
              isPlaying={isPlaying}
              playMode={playMode}
              isInTransitionPause={isInTransitionPause}
              pauseRemainingSec={pauseRemainingSec}
              sequenceFinished={sequenceFinished}
              globalSpeed={playbackSpeed}
              timelineSummary={timelineSummary}
              readOnly={readOnly}
              onPlayAll={handlePlayAll}
              onPlaySingle={handlePlaySingle}
              onPauseResume={handlePauseResume}
              onStop={handleStopSequence}
              onRestartSequence={handleRestartSequence}
              onPrevStage={handlePrevStage}
              onNextStage={handleNextStage}
              onSelectStage={handleSelectStage}
              onGlobalSpeedChange={handleGlobalSpeedChange}
              onAddStage={handleAddStage}
              onReorderStages={handleReorderStages}
              onOpenSequenceEditor={() => {
                setShowRightPanel(true);
                setRightPanelTab('secuencia');
              }}
              isRecordingSequence={isRecordingSequence}
              onRecordFullSequence={viewMode === '3d' ? handleRecordFullSequence : undefined}
            />

            {/* Active Stage Fine Scrubber Bar */}
            <div className="px-3 py-1.5 rounded-xl border border-slate-800 bg-[#0b0e14]/95 flex items-center gap-2 shadow-2xl">
              <span className="text-[10px] font-mono text-rose-400 font-bold whitespace-nowrap shrink-0 truncate max-w-[120px]">
                {activeStage.name}
              </span>
              <input
                type="range"
                min={0}
                max={activeStage.durationSec}
                step={0.1}
                value={currentTimeSec}
                onChange={(e) => {
                  setIsPlaying(false);
                  setIsInTransitionPause(false);
                  setSequenceFinished(false);
                  const val = Number(e.target.value);
                  currentTimeRef.current = val;
                  setCurrentTimeSec(val);
                }}
                className="flex-1 accent-rose-500 cursor-pointer"
              />
              <span className="text-[10.5px] font-mono tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                {formatTimeSec(currentTimeSec)} / {formatTimeSec(activeStage.durationSec)}
              </span>
            </div>
          </div>
        )}

        {/* Bottom-Right Simulation Control Box */}
        {!zenMode && (
          <div className="hidden md:flex absolute bottom-2.5 right-3 z-20 w-[274px] rounded-xl border border-slate-800 bg-[#0b0e14]/95 p-2.5 flex-col gap-2 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-100">Simulación</span>
              <button
                type="button"
                onClick={() => {
                  setSimEnabled((s) => !s);
                  if (simEnabled) setIsPlaying(false);
                }}
                className={`w-8 h-4 rounded-full p-0.5 transition-colors cursor-pointer ${
                  simEnabled ? 'bg-rose-600' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-3 h-3 rounded-full bg-white transition-transform ${
                    simEnabled ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <select
                value={playbackSpeed}
                onChange={(e) => handleGlobalSpeedChange(Number(e.target.value) as StagePlaybackSpeed)}
                className="px-2 py-1 rounded-lg bg-[#121722] border border-slate-800 text-slate-200 tabular-nums"
              >
                <option value={0.25}>Vel: 0.25x</option>
                <option value={0.5}>Vel: 0.5x</option>
                <option value={1}>Vel: 1.0x</option>
                <option value={1.5}>Vel: 1.5x</option>
                <option value={2}>Vel: 2.0x</option>
              </select>
              <select
                value={simMode}
                onChange={(e) => {
                  const m = e.target.value as 'Normal' | 'Bucle' | 'Cinematica';
                  setSimMode(m);
                  if (m === 'Cinematica' && viewMode === '3d') {
                    setCameraPreset('cinematica');
                    stage3DRef.current?.applyCameraPreset('cinematica');
                  }
                }}
                className="px-2 py-1 rounded-lg bg-[#121722] border border-slate-800 text-slate-200"
              >
                <option value="Normal">Modo: Normal</option>
                <option value="Bucle">Modo: Bucle</option>
                <option value="Cinematica">Cinemática</option>
              </select>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={!simEnabled}
                onClick={isPlaying ? handlePauseResume : handlePlayAll}
                className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pausar' : 'Reproducir Todo'}</span>
              </button>
              {viewMode === '3d' && (
                <button
                  type="button"
                  onClick={handleRecordFullSequence}
                  title={isRecording ? 'Detener grabación WebM' : 'Grabar secuencia completa WebM'}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center cursor-pointer ${
                    isRecording
                      ? 'border-rose-500 bg-rose-600/25 text-rose-500'
                      : 'border-slate-700 bg-[#121722] text-slate-300'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <TacticalArenaHubModal
        open={hubOpen}
        onClose={() => setHubOpen(false)}
        projects={projects}
        activeProjectId={project.id}
        institutionId={activeInstitution.id}
        clubName={activeInstitution.name}
        crestInitials={activeInstitution.crestInitials}
        accentColor={activeInstitution.primaryColor}
        categories={categories}
        onSelectProject={(p) => {
          hasDirtyProjectRef.current = false;
          setIsPlaying(false);
          setIsInTransitionPause(false);
          setSequenceFinished(false);
          currentTimeRef.current = 0;
          setCurrentTimeSec(0);
          setProject(ensureProjectHasStages(p).project);
        }}
        onCreateProject={(p) => {
          const normalized = ensureProjectHasStages(p).project;
          hasDirtyProjectRef.current = true;
          setIsPlaying(false);
          setIsInTransitionPause(false);
          setSequenceFinished(false);
          currentTimeRef.current = 0;
          setCurrentTimeSec(0);
          setProject(normalized);
          const next = upsertTacticalArenaProject(activeInstitution.id, normalized);
          setProjects(next);
        }}
        onDuplicateProject={(id) => {
          const target = projects.find((p) => p.id === id);
          if (!target) return;
          const dup = duplicateProjectWithSequence(target);
          const next = upsertTacticalArenaProject(activeInstitution.id, dup);
          setProjects(next);
          void syncTacticalArenaProjectToFirestore(activeInstitution.id, dup).catch(() => undefined);
          showToast(`Secuencia "${dup.title}" duplicada.`);
        }}
        onDeleteProject={(id) => {
          const next = deleteTacticalArenaProject(activeInstitution.id, id);
          setProjects(next);
          void deleteTacticalArenaProjectFromFirestore(activeInstitution.id, id).catch(() => undefined);
          if (project.id === id) {
            hasDirtyProjectRef.current = false;
            setProject(ensureProjectHasStages(next[0] || buildFallbackEmpty()).project);
          }
        }}
        onToggleFavorite={(id) => {
          const target = projects.find((p) => p.id === id);
          if (!target) return;
          const updatedFav = {
            ...target,
            isFavorite: !target.isFavorite,
          };
          const next = upsertTacticalArenaProject(activeInstitution.id, updatedFav);
          setProjects(next);
          void syncTacticalArenaProjectToFirestore(activeInstitution.id, updatedFav).catch(() => undefined);
          if (project.id === id) setProject({ ...project, isFavorite: !project.isFavorite });
        }}
      />

      <TacticalArenaDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        project={project}
        readOnly={readOnly}
        onUpdate={(patch) => commitProject((prev) => ({ ...prev, ...patch }))}
      />

      <TacticalArenaExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        project={project}
        analytics={sequenceAnalytics}
        onCaptureSnapshot={(fmt) =>
          (viewMode === '3d' ? stage3DRef.current?.captureSnapshot(fmt) : null) ||
          renderTacticalProjectThumbnailDataUrl(activeStageAsProject) ||
          null
        }
        isRecording={isRecording}
        onToggleRecordWebM={handleRecordFullSequence}
        onSaveToExerciseLibrary={handleSaveToExerciseLibrary}
        onSendToTrainings={handleSendToTrainings}
        onSendToPlanning={handleSendToPlanning}
      />

      <TacticalArenaAnalyticsModal
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        analytics={analytics}
        sequenceAnalytics={sequenceAnalytics}
        stageCount={stages.length}
      />
    </div>
  );
};
