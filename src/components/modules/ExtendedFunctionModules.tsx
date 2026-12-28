import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bus,
  Calculator,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Dumbbell,
  Flame,
  Layers,
  Pause,
  Play,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
  Trophy,
  Tv,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown): void {
  try {
    setCloudLocalItem(key, JSON.stringify(value));
  } catch {
    // Non-blocking storage limit
  }
}

function exportCsvFile(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ============================================================================
   1. Generador de Rutinas & WODs (generador_rutinas)
   Diseño único: 4-Block Periodized Workout Board + Floating Rest Clock & 1RM Strip
   ============================================================================ */
interface RoutineExercise {
  id: string;
  block: 'Calentamiento' | 'Fuerza' | 'Metabólico / WOD' | 'Core & Vuelta a la Calma';
  name: string;
  sets: number;
  reps: string;
  pct1RM?: number;
  oneRmKg?: number;
  restSec: number;
}

const BLOCK_ORDER: RoutineExercise['block'][] = [
  'Calentamiento',
  'Fuerza',
  'Metabólico / WOD',
  'Core & Vuelta a la Calma',
];

const DEFAULT_ROUTINE: RoutineExercise[] = [];

const RoutineGeneratorView: React.FC = () => {
  const { activeInstitution, user, addNotification, theme } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_routines_v1_${activeInstitution.id}_${user?.uid || 'guest'}`;

  const [routineName, setRoutineName] = useState('');
  const [exercises, setExercises] = useState<RoutineExercise[]>(() =>
    readLocal<RoutineExercise[]>(storageKey, DEFAULT_ROUTINE)
  );
  const [savedTemplates, setSavedTemplates] = useState<Array<{ id: string; name: string; count: number; items: RoutineExercise[] }>>(() =>
    readLocal(`${storageKey}_tpls`, [])
  );

  // Composer toggle
  const [showBuilder, setShowBuilder] = useState(false);
  const [block, setBlock] = useState<RoutineExercise['block']>('Fuerza');
  const [exName, setExName] = useState('');
  const [sets, setSets] = useState(4);
  const [reps, setReps] = useState('8 reps');
  const [oneRmKg, setOneRmKg] = useState(100);
  const [pct1RM, setPct1RM] = useState(75);
  const [restSec, setRestSec] = useState(90);

  // Live Rest Timer
  const [timerSec, setTimerSec] = useState(90);
  const [timerInitial, setTimerInitial] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    writeLocal(storageKey, exercises);
  }, [storageKey, exercises]);

  useEffect(() => {
    if (!timerRunning) return;
    const t = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [timerRunning]);

  const calcLoadKg = (rm?: number, pct?: number) => {
    if (
      typeof rm !== 'number' ||
      typeof pct !== 'number' ||
      !Number.isFinite(rm) ||
      !Number.isFinite(pct) ||
      rm <= 0 ||
      pct <= 0
    ) {
      return null;
    }
    return Math.round(((rm * pct) / 100) / 2.5) * 2.5;
  };

  const totalSets = exercises.reduce((acc, e) => acc + Math.max(0, e.sets), 0);
  const timerPct = timerInitial > 0 ? Math.round((timerSec / timerInitial) * 100) : 0;

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim()) return;
    const safeSets = Number.isFinite(sets) && sets > 0 ? Math.round(sets) : 1;
    const safeOneRm = Number.isFinite(oneRmKg) && oneRmKg > 0 ? oneRmKg : 60;
    const safePct = Number.isFinite(pct1RM) && pct1RM > 0 ? Math.min(100, Math.max(10, pct1RM)) : 75;
    const safeRest = Number.isFinite(restSec) && restSec >= 15 ? Math.round(restSec) : 60;
    const next: RoutineExercise = {
      id: `rex_${Date.now()}`,
      block,
      name: exName.trim(),
      sets: Math.max(1, safeSets),
      reps: reps.trim() || '10 reps',
      pct1RM: block === 'Fuerza' ? safePct : undefined,
      oneRmKg: block === 'Fuerza' ? safeOneRm : undefined,
      restSec: Math.max(15, safeRest),
    };
    setExercises((prev) => [...prev, next]);
    setExName('');
    setShowBuilder(false);
  };

  const saveTemplate = () => {
    const entry = {
      id: `rtpl_${Date.now()}`,
      name: routineName.trim() || 'Rutina Personalizada',
      count: exercises.length,
      items: exercises,
    };
    const next = [entry, ...savedTemplates.slice(0, 9)];
    setSavedTemplates(next);
    writeLocal(`${storageKey}_tpls`, next);
    addNotification({
      title: 'Rutina guardada',
      body: `"${entry.name}" con ${entry.count} ejercicios disponible en tus plantillas.`,
      level: 'info',
      moduleId: 'generador_rutinas',
      source: 'Generador de Rutinas',
    });
  };

  const cardCls = isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  const blockColors: Record<RoutineExercise['block'], string> = {
    Calentamiento: 'border-t-sky-500',
    Fuerza: 'border-t-rose-500',
    'Metabólico / WOD': 'border-t-amber-500',
    'Core & Vuelta a la Calma': 'border-t-emerald-500',
  };

  return (
    <div className="space-y-4">
      {/* Top Studio Header + Live Rest Timer Bar */}
      <div className={`rounded-2xl border p-4 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={routineName}
                onChange={(e) => setRoutineName(e.target.value)}
                className={`font-display text-base sm:text-lg font-bold bg-transparent border-b border-transparent focus:border-rose-500 outline-none w-full max-w-md ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              />
              <p className={`text-xs ${mutedCls} tabular-nums`}>
                {activeInstitution.name} · {exercises.length} ejercicios · {totalSets} series totales
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={saveTemplate}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              Guardar Plantilla
            </button>
            <button
              type="button"
              onClick={() =>
                exportCsvFile('rutina_sportpro.csv', [
                  ['Bloque', 'Ejercicio', 'Series', 'Reps', '% 1RM', 'Carga (kg)', 'Descanso (s)'],
                  ...exercises.map((ex) => [
                    ex.block,
                    ex.name,
                    ex.sets,
                    ex.reps,
                    ex.pct1RM ?? '-',
                    calcLoadKg(ex.oneRmKg, ex.pct1RM) ?? '-',
                    ex.restSec,
                  ]),
                ])
              }
              className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => setShowBuilder((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> {showBuilder ? 'Cerrar Editor' : 'Añadir Ejercicio'}
            </button>
          </div>
        </div>

        {/* Inline Live Interval Rest Timer + 1RM Mini Strip */}
        <div className={`rounded-xl border p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center ${subCls}`}>
          <div className="lg:col-span-7 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-500" />
              <span className="font-mono text-2xl font-extrabold tabular-nums">
                {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[45, 60, 90, 120].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerInitial(s);
                    setTimerSec(s);
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-mono cursor-pointer ${
                    timerInitial === s
                      ? 'bg-rose-600 text-white border-rose-600'
                      : isDark
                      ? 'border-slate-700 hover:border-slate-500'
                      : 'border-slate-300 hover:border-slate-400'
                  }`}
                >
                  {s}s
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {timerRunning ? 'Pausar' : 'Iniciar'}
            </button>
            <div className="flex-1 min-w-[100px] h-2 rounded-full bg-slate-500/20 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all"
                style={{ width: `${Math.min(100, Math.max(0, timerPct))}%` }}
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-wrap items-center justify-end gap-2 text-xs">
            <Calculator className="w-3.5 h-3.5 text-sky-500" />
            <span className={mutedCls}>Calc 1RM:</span>
            <input
              type="number"
              min={10}
              max={400}
              value={oneRmKg}
              onChange={(e) => setOneRmKg(Number(e.target.value))}
              className={`w-16 px-2 py-1 rounded-lg border font-mono text-xs tabular-nums ${inputCls}`}
            />
            <span>kg ×</span>
            <input
              type="number"
              min={30}
              max={100}
              step={5}
              value={pct1RM}
              onChange={(e) => setPct1RM(Number(e.target.value))}
              className={`w-14 px-2 py-1 rounded-lg border font-mono text-xs tabular-nums ${inputCls}`}
            />
            <span>% =</span>
            <span className="font-mono font-extrabold text-sky-500 tabular-nums">
              {calcLoadKg(oneRmKg, pct1RM) ?? 0} kg
            </span>
          </div>
        </div>
      </div>

      {/* Collapsible Composer */}
      {showBuilder && (
        <form onSubmit={handleAddExercise} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs ${cardCls}`}>
          <div className="md:col-span-3">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Bloque</label>
            <select
              value={block}
              onChange={(e) => setBlock(e.target.value as RoutineExercise['block'])}
              className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
            >
              {BLOCK_ORDER.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Ejercicio</label>
            <input
              type="text"
              required
              placeholder="Ej. Peso Muerto Rumano, Thrusters..."
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-1">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Series</label>
            <input
              type="number"
              min={1}
              max={12}
              value={sets}
              onChange={(e) => setSets(Number(e.target.value))}
              className={`w-full px-2 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Reps / Tiempo</label>
            <input
              type="text"
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-1">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Desc.(s)</label>
            <input
              type="number"
              min={15}
              max={300}
              step={15}
              value={restSec}
              onChange={(e) => setRestSec(Number(e.target.value))}
              className={`w-full px-2 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </div>
          <div className="md:col-span-1">
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
            >
              Sumar
            </button>
          </div>
        </form>
      )}

      {/* 4-Column Physiological Block Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {BLOCK_ORDER.map((blk) => {
          const blkItems = exercises.filter((ex) => ex.block === blk);
          return (
            <div key={blk} className={`rounded-2xl border border-t-4 p-3.5 space-y-3 ${cardCls} ${blockColors[blk]}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider">{blk}</h3>
                <div className="flex items-center gap-1.5">
                  <span className={`font-mono text-[11px] font-bold tabular-nums ${mutedCls}`}>
                    {blkItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBlock(blk);
                      setShowBuilder(true);
                    }}
                    title={`Agregar a ${blk}`}
                    className={`p-1 rounded-lg border cursor-pointer ${
                      isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {blkItems.length === 0 ? (
                  <p className={`text-xs py-6 text-center rounded-xl border border-dashed ${isDark ? 'border-slate-800' : 'border-slate-200'} ${mutedCls}`}>
                    Sin ejercicios en este bloque
                  </p>
                ) : (
                  blkItems.map((ex) => {
                    const kg = calcLoadKg(ex.oneRmKg, ex.pct1RM);
                    return (
                      <div key={ex.id} className={`rounded-xl border p-2.5 space-y-1.5 text-xs ${subCls}`}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold leading-snug">{ex.name}</p>
                          <button
                            type="button"
                            onClick={() => setExercises((prev) => prev.filter((item) => item.id !== ex.id))}
                            aria-label="Eliminar ejercicio"
                            className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                          <span className={`text-[11px] font-mono tabular-nums ${mutedCls}`}>
                            {ex.sets} × {ex.reps} {kg ? `· ${kg} kg` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTimerInitial(ex.restSec);
                              setTimerSec(ex.restSec);
                              setTimerRunning(true);
                            }}
                            className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 font-mono text-[10px] font-bold cursor-pointer hover:bg-rose-500/25 tabular-nums"
                          >
                            ⏱ {ex.restSec}s
                          </button>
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

      {/* Saved Templates Shelf */}
      {savedTemplates.length > 0 && (
        <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-rose-500" />
            <h4 className={`font-display text-xs font-bold uppercase tracking-wider ${mutedCls}`}>
              Plantillas Guardadas ({savedTemplates.length})
            </h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedTemplates.map((tpl) => (
              <div key={tpl.id} className={`rounded-xl border px-3 py-2 flex items-center gap-2 text-xs ${subCls}`}>
                <button
                  type="button"
                  onClick={() => {
                    setRoutineName(tpl.name);
                    setExercises(tpl.items);
                  }}
                  className="font-bold hover:text-rose-500 cursor-pointer text-left"
                >
                  {tpl.name} <span className={`font-mono font-normal ${mutedCls}`}>({tpl.count})</span>
                </button>
                <button
                  type="button"
                  aria-label="Eliminar plantilla"
                  onClick={() => {
                    const next = savedTemplates.filter((item) => item.id !== tpl.id);
                    setSavedTemplates(next);
                    writeLocal(`${storageKey}_tpls`, next);
                  }}
                  className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   2. Traslados, Combis & Carpooling (reservas_transporte)
   Diseño único: Selector Strip de Rutas + Mapa Interactivo de Asientos de Cabina
   ============================================================================ */
interface TransportRoute {
  id: string;
  title: string;
  vehicleType: 'Combi Club' | 'Micro Delegación' | 'Carpooling Socio';
  origin: string;
  destination: string;
  departureTime: string;
  driver: string;
  totalSeats: number;
  passengers: string[];
}

const DEFAULT_ROUTES: TransportRoute[] = [];

const TransportCarpoolView: React.FC = () => {
  const { activeInstitution, user, theme } = useSportPro();
  const isDark = theme === 'dark';
  const key = `sp_transport_v1_${activeInstitution.id}`;
  const [routes, setRoutes] = useState<TransportRoute[]>(() => readLocal(key, DEFAULT_ROUTES));
  const [selectedId, setSelectedId] = useState<string>(() => routes[0]?.id || '');
  const [showNewForm, setShowNewForm] = useState(false);

  const [title, setTitle] = useState('');
  const [vehicleType, setVehicleType] = useState<TransportRoute['vehicleType']>('Carpooling Socio');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureTime, setDepartureTime] = useState('Hoy 18:00 hs');
  const [totalSeats, setTotalSeats] = useState(4);

  useEffect(() => {
    writeLocal(key, routes);
  }, [key, routes]);

  const userName = user?.displayName || 'Usuario SportPro';
  const selectedRoute = routes.find((r) => r.id === selectedId) || routes[0];

  const toggleSeat = (routeId: string) => {
    setRoutes((prev) =>
      prev.map((r) => {
        if (r.id !== routeId) return r;
        const already = r.passengers.includes(userName);
        if (already) {
          return { ...r, passengers: r.passengers.filter((p) => p !== userName) };
        }
        if (r.passengers.length >= r.totalSeats) return r;
        return { ...r, passengers: [...r.passengers, userName] };
      })
    );
  };

  const handleCreateRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !origin.trim() || !destination.trim()) return;
    const newId = `tr_${Date.now()}`;
    setRoutes((prev) => [
      {
        id: newId,
        title: title.trim(),
        vehicleType,
        origin: origin.trim(),
        destination: destination.trim(),
        departureTime: departureTime.trim() || 'A confirmar',
        driver: userName,
        totalSeats: Math.max(1, totalSeats),
        passengers: [userName],
      },
      ...prev,
    ]);
    setSelectedId(newId);
    setTitle('');
    setOrigin('');
    setDestination('');
    setShowNewForm(false);
  };

  const cardCls = isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  const totalOpenSeats = routes.reduce((acc, r) => acc + Math.max(0, r.totalSeats - r.passengers.length), 0);

  return (
    <div className="space-y-4">
      {/* Route Dispatch Strip */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-500">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Despacho de Combis & Carpooling</h2>
              <p className={`text-xs ${mutedCls} tabular-nums`}>
                {activeInstitution.name} · {routes.length} rutas activas · {totalOpenSeats} asientos libres
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm((s) => !s)}
            className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> {showNewForm ? 'Cerrar' : 'Publicar Traslado'}
          </button>
        </div>

        {/* Horizontal Route Switcher */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {routes.map((r) => {
            const active = selectedRoute?.id === r.id;
            const free = Math.max(0, r.totalSeats - r.passengers.length);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'border-teal-500 bg-teal-500/10'
                    : isDark
                    ? 'border-slate-800 hover:border-slate-700 bg-slate-950/60'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase">
                  <span className="text-teal-500 font-bold">{r.vehicleType}</span>
                  <span className={mutedCls}>{r.departureTime}</span>
                </div>
                <p className="font-bold text-xs truncate mt-1">{r.title}</p>
                <p className={`text-[11px] truncate mt-0.5 ${mutedCls}`}>
                  {r.origin} → {r.destination}
                </p>
                <p className="font-mono text-[11px] font-bold mt-1.5 tabular-nums text-emerald-500">
                  {free} lugares libres de {r.totalSeats}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {showNewForm && (
        <form onSubmit={handleCreateRoute} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs ${cardCls}`}>
          <div className="md:col-span-3">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Título</label>
            <input
              type="text"
              required
              placeholder="Auto 3 lugares a Sede Norte"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Vehículo</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value as TransportRoute['vehicleType'])}
              className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
            >
              <option value="Carpooling Socio">Carpooling Socio</option>
              <option value="Combi Club">Combi del Club</option>
              <option value="Micro Delegación">Micro Delegación</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Salida</label>
            <input
              type="text"
              required
              placeholder="Sede Central"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Destino</label>
            <input
              type="text"
              required
              placeholder="Estadio Rival"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-1">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Plazas</label>
            <input
              type="number"
              min={1}
              max={60}
              value={totalSeats}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTotalSeats(Number.isFinite(v) && v >= 1 ? Math.min(60, Math.round(v)) : 1);
              }}
              className={`w-full px-2 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="w-full py-2 rounded-xl bg-teal-600 text-white font-bold cursor-pointer">
              Publicar
            </button>
          </div>
        </form>
      )}

      {/* Selected Vehicle Interactive Seat Map + Passenger Manifest */}
      {selectedRoute && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7: Interactive Cabin Seat Diagram */}
          <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono uppercase font-bold text-teal-500">
                  Croquis de Cabina · {selectedRoute.vehicleType}
                </p>
                <h3 className="font-display text-base font-bold">{selectedRoute.title}</h3>
              </div>
              <button
                type="button"
                disabled={!selectedRoute.passengers.includes(userName) && selectedRoute.passengers.length >= selectedRoute.totalSeats}
                onClick={() => toggleSeat(selectedRoute.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedRoute.passengers.includes(userName)
                    ? 'bg-emerald-600 text-white'
                    : selectedRoute.passengers.length >= selectedRoute.totalSeats
                    ? 'bg-slate-500/20 text-slate-400 cursor-not-allowed'
                    : 'bg-teal-600 hover:bg-teal-700 text-white'
                }`}
              >
                {selectedRoute.passengers.includes(userName)
                  ? 'Mi Lugar Confirmado ✓'
                  : selectedRoute.passengers.length >= selectedRoute.totalSeats
                  ? 'Unidad Completa'
                  : 'Reservar Mi Asiento'}
              </button>
            </div>

            <div className={`rounded-xl border p-4 space-y-3 ${subCls}`}>
              <div className={`flex items-center justify-between pb-2 border-b text-xs ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <span className="font-semibold">🚗 Conductor: {selectedRoute.driver}</span>
                <span className={`font-mono tabular-nums ${mutedCls}`}>
                  {selectedRoute.passengers.length}/{selectedRoute.totalSeats} ocupados
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Array.from({ length: Math.min(24, selectedRoute.totalSeats) }).map((_, idx) => {
                  const occupant = selectedRoute.passengers[idx];
                  const isMe = occupant === userName;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (!occupant || isMe) toggleSeat(selectedRoute.id);
                      }}
                      className={`p-2 rounded-xl border text-left text-[11px] transition cursor-pointer ${
                        isMe
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500 font-bold'
                          : occupant
                          ? isDark
                            ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                            : 'bg-slate-200/80 border-slate-300 text-slate-800'
                          : isDark
                          ? 'border-dashed border-slate-700 hover:border-teal-500 text-slate-400'
                          : 'border-dashed border-slate-300 hover:border-teal-500 text-slate-500'
                      }`}
                    >
                      <span className="font-mono text-[10px] block opacity-75">Butaca #{idx + 1}</span>
                      <span className="truncate block font-semibold">{occupant || 'Libre'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5: Route Details & Manifest */}
          <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-3 text-xs ${cardCls}`}>
            <h3 className="font-display text-sm font-bold flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-500" />
              Manifiesto de Pasajeros
            </h3>
            <div className={`rounded-xl border p-3 space-y-1 ${subCls}`}>
              <p><span className={mutedCls}>Salida:</span> <strong>{selectedRoute.origin}</strong></p>
              <p><span className={mutedCls}>Destino:</span> <strong>{selectedRoute.destination}</strong></p>
              <p><span className={mutedCls}>Horario:</span> <strong>{selectedRoute.departureTime}</strong></p>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {selectedRoute.passengers.map((p, idx) => (
                <div key={`${p}_${idx}`} className={`rounded-lg border px-3 py-2 flex items-center justify-between ${subCls}`}>
                  <span className="font-semibold truncate">{p}</span>
                  <span className="font-mono text-[10px] text-teal-500 tabular-nums">#{idx + 1}</span>
                </div>
              ))}
              {selectedRoute.passengers.length === 0 && (
                <p className={`text-center py-6 ${mutedCls}`}>Sin pasajeros anotados aún.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   3. Control de Molinetes & Pases Visita (check_in_facial_rfid)
   Diseño único: Gate Hardware Switcher Strip + Digital LCD Scanner Terminal
   ============================================================================ */
interface GateEvent {
  id: string;
  code: string;
  person: string;
  gate: string;
  status: 'Permitido' | 'Advertencia' | 'Denegado';
  reason: string;
  timeLabel: string;
}

interface GuestPass {
  id: string;
  code: string;
  guestName: string;
  hostName: string;
  reason: string;
  active: boolean;
}

const GATES = ['Molinete Principal', 'Acceso Gimnasio', 'Acceso Canchas', 'Portón Visitas'];

const TurnstileCheckInView: React.FC = () => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme } = useSportPro();
  const isDark = theme === 'dark';
  const { persons, dossiers } = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );
  const key = `sp_turnstile_v1_${activeInstitution.id}`;
  const [scanInput, setScanInput] = useState('');
  const [gateName, setGateName] = useState('Molinete Principal');
  const [events, setEvents] = useState<GateEvent[]>(() =>
    readLocal<GateEvent[]>(`${key}_events`, [])
  );
  const [guestPasses, setGuestPasses] = useState<GuestPass[]>(() =>
    readLocal<GuestPass[]>(`${key}_passes`, [])
  );
  const [guestName, setGuestName] = useState('');
  const [guestReason, setGuestReason] = useState('Clase de prueba');

  useEffect(() => {
    writeLocal(`${key}_events`, events);
  }, [key, events]);

  useEffect(() => {
    writeLocal(`${key}_passes`, guestPasses);
  }, [key, guestPasses]);

  const instPersons = persons.filter((p) => p.institutionId === activeInstitution.id);

  const resolvePersonCode = (personId: string, fallbackCode: string) => {
    const dossier = dossiers[personId];
    return dossier?.dni || fallbackCode;
  };

  const runScan = (rawQuery: string) => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return;
    const passMatch =
      guestPasses.find((gp) => gp.code.toLowerCase() === q) ||
      (q.length >= 3 ? guestPasses.find((gp) => gp.guestName.toLowerCase().includes(q)) : undefined);
    const personMatch =
      instPersons.find((p) => {
        const dni = dossiers[p.id]?.dni?.toLowerCase() || '';
        return (
          dni === q ||
          p.legajoCode.toLowerCase() === q ||
          p.smartQrCode.toLowerCase() === q ||
          p.id.toLowerCase() === q
        );
      }) ||
      (q.length >= 3
        ? instPersons.find((p) => p.fullName.toLowerCase().includes(q))
        : undefined);

    let newEv: GateEvent;
    const nowLabel = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs';

    if (passMatch) {
      newEv = {
        id: `ge_${Date.now()}`,
        code: passMatch.code,
        person: `${passMatch.guestName} (Visita)`,
        gate: gateName,
        status: passMatch.active ? 'Permitido' : 'Denegado',
        reason: passMatch.active ? `Pase invitado válido (${passMatch.reason})` : 'Pase visita revocado o utilizado',
        timeLabel: nowLabel,
      };
    } else if (personMatch) {
      const blocked = personMatch.feeStatus === 'Pendiente' || personMatch.status === 'Suspendido';
      const warn = personMatch.feeStatus === 'Próxima a vencer' || personMatch.feeStatus === 'Vence hoy';
      newEv = {
        id: `ge_${Date.now()}`,
        code: resolvePersonCode(personMatch.id, personMatch.legajoCode),
        person: personMatch.fullName,
        gate: gateName,
        status: blocked ? 'Denegado' : warn ? 'Advertencia' : 'Permitido',
        reason: blocked
          ? 'Cuota pendiente o socio suspendido · Derivar a administración'
          : warn
          ? 'Cuota próxima a vencer · Ingreso autorizado'
          : 'Cuota vigente · Acceso liberado',
        timeLabel: nowLabel,
      };
    } else {
      newEv = {
        id: `ge_${Date.now()}`,
        code: rawQuery.trim(),
        person: 'Credencial no encontrada',
        gate: gateName,
        status: 'Denegado',
        reason: 'Sin coincidencia en padrón ni pases del día',
        timeLabel: nowLabel,
      };
    }

    setEvents((prev) => [newEv, ...prev.slice(0, 29)]);
    setScanInput('');
  };

  const issueGuestPass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    const code = `VIS-${Math.floor(1000 + Math.random() * 9000)}`;
    setGuestPasses((prev) => [
      {
        id: `gp_${Date.now()}`,
        code,
        guestName: guestName.trim(),
        hostName: user?.displayName || 'Recepción',
        reason: guestReason,
        active: true,
      },
      ...prev,
    ]);
    setGuestName('');
  };

  const latest = events[0];
  const cardCls = isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="space-y-4">
      {/* Hardware Gate Selector Strip */}
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
            <ScanLine className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Terminal de Molinetes & RFID</h2>
            <p className={`text-xs ${mutedCls} tabular-nums`}>
              {events.filter((e) => e.status !== 'Denegado').length} habilitados · {events.filter((e) => e.status === 'Denegado').length} rechazos
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GATES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGateName(g)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                gateName === g
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : isDark
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 5: Digital Scanner LCD + Quick Guest Passes */}
        <div className="lg:col-span-5 space-y-4">
          <div className={`rounded-2xl border p-4 space-y-3 text-xs ${cardCls}`}>
            {latest && (
              <div
                className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                  latest.status === 'Permitido'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                    : latest.status === 'Advertencia'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {latest.status === 'Denegado' ? (
                    <ShieldAlert className="w-6 h-6 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-6 h-6 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase font-bold">{latest.gate} · {latest.timeLabel}</p>
                    <p className="font-display text-sm font-extrabold truncate">{latest.person}</p>
                    <p className="text-[11px] opacity-90 truncate">{latest.reason}</p>
                  </div>
                </div>
                <span className="font-mono text-xs font-extrabold uppercase shrink-0">{latest.status}</span>
              </div>
            )}

            <div className="flex gap-2">
              <div className="relative flex-1">
                <QrCode className={`w-4 h-4 absolute left-3 top-2.5 ${mutedCls}`} />
                <input
                  type="text"
                  placeholder="DNI, legajo o código VIS-..."
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && runScan(scanInput)}
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </div>
              <button
                type="button"
                onClick={() => runScan(scanInput)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shrink-0"
              >
                Leer
              </button>
            </div>

            {instPersons.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {instPersons.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => runScan(resolvePersonCode(p.id, p.legajoCode))}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                      isDark ? 'border-slate-700 hover:border-emerald-500' : 'border-slate-300 hover:border-emerald-500'
                    }`}
                  >
                    Simular {p.fullName.split(' ')[0]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={issueGuestPass} className={`rounded-2xl border p-4 space-y-2.5 text-xs ${cardCls}`}>
            <h3 className="font-display text-sm font-bold">Pases Visita del Día</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Nombre visitante"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className={`px-3 py-2 rounded-xl border ${inputCls}`}
              />
              <select
                value={guestReason}
                onChange={(e) => setGuestReason(e.target.value)}
                className={`px-3 py-2 rounded-xl border ${inputCls}`}
              >
                <option value="Clase de prueba">Clase de prueba</option>
                <option value="Invitado de socio">Invitado de socio</option>
                <option value="Proveedor / Prensa">Proveedor / Prensa</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer">
              Generar Pase Temporal
            </button>
            <div className="space-y-1.5 pt-1">
              {guestPasses.slice(0, 4).map((gp) => (
                <div key={gp.id} className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${subCls}`}>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{gp.guestName}</p>
                    <p className={`font-mono text-[10px] ${mutedCls}`}>{gp.code} · {gp.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setGuestPasses((prev) =>
                        prev.map((item) => (item.id === gp.id ? { ...item, active: !item.active } : item))
                      )
                    }
                    className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                      gp.active ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500'
                    }`}
                  >
                    {gp.active ? 'Activo' : 'Revocado'}
                  </button>
                </div>
              ))}
            </div>
          </form>
        </div>

        {/* Right 7: Chronological Gate Access Log */}
        <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 text-xs ${cardCls}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold">Bitácora de Molinetes</h3>
            <button
              type="button"
              onClick={() =>
                exportCsvFile('accesos_molinete.csv', [
                  ['Hora', 'Código', 'Persona', 'Puerta', 'Estado', 'Detalle'],
                  ...events.map((e) => [e.timeLabel, e.code, e.person, e.gate, e.status, e.reason]),
                ])
              }
              className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {events.map((ev) => (
              <div key={ev.id} className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${subCls}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  {ev.status === 'Denegado' ? (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{ev.person}</p>
                    <p className={`text-[11px] truncate ${mutedCls}`}>
                      {ev.gate} · {ev.reason}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`font-mono text-[11px] font-bold ${ev.status === 'Denegado' ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {ev.status}
                  </p>
                  <p className={`font-mono text-[10px] tabular-nums ${mutedCls}`}>{ev.timeLabel}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. Billetera Virtual & Pases (billetera_virtual)
   Diseño único: Visual Club Debit Card + Chronological Passbook Ledger
   ============================================================================ */
interface WalletTx {
  id: string;
  kind: 'carga' | 'consumo' | 'premio';
  concept: string;
  amountArs: number;
  dateLabel: string;
}

const VirtualWalletView: React.FC = () => {
  const { activeInstitution, user, theme } = useSportPro();
  const isDark = theme === 'dark';
  const key = `sp_wallet_v1_${activeInstitution.id}_${user?.uid || 'guest'}`;

  const [balance, setBalance] = useState<number>(() => readLocal(`${key}_bal`, 28500));
  const [classCredits, setClassCredits] = useState<number>(() => readLocal(`${key}_cls`, 8));
  const [txs, setTxs] = useState<WalletTx[]>(() =>
    readLocal(`${key}_txs`, [
      { id: 'wtx_1', kind: 'carga', concept: 'Carga Transferencia Bancaria', amountArs: 30000, dateLabel: '06/12 10:15' },
      { id: 'wtx_2', kind: 'consumo', concept: 'Bufet / Cantina — Batido + Agua', amountArs: -4500, dateLabel: '07/12 18:40' },
      { id: 'wtx_3', kind: 'premio', concept: 'Bono Racha Asistencia SportPro', amountArs: 3000, dateLabel: '08/12 09:00' },
    ])
  );
  const [topUpAmount, setTopUpAmount] = useState(10000);
  const [spendConcept, setSpendConcept] = useState('Consumo en Bufet / Tienda');
  const [spendAmount, setSpendAmount] = useState(2500);
  const [txFilter, setTxFilter] = useState<'all' | 'in' | 'out'>('all');

  useEffect(() => {
    writeLocal(`${key}_bal`, balance);
    writeLocal(`${key}_cls`, classCredits);
    writeLocal(`${key}_txs`, txs);
  }, [key, balance, classCredits, txs]);

  const nowStr = () =>
    new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) +
    ' ' +
    new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

  const handleTopUp = () => {
    if (topUpAmount <= 0) return;
    setBalance((b) => b + topUpAmount);
    setTxs((prev) => [
      { id: `wtx_${Date.now()}`, kind: 'carga', concept: 'Carga de Saldo Virtual', amountArs: topUpAmount, dateLabel: nowStr() },
      ...prev,
    ]);
  };

  const handleSpend = (e: React.FormEvent) => {
    e.preventDefault();
    if (spendAmount <= 0 || spendAmount > balance) return;
    setBalance((b) => b - spendAmount);
    setTxs((prev) => [
      {
        id: `wtx_${Date.now()}`,
        kind: 'consumo',
        concept: spendConcept.trim() || 'Consumo institucional',
        amountArs: -spendAmount,
        dateLabel: nowStr(),
      },
      ...prev,
    ]);
  };

  const buyClassPack = () => {
    if (balance < 12000) return;
    setBalance((b) => b - 12000);
    setClassCredits((c) => c + 4);
    setTxs((prev) => [
      { id: `wtx_${Date.now()}`, kind: 'consumo', concept: 'Pack +4 Clases / Turnos', amountArs: -12000, dateLabel: nowStr() },
      ...prev,
    ]);
  };

  const visibleTxs = useMemo(() => {
    if (txFilter === 'in') return txs.filter((t) => t.amountArs >= 0);
    if (txFilter === 'out') return txs.filter((t) => t.amountArs < 0);
    return txs;
  }, [txs, txFilter]);

  const cardCls = isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left 5: Visual Club Debit Card + Quick Actions */}
      <div className="lg:col-span-5 space-y-4">
        {/* Visual Plastic Club Card */}
        <div className="rounded-2xl p-6 text-white shadow-xl bg-gradient-to-br from-slate-900 via-slate-800 to-amber-900/80 border border-amber-500/30 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-amber-300">
                {activeInstitution.name} · Club Pay
              </p>
              <h3 className="font-display text-base font-bold mt-0.5">Billetera Institucional</h3>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-white/10 font-mono text-xs font-bold tabular-nums">
              {classCredits} clases
            </span>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-300">Saldo Disponible</p>
            <p className="font-mono text-3xl font-extrabold tabular-nums mt-0.5">
              ARS$ {balance.toLocaleString('es-AR')}
            </p>
          </div>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-white/15">
            <span className="font-semibold truncate">{user?.displayName || 'Titular SportPro'}</span>
            <span className="font-mono text-[11px] text-amber-200">SIN CONTACTO · QR</span>
          </div>
        </div>

        {/* Top-up & Pack Controls */}
        <div className={`rounded-2xl border p-4 space-y-3 text-xs ${cardCls}`}>
          <h4 className="font-display text-sm font-bold flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-amber-500" /> Recarga & Packs
          </h4>
          <div className="flex gap-2">
            {[5000, 10000, 25000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setTopUpAmount(amt)}
                className={`flex-1 py-1.5 rounded-lg border font-mono cursor-pointer ${
                  topUpAmount === amt
                    ? 'bg-amber-600 text-white border-amber-600 font-bold'
                    : isDark
                    ? 'border-slate-700'
                    : 'border-slate-300'
                }`}
              >
                ${(amt / 1000).toFixed(0)}k
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleTopUp}
              className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
            >
              + Acreditar ${(topUpAmount / 1000).toFixed(0)}k
            </button>
            <button
              type="button"
              disabled={balance < 12000}
              onClick={buyClassPack}
              className={`py-2 rounded-xl border font-semibold cursor-pointer disabled:opacity-40 ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              Pack +4 Clases ($12k)
            </button>
          </div>
        </div>

        <form onSubmit={handleSpend} className={`rounded-2xl border p-4 space-y-2.5 text-xs ${cardCls}`}>
          <h4 className="font-display text-sm font-bold">Pago Rápido en Sede</h4>
          <input
            type="text"
            value={spendConcept}
            onChange={(e) => setSpendConcept(e.target.value)}
            className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={100}
              max={balance}
              value={spendAmount}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSpendAmount(Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);
              }}
              className={`flex-1 px-3 py-2 rounded-xl border font-mono tabular-nums ${inputCls}`}
            />
            <button
              type="submit"
              disabled={spendAmount > balance || spendAmount <= 0}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-40"
            >
              Debitar
            </button>
          </div>
        </form>
      </div>

      {/* Right 7: Passbook Ledger */}
      <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-3 text-xs ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-amber-500" />
            <h3 className="font-display text-sm font-bold">Cartilla de Movimientos ({visibleTxs.length})</h3>
          </div>
          <div className="flex gap-1">
            {([
              { id: 'all', label: 'Todos' },
              { id: 'in', label: 'Cargas' },
              { id: 'out', label: 'Consumos' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTxFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                  txFilter === f.id
                    ? 'bg-amber-600 text-white border-amber-600'
                    : isDark
                    ? 'border-slate-700 text-slate-300'
                    : 'border-slate-300 text-slate-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {visibleTxs.map((tx) => (
            <div key={tx.id} className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${subCls}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                {tx.amountArs >= 0 ? (
                  <ArrowDownLeft className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <ArrowUpRight className="w-4 h-4 text-rose-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold truncate">{tx.concept}</p>
                  <p className={`text-[11px] font-mono tabular-nums ${mutedCls}`}>{tx.dateLabel}</p>
                </div>
              </div>
              <span
                className={`font-mono font-extrabold tabular-nums ${
                  tx.amountArs >= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {tx.amountArs >= 0 ? '+' : ''}ARS$ {tx.amountArs.toLocaleString('es-AR')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. Streaming, Marcador TV & En Vivo (streaming_vivo)
   Diseño único: Consola Broadcast Stadium Scoreboard
   ============================================================================ */
const LiveScoreboardStreamView: React.FC = () => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [homeName, setHomeName] = useState(activeInstitution.crestInitials || 'LOCAL');
  const [awayName, setAwayName] = useState('VISITA');
  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [period, setPeriod] = useState('1º Tiempo');
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [tickerText, setTickerText] = useState('');
  const [highlights, setHighlights] = useState<Array<{ id: string; text: string }>>([]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  const cardCls = isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const subCls = isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className={`rounded-2xl border p-5 space-y-5 ${cardCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500">
            <Tv className="w-4 h-4" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-rose-500">
              <Radio className="w-3.5 h-3.5" />
              <span>TRANSMISIÓN & MARCADOR TV</span>
            </span>
            <p className={`text-xs ${mutedCls}`}>{activeInstitution.name} · Consola de pantalla LED</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${inputCls}`}
          >
            <option value="1º Tiempo">1º Tiempo</option>
            <option value="Entretiempo">Entretiempo</option>
            <option value="2º Tiempo">2º Tiempo</option>
            <option value="Tiempo Extra">Tiempo Extra</option>
          </select>
          <button
            type="button"
            onClick={() => setRunning((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{running ? 'Pausar' : 'Correr Reloj'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSeconds(0);
            }}
            className={`p-1.5 rounded-lg border cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
            title="Reiniciar reloj"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className={`grid grid-cols-3 items-center gap-4 text-center py-6 rounded-2xl border ${subCls}`}>
        <div className="space-y-2">
          <input
            type="text"
            value={homeName}
            onChange={(e) => setHomeName(e.target.value.toUpperCase())}
            className={`w-28 text-center font-display text-sm font-bold bg-transparent border-b mx-auto block ${
              isDark ? 'border-slate-700' : 'border-slate-300'
            }`}
          />
          <p className="font-mono text-4xl sm:text-5xl font-extrabold tabular-nums">{homeScore}</p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setHomeScore((s) => Math.max(0, s - 1))}
              className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
            >
              -1
            </button>
            <button
              type="button"
              onClick={() => setHomeScore((s) => s + 1)}
              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
            >
              +1
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <p className={`font-mono text-xs uppercase ${mutedCls}`}>{period}</p>
          <p className="font-mono text-3xl sm:text-4xl font-extrabold tabular-nums text-rose-500">
            {mins}:{secs}
          </p>
          <p className={`text-[11px] ${mutedCls}`}>Cancha Central HD</p>
        </div>

        <div className="space-y-2">
          <input
            type="text"
            value={awayName}
            onChange={(e) => setAwayName(e.target.value.toUpperCase())}
            className={`w-28 text-center font-display text-sm font-bold bg-transparent border-b mx-auto block ${
              isDark ? 'border-slate-700' : 'border-slate-300'
            }`}
          />
          <p className="font-mono text-4xl sm:text-5xl font-extrabold tabular-nums">{awayScore}</p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setAwayScore((s) => Math.max(0, s - 1))}
              className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
            >
              -1
            </button>
            <button
              type="button"
              onClick={() => setAwayScore((s) => s + 1)}
              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
            >
              +1
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Publicar incidencia en vivo (ej. Gol, cambio, tiempo muerto...)"
            value={tickerText}
            onChange={(e) => setTickerText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && tickerText.trim()) {
                setHighlights((prev) => [
                  { id: `hl_${Date.now()}`, text: `${mins}' — ${tickerText.trim()}` },
                  ...prev,
                ]);
                setTickerText('');
              }
            }}
            className={`flex-1 px-3 py-2 rounded-xl border ${inputCls}`}
          />
          <button
            type="button"
            onClick={() => {
              if (!tickerText.trim()) return;
              setHighlights((prev) => [
                { id: `hl_${Date.now()}`, text: `${mins}' — ${tickerText.trim()}` },
                ...prev,
              ]);
              setTickerText('');
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
          >
            Emitir
          </button>
        </div>
        <div className="space-y-1.5">
          {highlights.map((h) => (
            <div key={h.id} className={`rounded-xl border px-3 py-2 font-medium ${subCls}`}>
              {h.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   6. Metas, Hábitos & Desafíos (objetivos_habitos)
   Diseño único: Matriz Semanal de Rachas 7 Días + Escalera de Objetivos
   ============================================================================ */
interface HabitItem {
  id: string;
  label: string;
  streakDays: number;
  doneToday: boolean;
  weekGrid?: boolean[];
}

interface GoalItem {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
}

const WEEK_DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const DEFAULT_HABITS: HabitItem[] = [];

const DEFAULT_GOALS: GoalItem[] = [];

const GoalsHabitsView: React.FC = () => {
  const { activeInstitution, user, theme } = useSportPro();
  const isDark = theme === 'dark';
  const key = `sp_habits_v1_${activeInstitution.id}_${user?.uid || 'guest'}`;

  const [habits, setHabits] = useState<HabitItem[]>(() => readLocal(`${key}_hb`, DEFAULT_HABITS));
  const [goals, setGoals] = useState<GoalItem[]>(() => readLocal(`${key}_gl`, DEFAULT_GOALS));
  const [newHabit, setNewHabit] = useState('');
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState(10);
  const [newGoalUnit, setNewGoalUnit] = useState('sesiones');

  useEffect(() => {
    writeLocal(`${key}_hb`, habits);
    writeLocal(`${key}_gl`, goals);
  }, [key, habits, goals]);

  const completedToday = habits.filter((h) => h.doneToday).length;
  const pctToday = habits.length > 0 ? Math.round((completedToday / habits.length) * 100) : 0;

  const toggleDayCell = (habitId: string, dayIdx: number) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const grid = h.weekGrid ? [...h.weekGrid] : [false, false, false, false, false, false, h.doneToday];
        grid[dayIdx] = !grid[dayIdx];
        const doneToday = dayIdx === 6 ? grid[6] : h.doneToday;
        const streakDelta = grid[dayIdx] ? 1 : -1;
        return {
          ...h,
          weekGrid: grid,
          doneToday,
          streakDays: Math.max(0, h.streakDays + streakDelta),
        };
      })
    );
  };

  const cardCls = isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="space-y-5">
      {/* Compact Header with Daily Completion Gauge */}
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-500">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Matriz de Hábitos & Metas ({user?.displayName || 'Deportista'})</h2>
            <p className={`text-xs ${mutedCls} tabular-nums`}>
              Hoy: {completedToday}/{habits.length} hábitos ({pctToday}%) · Mejor racha {Math.max(0, ...habits.map((h) => h.streakDays))}d
            </p>
          </div>
        </div>
        <div className="w-48 space-y-1">
          <div className="flex justify-between text-[11px] font-mono font-bold tabular-nums">
            <span>Score Diario</span>
            <span className="text-emerald-500">{pctToday}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-500/20 overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pctToday}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
        {/* Left 7: 7-Day Habit Matrix */}
        <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Tablero Semanal de Rachas</span>
            </h3>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Nuevo hábito diario..."
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newHabit.trim()) {
                  e.preventDefault();
                  setHabits((prev) => [
                    ...prev,
                    { id: `hb_${Date.now()}`, label: newHabit.trim(), streakDays: 1, doneToday: false, weekGrid: [false, false, false, false, false, false, false] },
                  ]);
                  setNewHabit('');
                }
              }}
              className={`flex-1 px-3 py-2 rounded-xl border ${inputCls}`}
            />
            <button
              type="button"
              onClick={() => {
                if (!newHabit.trim()) return;
                setHabits((prev) => [
                  ...prev,
                  { id: `hb_${Date.now()}`, label: newHabit.trim(), streakDays: 1, doneToday: false, weekGrid: [false, false, false, false, false, false, false] },
                ]);
                setNewHabit('');
              }}
              className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold cursor-pointer"
            >
              Agregar
            </button>
          </div>

          <div className="space-y-2">
            {habits.map((h) => {
              const grid = h.weekGrid || [false, false, false, false, false, false, h.doneToday];
              return (
                <div key={h.id} className={`rounded-xl border p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 ${subCls}`}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{h.label}</p>
                    <p className="font-mono text-[10px] text-amber-500 font-bold tabular-nums">{h.streakDays} días de racha</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {WEEK_DAYS.map((dayLabel, idx) => (
                      <button
                        key={dayLabel}
                        type="button"
                        onClick={() => toggleDayCell(h.id, idx)}
                        className={`w-7 h-7 rounded-lg font-mono text-[11px] font-bold border cursor-pointer transition ${
                          grid[idx]
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : isDark
                            ? 'border-slate-700 text-slate-400 hover:border-slate-500'
                            : 'border-slate-300 text-slate-500 hover:border-slate-400'
                        }`}
                      >
                        {dayLabel}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-label="Eliminar hábito"
                      onClick={() => setHabits((prev) => prev.filter((item) => item.id !== h.id))}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5: Quantifiable Goal Ladder */}
        <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="font-display text-sm font-bold flex items-center gap-2">
            <Trophy className="w-4 h-4 text-violet-500" />
            <span>Objetivos Cuantificables</span>
          </h3>

          <div className="grid grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="Nueva meta..."
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              className={`col-span-6 px-3 py-2 rounded-xl border ${inputCls}`}
            />
            <input
              type="number"
              min={1}
              value={newGoalTarget}
              onChange={(e) => {
                const v = Number(e.target.value);
                setNewGoalTarget(Number.isFinite(v) && v >= 1 ? Math.round(v) : 1);
              }}
              className={`col-span-2 px-2 py-2 rounded-xl border font-mono ${inputCls}`}
            />
            <input
              type="text"
              value={newGoalUnit}
              onChange={(e) => setNewGoalUnit(e.target.value)}
              className={`col-span-2 px-2 py-2 rounded-xl border ${inputCls}`}
            />
            <button
              type="button"
              onClick={() => {
                if (!newGoalTitle.trim()) return;
                setGoals((prev) => [
                  {
                    id: `gl_${Date.now()}`,
                    title: newGoalTitle.trim(),
                    current: 0,
                    target: Math.max(1, Number.isFinite(newGoalTarget) ? newGoalTarget : 1),
                    unit: newGoalUnit.trim() || 'pts',
                  },
                  ...prev,
                ]);
                setNewGoalTitle('');
              }}
              className="col-span-2 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold cursor-pointer"
            >
              Crear
            </button>
          </div>

          <div className="space-y-2.5">
            {goals.map((g) => {
              const safeTarget = Math.max(1, g.target || 1);
              const pct = Math.min(100, Math.round((g.current / safeTarget) * 100));
              return (
                <div key={g.id} className={`rounded-xl border p-3 space-y-2 ${subCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{g.title}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono font-bold tabular-nums">
                        {g.current}/{safeTarget} {g.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setGoals((prev) =>
                            prev.map((item) =>
                              item.id === g.id ? { ...item, current: Math.min(safeTarget, item.current + 1) } : item
                            )
                          )
                        }
                        className="px-2 py-0.5 rounded bg-violet-600 text-white font-bold cursor-pointer"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        aria-label="Eliminar meta"
                        onClick={() => setGoals((prev) => prev.filter((item) => item.id !== g.id))}
                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-500/20 overflow-hidden">
                    <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ExtendedFunctionModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const { activeInstitution, user } = useSportPro();
  const scopeKey = `${moduleId}_${activeInstitution.id}_${user?.uid || 'guest'}`;

  switch (moduleId) {
    case 'generador_rutinas':
      return <RoutineGeneratorView key={scopeKey} />;
    case 'reservas_transporte':
      return <TransportCarpoolView key={scopeKey} />;
    case 'check_in_facial_rfid':
      return <TurnstileCheckInView key={scopeKey} />;
    case 'billetera_virtual':
      return <VirtualWalletView key={scopeKey} />;
    case 'streaming_vivo':
      return <LiveScoreboardStreamView key={scopeKey} />;
    case 'objetivos_habitos':
      return <GoalsHabitsView key={scopeKey} />;
    default:
      return <RoutineGeneratorView key={scopeKey} />;
  }
};
