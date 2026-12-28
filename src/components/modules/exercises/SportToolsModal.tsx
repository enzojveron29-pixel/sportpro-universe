import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Calculator,
  Check,
  Copy,
  Disc,
  Droplets,
  Flame,
  Gauge,
  HeartPulse,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export type SportToolTab = '1rm' | 'plates' | 'pacer' | 'converter' | 'zones' | 'tests' | 'hydration' | 'ramp';

export interface SportToolsInitialPreset {
  exerciseName?: string;
  tempo?: string;
  restSec?: number;
  weightKg?: number;
  reps?: number;
}

interface SportToolsModalProps {
  isOpen: boolean;
  isDark: boolean;
  initialTab?: SportToolTab;
  preset?: SportToolsInitialPreset | null;
  onClose: () => void;
}

const PLATE_SPECS: Array<{ kg: number; color: string; heightPct: number; widthPx: number; labelColor: string }> = [
  { kg: 25, color: '#DC2626', heightPct: 96, widthPx: 18, labelColor: '#FFFFFF' },
  { kg: 20, color: '#2563EB', heightPct: 92, widthPx: 16, labelColor: '#FFFFFF' },
  { kg: 15, color: '#EAB308', heightPct: 82, widthPx: 14, labelColor: '#0F172A' },
  { kg: 10, color: '#16A34A', heightPct: 70, widthPx: 12, labelColor: '#FFFFFF' },
  { kg: 5, color: '#F8FAFC', heightPct: 54, widthPx: 10, labelColor: '#0F172A' },
  { kg: 2.5, color: '#1E293B', heightPct: 44, widthPx: 9, labelColor: '#FFFFFF' },
  { kg: 1.25, color: '#94A3B8', heightPct: 36, widthPx: 8, labelColor: '#0F172A' },
];

const RPE_MULTIPLIERS: Record<number, number[]> = {
  // rpe -> %1RM aproximado para reps 1..10 (índice 0 = 1 rep)
  10: [1.0, 0.955, 0.922, 0.892, 0.863, 0.837, 0.811, 0.786, 0.762, 0.739],
  9.5: [0.978, 0.939, 0.907, 0.878, 0.85, 0.824, 0.799, 0.774, 0.751, 0.723],
  9: [0.955, 0.922, 0.892, 0.863, 0.837, 0.811, 0.786, 0.762, 0.739, 0.707],
  8.5: [0.939, 0.907, 0.878, 0.85, 0.824, 0.799, 0.774, 0.751, 0.723, 0.694],
  8: [0.922, 0.892, 0.863, 0.837, 0.811, 0.786, 0.762, 0.739, 0.707, 0.68],
  7.5: [0.907, 0.878, 0.85, 0.824, 0.799, 0.774, 0.751, 0.723, 0.694, 0.667],
  7: [0.892, 0.863, 0.837, 0.811, 0.786, 0.762, 0.739, 0.707, 0.68, 0.653],
  6.5: [0.878, 0.85, 0.824, 0.799, 0.774, 0.751, 0.723, 0.694, 0.667, 0.64],
};

function parseTempoString(raw?: string): [number, number, number, number] {
  if (!raw) return [3, 1, 1, 0];
  const parts = raw
    .toUpperCase()
    .split(/[-–/\s]+/)
    .slice(0, 4)
    .map((tok) => {
      if (tok === 'X') return 1;
      const n = Number(tok);
      return Number.isFinite(n) && n >= 0 ? Math.min(10, Math.round(n)) : 1;
    });
  while (parts.length < 4) parts.push(0);
  return [parts[0] || 2, parts[1] || 0, parts[2] || 1, parts[3] || 0];
}

function playSoftBeep(freq = 660, durationMs = 110) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    window.setTimeout(() => void ctx.close().catch(() => undefined), durationMs + 60);
  } catch {
    // audio blocked or unavailable
  }
}

export const SportToolsModal: React.FC<SportToolsModalProps> = ({
  isOpen,
  isDark,
  initialTab = '1rm',
  preset,
  onClose,
}) => {
  const [tab, setTab] = useState<SportToolTab>(initialTab);

  // 1RM Calculator state
  const [weightInput, setWeightInput] = useState<number>(preset?.weightKg || 80);
  const [repsInput, setRepsInput] = useState<number>(preset?.reps || 6);
  const [rpeInput, setRpeInput] = useState<number>(10);
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [roundStep, setRoundStep] = useState<number>(2.5);

  // Plate loader state
  const [targetBarWeight, setTargetBarWeight] = useState<number>(preset?.weightKg || 100);
  const [barWeight, setBarWeight] = useState<number>(20);
  const [enabledPlates, setEnabledPlates] = useState<number[]>([25, 20, 15, 10, 5, 2.5, 1.25]);

  // Tempo & Rest / HIIT pacer state
  const [tempoPhases, setTempoPhases] = useState<[number, number, number, number]>(() =>
    parseTempoString(preset?.tempo)
  );
  const [tempoRunning, setTempoRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseSecLeft, setPhaseSecLeft] = useState(0);
  const [repCount, setRepCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [restPresetSec, setRestPresetSec] = useState<number>(preset?.restSec || 90);
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(preset?.restSec || 90);
  const [restRunning, setRestRunning] = useState(false);

  // HIIT / Interval timer
  const [hiitMode, setHiitMode] = useState<'rest' | 'interval'>('rest');
  const [workSec, setWorkSec] = useState(40);
  const [pauseSec, setPauseSec] = useState(20);
  const [totalRounds, setTotalRounds] = useState(6);
  const [currentRound, setCurrentRound] = useState(1);
  const [isWorkPhase, setIsWorkPhase] = useState(true);

  // Unit converter state
  const [convKg, setConvKg] = useState(80);
  const [convKmh, setConvKmh] = useState(14);
  const [convJumpCm, setConvJumpCm] = useState(42);
  const [convMeters, setConvMeters] = useState(1000);
  const [convBodyKg, setConvBodyKg] = useState(74);

  // HR & VAM Zones state
  const [age, setAge] = useState(24);
  const [hrMaxOverride, setHrMaxOverride] = useState<number>(0);
  const [hrRest, setHrRest] = useState(56);
  const [vamKmh, setVamKmh] = useState(16.5);

  // Physical Tests state
  const [cooperMeters, setCooperMeters] = useState(2650);
  const [cmjCm, setCmjCm] = useState(40);
  const [sjCm, setSjCm] = useState(34);
  const [anthroWeightKg, setAnthroWeightKg] = useState(74);
  const [anthroHeightCm, setAnthroHeightCm] = useState(178);
  const [anthroWaistCm, setAnthroWaistCm] = useState(80);

  // Energy & Hydration state
  const [bioSex, setBioSex] = useState<'M' | 'F'>('M');
  const [activityFactor, setActivityFactor] = useState(1.55);
  const [goalMode, setGoalMode] = useState<'cut' | 'maintain' | 'bulk'>('maintain');
  const [preWeightKg, setPreWeightKg] = useState(74.2);
  const [postWeightKg, setPostWeightKg] = useState(73.4);
  const [fluidIntakeL, setFluidIntakeL] = useState(0.5);
  const [sessionMin, setSessionMin] = useState(75);

  // RAMP Warm-up Generator state
  const [rampFocus, setRampFocus] = useState<'fuerza' | 'velocidad' | 'colectivo' | 'resistencia' | 'movilidad'>('colectivo');
  const [rampMinutes, setRampMinutes] = useState<8 | 12 | 15>(12);
  const [rampCopied, setRampCopied] = useState(false);

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    if (preset?.tempo) {
      setTempoPhases(parseTempoString(preset.tempo));
    }
    if (preset?.restSec && preset.restSec > 0) {
      setRestPresetSec(preset.restSec);
      setRestSecondsLeft(preset.restSec);
      setRestRunning(false);
    }
    if (preset?.weightKg && preset.weightKg > 0) {
      setWeightInput(preset.weightKg);
      setTargetBarWeight(preset.weightKg);
    }
    if (preset?.reps && preset.reps > 0) {
      setRepsInput(Math.min(20, preset.reps));
    }
  }, [isOpen, initialTab, preset]);

  // Tempo engine
  useEffect(() => {
    if (!tempoRunning || !isOpen) return;
    const activePhases = tempoPhases;
    const findNextNonZero = (start: number): { idx: number; looped: boolean } => {
      for (let step = 0; step < 4; step += 1) {
        const idx = (start + step) % 4;
        if (activePhases[idx] > 0) {
          return { idx, looped: start + step >= 4 };
        }
      }
      return { idx: 0, looped: true };
    };

    const timer = window.setInterval(() => {
      setPhaseSecLeft((prev) => {
        if (prev > 1) {
          return prev - 1;
        }
        const next = findNextNonZero(phaseIdx + 1);
        setPhaseIdx(next.idx);
        if (next.looped) {
          setRepCount((r) => r + 1);
          if (soundRef.current) playSoftBeep(880, 120);
        } else if (soundRef.current) {
          playSoftBeep(next.idx === 2 ? 720 : 520, 75);
        }
        return activePhases[next.idx] || 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tempoRunning, phaseIdx, tempoPhases, isOpen]);

  // Rest / HIIT interval engine
  useEffect(() => {
    if (!restRunning || !isOpen) return;
    const timer = window.setInterval(() => {
      setRestSecondsLeft((prev) => {
        if (prev > 1) {
          if (prev <= 4 && soundRef.current) playSoftBeep(480, 60);
          return prev - 1;
        }
        if (hiitMode === 'rest') {
          if (soundRef.current) playSoftBeep(920, 260);
          setRestRunning(false);
          return 0;
        }
        // Interval mode
        if (isWorkPhase) {
          if (soundRef.current) playSoftBeep(440, 220);
          setIsWorkPhase(false);
          return Math.max(5, pauseSec);
        }
        if (currentRound >= totalRounds) {
          if (soundRef.current) playSoftBeep(980, 320);
          setRestRunning(false);
          return 0;
        }
        if (soundRef.current) playSoftBeep(820, 180);
        setCurrentRound((r) => r + 1);
        setIsWorkPhase(true);
        return Math.max(5, workSec);
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restRunning, hiitMode, isWorkPhase, currentRound, totalRounds, workSec, pauseSec, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const calc1rm = useMemo(() => {
    const w = Math.max(0, Number(weightInput) || 0);
    const r = Math.max(1, Math.min(20, Math.round(Number(repsInput) || 1)));
    const epley = r === 1 ? w : w * (1 + r / 30);
    const brzycki = r === 1 ? w : w * (36 / Math.max(1, 37 - r));
    const lombardi = r === 1 ? w : w * Math.pow(r, 0.1);
    const rpeRow = RPE_MULTIPLIERS[rpeInput];
    const rpeEst = rpeRow && r <= 10 ? w / rpeRow[r - 1] : epley;
    const avg = (epley + brzycki + lombardi) / 3;
    const primary = rpeInput < 10 && r <= 10 ? rpeEst : avg;
    const round = (v: number) => Math.round(v / roundStep) * roundStep;

    const zones = [
      { pct: 95, reps: '1–2', zone: 'Fuerza Máxima / Pico' },
      { pct: 90, reps: '2–3', zone: 'Fuerza Máxima' },
      { pct: 85, reps: '4–6', zone: 'Fuerza / Hipertrofia' },
      { pct: 80, reps: '6–8', zone: 'Hipertrofia Pesada' },
      { pct: 75, reps: '8–10', zone: 'Hipertrofia' },
      { pct: 70, reps: '10–12', zone: 'Hipertrofia / Volumen' },
      { pct: 60, reps: '12–15', zone: 'Resistencia / Potencia' },
      { pct: 50, reps: '15+', zone: 'Técnica / Velocidad' },
    ].map((z) => ({
      ...z,
      weight: round((primary * z.pct) / 100),
    }));

    const warmup = [
      { label: 'Serie 1 · Activación', pct: 40, reps: '8 reps', weight: round(primary * 0.4) },
      { label: 'Serie 2 · Movilidad', pct: 55, reps: '5 reps', weight: round(primary * 0.55) },
      { label: 'Serie 3 · Aproximación', pct: 70, reps: '3 reps', weight: round(primary * 0.7) },
      { label: 'Serie 4 · Activación neural', pct: 82, reps: '1–2 reps', weight: round(primary * 0.82) },
    ];

    return {
      epley: round(epley),
      brzycki: round(brzycki),
      lombardi: round(lombardi),
      primary: round(primary),
      zones,
      warmup,
    };
  }, [weightInput, repsInput, rpeInput, roundStep]);

  const plateBreakdown = useMemo(() => {
    const target = Math.max(barWeight, Number(targetBarWeight) || barWeight);
    const perSideRaw = (target - barWeight) / 2;
    let remaining = perSideRaw + 0.0001;
    const available = PLATE_SPECS.filter((p) => enabledPlates.includes(p.kg)).sort(
      (a, b) => b.kg - a.kg
    );
    const plates: Array<{ kg: number; count: number; color: string; heightPct: number; widthPx: number; labelColor: string }> = [];
    for (const spec of available) {
      const cnt = Math.floor(remaining / spec.kg);
      if (cnt > 0) {
        plates.push({ ...spec, count: cnt });
        remaining -= cnt * spec.kg;
      }
    }
    const perSideActual = plates.reduce((sum, p) => sum + p.kg * p.count, 0);
    const totalActual = barWeight + perSideActual * 2;
    const flatPlates = plates.flatMap((p) =>
      Array.from({ length: p.count }, (_, idx) => ({ ...p, key: `${p.kg}_${idx}` }))
    );
    return {
      perSideRaw,
      perSideActual,
      totalActual,
      diff: Number((totalActual - target).toFixed(2)),
      plates,
      flatPlates,
    };
  }, [targetBarWeight, barWeight, enabledPlates]);

  const paceMetrics = useMemo(() => {
    const v = Math.max(1, Number(convKmh) || 1);
    const minPerKm = 60 / v;
    const fmt = (mins: number) => {
      const totalSec = Math.round(mins * 60);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      return h > 0
        ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
        : `${m}:${String(s).padStart(2, '0')}`;
    };
    const sayersW = Math.round(60.7 * convJumpCm + 45.3 * convBodyKg - 2055);
    return {
      paceStr: fmt(minPerKm),
      t1k: fmt(minPerKm),
      t5k: fmt(minPerKm * 5),
      t10k: fmt(minPerKm * 10),
      t21k: fmt(minPerKm * 21.0975),
      sayersW: Math.max(0, sayersW),
    };
  }, [convKmh, convJumpCm, convBodyKg]);

  const hrZones = useMemo(() => {
    const hrMax = hrMaxOverride > 100 ? hrMaxOverride : Math.round(208 - 0.7 * age);
    const hrr = Math.max(40, hrMax - hrRest);
    const defs = [
      { id: 'Z1', name: 'Recuperación', lo: 0.5, hi: 0.6, color: '#94A3B8' },
      { id: 'Z2', name: 'Aeróbico Base', lo: 0.6, hi: 0.7, color: '#38BDF8' },
      { id: 'Z3', name: 'Tempo / Aeróbico', lo: 0.7, hi: 0.8, color: '#22C55E' },
      { id: 'Z4', name: 'Umbral Lactato', lo: 0.8, hi: 0.9, color: '#F59E0B' },
      { id: 'Z5', name: 'VO2 Máx / Neuromuscular', lo: 0.9, hi: 1.0, color: '#EF4444' },
    ];
    return {
      hrMax,
      zones: defs.map((z) => ({
        ...z,
        minBpm: Math.round(hrRest + hrr * z.lo),
        maxBpm: Math.round(hrRest + hrr * z.hi),
      })),
    };
  }, [age, hrMaxOverride, hrRest]);

  const vamZones = useMemo(() => {
    const base = Math.max(6, Number(vamKmh) || 12);
    const defs = [
      { label: 'Regenerativo', pct: 65 },
      { label: 'Aeróbico Extensivo', pct: 75 },
      { label: 'Umbral Anaeróbico', pct: 85 },
      { label: 'Potencia Aeróbica', pct: 95 },
      { label: 'VAM Exacta', pct: 100 },
      { label: 'Supramáximo', pct: 110 },
    ];
    const fmt = (sec: number) => {
      const s = Math.round(sec);
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    return defs.map((d) => {
      const kmh = (base * d.pct) / 100;
      const sec400 = (0.4 / kmh) * 3600;
      const sec1000 = (1 / kmh) * 3600;
      return { ...d, kmh: kmh.toFixed(1), t400: fmt(sec400), t1000: fmt(sec1000) };
    });
  }, [vamKmh]);

  const physicalTests = useMemo(() => {
    const dist = Math.max(400, Number(cooperMeters) || 0);
    const vo2max = Math.max(15, (dist - 504.9) / 44.73);
    const vamEst = dist / 200; // 12 min = 0.2 h -> dist(km)/0.2 = dist/200
    const cooperLevel =
      vo2max >= 55
        ? { label: 'Excelente / Élite', color: 'text-emerald-500' }
        : vo2max >= 48
        ? { label: 'Muy Bueno', color: 'text-sky-500' }
        : vo2max >= 40
        ? { label: 'Bueno / Promedio', color: 'text-amber-500' }
        : { label: 'A Mejorar', color: 'text-rose-500' };

    const safeSj = Math.max(5, Number(sjCm) || 5);
    const safeCmj = Math.max(5, Number(cmjCm) || 5);
    const elasticIndexPct = ((safeCmj - safeSj) / safeSj) * 100;
    const cmjSjRatio = safeCmj / safeSj;
    const elasticNote =
      elasticIndexPct >= 15
        ? 'Perfil reactivo: gran aprovechamiento del ciclo estiramiento-acortamiento (priorizar fuerza máxima).'
        : elasticIndexPct >= 8
        ? 'Perfil equilibrado entre fuerza contráctil y componente elástico.'
        : 'Perfil de fuerza pura: gran margen para desarrollar pliometría y velocidad reactiva.';

    const hM = Math.max(1, (Number(anthroHeightCm) || 170) / 100);
    const w = Math.max(20, Number(anthroWeightKg) || 70);
    const bmi = w / (hM * hM);
    const whtr = (Number(anthroWaistCm) || 75) / (hM * 100);
    const whtrNote =
      whtr < 0.43
        ? 'Bajo'
        : whtr <= 0.5
        ? 'Óptimo deportivo'
        : whtr <= 0.57
        ? 'Precaución cardiometabólica'
        : 'Elevado';

    return {
      vo2max: vo2max.toFixed(1),
      vamEst: vamEst.toFixed(1),
      cooperLevel,
      elasticIndexPct: elasticIndexPct.toFixed(1),
      cmjSjRatio: cmjSjRatio.toFixed(2),
      elasticNote,
      bmi: bmi.toFixed(1),
      whtr: whtr.toFixed(2),
      whtrNote,
    };
  }, [cooperMeters, cmjCm, sjCm, anthroWeightKg, anthroHeightCm, anthroWaistCm]);

  const nutritionStats = useMemo(() => {
    const w = Math.max(25, Number(anthroWeightKg) || 70);
    const h = Math.max(120, Number(anthroHeightCm) || 175);
    const a = Math.max(10, Number(age) || 24);
    const bmr = 10 * w + 6.25 * h - 5 * a + (bioSex === 'M' ? 5 : -161);
    const tdee = bmr * activityFactor;
    const targetKcal =
      goalMode === 'cut' ? tdee - 350 : goalMode === 'bulk' ? tdee + 300 : tdee;
    const proteinG = Math.round(w * (goalMode === 'cut' ? 2.1 : goalMode === 'bulk' ? 1.8 : 1.7));
    const fatG = Math.round((targetKcal * 0.25) / 9);
    const carbsG = Math.max(60, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));

    const pre = Math.max(20, Number(preWeightKg) || 70);
    const post = Math.max(20, Number(postWeightKg) || 69.5);
    const intake = Math.max(0, Number(fluidIntakeL) || 0);
    const durH = Math.max(0.25, (Number(sessionMin) || 60) / 60);
    const totalLossL = Math.max(0, pre - post + intake);
    const sweatRateLH = totalLossL / durH;
    const dehydPct = pre > 0 ? (Math.max(0, pre - post) / pre) * 100 : 0;
    const rehydrateL = Math.max(0, pre - post) * 1.35;

    return {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      targetKcal: Math.round(targetKcal),
      proteinG,
      fatG,
      carbsG,
      totalLossL: totalLossL.toFixed(2),
      sweatRateLH: sweatRateLH.toFixed(2),
      dehydPct: dehydPct.toFixed(1),
      rehydrateL: rehydrateL.toFixed(2),
    };
  }, [anthroWeightKg, anthroHeightCm, age, bioSex, activityFactor, goalMode, preWeightKg, postWeightKg, fluidIntakeL, sessionMin]);

  const rampPlan = useMemo(() => {
    const splits =
      rampMinutes === 8
        ? [2, 2, 2, 2]
        : rampMinutes === 15
        ? [4, 4, 4, 3]
        : [3, 3, 3, 3];
    const presets: Record<typeof rampFocus, { title: string; r: string[]; a: string[]; m: string[]; p: string[] }> = {
      fuerza: {
        title: 'Fuerza Máxima / Gimnasio',
        r: ['2 min bici/remo suave a ritmo progresivo', 'Skipping bajo + desplazamientos laterales'],
        a: ['Puente de glúteo unilateral (2×8 c/lado)', 'Dead bug controlado (2×6 c/lado)', 'Band pull-apart o rotación externa (2×12)'],
        m: ['World’s Greatest Stretch (5 c/lado)', 'Dorsiflexión de tobillo en pared (2×8 c/lado)', 'Movilidad torácica en cuadrupedia (8 c/lado)'],
        p: ['3 saltos verticales CMJ submáximos (80%)', '2 series de aproximación rápidas con barra vacía'],
      },
      velocidad: {
        title: 'Velocidad & Agilidad',
        r: ['Trote progresivo 20m + vuelta caminando', 'Talones a glúteos y rodillas arriba en 15m'],
        a: ['Monster walks con banda (2×10)', 'Plancha con elevación de cadera (2×20s)', 'Isometría de isquiotibiales en talón (2×15s)'],
        m: ['Estocada con rotación + extensión de cadera', 'Aductores dinámicos en cuadrupedia', 'Péndulos frontales y laterales de pierna'],
        p: ['2×20m progresiones al 75–85%', '2×10m salidas reactivas a señal visual/sonora', 'Pogo jumps reactivos (2×6)'],
      },
      colectivo: {
        title: 'Deportes Colectivos / Cancha',
        r: ['Trote libre multi-direccional con cambios de ritmo', 'Desplazamientos defensivos y cruces de pasos'],
        a: ['Aductores Copenhague corto (2×15s c/lado)', 'Equilibrio monopodal con toque cruzado (2×6)', 'Retracciones escapulares / core anti-rotación'],
        m: ['90/90 transiciones de cadera (8 reps)', 'Estocada lateral dinámica (6 c/lado)', 'Movilidad de hombro y columna dorsal'],
        p: ['Rondos cortos de alta activación o aceleraciones de 10m', 'Saltos laterales de frenada y salida (2×4 c/lado)'],
      },
      resistencia: {
        title: 'Resistencia / Carrera Aeróbica',
        r: ['Carrera continua muy suave (Z1)', 'Elevación de pulsaciones progresiva hasta Z2'],
        a: ['Elevación de gemelos excéntrica (2×10)', 'Activación de glúteo medio lateral (2×10)', 'Core frontal en plancha (2×25s)'],
        m: ['Rotaciones de tobillo y cadera', 'Zancadas cortas con brazos arriba', 'Oscilaciones suaves de hombros'],
        p: ['3 rectas progresivas de 60m al 75–80% VAM', 'Drills de técnica de carrera (skipping/zarpazo)'],
      },
      movilidad: {
        title: 'Movilidad & Regenerativo',
        r: ['Caminata rápida o bicicleta suave sin impacto', 'Respiración diafragmática 4-4-6'],
        a: ['Activación escapular en Y-T-W (2×8)', 'Glúteo medio en almeja controlada (2×10)', 'Bird-dog con pausa de 2s (2×6)'],
        m: ['Cat-Cow segmentado (10 reps)', 'Aperturas de libro torácicas (8 c/lado)', 'Sentadilla profunda asistida con balanceo'],
        p: ['Flujo dinámico continuo sin fatiga', 'Caminata de retorno y estiramiento activo suave'],
      },
    };
    const chosen = presets[rampFocus];
    return {
      title: chosen.title,
      phases: [
        { code: 'R', name: 'Elevar (Raise)', min: splits[0], color: '#F59E0B', items: chosen.r },
        { code: 'A', name: 'Activar (Activate)', min: splits[1], color: '#10B981', items: chosen.a },
        { code: 'M', name: 'Movilizar (Mobilize)', min: splits[2], color: '#3B82F6', items: chosen.m },
        { code: 'P', name: 'Potenciar (Potentiate)', min: splits[3], color: '#E11D48', items: chosen.p },
      ],
    };
  }, [rampFocus, rampMinutes]);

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

  const tabs: Array<{ id: SportToolTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: '1rm', label: 'Calculadora 1RM', icon: Calculator },
    { id: 'plates', label: 'Discos Barra', icon: Disc },
    { id: 'pacer', label: 'Tempo & HIIT', icon: Timer },
    { id: 'zones', label: 'Zonas FC / VAM', icon: HeartPulse },
    { id: 'tests', label: 'Tests Físicos', icon: Gauge },
    { id: 'hydration', label: 'Gasto & Agua', icon: Droplets },
    { id: 'ramp', label: 'Calentamiento RAMP', icon: Flame },
    { id: 'converter', label: 'Conversores', icon: Repeat },
  ];

  const phaseNames = ['Excéntrica (Bajar)', 'Pausa Abajo', 'Concéntrica (Subir)', 'Pausa Arriba'];
  const phaseColors = ['#3B82F6', '#F59E0B', '#10B981', '#8B5CF6'];

  const startTempo = () => {
    const firstNonZero = tempoPhases.findIndex((p) => p > 0);
    const idx = firstNonZero >= 0 ? firstNonZero : 0;
    setPhaseIdx(idx);
    setPhaseSecLeft(tempoPhases[idx] || 1);
    setRepCount(0);
    setTempoRunning(true);
    if (soundRef.current) playSoftBeep(700, 90);
  };

  const togglePlate = (kg: number) => {
    setEnabledPlates((prev) =>
      prev.includes(kg)
        ? prev.length > 1
          ? prev.filter((k) => k !== kg)
          : prev
        : [...prev, kg]
    );
  };

  const fmtClock = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className={`flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}>
        {/* Header */}
        <div className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-500">
              <Activity className="h-3.5 w-3.5" />
              Herramientas Deportivas Interactivas
            </p>
            <h2 className="font-display text-lg font-bold truncate">
              {preset?.exerciseName ? `Utilidades · ${preset.exerciseName}` : 'Laboratorio Rápido de Carga, Tempo y Zonas'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl p-2 cursor-pointer ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-slate-100'}`}
            aria-label="Cerrar herramientas"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className={`flex items-center gap-1.5 overflow-x-auto border-b px-5 py-2.5 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                  active
                    ? 'bg-rose-600 text-white shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/[0.06]'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* TAB 1: 1RM Calculator */}
          {tab === '1rm' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Peso levantado</label>
                  <input
                    type="number"
                    min={1}
                    step={0.5}
                    value={weightInput}
                    onChange={(e) => setWeightInput(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Repeticiones</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={repsInput}
                    onChange={(e) => setRepsInput(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>RPE (RIR)</label>
                  <select
                    value={rpeInput}
                    onChange={(e) => setRpeInput(Number(e.target.value))}
                    className={inputCls}
                  >
                    {[10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5].map((r) => (
                      <option key={r} value={r}>
                        RPE {r} (RIR {10 - r})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Unidad</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as 'kg' | 'lb')}
                    className={inputCls}
                  >
                    <option value="kg">Kilogramos (kg)</option>
                    <option value="lb">Libras (lb)</option>
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Redondeo</label>
                  <select
                    value={roundStep}
                    onChange={(e) => setRoundStep(Number(e.target.value))}
                    className={inputCls}
                  >
                    <option value={1}>± 1 {unit}</option>
                    <option value={2.5}>± 2.5 {unit}</option>
                    <option value={5}>± 5 {unit}</option>
                  </select>
                </div>
              </div>

              {/* 1RM Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className={`rounded-2xl border p-3.5 ${boxCls}`}>
                  <p className={`text-[10px] font-bold uppercase ${mutedCls}`}>1RM Estimado Principal</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-rose-500 tabular-nums">
                    {calc1rm.primary} {unit}
                  </p>
                </div>
                <div className={`rounded-2xl border p-3.5 ${boxCls}`}>
                  <p className={`text-[10px] font-bold uppercase ${mutedCls}`}>Fórmula Epley</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums">{calc1rm.epley} {unit}</p>
                </div>
                <div className={`rounded-2xl border p-3.5 ${boxCls}`}>
                  <p className={`text-[10px] font-bold uppercase ${mutedCls}`}>Fórmula Brzycki</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums">{calc1rm.brzycki} {unit}</p>
                </div>
                <div className={`rounded-2xl border p-3.5 ${boxCls}`}>
                  <p className={`text-[10px] font-bold uppercase ${mutedCls}`}>Fórmula Lombardi</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums">{calc1rm.lombardi} {unit}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className={`rounded-2xl border overflow-hidden lg:col-span-7 ${boxCls}`}>
                  <div className={`px-4 py-2.5 border-b font-bold ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
                    Tabla de Porcentajes y Zonas de Trabajo
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className={`text-[10px] uppercase ${mutedCls}`}>
                        <tr>
                          <th className="px-4 py-2">% 1RM</th>
                          <th className="px-4 py-2">Peso</th>
                          <th className="px-4 py-2">Reps</th>
                          <th className="px-4 py-2">Zona</th>
                          <th className="px-4 py-2 text-right">Barra</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
                        {calc1rm.zones.map((z) => (
                          <tr key={z.pct}>
                            <td className="px-4 py-2 font-mono font-bold text-rose-500">{z.pct}%</td>
                            <td className="px-4 py-2 font-mono font-bold tabular-nums">{z.weight} {unit}</td>
                            <td className="px-4 py-2 font-mono">{z.reps}</td>
                            <td className="px-4 py-2">{z.zone}</td>
                            <td className="px-4 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setTargetBarWeight(unit === 'lb' ? Math.round(z.weight * 0.453592) : z.weight);
                                  setTab('plates');
                                }}
                                className="text-[11px] font-semibold text-sky-500 hover:underline cursor-pointer whitespace-nowrap"
                              >
                                Cargar discos
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className={`rounded-2xl border p-4 space-y-2.5 lg:col-span-5 ${boxCls}`}>
                  <p className="font-bold">Rampa Sugerida de Calentamiento</p>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Progresión gradual para preparar sistema nervioso y articulaciones sin acumular fatiga.
                  </p>
                  <div className="space-y-2 pt-1">
                    {calc1rm.warmup.map((w) => (
                      <div
                        key={w.label}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                          isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div>
                          <p className="font-semibold">{w.label}</p>
                          <p className={`text-[10px] ${mutedCls}`}>{w.pct}% · {w.reps}</p>
                        </div>
                        <span className="font-mono text-sm font-extrabold text-rose-500 tabular-nums">
                          {w.weight} {unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Olympic Plate Loader */}
          {tab === 'plates' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Peso total objetivo (kg)</label>
                  <input
                    type="number"
                    min={barWeight}
                    step={1.25}
                    value={targetBarWeight}
                    onChange={(e) => setTargetBarWeight(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>Tipo de barra</label>
                  <select
                    value={barWeight}
                    onChange={(e) => setBarWeight(Number(e.target.value))}
                    className={inputCls}
                  >
                    <option value={20}>Barra Olímpica (20 kg)</option>
                    <option value={15}>Barra Femenina (15 kg)</option>
                    <option value={10}>Barra Técnica (10 kg)</option>
                    <option value={7.5}>Barra Z / EZ (7.5 kg)</option>
                  </select>
                </div>
                <div className={`rounded-xl border px-3 py-2 flex flex-col justify-center ${boxCls}`}>
                  <span className={`text-[10px] uppercase font-bold ${mutedCls}`}>Por cada lado</span>
                  <span className="font-mono text-lg font-extrabold text-rose-500 tabular-nums">
                    {plateBreakdown.perSideActual.toFixed(2).replace(/\.00$/, '')} kg
                  </span>
                </div>
              </div>

              {/* Quick weights */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`text-[11px] font-semibold mr-1 ${mutedCls}`}>Atajos:</span>
                {[40, 60, 80, 100, 120, 140, 160, 180, 200].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setTargetBarWeight(w)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer ${
                      targetBarWeight === w
                        ? 'bg-rose-600 border-rose-600 text-white'
                        : isDark
                        ? 'border-white/[0.12] hover:border-rose-500'
                        : 'border-slate-300 bg-white hover:border-rose-500'
                    }`}
                  >
                    {w} kg
                  </button>
                ))}
              </div>

              {/* Available plate toggles */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`text-[11px] font-semibold mr-1 ${mutedCls}`}>Discos disponibles:</span>
                {PLATE_SPECS.map((p) => {
                  const active = enabledPlates.includes(p.kg);
                  return (
                    <button
                      key={p.kg}
                      type="button"
                      onClick={() => togglePlate(p.kg)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer transition ${
                        active
                          ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                          : isDark
                          ? 'border-white/[0.08] text-slate-500 line-through'
                          : 'border-slate-200 text-slate-400 line-through'
                      }`}
                    >
                      {p.kg} kg
                    </button>
                  );
                })}
              </div>

              {/* Visual Barbell Preview */}
              <div className={`rounded-2xl border p-6 space-y-4 ${boxCls}`}>
                <div className="flex items-center justify-center h-40">
                  {/* Left plates (mirrored) */}
                  <div className="flex items-center justify-end gap-1 h-full flex-1">
                    {[...plateBreakdown.flatPlates].reverse().map((p) => (
                      <div
                        key={`l_${p.key}`}
                        className="rounded-md border border-black/30 flex items-center justify-center shadow-sm"
                        style={{
                          backgroundColor: p.color,
                          width: `${p.widthPx}px`,
                          height: `${p.heightPct}%`,
                          color: p.labelColor,
                        }}
                        title={`${p.kg} kg`}
                      >
                        <span className="text-[8px] font-mono font-extrabold -rotate-90 whitespace-nowrap">
                          {p.kg}
                        </span>
                      </div>
                    ))}
                  </div>
                  {/* Bar shaft */}
                  <div className="h-3.5 w-24 sm:w-40 bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 rounded-sm border border-slate-700/40 shrink-0" />
                  {/* Right plates */}
                  <div className="flex items-center justify-start gap-1 h-full flex-1">
                    {plateBreakdown.flatPlates.map((p) => (
                      <div
                        key={`r_${p.key}`}
                        className="rounded-md border border-black/30 flex items-center justify-center shadow-sm"
                        style={{
                          backgroundColor: p.color,
                          width: `${p.widthPx}px`,
                          height: `${p.heightPct}%`,
                          color: p.labelColor,
                        }}
                        title={`${p.kg} kg`}
                      >
                        <span className="text-[8px] font-mono font-extrabold -rotate-90 whitespace-nowrap">
                          {p.kg}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 border-[var(--sp-border)]">
                  <div className="flex flex-wrap gap-2">
                    {plateBreakdown.plates.length === 0 ? (
                      <span className={mutedCls}>Solo la barra ({barWeight} kg).</span>
                    ) : (
                      plateBreakdown.plates.map((p) => (
                        <span
                          key={p.kg}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono font-bold text-[11px] ${
                            isDark ? 'border-white/[0.12] bg-[#121722]' : 'border-slate-300 bg-white'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full border border-black/25" style={{ backgroundColor: p.color }} />
                          {p.count}× {p.kg} kg por lado
                        </span>
                      ))
                    )}
                  </div>
                  <p className="font-mono text-xs font-bold">
                    Total real: <span className="text-rose-500">{plateBreakdown.totalActual} kg</span>
                    {plateBreakdown.diff !== 0 && (
                      <span className={`ml-2 text-[11px] ${mutedCls}`}>
                        (diferencia {plateBreakdown.diff > 0 ? '+' : ''}{plateBreakdown.diff} kg)
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Tempo Pacer & Rest / HIIT Timer */}
          {tab === 'pacer' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Tempo Pacer */}
              <div className={`rounded-2xl border p-4 space-y-4 ${boxCls}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold">Guía Visual de Tempo</h3>
                    <p className={`text-[11px] ${mutedCls}`}>Excéntrica · Pausa · Concéntrica · Arriba</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((s) => !s)}
                    className={`rounded-xl border p-2 cursor-pointer ${isDark ? 'border-white/[0.12]' : 'border-slate-300 bg-white'}`}
                    title={soundEnabled ? 'Silenciar pitido' : 'Activar pitido'}
                  >
                    {soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-500" /> : <VolumeX className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['2-0-1-0', '3-1-1-0', '4-0-1-0', '3-2-1-0', '2-1-X-1'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTempoRunning(false);
                        setTempoPhases(parseTempoString(t));
                      }}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer ${
                        isDark ? 'border-white/[0.12] hover:border-rose-500' : 'border-slate-300 bg-white hover:border-rose-500'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {['Excént.', 'Pausa', 'Concént.', 'Arriba'].map((lbl, idx) => (
                    <div key={lbl}>
                      <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>{lbl} (s)</label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={tempoPhases[idx]}
                        onChange={(e) => {
                          const next = [...tempoPhases] as [number, number, number, number];
                          next[idx] = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                          setTempoPhases(next);
                        }}
                        className={inputCls}
                      />
                    </div>
                  ))}
                </div>

                {/* Live Tempo Display */}
                <div
                  className="rounded-2xl border p-5 text-center space-y-2 transition-colors"
                  style={{
                    borderColor: tempoRunning ? phaseColors[phaseIdx] : undefined,
                    backgroundColor: tempoRunning ? `${phaseColors[phaseIdx]}18` : undefined,
                  }}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: tempoRunning ? phaseColors[phaseIdx] : undefined }}>
                    {tempoRunning ? phaseNames[phaseIdx] : 'Listo para iniciar'}
                  </p>
                  <p className="font-mono text-5xl font-extrabold tabular-nums">
                    {tempoRunning ? `${phaseSecLeft}s` : tempoPhases.join('-')}
                  </p>
                  <p className={`text-xs font-mono ${mutedCls}`}>
                    Repeticiones completadas: <span className="font-bold text-rose-500">{repCount}</span>
                  </p>
                </div>

                <div className="flex gap-2">
                  {!tempoRunning ? (
                    <button
                      type="button"
                      onClick={startTempo}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 font-bold text-white cursor-pointer"
                    >
                      <Play className="h-4 w-4" />
                      Iniciar Pacer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setTempoRunning(false)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 font-bold text-slate-950 cursor-pointer"
                    >
                      <Pause className="h-4 w-4" />
                      Pausar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setTempoRunning(false);
                      setRepCount(0);
                      setPhaseIdx(0);
                    }}
                    className={`rounded-xl border px-3 py-2 cursor-pointer ${isDark ? 'border-white/[0.12]' : 'border-slate-300 bg-white'}`}
                    title="Reiniciar"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Rest / HIIT Timer */}
              <div className={`rounded-2xl border p-4 space-y-4 ${boxCls}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold">Cronómetro de Descanso & HIIT</h3>
                    <p className={`text-[11px] ${mutedCls}`}>Pausa entre series o intervalos trabajo/descanso</p>
                  </div>
                  <div className="inline-flex rounded-lg border border-[var(--sp-border)] p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRestRunning(false);
                        setHiitMode('rest');
                        setRestSecondsLeft(restPresetSec);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        hiitMode === 'rest' ? 'bg-rose-600 text-white' : ''
                      }`}
                    >
                      Descanso
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRestRunning(false);
                        setHiitMode('interval');
                        setCurrentRound(1);
                        setIsWorkPhase(true);
                        setRestSecondsLeft(workSec);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        hiitMode === 'interval' ? 'bg-rose-600 text-white' : ''
                      }`}
                    >
                      Intervalos
                    </button>
                  </div>
                </div>

                {hiitMode === 'rest' ? (
                  <div className="flex flex-wrap gap-1.5">
                    {[30, 45, 60, 90, 120, 180, 240].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setRestRunning(false);
                          setRestPresetSec(s);
                          setRestSecondsLeft(s);
                        }}
                        className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer ${
                          restPresetSec === s
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : isDark
                            ? 'border-white/[0.12]'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {s >= 60 ? `${s / 60} min` : `${s}s`}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Trabajo (s)</label>
                      <input
                        type="number"
                        min={5}
                        max={300}
                        value={workSec}
                        onChange={(e) => {
                          const v = Math.max(5, Number(e.target.value) || 20);
                          setWorkSec(v);
                          if (!restRunning && isWorkPhase) setRestSecondsLeft(v);
                        }}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Pausa (s)</label>
                      <input
                        type="number"
                        min={5}
                        max={300}
                        value={pauseSec}
                        onChange={(e) => setPauseSec(Math.max(5, Number(e.target.value) || 10))}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Rondas</label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={totalRounds}
                        onChange={(e) => setTotalRounds(Math.max(1, Number(e.target.value) || 1))}
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}

                <div
                  className={`rounded-2xl border p-5 text-center space-y-2 ${
                    hiitMode === 'interval' && restRunning
                      ? isWorkPhase
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-amber-500 bg-amber-500/10'
                      : isDark
                      ? 'border-white/[0.10] bg-[#121722]'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-rose-500">
                    {hiitMode === 'rest'
                      ? 'Pausa entre series'
                      : `${isWorkPhase ? 'TRABAJO' : 'RECUPERACIÓN'} · Ronda ${currentRound}/${totalRounds}`}
                  </p>
                  <p className="font-mono text-5xl font-extrabold tabular-nums">
                    {fmtClock(restSecondsLeft)}
                  </p>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Solo referencia visual local (no guarda registros).
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!restRunning && restSecondsLeft === 0) {
                        setRestSecondsLeft(hiitMode === 'rest' ? restPresetSec : workSec);
                        setCurrentRound(1);
                        setIsWorkPhase(true);
                      }
                      setRestRunning((r) => !r);
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer ${
                      restRunning ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {restRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {restRunning ? 'Pausar' : 'Iniciar Cronómetro'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRestRunning(false);
                      setCurrentRound(1);
                      setIsWorkPhase(true);
                      setRestSecondsLeft(hiitMode === 'rest' ? restPresetSec : workSec);
                    }}
                    className={`rounded-xl border px-3 py-2 cursor-pointer ${isDark ? 'border-white/[0.12]' : 'border-slate-300 bg-white'}`}
                    title="Reiniciar"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Sport Unit Converters */}
          {tab === 'converter' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Peso (kg ⇄ lb)</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Kilogramos (kg)</label>
                    <input
                      type="number"
                      value={convKg}
                      onChange={(e) => setConvKg(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div className={`rounded-xl border px-3 py-2 flex flex-col justify-center ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <span className={`text-[10px] ${mutedCls}`}>Libras (lb)</span>
                    <span className="font-mono text-base font-extrabold text-rose-500">
                      {(convKg * 2.20462).toFixed(1)} lb
                    </span>
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Distancias (m ⇄ yd ⇄ mi)</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Metros</label>
                    <input
                      type="number"
                      value={convMeters}
                      onChange={(e) => setConvMeters(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div className={`rounded-xl border px-2.5 py-2 flex flex-col justify-center ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <span className={`text-[10px] ${mutedCls}`}>Yardas</span>
                    <span className="font-mono font-bold">{(convMeters * 1.09361).toFixed(0)} yd</span>
                  </div>
                  <div className={`rounded-xl border px-2.5 py-2 flex flex-col justify-center ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <span className={`text-[10px] ${mutedCls}`}>Millas</span>
                    <span className="font-mono font-bold">{(convMeters / 1609.34).toFixed(2)} mi</span>
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Velocidad y Ritmo de Carrera</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Velocidad (km/h)</label>
                    <input
                      type="number"
                      min={1}
                      step={0.5}
                      value={convKmh}
                      onChange={(e) => setConvKmh(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div className={`rounded-xl border px-3 py-2 flex flex-col justify-center ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <span className={`text-[10px] ${mutedCls}`}>Ritmo / km</span>
                    <span className="font-mono text-base font-extrabold text-sky-500">{paceMetrics.paceStr}</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center font-mono text-[11px]">
                  {[
                    ['1K', paceMetrics.t1k],
                    ['5K', paceMetrics.t5k],
                    ['10K', paceMetrics.t10k],
                    ['21K', paceMetrics.t21k],
                  ].map(([lbl, val]) => (
                    <div key={lbl} className={`rounded-lg border py-1.5 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                      <p className={`text-[9px] ${mutedCls}`}>{lbl}</p>
                      <p className="font-bold">{val}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Salto Vertical & Potencia (Sayers)</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Altura salto (cm)</label>
                    <input
                      type="number"
                      min={1}
                      value={convJumpCm}
                      onChange={(e) => setConvJumpCm(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Peso corporal (kg)</label>
                    <input
                      type="number"
                      min={20}
                      value={convBodyKg}
                      onChange={(e) => setConvBodyKg(Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between font-mono text-xs pt-1">
                  <span>Equivalencia: <strong>{(convJumpCm / 2.54).toFixed(1)} in</strong></span>
                  <span className="text-emerald-500 font-extrabold">Potencia pico: {paceMetrics.sayersW} W</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: HR & VAM Zones */}
          {tab === 'zones' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Zonas de Frecuencia Cardíaca (Karvonen)</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Edad</label>
                    <input type="number" min={10} max={90} value={age} onChange={(e) => setAge(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>FC Reposo</label>
                    <input type="number" min={35} max={120} value={hrRest} onChange={(e) => setHrRest(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>FC Máx (0=auto)</label>
                    <input type="number" min={0} max={230} value={hrMaxOverride} onChange={(e) => setHrMaxOverride(Number(e.target.value))} className={inputCls} />
                  </div>
                </div>
                <p className={`text-[11px] ${mutedCls}`}>
                  FC Máx utilizada: <strong className="font-mono text-rose-500">{hrZones.hrMax} lpm</strong>
                </p>
                <div className="space-y-1.5">
                  {hrZones.zones.map((z) => (
                    <div
                      key={z.id}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: z.color }} />
                        <span className="font-bold">{z.id}</span>
                        <span className={mutedCls}>{z.name}</span>
                      </div>
                      <span className="font-mono font-bold tabular-nums">{z.minBpm}–{z.maxBpm} lpm</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Zonas de Velocidad Aeróbica (VAM)</h3>
                <div className="max-w-[200px]">
                  <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>VAM test (km/h)</label>
                  <input type="number" min={6} max={26} step={0.5} value={vamKmh} onChange={(e) => setVamKmh(Number(e.target.value))} className={inputCls} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className={`text-[10px] uppercase ${mutedCls}`}>
                      <tr>
                        <th className="py-1.5">Zona</th>
                        <th className="py-1.5">%</th>
                        <th className="py-1.5">km/h</th>
                        <th className="py-1.5">400m</th>
                        <th className="py-1.5 text-right">1000m</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200'}`}>
                      {vamZones.map((v) => (
                        <tr key={v.pct}>
                          <td className="py-2 font-semibold">{v.label}</td>
                          <td className="py-2 font-mono text-rose-500 font-bold">{v.pct}%</td>
                          <td className="py-2 font-mono">{v.kmh}</td>
                          <td className="py-2 font-mono">{v.t400}</td>
                          <td className="py-2 font-mono text-right">{v.t1000}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: Physical Field Tests */}
          {tab === 'tests' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Test de Cooper (12 min)</h3>
                <div>
                  <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Distancia recorrida (metros)</label>
                  <input
                    type="number"
                    min={400}
                    max={5000}
                    step={50}
                    value={cooperMeters}
                    onChange={(e) => setCooperMeters(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div className={`rounded-xl border p-3 space-y-1.5 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                  <div className="flex items-center justify-between">
                    <span className={mutedCls}>VO2máx estimado</span>
                    <span className="font-mono text-lg font-extrabold text-sky-500">{physicalTests.vo2max} ml/kg/min</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={mutedCls}>VAM estimada</span>
                    <span className="font-mono font-bold">{physicalTests.vamEst} km/h</span>
                  </div>
                  <p className={`text-[11px] font-bold ${physicalTests.cooperLevel.color}`}>
                    Clasificación: {physicalTests.cooperLevel.label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setVamKmh(Math.max(8, Number(physicalTests.vamEst) || 14));
                    setTab('zones');
                  }}
                  className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 text-white py-2 text-[11px] font-bold cursor-pointer transition-colors"
                >
                  Cargar VAM en Zonas FC / VAM →
                </button>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Índice Elástico (CMJ vs SJ)</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Salto CMJ (cm)</label>
                    <input type="number" min={5} max={120} value={cmjCm} onChange={(e) => setCmjCm(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Salto SJ (cm)</label>
                    <input type="number" min={5} max={120} value={sjCm} onChange={(e) => setSjCm(Number(e.target.value))} className={inputCls} />
                  </div>
                </div>
                <div className={`rounded-xl border p-3 space-y-1.5 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                  <div className="flex items-center justify-between">
                    <span className={mutedCls}>Índice de elasticidad</span>
                    <span className="font-mono text-lg font-extrabold text-emerald-500">{physicalTests.elasticIndexPct}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={mutedCls}>Ratio CMJ / SJ</span>
                    <span className="font-mono font-bold">{physicalTests.cmjSjRatio}</span>
                  </div>
                  <p className={`text-[11px] leading-snug ${mutedCls}`}>{physicalTests.elasticNote}</p>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Composición & Relación WHtR</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Peso (kg)</label>
                    <input type="number" min={25} max={200} step={0.5} value={anthroWeightKg} onChange={(e) => setAnthroWeightKg(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Talla (cm)</label>
                    <input type="number" min={120} max={230} value={anthroHeightCm} onChange={(e) => setAnthroHeightCm(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Cintura (cm)</label>
                    <input type="number" min={45} max={160} value={anthroWaistCm} onChange={(e) => setAnthroWaistCm(Number(e.target.value))} className={inputCls} />
                  </div>
                </div>
                <div className={`rounded-xl border p-3 space-y-1.5 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                  <div className="flex items-center justify-between">
                    <span className={mutedCls}>IMC</span>
                    <span className="font-mono text-base font-extrabold">{physicalTests.bmi} kg/m²</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={mutedCls}>Cintura / Estatura</span>
                    <span className="font-mono font-bold text-rose-500">{physicalTests.whtr}</span>
                  </div>
                  <p className={`text-[11px] font-semibold ${mutedCls}`}>Referencia WHtR: {physicalTests.whtrNote}</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: Energy Expenditure & Sweat Rate */}
          {tab === 'hydration' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Gasto Energético & Macros (Mifflin-St Jeor)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Sexo</label>
                    <select value={bioSex} onChange={(e) => setBioSex(e.target.value as 'M' | 'F')} className={inputCls}>
                      <option value="M">Masculino</option>
                      <option value="F">Femenino</option>
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Peso (kg)</label>
                    <input type="number" value={anthroWeightKg} onChange={(e) => setAnthroWeightKg(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Altura (cm)</label>
                    <input type="number" value={anthroHeightCm} onChange={(e) => setAnthroHeightCm(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Edad</label>
                    <input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Nivel de actividad</label>
                    <select value={activityFactor} onChange={(e) => setActivityFactor(Number(e.target.value))} className={inputCls}>
                      <option value={1.375}>Ligero (1–3 días/sem)</option>
                      <option value={1.55}>Moderado (3–5 días/sem)</option>
                      <option value={1.725}>Alto (6–7 días/sem)</option>
                      <option value={1.9}>Doble turno / Élite</option>
                    </select>
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Objetivo</label>
                    <select value={goalMode} onChange={(e) => setGoalMode(e.target.value as 'cut' | 'maintain' | 'bulk')} className={inputCls}>
                      <option value="cut">Definición (-350 kcal)</option>
                      <option value="maintain">Mantenimiento / Rendimiento</option>
                      <option value="bulk">Ganancia muscular (+300 kcal)</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className={`rounded-xl border p-2.5 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <p className={`text-[9px] uppercase ${mutedCls}`}>TMB</p>
                    <p className="font-bold text-sm">{nutritionStats.bmr}</p>
                  </div>
                  <div className={`rounded-xl border p-2.5 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <p className={`text-[9px] uppercase ${mutedCls}`}>Gasto TDEE</p>
                    <p className="font-bold text-sm">{nutritionStats.tdee}</p>
                  </div>
                  <div className={`rounded-xl border p-2.5 border-rose-500/40 ${isDark ? 'bg-rose-500/10' : 'bg-rose-50'}`}>
                    <p className="text-[9px] uppercase text-rose-500 font-bold">Meta kcal</p>
                    <p className="font-extrabold text-sm text-rose-500">{nutritionStats.targetKcal}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className={`rounded-lg border py-2 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <span className={mutedCls}>Proteína</span>
                    <p className="font-mono font-extrabold text-emerald-500">{nutritionStats.proteinG} g</p>
                  </div>
                  <div className={`rounded-lg border py-2 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <span className={mutedCls}>Carbohidratos</span>
                    <p className="font-mono font-extrabold text-sky-500">{nutritionStats.carbsG} g</p>
                  </div>
                  <div className={`rounded-lg border py-2 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <span className={mutedCls}>Grasas</span>
                    <p className="font-mono font-extrabold text-amber-500">{nutritionStats.fatG} g</p>
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                <h3 className="font-display text-sm font-bold">Tasa de Sudoración & Hidratación</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Peso pre-entreno (kg)</label>
                    <input type="number" step={0.1} value={preWeightKg} onChange={(e) => setPreWeightKg(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Peso post-entreno (kg)</label>
                    <input type="number" step={0.1} value={postWeightKg} onChange={(e) => setPostWeightKg(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Líquido bebido (L)</label>
                    <input type="number" step={0.1} value={fluidIntakeL} onChange={(e) => setFluidIntakeL(Number(e.target.value))} className={inputCls} />
                  </div>
                  <div>
                    <label className={`mb-1 block text-[10px] font-semibold ${mutedCls}`}>Duración (min)</label>
                    <input type="number" min={15} step={5} value={sessionMin} onChange={(e) => setSessionMin(Number(e.target.value))} className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <p className={`text-[10px] ${mutedCls}`}>Tasa de sudoración</p>
                    <p className="font-mono text-xl font-extrabold text-sky-500">{nutritionStats.sweatRateLH} L/h</p>
                  </div>
                  <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <p className={`text-[10px] ${mutedCls}`}>Pérdida total fluido</p>
                    <p className="font-mono text-xl font-extrabold">{nutritionStats.totalLossL} L</p>
                  </div>
                  <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <p className={`text-[10px] ${mutedCls}`}>% Deshidratación</p>
                    <p className={`font-mono text-lg font-extrabold ${Number(nutritionStats.dehydPct) >= 2 ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {nutritionStats.dehydPct}%
                    </p>
                  </div>
                  <div className={`rounded-xl border p-3 border-emerald-500/40 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'}`}>
                    <p className={`text-[10px] font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>Reposición (135%)</p>
                    <p className="font-mono text-lg font-extrabold text-emerald-500">{nutritionStats.rehydrateL} L</p>
                  </div>
                </div>
                <p className={`text-[11px] ${mutedCls}`}>
                  Valores orientativos de campo. Superar el 2% de deshidratación suele reducir fuerza y toma de decisiones.
                </p>
              </div>
            </div>
          )}

          {/* TAB 8: RAMP Warm-up Generator */}
          {tab === 'ramp' && (
            <div className="space-y-4">
              <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${boxCls}`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  {([
                    ['colectivo', 'Cancha / Colectivo'],
                    ['fuerza', 'Fuerza'],
                    ['velocidad', 'Velocidad'],
                    ['resistencia', 'Resistencia'],
                    ['movilidad', 'Movilidad'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setRampFocus(key)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition ${
                        rampFocus === key
                          ? 'bg-rose-600 text-white'
                          : isDark
                          ? 'border border-white/[0.12] hover:bg-white/[0.06]'
                          : 'border border-slate-300 bg-white hover:bg-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {([8, 12, 15] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setRampMinutes(m)}
                      className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                        rampMinutes === m
                          ? 'bg-amber-500 text-slate-950'
                          : isDark
                          ? 'border border-white/[0.12]'
                          : 'border border-slate-300 bg-white'
                      }`}
                    >
                      {m} min
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const txt = [
                        `Calentamiento RAMP — ${rampPlan.title} (${rampMinutes} min)`,
                        ...rampPlan.phases.map(
                          (ph) => `\n[${ph.code}] ${ph.name} (${ph.min} min):\n` + ph.items.map((it) => `  • ${it}`).join('\n')
                        ),
                      ].join('\n');
                      void navigator.clipboard?.writeText(txt).catch(() => undefined);
                      setRampCopied(true);
                      window.setTimeout(() => setRampCopied(false), 1800);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                      isDark ? 'border-white/[0.12] hover:bg-white/[0.06]' : 'border-slate-300 bg-white hover:bg-slate-100'
                    }`}
                  >
                    {rampCopied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{rampCopied ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {rampPlan.phases.map((ph) => (
                  <div key={ph.code} className={`rounded-2xl border p-4 space-y-2.5 ${boxCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-8 w-8 rounded-xl text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0"
                          style={{ backgroundColor: ph.color }}
                        >
                          {ph.code}
                        </span>
                        <div>
                          <p className="font-display text-sm font-bold">{ph.name}</p>
                          <p className={`text-[10px] ${mutedCls}`}>{rampPlan.title}</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-extrabold">{ph.min} min</span>
                    </div>
                    <ul className="space-y-1.5 pt-1">
                      {ph.items.map((item, idx) => (
                        <li
                          key={idx}
                          className={`rounded-lg border px-3 py-2 text-xs leading-snug ${
                            isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'
                          }`}
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
