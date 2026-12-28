import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ModuleItem } from '../types/sportpro';

export type TacticalFormation = '4-3-3' | '4-4-2' | '3-5-2' | '4-2-3-1';
export type PitchCondition = 'seco' | 'humedo' | 'lluvia' | 'sintetico';
export type SquadPlanRole = 'titular' | 'rotar_60' | 'descanso';

export interface SimulationConfig {
  id: string;
  name: string;
  acuteLoad: number;
  chronicLoad: number;
  wellness: number;
  sleepHours: number;
  recoveryDays: number;
  formation: TacticalFormation;
  pressing: number;
  tempo: number;
  targetMinutes: number;
  subsEnabled: boolean;
  subWindow1Min: number;
  subWindow2Min: number;
  temperatureC: number;
  humidityPct: number;
  altitudeM: number;
  pitchCondition: PitchCondition;
  travelHours: number;
  opponentStrength: number;
}

export interface TimelineDayPoint {
  day: string;
  fitness: number;
  fatigue: number;
  form: number;
  acwr: number;
}

export interface MatchMinutePoint {
  minute: number;
  label: string;
  fatiguePct: number;
  pressingPower: number;
  glycogenPct: number;
  cumXG: number;
  cumXGA: number;
  winProb: number;
}

export interface SquadPlayerTwin {
  id: string;
  name: string;
  shirtNumber: number;
  position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  baseACWR: number;
  wellnessPct: number;
  projectedFatigue75: number;
  injuryRiskPct: number;
  sprintCapacityPct: number;
  recommendedAction: string;
  planRole: SquadPlanRole;
}

export interface SensitivityBar {
  factor: string;
  injuryDelta: number;
  winDelta: number;
}

export interface SimulationOutput {
  acwr: number;
  acwrLabel: 'Sub-Carga' | 'Óptimo' | 'Precaución' | 'Sobrecarga Crítica';
  injuryRiskPct: number;
  injuryLabel: 'Bajo' | 'Moderado' | 'Elevado' | 'Crítico';
  performanceIndex: number;
  tsbForm: number;
  winProbabilityPct: number;
  drawProbabilityPct: number;
  lossProbabilityPct: number;
  expectedXG: number;
  expectedXGA: number;
  sprintDropoffPct: number;
  optimalSubMin: number;
  envStressScore: number;
  recommendation: string;
  riskDrivers: string[];
  timeline14d: TimelineDayPoint[];
  matchCurve: MatchMinutePoint[];
  squadTwin: SquadPlayerTwin[];
  lineFatigue: {
    ARQ: number;
    DEF: number;
    MED: number;
    DEL: number;
  };
  sensitivity: SensitivityBar[];
}

export interface MonteCarloResult {
  trials: number;
  winPct: number;
  drawPct: number;
  lossPct: number;
  cleanSheetPct: number;
  bttsPct: number;
  avgHomeGoals: number;
  avgAwayGoals: number;
  mostLikelyScore: string;
  scoreDistribution: Array<{ score: string; pct: number; outcome: 'W' | 'D' | 'L' }>;
  goalDiffDistribution: Array<{ diff: string; pct: number }>;
}

export interface SimulationPreset {
  id: string;
  label: string;
  subtitle: string;
  config: SimulationConfig;
}

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  id: 'preset_base',
  name: 'Plan Base · Microciclo Estándar',
  acuteLoad: 610,
  chronicLoad: 560,
  wellness: 82,
  sleepHours: 7.8,
  recoveryDays: 4,
  formation: '4-3-3',
  pressing: 74,
  tempo: 72,
  targetMinutes: 90,
  subsEnabled: true,
  subWindow1Min: 62,
  subWindow2Min: 76,
  temperatureC: 21,
  humidityPct: 55,
  altitudeM: 120,
  pitchCondition: 'humedo',
  travelHours: 1.5,
  opponentStrength: 74,
};

export const SIMULATION_PRESETS: SimulationPreset[] = [
  {
    id: 'preset_base',
    label: 'Plan Base Equilibrado',
    subtitle: 'ACWR 1.09 · Presión 74% · 4 días rec.',
    config: DEFAULT_SIMULATION_CONFIG,
  },
  {
    id: 'preset_copa',
    label: 'Final de Copa · Presión + Calor',
    subtitle: '31°C · Presión 90% · Rival 86 ELO',
    config: {
      ...DEFAULT_SIMULATION_CONFIG,
      id: 'preset_copa',
      name: 'Final de Copa · Presión Alta y Calor',
      acuteLoad: 690,
      chronicLoad: 590,
      wellness: 85,
      sleepHours: 7.4,
      recoveryDays: 5,
      formation: '4-2-3-1',
      pressing: 90,
      tempo: 86,
      subsEnabled: true,
      subWindow1Min: 58,
      subWindow2Min: 73,
      temperatureC: 31,
      humidityPct: 74,
      altitudeM: 80,
      pitchCondition: 'seco',
      travelHours: 2.5,
      opponentStrength: 86,
    },
  },
  {
    id: 'preset_congestion',
    label: 'Semana Congestionada (3P/7D)',
    subtitle: 'Solo 2 días rec. · Carga 830 u.a.',
    config: {
      ...DEFAULT_SIMULATION_CONFIG,
      id: 'preset_congestion',
      name: 'Semana Congestionada · 3 Partidos en 7 Días',
      acuteLoad: 830,
      chronicLoad: 560,
      wellness: 62,
      sleepHours: 6.4,
      recoveryDays: 2,
      formation: '4-4-2',
      pressing: 64,
      tempo: 62,
      subsEnabled: true,
      subWindow1Min: 55,
      subWindow2Min: 68,
      temperatureC: 24,
      humidityPct: 60,
      altitudeM: 180,
      pitchCondition: 'humedo',
      travelHours: 4.5,
      opponentStrength: 76,
    },
  },
  {
    id: 'preset_altura',
    label: 'Altura 2.850m · Bloque Medio',
    subtitle: 'Hipoxia 2850m · Viaje 6h · 3-5-2',
    config: {
      ...DEFAULT_SIMULATION_CONFIG,
      id: 'preset_altura',
      name: 'Visita en Altura (2.850m) · Dosificación',
      acuteLoad: 540,
      chronicLoad: 575,
      wellness: 78,
      sleepHours: 7.2,
      recoveryDays: 4,
      formation: '3-5-2',
      pressing: 54,
      tempo: 58,
      subsEnabled: true,
      subWindow1Min: 56,
      subWindow2Min: 70,
      temperatureC: 14,
      humidityPct: 42,
      altitudeM: 2850,
      pitchCondition: 'seco',
      travelHours: 6.0,
      opponentStrength: 77,
    },
  },
  {
    id: 'preset_taper',
    label: 'Microciclo Taper Pre-Clásico',
    subtitle: 'Descarga 470 u.a. · Supercompensación',
    config: {
      ...DEFAULT_SIMULATION_CONFIG,
      id: 'preset_taper',
      name: 'Taper & Supercompensación Pre-Clásico',
      acuteLoad: 470,
      chronicLoad: 600,
      wellness: 93,
      sleepHours: 8.6,
      recoveryDays: 6,
      formation: '4-3-3',
      pressing: 84,
      tempo: 82,
      subsEnabled: true,
      subWindow1Min: 66,
      subWindow2Min: 79,
      temperatureC: 19,
      humidityPct: 50,
      altitudeM: 40,
      pitchCondition: 'humedo',
      travelHours: 0.5,
      opponentStrength: 82,
    },
  },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function inferPosition(text: string, idx: number): 'ARQ' | 'DEF' | 'MED' | 'DEL' {
  const lower = text.toLowerCase();
  if (lower.includes('arq') || lower.includes('porter') || lower.includes('gk')) return 'ARQ';
  if (lower.includes('def') || lower.includes('lat') || lower.includes('cent')) return 'DEF';
  if (lower.includes('med') || lower.includes('vol') || lower.includes('piv')) return 'MED';
  if (lower.includes('del') || lower.includes('ext') || lower.includes('ata')) return 'DEL';
  if (idx === 0) return 'ARQ';
  if (idx <= 4) return 'DEF';
  if (idx <= 8) return 'MED';
  return 'DEL';
}

export function buildSquadBaseFromItems(
  personas: ModuleItem[]
): Array<{
  id: string;
  name: string;
  shirtNumber: number;
  position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  loadBias: number;
  wellnessBias: number;
}> {
  const activePersonas = personas.filter((p) => !p.deleted);
  if (activePersonas.length === 0) {
    return [];
  }
  const mapped = activePersonas.slice(0, 14).map((p, idx) => {
    const h = hashSeed(p.id + p.title);
    const pos = inferPosition(`${p.category ?? ''} ${p.subtitle ?? ''} ${p.title}`, idx);
    const loadBias = pos === 'ARQ' ? 0.84 : 0.92 + ((h % 28) / 100);
    const wellnessBias = ((h >> 3) % 15) - 7;
    return {
      id: p.id,
      name: p.title.split('·')[0].trim().slice(0, 22),
      shirtNumber: (h % 29) + 1,
      position: pos,
      loadBias,
      wellnessBias,
    };
  });
  return mapped;
}

export function runSimulation(
  config: SimulationConfig,
  personas: ModuleItem[] = [],
  squadRoles: Record<string, SquadPlanRole> = {}
): SimulationOutput {
  const acwr = Number((config.acuteLoad / Math.max(250, config.chronicLoad)).toFixed(2));

  // Environmental stress index (0 - 38)
  const thermalStress =
    config.temperatureC > 22
      ? (config.temperatureC - 22) * 0.72 + Math.max(0, config.humidityPct - 60) * 0.14
      : config.temperatureC < 10
      ? (10 - config.temperatureC) * 0.3
      : 0;
  const altitudeStress = config.altitudeM > 1400 ? ((config.altitudeM - 1400) / 1000) * 6.8 : 0;
  const travelStress = config.travelHours * 1.15;
  const pitchStress =
    config.pitchCondition === 'lluvia'
      ? 5.5
      : config.pitchCondition === 'sintetico'
      ? 4.2
      : config.pitchCondition === 'seco'
      ? 1.5
      : 0.5;
  const envStressScore = Math.round(clamp(thermalStress + altitudeStress + travelStress + pitchStress, 0, 42));

  // Recovery & sleep modulation
  const sleepMod = (config.sleepHours - 7.5) * 3.8;
  const recoveryMod = (config.recoveryDays - 4) * 3.2;

  // Squad rotation adjustment
  const squadBase = buildSquadBaseFromItems(personas);
  let restedCount = 0;
  let rotatedCount = 0;
  squadBase.forEach((p) => {
    const role = squadRoles[p.id] ?? 'titular';
    if (role === 'descanso') restedCount += 1;
    if (role === 'rotar_60') rotatedCount += 1;
  });
  const rotationRelief = clamp(rotatedCount * 1.8 + restedCount * 2.4, 0, 14);
  const rotationQualityPenalty = restedCount > 2 ? (restedCount - 2) * 2.2 : 0;

  // Injury risk calculation (Banister + ACWR J-curve + Wellness + Env)
  const acwrExcess = acwr > 1.25 ? (acwr - 1.25) * 58 : acwr < 0.78 ? (0.78 - acwr) * 24 : 0;
  const rawInjuryRisk =
    11 +
    acwrExcess +
    (100 - config.wellness) * 0.44 +
    (config.pressing - 65) * 0.22 +
    (config.targetMinutes - 75) * 0.24 +
    envStressScore * 0.48 -
    sleepMod -
    recoveryMod -
    (config.subsEnabled ? 5.5 : 0) -
    rotationRelief;

  const injuryRiskPct = Math.round(clamp(rawInjuryRisk, 4, 92));

  const acwrLabel: SimulationOutput['acwrLabel'] =
    acwr < 0.8 ? 'Sub-Carga' : acwr <= 1.3 ? 'Óptimo' : acwr <= 1.48 ? 'Precaución' : 'Sobrecarga Crítica';

  const injuryLabel: SimulationOutput['injuryLabel'] =
    injuryRiskPct <= 22 ? 'Bajo' : injuryRiskPct <= 40 ? 'Moderado' : injuryRiskPct <= 60 ? 'Elevado' : 'Crítico';

  // Banister TSB Form
  const tsbForm = Math.round(
    clamp(
      ((config.chronicLoad - config.acuteLoad) / 18) + (config.wellness - 75) * 0.35 + sleepMod * 0.8 + recoveryMod * 0.7,
      -35,
      25
    )
  );

  // Formation tactical balance
  const formationAttackMod: Record<TacticalFormation, number> = {
    '4-3-3': 3.5,
    '4-2-3-1': 2.8,
    '3-5-2': 1.8,
    '4-4-2': 0.8,
  };
  const formationDefenseMod: Record<TacticalFormation, number> = {
    '4-3-3': 0.5,
    '4-2-3-1': 2.2,
    '3-5-2': 2.5,
    '4-4-2': 3.4,
  };

  const readinessFactor = clamp(
    config.wellness * 0.58 + (tsbForm + 20) * 0.55 - envStressScore * 0.42 + sleepMod,
    30,
    98
  );

  const subFreshnessBonus = config.subsEnabled
    ? clamp(10 - Math.abs(config.subWindow1Min - 60) * 0.14 - Math.abs(config.subWindow2Min - 75) * 0.12, 3, 10)
    : 0;

  const performanceIndex = Math.round(
    clamp(
      readinessFactor * 0.52 +
        config.pressing * 0.24 +
        config.tempo * 0.16 +
        subFreshnessBonus -
        Math.max(0, injuryRiskPct - 35) * 0.25 -
        rotationQualityPenalty,
      36,
      98
    )
  );

  const sprintDropoffPct = Math.round(
    clamp(
      8 +
        (config.pressing - 60) * 0.28 +
        (config.tempo - 60) * 0.18 +
        envStressScore * 0.52 +
        (100 - config.wellness) * 0.22 -
        (config.subsEnabled ? 8.5 : 0) -
        rotatedCount * 1.4,
      5,
      58
    )
  );

  // Expected Goals & Match Win Probabilities
  const teamEffectiveStrength =
    66 +
    (performanceIndex - 70) * 0.48 +
    formationAttackMod[config.formation] +
    (config.pressing > 75 && envStressScore > 22 ? -2.4 : 1.2);
  const strengthGap = teamEffectiveStrength - config.opponentStrength;

  const expectedXG = Number(
    clamp(1.38 + strengthGap * 0.036 + (config.tempo - 65) * 0.008 + (config.pitchCondition === 'lluvia' ? 0.12 : 0), 0.45, 3.45).toFixed(2)
  );
  const expectedXGA = Number(
    clamp(
      1.12 -
        strengthGap * 0.025 -
        formationDefenseMod[config.formation] * 0.04 +
        (sprintDropoffPct > 28 ? (sprintDropoffPct - 28) * 0.018 : 0),
      0.35,
      2.95
    ).toFixed(2)
  );

  const winProbabilityPct = Math.round(clamp(44 + strengthGap * 1.85, 12, 82));
  const drawProbabilityPct = Math.round(clamp(28 - Math.abs(strengthGap) * 0.35, 12, 34));
  const lossProbabilityPct = Math.max(4, 100 - winProbabilityPct - drawProbabilityPct);

  const optimalSubMin = Math.round(
    clamp(73 - envStressScore * 0.32 - (config.pressing - 70) * 0.24 - Math.max(0, acwr - 1.15) * 14, 48, 76)
  );

  // Minute-by-minute curve (0 to 90 every 5 mins)
  const matchCurve: MatchMinutePoint[] = [];
  let fatigueAcc = clamp(100 - config.wellness, 4, 34);
  const sub1 = config.subsEnabled ? config.subWindow1Min : 999;
  const sub2 = config.subsEnabled ? config.subWindow2Min : 999;

  for (let m = 0; m <= 90; m += 5) {
    if (m > 0) {
      const stepDemand =
        1.85 +
        (config.pressing / 100) * 2.1 +
        (config.tempo / 100) * 1.35 +
        envStressScore * 0.068 +
        (acwr > 1.3 ? 0.85 : 0);

      // Halftime physiological recovery
      const halftimeRelief = m === 50 ? 6.5 : 0;
      // Sub window 1 & 2 rebounds
      const sub1Relief = config.subsEnabled && m >= sub1 && m - 5 < sub1 ? 11.5 : 0;
      const sub2Relief = config.subsEnabled && m >= sub2 && m - 5 < sub2 ? 9.5 : 0;

      fatigueAcc = clamp(fatigueAcc + stepDemand - halftimeRelief - sub1Relief - sub2Relief, 6, 97);
    }

    const pressingPower = Math.round(
      clamp(config.pressing * (1 - Math.max(0, fatigueAcc - 22) * 0.0058), 22, 99)
    );
    const glycogenPct = Math.round(clamp(100 - m * 0.62 - (config.tempo - 60) * 0.14 - envStressScore * 0.22, 18, 100));
    const progress = m / 90;
    const latePenalty = m > 65 ? (fatigueAcc > 65 ? 0.12 : -0.04) : 0;
    const cumXG = Number((expectedXG * Math.pow(progress, 0.94)).toFixed(2));
    const cumXGA = Number((expectedXGA * Math.pow(progress, 1.04 + latePenalty)).toFixed(2));
    const liveWinProb = Math.round(
      clamp(winProbabilityPct + (cumXG - cumXGA - (expectedXG - expectedXGA) * progress) * 14, 8, 90)
    );

    matchCurve.push({
      minute: m,
      label: `${m}'`,
      fatiguePct: Math.round(fatigueAcc),
      pressingPower,
      glycogenPct,
      cumXG,
      cumXGA,
      winProb: liveWinProb,
    });
  }

  // 14-Day Banister Projection
  const timeline14d: TimelineDayPoint[] = [];
  const dayNames = ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'D-1', 'Hoy', 'D+1', 'Partido', 'D+3', 'D+4', 'D+5', 'D+6', 'D+7'];
  let ctl = config.chronicLoad / 10;
  let atl = config.acuteLoad / 10;
  dayNames.forEach((day, idx) => {
    const isMatchDay = day === 'Partido';
    const isTaper = day === 'D-1' || day === 'D+1';
    const dailyStress = isMatchDay
      ? (config.targetMinutes / 90) * (config.pressing * 0.85 + envStressScore * 0.5)
      : isTaper
      ? ctl * 0.58
      : (config.acuteLoad / 10) * (idx > 8 ? 0.82 : 1.02);

    ctl = ctl + (dailyStress - ctl) * (1 / 18);
    atl = atl + (dailyStress - atl) * (1 / 5.5);
    const dayAcwr = Number((atl / Math.max(25, ctl)).toFixed(2));
    const form = Math.round(clamp(ctl - atl + (config.wellness - 75) * 0.25, -32, 26));

    timeline14d.push({
      day,
      fitness: Math.round(ctl),
      fatigue: Math.round(atl),
      form,
      acwr: dayAcwr,
    });
  });

  // Squad Twin Matrix
  const squadTwin: SquadPlayerTwin[] = squadBase.map((p) => {
    const role = squadRoles[p.id] ?? 'titular';
    const playerACWR = Number((acwr * p.loadBias).toFixed(2));
    const playerWellness = Math.round(clamp(config.wellness + p.wellnessBias, 28, 99));
    const posIntensity = p.position === 'ARQ' ? 0.38 : p.position === 'DEL' ? 1.08 : p.position === 'MED' ? 1.12 : 0.96;

    const roleFactor = role === 'descanso' ? 0.15 : role === 'rotar_60' ? 0.72 : 1.0;
    const projectedFatigue75 = Math.round(
      clamp(
        (24 + (config.pressing * 0.42 + envStressScore * 0.68) * posIntensity - (playerWellness - 75) * 0.42) *
          roleFactor,
        8,
        96
      )
    );
    const pRisk = Math.round(
      clamp(
        (injuryRiskPct * 0.75 + Math.max(0, playerACWR - 1.2) * 42 + (100 - playerWellness) * 0.35) *
          posIntensity *
          (role === 'descanso' ? 0.28 : role === 'rotar_60' ? 0.76 : 1.0),
        3,
        94
      )
    );
    const sprintCap = Math.round(clamp(100 - projectedFatigue75 * 0.52, 32, 99));
    const recommendedAction =
      pRisk > 52 ? `Rotar al ${optimalSubMin}'` : pRisk > 35 ? "Controlar al 65'" : '90 min óptimos';

    return {
      id: p.id,
      name: p.name,
      shirtNumber: p.shirtNumber,
      position: p.position,
      baseACWR: playerACWR,
      wellnessPct: playerWellness,
      projectedFatigue75,
      injuryRiskPct: pRisk,
      sprintCapacityPct: sprintCap,
      recommendedAction,
      planRole: role,
    };
  });

  const avgPosFatigue = (pos: 'ARQ' | 'DEF' | 'MED' | 'DEL') => {
    const group = squadTwin.filter((s) => s.position === pos);
    if (group.length === 0) return 40;
    return Math.round(group.reduce((acc, item) => acc + item.projectedFatigue75, 0) / group.length);
  };

  // Risk drivers
  const drivers: Array<{ label: string; score: number }> = [
    { label: `ACWR ${acwr} (${acwrLabel})`, score: acwr > 1.25 ? (acwr - 1.1) * 40 : 8 },
    { label: `Estrés Ambiental (${config.temperatureC}°C · ${config.altitudeM}m)`, score: envStressScore * 1.1 },
    { label: `Presión ${config.pressing}% + Ritmo ${config.tempo}%`, score: (config.pressing + config.tempo - 110) * 0.45 },
    { label: `Wellness ${config.wellness}% · Sueño ${config.sleepHours}h`, score: (90 - config.wellness) * 0.65 },
  ];
  drivers.sort((a, b) => b.score - a.score);

  const recommendation =
    injuryRiskPct >= 50 || acwr > 1.4
      ? `Alerta de Sobrecarga (${injuryRiskPct}%): Recortar volumen semanal 20%, activar doble cambio al ${optimalSubMin}' y dosificar carrileros.`
      : envStressScore >= 22
      ? `Estrés Ambiental Alto (${config.temperatureC}°C / ${config.altitudeM}m): Pasar a bloque medio-bajo tras el 55' y adelantar cambios al ${optimalSubMin}'.`
      : acwr < 0.8
      ? `Carga Sub-Óptima (ACWR ${acwr}): Sumar 2 bloques de sprints reducidos (RPE 7) para sostener tono competitivo.`
      : `Ventana Óptima de Rendimiento: Sostener presión ${config.pressing}% con ventana táctica de frescura al ${config.subWindow1Min}' y ${config.subWindow2Min}'.`;

  // Sensitivity Tornado (compute quick deltas)
  const sensitivity: SensitivityBar[] = [
    {
      factor: 'Carga Aguda (-15%)',
      injuryDelta: -Math.round(clamp(acwr * 9.5, 4, 18)),
      winDelta: acwr > 1.28 ? 4 : -1,
    },
    {
      factor: 'Presión Táctica (+15%)',
      injuryDelta: Math.round(clamp((config.pressing / 100) * 9, 3, 14)),
      winDelta: envStressScore > 20 ? -2 : 5,
    },
    {
      factor: 'Wellness / Sueño (+12%)',
      injuryDelta: -Math.round(clamp((100 - config.wellness) * 0.28 + 4, 4, 15)),
      winDelta: 6,
    },
    {
      factor: 'Cambios Tempranos (58\')',
      injuryDelta: -7,
      winDelta: 4,
    },
    {
      factor: 'Calor / Altura (+Stress)',
      injuryDelta: 9,
      winDelta: -5,
    },
  ];

  return {
    acwr,
    acwrLabel,
    injuryRiskPct,
    injuryLabel,
    performanceIndex,
    tsbForm,
    winProbabilityPct,
    drawProbabilityPct,
    lossProbabilityPct,
    expectedXG,
    expectedXGA,
    sprintDropoffPct,
    optimalSubMin,
    envStressScore,
    recommendation,
    riskDrivers: drivers.slice(0, 3).map((d) => d.label),
    timeline14d,
    matchCurve,
    squadTwin,
    lineFatigue: {
      ARQ: avgPosFatigue('ARQ'),
      DEF: avgPosFatigue('DEF'),
      MED: avgPosFatigue('MED'),
      DEL: avgPosFatigue('DEL'),
    },
    sensitivity,
  };
}

// Deterministic seeded PRNG for reproducible or re-rollable Monte Carlo trials
function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function samplePoisson(lambda: number, rand: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= rand();
  } while (p > L && k < 9);
  return k - 1;
}

export function runMonteCarloMatch(
  config: SimulationConfig,
  sim: SimulationOutput,
  trials = 500,
  seedOffset = 0
): MonteCarloResult {
  const seed =
    hashSeed(
      `${config.formation}-${config.acuteLoad}-${config.pressing}-${config.temperatureC}-${config.opponentStrength}-${sim.injuryRiskPct}`
    ) + seedOffset;
  const rand = mulberry32(seed);

  let wins = 0;
  let draws = 0;
  let losses = 0;
  let cleanSheets = 0;
  let btts = 0;
  let totalHome = 0;
  let totalAway = 0;

  const scoreCounts: Record<string, { count: number; outcome: 'W' | 'D' | 'L' }> = {};
  const diffCounts: Record<string, number> = {
    '<= -2': 0,
    '-1': 0,
    '0': 0,
    '+1': 0,
    '>= +2': 0,
  };

  for (let i = 0; i < trials; i += 1) {
    // Late fatigue volatility factor
    const fatigueVar = sim.sprintDropoffPct > 28 ? 1.12 : 0.96;
    const hGoals = samplePoisson(sim.expectedXG * (0.94 + rand() * 0.14), rand);
    const aGoals = samplePoisson(sim.expectedXGA * fatigueVar * (0.92 + rand() * 0.16), rand);

    totalHome += hGoals;
    totalAway += aGoals;

    let outcome: 'W' | 'D' | 'L' = 'D';
    if (hGoals > aGoals) {
      wins += 1;
      outcome = 'W';
    } else if (hGoals === aGoals) {
      draws += 1;
    } else {
      losses += 1;
      outcome = 'L';
    }

    if (aGoals === 0) cleanSheets += 1;
    if (hGoals > 0 && aGoals > 0) btts += 1;

    const key = `${Math.min(4, hGoals)}-${Math.min(4, aGoals)}`;
    if (!scoreCounts[key]) scoreCounts[key] = { count: 0, outcome };
    scoreCounts[key].count += 1;

    const diff = hGoals - aGoals;
    if (diff <= -2) diffCounts['<= -2'] += 1;
    else if (diff === -1) diffCounts['-1'] += 1;
    else if (diff === 0) diffCounts['0'] += 1;
    else if (diff === 1) diffCounts['+1'] += 1;
    else diffCounts['>= +2'] += 1;
  }

  const scoreDistribution = Object.entries(scoreCounts)
    .map(([score, info]) => ({
      score,
      pct: Number(((info.count / trials) * 100).toFixed(1)),
      outcome: info.outcome,
    }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 8);

  const goalDiffDistribution = Object.entries(diffCounts).map(([diff, count]) => ({
    diff,
    pct: Number(((count / trials) * 100).toFixed(1)),
  }));

  return {
    trials,
    winPct: Number(((wins / trials) * 100).toFixed(1)),
    drawPct: Number(((draws / trials) * 100).toFixed(1)),
    lossPct: Number(((losses / trials) * 100).toFixed(1)),
    cleanSheetPct: Number(((cleanSheets / trials) * 100).toFixed(1)),
    bttsPct: Number(((btts / trials) * 100).toFixed(1)),
    avgHomeGoals: Number((totalHome / trials).toFixed(2)),
    avgAwayGoals: Number((totalAway / trials).toFixed(2)),
    mostLikelyScore: scoreDistribution[0]?.score ?? '1-1',
    scoreDistribution,
    goalDiffDistribution,
  };
}

const SNAPSHOT_STORAGE_KEY = 'sportpro_gemelo_snapshots_v1';

export function saveScenarioSnapshot(titleKey: string, config: SimulationConfig): void {
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    const map: Record<string, SimulationConfig> = raw ? JSON.parse(raw) : {};
    map[titleKey] = config;
    const keys = Object.keys(map);
    if (keys.length > 40) {
      delete map[keys[0]];
    }
    setCloudLocalItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function loadScenarioSnapshot(titleKey: string): SimulationConfig | null {
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    const map: Record<string, SimulationConfig> = JSON.parse(raw);
    return map[titleKey] ?? null;
  } catch {
    return null;
  }
}

export function exportGemeloPdfReport(
  config: SimulationConfig,
  sim: SimulationOutput,
  baselineSim: SimulationOutput | null,
  mc: MonteCarloResult,
  institutionName: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(16, 185, 129);
  doc.setFontSize(10);
  doc.text('GEMELO DIGITAL WHAT-IF · REPORTE PREDICTIVO', 14, 12);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(config.name, 14, 21);
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(`${institutionName} · Formación ${config.formation} · Fecha ${new Date().toLocaleDateString('es-AR')}`, 14, 27);

  autoTable(doc, {
    startY: 38,
    head: [['Indicador Clave', 'Escenario Actual', baselineSim ? 'Plan A (Base)' : 'Referencia Óptima', 'Estado']],
    body: [
      ['ACWR (EWMA)', `${sim.acwr}`, baselineSim ? `${baselineSim.acwr}` : '0.80 - 1.30', sim.acwrLabel],
      ['Riesgo Muscular', `${sim.injuryRiskPct}%`, baselineSim ? `${baselineSim.injuryRiskPct}%` : '< 25%', sim.injuryLabel],
      ['Índice Rendimiento', `${sim.performanceIndex}/100`, baselineSim ? `${baselineSim.performanceIndex}/100` : '> 78/100', `Form TSB ${sim.tsbForm}`],
      ['Prob. Victoria / xG', `${sim.winProbabilityPct}% (${sim.expectedXG} xG)`, baselineSim ? `${baselineSim.winProbabilityPct}% (${baselineSim.expectedXG} xG)` : 'Monte Carlo', `Rival ${config.opponentStrength}`],
      ['Caída Sprints (75\'+)', `${sim.sprintDropoffPct}%`, baselineSim ? `${baselineSim.sprintDropoffPct}%` : '< 18%', `Cambio ópt. ${sim.optimalSubMin}'`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129], textColor: [15, 23, 42] },
    styles: { fontSize: 9 },
  });

  const yAfterKpi = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 90;

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text('Dictamen del Modelo & Simulación Monte Carlo', 14, yAfterKpi + 10);
  doc.setFontSize(9);
  const splitRec = doc.splitTextToSize(sim.recommendation, 182);
  doc.text(splitRec, 14, yAfterKpi + 16);
  doc.text(
    `Monte Carlo (${mc.trials} partidos): Victoria ${mc.winPct}% · Empate ${mc.drawPct}% · Derrota ${mc.lossPct}% · Marcador probable ${mc.mostLikelyScore} · Valla invicta ${mc.cleanSheetPct}%`,
    14,
    yAfterKpi + 28
  );

  autoTable(doc, {
    startY: yAfterKpi + 34,
    head: [['Dorsal', 'Jugador', 'Pos', 'ACWR', 'Wellness', 'Fatiga 75\'', 'Riesgo', 'Decisión']],
    body: sim.squadTwin.slice(0, 12).map((p) => [
      `#${p.shirtNumber}`,
      p.name,
      p.position,
      `${p.baseACWR}`,
      `${p.wellnessPct}%`,
      `${p.projectedFatigue75}%`,
      `${p.injuryRiskPct}%`,
      p.planRole === 'rotar_60' ? 'Rotar 60\'' : p.planRole === 'descanso' ? 'Descanso' : p.recommendedAction,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
    styles: { fontSize: 8 },
  });

  doc.save(`gemelo_what_if_${Date.now()}.pdf`);
}
