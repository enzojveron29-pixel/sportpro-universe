
export type ReadinessLevel = 'Óptimo' | 'Precaución' | 'Alerta / Restringido';

export interface SaludAthleteProfile {
  id: string;
  name: string;
  dni: string;
  category: string;
  discipline: string;
  position: string;
  birthYear: number;
  sex: 'M' | 'F';
  weightKg: number;
  heightCm: number;
  bloodType: string;
  allergies: string;
  medicalValidUntil: string;
  medicalStatus: 'Vigente' | 'Por Vencer' | 'Vencido';
  emergencyContact: string;
  vaccinesUpToDate: boolean;
  ecgDone: boolean;
  insurance: string;
  notes: string;
}

export interface EvaluationTestRecord {
  id: string;
  athleteId: string;
  athleteName: string;
  dateISO: string;
  battery: 'Fuerza & Potencia' | 'Velocidad & Agilidad' | 'Resistencia Aeróbica' | 'Movilidad & FMS';
  testName: string;
  value: number;
  unit: string;
  benchmark: number;
  percentile: number;
  evaluator: string;
  notes: string;
}

export interface ProgressionPRRecord {
  id: string;
  athleteId: string;
  athleteName: string;
  exerciseOrTest: string;
  baselineValue: number;
  currentValue: number;
  targetValue: number;
  unit: string;
  higherIsBetter: boolean;
  dateISO: string;
  history: Array<{ dateISO: string; value: number }>;
}

export interface KineInjuryCase {
  id: string;
  athleteId: string;
  athleteName: string;
  injuryTitle: string;
  bodyZone: string;
  severity: 'Leve (Grado I)' | 'Moderada (Grado II)' | 'Grave (Grado III)';
  injuryDateISO: string;
  estimatedReturnISO: string;
  rtpPhase: 1 | 2 | 3 | 4 | 5;
  painVas: number;
  sessionsDone: number;
  clearanceCriteria: {
    painFreePalpation: boolean;
    fullRom: boolean;
    strengthSymmetry90: boolean;
    fieldSprintCleared: boolean;
  };
  therapist: string;
  treatmentNotes: string;
  status: 'En Rehabilitación' | 'Readaptación Campo' | 'Alta Deportiva';
}

export interface GpsSessionRecord {
  id: string;
  athleteId: string;
  athleteName: string;
  dateISO: string;
  sessionType: 'Entrenamiento' | 'Partido Oficial' | 'Readaptación';
  durationMin: number;
  totalDistanceM: number;
  hsrMeters: number;
  sprintMeters: number;
  maxSpeedKmh: number;
  accelerations: number;
  playerLoad: number;
  rpe: number;
  acwr: number;
}

export interface NutritionPlanRecord {
  id: string;
  athleteId: string;
  athleteName: string;
  goal: 'Rendimiento / Mantenimiento' | 'Hipertrofia Magra' | 'Pérdida de Grasa' | 'Carga Glucógeno Pre-Partido';
  weightKg: number;
  heightCm: number;
  ageYears: number;
  activityFactor: number;
  targetKcal: number;
  proteinGr: number;
  carbsGr: number;
  fatsGr: number;
  hydrationLiters: number;
  supplements: string;
  adherencePct: number;
  updatedAtISO: string;
}

export interface WellnessCheckIn {
  id: string;
  athleteId: string;
  athleteName: string;
  dateISO: string;
  fatigue: number;
  soreness: number;
  stress: number;
  mood: number;
  sleepQuality: number;
  scorePct: number;
  recommendation: 'Carga Completa' | 'Adaptar Volumen (-20%)' | 'Regenerativo / Evaluación';
}

export interface PsychologyEntry {
  id: string;
  athleteId: string;
  athleteName: string;
  dateISO: string;
  confidence: number;
  focus: number;
  emotionalControl: number;
  somaticAnxiety: number;
  motivation: number;
  readinessPct: number;
  protocol: string;
  summary: string;
}

export interface SleepCircadianEntry {
  id: string;
  athleteId: string;
  athleteName: string;
  dateISO: string;
  hoursSlept: number;
  sleepEfficiencyPct: number;
  qualityScore: number;
  chronotype: 'Matutino' | 'Intermedio' | 'Vespertino';
  jetLagShiftHours: number;
  bedTime: string;
  wakeTime: string;
}

export interface FemaleCycleEntry {
  id: string;
  athleteId: string;
  athleteName: string;
  dateISO: string;
  cycleDay: number;
  cycleLength: number;
  phase: 'Menstrual' | 'Folicular' | 'Ovulatoria' | 'Lútea';
  energyLevel: number;
  symptoms: string;
  loadAdjustment: string;
}

export interface IsakRecord {
  id: string;
  athleteId: string;
  athleteName: string;
  dateISO: string;
  weightKg: number;
  heightCm: number;
  tricepsMm: number;
  subscapularMm: number;
  supraspinalMm: number;
  abdominalMm: number;
  thighMm: number;
  calfMm: number;
  sum6Mm: number;
  bodyFatPct: number;
  muscleMassPct: number;
  somatotype: string;
}

export interface AntidopingTueRecord {
  id: string;
  athleteId: string;
  athleteName: string;
  substanceOrMed: string;
  medicalCondition: string;
  tueCode: string;
  validUntilISO: string;
  status: 'Aprobada (AUT Vigente)' | 'En Revisión' | 'Vencida';
  notes: string;
}

export interface SaludStoreState {
  athletes: SaludAthleteProfile[];
  evaluations: EvaluationTestRecord[];
  progressions: ProgressionPRRecord[];
  injuries: KineInjuryCase[];
  gpsSessions: GpsSessionRecord[];
  nutritionPlans: NutritionPlanRecord[];
  wellnessLogs: WellnessCheckIn[];
  psychLogs: PsychologyEntry[];
  sleepLogs: SleepCircadianEntry[];
  femaleCycleLogs: FemaleCycleEntry[];
  isakLogs: IsakRecord[];
  tueRecords: AntidopingTueRecord[];
}

export const RTP_PHASE_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Fase 1 · Aguda / Control Dolor',
  2: 'Fase 2 · Movilidad & Activación',
  3: 'Fase 3 · Fuerza & Estabilidad',
  4: 'Fase 4 · Readaptación en Campo',
  5: 'Fase 5 · Alta Competitiva (RTP)',
};

export interface WadaSubstanceItem {
  name: string;
  category: string;
  status: 'Permitido' | 'Prohibido en Competición' | 'Prohibido Siempre' | 'Umbral / Requiere AUT';
  guidance: string;
}

export const WADA_SUBSTANCE_CATALOG: WadaSubstanceItem[] = [
  {
    name: 'Paracetamol / Acetaminofén',
    category: 'Analgésico',
    status: 'Permitido',
    guidance: 'Uso terapéutico permitido en entrenamiento y competición.',
  },
  {
    name: 'Ibuprofeno / Naproxeno',
    category: 'AINE Antiinflamatorio',
    status: 'Permitido',
    guidance: 'Permitido por WADA. Controlar función renal/gástrica bajo indicación médica.',
  },
  {
    name: 'Creatina Monohidrato / Cafeína',
    category: 'Suplemento Ergogénico',
    status: 'Permitido',
    guidance: 'Permitidos. Exigir certificación libre de contaminantes (Informed-Sport).',
  },
  {
    name: 'Salbutamol (Inhalado)',
    category: 'Beta-2 Agonista (Asma)',
    status: 'Umbral / Requiere AUT',
    guidance: 'Máximo 1600 µg en 24h (no superar 600 µg en 8h). Dosis mayores requieren AUT.',
  },
  {
    name: 'Pseudoefedrina (Antigripales)',
    category: 'Estimulante',
    status: 'Prohibido en Competición',
    guidance: 'Prohibida en competición por encima de 150 µg/mL en orina. Evitar 72h antes.',
  },
  {
    name: 'Prednisona / Dexametasona (Oral/Inyectable)',
    category: 'Glucocorticoide',
    status: 'Prohibido en Competición',
    guidance: 'Prohibido en competición por vía sistémica/local inyectable salvo AUT aprobada.',
  },
  {
    name: 'Furosemida / Hidroclorotiazida',
    category: 'Diurético / Agente Enmascarante',
    status: 'Prohibido Siempre',
    guidance: 'Prohibido dentro y fuera de competición. Riesgo de sanción inmediata sin AUT.',
  },
  {
    name: 'Testosterona / Esteroides Anabólicos / EPO',
    category: 'Anabólico / Hormona',
    status: 'Prohibido Siempre',
    guidance: 'Tolerancia cero dentro y fuera de competición.',
  },
];

export function computeAcwrZone(acwr: number): {
  label: string;
  tone: 'emerald' | 'amber' | 'rose' | 'sky';
} {
  if (acwr < 0.8) return { label: 'Subcarga (<0.80)', tone: 'sky' };
  if (acwr <= 1.3) return { label: 'Zona Óptima (0.80–1.30)', tone: 'emerald' };
  if (acwr <= 1.5) return { label: 'Precaución (1.31–1.50)', tone: 'amber' };
  return { label: 'Riesgo Lesión (>1.50)', tone: 'rose' };
}

export function computeWellnessScorePct(
  fatigue: number,
  soreness: number,
  stress: number,
  mood: number,
  sleepQuality: number
): number {
  const total = fatigue + soreness + stress + mood + sleepQuality;
  return Math.round((total / 25) * 100);
}

export function computeNutritionMacros(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  sex: 'M' | 'F',
  activityFactor: number,
  goal: NutritionPlanRecord['goal']
): { targetKcal: number; proteinGr: number; carbsGr: number; fatsGr: number; hydrationLiters: number } {
  const baseBmr = 10 * weightKg + 6.25 * heightCm - 5 * ageYears + (sex === 'M' ? 5 : -161);
  let tdee = baseBmr * activityFactor;
  if (goal === 'Hipertrofia Magra') tdee += 320;
  if (goal === 'Pérdida de Grasa') tdee -= 380;
  if (goal === 'Carga Glucógeno Pre-Partido') tdee += 450;
  const targetKcal = Math.max(1400, Math.round(tdee));

  const proteinGr = Math.round(weightKg * (goal === 'Pérdida de Grasa' ? 2.2 : 1.9));
  const fatsGr = Math.round((targetKcal * 0.24) / 9);
  const remainingKcal = Math.max(400, targetKcal - proteinGr * 4 - fatsGr * 9);
  const carbsGr = Math.round(remainingKcal / 4);
  const hydrationLiters = Number((weightKg * 0.042).toFixed(1));

  return { targetKcal, proteinGr, carbsGr, fatsGr, hydrationLiters };
}

export function computeIsakComposition(
  sex: 'M' | 'F',
  tricepsMm: number,
  subscapularMm: number,
  supraspinalMm: number,
  abdominalMm: number,
  thighMm: number,
  calfMm: number
): { sum6Mm: number; bodyFatPct: number; muscleMassPct: number; somatotype: string } {
  const sum6Mm = Number(
    (tricepsMm + subscapularMm + supraspinalMm + abdominalMm + thighMm + calfMm).toFixed(1)
  );
  // Carter / Yuhasz equation for athletes
  const bodyFatPct = Number(
    (sex === 'M' ? sum6Mm * 0.1051 + 2.585 : sum6Mm * 0.1548 + 3.58).toFixed(1)
  );
  const muscleMassPct = Number(Math.max(30, 56.5 - bodyFatPct * 0.72).toFixed(1));
  const endo = Number(((tricepsMm + subscapularMm + supraspinalMm) * 0.11).toFixed(1));
  const meso = Number((4.8 - bodyFatPct * 0.05).toFixed(1));
  const ecto = 2.6;
  const somatotype = `${endo} - ${meso} - ${ecto} (${meso >= endo ? 'Meso-Ectomorfo' : 'Endo-Mesomorfo'})`;
  return { sum6Mm, bodyFatPct, muscleMassPct, somatotype };
}

export function computeWbgtRisk(tempC: number, humidityPct: number): {
  heatIndexC: number;
  level: 'Bajo' | 'Moderado' | 'Alto' | 'Extremo';
  breakProtocol: string;
} {
  const heatIndexC = Number((tempC + 0.12 * (humidityPct - 40)).toFixed(1));
  if (heatIndexC < 24) {
    return { heatIndexC, level: 'Bajo', breakProtocol: 'Hidratación estándar cada 25–30 min.' };
  }
  if (heatIndexC < 28) {
    return {
      heatIndexC,
      level: 'Moderado',
      breakProtocol: 'Pausa obligatoria de hidratación cada 20 min (200–250 ml frescos).',
    };
  }
  if (heatIndexC < 32) {
    return {
      heatIndexC,
      level: 'Alto',
      breakProtocol: 'Cooling break cada 15 min + toallas frías + electrolitos 600 mg Na/L.',
    };
  }
  return {
    heatIndexC,
    level: 'Extremo',
    breakProtocol: 'Suspender intensidad máxima o reprogramar sesión fuera de pico térmico.',
  };
}

export function buildSeedSaludStore(_institutionId: string): SaludStoreState {
  return {
    athletes: [],
    evaluations: [],
    progressions: [],
    injuries: [],
    gpsSessions: [],
    nutritionPlans: [],
    wellnessLogs: [],
    psychLogs: [],
    sleepLogs: [],
    femaleCycleLogs: [],
    isakLogs: [],
    tueRecords: [],
  };
}

export function exportSaludModuleCSV(
  filenamePrefix: string,
  headers: string[],
  rows: Array<Array<string | number | boolean>>
): void {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
