import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Expand,
  Film,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Weight,
  Wrench,
  X,
} from 'lucide-react';
import type { MediaAttachment } from '../../../lib/mediaUtils';
import type {
  GymCategory,
  GymExercise,
  GymPrescriptionItem,
  GymRoutine,
} from '../../../lib/gymHubStore';
import { GymLevelBadge, GymStatusBadge } from './GymHubShared';

export interface GymFullscreenExerciseEntry {
  key: string;
  dayName: string;
  dayFocus: string;
  item: GymPrescriptionItem;
  exercise?: GymExercise;
  category?: GymCategory;
  media: MediaAttachment[];
  sourceRoutineName?: string;
}

export const GymHubExerciseFullscreenModal: React.FC<{
  entries: GymFullscreenExerciseEntry[];
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}> = ({ entries, activeIndex, onChangeIndex, onClose }) => {
  const entry = entries[activeIndex];
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);

  // Interactive rest timer
  const initialRest = Math.max(0, entry?.item.restSec ?? 0);
  const [restRemaining, setRestRemaining] = useState(initialRest);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    setActiveMediaIdx(0);
    setTimerRunning(false);
    setRestRemaining(Math.max(0, entries[activeIndex]?.item.restSec ?? 0));
  }, [activeIndex, entries]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose();
      } else if (ev.key === 'ArrowRight' && activeIndex < entries.length - 1) {
        onChangeIndex(activeIndex + 1);
      } else if (ev.key === 'ArrowLeft' && activeIndex > 0) {
        onChangeIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, entries.length, onChangeIndex, onClose]);

  const currentMedia = useMemo(() => {
    if (!entry || entry.media.length === 0) return null;
    return entry.media[Math.min(activeMediaIdx, entry.media.length - 1)] ?? null;
  }, [entry, activeMediaIdx]);

  if (!entry) return null;

  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < entries.length - 1;
  const exName = entry.exercise?.name ?? 'Ejercicio';
  const restPct =
    initialRest > 0 ? Math.max(0, Math.min(100, (restRemaining / initialRest) * 100)) : 0;

  const handleNativeFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void el.requestFullscreen?.();
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-950/95 backdrop-blur-md text-white flex flex-col"
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="px-4 sm:px-6 py-3 border-b border-white/10 flex items-center justify-between gap-3 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-rose-600/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-slate-200">
                {entry.dayName}
                {entry.dayFocus ? ` · ${entry.dayFocus}` : ''}
              </span>
              {entry.sourceRoutineName && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-500/20 border border-violet-400/30 text-violet-200">
                  Rutina: {entry.sourceRoutineName}
                </span>
              )}
              <span className="text-[11px] font-mono text-slate-400">
                {activeIndex + 1} / {entries.length}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold truncate mt-0.5">
              {exName}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {currentMedia && (
            <button
              type="button"
              onClick={handleNativeFullscreen}
              className="px-2.5 py-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              title="Expandir multimedia a pantalla completa del dispositivo"
            >
              <Expand className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Expandir</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-white/15 bg-white/5 hover:bg-rose-600 hover:border-rose-500 text-white cursor-pointer transition"
            aria-label="Cerrar pantalla completa"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Split */}
      <div
        className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Visual Media Stage */}
        <div
          ref={stageRef}
          className="lg:col-span-7 bg-black/55 border-b lg:border-b-0 lg:border-r border-white/10 p-4 sm:p-6 flex flex-col items-center justify-center gap-4 min-h-[280px] sm:min-h-[380px]"
        >
          {currentMedia ? (
            <div className="w-full flex-1 flex items-center justify-center min-h-0 relative">
              {currentMedia.kind === 'video' ? (
                currentMedia.dataUrl ? (
                  <video
                    key={currentMedia.id}
                    src={currentMedia.dataUrl}
                    controls
                    autoPlay
                    loop
                    playsInline
                    className="max-h-[60vh] lg:max-h-[70vh] w-full max-w-full rounded-2xl shadow-2xl bg-black"
                  />
                ) : (
                  <div className="text-center text-slate-400 text-xs space-y-2 py-12">
                    <Film className="w-10 h-10 mx-auto opacity-60" />
                    <p>Video local de sesión anterior ({currentMedia.name}).</p>
                  </div>
                )
              ) : (
                <img
                  key={currentMedia.id}
                  src={currentMedia.dataUrl}
                  alt={currentMedia.name || exName}
                  referrerPolicy="no-referrer"
                  className="max-h-[60vh] lg:max-h-[70vh] max-w-full object-contain rounded-2xl shadow-2xl"
                />
              )}
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 text-[10px] font-mono uppercase tracking-wider text-white">
                {currentMedia.kind === 'gif'
                  ? 'GIF DEMO'
                  : currentMedia.kind === 'video'
                  ? 'VIDEO'
                  : 'IMAGEN'}
              </span>
            </div>
          ) : (
            <div className="w-full max-w-md rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-10 text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 mx-auto flex items-center justify-center">
                <Dumbbell className="w-8 h-8" />
              </div>
              <p className="font-display text-base font-bold text-white">{exName}</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Este ejercicio aún no tiene imagen, video ni GIF cargado. Puedes importarlos editando la planificación o desde la Biblioteca de Ejercicios.
              </p>
            </div>
          )}

          {entry.media.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">
              {entry.media.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMediaIdx(idx)}
                  className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition ${
                    idx === activeMediaIdx
                      ? 'border-rose-500 scale-105'
                      : 'border-white/15 opacity-70 hover:opacity-100'
                  }`}
                >
                  {m.kind === 'video' ? (
                    <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                      <Play className="w-4 h-4 text-white" />
                    </div>
                  ) : (
                    <img
                      src={m.dataUrl}
                      alt={m.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-[8px] font-mono">
                    {m.kind === 'gif' ? 'GIF' : m.kind === 'video' ? 'VID' : 'IMG'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Technical Prescription & Details */}
        <div className="lg:col-span-5 p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            {entry.exercise && <GymLevelBadge level={entry.exercise.difficulty} />}
            {entry.exercise?.exerciseType && (
              <GymStatusBadge label={entry.exercise.exerciseType} tone="blue" />
            )}
            {entry.exercise?.muscleGroup && (
              <GymStatusBadge label={entry.exercise.muscleGroup} tone="amber" />
            )}
            {entry.category && (
              <span
                className="px-2 py-0.5 rounded-md border border-white/15 text-[10px] font-semibold"
                style={{ color: entry.category.color }}
              >
                {entry.category.name}
              </span>
            )}
          </div>

          {/* Numeric Prescription Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Layers className="w-3 h-3 text-rose-400" />
                Series
              </div>
              <div className="font-mono text-2xl font-bold mt-1">{entry.item.sets}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Dumbbell className="w-3 h-3 text-amber-400" />
                Repeticiones
              </div>
              <div className="font-mono text-2xl font-bold mt-1 truncate">
                {entry.item.reps || '—'}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Weight className="w-3 h-3 text-sky-400" />
                Peso
              </div>
              <div className="font-mono text-2xl font-bold mt-1">
                {entry.item.weightKg > 0 ? `${entry.item.weightKg} kg` : 'Corporal'}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-emerald-400" />
                Tiempo
              </div>
              <div className="font-mono text-lg font-bold mt-1 truncate">
                {entry.item.durationLabel?.trim() || 'Por reps'}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Timer className="w-3 h-3 text-violet-400" />
                Descanso
              </div>
              <div className="font-mono text-lg font-bold mt-1">{entry.item.restSec} seg</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Cadencia / Tempo
              </div>
              <div className="font-mono text-lg font-bold mt-1 truncate">
                {entry.item.tempo?.trim() || 'Controlado'}
              </div>
            </div>
          </div>

          {/* Interactive Rest Timer */}
          {initialRest > 0 && (
            <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-violet-200 flex items-center gap-1.5">
                  <Timer className="w-4 h-4" />
                  Cronómetro de descanso
                </span>
                <span
                  className={`font-mono text-2xl font-bold ${
                    restRemaining === 0 ? 'text-emerald-400' : 'text-white'
                  }`}
                >
                  {restRemaining === 0 ? '¡LISTO!' : formatTimer(restRemaining)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-violet-400 transition-all duration-300"
                  style={{ width: `${restPct}%` }}
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (restRemaining === 0) setRestRemaining(initialRest);
                    setTimerRunning((v) => !v);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{timerRunning ? 'Pausar' : restRemaining === 0 ? 'Repetir' : 'Iniciar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setRestRemaining(initialRest);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reiniciar</span>
                </button>
              </div>
            </div>
          )}

          {/* Technical Description */}
          <div className="space-y-1.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Descripción técnica
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              {entry.exercise?.description ||
                'Sin descripción técnica registrada en la biblioteca.'}
            </p>
          </div>

          {/* Coach Notes */}
          {entry.item.notes && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Indicaciones del entrenador para este plan
              </h4>
              <p className="text-xs text-amber-100 leading-relaxed">{entry.item.notes}</p>
            </div>
          )}

          {/* Muscles & Equipment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">
                Músculos principales
              </span>
              <p className="text-xs font-semibold text-white">
                {entry.exercise?.primaryMuscles || entry.exercise?.muscleGroup || '—'}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">
                Músculos secundarios
              </span>
              <p className="text-xs text-slate-200">
                {entry.exercise?.secondaryMuscles || '—'}
              </p>
            </div>
            <div className="sm:col-span-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Wrench className="w-3 h-3" />
                Equipamiento necesario
              </span>
              <p className="text-xs text-slate-200">
                {entry.exercise?.equipment || 'Sin equipamiento específico'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div
        className="px-4 sm:px-6 py-3 border-t border-white/10 flex items-center justify-between gap-3 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={!hasPrev}
          onClick={() => onChangeIndex(activeIndex - 1)}
          className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 disabled:opacity-30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Anterior</span>
        </button>

        <span className="text-[11px] text-slate-400 hidden sm:inline">
          Usa las flechas ← → para recorrer el entrenamiento o Esc para salir
        </span>

        <button
          type="button"
          disabled={!hasNext}
          onClick={() => onChangeIndex(activeIndex + 1)}
          className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Siguiente</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const GymRoutineFullscreenModal: React.FC<{
  routine: GymRoutine;
  media: MediaAttachment[];
  exercises: GymExercise[];
  onClose: () => void;
  onOpenExercise?: (exerciseId: string, dayName: string) => void;
}> = ({ routine, media, exercises, onClose, onOpenExercise }) => {
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const currentMedia = media[activeMediaIdx] ?? null;

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-950/95 backdrop-blur-md text-white flex flex-col"
      onClick={onClose}
    >
      <div
        className="px-4 sm:px-6 py-3 border-b border-white/10 flex items-center justify-between gap-3 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <GymStatusBadge label={routine.isTemplate ? 'Plantilla' : 'Rutina'} tone="blue" />
            <GymLevelBadge level={routine.level} />
          </div>
          <h2 className="font-display text-lg font-bold truncate mt-1">{routine.name}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-xl border border-white/15 bg-white/5 hover:bg-rose-600 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div
        className="flex-1 overflow-y-auto p-5 sm:p-6 max-w-6xl w-full mx-auto space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {currentMedia && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-black/60 border border-white/10 overflow-hidden flex items-center justify-center max-h-[50vh]">
              {currentMedia.kind === 'video' ? (
                <video
                  src={currentMedia.dataUrl}
                  controls
                  autoPlay
                  loop
                  className="max-h-[48vh] max-w-full"
                />
              ) : (
                <img
                  src={currentMedia.dataUrl}
                  alt={currentMedia.name || routine.name}
                  referrerPolicy="no-referrer"
                  className="max-h-[48vh] max-w-full object-contain"
                />
              )}
            </div>
            {media.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {media.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMediaIdx(i)}
                    className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      i === activeMediaIdx ? 'border-rose-500' : 'border-white/15 opacity-70'
                    }`}
                  >
                    {m.kind === 'video' ? (
                      <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                        <Play className="w-4 h-4" />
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

        {routine.description && (
          <p className="text-sm text-slate-300 leading-relaxed">{routine.description}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {routine.days.map((day) => (
            <div
              key={day.id}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="font-display text-sm font-bold">{day.dayName}</span>
                <span className="text-[11px] text-slate-400">{day.focus || 'Entrenamiento'}</span>
              </div>
              <div className="space-y-2">
                {day.items.map((it) => {
                  const ex = exercises.find((e) => e.id === it.exerciseId);
                  return (
                    <div
                      key={it.id}
                      className="rounded-xl bg-black/30 border border-white/10 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{ex?.name ?? 'Ejercicio'}</p>
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {it.sets}x{it.reps} · {it.weightKg > 0 ? `${it.weightKg} kg` : 'Corporal'} · Desc. {it.restSec}s
                          {it.durationLabel ? ` · ${it.durationLabel}` : ''}
                        </p>
                      </div>
                      {onOpenExercise && (
                        <button
                          type="button"
                          onClick={() => onOpenExercise(it.exerciseId, day.dayName)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-200 hover:bg-rose-600 hover:text-white text-[10px] font-semibold shrink-0 cursor-pointer"
                        >
                          Ver
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
