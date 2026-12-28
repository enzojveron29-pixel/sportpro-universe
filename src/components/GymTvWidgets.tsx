import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  Clock,
  Flag,
  Pause,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  SkipForward,
  Trash2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useSportPro } from '../context/SportProContext';
import {
  ATTENDANCE_UPDATED_EVENT,
  CombinedTodayScheduleItem,
  GymTvScheduleSlot,
  TV_SCHEDULE_UPDATED_EVENT,
  getCombinedTodayScheduleSlots,
  loadGymTvSchedule,
  saveGymTvSchedule,
} from '../lib/attendanceQuickSync';
import { ServerTvAttendanceItem, fetchTvAttendanceSummary } from '../lib/registrationClient';

type TvTimerMode = 'hiit' | 'emom' | 'amrap' | 'stopwatch' | 'circuit' | 'boxing';

function playTvBeep(freq = 880, durationMs = 180, enabled = true): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, durationMs + 100);
  } catch {
    // Audio playback blocked or unavailable
  }
}

function fmtMMSS(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const GymTvTimersPanel: React.FC = () => {
  const {
    hiitPhase,
    hiitSecondsLeft,
    hiitRound,
    hiitTotalRounds,
    hiitRunning,
    toggleHiit,
    setHiitConfig,
  } = useSportPro();

  const [mode, setMode] = useState<TvTimerMode>('hiit');
  const [soundOn, setSoundOn] = useState(true);
  const [flashBadge, setFlashBadge] = useState(false);

  // HIIT custom quick inputs
  const [hiitWorkInput, setHiitWorkInput] = useState(40);
  const [hiitRestInput, setHiitRestInput] = useState(20);
  const [hiitRoundsInput, setHiitRoundsInput] = useState(hiitTotalRounds || 8);

  // EMOM state
  const [emomTotalMins, setEmomTotalMins] = useState(12);
  const [emomCurrentMin, setEmomCurrentMin] = useState(1);
  const [emomSecLeft, setEmomSecLeft] = useState(60);
  const [emomRunning, setEmomRunning] = useState(false);

  // AMRAP / Countdown state
  const [amrapTotalMins, setAmrapTotalMins] = useState(10);
  const [amrapSecLeft, setAmrapSecLeft] = useState(600);
  const [amrapRunning, setAmrapRunning] = useState(false);
  const [amrapRounds, setAmrapRounds] = useState(0);

  // Stopwatch state
  const [swTenths, setSwTenths] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [swLaps, setSwLaps] = useState<string[]>([]);

  // Circuit / Boxing interval timer (shared engine with preset profile)
  const [intWorkSec, setIntWorkSec] = useState(45);
  const [intRestSec, setIntRestSec] = useState(15);
  const [intTotalRounds, setIntTotalRounds] = useState(6);
  const [intPhase, setIntPhase] = useState<'work' | 'rest'>('work');
  const [intRound, setIntRound] = useState(1);
  const [intSecLeft, setIntSecLeft] = useState(45);
  const [intRunning, setIntRunning] = useState(false);

  const prevHiitPhaseRef = useRef(hiitPhase);

  const triggerPhaseAlert = (freq = 880) => {
    playTvBeep(freq, 220, soundOn);
    setFlashBadge(true);
    window.setTimeout(() => setFlashBadge(false), 650);
  };

  useEffect(() => {
    if (prevHiitPhaseRef.current !== hiitPhase) {
      prevHiitPhaseRef.current = hiitPhase;
      triggerPhaseAlert(hiitPhase === 'work' ? 980 : 540);
    }
  }, [hiitPhase]);

  // EMOM ticker
  useEffect(() => {
    if (!emomRunning) return;
    const t = window.setInterval(() => {
      setEmomSecLeft((prev) => {
        if (prev <= 1) {
          if (emomCurrentMin >= emomTotalMins) {
            setEmomRunning(false);
            triggerPhaseAlert(1040);
            return 0;
          }
          setEmomCurrentMin((m) => m + 1);
          triggerPhaseAlert(880);
          return 60;
        }
        if (prev <= 4) playTvBeep(640, 80, soundOn);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [emomRunning, emomCurrentMin, emomTotalMins, soundOn]);

  // AMRAP ticker
  useEffect(() => {
    if (!amrapRunning) return;
    const t = window.setInterval(() => {
      setAmrapSecLeft((prev) => {
        if (prev <= 1) {
          setAmrapRunning(false);
          triggerPhaseAlert(1040);
          return 0;
        }
        if (prev <= 4) playTvBeep(640, 80, soundOn);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [amrapRunning, soundOn]);

  // Stopwatch ticker (100ms)
  useEffect(() => {
    if (!swRunning) return;
    const t = window.setInterval(() => {
      setSwTenths((prev) => prev + 1);
    }, 100);
    return () => window.clearInterval(t);
  }, [swRunning]);

  // Circuit / Boxing ticker
  useEffect(() => {
    if (!intRunning) return;
    const t = window.setInterval(() => {
      setIntSecLeft((prev) => {
        if (prev <= 1) {
          if (intPhase === 'work') {
            if (intRestSec > 0) {
              setIntPhase('rest');
              triggerPhaseAlert(540);
              return intRestSec;
            }
            if (intRound >= intTotalRounds) {
              setIntRunning(false);
              triggerPhaseAlert(1040);
              return 0;
            }
            setIntRound((r) => r + 1);
            triggerPhaseAlert(920);
            return intWorkSec;
          } else {
            if (intRound >= intTotalRounds) {
              setIntRunning(false);
              triggerPhaseAlert(1040);
              return 0;
            }
            setIntRound((r) => r + 1);
            setIntPhase('work');
            triggerPhaseAlert(920);
            return intWorkSec;
          }
        }
        if (prev <= 4) playTvBeep(640, 80, soundOn);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [intRunning, intPhase, intRound, intTotalRounds, intWorkSec, intRestSec, soundOn]);

  const switchIntervalMode = (nextMode: 'circuit' | 'boxing') => {
    setMode(nextMode);
    setIntRunning(false);
    if (nextMode === 'boxing') {
      setIntWorkSec(180);
      setIntRestSec(60);
      setIntTotalRounds(6);
      setIntPhase('work');
      setIntRound(1);
      setIntSecLeft(180);
    } else {
      setIntWorkSec(45);
      setIntRestSec(15);
      setIntTotalRounds(6);
      setIntPhase('work');
      setIntRound(1);
      setIntSecLeft(45);
    }
  };

  const modeTabs: Array<{ id: TvTimerMode; label: string }> = [
    { id: 'hiit', label: 'HIIT / Tabata' },
    { id: 'emom', label: 'EMOM' },
    { id: 'amrap', label: 'AMRAP' },
    { id: 'stopwatch', label: 'Cronómetro' },
    { id: 'circuit', label: 'Circuito' },
    { id: 'boxing', label: 'Boxeo / Rounds' },
  ];

  const swSecTotal = Math.floor(swTenths / 10);
  const swDec = swTenths % 10;

  return (
    <div
      className={`p-5 rounded-2xl border transition-colors flex flex-col justify-between space-y-4 ${
        flashBadge
          ? 'bg-emerald-950/60 border-emerald-400/60'
          : 'bg-[#121722]/95 border-white/[0.08]'
      }`}
    >
      {/* Timer Mode Selector & Sound */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {modeTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.id === 'circuit' || t.id === 'boxing') switchIntervalMode(t.id);
                else setMode(t.id);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                mode === t.id
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#182032] text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          title={soundOn ? 'Silenciar alertas del timer' : 'Activar alertas sonoras'}
          className="p-2 rounded-lg bg-[#182032] hover:bg-slate-700 text-slate-300 cursor-pointer"
        >
          {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
        </button>
      </div>

      {/* MODE 1: HIIT / TABATA (Context-synced) */}
      {mode === 'hiit' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-mono font-semibold ${
                hiitPhase === 'work' ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {hiitPhase === 'work' ? 'BLOQUE ACTIVO · TRABAJO' : 'RECUPERACIÓN · PAUSA'}
            </span>
            <span className="text-xs font-mono text-slate-300 tabular-nums">
              Ronda {hiitRound} / {hiitTotalRounds}
            </span>
          </div>

          <div className="text-6xl sm:text-7xl font-mono font-bold tabular-nums tracking-tight text-white">
            {fmtMMSS(hiitSecondsLeft)}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleHiit}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              {hiitRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{hiitRunning ? 'Pausar HIIT' : 'Iniciar HIIT'}</span>
            </button>
            {[
              { label: 'Tabata 20/10', w: 20, r: 10, n: 8 },
              { label: '30/30 x 10', w: 30, r: 30, n: 10 },
              { label: '40/20 x 8', w: 40, r: 20, n: 8 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setHiitWorkInput(p.w);
                  setHiitRestInput(p.r);
                  setHiitRoundsInput(p.n);
                  setHiitConfig(p.w, p.r, p.n);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#182032] hover:bg-slate-700 text-[11px] font-mono cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/[0.08] text-[11px]">
            <label className="block">
              <span className="text-slate-400 block">Trabajo(s)</span>
              <input
                type="number"
                min={5}
                max={300}
                value={hiitWorkInput}
                onChange={(e) => setHiitWorkInput(Number(e.target.value) || 20)}
                className="w-full px-2 py-1 rounded bg-[#0B0E14] border border-white/10 font-mono"
              />
            </label>
            <label className="block">
              <span className="text-slate-400 block">Pausa(s)</span>
              <input
                type="number"
                min={5}
                max={180}
                value={hiitRestInput}
                onChange={(e) => setHiitRestInput(Number(e.target.value) || 10)}
                className="w-full px-2 py-1 rounded bg-[#0B0E14] border border-white/10 font-mono"
              />
            </label>
            <label className="block">
              <span className="text-slate-400 block">Rondas</span>
              <input
                type="number"
                min={1}
                max={30}
                value={hiitRoundsInput}
                onChange={(e) => setHiitRoundsInput(Number(e.target.value) || 8)}
                className="w-full px-2 py-1 rounded bg-[#0B0E14] border border-white/10 font-mono"
              />
            </label>
            <button
              type="button"
              onClick={() => setHiitConfig(hiitWorkInput, hiitRestInput, hiitRoundsInput)}
              className="self-end py-1.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-emerald-200 font-semibold cursor-pointer"
            >
              Aplicar
            </button>
          </div>
        </div>
      )}

      {/* MODE 2: EMOM */}
      {mode === 'emom' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-sky-400 font-semibold">
              EMOM · CADA MINUTO EN EL MINUTO
            </span>
            <span className="text-xs font-mono text-slate-300 tabular-nums">
              Minuto {emomCurrentMin} / {emomTotalMins}
            </span>
          </div>

          <div className="text-6xl sm:text-7xl font-mono font-bold tabular-nums tracking-tight text-white">
            {fmtMMSS(emomSecLeft)}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEmomRunning((r) => !r)}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              {emomRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{emomRunning ? 'Pausar' : 'Iniciar EMOM'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmomRunning(false);
                setEmomCurrentMin(1);
                setEmomSecLeft(60);
              }}
              className="p-2 rounded-xl bg-[#182032] hover:bg-slate-700 cursor-pointer"
              title="Reiniciar EMOM"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            {[10, 12, 15, 20].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setEmomRunning(false);
                  setEmomTotalMins(mins);
                  setEmomCurrentMin(1);
                  setEmomSecLeft(60);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono cursor-pointer ${
                  emomTotalMins === mins
                    ? 'bg-sky-600/30 border border-sky-400/50 text-sky-200'
                    : 'bg-[#182032] hover:bg-slate-700'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MODE 3: AMRAP / REGRESIVO */}
      {mode === 'amrap' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-amber-400 font-semibold">
              AMRAP · REGRESIVO CON RONDAS
            </span>
            <span className="text-xs font-mono text-emerald-300 tabular-nums">
              Rondas: {amrapRounds}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <div className="text-6xl sm:text-7xl font-mono font-bold tabular-nums tracking-tight text-white">
              {fmtMMSS(amrapSecLeft)}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAmrapRounds((r) => Math.max(0, r - 1))}
                className="px-2.5 py-2 rounded-xl bg-[#182032] hover:bg-slate-700 text-xs font-mono cursor-pointer"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => setAmrapRounds((r) => r + 1)}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                +1 Ronda
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAmrapRunning((r) => !r)}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              {amrapRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{amrapRunning ? 'Pausar' : 'Iniciar AMRAP'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAmrapRunning(false);
                setAmrapSecLeft(amrapTotalMins * 60);
                setAmrapRounds(0);
              }}
              className="p-2 rounded-xl bg-[#182032] hover:bg-slate-700 cursor-pointer"
              title="Reiniciar AMRAP"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            {[5, 10, 15, 20].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setAmrapRunning(false);
                  setAmrapTotalMins(mins);
                  setAmrapSecLeft(mins * 60);
                  setAmrapRounds(0);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono cursor-pointer ${
                  amrapTotalMins === mins
                    ? 'bg-amber-600/30 border border-amber-400/50 text-amber-200'
                    : 'bg-[#182032] hover:bg-slate-700'
                }`}
              >
                {mins} min
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MODE 4: STOPWATCH / CRONÓMETRO */}
      {mode === 'stopwatch' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-emerald-400 font-semibold">
              CRONÓMETRO PROGRESIVO · VUELTAS
            </span>
            <span className="text-xs font-mono text-slate-400">{swLaps.length} vueltas</span>
          </div>

          <div className="text-6xl sm:text-7xl font-mono font-bold tabular-nums tracking-tight text-white">
            {fmtMMSS(swSecTotal)}
            <span className="text-3xl text-slate-400">.{swDec}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSwRunning((r) => !r)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{swRunning ? 'Detener' : 'Iniciar'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const stamp = `${fmtMMSS(swSecTotal)}.${swDec}`;
                setSwLaps((prev) => [`Vuelta #${prev.length + 1} · ${stamp}`, ...prev].slice(0, 4));
              }}
              className="px-3 py-2 rounded-xl bg-[#182032] hover:bg-slate-700 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5 text-sky-400" />
              <span>Marcar Vuelta</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSwRunning(false);
                setSwTenths(0);
                setSwLaps([]);
              }}
              className="p-2 rounded-xl bg-[#182032] hover:bg-slate-700 cursor-pointer"
              title="Reiniciar"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {swLaps.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/[0.08] text-[11px] font-mono text-slate-300">
              {swLaps.map((lap) => (
                <div key={lap} className="px-2 py-1 rounded bg-[#0B0E14] border border-white/10">
                  {lap}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODE 5 & 6: CIRCUIT / BOXING ROUNDS */}
      {(mode === 'circuit' || mode === 'boxing') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-mono font-semibold ${
                intPhase === 'work' ? 'text-rose-400' : 'text-sky-400'
              }`}
            >
              {mode === 'boxing'
                ? intPhase === 'work'
                  ? 'COMBATE / ROUND ACTIVO'
                  : 'DESCANSO EN RINCÓN'
                : intPhase === 'work'
                ? 'ESTACIÓN ACTIVA'
                : 'CAMBIO DE ESTACIÓN'}
            </span>
            <span className="text-xs font-mono text-slate-300 tabular-nums">
              {mode === 'boxing' ? 'Round' : 'Estación'} {intRound} / {intTotalRounds}
            </span>
          </div>

          <div className="text-6xl sm:text-7xl font-mono font-bold tabular-nums tracking-tight text-white">
            {fmtMMSS(intSecLeft)}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIntRunning((r) => !r)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              {intRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{intRunning ? 'Pausar' : 'Iniciar'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (intPhase === 'work' && intRestSec > 0) {
                  setIntPhase('rest');
                  setIntSecLeft(intRestSec);
                } else if (intRound < intTotalRounds) {
                  setIntRound((r) => r + 1);
                  setIntPhase('work');
                  setIntSecLeft(intWorkSec);
                }
              }}
              className="px-3 py-2 rounded-xl bg-[#182032] hover:bg-slate-700 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
              title="Saltar fase"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Siguiente</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIntRunning(false);
                setIntPhase('work');
                setIntRound(1);
                setIntSecLeft(intWorkSec);
              }}
              className="p-2 rounded-xl bg-[#182032] hover:bg-slate-700 cursor-pointer"
              title="Reiniciar"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            {(mode === 'boxing'
              ? [
                  { label: '3m/1m x 4', w: 180, r: 60, n: 4 },
                  { label: '3m/1m x 12', w: 180, r: 60, n: 12 },
                  { label: '2m/45s x 6', w: 120, r: 45, n: 6 },
                ]
              : [
                  { label: '45/15 x 6', w: 45, r: 15, n: 6 },
                  { label: '50/10 x 8', w: 50, r: 10, n: 8 },
                  { label: '60/20 x 5', w: 60, r: 20, n: 5 },
                ]
            ).map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setIntRunning(false);
                  setIntWorkSec(p.w);
                  setIntRestSec(p.r);
                  setIntTotalRounds(p.n);
                  setIntPhase('work');
                  setIntRound(1);
                  setIntSecLeft(p.w);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#182032] hover:bg-slate-700 text-[11px] font-mono cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const GymTvQrAttendanceCard: React.FC<{
  institutionId: string;
  institutionCode: string;
  onOpenPortal: () => void;
}> = ({ institutionId, institutionCode, onOpenPortal }) => {
  const [todayCount, setTodayCount] = useState(0);
  const [recent, setRecent] = useState<ServerTvAttendanceItem[]>([]);

  const qrUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?qr_asistencia=1&inst=${encodeURIComponent(institutionId)}&code=${encodeURIComponent(institutionCode)}`
      : `/?qr_asistencia=1&inst=${institutionId}&code=${institutionCode}`;

  const refreshSummary = () => {
    void fetchTvAttendanceSummary(institutionId)
      .then((res) => {
        setTodayCount(res.todayCount);
        setRecent(res.recent);
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    refreshSummary();
    const onAttUpdate = () => refreshSummary();
    window.addEventListener('sportpro-tv-attendance-updated', onAttUpdate);
    window.addEventListener(ATTENDANCE_UPDATED_EVENT, onAttUpdate);
    const interval = window.setInterval(refreshSummary, 15000);
    return () => {
      window.removeEventListener('sportpro-tv-attendance-updated', onAttUpdate);
      window.removeEventListener(ATTENDANCE_UPDATED_EVENT, onAttUpdate);
      window.clearInterval(interval);
    };
  }, [institutionId]);

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#121722]/95 border border-white/[0.08] space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
            <QrCode className="w-3.5 h-3.5" />
            <span>QR DE ASISTENCIA EN SEDE</span>
          </div>
          <h3 className="text-sm font-display font-bold text-white">
            Escaneá para iniciar sesión y marcar presente
          </h3>
          <p className="text-[11px] text-slate-400 leading-snug">
            Se sincroniza al instante con tu institución y profesor asignado · Código:{' '}
            <span className="font-mono text-emerald-300 font-semibold">{institutionCode}</span>
          </p>
        </div>
        <div className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-center shrink-0">
          <span className="block text-[10px] font-mono text-emerald-300">HOY</span>
          <span className="text-lg font-mono font-bold text-white tabular-nums">{todayCount}</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="p-2.5 rounded-xl bg-white shrink-0 shadow-lg">
          <QRCodeSVG value={qrUrl} size={120} bgColor="#ffffff" fgColor="#0f172a" level="M" />
        </div>

        <div className="flex-1 w-full space-y-2">
          <button
            type="button"
            onClick={onOpenPortal}
            className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
          >
            <QrCode className="w-4 h-4" />
            <span>Abrir Pantalla de Asistencia</span>
          </button>

          <div className="space-y-1 max-h-24 overflow-y-auto">
            {recent.length === 0 ? (
              <p className="text-[11px] text-slate-400 italic">
                Aún sin check-ins registrados hoy por QR.
              </p>
            ) : (
              recent.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-white/[0.06] flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="truncate font-medium text-slate-200">
                    {item.fullName} · <span className="text-sky-400">{item.discipline}</span>
                  </span>
                  <span className="font-mono text-emerald-400 shrink-0">{item.checkInTime}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const GymTvSchedulePanel: React.FC<{ institutionId: string }> = ({ institutionId }) => {
  const [shifts, setShifts] = useState<CombinedTodayScheduleItem[]>(() =>
    getCombinedTodayScheduleSlots(institutionId)
  );
  const [adding, setAdding] = useState(false);
  const [startTime, setStartTime] = useState('19:00');
  const [endTime, setEndTime] = useState('20:00');
  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState('Funcional / Musculación');
  const [coachName, setCoachName] = useState('');

  const reload = () => {
    setShifts(getCombinedTodayScheduleSlots(institutionId));
  };

  useEffect(() => {
    reload();
    window.addEventListener(TV_SCHEDULE_UPDATED_EVENT, reload);
    window.addEventListener(ATTENDANCE_UPDATED_EVENT, reload);
    const interval = window.setInterval(reload, 30000);
    return () => {
      window.removeEventListener(TV_SCHEDULE_UPDATED_EVENT, reload);
      window.removeEventListener(ATTENDANCE_UPDATED_EVENT, reload);
      window.clearInterval(interval);
    };
  }, [institutionId]);

  const handleAddShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const prev = loadGymTvSchedule(institutionId);
    const nextSlot: GymTvScheduleSlot = {
      id: `tvsh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      startTime,
      endTime,
      title: title.trim(),
      discipline: discipline.trim() || 'Entrenamiento',
      coachName: coachName.trim() || 'Staff Sala',
      weekdays: [],
    };
    saveGymTvSchedule(institutionId, [...prev, nextSlot]);
    setTitle('');
    setCoachName('');
    setAdding(false);
  };

  const handleRemoveShift = (id: string) => {
    const prev = loadGymTvSchedule(institutionId);
    saveGymTvSchedule(
      institutionId,
      prev.filter((s) => s.id !== id)
    );
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#121722]/95 border border-white/[0.08] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-sky-400" />
          <h3 className="text-xs font-mono uppercase tracking-wider text-sky-300 font-semibold">
            Horarios de Entrenamiento y Turnos de Hoy
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="px-2.5 py-1 rounded-lg bg-[#182032] hover:bg-slate-700 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{adding ? 'Cerrar' : 'Agregar Turno'}</span>
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleAddShift}
          className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px]"
        >
          <input
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="px-2 py-1.5 rounded-lg bg-[#121722] border border-white/10 font-mono text-white"
          />
          <input
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="px-2 py-1.5 rounded-lg bg-[#121722] border border-white/10 font-mono text-white"
          />
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Turno / Clase (Ej. Cross HIIT)"
            className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/10 text-white"
          />
          <input
            type="text"
            value={coachName}
            onChange={(e) => setCoachName(e.target.value)}
            placeholder="Profesor"
            className="px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/10 text-white"
          />
          <button
            type="submit"
            className="py-1.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
          >
            Guardar
          </button>
          <input
            type="text"
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value)}
            placeholder="Disciplina"
            className="col-span-2 sm:col-span-6 px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/10 text-white"
          />
        </form>
      )}

      {shifts.length === 0 ? (
        <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/[0.06] text-xs text-slate-400 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500" />
            <span>No hay turnos cargados para hoy. Agregá uno arriba o desde Reservas / TV Config.</span>
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-44 overflow-y-auto pr-1">
          {shifts.map((sh) => (
            <div
              key={sh.id}
              className={`p-3 rounded-xl border flex flex-col justify-between gap-1.5 ${
                sh.status === 'EN CURSO'
                  ? 'bg-emerald-950/35 border-emerald-500/45'
                  : 'bg-[#0B0E14] border-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-white tabular-nums">
                  {sh.startTime} - {sh.endTime}
                </span>
                <div className="flex items-center gap-1">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                      sh.status === 'EN CURSO'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : sh.status === 'PRÓXIMO'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-slate-700/60 text-slate-400'
                    }`}
                  >
                    {sh.status}
                  </span>
                  {sh.source === 'tv_schedule' && (
                    <button
                      type="button"
                      onClick={() => handleRemoveShift(sh.id)}
                      title="Eliminar turno de pantalla TV"
                      className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs font-semibold text-white truncate">{sh.title}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate inline-flex items-center gap-1">
                  <Users className="w-3 h-3 text-sky-400 shrink-0" />
                  {sh.coachName}
                </span>
                {sh.capacityLabel && (
                  <span className="font-mono text-emerald-300 shrink-0">{sh.capacityLabel}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
