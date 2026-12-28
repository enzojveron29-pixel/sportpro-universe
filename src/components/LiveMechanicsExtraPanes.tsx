import { setCloudLocalItem } from '../lib/cloudLocalWrite';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playBoxingBellFinish, playBoxingBellStart } from '../lib/audio';

interface PaneStyleProps {
  instKey: string;
  isDark: boolean;
  subSurface: string;
  inputCls: string;
  muted: string;
}

function playTone(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq: number,
  durationSec = 0.14,
  volume = 0.22,
  type: OscillatorType = 'triangle'
) {
  try {
    if (!ctxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new Ctx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + durationSec + 0.01);
  } catch {
    // Audio playback blocked by browser policy
  }
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/* ---------------- 6. MARCADOR EN VIVO ---------------- */

interface ScoreEvent {
  id: string;
  clock: string;
  period: number;
  team: string;
  detail: string;
}

interface ScoreboardState {
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  foulsA: number;
  foulsB: number;
  period: number;
  durationMin: number;
  events: ScoreEvent[];
}

const DEFAULT_SCOREBOARD: ScoreboardState = {
  teamA: 'Local',
  teamB: 'Visitante',
  scoreA: 0,
  scoreB: 0,
  foulsA: 0,
  foulsB: 0,
  period: 1,
  durationMin: 20,
  events: [],
};

export const ScoreboardPane: React.FC<PaneStyleProps> = ({
  instKey,
  isDark,
  subSurface,
  inputCls,
  muted,
}) => {
  const storageKey = `sportpro_mech_scoreboard_${instKey}`;
  const [board, setBoard] = useState<ScoreboardState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return { ...DEFAULT_SCOREBOARD, ...(JSON.parse(raw) as Partial<ScoreboardState>) };
    } catch {
      // Ignore storage error
    }
    return DEFAULT_SCOREBOARD;
  });

  const [secondsLeft, setSecondsLeft] = useState(board.durationMin * 60);
  const [clockRunning, setClockRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(board));
    } catch {
      // Ignore quota
    }
  }, [board, storageKey]);

  useEffect(() => {
    if (!clockRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setClockRunning(false);
          if (soundEnabled) {
            playBoxingBellFinish();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [clockRunning, soundEnabled]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        void audioRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const addScore = (side: 'A' | 'B', delta: number) => {
    setBoard((prev) => {
      const nextScore = Math.max(0, (side === 'A' ? prev.scoreA : prev.scoreB) + delta);
      const teamName = side === 'A' ? prev.teamA : prev.teamB;
      const ev: ScoreEvent = {
        id: `ev_${Date.now()}_${Math.random()}`,
        clock: formatClock(secondsLeft),
        period: prev.period,
        team: teamName,
        detail: delta > 0 ? `+${delta} punto${delta > 1 ? 's' : ''}` : `Ajuste ${delta}`,
      };
      return {
        ...prev,
        scoreA: side === 'A' ? nextScore : prev.scoreA,
        scoreB: side === 'B' ? nextScore : prev.scoreB,
        events: [ev, ...prev.events].slice(0, 12),
      };
    });
    if (soundEnabled && delta > 0) {
      playTone(audioRef, side === 'A' ? 740 : 620, 0.08, 0.14);
    }
  };

  const addFoul = (side: 'A' | 'B') => {
    setBoard((prev) => {
      const teamName = side === 'A' ? prev.teamA : prev.teamB;
      const ev: ScoreEvent = {
        id: `fl_${Date.now()}_${Math.random()}`,
        clock: formatClock(secondsLeft),
        period: prev.period,
        team: teamName,
        detail: 'Falta registrada',
      };
      return {
        ...prev,
        foulsA: side === 'A' ? prev.foulsA + 1 : prev.foulsA,
        foulsB: side === 'B' ? prev.foulsB + 1 : prev.foulsB,
        events: [ev, ...prev.events].slice(0, 12),
      };
    });
  };

  const resetMatch = () => {
    setClockRunning(false);
    setSecondsLeft(board.durationMin * 60);
    setBoard((prev) => ({
      ...prev,
      scoreA: 0,
      scoreB: 0,
      foulsA: 0,
      foulsB: 0,
      period: 1,
      events: [],
    }));
  };

  return (
    <div className="space-y-4">
      {/* Match Clock Bar */}
      <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${subSurface}`}>
        <div className="flex items-center gap-4">
          <div>
            <p className={`text-[11px] ${muted}`}>Tiempo de juego</p>
            <p className="text-3xl font-mono font-bold tabular-nums leading-none mt-1">
              {formatClock(secondsLeft)}
            </p>
          </div>
          <div className={`pl-4 border-l text-xs ${isDark ? 'border-white/10' : 'border-slate-300'}`}>
            <p className={muted}>Periodo</p>
            <div className="flex items-center gap-1 mt-1">
              {[1, 2, 3, 4].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setBoard((prev) => ({ ...prev, period: p }))}
                  className={`w-7 h-7 rounded-md font-mono text-xs font-semibold cursor-pointer transition-colors ${
                    board.period === p
                      ? 'bg-rose-600 text-white'
                      : isDark
                      ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                      : 'bg-white border border-slate-300 text-slate-700'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={board.durationMin}
            aria-label="Duración del periodo"
            onChange={(e) => {
              const m = Number(e.target.value);
              setClockRunning(false);
              setBoard((prev) => ({ ...prev, durationMin: m }));
              setSecondsLeft(m * 60);
            }}
            className={`px-2.5 py-2 rounded-lg border text-xs font-mono ${inputCls}`}
          >
            {[5, 10, 12, 15, 20, 30, 45].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              setClockRunning((r) => {
                if (!r && soundEnabled) playBoxingBellStart();
                return !r;
              })
            }
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {clockRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{clockRunning ? 'Pausar' : 'Iniciar'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? 'Silenciar bocina' : 'Activar bocina'}
            className={`p-2 rounded-lg border cursor-pointer ${
              isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-amber-500" />}
          </button>
          <button
            type="button"
            onClick={resetMatch}
            title="Reiniciar partido"
            className={`p-2 rounded-lg border cursor-pointer ${
              isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Team Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(['A', 'B'] as const).map((side) => {
          const teamName = side === 'A' ? board.teamA : board.teamB;
          const score = side === 'A' ? board.scoreA : board.scoreB;
          const fouls = side === 'A' ? board.foulsA : board.foulsB;
          return (
            <div key={side} className={`p-5 rounded-xl border space-y-4 ${subSurface}`}>
              <input
                type="text"
                value={teamName}
                aria-label={`Nombre equipo ${side}`}
                onChange={(e) =>
                  setBoard((prev) =>
                    side === 'A' ? { ...prev, teamA: e.target.value } : { ...prev, teamB: e.target.value }
                  )
                }
                className={`w-full px-3 py-1.5 rounded-lg border text-sm font-semibold text-center ${inputCls}`}
              />

              <p className="text-center text-6xl font-mono font-bold tabular-nums tracking-tight py-2">
                {score}
              </p>

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => addScore(side, -1)}
                  className={`py-2 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                    isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  -1
                </button>
                {[1, 2, 3].map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    onClick={() => addScore(side, pts)}
                    className="py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-mono font-semibold cursor-pointer"
                  >
                    +{pts}
                  </button>
                ))}
              </div>

              <div
                className={`pt-3 border-t flex items-center justify-between text-xs ${
                  isDark ? 'border-white/[0.08]' : 'border-slate-200'
                }`}
              >
                <span className={muted}>
                  Faltas: <strong className="font-mono tabular-nums text-amber-500">{fouls}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => addFoul(side)}
                  className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                    isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Sumar falta
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Match Event Log */}
      {board.events.length > 0 && (
        <div className={`p-4 rounded-xl border space-y-2 ${subSurface}`}>
          <h4 className="text-xs font-semibold">Registro de Acciones</h4>
          <div className={`divide-y text-xs ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
            {board.events.map((ev) => (
              <div key={ev.id} className="py-1.5 flex items-center justify-between gap-3">
                <span>
                  <span className="font-semibold">{ev.team}</span> · {ev.detail}
                </span>
                <span className={`font-mono tabular-nums ${muted}`}>
                  P{ev.period} · {ev.clock}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 7. ESTACIONES Y CIRCUITOS ---------------- */

interface CircuitStation {
  id: string;
  name: string;
}

const DEFAULT_STATIONS: CircuitStation[] = [
  { id: 'st_1', name: 'Sentadilla con salto' },
  { id: 'st_2', name: 'Flexiones de brazo' },
  { id: 'st_3', name: 'Plancha frontal' },
  { id: 'st_4', name: 'Desplazamientos laterales' },
];

export const CircuitStationsPane: React.FC<PaneStyleProps> = ({
  instKey,
  isDark,
  subSurface,
  inputCls,
  muted,
}) => {
  const storageKey = `sportpro_mech_stations_${instKey}`;
  const [stations, setStations] = useState<CircuitStation[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as CircuitStation[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return DEFAULT_STATIONS;
  });

  const [newStation, setNewStation] = useState('');
  const [workSec, setWorkSec] = useState(40);
  const [restSec, setRestSec] = useState(20);
  const [totalRounds, setTotalRounds] = useState(3);

  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [phase, setPhase] = useState<'work' | 'rest'>('work');
  const [stationIdx, setStationIdx] = useState(0);
  const [round, setRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(workSec);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(stations));
    } catch {
      // Ignore
    }
  }, [stations, storageKey]);

  const advanceStep = useCallback(() => {
    if (stations.length === 0) return;
    if (phase === 'work' && restSec > 0) {
      setPhase('rest');
      setSecondsLeft(restSec);
      if (soundEnabled) playTone(audioRef, 520, 0.2, 0.22);
      return;
    }

    const nextStation = stationIdx + 1;
    if (nextStation < stations.length) {
      setStationIdx(nextStation);
      setPhase('work');
      setSecondsLeft(workSec);
      if (soundEnabled) playTone(audioRef, 880, 0.22, 0.25);
      return;
    }

    if (round < totalRounds) {
      setRound((r) => r + 1);
      setStationIdx(0);
      setPhase('work');
      setSecondsLeft(workSec);
      if (soundEnabled) playBoxingBellStart();
      return;
    }

    setRunning(false);
    setFinished(true);
    if (soundEnabled) playBoxingBellFinish();
  }, [phase, restSec, stationIdx, stations.length, round, totalRounds, workSec, soundEnabled]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          advanceStep();
          return 0;
        }
        if (prev <= 4 && soundEnabled) {
          playTone(audioRef, 600, 0.06, 0.12);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, advanceStep, soundEnabled]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        void audioRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const resetCircuit = () => {
    setRunning(false);
    setFinished(false);
    setPhase('work');
    setStationIdx(0);
    setRound(1);
    setSecondsLeft(workSec);
  };

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newStation.trim();
    if (!clean) return;
    setStations((prev) => [...prev, { id: `st_${Date.now()}`, name: clean }]);
    setNewStation('');
  };

  const currentStation = stations[stationIdx];
  const nextStationName =
    stationIdx + 1 < stations.length
      ? stations[stationIdx + 1].name
      : round < totalRounds
      ? `${stations[0]?.name} (Vuelta ${round + 1})`
      : 'Fin del circuito';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Live Display */}
      <div className="lg:col-span-7 space-y-4">
        <div className={`p-6 rounded-2xl border text-center space-y-4 ${subSurface}`}>
          <p className={`text-xs font-medium ${muted}`}>
            Vuelta {round} de {totalRounds} · Estación {stations.length ? stationIdx + 1 : 0} /{' '}
            {stations.length}
          </p>

          <div>
            <p
              className={`text-sm font-semibold ${
                finished ? 'text-emerald-500' : phase === 'work' ? 'text-rose-500' : 'text-sky-500'
              }`}
            >
              {finished
                ? 'Circuito completado'
                : phase === 'work'
                ? 'En trabajo'
                : 'Transición / Pausa'}
            </p>
            <h3 className="font-display text-2xl font-bold mt-1 truncate">
              {currentStation?.name || 'Agrega una estación'}
            </h3>
          </div>

          <p className="text-6xl font-mono font-bold tabular-nums">{formatClock(secondsLeft)}</p>

          <p className={`text-xs ${muted}`}>
            Siguiente: <span className="font-medium">{nextStationName}</span>
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              disabled={stations.length === 0}
              onClick={() => {
                if (finished) resetCircuit();
                if (!running && soundEnabled) playBoxingBellStart();
                setRunning((r) => !r);
              }}
              className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{running ? 'Pausar' : finished ? 'Reiniciar' : 'Iniciar circuito'}</span>
            </button>
            <button
              type="button"
              disabled={stations.length === 0 || finished}
              onClick={advanceStep}
              title="Saltar estación"
              className={`px-3 py-2.5 rounded-lg border text-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 ${
                isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
              }`}
            >
              <SkipForward className="w-4 h-4" />
              <span>Siguiente</span>
            </button>
            <button
              type="button"
              onClick={resetCircuit}
              title="Reiniciar"
              className={`p-2.5 rounded-lg border cursor-pointer ${
                isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Silenciar alertas' : 'Activar alertas'}
              className={`p-2.5 rounded-lg border cursor-pointer ${
                isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-amber-500" />}
            </button>
          </div>
        </div>

        {/* Config Row */}
        <div className={`p-4 rounded-xl border grid grid-cols-3 gap-3 text-xs ${subSurface}`}>
          <label className="space-y-1">
            <span className={muted}>Trabajo (s)</span>
            <input
              type="number"
              min={5}
              max={600}
              value={workSec}
              onChange={(e) => {
                const v = Math.max(5, Number(e.target.value));
                setWorkSec(v);
                if (!running && phase === 'work') setSecondsLeft(v);
              }}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className={muted}>Transición (s)</span>
            <input
              type="number"
              min={0}
              max={300}
              value={restSec}
              onChange={(e) => setRestSec(Math.max(0, Number(e.target.value)))}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className={muted}>Vueltas</span>
            <input
              type="number"
              min={1}
              max={20}
              value={totalRounds}
              onChange={(e) => setTotalRounds(Math.max(1, Number(e.target.value)))}
              className={`w-full px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
            />
          </label>
        </div>
      </div>

      {/* Station Editor */}
      <div className={`lg:col-span-5 p-4 rounded-xl border space-y-3 ${subSurface}`}>
        <h4 className="text-sm font-semibold">Estaciones ({stations.length})</h4>
        <form onSubmit={handleAddStation} className="flex gap-2">
          <input
            type="text"
            value={newStation}
            onChange={(e) => setNewStation(e.target.value)}
            placeholder="Nombre de la estación"
            className={`flex-1 min-w-0 px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
          <button
            type="submit"
            aria-label="Agregar estación"
            className="p-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        <div className={`divide-y text-xs ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
          {stations.map((st, idx) => {
            const active = idx === stationIdx && !finished;
            return (
              <div key={st.id} className="py-2 flex items-center justify-between gap-2">
                <span className={`truncate ${active ? 'font-semibold text-rose-500' : ''}`}>
                  <span className={`font-mono mr-2 ${muted}`}>{idx + 1}.</span>
                  {st.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStations((prev) => prev.filter((item) => item.id !== st.id));
                    if (stationIdx >= stations.length - 1) setStationIdx(0);
                  }}
                  aria-label={`Quitar ${st.name}`}
                  className={`p-1 rounded hover:text-rose-500 cursor-pointer ${muted}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 8. RESPIRACIÓN Y RECUPERACIÓN ---------------- */

interface BreathProtocol {
  id: string;
  name: string;
  description: string;
  phases: Array<{ label: string; seconds: number; scale: number }>;
}

const BREATH_PROTOCOLS: BreathProtocol[] = [
  {
    id: 'box',
    name: 'Box Breathing (4-4-4-4)',
    description: 'Enfoque mental y regulación previa a competencia.',
    phases: [
      { label: 'Inhala', seconds: 4, scale: 1.28 },
      { label: 'Sostén', seconds: 4, scale: 1.28 },
      { label: 'Exhala', seconds: 4, scale: 0.78 },
      { label: 'Pausa', seconds: 4, scale: 0.78 },
    ],
  },
  {
    id: 'coherent',
    name: 'Coherencia Cardíaca (5-5)',
    description: 'Vuelta a la calma rápida después de cargas intensas.',
    phases: [
      { label: 'Inhala', seconds: 5, scale: 1.28 },
      { label: 'Exhala', seconds: 5, scale: 0.78 },
    ],
  },
  {
    id: 'relax',
    name: 'Relajación (4-7-8)',
    description: 'Descarga del sistema nervioso y mejora del descanso.',
    phases: [
      { label: 'Inhala', seconds: 4, scale: 1.28 },
      { label: 'Sostén', seconds: 7, scale: 1.28 },
      { label: 'Exhala', seconds: 8, scale: 0.78 },
    ],
  },
  {
    id: 'recovery',
    name: 'Recuperación Rápida (4-6)',
    description: 'Exhalación prolongada entre series de alta intensidad.',
    phases: [
      { label: 'Inhala', seconds: 4, scale: 1.28 },
      { label: 'Exhala', seconds: 6, scale: 0.78 },
    ],
  },
];

export const BreathingPacerPane: React.FC<PaneStyleProps> = ({ isDark, subSurface, muted }) => {
  const [protocolId, setProtocolId] = useState<string>(BREATH_PROTOCOLS[0].id);
  const protocol = useMemo(
    () => BREATH_PROTOCOLS.find((p) => p.id === protocolId) ?? BREATH_PROTOCOLS[0],
    [protocolId]
  );

  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(protocol.phases[0].seconds);
  const [cycles, setCycles] = useState(0);

  const currentPhase = protocol.phases[phaseIdx] ?? protocol.phases[0];

  useEffect(() => {
    setRunning(false);
    setPhaseIdx(0);
    setSecondsLeft(protocol.phases[0].seconds);
    setCycles(0);
  }, [protocol]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPhaseIdx((curr) => {
            const next = (curr + 1) % protocol.phases.length;
            if (next === 0) setCycles((c) => c + 1);
            setSecondsLeft(protocol.phases[next].seconds);
            return next;
          });
          return prev;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, protocol]);

  const activeScale = running ? currentPhase.scale : 1;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
      <div className="md:col-span-5 space-y-2">
        {BREATH_PROTOCOLS.map((p) => {
          const active = p.id === protocolId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setProtocolId(p.id)}
              className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? 'border-rose-500 bg-rose-500/10'
                  : isDark
                  ? 'bg-[#151C2A] border-white/[0.08] hover:bg-white/[0.04]'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <p className="text-sm font-semibold">{p.name}</p>
              <p className={`text-xs mt-0.5 ${muted}`}>{p.description}</p>
            </button>
          );
        })}
      </div>

      <div className={`md:col-span-7 p-8 rounded-2xl border flex flex-col items-center justify-center gap-6 ${subSurface}`}>
        <div className="h-44 flex items-center justify-center">
          <div
            style={{
              transform: `scale(${activeScale})`,
              transition: `transform ${running ? currentPhase.seconds : 0.4}s ease-in-out`,
            }}
            className={`w-32 h-32 rounded-full border-2 flex flex-col items-center justify-center ${
              running
                ? 'border-emerald-500 bg-emerald-500/10'
                : isDark
                ? 'border-white/20 bg-white/[0.03]'
                : 'border-slate-300 bg-white'
            }`}
          >
            <span className="text-sm font-semibold">
              {running ? currentPhase.label : 'Listo'}
            </span>
            <span className="text-2xl font-mono font-bold tabular-nums mt-0.5">{secondsLeft}s</span>
          </div>
        </div>

        <p className={`text-xs font-mono tabular-nums ${muted}`}>
          Ciclos completados: <strong className="text-slate-900 dark:text-white">{cycles}</strong>
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="px-6 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'Pausar guía' : 'Comenzar'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setPhaseIdx(0);
              setSecondsLeft(protocol.phases[0].seconds);
              setCycles(0);
            }}
            className={`p-2.5 rounded-lg border cursor-pointer ${
              isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
            }`}
            title="Reiniciar"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 9. CALCULADORA DE RITMOS Y PARCIALES ---------------- */

const RACE_DISTANCES = [
  { label: '400 m', km: 0.4, splitStepKm: 0.1 },
  { label: '1 km', km: 1, splitStepKm: 0.2 },
  { label: '5 km', km: 5, splitStepKm: 1 },
  { label: '10 km', km: 10, splitStepKm: 1 },
  { label: '21,1 km', km: 21.0975, splitStepKm: 5 },
  { label: '42,2 km', km: 42.195, splitStepKm: 5 },
];

export const PaceCalculatorPane: React.FC<PaneStyleProps> = ({
  isDark,
  subSurface,
  inputCls,
  muted,
}) => {
  const [speedKmh, setSpeedKmh] = useState(12.0);
  const [distanceKm, setDistanceKm] = useState(5);
  const [copied, setCopied] = useState(false);

  const safeSpeed = Math.max(2, Math.min(40, speedKmh || 2));
  const paceTotalSec = 3600 / safeSpeed;
  const paceMin = Math.floor(paceTotalSec / 60);
  const paceSec = Math.round(paceTotalSec % 60);
  const paceDisplay =
    paceSec === 60
      ? `${paceMin + 1}:00`
      : `${paceMin}:${String(paceSec).padStart(2, '0')}`;

  const totalFinishSec = distanceKm * paceTotalSec;
  const splitRows = useMemo(() => {
    const preset = RACE_DISTANCES.find((d) => Math.abs(d.km - distanceKm) < 0.01);
    const step = preset ? preset.splitStepKm : distanceKm <= 1.5 ? 0.2 : distanceKm <= 12 ? 1 : 5;
    const rows: Array<{ mark: string; time: string }> = [];
    let current = step;
    while (current < distanceKm - 0.001) {
      const label = current < 1 ? `${Math.round(current * 1000)} m` : `${current.toFixed(current % 1 === 0 ? 0 : 1)} km`;
      rows.push({ mark: label, time: formatClock(current * paceTotalSec) });
      current += step;
    }
    rows.push({
      mark: distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(distanceKm % 1 === 0 ? 0 : 2)} km`,
      time: formatClock(totalFinishSec),
    });
    return rows.slice(0, 12);
  }, [distanceKm, paceTotalSec, totalFinishSec]);

  const handleCopySplits = () => {
    const text = `Ritmo ${paceDisplay} min/km (${safeSpeed.toFixed(1)} km/h)\n` + splitRows.map((r) => `${r.mark}: ${r.time}`).join('\n');
    try {
      navigator.clipboard?.writeText(text);
    } catch {
      // Ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className={`lg:col-span-5 p-4 rounded-xl border space-y-4 ${subSurface}`}>
        <div>
          <h3 className="text-sm font-semibold">Velocidad y Distancia</h3>
          <p className={`text-xs mt-0.5 ${muted}`}>Calcula tu ritmo objetivo y los pasos intermedios.</p>
        </div>

        <label className="block space-y-1.5 text-xs">
          <span className={muted}>Velocidad (km/h)</span>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={4}
              max={25}
              step={0.5}
              value={safeSpeed}
              onChange={(e) => setSpeedKmh(Number(e.target.value))}
              className="flex-1 accent-rose-600 cursor-pointer"
            />
            <input
              type="number"
              min={2}
              max={40}
              step={0.1}
              value={speedKmh}
              onChange={(e) => setSpeedKmh(Number(e.target.value))}
              className={`w-20 px-2.5 py-1.5 rounded-lg border font-mono text-right ${inputCls}`}
            />
          </div>
        </label>

        <div className="space-y-1.5 text-xs">
          <span className={muted}>Distancias rápidas</span>
          <div className="flex flex-wrap gap-1.5">
            {RACE_DISTANCES.map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => setDistanceKm(d.km)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  Math.abs(distanceKm - d.km) < 0.01
                    ? 'border-rose-500 text-rose-500'
                    : isDark
                    ? 'border-white/[0.1] hover:bg-white/5'
                    : 'border-slate-300 hover:bg-slate-100'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className={`pt-3 border-t grid grid-cols-2 gap-3 text-xs ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
          <div>
            <p className={muted}>Ritmo por km</p>
            <p className="text-2xl font-mono font-bold tabular-nums mt-0.5 text-rose-500">
              {paceDisplay}
            </p>
          </div>
          <div>
            <p className={muted}>Tiempo estimado</p>
            <p className="text-2xl font-mono font-bold tabular-nums mt-0.5">
              {formatClock(totalFinishSec)}
            </p>
          </div>
        </div>
      </div>

      <div className={`lg:col-span-7 p-4 rounded-xl border space-y-3 ${subSurface}`}>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">Tabla de Parciales</h4>
          <button
            type="button"
            onClick={handleCopySplits}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>

        <table className="w-full text-xs">
          <thead className={muted}>
            <tr>
              <th className="py-1.5 text-left font-medium">Marca</th>
              <th className="py-1.5 text-right font-medium">Tiempo acumulado</th>
              <th className="py-1.5 text-right font-medium">Velocidad</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
            {splitRows.map((row) => (
              <tr key={row.mark}>
                <td className="py-2 font-medium">{row.mark}</td>
                <td className="py-2 text-right font-mono font-semibold tabular-nums">{row.time}</td>
                <td className={`py-2 text-right font-mono tabular-nums ${muted}`}>
                  {safeSpeed.toFixed(1)} km/h
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
