import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
  Weight,
  X,
} from 'lucide-react';
import type { MediaAttachment } from '../../../lib/mediaUtils';
import {
  playBoxingBellFinish,
  playBoxingBellStart,
  playNotificationChime,
} from '../../../lib/audio';
import {
  GymExercise,
  GymHubState,
  GymLiveWorkoutDraft,
  GymPlan,
  GymRoutine,
  GymWorkoutExerciseLog,
  GymWorkoutLog,
  GymWorkoutSetLog,
  GymWorkoutSettings,
  clearGymLiveDraft,
  estimateWorkoutMinutes,
  loadGymWorkoutSettings,
  saveGymLiveDraft,
  saveGymWorkoutSettings,
  uid,
} from '../../../lib/gymHubStore';
import { GymLevelBadge } from './GymHubShared';

export interface GymLiveWorkoutLaunchRequest {
  sourceType: 'plan' | 'routine';
  plan?: GymPlan;
  routine?: GymRoutine;
  initialDay?: string;
  draft?: GymLiveWorkoutDraft;
}

function dedupeMedia(lists: Array<MediaAttachment[] | undefined>): MediaAttachment[] {
  const seen = new Set<string>();
  const out: MediaAttachment[] = [];
  for (const list of lists) {
    if (!list) continue;
    for (const m of list) {
      const key = m.dataUrl || m.id;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(m);
    }
  }
  return out;
}

function parseRepsCount(raw: string): number {
  const nums = String(raw || '').match(/\d+/g);
  if (!nums || nums.length === 0) return 0;
  return parseInt(nums[nums.length - 1], 10) || 0;
}

function formatMMSS(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildExerciseLogs(
  request: GymLiveWorkoutLaunchRequest,
  state: GymHubState,
  selectedDay: string,
  settings: GymWorkoutSettings
): GymWorkoutExerciseLog[] {
  const days = request.sourceType === 'plan' ? request.plan?.days ?? [] : request.routine?.days ?? [];
  const filteredDays =
    selectedDay === 'all' ? days : days.filter((d) => d.dayName === selectedDay);

  const logs: GymWorkoutExerciseLog[] = [];
  for (const day of filteredDays) {
    for (const it of day.items) {
      const ex = state.exercises.find((e) => e.id === it.exerciseId);
      const totalSets = Math.max(1, it.sets || 1);
      const sets: GymWorkoutSetLog[] = Array.from({ length: totalSets }, (_, idx) => ({
        setNumber: idx + 1,
        targetReps: it.reps || '10',
        actualReps: it.reps || '10',
        targetWeightKg: it.weightKg ?? 0,
        actualWeightKg: it.weightKg ?? 0,
        completed: false,
        notes: '',
      }));
      logs.push({
        key: `${day.id}_${it.id}`,
        dayName: day.dayName,
        dayFocus: day.focus,
        exerciseId: it.exerciseId,
        exerciseName: ex?.name ?? 'Ejercicio',
        targetSets: totalSets,
        targetReps: it.reps || '10',
        targetWeightKg: it.weightKg ?? 0,
        restSec: settings.useCustomRestOverride
          ? settings.defaultRestSec
          : it.restSec ?? settings.defaultRestSec,
        durationLabel: it.durationLabel,
        coachNotes: it.notes ?? '',
        skipped: false,
        sets,
      });
    }
  }
  return logs;
}

export const GymHubLiveWorkoutModal: React.FC<{
  institutionId: string;
  request: GymLiveWorkoutLaunchRequest;
  state: GymHubState;
  onSaveLog: (log: GymWorkoutLog) => void;
  onClose: () => void;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
}> = ({ institutionId, request, state, onSaveLog, onClose, onToast }) => {
  const [settings, setSettings] = useState<GymWorkoutSettings>(() =>
    loadGymWorkoutSettings(institutionId)
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  const sourceDays =
    request.sourceType === 'plan' ? request.plan?.days ?? [] : request.routine?.days ?? [];
  const availableDayNames = useMemo(() => {
    const s = new Set<string>();
    for (const d of sourceDays) s.add(d.dayName);
    return Array.from(s);
  }, [sourceDays]);

  const defaultAssignedStudent =
    request.draft?.studentId ||
    request.plan?.assignedStudentIds?.[0] ||
    request.routine?.assignedStudentIds?.[0] ||
    state.students[0]?.id ||
    '';

  const [selectedDay, setSelectedDay] = useState<string>(
    request.draft?.selectedDay || request.initialDay || 'all'
  );
  const [studentId, setStudentId] = useState<string>(defaultAssignedStudent);
  const [phase, setPhase] = useState<'briefing' | 'exercise' | 'transition' | 'complete'>(
    request.draft?.phase ?? 'briefing'
  );
  const [activeExerciseIdx, setActiveExerciseIdx] = useState<number>(
    request.draft?.activeExerciseIndex ?? 0
  );
  const [exerciseLogs, setExerciseLogs] = useState<GymWorkoutExerciseLog[]>(() =>
    request.draft?.exerciseLogs
      ? request.draft.exerciseLogs
      : buildExerciseLogs(request, state, request.initialDay || 'all', settings)
  );
  const [workoutNotes, setWorkoutNotes] = useState<string>(request.draft?.workoutNotes ?? '');
  const [savedLogId, setSavedLogId] = useState<string | undefined>(request.draft?.savedLogId);
  const [showDetailedSummary, setShowDetailedSummary] = useState(false);
  const [guideTab, setGuideTab] = useState<'desc' | 'technique' | 'tips' | 'mistakes'>('technique');
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [bannerAlert, setBannerAlert] = useState<{ text: string; tone: 'ok' | 'info' | 'warn' } | null>(
    null
  );

  // Elapsed workout clock (survives screen changes!)
  const [elapsedSec, setElapsedSec] = useState<number>(
    request.draft?.elapsedBeforePauseSec ?? 0
  );
  const workoutStartedAtRef = useRef<string>(new Date().toISOString());

  // Persistent rest countdown timer (works across screens!)
  const [restDurationTotal, setRestDurationTotal] = useState<number>(settings.defaultRestSec);
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const [restRunning, setRestRunning] = useState<boolean>(false);
  const [restToken, setRestToken] = useState<number>(0);

  // Prep countdown on transition screen (for auto-advance)
  const [prepRemaining, setPrepRemaining] = useState<number>(0);
  const [prepRunning, setPrepRunning] = useState<boolean>(false);

  // Deduplication guards so sounds never fire twice for the same event
  const firedEventsRef = useRef<Set<string>>(new Set());

  const volume01 = settings.soundsEnabled ? Math.max(0, Math.min(1, settings.volumePct / 100)) : 0;

  const fireOnce = (eventKey: string, action: () => void) => {
    if (firedEventsRef.current.has(eventKey)) return;
    firedEventsRef.current.add(eventKey);
    action();
  };

  const planName =
    request.draft?.planName ?? request.plan?.name ?? (request.sourceType === 'routine' ? undefined : '');
  const routineName =
    request.draft?.routineName ??
    request.routine?.name ??
    (request.plan?.routineIds?.length
      ? state.routines.find((r) => r.id === request.plan?.routineIds[0])?.name
      : undefined);
  const objective =
    request.draft?.objective ??
    request.plan?.objective ??
    request.routine?.description ??
    'Completar la sesión con técnica controlada y descansos programados.';

  // Rebuild logs when user changes day selector during briefing
  useEffect(() => {
    if (phase !== 'briefing' || request.draft) return;
    setExerciseLogs(buildExerciseLogs(request, state, selectedDay, settings));
    setActiveExerciseIdx(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDay, settings.useCustomRestOverride, settings.defaultRestSec]);

  // Persist settings on change
  useEffect(() => {
    saveGymWorkoutSettings(institutionId, settings);
  }, [institutionId, settings]);

  // Elapsed workout timer runs whenever in exercise or transition phase
  useEffect(() => {
    if (phase !== 'exercise' && phase !== 'transition') return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Rest countdown timer (single interval, runs regardless of current exercise/screen!)
  useEffect(() => {
    if (!restRunning) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          fireOnce(`rest_done_${restToken}`, () => {
            if (settings.soundsEnabled) playBoxingBellStart(volume01);
            setBannerAlert({
              text: '¡Descanso finalizado! Es momento de continuar con la siguiente serie.',
              tone: 'warn',
            });
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restRunning, restToken, settings.soundsEnabled, volume01]);

  // Auto-advance prep countdown on transition screen
  useEffect(() => {
    if (phase !== 'transition' || !prepRunning) return;
    const id = window.setInterval(() => {
      setPrepRemaining((prev) => {
        if (prev <= 1) {
          setPrepRunning(false);
          advanceFromTransition();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, prepRunning]);

  // Auto-clear transient visual banner
  useEffect(() => {
    if (!bannerAlert) return;
    const t = window.setTimeout(() => setBannerAlert(null), 4500);
    return () => window.clearTimeout(t);
  }, [bannerAlert]);

  // Auto-save live workout draft to localStorage so reload never loses data
  useEffect(() => {
    if (phase === 'briefing') return;
    const draft: GymLiveWorkoutDraft = {
      sourceType: request.sourceType,
      planId: request.plan?.id ?? request.draft?.planId,
      planName,
      routineId: request.routine?.id ?? request.draft?.routineId,
      routineName,
      objective,
      studentId,
      selectedDay,
      phase,
      activeExerciseIndex: activeExerciseIdx,
      startedAtMs: Date.now(),
      elapsedBeforePauseSec: elapsedSec,
      exerciseLogs,
      workoutNotes,
      savedLogId,
      updatedAtISO: new Date().toISOString(),
    };
    saveGymLiveDraft(institutionId, draft);
  }, [
    institutionId,
    phase,
    activeExerciseIdx,
    elapsedSec,
    exerciseLogs,
    workoutNotes,
    savedLogId,
    studentId,
    selectedDay,
    request.sourceType,
    request.plan?.id,
    request.routine?.id,
    request.draft?.planId,
    request.draft?.routineId,
    planName,
    routineName,
    objective,
  ]);

  // Reset media index when switching exercise
  useEffect(() => {
    setActiveMediaIdx(0);
  }, [activeExerciseIdx]);

  // Derived totals & progress metrics
  const currentLog = exerciseLogs[activeExerciseIdx];
  const nextLog = exerciseLogs[activeExerciseIdx + 1];

  const getExerciseDef = (exerciseId?: string): GymExercise | undefined =>
    exerciseId ? state.exercises.find((e) => e.id === exerciseId) : undefined;

  const getMergedMediaForLog = (log?: GymWorkoutExerciseLog): MediaAttachment[] => {
    if (!log) return [];
    const ex = getExerciseDef(log.exerciseId);
    const sourceDaysList =
      request.sourceType === 'plan' ? request.plan?.days ?? [] : request.routine?.days ?? [];
    const prescriptionItem = sourceDaysList
      .flatMap((d) => d.items.map((it) => ({ dayId: d.id, it })))
      .find((x) => `${x.dayId}_${x.it.id}` === log.key)?.it;
    return dedupeMedia([prescriptionItem?.media, ex?.media]);
  };

  const currentExercise = getExerciseDef(currentLog?.exerciseId);
  const currentMediaList = useMemo(
    () => getMergedMediaForLog(currentLog),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentLog?.key, currentLog?.exerciseId, state.exercises, request.plan, request.routine]
  );
  const activeMedia = currentMediaList[Math.min(activeMediaIdx, currentMediaList.length - 1)] ?? null;
  const nextMedia = getMergedMediaForLog(nextLog)[0] ?? null;

  const stats = useMemo(() => {
    let setsTotal = 0;
    let setsCompleted = 0;
    let exercisesCompleted = 0;
    let exercisesSkipped = 0;
    let totalRepsPerformed = 0;
    let maxWeightKg = 0;
    let totalVolumeKg = 0;

    for (const ex of exerciseLogs) {
      setsTotal += ex.sets.length;
      if (ex.skipped) {
        exercisesSkipped += 1;
        continue;
      }
      const doneInEx = ex.sets.filter((s) => s.completed).length;
      setsCompleted += doneInEx;
      if (doneInEx === ex.sets.length && ex.sets.length > 0) {
        exercisesCompleted += 1;
      }
      for (const s of ex.sets) {
        if (!s.completed) continue;
        const r = parseRepsCount(s.actualReps);
        totalRepsPerformed += r;
        if (s.actualWeightKg > maxWeightKg) maxWeightKg = s.actualWeightKg;
        totalVolumeKg += r * (s.actualWeightKg || 0);
      }
    }

    const progressPct = setsTotal > 0 ? Math.round((setsCompleted / setsTotal) * 100) : 0;
    const estTotalMin = estimateWorkoutMinutes(
      exerciseLogs.map((e) => ({ sets: e.targetSets, restSec: e.restSec }))
    );
    const estRemainingSec = Math.max(0, estTotalMin * 60 - elapsedSec);

    return {
      setsTotal,
      setsCompleted,
      exercisesCompleted,
      exercisesSkipped,
      totalRepsPerformed,
      maxWeightKg,
      totalVolumeKg: Math.round(totalVolumeKg),
      progressPct,
      estTotalMin,
      estRemainingSec,
    };
  }, [exerciseLogs, elapsedSec]);

  const activeSetIndex = useMemo(() => {
    if (!currentLog) return 0;
    const idx = currentLog.sets.findIndex((s) => !s.completed);
    return idx >= 0 ? idx : currentLog.sets.length - 1;
  }, [currentLog]);

  const startRestCountdown = (seconds: number) => {
    const clean = Math.max(5, Math.round(seconds || settings.defaultRestSec));
    setRestDurationTotal(clean);
    setRestRemaining(clean);
    setRestToken((t) => t + 1);
    setRestRunning(true);
  };

  const handleStartWorkout = () => {
    if (exerciseLogs.length === 0) {
      onToast('No hay ejercicios cargados para iniciar.', 'error');
      return;
    }
    workoutStartedAtRef.current = new Date().toISOString();
    setPhase('exercise');
    if (settings.soundsEnabled) {
      fireOnce('workout_start', () => playBoxingBellStart(volume01));
    }
    setBannerAlert({
      text: `¡Entrenamiento iniciado! Prepárate para: ${exerciseLogs[0]?.exerciseName}`,
      tone: 'ok',
    });
  };

  const buildFinalLog = (logs: GymWorkoutExerciseLog[], logId?: string): GymWorkoutLog => {
    const stu = state.students.find((s) => s.id === studentId);
    let setsTotal = 0;
    let setsCompleted = 0;
    let exercisesCompleted = 0;
    let exercisesSkipped = 0;
    let totalRepsPerformed = 0;
    let maxWeightKg = 0;
    let totalVolumeKg = 0;

    for (const ex of logs) {
      setsTotal += ex.sets.length;
      if (ex.skipped) {
        exercisesSkipped += 1;
        continue;
      }
      const done = ex.sets.filter((s) => s.completed).length;
      setsCompleted += done;
      if (done === ex.sets.length && ex.sets.length > 0) exercisesCompleted += 1;
      for (const s of ex.sets) {
        if (!s.completed) continue;
        const r = parseRepsCount(s.actualReps);
        totalRepsPerformed += r;
        if (s.actualWeightKg > maxWeightKg) maxWeightKg = s.actualWeightKg;
        totalVolumeKg += r * (s.actualWeightKg || 0);
      }
    }

    return {
      id: logId ?? uid('wlog'),
      sourceType: request.sourceType,
      planId: request.plan?.id ?? request.draft?.planId,
      planName,
      routineId: request.routine?.id ?? request.draft?.routineId,
      routineName,
      studentId: stu?.id,
      studentName: stu?.fullName,
      objective,
      startedAtISO: workoutStartedAtRef.current,
      finishedAtISO: new Date().toISOString(),
      durationSec: elapsedSec,
      exercisesTotal: logs.length,
      exercisesCompleted,
      exercisesSkipped,
      setsCompleted,
      setsTotal,
      totalRepsPerformed,
      maxWeightKg,
      totalVolumeKg: Math.round(totalVolumeKg),
      notes: workoutNotes.trim(),
      exercises: logs,
    };
  };

  const finishWorkout = (logsOverride?: GymWorkoutExerciseLog[]) => {
    const logsToSave = logsOverride ?? exerciseLogs;
    setRestRunning(false);
    setPrepRunning(false);
    setPhase('complete');

    fireOnce('workout_finish', () => {
      if (settings.soundsEnabled) playBoxingBellFinish(volume01);
    });

    // Auto-save into student history right away
    const newLogId = savedLogId ?? uid('wlog');
    const log = buildFinalLog(logsToSave, newLogId);
    onSaveLog(log);
    setSavedLogId(newLogId);
    onToast('Entrenamiento completado y guardado en el historial.');
  };

  const handleManualSaveSummary = () => {
    const newLogId = savedLogId ?? uid('wlog');
    const log = buildFinalLog(exerciseLogs, newLogId);
    onSaveLog(log);
    setSavedLogId(newLogId);
    onToast('Resumen y observaciones guardados en el historial.');
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    patch: Partial<GymWorkoutSetLog>
  ) => {
    setExerciseLogs((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s)),
            }
          : ex
      )
    );
  };

  const handleCompleteSet = (setIdx: number) => {
    if (!currentLog) return;
    const isNowCompleted = !currentLog.sets[setIdx].completed;

    const nextLogs = exerciseLogs.map((ex, i) =>
      i === activeExerciseIdx
        ? {
            ...ex,
            skipped: false,
            sets: ex.sets.map((s, si) =>
              si === setIdx
                ? {
                    ...s,
                    completed: isNowCompleted,
                    completedAtISO: isNowCompleted ? new Date().toISOString() : undefined,
                  }
                : s
            ),
          }
        : ex
    );
    setExerciseLogs(nextLogs);

    if (!isNowCompleted) return;

    const updatedEx = nextLogs[activeExerciseIdx];
    const allSetsDone = updatedEx.sets.every((s) => s.completed);

    if (settings.soundsEnabled && settings.setCompleteAlerts) {
      playNotificationChime('info', settings.volumePct);
    }

    if (allSetsDone) {
      if (activeExerciseIdx < exerciseLogs.length - 1) {
        // Show transition screen to next exercise
        setRestRunning(false);
        setPhase('transition');
        if (settings.autoAdvance && settings.prepSecondsBetweenExercises > 0) {
          setPrepRemaining(settings.prepSecondsBetweenExercises);
          setPrepRunning(true);
        }
        fireOnce(`ex_transition_${activeExerciseIdx}`, () => {
          if (settings.soundsEnabled) playBoxingBellStart(volume01);
        });
        setBannerAlert({
          text: `Siguiente ejercicio: ${exerciseLogs[activeExerciseIdx + 1]?.exerciseName}. ¡Prepárate!`,
          tone: 'ok',
        });
      } else {
        finishWorkout(nextLogs);
      }
    } else {
      // Auto-start rest timer for next set
      const restSec = settings.useCustomRestOverride
        ? settings.defaultRestSec
        : updatedEx.restSec || settings.defaultRestSec;
      startRestCountdown(restSec);
      setBannerAlert({
        text: `Serie ${setIdx + 1} completada. Descansa ${restSec}s antes de la próxima serie.`,
        tone: 'ok',
      });
    }
  };

  const handleSkipExercise = () => {
    const nextLogs = exerciseLogs.map((ex, i) =>
      i === activeExerciseIdx ? { ...ex, skipped: true } : ex
    );
    setExerciseLogs(nextLogs);
    setRestRunning(false);
    if (activeExerciseIdx < exerciseLogs.length - 1) {
      const nextIdx = activeExerciseIdx + 1;
      setActiveExerciseIdx(nextIdx);
      setPhase('exercise');
      if (settings.soundsEnabled) playBoxingBellStart(volume01);
      setBannerAlert({
        text: `Ejercicio omitido. Ahora: ${exerciseLogs[nextIdx]?.exerciseName}`,
        tone: 'info',
      });
    } else {
      finishWorkout(nextLogs);
    }
  };

  const advanceFromTransition = () => {
    setPrepRunning(false);
    if (activeExerciseIdx < exerciseLogs.length - 1) {
      const nextIdx = activeExerciseIdx + 1;
      setActiveExerciseIdx(nextIdx);
      setPhase('exercise');
      fireOnce(`ex_enter_${nextIdx}`, () => {
        if (settings.soundsEnabled) playBoxingBellStart(volume01);
      });
    } else {
      finishWorkout();
    }
  };

  const goPrevExercise = () => {
    setPrepRunning(false);
    if (activeExerciseIdx > 0) {
      setActiveExerciseIdx(activeExerciseIdx - 1);
      setPhase('exercise');
    }
  };

  const goNextExercise = () => {
    setPrepRunning(false);
    if (activeExerciseIdx < exerciseLogs.length - 1) {
      const nextIdx = activeExerciseIdx + 1;
      setActiveExerciseIdx(nextIdx);
      setPhase('exercise');
      if (settings.soundsEnabled) playBoxingBellStart(volume01);
      setBannerAlert({
        text: `Prepárate para: ${exerciseLogs[nextIdx]?.exerciseName}`,
        tone: 'info',
      });
    } else {
      finishWorkout();
    }
  };

  const handleRepeatWorkout = () => {
    firedEventsRef.current.clear();
    clearGymLiveDraft(institutionId);
    setExerciseLogs(buildExerciseLogs(request, state, selectedDay, settings));
    setActiveExerciseIdx(0);
    setElapsedSec(0);
    setRestRunning(false);
    setRestRemaining(0);
    setPrepRunning(false);
    setSavedLogId(undefined);
    setWorkoutNotes('');
    setShowDetailedSummary(false);
    setPhase('briefing');
  };

  const handleExitAndKeepOrClear = (clearDraft: boolean) => {
    if (clearDraft) clearGymLiveDraft(institutionId);
    onClose();
  };

  const restPct =
    restDurationTotal > 0
      ? Math.max(0, Math.min(100, (restRemaining / restDurationTotal) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-[160] bg-[#070A12] text-white flex flex-col overflow-hidden">
      {/* Top Progress Header */}
      <header className="px-3 sm:px-5 py-2.5 border-b border-white/10 bg-[#0B101D] shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-rose-400 truncate">
                Entrenamiento en vivo
                {planName ? ` · ${planName}` : routineName ? ` · ${routineName}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {phase === 'exercise' && (
                  <span>
                    Ejercicio {activeExerciseIdx + 1}/{exerciseLogs.length}
                  </span>
                )}
                {phase !== 'briefing' && (
                  <>
                    <span className="font-mono text-emerald-400">
                      {stats.setsCompleted}/{stats.setsTotal} series
                    </span>
                    <span className="font-mono text-slate-300 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-sky-400" />
                      {formatMMSS(elapsedSec)}
                    </span>
                    <span className="font-mono text-slate-400 hidden sm:inline">
                      Rest. ~{formatMMSS(stats.estRemainingSec)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, soundsEnabled: !prev.soundsEnabled }))
              }
              className={`p-2 rounded-xl border cursor-pointer transition ${
                settings.soundsEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-white/5 text-slate-400'
              }`}
              title={settings.soundsEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
            >
              {settings.soundsEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 text-white cursor-pointer"
              title="Configuración del entrenamiento"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleExitAndKeepOrClear(phase === 'briefing' || phase === 'complete')}
              className="p-2 rounded-xl border border-white/15 bg-white/5 hover:bg-rose-600 text-white cursor-pointer"
              title={phase === 'exercise' ? 'Salir (el progreso se guarda)' : 'Cerrar'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {phase !== 'briefing' && (
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${stats.progressPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] font-bold text-white w-9 text-right">
              {stats.progressPct}%
            </span>
          </div>
        )}
      </header>

      {/* Transient Alert Banner */}
      {bannerAlert && (
        <div
          className={`px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 shrink-0 ${
            bannerAlert.tone === 'warn'
              ? 'bg-amber-500 text-slate-950'
              : bannerAlert.tone === 'ok'
              ? 'bg-emerald-600 text-white'
              : 'bg-sky-600 text-white'
          }`}
        >
          <Timer className="w-4 h-4 shrink-0" />
          <span>{bannerAlert.text}</span>
        </div>
      )}

      {/* Main Scrollable Body */}
      <main className="flex-1 overflow-y-auto">
        {/* PHASE 1: PRE-WORKOUT BRIEFING */}
        {phase === 'briefing' && (
          <div className="max-w-3xl mx-auto p-4 sm:p-8 space-y-6">
            <div className="rounded-3xl border border-rose-500/30 bg-gradient-to-br from-rose-950/60 via-[#0F1627] to-[#0B101D] p-6 sm:p-8 space-y-5 shadow-2xl">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-300 text-[11px] font-bold uppercase tracking-wider">
                  <Dumbbell className="w-3.5 h-3.5" />
                  Preparación del entrenamiento
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  {request.sourceType === 'plan' ? planName : routineName}
                </h1>
                {request.sourceType === 'plan' && routineName && (
                  <p className="text-sm text-slate-300">
                    Rutina vinculada: <strong className="text-white">{routineName}</strong>
                  </p>
                )}
                <p className="text-sm text-slate-300 leading-relaxed">{objective}</p>
              </div>

              {/* KPIs */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-black/35 border border-white/10 p-4 text-center">
                  <div className="font-mono text-2xl sm:text-3xl font-bold text-rose-400">
                    {exerciseLogs.length}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Ejercicios</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/10 p-4 text-center">
                  <div className="font-mono text-2xl sm:text-3xl font-bold text-amber-400">
                    {stats.setsTotal}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Series totales</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/10 p-4 text-center">
                  <div className="font-mono text-2xl sm:text-3xl font-bold text-emerald-400">
                    ~{stats.estTotalMin} min
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Tiempo estimado</div>
                </div>
              </div>

              {/* Day & Student Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {availableDayNames.length > 1 && (
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-400">
                      Día a ejecutar
                    </label>
                    <select
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white outline-none focus:border-rose-500"
                    >
                      <option value="all">Todos los días ({sourceDays.length})</option>
                      {availableDayNames.map((d) => (
                        <option key={d} value={d}>
                          Solo {d}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={availableDayNames.length > 1 ? 'space-y-1' : 'sm:col-span-2 space-y-1'}>
                  <label className="block text-[11px] font-semibold text-slate-400">
                    Alumno (para guardar en su historial)
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white outline-none focus:border-rose-500"
                  >
                    <option value="">Sesión general (sin alumno específico)</option>
                    {state.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.level})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quick preview of exercise order */}
              {exerciseLogs.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Secuencia de ejercicios
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                    {exerciseLogs.map((ex, i) => (
                      <div
                        key={ex.key}
                        className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-rose-400 mr-1.5">{i + 1}.</span>
                          <span className="font-semibold">{ex.exerciseName}</span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                          {ex.targetSets}x{ex.targetReps}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleStartWorkout}
                  disabled={exerciseLogs.length === 0}
                  className="flex-1 min-w-[220px] py-4 px-6 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 hover:brightness-110 text-white font-display text-base font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 cursor-pointer disabled:opacity-40"
                >
                  <Play className="w-5 h-5 fill-white" />
                  <span>COMENZAR ENTRENAMIENTO</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="py-4 px-4 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>Configurar</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 2: ACTIVE EXERCISE */}
        {phase === 'exercise' && currentLog && (
          <div className="max-w-7xl mx-auto p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* LEFT COLUMN: MEDIA + TECHNIQUE */}
            <div className="lg:col-span-6 space-y-4">
              {settings.showMedia && (
                <div className="rounded-3xl bg-black border border-white/10 overflow-hidden shadow-2xl">
                  <div className="relative min-h-[240px] sm:min-h-[340px] flex items-center justify-center bg-gradient-to-br from-slate-950 via-black to-rose-950/30">
                    {activeMedia ? (
                      activeMedia.kind === 'video' ? (
                        <video
                          key={activeMedia.id}
                          src={activeMedia.dataUrl}
                          controls
                          autoPlay
                          loop
                          playsInline
                          className="w-full max-h-[420px] object-contain"
                        />
                      ) : (
                        <img
                          key={activeMedia.id}
                          src={activeMedia.dataUrl}
                          alt={currentLog.exerciseName}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-[420px] object-contain"
                        />
                      )
                    ) : (
                      <div className="p-10 text-center space-y-2 text-slate-400">
                        <Dumbbell className="w-14 h-14 mx-auto text-rose-500/60" />
                        <p className="text-sm font-semibold text-white">
                          {currentLog.exerciseName}
                        </p>
                        <p className="text-xs">
                          Sin imagen, video o GIF cargado aún.
                        </p>
                      </div>
                    )}

                    {activeMedia && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/80 border border-white/15 text-[10px] font-mono uppercase">
                        {activeMedia.kind === 'gif'
                          ? 'GIF DEMO'
                          : activeMedia.kind === 'video'
                          ? 'VIDEO'
                          : 'IMAGEN'}
                      </span>
                    )}
                  </div>

                  {currentMediaList.length > 1 && (
                    <div className="p-2.5 border-t border-white/10 flex gap-2 overflow-x-auto">
                      {currentMediaList.map((m, idx) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setActiveMediaIdx(idx)}
                          className={`w-14 h-11 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                            idx === activeMediaIdx
                              ? 'border-rose-500'
                              : 'border-white/15 opacity-60'
                          }`}
                        >
                          {m.kind === 'video' ? (
                            <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                              <Play className="w-3.5 h-3.5" />
                            </div>
                          ) : (
                            <img
                              src={m.dataUrl}
                              alt={m.name}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Title + Muscle Group + Guide */}
              <div className="rounded-2xl border border-white/10 bg-[#0D1322] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        {currentLog.dayName}
                        {currentLog.dayFocus ? ` · ${currentLog.dayFocus}` : ''}
                      </span>
                      {currentExercise && (
                        <GymLevelBadge level={currentExercise.difficulty} />
                      )}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold">
                      {currentLog.exerciseName}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Músculo principal:{' '}
                      <strong className="text-slate-200">
                        {currentExercise?.primaryMuscles || currentExercise?.muscleGroup || 'General'}
                      </strong>
                      {currentExercise?.equipment ? ` · ${currentExercise.equipment}` : ''}
                    </p>
                  </div>
                </div>

                {/* Guide Tabs */}
                <div className="flex flex-wrap gap-1.5">
                  {([
                    ['technique', 'Técnica correcta'],
                    ['tips', 'Consejos'],
                    ['mistakes', 'Errores frecuentes'],
                    ['desc', 'Descripción'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setGuideTab(key)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer transition ${
                        guideTab === key
                          ? 'bg-rose-600 text-white'
                          : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl bg-black/30 border border-white/10 p-3.5 text-xs sm:text-sm text-slate-200 leading-relaxed flex items-start gap-2.5">
                  {guideTab === 'technique' && (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        {currentExercise?.technique ||
                          'Mantén la postura neutra, controla el recorrido excéntrico y realiza cada repetición sin impulsos bruscos.'}
                      </span>
                    </>
                  )}
                  {guideTab === 'tips' && (
                    <>
                      <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        {currentExercise?.tips ||
                          'Respira de forma constante (inhala al preparar, exhala al vencer la carga) y prioriza la calidad técnica sobre el peso.'}
                      </span>
                    </>
                  )}
                  {guideTab === 'mistakes' && (
                    <>
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>
                        {currentExercise?.commonMistakes ||
                          'Evita acortar el rango de movimiento, perder la estabilidad del core o descansar menos tiempo del indicado.'}
                      </span>
                    </>
                  )}
                  {guideTab === 'desc' && (
                    <span>
                      {currentExercise?.description ||
                        'Sin descripción adicional en la biblioteca.'}
                    </span>
                  )}
                </div>

                {currentLog.coachNotes && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-100">
                    <strong className="text-amber-300 uppercase text-[10px] tracking-wider block mb-0.5">
                      Observaciones del entrenador
                    </strong>
                    {currentLog.coachNotes}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: TIMER + SETS CONTROL */}
            <div className="lg:col-span-6 space-y-4">
              {/* Target Prescription Row */}
              <div className="grid grid-cols-4 gap-2">
                <div className="rounded-2xl bg-[#0D1322] border border-white/10 p-3 text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Series</div>
                  <div className="font-mono text-xl font-bold text-rose-400">
                    {currentLog.targetSets}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0D1322] border border-white/10 p-3 text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Reps</div>
                  <div className="font-mono text-xl font-bold text-amber-400 truncate">
                    {currentLog.targetReps}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0D1322] border border-white/10 p-3 text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Peso</div>
                  <div className="font-mono text-xl font-bold text-sky-400">
                    {currentLog.targetWeightKg > 0 ? `${currentLog.targetWeightKg}` : 'BW'}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0D1322] border border-white/10 p-3 text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Descanso</div>
                  <div className="font-mono text-xl font-bold text-violet-400">
                    {currentLog.restSec}s
                  </div>
                </div>
              </div>

              {/* BIG REST TIMER */}
              <div
                className={`rounded-3xl border p-4 sm:p-5 space-y-3 transition ${
                  restRunning
                    ? 'border-violet-400/60 bg-gradient-to-br from-violet-950/70 to-[#0D1322]'
                    : restRemaining === 0 && restToken > 0
                    ? 'border-amber-400/60 bg-gradient-to-br from-amber-950/50 to-[#0D1322]'
                    : 'border-white/10 bg-[#0D1322]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-300 inline-flex items-center gap-1.5">
                    <Timer className="w-4 h-4" />
                    Cronómetro de descanso
                  </span>
                  <div className="flex items-center gap-1">
                    {[-15, 15, 30].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => {
                          const base = restRemaining > 0 ? restRemaining : currentLog.restSec;
                          const next = Math.max(5, base + delta);
                          setRestDurationTotal(Math.max(restDurationTotal, next));
                          setRestRemaining(next);
                        }}
                        className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-mono cursor-pointer"
                      >
                        {delta > 0 ? `+${delta}s` : `${delta}s`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div
                    className={`font-mono text-4xl sm:text-5xl font-bold tracking-tight ${
                      restRunning
                        ? 'text-white'
                        : restRemaining === 0 && restToken > 0
                        ? 'text-amber-300'
                        : 'text-slate-200'
                    }`}
                  >
                    {restRemaining > 0
                      ? formatMMSS(restRemaining)
                      : restToken > 0
                      ? '00:00'
                      : formatMMSS(currentLog.restSec)}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (restRunning) {
                          setRestRunning(false);
                        } else if (restRemaining > 0) {
                          setRestRunning(true);
                        } else {
                          startRestCountdown(currentLog.restSec);
                        }
                      }}
                      className="px-5 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {restRunning ? (
                        <>
                          <Pause className="w-4 h-4" />
                          <span>Pausar</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-white" />
                          <span>{restRemaining > 0 ? 'Reanudar' : 'Iniciar'}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRestRunning(false);
                        setRestRemaining(currentLog.restSec);
                        setRestDurationTotal(currentLog.restSec);
                      }}
                      className="p-3 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/15 cursor-pointer"
                      title="Reiniciar descanso"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-violet-400 transition-all duration-300"
                    style={{ width: `${restRemaining > 0 ? restPct : 0}%` }}
                  />
                </div>
              </div>

              {/* SET TRACKING */}
              <div className="rounded-3xl border border-white/10 bg-[#0D1322] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold">
                      Serie {Math.min(activeSetIndex + 1, currentLog.sets.length)} de{' '}
                      {currentLog.sets.length}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Registra las repeticiones, el peso real y marca cada serie completada.
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {currentLog.sets.map((s) => (
                      <span
                        key={s.setNumber}
                        className={`w-6 h-2 rounded-full transition ${
                          s.completed ? 'bg-emerald-400' : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {currentLog.sets.map((s, si) => {
                    const isActive = si === activeSetIndex && !s.completed;
                    return (
                      <div
                        key={s.setNumber}
                        className={`rounded-2xl border p-3 space-y-2.5 transition ${
                          s.completed
                            ? 'border-emerald-500/40 bg-emerald-500/10'
                            : isActive
                            ? 'border-rose-500/60 bg-rose-500/10'
                            : 'border-white/10 bg-black/25'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-7 h-7 rounded-xl font-mono text-xs font-bold flex items-center justify-center ${
                                s.completed
                                  ? 'bg-emerald-500 text-slate-950'
                                  : isActive
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {s.completed ? <Check className="w-4 h-4" /> : s.setNumber}
                            </span>
                            <div className="text-xs">
                              <div className="font-bold">
                                Serie {s.setNumber}
                                <span className="text-slate-400 font-normal ml-2">
                                  Meta: {s.targetReps} reps
                                  {s.targetWeightKg > 0 ? ` · ${s.targetWeightKg} kg` : ''}
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCompleteSet(si)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                              s.completed
                                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                                : 'bg-rose-600 hover:bg-rose-500 text-white'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{s.completed ? 'Completada' : 'Completar serie'}</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-12 gap-2">
                          <div className="col-span-4">
                            <label className="block text-[10px] text-slate-400 mb-0.5">
                              Reps hechas
                            </label>
                            <input
                              type="text"
                              value={s.actualReps}
                              onChange={(e) =>
                                updateSetField(activeExerciseIdx, si, {
                                  actualReps: e.target.value,
                                })
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-black/45 border border-white/15 text-xs font-mono text-white outline-none focus:border-rose-500"
                            />
                          </div>
                          <div className="col-span-4">
                            <label className="block text-[10px] text-slate-400 mb-0.5 inline-flex items-center gap-0.5">
                              <Weight className="w-2.5 h-2.5" /> Peso (kg)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              value={s.actualWeightKg}
                              onChange={(e) =>
                                updateSetField(activeExerciseIdx, si, {
                                  actualWeightKg: Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-black/45 border border-white/15 text-xs font-mono text-white outline-none focus:border-rose-500"
                            />
                          </div>
                          <div className="col-span-4">
                            <label className="block text-[10px] text-slate-400 mb-0.5">
                              Nota
                            </label>
                            <input
                              type="text"
                              value={s.notes}
                              onChange={(e) =>
                                updateSetField(activeExerciseIdx, si, {
                                  notes: e.target.value,
                                })
                              }
                              placeholder="RIR / sensación"
                              className="w-full px-2.5 py-2 rounded-xl bg-black/45 border border-white/15 text-xs text-white outline-none focus:border-rose-500"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Big Skip / Complete Exercise Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={handleSkipExercise}
                    className="px-3.5 py-2.5 rounded-xl border border-amber-500/40 text-amber-300 hover:bg-amber-500/15 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Omitir ejercicio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => finishWorkout()}
                    className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-600 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Finalizar entrenamiento</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 3: TRANSITION BETWEEN EXERCISES */}
        {phase === 'transition' && (
          <div className="max-w-2xl mx-auto p-5 sm:p-8 flex items-center justify-center min-h-[70vh]">
            <div className="w-full rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/60 via-[#0F1627] to-[#0B101D] p-6 sm:p-8 text-center space-y-6 shadow-2xl">
              <div className="space-y-2">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <p className="text-xs font-mono uppercase tracking-[0.2em] text-emerald-400 font-bold">
                  ¡Ejercicio completado!
                </p>
                <h2 className="font-display text-2xl font-bold">{currentLog?.exerciseName}</h2>
              </div>

              {nextLog && (
                <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-left space-y-3">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-rose-400">
                    Próximo ejercicio ({activeExerciseIdx + 2} / {exerciseLogs.length})
                  </p>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-full sm:w-36 h-28 rounded-xl overflow-hidden bg-slate-900 border border-white/10 shrink-0 flex items-center justify-center">
                      {nextMedia ? (
                        nextMedia.kind === 'video' ? (
                          <video
                            src={nextMedia.dataUrl}
                            muted
                            loop
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={nextMedia.dataUrl}
                            alt={nextLog.exerciseName}
                            className="w-full h-full object-cover"
                          />
                        )
                      ) : (
                        <Dumbbell className="w-8 h-8 text-rose-400/70" />
                      )}
                    </div>
                    <div className="space-y-1 flex-1 text-center sm:text-left">
                      <h3 className="font-display text-lg font-bold">{nextLog.exerciseName}</h3>
                      <p className="font-mono text-xs text-slate-300">
                        {nextLog.targetSets} series × {nextLog.targetReps} reps
                        {nextLog.targetWeightKg > 0 ? ` · ${nextLog.targetWeightKg} kg` : ''}
                      </p>
                      <p className="text-xs text-slate-400">Descanso: {nextLog.restSec}s</p>
                    </div>
                  </div>
                </div>
              )}

              {settings.autoAdvance && prepRunning && (
                <div className="text-sm font-semibold text-amber-300">
                  Iniciando automáticamente en{' '}
                  <span className="font-mono text-xl font-bold">{prepRemaining}s</span>...
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPrepRunning(false);
                    setPhase('exercise');
                  }}
                  className="px-4 py-3 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver al anterior</span>
                </button>
                <button
                  type="button"
                  onClick={advanceFromTransition}
                  className="px-6 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-display text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>SIGUIENTE EJERCICIO</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 4: COMPLETION SUMMARY */}
        {phase === 'complete' && (
          <div className="max-w-3xl mx-auto p-4 sm:p-8 space-y-5">
            <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/60 via-[#0F1627] to-[#0B101D] p-6 sm:p-8 space-y-6 shadow-2xl">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-400 mx-auto flex items-center justify-center">
                  <Award className="w-9 h-9" />
                </div>
                <p className="text-xs font-mono uppercase tracking-[0.2em] text-emerald-400 font-bold">
                  ¡Entrenamiento completado!
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  ¡Excelente trabajo!
                </h1>
                <p className="text-sm text-slate-300">
                  {routineName || planName}
                  {studentId
                    ? ` · Guardado en el historial de ${
                        state.students.find((s) => s.id === studentId)?.fullName ?? 'alumno'
                      }`
                    : ''}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 text-center">
                  <div className="font-mono text-2xl font-bold text-sky-400">
                    {formatMMSS(elapsedSec)}
                  </div>
                  <div className="text-[11px] text-slate-400">Duración total</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 text-center">
                  <div className="font-mono text-2xl font-bold text-emerald-400">
                    {stats.exercisesCompleted}/{exerciseLogs.length}
                  </div>
                  <div className="text-[11px] text-slate-400">Ejercicios completados</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 text-center">
                  <div className="font-mono text-2xl font-bold text-rose-400">
                    {stats.setsCompleted}/{stats.setsTotal}
                  </div>
                  <div className="text-[11px] text-slate-400">Series realizadas</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 text-center">
                  <div className="font-mono text-2xl font-bold text-amber-400">
                    {stats.totalRepsPerformed}
                  </div>
                  <div className="text-[11px] text-slate-400">Reps totales</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 text-center">
                  <div className="font-mono text-2xl font-bold text-violet-400">
                    {stats.maxWeightKg > 0 ? `${stats.maxWeightKg} kg` : 'BW'}
                  </div>
                  <div className="text-[11px] text-slate-400">Carga máxima</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 text-center">
                  <div className="font-mono text-2xl font-bold text-slate-300">
                    {stats.exercisesSkipped}
                  </div>
                  <div className="text-[11px] text-slate-400">Omitidos</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Observaciones de la sesión
                </label>
                <textarea
                  rows={2}
                  value={workoutNotes}
                  onChange={(e) => setWorkoutNotes(e.target.value)}
                  placeholder="Sensaciones, energía, dolores, ajustes para la próxima sesión..."
                  className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>

              {showDetailedSummary && (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {exerciseLogs.map((ex) => (
                    <div
                      key={ex.key}
                      className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-white">{ex.exerciseName}</strong>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                            ex.skipped
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {ex.skipped
                            ? 'Omitido'
                            : `${ex.sets.filter((s) => s.completed).length}/${ex.sets.length} series`}
                        </span>
                      </div>
                      {!ex.skipped && (
                        <div className="flex flex-wrap gap-2 text-[11px] font-mono text-slate-300">
                          {ex.sets
                            .filter((s) => s.completed)
                            .map((s) => (
                              <span
                                key={s.setNumber}
                                className="px-2 py-0.5 rounded bg-white/5 border border-white/10"
                              >
                                S{s.setNumber}: {s.actualReps}r
                                {s.actualWeightKg > 0 ? ` @${s.actualWeightKg}kg` : ''}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleManualSaveSummary}
                  className="py-3 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDetailedSummary((v) => !v)}
                  className="py-3 px-3 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {showDetailedSummary ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                  <span>{showDetailedSummary ? 'Ocultar resumen' : 'Consultar resumen'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRepeatWorkout}
                  className="py-3 px-3 rounded-2xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Repetir</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExitAndKeepOrClear(true)}
                  className="py-3 px-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver al gimnasio</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Persistent Exercise Nav Footer during Active Exercise */}
      {phase === 'exercise' && (
        <footer className="px-4 py-2.5 border-t border-white/10 bg-[#0B101D] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            disabled={activeExerciseIdx === 0}
            onClick={goPrevExercise}
            className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 disabled:opacity-30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Anterior</span>
          </button>

          <span className="text-[11px] font-mono text-slate-400 truncate max-w-[45%]">
            {currentLog?.exerciseName}
          </span>

          <button
            type="button"
            onClick={goNextExercise}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>
              {activeExerciseIdx < exerciseLogs.length - 1 ? 'Siguiente' : 'Finalizar'}
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </footer>
      )}

      {/* Settings Overlay */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[170] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0F1627] text-white shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-base font-bold flex items-center gap-2">
                <Settings className="w-4 h-4 text-rose-400" />
                Configuración del entrenamiento
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>Sonidos y alertas (campanas originales)</span>
                <input
                  type="checkbox"
                  checked={settings.soundsEnabled}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, soundsEnabled: e.target.checked }))
                  }
                  className="accent-rose-500 w-4 h-4"
                />
              </label>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Volumen: {settings.volumePct}%</span>
                  <button
                    type="button"
                    onClick={() => playBoxingBellStart(settings.volumePct / 100)}
                    className="px-2 py-0.5 rounded-lg border border-white/15 hover:border-rose-400 text-[10px] font-semibold cursor-pointer"
                  >
                    Probar campana
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.volumePct}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, volumePct: Number(e.target.value) }))
                  }
                  className="w-full accent-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Descanso predeterminado (seg)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={600}
                    step={5}
                    value={settings.defaultRestSec}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        defaultRestSec: Math.max(10, Number(e.target.value)),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Preparación entre ejercicios (s)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={120}
                    value={settings.prepSecondsBetweenExercises}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        prepSecondsBetweenExercises: Math.max(3, Number(e.target.value)),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs font-mono text-white"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>Forzar descanso predeterminado en todos</span>
                <input
                  type="checkbox"
                  checked={settings.useCustomRestOverride}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, useCustomRestOverride: e.target.checked }))
                  }
                  className="accent-rose-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>Avance automático entre ejercicios</span>
                <input
                  type="checkbox"
                  checked={settings.autoAdvance}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, autoAdvance: e.target.checked }))
                  }
                  className="accent-rose-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>Mostrar imágenes, videos y GIF</span>
                <input
                  type="checkbox"
                  checked={settings.showMedia}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, showMedia: e.target.checked }))
                  }
                  className="accent-rose-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>Aviso sonoro al completar cada serie</span>
                <input
                  type="checkbox"
                  checked={settings.setCompleteAlerts}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, setCompleteAlerts: e.target.checked }))
                  }
                  className="accent-rose-500 w-4 h-4"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
            >
              Listo
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
