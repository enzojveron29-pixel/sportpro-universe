import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  FolderPlus,
  RefreshCw,
  Shuffle,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ExerciseCatalogItem } from '../../../lib/planningUtils';

interface GeneratedSlot {
  id: string;
  phase: 'Activación' | 'Principal' | 'Accesorios' | 'Vuelta a la calma';
  exercise: ExerciseCatalogItem;
  sets: number;
  reps: string;
  rest: string;
}

interface CircuitGeneratorModalProps {
  isOpen: boolean;
  isDark: boolean;
  exercises: ExerciseCatalogItem[];
  canSaveCollection: boolean;
  onClose: () => void;
  onSaveAsCollection: (name: string, description: string, exerciseIds: string[]) => void;
  onInspectExercise: (ex: ExerciseCatalogItem) => void;
}

type GoalPreset = 'balanced' | 'strength' | 'hypertrophy' | 'metabolic' | 'mobility';

const GOAL_META: Record<GoalPreset, { label: string; sets: number; reps: string; rest: string }> = {
  balanced: { label: 'Mixto / Full Body', sets: 3, reps: '10–12 reps', rest: '60 s' },
  strength: { label: 'Fuerza & Potencia', sets: 4, reps: '4–6 reps', rest: '120 s' },
  hypertrophy: { label: 'Hipertrofia', sets: 4, reps: '8–12 reps', rest: '75 s' },
  metabolic: { label: 'Metabólico / HIIT', sets: 3, reps: '40 s trabajo', rest: '20 s' },
  mobility: { label: 'Movilidad & Activación', sets: 2, reps: '10–12/lado', rest: '30 s' },
};

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const CircuitGeneratorModal: React.FC<CircuitGeneratorModalProps> = ({
  isOpen,
  isDark,
  exercises,
  canSaveCollection,
  onClose,
  onSaveAsCollection,
  onInspectExercise,
}) => {
  const [goal, setGoal] = useState<GoalPreset>('balanced');
  const [durationMin, setDurationMin] = useState<number>(45);
  const [difficulty, setDifficulty] = useState<string>('all');
  const [bodyweightOnly, setBodyweightOnly] = useState(false);
  const [linkedUserFilter, setLinkedUserFilter] = useState<string>('all');
  const [slots, setSlots] = useState<GeneratedSlot[]>([]);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [collectionName, setCollectionName] = useState('');

  const linkedPeople = useMemo(() => {
    const map = new Map<string, string>();
    exercises.forEach((ex) => {
      (ex.linkedUsers || []).forEach((u) => {
        if (!map.has(u.id)) map.set(u.id, u.name);
      });
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [exercises]);

  const eligiblePool = useMemo(() => {
    return exercises.filter((ex) => {
      if (difficulty !== 'all' && ex.difficulty !== difficulty) return false;
      if (bodyweightOnly && !ex.isBodyweight) return false;
      if (linkedUserFilter !== 'all') {
        const hasPerson = (ex.linkedUsers || []).some((u) => u.id === linkedUserFilter);
        if (!hasPerson) return false;
      }
      return true;
    });
  }, [exercises, difficulty, bodyweightOnly, linkedUserFilter]);

  const generateCircuit = () => {
    const pool = eligiblePool.length >= 3 ? eligiblePool : exercises;
    if (pool.length === 0) {
      setSlots([]);
      return;
    }

    const totalCount =
      durationMin <= 20 ? 4 : durationMin <= 30 ? 5 : durationMin <= 45 ? 6 : durationMin <= 60 ? 8 : 10;

    const meta = GOAL_META[goal];
    const warmupCandidates = shuffleArray(
      pool.filter((e) => e.blockType === 'Activación / Movilidad' || e.exerciseType === 'Movilidad / Flexibilidad')
    );
    const recoveryCandidates = shuffleArray(
      pool.filter((e) => e.blockType === 'Recuperación' || e.exerciseType === 'Recuperación')
    );
    const mainCandidates = shuffleArray(
      pool.filter((e) => {
        if (goal === 'strength') return e.blockType === 'Fuerza & Potencia' || e.exerciseType === 'Fuerza';
        if (goal === 'metabolic') return e.blockType === 'Metabólico / Resistencia' || e.exerciseType === 'Cardio / Metabólico';
        if (goal === 'mobility') return e.blockType === 'Activación / Movilidad' || e.blockType === 'Recuperación';
        return e.blockType !== 'Recuperación';
      })
    );
    const fallback = shuffleArray(pool);

    const usedIds = new Set<string>();
    const pick = (lists: ExerciseCatalogItem[][]): ExerciseCatalogItem | null => {
      for (const list of lists) {
        const found = list.find((e) => !usedIds.has(e.id));
        if (found) {
          usedIds.add(found.id);
          return found;
        }
      }
      return null;
    };

    const nextSlots: GeneratedSlot[] = [];

    // 1. Activación
    const w = pick([warmupCandidates, fallback]);
    if (w) {
      nextSlots.push({
        id: `slot_w_${Date.now()}`,
        phase: 'Activación',
        exercise: w,
        sets: 2,
        reps: '8–10 reps / lado',
        rest: '30 s',
      });
    }

    // 2. Bloque Principal + Accesorios
    const bodySlots = Math.max(2, totalCount - 2);
    const mainCount = Math.ceil(bodySlots * 0.65);
    for (let i = 0; i < bodySlots; i += 1) {
      const ex = pick([mainCandidates, fallback]);
      if (!ex) break;
      const isMain = i < mainCount;
      nextSlots.push({
        id: `slot_${i}_${Date.now()}`,
        phase: isMain ? 'Principal' : 'Accesorios',
        exercise: ex,
        sets: isMain ? meta.sets : Math.max(2, meta.sets - 1),
        reps: isMain ? meta.reps : '12–15 reps',
        rest: isMain ? meta.rest : '45 s',
      });
    }

    // 3. Vuelta a la calma
    if (totalCount >= 5) {
      const r = pick([recoveryCandidates, warmupCandidates, fallback]);
      if (r) {
        nextSlots.push({
          id: `slot_r_${Date.now()}`,
          phase: 'Vuelta a la calma',
          exercise: r,
          sets: 1,
          reps: '60 s / estiramiento',
          rest: '—',
        });
      }
    }

    setSlots(nextSlots);
    setSavedNotice(false);
    setCopied(false);
    const personLabel = linkedPeople.find((p) => p.id === linkedUserFilter)?.name;
    setCollectionName(
      `Circuito ${meta.label}${personLabel ? ` · ${personLabel}` : ''} (${durationMin}m)`
    );
  };

  const replaceSlot = (slotId: string) => {
    const used = new Set(slots.map((s) => s.exercise.id));
    const pool = shuffleArray(eligiblePool.length > 0 ? eligiblePool : exercises);
    const replacement = pool.find((e) => !used.has(e.id));
    if (!replacement) return;
    setSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, exercise: replacement } : s))
    );
  };

  const moveSlot = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= slots.length) return;
    setSlots((prev) => {
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const buildPlainText = () => {
    const lines = [
      `Sesión generada: ${GOAL_META[goal].label} · ${durationMin} min`,
      '',
      ...slots.map(
        (s, idx) =>
          `${idx + 1}. [${s.phase}] ${s.exercise.name} (${s.exercise.muscleGroup}) — ${s.sets}×${s.reps} · Descanso: ${s.rest}`
      ),
    ];
    return lines.join('\n');
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(buildPlainText()).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    const headers = ['Orden', 'Fase', 'Código', 'Ejercicio', 'Grupo Muscular', 'Series', 'Reps', 'Descanso', 'Equipamiento'];
    const esc = (v: unknown) => {
      const s = String(v ?? '');
      return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = slots.map((s, i) => [
      i + 1,
      s.phase,
      s.exercise.code,
      s.exercise.name,
      s.exercise.muscleGroup,
      s.sets,
      s.reps,
      s.rest,
      s.exercise.equipment || 'Peso corporal',
    ]);
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `circuito_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  if (!isOpen) return null;

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const boxCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100'
    : 'bg-slate-50 border-slate-200 text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.12] bg-[#121722] px-3 py-2 text-xs text-slate-100 focus:border-[var(--sp-accent)] focus:outline-none'
    : 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[var(--sp-accent)] focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const phaseColor = (p: GeneratedSlot['phase']) =>
    p === 'Activación'
      ? 'text-amber-500 border-amber-500/40 bg-amber-500/10'
      : p === 'Principal'
      ? 'text-rose-500 border-rose-500/40 bg-rose-500/10'
      : p === 'Accesorios'
      ? 'text-sky-500 border-sky-500/40 bg-sky-500/10'
      : 'text-emerald-500 border-emerald-500/40 bg-emerald-500/10';

  return (
    <div className="fixed inset-0 z-[74] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className={`flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}>
        <div className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-500">
              <Sparkles className="h-3.5 w-3.5" />
              Armador Inteligente Local
            </p>
            <h2 className="font-display text-lg font-bold">Generador Rápido de Circuitos</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl p-2 cursor-pointer ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-slate-100'}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Config bar */}
          <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Objetivo</label>
                <select value={goal} onChange={(e) => setGoal(e.target.value as GoalPreset)} className={inputCls}>
                  {(Object.keys(GOAL_META) as GoalPreset[]).map((g) => (
                    <option key={g} value={g}>{GOAL_META[g].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Duración aprox.</label>
                <select value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} className={inputCls}>
                  {[20, 30, 45, 60, 75].map((m) => (
                    <option key={m} value={m}>{m} minutos</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Dificultad</label>
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className={inputCls}>
                  <option value="all">Todas</option>
                  <option value="Inicial">Inicial</option>
                  <option value="Intermedio">Intermedio</option>
                  <option value="Avanzado">Avanzado</option>
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Persona vinculada</label>
                <select value={linkedUserFilter} onChange={(e) => setLinkedUserFilter(e.target.value)} className={inputCls}>
                  <option value="all">Cualquiera ({exercises.length})</option>
                  {linkedPeople.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={bodyweightOnly}
                  onChange={(e) => setBodyweightOnly(e.target.checked)}
                />
                <span>Solo peso corporal / sin equipamiento</span>
              </label>
              <button
                type="button"
                onClick={generateCircuit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 font-bold text-white cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="h-3.5 w-3.5" />
                {slots.length > 0 ? 'Regenerar circuito' : 'Generar circuito'}
              </button>
            </div>
          </div>

          {slots.length === 0 ? (
            <div className={`rounded-2xl border p-10 text-center space-y-2 ${boxCls}`}>
              <p className="font-display text-sm font-bold">
                Elige un objetivo y pulsa «Generar circuito»
              </p>
              <p className={mutedCls}>
                Usa los ejercicios reales de tu biblioteca ({eligiblePool.length} elegibles con el filtro actual) para armar una sesión equilibrada por bloques.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2">
                {slots.map((slot, idx) => (
                  <div
                    key={slot.id}
                    className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${boxCls}`}
                  >
                    <div className="flex items-start gap-3 min-w-[220px] flex-1">
                      <span className="font-mono text-sm font-extrabold text-rose-500 w-5 shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${phaseColor(slot.phase)}`}>
                            {slot.phase}
                          </span>
                          <span className={`font-mono text-[10px] ${mutedCls}`}>{slot.exercise.code}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectExercise(slot.exercise)}
                          className="mt-1 font-display text-sm font-bold text-left hover:text-rose-500 cursor-pointer"
                        >
                          {slot.exercise.name}
                        </button>
                        <p className={`text-[11px] ${mutedCls}`}>
                          {slot.exercise.muscleGroup} · {slot.exercise.equipment || 'Peso corporal'}
                          {slot.exercise.linkedUsers && slot.exercise.linkedUsers.length > 0 && (
                            <span className="ml-1.5 inline-flex items-center gap-1 text-rose-500 font-semibold">
                              <Users className="h-3 w-3" />
                              {slot.exercise.linkedUsers.map((u) => u.name).join(', ')}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-rose-500">
                        {slot.sets}×{slot.reps} · {slot.rest}
                      </span>
                      <button
                        type="button"
                        onClick={() => replaceSlot(slot.id)}
                        className={`rounded-lg border p-1.5 cursor-pointer ${isDark ? 'border-white/[0.12] hover:border-sky-500' : 'border-slate-300 bg-white hover:border-sky-500'}`}
                        title="Cambiar por otro ejercicio"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSlot(idx, -1)}
                        disabled={idx === 0}
                        className={`rounded-lg border p-1.5 cursor-pointer disabled:opacity-30 ${isDark ? 'border-white/[0.12]' : 'border-slate-300 bg-white'}`}
                        title="Subir"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSlot(idx, 1)}
                        disabled={idx === slots.length - 1}
                        className={`rounded-lg border p-1.5 cursor-pointer disabled:opacity-30 ${isDark ? 'border-white/[0.12]' : 'border-slate-300 bg-white'}`}
                        title="Bajar"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${boxCls}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-semibold cursor-pointer ${
                      isDark ? 'border-white/[0.12] hover:border-rose-500' : 'border-slate-300 bg-white hover:border-rose-500'
                    }`}
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copiado' : 'Copiar texto'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-semibold cursor-pointer ${
                      isDark ? 'border-white/[0.12] hover:border-emerald-500' : 'border-slate-300 bg-white hover:border-emerald-500'
                    }`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Exportar CSV
                  </button>
                </div>

                {canSaveCollection && (
                  <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[240px]">
                    <input
                      type="text"
                      value={collectionName}
                      onChange={(e) => setCollectionName(e.target.value)}
                      placeholder="Nombre de colección..."
                      className={`${inputCls} max-w-[240px]`}
                    />
                    <button
                      type="button"
                      disabled={!collectionName.trim() || savedNotice}
                      onClick={() => {
                        onSaveAsCollection(
                          collectionName.trim(),
                          `Generado automáticamente: ${GOAL_META[goal].label} · ${durationMin} min`,
                          slots.map((s) => s.exercise.id)
                        );
                        setSavedNotice(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-3.5 py-2 font-bold text-white cursor-pointer whitespace-nowrap"
                    >
                      {savedNotice ? <Check className="h-3.5 w-3.5" /> : <FolderPlus className="h-3.5 w-3.5" />}
                      {savedNotice ? 'Guardado en Colecciones' : 'Guardar Colección'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
