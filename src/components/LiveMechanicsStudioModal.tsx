import { setCloudLocalItem } from '../lib/cloudLocalWrite';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Dices,
  Gauge,
  Plus,
  RotateCcw,
  Shuffle,
  Timer,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { useSportPro } from '../context/SportProContext';
import {
  BreathingPacerPane,
  CircuitStationsPane,
  PaceCalculatorPane,
  ScoreboardPane,
} from './LiveMechanicsExtraPanes';
import { playBoxingBellStart } from '../lib/audio';

export const OPEN_MECHANICS_EVENT = 'sportpro-open-mechanics';

export type MechanicsTab =
  | 'equipos'
  | 'marcador'
  | 'circuitos'
  | 'reaccion'
  | 'metronomo'
  | 'respiracion'
  | 'ritmos'
  | 'sorteo'
  | 'carga';

export function openLiveMechanicsModal(tab?: MechanicsTab) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_MECHANICS_EVENT, { detail: { tab } }));
}

interface RosterPlayer {
  id: string;
  name: string;
  level: number;
}

interface ReactionAttempt {
  id: string;
  ms: number;
  at: string;
}

interface WorkloadEntry {
  id: string;
  date: string;
  label: string;
  rpe: number;
  minutes: number;
  load: number;
}

interface CoinDrawHistory {
  id: string;
  kind: 'Moneda' | 'Dado' | 'Número' | 'Lista';
  result: string;
  at: string;
}

const DEFAULT_PLAYERS: RosterPlayer[] = [
  { id: 'pl_1', name: 'Valentín Pérez', level: 4 },
  { id: 'pl_2', name: 'Camila Rojas', level: 5 },
  { id: 'pl_3', name: 'Mateo Díaz', level: 3 },
  { id: 'pl_4', name: 'Sofía Castro', level: 4 },
  { id: 'pl_5', name: 'Lucas Torres', level: 5 },
  { id: 'pl_6', name: 'Julieta Navarro', level: 3 },
  { id: 'pl_7', name: 'Tomás Herrera', level: 4 },
  { id: 'pl_8', name: 'Martina Gómez', level: 3 },
];

const METRONOME_PRESETS = [
  { label: 'Fuerza · 60', bpm: 60, beats: 4 },
  { label: 'RCP · 110', bpm: 110, beats: 4 },
  { label: 'Pliometría · 120', bpm: 120, beats: 4 },
  { label: 'Trote · 160', bpm: 160, beats: 2 },
  { label: 'Carrera · 180', bpm: 180, beats: 2 },
];

function nowTimeLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const LiveMechanicsStudioModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<MechanicsTab>('equipos');

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ tab?: MechanicsTab }>).detail;
      if (detail?.tab) setActiveTab(detail.tab);
      setOpen(true);
    };
    window.addEventListener(OPEN_MECHANICS_EVENT, handler);
    return () => window.removeEventListener(OPEN_MECHANICS_EVENT, handler);
  }, []);

  if (!open) return null;

  return (
    <LiveMechanicsStudioInner
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      onClose={() => setOpen(false)}
    />
  );
};

const LiveMechanicsStudioInner: React.FC<{
  activeTab: MechanicsTab;
  setActiveTab: (tab: MechanicsTab) => void;
  onClose: () => void;
}> = ({ activeTab, setActiveTab, onClose }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const instKey = activeInstitution?.id || 'global';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const panelBg = isDark
    ? 'bg-[#0F141E] border-white/[0.10] text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const subSurface = isDark
    ? 'bg-[#151C2A] border-white/[0.08]'
    : 'bg-slate-50 border-slate-200/90';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.12] text-slate-100 placeholder:text-slate-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400';
  const muted = isDark ? 'text-slate-400' : 'text-slate-500';

  const tabs: Array<{ id: MechanicsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'equipos', label: 'Equipos', icon: Shuffle },
    { id: 'marcador', label: 'Marcador', icon: Trophy },
    { id: 'circuitos', label: 'Circuitos', icon: Timer },
    { id: 'reaccion', label: 'Reflejos', icon: Zap },
    { id: 'metronomo', label: 'Metrónomo', icon: Activity },
    { id: 'respiracion', label: 'Respiración', icon: Wind },
    { id: 'ritmos', label: 'Ritmos', icon: Gauge },
    { id: 'sorteo', label: 'Sorteos', icon: Dices },
    { id: 'carga', label: 'ACWR', icon: Gauge },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Centro de Mecánicas en Vivo"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-4xl max-h-[90vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${panelBg}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-4 ${
            isDark ? 'border-white/[0.08]' : 'border-slate-200'
          }`}
        >
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-tight truncate">
              Mecánicas de Campo y Dinámica
            </h2>
            <p className={`text-xs mt-0.5 truncate ${muted}`}>
              {activeInstitution.name} · Herramientas interactivas para entrenamiento y competencia
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mecánicas"
            className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
              isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div
          className={`px-5 pt-3 pb-2 border-b overflow-x-auto ${
            isDark ? 'border-white/[0.08]' : 'border-slate-200'
          }`}
        >
          <div
            className={`inline-flex items-center gap-1 p-1 rounded-lg border text-xs ${
              isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? isDark
                        ? 'bg-[#1D2638] text-white'
                        : 'bg-white text-slate-900 shadow-xs'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'equipos' && (
            <TeamBuilderPane
              instKey={instKey}
              isDark={isDark}
              subSurface={subSurface}
              inputCls={inputCls}
              muted={muted}
            />
          )}
          {activeTab === 'marcador' && (
            <ScoreboardPane
              instKey={instKey}
              isDark={isDark}
              subSurface={subSurface}
              inputCls={inputCls}
              muted={muted}
            />
          )}
          {activeTab === 'circuitos' && (
            <CircuitStationsPane
              instKey={instKey}
              isDark={isDark}
              subSurface={subSurface}
              inputCls={inputCls}
              muted={muted}
            />
          )}
          {activeTab === 'reaccion' && (
            <ReactionTestPane
              instKey={instKey}
              isDark={isDark}
              subSurface={subSurface}
              muted={muted}
            />
          )}
          {activeTab === 'metronomo' && (
            <MetronomePane
              isDark={isDark}
              subSurface={subSurface}
              inputCls={inputCls}
              muted={muted}
            />
          )}
          {activeTab === 'respiracion' && (
            <BreathingPacerPane
              instKey={instKey}
              isDark={isDark}
              subSurface={subSurface}
              inputCls={inputCls}
              muted={muted}
            />
          )}
          {activeTab === 'ritmos' && (
            <PaceCalculatorPane
              instKey={instKey}
              isDark={isDark}
              subSurface={subSurface}
              inputCls={inputCls}
              muted={muted}
            />
          )}
          {activeTab === 'sorteo' && (
            <DrawsPane
              isDark={isDark}
              subSurface={subSurface}
              inputCls={inputCls}
              muted={muted}
            />
          )}
          {activeTab === 'carga' && (
            <WorkloadAcwrPane
              instKey={instKey}
              isDark={isDark}
              subSurface={subSurface}
              inputCls={inputCls}
              muted={muted}
            />
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 1. GENERADOR DE EQUIPOS ---------------- */

const TeamBuilderPane: React.FC<{
  instKey: string;
  isDark: boolean;
  subSurface: string;
  inputCls: string;
  muted: string;
}> = ({ instKey, isDark, subSurface, inputCls, muted }) => {
  const storageKey = `sportpro_mech_roster_${instKey}`;
  const [players, setPlayers] = useState<RosterPlayer[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as RosterPlayer[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_PLAYERS;
  });

  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState(3);
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [teamCount, setTeamCount] = useState(2);
  const [balanceMode, setBalanceMode] = useState<'balanced' | 'random'>('balanced');
  const [teams, setTeams] = useState<RosterPlayer[][]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(players));
    } catch {
      // Ignore quota
    }
  }, [players, storageKey]);

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    setPlayers((prev) => [...prev, { id: `pl_${Date.now()}`, name: clean, level: newLevel }]);
    setNewName('');
  };

  const handleBulkImport = () => {
    const names = bulkText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    const added = names.map((name, idx) => ({
      id: `pl_${Date.now()}_${idx}`,
      name,
      level: 3,
    }));
    setPlayers((prev) => [...prev, ...added]);
    setBulkText('');
    setShowBulk(false);
  };

  const generateTeams = () => {
    if (players.length === 0) return;
    const safeCount = Math.max(2, Math.min(teamCount, Math.max(2, players.length)));
    const buckets: RosterPlayer[][] = Array.from({ length: safeCount }, () => []);

    if (balanceMode === 'random') {
      const shuffled = [...players].sort(() => Math.random() - 0.5);
      shuffled.forEach((p, idx) => {
        buckets[idx % safeCount].push(p);
      });
    } else {
      // Snake draft by level with tie-break shuffle for fresh matchups each press
      const sorted = [...players]
        .map((p) => ({ p, jitter: Math.random() }))
        .sort((a, b) => (b.p.level !== a.p.level ? b.p.level - a.p.level : b.jitter - a.jitter))
        .map((x) => x.p);

      const totals = Array.from({ length: safeCount }, () => 0);
      for (const p of sorted) {
        let bestIdx = 0;
        for (let i = 1; i < safeCount; i++) {
          const betterBySize = buckets[i].length < buckets[bestIdx].length;
          const sameSizeLowerScore =
            buckets[i].length === buckets[bestIdx].length && totals[i] < totals[bestIdx];
          if (betterBySize || sameSizeLowerScore) bestIdx = i;
        }
        buckets[bestIdx].push(p);
        totals[bestIdx] += p.level;
      }
    }

    setTeams(buckets);
  };

  const handleCopyTeams = () => {
    if (teams.length === 0) return;
    const text = teams
      .map((team, i) => {
        const sum = team.reduce((a, p) => a + p.level, 0);
        return `Equipo ${i + 1} (Nivel ${sum}): ${team.map((p) => p.name).join(', ')}`;
      })
      .join('\n');
    try {
      navigator.clipboard?.writeText(text);
    } catch {
      // Ignore clipboard error
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Roster Controls */}
      <div className="lg:col-span-5 space-y-4">
        <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Lista de Participantes ({players.length})</h3>
            <button
              type="button"
              onClick={() => setShowBulk((v) => !v)}
              className="text-xs font-medium text-rose-500 hover:underline cursor-pointer"
            >
              {showBulk ? 'Carga simple' : 'Pegar lista'}
            </button>
          </div>

          {showBulk ? (
            <div className="space-y-2">
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="Un nombre por línea o separados por comas..."
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
              />
              <button
                type="button"
                onClick={handleBulkImport}
                className="w-full py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                Agregar nombres a la lista
              </button>
            </div>
          ) : (
            <form onSubmit={handleAddPlayer} className="flex items-center gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nombre del jugador"
                className={`flex-1 min-w-0 px-3 py-2 rounded-lg border text-xs ${inputCls}`}
              />
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(Number(e.target.value))}
                aria-label="Nivel"
                className={`px-2 py-2 rounded-lg border text-xs font-mono ${inputCls}`}
              >
                {[1, 2, 3, 4, 5].map((lv) => (
                  <option key={lv} value={lv}>
                    N{lv}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                aria-label="Agregar jugador"
                className="p-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          )}

          <div
            className={`max-h-56 overflow-y-auto divide-y ${
              isDark ? 'divide-white/[0.06]' : 'divide-slate-200'
            }`}
          >
            {players.length === 0 ? (
              <p className={`py-4 text-center text-xs ${muted}`}>Sin participantes cargados.</p>
            ) : (
              players.map((p) => (
                <div key={p.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium">{p.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={p.level}
                      onChange={(e) => {
                        const lv = Number(e.target.value);
                        setPlayers((prev) =>
                          prev.map((item) => (item.id === p.id ? { ...item, level: lv } : item))
                        );
                      }}
                      aria-label={`Nivel de ${p.name}`}
                      className={`px-1.5 py-0.5 rounded border text-[11px] font-mono tabular-nums ${inputCls}`}
                    >
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <option key={lv} value={lv}>
                          N{lv}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPlayers((prev) => prev.filter((item) => item.id !== p.id))}
                      aria-label={`Quitar ${p.name}`}
                      className={`p-1 rounded hover:text-rose-500 cursor-pointer ${muted}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Options */}
        <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className={muted}>Cantidad de equipos</span>
              <select
                value={teamCount}
                onChange={(e) => setTeamCount(Number(e.target.value))}
                className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} equipos
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className={muted}>Criterio</span>
              <select
                value={balanceMode}
                onChange={(e) => setBalanceMode(e.target.value as 'balanced' | 'random')}
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              >
                <option value="balanced">Equilibrado por nivel</option>
                <option value="random">Totalmente aleatorio</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            disabled={players.length < 2}
            onClick={generateTeams}
            className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Shuffle className="w-4 h-4" />
            <span>{teams.length > 0 ? 'Volver a sortear' : 'Generar equipos'}</span>
          </button>
        </div>
      </div>

      {/* Right: Generated Teams */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Resultado del Sorteo</h3>
            <p className={`text-xs ${muted}`}>
              {teams.length > 0
                ? `${teams.length} equipos · ${
                    balanceMode === 'balanced' ? 'Nivel parejo automático' : 'Distribución al azar'
                  }`
                : 'Configura la lista y presiona generar equipos.'}
            </p>
          </div>
          {teams.length > 0 && (
            <button
              type="button"
              onClick={handleCopyTeams}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          )}
        </div>

        {teams.length === 0 ? (
          <div className={`p-10 rounded-xl border border-dashed text-center space-y-2 ${subSurface}`}>
            <Shuffle className={`w-7 h-7 mx-auto ${muted}`} />
            <p className="text-sm font-medium">Aún no se han formado equipos</p>
            <p className={`text-xs ${muted}`}>
              Ajusta los niveles (N1–N5) si deseas partidos más parejos o pega la lista de asistencia del día.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {teams.map((team, idx) => {
              const totalLevel = team.reduce((acc, p) => acc + p.level, 0);
              const avgLevel = team.length ? (totalLevel / team.length).toFixed(1) : '0.0';
              return (
                <div key={idx} className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
                  <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-white/[0.07]">
                    <h4 className="font-semibold text-sm">Equipo {idx + 1}</h4>
                    <span className={`text-xs font-mono tabular-nums ${muted}`}>
                      {team.length} jug · Prom {avgLevel}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {team.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">{p.name}</span>
                        <span className={`font-mono tabular-nums ${muted}`}>N{p.level}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- 2. TEST DE REACCIÓN ---------------- */

const ReactionTestPane: React.FC<{
  instKey: string;
  isDark: boolean;
  subSurface: string;
  muted: string;
}> = ({ instKey, isDark, subSurface, muted }) => {
  const storageKey = `sportpro_mech_reaction_${instKey}`;
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'ready' | 'result' | 'early'>('idle');
  const [currentMs, setCurrentMs] = useState<number | null>(null);
  const [attempts, setAttempts] = useState<ReactionAttempt[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return JSON.parse(raw) as ReactionAttempt[];
    } catch {
      // Ignore
    }
    return [];
  });

  const timerRef = useRef<number | null>(null);
  const goTimeRef = useRef<number>(0);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(attempts));
    } catch {
      // Ignore
    }
  }, [attempts, storageKey]);

  const startRound = useCallback(() => {
    clearTimer();
    setPhase('waiting');
    const delayMs = 1500 + Math.floor(Math.random() * 2600);
    timerRef.current = window.setTimeout(() => {
      goTimeRef.current = performance.now();
      setPhase('ready');
    }, delayMs);
  }, []);

  const handlePadPress = () => {
    if (phase === 'idle' || phase === 'result' || phase === 'early') {
      startRound();
      return;
    }
    if (phase === 'waiting') {
      clearTimer();
      setPhase('early');
      return;
    }
    if (phase === 'ready') {
      const elapsed = Math.max(1, Math.round(performance.now() - goTimeRef.current));
      setCurrentMs(elapsed);
      setPhase('result');
      setAttempts((prev) => [{ id: `rx_${Date.now()}`, ms: elapsed, at: nowTimeLabel() }, ...prev].slice(0, 8));
    }
  };

  const bestMs = useMemo(
    () => (attempts.length > 0 ? Math.min(...attempts.map((a) => a.ms)) : null),
    [attempts]
  );
  const avgMs = useMemo(
    () =>
      attempts.length > 0
        ? Math.round(attempts.reduce((acc, a) => acc + a.ms, 0) / attempts.length)
        : null,
    [attempts]
  );

  const padStyle =
    phase === 'ready'
      ? 'bg-emerald-600 text-white border-emerald-500'
      : phase === 'waiting'
      ? 'bg-amber-600 text-white border-amber-500'
      : phase === 'early'
      ? 'bg-rose-700 text-white border-rose-500'
      : isDark
      ? 'bg-[#151C2A] text-slate-100 border-white/[0.12] hover:bg-[#1B2435]'
      : 'bg-slate-100 text-slate-900 border-slate-300 hover:bg-slate-200/70';

  const padTitle =
    phase === 'idle'
      ? 'Presiona para comenzar'
      : phase === 'waiting'
      ? 'Espera el cambio a verde...'
      : phase === 'ready'
      ? 'Toca ahora'
      : phase === 'early'
      ? 'Salida en falso'
      : `${currentMs} ms`;

  const padSub =
    phase === 'idle'
      ? 'Mide el tiempo de reacción visual con precisión de milisegundos.'
      : phase === 'waiting'
      ? 'No presiones antes de tiempo.'
      : phase === 'ready'
      ? 'Registra tu reflejo.'
      : phase === 'early'
      ? 'Toca para reintentar esta serie.'
      : 'Toca para realizar otro intento.';

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={handlePadPress}
        className={`w-full min-h-[220px] rounded-2xl border-2 p-8 flex flex-col items-center justify-center text-center transition-colors duration-150 cursor-pointer select-none ${padStyle}`}
      >
        <Zap className="w-8 h-8 mb-3 opacity-90" />
        <p className="font-display text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight">
          {padTitle}
        </p>
        <p className="text-sm mt-2 opacity-90">{padSub}</p>
      </button>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className={`md:col-span-5 p-4 rounded-xl border space-y-3 ${subSurface}`}>
          <h3 className="text-sm font-semibold">Resumen de la Sesión</h3>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <p className={muted}>Mejor</p>
              <p className="text-lg font-mono font-bold tabular-nums mt-0.5 text-emerald-500">
                {bestMs !== null ? `${bestMs} ms` : '—'}
              </p>
            </div>
            <div>
              <p className={muted}>Promedio</p>
              <p className="text-lg font-mono font-bold tabular-nums mt-0.5">
                {avgMs !== null ? `${avgMs} ms` : '—'}
              </p>
            </div>
            <div>
              <p className={muted}>Intentos</p>
              <p className="text-lg font-mono font-bold tabular-nums mt-0.5">{attempts.length}</p>
            </div>
          </div>
          {attempts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setAttempts([]);
                setCurrentMs(null);
                setPhase('idle');
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar registros</span>
            </button>
          )}
        </div>

        <div className={`md:col-span-7 p-4 rounded-xl border space-y-2 ${subSurface}`}>
          <h3 className="text-sm font-semibold">Últimos Registros</h3>
          {attempts.length === 0 ? (
            <p className={`text-xs py-3 ${muted}`}>Realiza tu primer intento para ver la curva de reflejos.</p>
          ) : (
            <table className="w-full text-xs">
              <thead className={muted}>
                <tr>
                  <th className="py-1.5 text-left font-medium">Hora</th>
                  <th className="py-1.5 text-right font-medium">Tiempo</th>
                  <th className="py-1.5 text-right font-medium">Referencia</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className={`py-2 font-mono tabular-nums ${muted}`}>{a.at}</td>
                    <td className="py-2 text-right font-mono font-semibold tabular-nums">{a.ms} ms</td>
                    <td className="py-2 text-right">
                      {a.ms < 220
                        ? 'Sobresaliente'
                        : a.ms < 270
                        ? 'Muy rápido'
                        : a.ms < 340
                        ? 'Normal'
                        : 'En mejora'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. METRÓNOMO Y CADENCIA ---------------- */

const MetronomePane: React.FC<{
  isDark: boolean;
  subSurface: string;
  inputCls: string;
  muted: string;
}> = ({ isDark, subSurface, inputCls, muted }) => {
  const [bpm, setBpm] = useState(120);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [running, setRunning] = useState(false);
  const [mutedAudio, setMutedAudio] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(-1);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);
  const beatRef = useRef(0);
  const tapTimesRef = useRef<number[]>([]);

  const playClick = useCallback(
    (accent: boolean) => {
      if (mutedAudio) return;
      try {
        if (!audioCtxRef.current) {
          const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new Ctx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(accent ? 1040 : 660, ctx.currentTime);
        gain.gain.setValueAtTime(accent ? 0.28 : 0.16, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.065);
      } catch {
        // Ignore audio context block
      }
    },
    [mutedAudio]
  );

  useEffect(() => {
    if (!running) {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setCurrentBeat(-1);
      return;
    }

    const periodMs = Math.max(250, Math.round(60000 / Math.max(30, Math.min(240, bpm))));
    beatRef.current = 0;
    setCurrentBeat(0);
    playClick(true);

    intervalRef.current = window.setInterval(() => {
      beatRef.current = (beatRef.current + 1) % beatsPerBar;
      setCurrentBeat(beatRef.current);
      playClick(beatRef.current === 0);
    }, periodMs);

    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [running, bpm, beatsPerBar, playClick]);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = [...tapTimesRef.current, now].filter((t) => now - t < 3500).slice(-5);
    tapTimesRef.current = recent;
    if (recent.length >= 2) {
      const diffs = recent.slice(1).map((t, i) => t - recent[i]);
      const avgDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const computed = Math.round(60000 / avgDiff);
      setBpm(Math.max(30, Math.min(240, computed)));
    }
  };

  return (
    <div className="space-y-5">
      <div className={`p-6 rounded-2xl border text-center space-y-5 ${subSurface}`}>
        <div>
          <p className={`text-xs ${muted}`}>Frecuencia de cadencia</p>
          <p className="text-5xl font-mono font-bold tabular-nums mt-1">
            {bpm} <span className={`text-base font-normal ${muted}`}>BPM</span>
          </p>
        </div>

        {/* Visual Beat Indicator */}
        <div className="flex items-center justify-center gap-3">
          {Array.from({ length: beatsPerBar }, (_, idx) => {
            const active = currentBeat === idx;
            const isFirst = idx === 0;
            return (
              <div
                key={idx}
                className={`w-12 h-12 rounded-xl border flex items-center justify-center font-mono text-sm font-bold transition-transform duration-100 ${
                  active
                    ? isFirst
                      ? 'bg-rose-600 border-rose-500 text-white scale-110'
                      : 'bg-sky-600 border-sky-500 text-white scale-105'
                    : isDark
                    ? 'bg-[#0B0E14] border-white/[0.1] text-slate-500'
                    : 'bg-white border-slate-300 text-slate-400'
                }`}
              >
                {idx + 1}
              </div>
            );
          })}
        </div>

        <div className="max-w-md mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => setBpm((v) => Math.max(30, v - 5))}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono cursor-pointer ${inputCls}`}
          >
            -5
          </button>
          <input
            type="range"
            min={30}
            max={240}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            aria-label="Pulsos por minuto"
            className="flex-1 accent-rose-600 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => setBpm((v) => Math.min(240, v + 5))}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono cursor-pointer ${inputCls}`}
          >
            +5
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() =>
              setRunning((r) => {
                if (!r && !mutedAudio) playBoxingBellStart();
                return !r;
              })
            }
            className={`px-6 py-2.5 rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors ${
              running ? 'bg-slate-700 hover:bg-slate-600' : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            {running ? 'Detener' : 'Iniciar metrónomo'}
          </button>
          <button
            type="button"
            onClick={handleTapTempo}
            className={`px-4 py-2.5 rounded-lg border text-xs font-medium cursor-pointer ${
              isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
            }`}
          >
            Marcar pulso (Tap)
          </button>
          <button
            type="button"
            onClick={() => setMutedAudio((m) => !m)}
            aria-label={mutedAudio ? 'Activar audio' : 'Silenciar audio'}
            className={`p-2.5 rounded-lg border cursor-pointer ${
              isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
            }`}
          >
            {mutedAudio ? <VolumeX className="w-4 h-4 text-amber-500" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <select
            value={beatsPerBar}
            onChange={(e) => setBeatsPerBar(Number(e.target.value))}
            aria-label="Acento por compás"
            className={`px-3 py-2.5 rounded-lg border text-xs font-mono ${inputCls}`}
          >
            {[1, 2, 3, 4, 6].map((b) => (
              <option key={b} value={b}>
                {b} tiempos
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <p className={`text-xs font-medium ${muted}`}>Referencias rápidas</p>
        <div className="flex flex-wrap gap-2">
          {METRONOME_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setBpm(preset.bpm);
                setBeatsPerBar(preset.beats);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                bpm === preset.bpm
                  ? 'border-rose-500 text-rose-500'
                  : isDark
                  ? 'border-white/[0.1] hover:bg-white/5'
                  : 'border-slate-300 hover:bg-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. SORTEOS, MONEDA Y DADO ---------------- */

const DrawsPane: React.FC<{
  isDark: boolean;
  subSurface: string;
  inputCls: string;
  muted: string;
}> = ({ isDark, subSurface, inputCls, muted }) => {
  const [coinResult, setCoinResult] = useState<'Cara' | 'Cruz' | null>(null);
  const [flipping, setFlipping] = useState(false);

  const [diceSides, setDiceSides] = useState(6);
  const [diceResult, setDiceResult] = useState<number | null>(null);

  const [rangeMin, setRangeMin] = useState(1);
  const [rangeMax, setRangeMax] = useState(20);
  const [noRepeat, setNoRepeat] = useState(true);
  const [drawnNumbers, setDrawnNumbers] = useState<number[]>([]);
  const [numberResult, setNumberResult] = useState<number | null>(null);

  const [customList, setCustomList] = useState('Press banca\nSentadilla\nRemo\nPlancha\nSaltos al cajón');
  const [pickedItem, setPickedItem] = useState<string | null>(null);

  const [history, setHistory] = useState<CoinDrawHistory[]>([]);

  const pushHistory = (kind: CoinDrawHistory['kind'], result: string) => {
    setHistory((prev) => [{ id: `dr_${Date.now()}_${Math.random()}`, kind, result, at: nowTimeLabel() }, ...prev].slice(0, 8));
  };

  const flipCoin = () => {
    setFlipping(true);
    window.setTimeout(() => {
      const outcome = Math.random() < 0.5 ? 'Cara' : 'Cruz';
      setCoinResult(outcome);
      setFlipping(false);
      pushHistory('Moneda', outcome);
    }, 320);
  };

  const rollDice = () => {
    const val = 1 + Math.floor(Math.random() * diceSides);
    setDiceResult(val);
    pushHistory('Dado', `D${diceSides} → ${val}`);
  };

  const drawNumber = () => {
    const min = Math.min(rangeMin, rangeMax);
    const max = Math.max(rangeMin, rangeMax);
    const pool: number[] = [];
    for (let n = min; n <= max; n++) {
      if (!noRepeat || !drawnNumbers.includes(n)) pool.push(n);
    }
    if (pool.length === 0) {
      setDrawnNumbers([]);
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setNumberResult(pick);
    if (noRepeat) setDrawnNumbers((prev) => [...prev, pick]);
    pushHistory('Número', `${pick} (${min}–${max})`);
  };

  const pickFromList = () => {
    const items = customList
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    const pick = items[Math.floor(Math.random() * items.length)];
    setPickedItem(pick);
    pushHistory('Lista', pick);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Coin Toss */}
        <div className={`p-4 rounded-xl border flex flex-col justify-between gap-4 ${subSurface}`}>
          <div>
            <h3 className="text-sm font-semibold">Moneda Táctica (Saque / Campo)</h3>
            <p className={`text-xs mt-0.5 ${muted}`}>Decisión instantánea cara o cruz para inicio de partido.</p>
          </div>
          <div className="text-center py-2">
            <span
              className={`inline-flex w-20 h-20 rounded-full border-2 items-center justify-center font-display text-lg font-bold transition-transform duration-300 ${
                flipping ? 'scale-90 opacity-60' : ''
              } ${
                coinResult === 'Cara'
                  ? 'border-amber-500 text-amber-500'
                  : coinResult === 'Cruz'
                  ? 'border-sky-500 text-sky-500'
                  : isDark
                  ? 'border-white/20 text-slate-400'
                  : 'border-slate-300 text-slate-500'
              }`}
            >
              {flipping ? '...' : coinResult || '—'}
            </span>
          </div>
          <button
            type="button"
            onClick={flipCoin}
            className="w-full py-2 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
          >
            Lanzar moneda
          </button>
        </div>

        {/* Dice */}
        <div className={`p-4 rounded-xl border flex flex-col justify-between gap-4 ${subSurface}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Dado de Estaciones / Retos</h3>
              <p className={`text-xs mt-0.5 ${muted}`}>Ideal para circuitos aleatorios o series sorpresa.</p>
            </div>
            <select
              value={diceSides}
              onChange={(e) => setDiceSides(Number(e.target.value))}
              className={`px-2 py-1 rounded-lg border text-xs font-mono ${inputCls}`}
            >
              {[4, 6, 8, 10, 12, 20].map((s) => (
                <option key={s} value={s}>
                  D{s}
                </option>
              ))}
            </select>
          </div>
          <p className="text-center text-4xl font-mono font-bold tabular-nums py-3">
            {diceResult ?? '—'}
          </p>
          <button
            type="button"
            onClick={rollDice}
            className="w-full py-2 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
          >
            Tirar D{diceSides}
          </button>
        </div>

        {/* Number Draw */}
        <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
          <div>
            <h3 className="text-sm font-semibold">Sorteo de Orden / Carriles</h3>
            <p className={`text-xs mt-0.5 ${muted}`}>
              {noRepeat
                ? `${drawnNumbers.length} números ya sorteados`
                : 'Con repetición habilitada'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="space-y-1">
              <span className={muted}>Desde</span>
              <input
                type="number"
                value={rangeMin}
                onChange={(e) => {
                  setRangeMin(Number(e.target.value));
                  setDrawnNumbers([]);
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className={muted}>Hasta</span>
              <input
                type="number"
                value={rangeMax}
                onChange={(e) => {
                  setRangeMax(Number(e.target.value));
                  setDrawnNumbers([]);
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={noRepeat}
              onChange={(e) => setNoRepeat(e.target.checked)}
              className="accent-rose-600"
            />
            <span>Sin repetir hasta completar el rango</span>
          </label>
          <div className="flex items-center justify-between gap-2">
            <span className="text-2xl font-mono font-bold tabular-nums">{numberResult ?? '—'}</span>
            <div className="flex items-center gap-2">
              {drawnNumbers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawnNumbers([]);
                    setNumberResult(null);
                  }}
                  className={`p-2 rounded-lg border cursor-pointer ${
                    isDark ? 'border-white/[0.12] hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'
                  }`}
                  title="Reiniciar rango"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={drawNumber}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                Sacar número
              </button>
            </div>
          </div>
        </div>

        {/* Random Picker */}
        <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
          <div>
            <h3 className="text-sm font-semibold">Selector al Azar</h3>
            <p className={`text-xs mt-0.5 ${muted}`}>Elige un ejercicio, capitán o consigna al instante.</p>
          </div>
          <textarea
            rows={3}
            value={customList}
            onChange={(e) => setCustomList(e.target.value)}
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-rose-500 truncate">
              {pickedItem ?? 'Sin selección'}
            </span>
            <button
              type="button"
              onClick={pickFromList}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Elegir
            </button>
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className={`p-4 rounded-xl border space-y-2 ${subSurface}`}>
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold">Historial reciente</h4>
            <button
              type="button"
              onClick={() => setHistory([])}
              className={`text-xs hover:text-rose-500 cursor-pointer ${muted}`}
            >
              Limpiar
            </button>
          </div>
          <div className={`divide-y text-xs ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
            {history.map((h) => (
              <div key={h.id} className="py-1.5 flex items-center justify-between gap-3">
                <span>
                  <span className={muted}>{h.kind} · </span>
                  <span className="font-medium">{h.result}</span>
                </span>
                <span className={`font-mono tabular-nums ${muted}`}>{h.at}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 5. CARGA INTERNA Y ACWR (sRPE) ---------------- */

const WorkloadAcwrPane: React.FC<{
  instKey: string;
  isDark: boolean;
  subSurface: string;
  inputCls: string;
  muted: string;
}> = ({ instKey, isDark, subSurface, inputCls, muted }) => {
  const storageKey = `sportpro_mech_workload_${instKey}`;
  const [entries, setEntries] = useState<WorkloadEntry[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return JSON.parse(raw) as WorkloadEntry[];
    } catch {
      // Ignore
    }
    return [];
  });
  const [label, setLabel] = useState('Sesión técnica');
  const [rpe, setRpe] = useState(6);
  const [minutes, setMinutes] = useState(75);
  const [chronicBaseline, setChronicBaseline] = useState(1800);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(entries));
    } catch {
      // Ignore
    }
  }, [entries, storageKey]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const load = Math.max(0, rpe * minutes);
    const today = new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
    setEntries((prev) => [
      { id: `wl_${Date.now()}`, date: today, label: label.trim() || 'Sesión', rpe, minutes, load },
      ...prev,
    ]);
  };

  const acuteLoad = useMemo(() => entries.reduce((acc, e) => acc + e.load, 0), [entries]);
  const acwr = chronicBaseline > 0 ? acuteLoad / chronicBaseline : 0;

  const zone =
    acuteLoad === 0
      ? { label: 'Sin sesiones', textClass: muted, barClass: 'bg-slate-400' }
      : acwr < 0.8
      ? { label: 'Carga baja (<0.8)', textClass: 'text-sky-500', barClass: 'bg-sky-500' }
      : acwr <= 1.3
      ? { label: 'Zona óptima (0.8–1.3)', textClass: 'text-emerald-500', barClass: 'bg-emerald-500' }
      : acwr <= 1.5
      ? { label: 'Alerta moderada (1.3–1.5)', textClass: 'text-amber-500', barClass: 'bg-amber-500' }
      : { label: 'Sobrecarga (>1.5)', textClass: 'text-rose-500', barClass: 'bg-rose-500' };

  const maxSessionLoad = Math.max(300, ...entries.map((e) => e.load));
  const gaugePct = Math.min(100, Math.round((acwr / 2) * 100));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form onSubmit={handleAdd} className={`lg:col-span-5 p-4 rounded-xl border space-y-3 ${subSurface}`}>
        <div>
          <h3 className="text-sm font-semibold">Registrar Sesión (sRPE)</h3>
          <p className={`text-xs mt-0.5 ${muted}`}>Carga interna = Esfuerzo percibido (1–10) × minutos.</p>
        </div>

        <label className="block space-y-1 text-xs">
          <span className={muted}>Tipo de sesión</span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
          />
        </label>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className={muted}>RPE (1–10)</span>
            <input
              type="number"
              min={1}
              max={10}
              value={rpe}
              onChange={(e) => setRpe(Math.max(1, Math.min(10, Number(e.target.value))))}
              className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className={muted}>Minutos</span>
            <input
              type="number"
              min={5}
              max={300}
              value={minutes}
              onChange={(e) => setMinutes(Math.max(5, Number(e.target.value)))}
              className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
          </label>
        </div>

        <div className={`py-2 flex items-center justify-between text-xs border-t ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
          <span className={muted}>Carga de esta sesión</span>
          <span className="font-mono font-bold tabular-nums text-sm">{rpe * minutes} UA</span>
        </div>

        <button
          type="submit"
          className="w-full py-2 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
        >
          Sumar a la semana
        </button>

        <label className={`block pt-2 border-t space-y-1 text-xs ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
          <span className={muted}>Carga crónica semanal habitual (UA)</span>
          <input
            type="number"
            min={200}
            step={100}
            value={chronicBaseline}
            onChange={(e) => setChronicBaseline(Math.max(200, Number(e.target.value)))}
            className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
          />
        </label>
      </form>

      <div className="lg:col-span-7 space-y-4">
        <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className={`text-xs ${muted}`}>Relación Aguda / Crónica (ACWR)</p>
              <p className="text-3xl font-mono font-bold tabular-nums mt-0.5">{acwr.toFixed(2)}</p>
            </div>
            <div className="text-right text-xs">
              <p className={`font-semibold ${zone.textClass}`}>{zone.label}</p>
              <p className={`font-mono tabular-nums mt-0.5 ${muted}`}>
                Aguda: {acuteLoad} UA / Base: {chronicBaseline} UA
              </p>
            </div>
          </div>

          <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
            <div className={`h-full transition-all duration-300 ${zone.barClass}`} style={{ width: `${gaugePct}%` }} />
          </div>
          <div className={`flex justify-between text-[11px] font-mono tabular-nums ${muted}`}>
            <span>0.0</span>
            <span>0.8</span>
            <span>1.3</span>
            <span>1.5</span>
            <span>2.0</span>
          </div>
        </div>

        <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Sesiones Registradas ({entries.length})</h4>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={() => setEntries([])}
                className={`text-xs hover:text-rose-500 cursor-pointer ${muted}`}
              >
                Vaciar semana
              </button>
            )}
          </div>

          {entries.length === 0 ? (
            <div className="py-6 text-center space-y-1.5">
              <Trophy className={`w-6 h-6 mx-auto opacity-50 ${muted}`} />
              <p className={`text-xs ${muted}`}>
                Registra entrenamientos para monitorear tu índice de carga semanal.
              </p>
            </div>
          ) : (
            <div className={`divide-y text-xs ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
              {entries.map((item) => {
                const widthPct = Math.max(6, Math.round((item.load / maxSessionLoad) * 100));
                return (
                  <div key={item.id} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">
                        {item.label}{' '}
                        <span className={`font-normal ${muted}`}>
                          · {item.date} · RPE {item.rpe} · {item.minutes} min
                        </span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-semibold tabular-nums">{item.load} UA</span>
                        <button
                          type="button"
                          onClick={() => setEntries((prev) => prev.filter((x) => x.id !== item.id))}
                          aria-label="Eliminar sesión"
                          className={`p-1 rounded hover:text-rose-500 cursor-pointer ${muted}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                      <div className="h-full bg-rose-500" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
