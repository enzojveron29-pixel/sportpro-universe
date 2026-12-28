import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudSun,
  Dumbbell,
  Flame,
  Maximize2,
  Moon,
  Pause,
  PenTool,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  RotateCw,
  Send,
  SkipForward,
  Square,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getEntityMedia } from '../../../lib/mediaUtils';
import { PlanningMediaAsset, resolveMediaPreviewUrl } from '../../../lib/planningMedia';
import { ExerciseCatalogItem } from '../../../lib/planningUtils';
import {
  DailyWorkoutLab,
  LabTimerConfig,
  LabWorkoutExercise,
  WORKOUT_TIMERS_PRESETS,
} from '../../../lib/trainingLabUtils';
import { ExerciseMediaLightboxModal } from '../exercises/ExerciseMediaLightboxModal';
import {
  ExerciseMediaItem,
  getEmbedVideoInfo,
  resolveExerciseMediaSummary,
} from '../exercises/exerciseMediaHelper';
import { playBoxingBellFinish, playBoxingBellStart } from '../../../lib/audio';

interface IndependentTimerStripProps {
  isDark: boolean;
  timers: LabTimerConfig[];
  onAddCustomTimer: (timer: LabTimerConfig) => void;
}

export function playAudioBeep(freq = 880, durationMs = 180) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.14;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    window.setTimeout(() => {
      osc.stop();
      ctx.close().catch(() => undefined);
    }, durationMs);
  } catch {
    // ignore audio permissions
  }
}

export function formatSecondsClock(secTotal: number): string {
  const s = Math.max(0, Math.floor(secTotal));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const IndependentTimersPanel: React.FC<IndependentTimerStripProps> = ({
  isDark,
  timers,
  onAddCustomTimer,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState('hiit_30_30');
  const [workSec, setWorkSec] = useState(30);
  const [restSec, setRestSec] = useState(30);
  const [rounds, setRounds] = useState(8);
  const [mode, setMode] = useState<LabTimerConfig['mode']>('hiit');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [flashEnabled, setFlashEnabled] = useState(true);

  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<'work' | 'rest'>('work');
  const [currentRound, setCurrentRound] = useState(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [phaseLeftSec, setPhaseLeftSec] = useState(30);
  const [flashActive, setFlashActive] = useState(false);

  const applyPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const p =
      WORKOUT_TIMERS_PRESETS.find((x) => x.id === presetId) ||
      timers.find((t) => t.id === presetId);
    if (!p) return;
    setIsRunning(false);
    setMode(p.mode);
    setWorkSec(p.workSec || 0);
    setRestSec(p.restSec || 0);
    setRounds(p.rounds || 1);
    setCurrentRound(1);
    setPhase('work');
    setElapsedSec(0);
    setPhaseLeftSec(p.workSec || 0);
  };

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((e) => e + 1);
      if (mode === 'stopwatch') return;

      setPhaseLeftSec((prev) => {
        if (prev > 1) return prev - 1;
        if (flashEnabled) {
          setFlashActive(true);
          window.setTimeout(() => setFlashActive(false), 600);
        }

        if (phase === 'work' && restSec > 0) {
          if (soundEnabled) playAudioBeep(660, 240);
          setPhase('rest');
          return restSec;
        }
        if (currentRound < rounds) {
          if (soundEnabled) playBoxingBellStart();
          setCurrentRound((r) => r + 1);
          setPhase('work');
          return workSec;
        }
        if (soundEnabled) playBoxingBellFinish();
        setIsRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, mode, phase, currentRound, rounds, workSec, restSec, soundEnabled, flashEnabled]);

  const resetTimer = () => {
    setIsRunning(false);
    setPhase('work');
    setCurrentRound(1);
    setElapsedSec(0);
    setPhaseLeftSec(workSec);
  };

  const cardBg = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';

  return (
    <div
      style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      className={`p-4 transition-colors ${cardBg} ${flashActive ? 'ring-2 ring-rose-500' : ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-rose-500">
              Motor de Temporizadores Independiente (HIIT · Estaciones · Rondas · Cronómetro)
            </p>
            <p className={`text-[11px] ${mutedCls}`}>
              Sigue ejecutándose mientras recorres bloques, pizarra o participantes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPresetId}
            onChange={(e) => applyPreset(e.target.value)}
            className={inputCls}
          >
            {WORKOUT_TIMERS_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
            {timers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className={`rounded-xl border p-2 ${soundEnabled ? 'border-emerald-500/40 text-emerald-400' : mutedCls}`}
            title="Alerta sonora"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setFlashEnabled((f) => !f)}
            className={`rounded-xl border p-2 ${flashEnabled ? 'border-amber-500/40 text-amber-400' : mutedCls}`}
            title="Alerta visual"
          >
            <Bell className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
        <div className="flex items-center gap-4 lg:col-span-5">
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${phase === 'rest' ? 'text-sky-400' : 'text-rose-500'}`}>
              {mode === 'stopwatch'
                ? 'Cronómetro Libre'
                : `${phase === 'work' ? 'TRABAJO' : 'DESCANSO'} · Ronda ${currentRound}/${rounds}`}
            </p>
            <p className="font-mono text-3xl font-black tracking-tight tabular-nums">
              {mode === 'stopwatch' ? formatSecondsClock(elapsedSec) : formatSecondsClock(phaseLeftSec)}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!isRunning && soundEnabled) playBoxingBellStart();
                setIsRunning((r) => !r);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isRunning ? 'Pausar' : 'Iniciar'}
            </button>
            <button
              type="button"
              onClick={resetTimer}
              className={`rounded-xl border p-2 transition ${isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'}`}
              title="Reiniciar"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:col-span-7">
          <div>
            <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Modo</label>
            <select
              value={mode}
              onChange={(e) => {
                setIsRunning(false);
                setMode(e.target.value as LabTimerConfig['mode']);
              }}
              className={`${inputCls} w-full`}
            >
              <option value="stopwatch">Cronómetro</option>
              <option value="countdown">Regresivo</option>
              <option value="hiit">HIIT</option>
              <option value="station">Por estación</option>
              <option value="round">Por ronda</option>
              <option value="exercise">Por ejercicio</option>
              <option value="custom">Personalizado</option>
            </select>
          </div>
          <div>
            <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Trabajo (s)</label>
            <input
              type="number"
              min={0}
              value={workSec}
              onChange={(e) => {
                const v = Math.max(0, Number(e.target.value) || 0);
                setWorkSec(v);
                if (!isRunning) setPhaseLeftSec(v);
              }}
              className={`${inputCls} w-full`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Descanso (s)</label>
            <input
              type="number"
              min={0}
              value={restSec}
              onChange={(e) => setRestSec(Math.max(0, Number(e.target.value) || 0))}
              className={`${inputCls} w-full`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Rondas</label>
            <input
              type="number"
              min={1}
              value={rounds}
              onChange={(e) => setRounds(Math.max(1, Number(e.target.value) || 1))}
              className={`${inputCls} w-full`}
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() =>
                onAddCustomTimer({
                  id: `tm_${Date.now()}`,
                  label: `${mode.toUpperCase()} ${workSec}s/${restSec}s x${rounds}`,
                  mode,
                  workSec,
                  restSec,
                  rounds,
                  soundEnabled,
                  visualFlashEnabled: flashEnabled,
                })
              }
              className={`inline-flex w-full items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                isDark ? 'border-white/[0.10] hover:border-rose-500' : 'border-slate-200 hover:border-rose-500'
              }`}
            >
              <Plus className="h-3.5 w-3.5" /> Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =================== EMBEDDED & FULLSCREEN FIELD EXECUTION COCKPIT =================== */

type FieldCockpitTab = 'exec' | 'circuit' | 'attendance';

interface FieldExecutionCockpitProps {
  isDark: boolean;
  canEdit?: boolean;
  workout: DailyWorkoutLab;
  exerciseCatalog?: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  autoStartClock?: boolean;
  isFullscreen?: boolean;
  onToggleThemeContrast?: () => void;
  onUpdateWorkout: (updater: (prev: DailyWorkoutLab) => DailyWorkoutLab) => void;
  onFinishWorkoutOpenSummary: () => void;
  onOpenFullscreenHUD?: () => void;
  onOpenSmartQR?: () => void;
  onSendLoadToScience?: (avgRpe: number, actualLoadAu: number, presentCount: number) => void;
  onCloseFullscreen?: () => void;
}

const WEATHER_OPTIONS = ['Despejado / Ideal', 'Nublado', 'Lluvia leve', 'Calor intenso', 'Frío / Viento', 'Indoor / Gimnasio'];
const SURFACE_OPTIONS = ['Óptimo / Seco', 'Húmedo / Rápido', 'Pesado / Lento', 'Sintético', 'Parquet / Sala'];

export const FieldExecutionCockpit: React.FC<FieldExecutionCockpitProps> = ({
  isDark,
  canEdit = true,
  workout,
  exerciseCatalog = [],
  mediaAssets,
  autoStartClock = false,
  isFullscreen = false,
  onToggleThemeContrast,
  onUpdateWorkout,
  onFinishWorkoutOpenSummary,
  onOpenFullscreenHUD,
  onOpenSmartQR,
  onSendLoadToScience,
  onCloseFullscreen,
}) => {
  const orderedExercises = useMemo(() => {
    const out: Array<{ blockId: string; blockName: string; blockColor: string; slot: LabWorkoutExercise }> = [];
    workout.blocks.forEach((blk) => {
      workout.exercises
        .filter((e) => e.blockId === blk.id)
        .forEach((slot) =>
          out.push({ blockId: blk.id, blockName: blk.name, blockColor: blk.color, slot })
        );
    });
    return out;
  }, [workout.blocks, workout.exercises]);

  const [cockpitTab, setCockpitTab] = useState<FieldCockpitTab>('exec');
  const [cursorIdx, setCursorIdx] = useState(0);
  const [sessionRunning, setSessionRunning] = useState(autoStartClock);
  const [mainElapsedSec, setMainElapsedSec] = useState(() => workout.execution.elapsedSeconds || 0);
  const [exerciseCountdownSec, setExerciseCountdownSec] = useState(90);
  const [restCountdownSec, setRestCountdownSec] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [mediaCursor, setMediaCursor] = useState(0);
  const [stageMode, setStageMode] = useState<'media' | 'whiteboard'>('media');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Circuit live state
  const circuitBlocks = useMemo(
    () => workout.blocks.filter((b) => b.circuit?.enabled),
    [workout.blocks]
  );
  const [circuitRunning, setCircuitRunning] = useState(false);
  const [circuitPhase, setCircuitPhase] = useState<'work' | 'station_rest' | 'round_rest'>('work');
  const [circuitRound, setCircuitRound] = useState(1);
  const [circuitSecLeft, setCircuitSecLeft] = useState(
    () => circuitBlocks[0]?.circuit?.stationDurationSec ?? 40
  );
  const activeCircuitBlock = circuitBlocks[0] || workout.blocks[0] || null;
  const activeCircuitCfg = activeCircuitBlock?.circuit || {
    enabled: true,
    circuitName: activeCircuitBlock?.name || 'Circuito de Campo',
    stationsCount: Math.max(2, orderedExercises.length || 4),
    stationDurationSec: 40,
    stationRestSec: 20,
    roundsCount: 3,
    roundRestSec: 90,
    autoRotateGroups: true,
  };

  const currentItem = orderedExercises[cursorIdx] || null;
  const nextItem = orderedExercises[cursorIdx + 1] || null;

  useEffect(() => {
    setMainElapsedSec(workout.execution.elapsedSeconds || 0);
  }, [workout.id]);

  useEffect(() => {
    setMediaCursor(0);
    if (currentItem) {
      setExerciseCountdownSec(
        currentItem.slot.durationSec || (currentItem.slot.durationMin || 5) * 60
      );
      setRestCountdownSec(0);
    }
  }, [cursorIdx, currentItem?.slot.id]);

  // Main live field clock + automatic exercise/rest countdowns
  useEffect(() => {
    if (!sessionRunning) return;
    const id = window.setInterval(() => {
      setMainElapsedSec((t) => t + 1);
      setExerciseCountdownSec((c) => {
        if (c <= 0) return 0;
        if (c === 1 && soundOn) playAudioBeep(980, 260);
        return c - 1;
      });
      setRestCountdownSec((r) => {
        if (r <= 0) return 0;
        if (r === 1 && soundOn) playAudioBeep(1140, 260);
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionRunning, soundOn]);

  // Circuit automatic rotation clock
  useEffect(() => {
    if (!circuitRunning) return;
    const id = window.setInterval(() => {
      setCircuitSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        if (circuitPhase === 'work') {
          if (activeCircuitCfg.stationRestSec > 0) {
            if (soundOn) playAudioBeep(740, 240);
            setCircuitPhase('station_rest');
            return activeCircuitCfg.stationRestSec;
          }
          if (circuitRound < activeCircuitCfg.roundsCount) {
            if (soundOn) playBoxingBellStart();
            setCircuitRound((r) => r + 1);
            return activeCircuitCfg.stationDurationSec;
          }
          if (soundOn) playBoxingBellFinish();
          setCircuitRunning(false);
          return 0;
        }
        if (circuitPhase === 'station_rest') {
          if (circuitRound < activeCircuitCfg.roundsCount) {
            if (activeCircuitCfg.roundRestSec > 0) {
              if (soundOn) playAudioBeep(740, 240);
              setCircuitPhase('round_rest');
              return activeCircuitCfg.roundRestSec;
            }
            if (soundOn) playBoxingBellStart();
            setCircuitRound((r) => r + 1);
            setCircuitPhase('work');
            return activeCircuitCfg.stationDurationSec;
          }
          if (soundOn) playBoxingBellFinish();
          setCircuitRunning(false);
          return 0;
        }
        if (soundOn) playBoxingBellStart();
        setCircuitRound((r) => r + 1);
        setCircuitPhase('work');
        return activeCircuitCfg.stationDurationSec;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [circuitRunning, circuitPhase, circuitRound, activeCircuitCfg, soundOn]);

  // Resolve media URLs for current slot + catalog snapshot
  useEffect(() => {
    let cancelled = false;
    const neededIds = new Set<string>(workout.mediaAssetIds || []);
    orderedExercises.forEach((o) => (o.slot.mediaAssetIds || []).forEach((id) => neededIds.add(id)));
    const targetAssets = mediaAssets.filter((m) => neededIds.has(m.id));
    if (targetAssets.length === 0) return;
    const load = async () => {
      const next: Record<string, string> = {};
      for (const m of targetAssets) {
        next[m.id] = await resolveMediaPreviewUrl(m).catch(() => m.downloadUrl);
      }
      if (!cancelled) setResolvedUrls(next);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [mediaAssets, workout.mediaAssetIds, orderedExercises]);

  const currentMediaSummary = useMemo(() => {
    if (!currentItem) return null;
    const slot = currentItem.slot;
    const catalogMatch =
      exerciseCatalog.find((e) => e.id === slot.exerciseId) || slot.librarySnapshot;
    const merged = {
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
    const baseSummary = resolveExerciseMediaSummary(merged, mediaAssets, resolvedUrls);
    const slotAttachments = getEntityMedia(slot.id);
    if (slotAttachments.length > 0) {
      const seen = new Set(baseSummary.items.map((x) => x.url));
      const extra: ExerciseMediaItem[] = slotAttachments
        .filter((att) => Boolean(att.dataUrl) && !seen.has(att.dataUrl))
        .map((att) => ({
          id: att.id,
          kind: att.kind === 'video' ? 'video' : att.kind === 'gif' ? 'gif' : 'image',
          url: att.dataUrl,
          title: att.name,
          subtitle: 'Demo de sesión',
        }));
      if (extra.length > 0) {
        return {
          ...baseSummary,
          items: [...extra, ...baseSummary.items],
        };
      }
    }
    return baseSummary;
  }, [currentItem, exerciseCatalog, mediaAssets, resolvedUrls, workout.sport]);

  const activeMediaList = currentMediaSummary?.items || [];
  const activeStageItem = activeMediaList[mediaCursor] || activeMediaList[0] || null;
  const activeStageEmbed =
    activeStageItem?.kind === 'video' ? getEmbedVideoInfo(activeStageItem.url) : null;

  const toggleMarkComplete = (slotId: string) => {
    if (!canEdit) return;
    onUpdateWorkout((prev) => {
      const exists = prev.execution.completedExerciseIds.includes(slotId);
      const completedExerciseIds = exists
        ? prev.execution.completedExerciseIds.filter((id) => id !== slotId)
        : [...prev.execution.completedExerciseIds, slotId];
      const skippedExerciseIds = prev.execution.skippedExerciseIds.filter((id) => id !== slotId);
      return {
        ...prev,
        status: 'En ejecución',
        execution: {
          ...prev.execution,
          elapsedSeconds: mainElapsedSec,
          completedExerciseIds,
          skippedExerciseIds,
        },
      };
    });
  };

  const toggleSetComplete = (slot: LabWorkoutExercise, setNum: number, totalSets: number) => {
    if (!canEdit) return;
    const prevSets = workout.execution.completedSetsBySlotId?.[slot.id] || [];
    const removing = prevSets.includes(setNum);
    const nextSets = removing
      ? prevSets.filter((n) => n !== setNum)
      : [...prevSets, setNum].sort((a, b) => a - b);

    if (!removing) {
      if (soundOn) playAudioBeep(880, 140);
      const restSec = slot.restBetweenSetsSec ?? 60;
      if (restSec > 0 && nextSets.length < totalSets) {
        setRestCountdownSec(restSec);
      }
    }

    onUpdateWorkout((prev) => {
      const nextMap = {
        ...(prev.execution.completedSetsBySlotId || {}),
        [slot.id]: nextSets,
      };
      const allDone = nextSets.length >= totalSets;
      const completedExerciseIds = allDone
        ? Array.from(new Set([...prev.execution.completedExerciseIds, slot.id]))
        : prev.execution.completedExerciseIds;
      return {
        ...prev,
        status: 'En ejecución',
        execution: {
          ...prev.execution,
          elapsedSeconds: mainElapsedSec,
          completedSetsBySlotId: nextMap,
          completedExerciseIds,
        },
      };
    });
  };

  const completedCount = workout.execution.completedExerciseIds.length;
  const totalCount = Math.max(1, orderedExercises.length);
  const progressPct = Math.min(100, Math.round((completedCount / totalCount) * 100));

  const presentAthletes = workout.participants.filter((p) => p.status !== 'Ausente');
  const avgLiveRpe = useMemo(() => {
    const valid = presentAthletes.map((p) => p.rpe).filter((r): r is number => typeof r === 'number' && r > 0);
    if (valid.length === 0) return workout.execution.perceivedTeamRpe || workout.targetRpe;
    return Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1));
  }, [presentAthletes, workout.execution.perceivedTeamRpe, workout.targetRpe]);

  const effectiveActualMinutes = Math.max(
    workout.execution.actualDurationMin || workout.estimatedDurationMin,
    Math.round(mainElapsedSec / 60) || workout.estimatedDurationMin
  );
  const actualLoadAu = Math.round(effectiveActualMinutes * avgLiveRpe);

  const shellCls = isDark
    ? 'bg-[#0B0E14] text-slate-100'
    : 'bg-slate-50 text-slate-900';
  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900';
  const subSurfaceCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50 border-slate-200/80 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';

  return (
    <div className={isFullscreen ? `fixed inset-0 z-50 flex flex-col ${shellCls}` : 'space-y-4'}>
      {/* Top Field Execution Header Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3 ${
          isFullscreen ? 'border-x-0 border-t-0 rounded-none' : 'rounded-2xl shadow-sm'
        } ${surfaceCls}`}
      >
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-rose-500">
            EJECUCIÓN EN CAMPO · {workout.code} · {workout.sport} · {workout.teamName}
          </p>
          <h2 className="font-display truncate text-base font-extrabold sm:text-lg">
            {workout.title || 'Entrenamiento Activo'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className={`rounded-xl border px-3.5 py-1 text-center ${subSurfaceCls}`}>
            <p className={`text-[9px] font-bold uppercase ${mutedCls}`}>Cronómetro Campo</p>
            <p className="font-mono text-lg font-black tabular-nums text-emerald-400">
              {formatSecondsClock(mainElapsedSec)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!sessionRunning && soundOn) playBoxingBellStart();
              setSessionRunning((r) => !r);
              if (!sessionRunning) {
                onUpdateWorkout((p) => ({
                  ...p,
                  status: 'En ejecución',
                  execution: { ...p.execution, elapsedSeconds: mainElapsedSec },
                }));
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sessionRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {sessionRunning ? 'Pausar' : 'Iniciar Reloj'}
          </button>

          <button
            type="button"
            onClick={() => {
              setSessionRunning(false);
              setMainElapsedSec(0);
              onUpdateWorkout((p) => ({
                ...p,
                execution: { ...p.execution, elapsedSeconds: 0 },
              }));
            }}
            className={`rounded-xl border p-2 transition cursor-pointer ${subSurfaceCls}`}
            title="Reiniciar cronómetro"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className={`rounded-xl border p-2 transition cursor-pointer ${subSurfaceCls} ${
              soundOn ? 'text-emerald-400' : mutedCls
            }`}
            title="Audio alerta de campo"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {onOpenSmartQR && (
            <button
              type="button"
              onClick={onOpenSmartQR}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${subSurfaceCls}`}
              title="QR Check-in en cancha"
            >
              <QrCode className="h-4 w-4 text-rose-500" /> QR Campo
            </button>
          )}

          {onToggleThemeContrast && (
            <button
              type="button"
              onClick={onToggleThemeContrast}
              className={`rounded-xl border p-2 cursor-pointer ${subSurfaceCls}`}
              title="Alternar contraste Día / Noche"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
            </button>
          )}

          {!isFullscreen && onOpenFullscreenHUD && (
            <button
              type="button"
              onClick={onOpenFullscreenHUD}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${subSurfaceCls}`}
            >
              <Maximize2 className="h-4 w-4 text-rose-500" /> Pantalla Completa
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={() => {
                if (soundOn) playBoxingBellFinish();
                onUpdateWorkout((prev) => ({
                  ...prev,
                  execution: {
                    ...prev.execution,
                    elapsedSeconds: mainElapsedSec,
                    actualDurationMin: Math.max(1, Math.round(mainElapsedSec / 60) || prev.estimatedDurationMin),
                    actualEndTime: new Date().toTimeString().slice(0, 5),
                    perceivedTeamRpe: Math.round(avgLiveRpe),
                  },
                }));
                onFinishWorkoutOpenSummary();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-black uppercase tracking-wider text-white hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="h-3.5 w-3.5" /> Finalizar & Evaluar
            </button>
          )}

          {isFullscreen && onCloseFullscreen && (
            <button
              type="button"
              onClick={onCloseFullscreen}
              className={`rounded-xl border p-2 cursor-pointer ${subSurfaceCls}`}
              title="Salir de Modo Pantalla Completa"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Progress & Environment Bar */}
      <div className={`rounded-2xl border px-4 py-3 ${surfaceCls} ${isFullscreen ? 'mx-4 mt-3' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'exec', label: `Ejercicios (${completedCount}/${orderedExercises.length})`, Icon: Dumbbell },
                { id: 'circuit', label: 'Modo Circuito & Rotaciones', Icon: RotateCw },
                { id: 'attendance', label: `Asistencia & sRPE (${presentAthletes.length}/${workout.participants.length})`, Icon: Users },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setCockpitTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  cockpitTab === id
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

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <CloudSun className="h-3.5 w-3.5 text-amber-400" />
              <select
                disabled={!canEdit}
                value={workout.execution.weatherCondition || WEATHER_OPTIONS[0]}
                onChange={(e) =>
                  onUpdateWorkout((p) => ({
                    ...p,
                    execution: { ...p.execution, weatherCondition: e.target.value },
                  }))
                }
                className={inputCls}
              >
                {WEATHER_OPTIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <select
              disabled={!canEdit}
              value={workout.execution.surfaceCondition || SURFACE_OPTIONS[0]}
              onChange={(e) =>
                onUpdateWorkout((p) => ({
                  ...p,
                  execution: { ...p.execution, surfaceCondition: e.target.value },
                }))
              }
              className={inputCls}
            >
              {SURFACE_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  Superficie: {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className={mutedCls}>
              Progreso de Campo ({completedCount}/{orderedExercises.length} completados) · Carga estimada real:{' '}
              <strong className="font-mono text-sky-400">{actualLoadAu} AU</strong>
            </span>
            <span className="font-mono font-bold tabular-nums text-rose-500">{progressPct}%</span>
          </div>
          <div className={`h-2 w-full overflow-hidden rounded-full ${isDark ? 'bg-white/[0.08]' : 'bg-slate-200'}`}>
            <div className="h-full bg-rose-600 transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      {/* BODY CONTENT */}
      <div className={isFullscreen ? 'min-h-0 flex-1 overflow-y-auto px-4 pb-5' : ''}>
        {cockpitTab === 'exec' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {!currentItem ? (
              <div
                style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                className="col-span-12 flex flex-col items-center justify-center sp-neon-card p-10 text-center"
              >
                <Dumbbell className="h-12 w-12 text-rose-500" />
                <h3 className="font-display mt-3 text-lg font-bold">
                  Esta sesión no tiene ejercicios cargados aún
                </h3>
                <p className={`mt-1 text-xs ${mutedCls}`}>
                  Agrega ejercicios desde el Constructor Pro para guiar la ejecución serie por serie.
                </p>
              </div>
            ) : (
              <>
                {/* Left 8 Cols: Active Exercise + Set Tracker + Media/Whiteboard Stage */}
                <div
                  style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                  className={`flex flex-col justify-between sp-neon-card p-5 lg:col-span-8 ${
                    isDark ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-rose-500">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: currentItem.blockColor }}
                        />
                        {currentItem.blockName} · Ejercicio {cursorIdx + 1} de {orderedExercises.length}
                      </span>
                      <span className={`font-mono text-xs tabular-nums ${mutedCls}`}>
                        RPE Objetivo {currentItem.slot.intensityRpe}/10
                        {currentItem.slot.tempo ? ` · Tempo ${currentItem.slot.tempo}` : ''}
                      </span>
                    </div>

                    <h3 className="font-display mt-2 text-2xl font-extrabold sm:text-3xl">
                      {currentItem.slot.exerciseName}
                    </h3>

                    {/* Parameter Callout Grid */}
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
                        <p className={`text-[10px] uppercase ${mutedCls}`}>Series × Reps</p>
                        <p className="font-mono text-xl font-black tabular-nums">
                          {currentItem.slot.sets ?? 3} × {currentItem.slot.reps || currentItem.slot.setsReps}
                        </p>
                      </div>
                      <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
                        <p className={`text-[10px] uppercase ${mutedCls}`}>Carga / Distancia</p>
                        <p className="font-mono text-xl font-black tabular-nums text-sky-400">
                          {currentItem.slot.loadKg
                            ? `${currentItem.slot.loadKg} kg`
                            : currentItem.slot.distanceMeters
                            ? `${currentItem.slot.distanceMeters} m`
                            : currentItem.slot.intensityLabel || 'Técnico'}
                        </p>
                      </div>
                      <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
                        <p className={`text-[10px] uppercase ${mutedCls}`}>Tiempo Bloque</p>
                        <p className="font-mono text-xl font-black tabular-nums text-rose-500">
                          {formatSecondsClock(exerciseCountdownSec)}
                        </p>
                      </div>
                      <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
                        <p className={`text-[10px] uppercase ${mutedCls}`}>Descanso Activo</p>
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-mono text-xl font-black tabular-nums text-amber-400">
                            {restCountdownSec > 0
                              ? formatSecondsClock(restCountdownSec)
                              : `${currentItem.slot.restBetweenSetsSec ?? 60}s`}
                          </p>
                          <button
                            type="button"
                            onClick={() => setRestCountdownSec(currentItem.slot.restBetweenSetsSec ?? 60)}
                            className="rounded-lg bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-400 cursor-pointer"
                          >
                            Descansar
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Interactive Set-by-Set Tracker */}
                    {(() => {
                      const totalSets = Math.max(1, Math.min(12, currentItem.slot.sets ?? 3));
                      const doneSets =
                        workout.execution.completedSetsBySlotId?.[currentItem.slot.id] || [];
                      return (
                        <div className={`mt-4 rounded-xl border p-3 ${subSurfaceCls}`}>
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                              Control Serie por Serie ({doneSets.length}/{totalSets}) · Al marcar inicia descanso automático
                            </span>
                            {doneSets.length > 0 && canEdit && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateWorkout((prev) => ({
                                    ...prev,
                                    execution: {
                                      ...prev.execution,
                                      completedSetsBySlotId: {
                                        ...(prev.execution.completedSetsBySlotId || {}),
                                        [currentItem.slot.id]: [],
                                      },
                                    },
                                  }))
                                }
                                className={`text-[10px] underline ${mutedCls}`}
                              >
                                Reiniciar series
                              </button>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {Array.from({ length: totalSets }, (_, idx) => idx + 1).map((setNum) => {
                              const checked = doneSets.includes(setNum);
                              return (
                                <button
                                  key={setNum}
                                  type="button"
                                  disabled={!canEdit}
                                  onClick={() => toggleSetComplete(currentItem.slot, setNum, totalSets)}
                                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                                    checked
                                      ? 'border-emerald-500 bg-emerald-600 text-white'
                                      : isDark
                                      ? 'border-white/[0.12] bg-[#121722] text-slate-300 hover:border-rose-500'
                                      : 'border-slate-200 bg-white text-slate-700 hover:border-rose-500'
                                  }`}
                                >
                                  {checked && <Check className="h-3.5 w-3.5" />}
                                  Serie {setNum}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Live Cues + Media & Tactical Diagram Stage */}
                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className={`rounded-xl border p-4 ${subSurfaceCls}`}>
                        <p className="text-xs font-bold uppercase tracking-wider text-rose-500">
                          Indicaciones Técnicas en Campo
                        </p>
                        <p className="mt-2 text-sm leading-relaxed">
                          {currentItem.slot.technicalCues ||
                            currentItem.slot.notes ||
                            'Mantener calidad técnica y control postural.'}
                        </p>

                        {/* Real Execution Log Inputs for this slot */}
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <div>
                            <label className={`mb-1 block text-[10px] uppercase ${mutedCls}`}>Series Reales</label>
                            <input
                              type="number"
                              min={0}
                              disabled={!canEdit}
                              value={
                                workout.execution.modifiedExerciseNotes[currentItem.slot.id]?.actualSets ??
                                currentItem.slot.sets ??
                                3
                              }
                              onChange={(e) =>
                                onUpdateWorkout((prev) => ({
                                  ...prev,
                                  execution: {
                                    ...prev.execution,
                                    modifiedExerciseNotes: {
                                      ...prev.execution.modifiedExerciseNotes,
                                      [currentItem.slot.id]: {
                                        ...prev.execution.modifiedExerciseNotes[currentItem.slot.id],
                                        actualSets: Number(e.target.value) || 0,
                                      },
                                    },
                                  },
                                }))
                              }
                              className={`${inputCls} w-full font-mono`}
                            />
                          </div>
                          <div>
                            <label className={`mb-1 block text-[10px] uppercase ${mutedCls}`}>Reps Reales</label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={
                                workout.execution.modifiedExerciseNotes[currentItem.slot.id]?.actualReps ??
                                currentItem.slot.reps ??
                                ''
                              }
                              onChange={(e) =>
                                onUpdateWorkout((prev) => ({
                                  ...prev,
                                  execution: {
                                    ...prev.execution,
                                    modifiedExerciseNotes: {
                                      ...prev.execution.modifiedExerciseNotes,
                                      [currentItem.slot.id]: {
                                        ...prev.execution.modifiedExerciseNotes[currentItem.slot.id],
                                        actualReps: e.target.value,
                                      },
                                    },
                                  },
                                }))
                              }
                              className={`${inputCls} w-full font-mono`}
                            />
                          </div>
                          <div>
                            <label className={`mb-1 block text-[10px] uppercase ${mutedCls}`}>Carga (kg)</label>
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              disabled={!canEdit}
                              value={
                                workout.execution.modifiedExerciseNotes[currentItem.slot.id]?.actualLoadKg ??
                                currentItem.slot.loadKg ??
                                ''
                              }
                              onChange={(e) =>
                                onUpdateWorkout((prev) => ({
                                  ...prev,
                                  execution: {
                                    ...prev.execution,
                                    modifiedExerciseNotes: {
                                      ...prev.execution.modifiedExerciseNotes,
                                      [currentItem.slot.id]: {
                                        ...prev.execution.modifiedExerciseNotes[currentItem.slot.id],
                                        actualLoadKg: e.target.value === '' ? undefined : Number(e.target.value),
                                      },
                                    },
                                  },
                                }))
                              }
                              className={`${inputCls} w-full font-mono`}
                            />
                          </div>
                        </div>

                        <div className="mt-3">
                          <label className={`mb-1 block text-[10px] uppercase ${mutedCls}`}>
                            Nota / Ajuste en tiempo real
                          </label>
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={
                              workout.execution.modifiedExerciseNotes[currentItem.slot.id]?.note || ''
                            }
                            onChange={(e) =>
                              onUpdateWorkout((prev) => ({
                                ...prev,
                                execution: {
                                  ...prev.execution,
                                  modifiedExerciseNotes: {
                                    ...prev.execution.modifiedExerciseNotes,
                                    [currentItem.slot.id]: {
                                      ...prev.execution.modifiedExerciseNotes[currentItem.slot.id],
                                      note: e.target.value,
                                    },
                                  },
                                },
                              }))
                            }
                            placeholder="Ej. Reducido a 2 series por fatiga / ajuste de carga..."
                            className={`${inputCls} w-full`}
                          />
                        </div>
                      </div>

                      {/* Visual Demo & Tactical Whiteboard Switchable Stage */}
                      <div className={`flex flex-col justify-between rounded-xl border p-3 ${subSurfaceCls}`}>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setStageMode('media')}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                stageMode === 'media'
                                  ? 'bg-rose-600 text-white'
                                  : mutedCls
                              }`}
                            >
                              Demo ({activeMediaList.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setStageMode('whiteboard')}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                stageMode === 'whiteboard'
                                  ? 'bg-sky-600 text-white'
                                  : mutedCls
                              }`}
                            >
                              <PenTool className="h-3 w-3" /> Pizarra ({workout.diagrams.length})
                            </button>
                          </div>
                          {stageMode === 'media' && activeMediaList.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setLightboxOpen(true)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                            >
                              <Maximize2 className="h-3 w-3" /> Ampliar
                            </button>
                          )}
                        </div>

                        {stageMode === 'whiteboard' ? (
                          workout.diagrams.length === 0 ? (
                            <div className="flex h-48 flex-col items-center justify-center text-center text-xs text-slate-500">
                              <PenTool className="mb-2 h-7 w-7 opacity-60" />
                              Sin diagramas tácticos guardados en esta sesión.
                            </div>
                          ) : (
                            <div className="space-y-2 overflow-y-auto max-h-56">
                              {workout.diagrams.map((diag) => (
                                <div key={diag.id} className="rounded-lg border border-white/10 bg-black/30 p-2">
                                  <p className="mb-1 text-[11px] font-bold text-sky-400">
                                    {diag.title} ({diag.surface})
                                  </p>
                                  {diag.previewDataUrl ? (
                                    <img
                                      src={diag.previewDataUrl}
                                      alt={diag.title}
                                      className="h-36 w-full rounded object-contain bg-emerald-950/60"
                                    />
                                  ) : (
                                    <p className="text-[11px] text-slate-400">
                                      {diag.elements.length} elementos tácticos
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )
                        ) : activeStageItem ? (
                          <div className="flex flex-col items-center">
                            {activeStageItem.kind === 'video' ? (
                              activeStageEmbed ? (
                                <iframe
                                  src={activeStageEmbed.embedUrl}
                                  title={activeStageItem.title}
                                  allow="autoplay; fullscreen"
                                  allowFullScreen
                                  className="h-48 w-full rounded-lg bg-black"
                                />
                              ) : (
                                <video
                                  key={activeStageItem.url}
                                  src={activeStageItem.url}
                                  controls
                                  playsInline
                                  loop
                                  className="max-h-48 w-full rounded-lg bg-black object-contain"
                                />
                              )
                            ) : activeStageItem.kind === 'pdf' ? (
                              <a
                                href={activeStageItem.url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex h-48 w-full items-center justify-center rounded-lg border border-emerald-500/30 text-xs font-bold text-emerald-400"
                              >
                                Abrir PDF: {activeStageItem.title}
                              </a>
                            ) : (
                              <img
                                src={activeStageItem.url}
                                alt={currentItem.slot.exerciseName}
                                onClick={() => setLightboxOpen(true)}
                                className="max-h-48 w-full cursor-pointer rounded-lg object-contain"
                              />
                            )}

                            {activeMediaList.length > 1 && (
                              <div className="mt-2 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMediaCursor(
                                      (i) => (i - 1 + activeMediaList.length) % activeMediaList.length
                                    )
                                  }
                                  className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-bold"
                                >
                                  ← Anterior
                                </button>
                                <span className="font-mono text-[10px]">
                                  {mediaCursor + 1} / {activeMediaList.length} ({activeStageItem.kind.toUpperCase()})
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMediaCursor((i) => (i + 1) % activeMediaList.length)
                                  }
                                  className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-bold"
                                >
                                  Siguiente →
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex h-48 flex-col items-center justify-center text-center text-xs text-slate-500">
                            <Flame className="mb-2 h-8 w-8 opacity-50" />
                            Sin demo multimedia vinculada (puedes adjuntarla en Constructor Pro)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Navigation & Completion Controls */}
                  <div className={`mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={cursorIdx === 0}
                        onClick={() => setCursorIdx((i) => Math.max(0, i - 1))}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:opacity-30 cursor-pointer ${subSurfaceCls}`}
                      >
                        <ChevronLeft className="h-4 w-4" /> Anterior
                      </button>
                      <button
                        type="button"
                        disabled={cursorIdx >= orderedExercises.length - 1}
                        onClick={() => setCursorIdx((i) => Math.min(orderedExercises.length - 1, i + 1))}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:opacity-30 cursor-pointer ${subSurfaceCls}`}
                      >
                        Siguiente <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateWorkout((prev) => ({
                              ...prev,
                              execution: {
                                ...prev.execution,
                                skippedExerciseIds: Array.from(
                                  new Set([...prev.execution.skippedExerciseIds, currentItem.slot.id])
                                ),
                                completedExerciseIds: prev.execution.completedExerciseIds.filter(
                                  (id) => id !== currentItem.slot.id
                                ),
                              },
                            }));
                            if (cursorIdx < orderedExercises.length - 1) setCursorIdx((i) => i + 1);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-400 hover:bg-amber-500/20 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <SkipForward className="h-3.5 w-3.5" /> Saltar
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            toggleMarkComplete(currentItem.slot.id);
                            if (cursorIdx < orderedExercises.length - 1) setCursorIdx((i) => i + 1);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-black uppercase transition whitespace-nowrap shrink-0 cursor-pointer ${
                            workout.execution.completedExerciseIds.includes(currentItem.slot.id)
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-600 text-white hover:bg-rose-500'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {workout.execution.completedExerciseIds.includes(currentItem.slot.id)
                            ? 'Completado ✓'
                            : 'Completar y Avanzar'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right 4 Cols: Next Up + Complete Field Sequence */}
                <div className="space-y-4 lg:col-span-4">
                  {nextItem && (
                    <div
                      style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
                      className={`sp-neon-card p-4 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}
                    >
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-500">
                        SIGUIENTE EJERCICIO
                      </p>
                      <p className="font-display mt-1 text-base font-bold">{nextItem.slot.exerciseName}</p>
                      <p className={`text-xs ${mutedCls}`}>
                        {nextItem.blockName} · {nextItem.slot.sets ?? 3}×{nextItem.slot.reps || '-'} · Desc{' '}
                        {nextItem.slot.restBetweenSetsSec ?? 60}s
                      </p>
                    </div>
                  )}

                  <div
                    style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
                    className={`sp-neon-card p-4 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}
                  >
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-500">
                      Secuencia Completa de Campo
                    </p>
                    <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                      {orderedExercises.map((item, idx) => {
                        const done = workout.execution.completedExerciseIds.includes(item.slot.id);
                        const skipped = workout.execution.skippedExerciseIds.includes(item.slot.id);
                        const active = idx === cursorIdx;
                        const setsDone =
                          workout.execution.completedSetsBySlotId?.[item.slot.id]?.length || 0;
                        return (
                          <button
                            key={item.slot.id}
                            type="button"
                            onClick={() => setCursorIdx(idx)}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                              active
                                ? 'border-rose-500 bg-rose-500/15'
                                : subSurfaceCls
                            }`}
                          >
                            <div className="min-w-0">
                              <p className={`font-mono text-[10px] ${mutedCls}`}>
                                {item.blockName} · {setsDone}/{item.slot.sets ?? 3} series
                              </p>
                              <p className="truncate text-xs font-bold">{item.slot.exerciseName}</p>
                            </div>
                            {done ? (
                              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                            ) : skipped ? (
                              <SkipForward className="h-4 w-4 shrink-0 text-amber-400" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* CIRCUIT & STATION ROTATION MODE */}
        {cockpitTab === 'circuit' && (
          <div className="space-y-4">
            <div
              style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
              className={`sp-neon-card p-5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
                    RELOJ DE CIRCUITO Y ROTACIÓN DE ESTACIONES
                  </p>
                  <h3 className="font-display text-xl font-extrabold">
                    {activeCircuitCfg.circuitName} · Ronda {circuitRound}/{activeCircuitCfg.roundsCount}
                  </h3>
                  <p className={`text-xs ${mutedCls}`}>
                    Trabajo {activeCircuitCfg.stationDurationSec}s · Cambio {activeCircuitCfg.stationRestSec}s · Pausa ronda{' '}
                    {activeCircuitCfg.roundRestSec}s
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className={`rounded-2xl border px-5 py-2 text-center ${subSurfaceCls}`}>
                    <p
                      className={`text-[10px] font-bold uppercase ${
                        circuitPhase === 'work' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {circuitPhase === 'work'
                        ? 'EN ESTACIÓN'
                        : circuitPhase === 'station_rest'
                        ? 'ROTAR ESTACIÓN'
                        : 'PAUSA ENTRE RONDAS'}
                    </p>
                    <p className="font-mono text-3xl font-black tabular-nums">
                      {formatSecondsClock(circuitSecLeft)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!circuitRunning && soundOn) playBoxingBellStart();
                      setCircuitRunning((r) => !r);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                  >
                    {circuitRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {circuitRunning ? 'Pausar Circuito' : 'Iniciar Circuito'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCircuitRunning(false);
                      setCircuitPhase('work');
                      setCircuitRound(1);
                      setCircuitSecLeft(activeCircuitCfg.stationDurationSec);
                    }}
                    className={`rounded-xl border p-2.5 cursor-pointer ${subSurfaceCls}`}
                    title="Reiniciar circuito"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Group Rotation Matrix */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from(
                  {
                    length: Math.max(
                      2,
                      activeCircuitCfg.stationsCount || 4,
                      workout.groups.length
                    ),
                  },
                  (_, i) => i + 1
                ).map((stNum) => {
                  const stationExs = workout.exercises.filter(
                    (ex, idx) => (ex.stationNumber || idx + 1) === stNum
                  );
                  const totalStations = Math.max(
                    2,
                    activeCircuitCfg.stationsCount || 4,
                    workout.groups.length
                  );
                  const assignedGroup = workout.groups.find(
                    (g) =>
                      ((g.assignedStation - 1 + (circuitRound - 1)) % totalStations) + 1 === stNum
                  );
                  return (
                    <div key={stNum} className={`rounded-xl border p-3.5 ${subSurfaceCls}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-black text-rose-500">
                          ESTACIÓN {stNum}
                        </span>
                        {assignedGroup && (
                          <span
                            className="rounded-lg px-2 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: assignedGroup.color }}
                          >
                            {assignedGroup.name}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 space-y-1.5">
                        {stationExs.length === 0 ? (
                          <p className={`text-[11px] ${mutedCls}`}>Estación libre / descanso activo</p>
                        ) : (
                          stationExs.map((ex) => (
                            <div key={ex.id}>
                              <p className="text-xs font-bold">{ex.exerciseName}</p>
                              <p className={`font-mono text-[10px] ${mutedCls}`}>
                                {ex.sets ?? 3}×{ex.reps || '-'} · {ex.technicalCues || 'Calidad de ejecución'}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* LIVE ATTENDANCE & INDIVIDUAL sRPE / LOAD TRACKING */}
        {cockpitTab === 'attendance' && (
          <div
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
            className={`sp-neon-card p-5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-emerald-400">
                  <Activity className="h-4 w-4" />
                  Control de Asistencia, Diferenciados & sRPE Individual en Vivo
                </h3>
                <p className={`text-xs ${mutedCls}`}>
                  Presentes: <strong className="font-mono text-emerald-400">{presentAthletes.length}</strong> · RPE Promedio:{' '}
                  <strong className="font-mono text-rose-500">{avgLiveRpe}/10</strong> · Carga Interna:{' '}
                  <strong className="font-mono text-sky-400">{actualLoadAu} AU</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateWorkout((prev) => ({
                        ...prev,
                        participants: prev.participants.map((p) => ({
                          ...p,
                          status: 'Presente',
                        })),
                        participantCount: prev.participants.length,
                      }))
                    }
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${subSurfaceCls}`}
                  >
                    Marcar Todos Presentes
                  </button>
                )}
                {onSendLoadToScience && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendLoadToScience(avgLiveRpe, actualLoadAu, presentAthletes.length)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" /> Enviar Carga a Ciencias del Deporte
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {workout.participants.map((pt) => {
                const athleteAu =
                  pt.status === 'Ausente'
                    ? 0
                    : Math.round(effectiveActualMinutes * (pt.rpe ?? workout.targetRpe));
                return (
                  <div
                    key={pt.athleteId}
                    className={`grid grid-cols-1 items-center gap-3 rounded-xl border p-3 sm:grid-cols-12 ${subSurfaceCls}`}
                  >
                    <div className="sm:col-span-3">
                      <p className="text-xs font-bold">{pt.athleteName}</p>
                      <p className={`text-[11px] ${mutedCls}`}>{pt.roleOrCat}</p>
                    </div>
                    <div className="flex flex-wrap gap-1 sm:col-span-4">
                      {(['Presente', 'Diferenciado', 'Ausente'] as const).map((statusVal) => (
                        <button
                          key={statusVal}
                          type="button"
                          disabled={!canEdit}
                          onClick={() =>
                            onUpdateWorkout((prev) => {
                              const nextParts = prev.participants.map((item) =>
                                item.athleteId === pt.athleteId
                                  ? { ...item, status: statusVal }
                                  : item
                              );
                              return {
                                ...prev,
                                participants: nextParts,
                                participantCount: nextParts.filter((x) => x.status !== 'Ausente').length,
                              };
                            })
                          }
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                            pt.status === statusVal
                              ? statusVal === 'Presente'
                                ? 'bg-emerald-600 text-white'
                                : statusVal === 'Diferenciado'
                                ? 'bg-amber-500 text-black'
                                : 'bg-rose-600 text-white'
                              : isDark
                              ? 'bg-slate-800 text-slate-400'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {statusVal}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 sm:col-span-3">
                      <span className={`text-[10px] font-bold uppercase ${mutedCls}`}>sRPE</span>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        disabled={!canEdit || pt.status === 'Ausente'}
                        value={pt.rpe ?? workout.targetRpe}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onUpdateWorkout((prev) => ({
                            ...prev,
                            participants: prev.participants.map((item) =>
                              item.athleteId === pt.athleteId ? { ...item, rpe: val } : item
                            ),
                          }));
                        }}
                        className="flex-1 accent-rose-600"
                      />
                      <span className="w-8 text-right font-mono text-xs font-bold tabular-nums">
                        {pt.status === 'Ausente' ? '-' : pt.rpe ?? workout.targetRpe}
                      </span>
                      <span className="w-14 text-right font-mono text-[11px] text-sky-400">
                        {athleteAu} AU
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={pt.note || ''}
                        onChange={(e) =>
                          onUpdateWorkout((prev) => ({
                            ...prev,
                            participants: prev.participants.map((item) =>
                              item.athleteId === pt.athleteId ? { ...item, note: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Obs. carga..."
                        className={`${inputCls} w-full`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {currentItem && activeMediaList.length > 0 && (
        <ExerciseMediaLightboxModal
          isOpen={lightboxOpen}
          title={currentItem.slot.exerciseName}
          subtitle={`${currentItem.blockName} · Ejecución en Campo`}
          items={activeMediaList}
          initialIndex={mediaCursor}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
};

/* =================== FULL SCREEN LIVE TRAINING MODE =================== */

interface LiveTrainingHUDProps {
  isOpen: boolean;
  workout: DailyWorkoutLab;
  exerciseCatalog?: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  onClose: () => void;
  onUpdateWorkout: (updater: (prev: DailyWorkoutLab) => DailyWorkoutLab) => void;
  onFinishWorkoutOpenSummary: () => void;
  onOpenSmartQR?: () => void;
  onSendLoadToScience?: (avgRpe: number, actualLoadAu: number, presentCount: number) => void;
}

export const LiveTrainingHUD: React.FC<LiveTrainingHUDProps> = ({
  isOpen,
  workout,
  exerciseCatalog = [],
  mediaAssets,
  onClose,
  onUpdateWorkout,
  onFinishWorkoutOpenSummary,
  onOpenSmartQR,
  onSendLoadToScience,
}) => {
  const [hudDark, setHudDark] = useState(true);
  if (!isOpen) return null;

  return (
    <FieldExecutionCockpit
      isDark={hudDark}
      canEdit={true}
      workout={workout}
      exerciseCatalog={exerciseCatalog}
      mediaAssets={mediaAssets}
      autoStartClock={true}
      isFullscreen={true}
      onToggleThemeContrast={() => setHudDark((d) => !d)}
      onUpdateWorkout={onUpdateWorkout}
      onFinishWorkoutOpenSummary={onFinishWorkoutOpenSummary}
      onOpenSmartQR={onOpenSmartQR}
      onSendLoadToScience={onSendLoadToScience}
      onCloseFullscreen={onClose}
    />
  );
};
