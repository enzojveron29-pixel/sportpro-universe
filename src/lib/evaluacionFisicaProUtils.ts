import { setCloudLocalItem } from './cloudLocalWrite';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toLocalDateISO } from './calendarUtils';
import type { SaludStoreState } from './saludUtils';

export type PhysicalTestCategory =
  | 'Resistencia Aeróbica'
  | 'Velocidad'
  | 'Fuerza'
  | 'Potencia'
  | 'Agilidad'
  | 'Movilidad'
  | 'Equilibrio'
  | 'Coordinación'
  | 'Tests por Deporte';

export interface EvalAthleteOption {
  id: string;
  name: string;
  sport: string;
  category: string;
  team: string;
}

export interface RecommendedWorkout {
  id: string;
  title: string;
  subtitle: string;
  frequency: string;
  duration: string;
  intensity: string;
  recovery: string;
  imageUrl: string;
  exercises: string[];
}

export interface PhysicalTestDef {
  id: string;
  name: string;
  shortName: string;
  capacityCategory: PhysicalTestCategory;
  sportScope: string;
  objective: string;
  description: string;
  protocol: string;
  materials: string[];
  durationLabel: string;
  attempts: number;
  recoveryTime: string;
  unit: string;
  primaryFieldLabel: string;
  primaryStep: number;
  defaultSampleValue: number;
  secondaryFieldLabel?: string;
  secondaryUnit?: string;
  secondaryDefaultValue?: number;
  defaultBenchmark: number;
  higherIsBetter: boolean;
  imageUrl: string;
  commonErrors: string[];
  safetyTips: string[];
  recommendedWorkouts: RecommendedWorkout[];
  isCustom?: boolean;
}

export type EvaluationStatusLevel =
  | 'Excelente'
  | 'Muy bueno'
  | 'Bueno'
  | 'Adecuado'
  | 'En desarrollo'
  | 'Necesita mejorar';

export interface EvaluationRecord {
  id: string;
  institutionId: string;
  athleteId: string;
  athleteName: string;
  sport: string;
  category: string;
  team: string;
  dateISO: string;
  testId: string;
  testName: string;
  capacityCategory: PhysicalTestCategory;
  primaryValue: number;
  secondaryValue?: number;
  secondaryLabel?: string;
  secondaryUnit?: string;
  unit: string;
  benchmark: number;
  scorePct: number;
  statusLevel: EvaluationStatusLevel;
  differenceValue: number;
  differenceText: string;
  evolutionPct: number | null;
  vo2MaxEstimate?: number;
  diagnosisText: string;
  aspectsToImprove: string[];
  recommendations: string[];
  evaluator: string;
  notes: string;
}

export interface ImprovementPlanSession {
  sessionNumber: number;
  title: string;
  description: string;
  exercises: string[];
  durationOrVolume: string;
  frequency: string;
  intensity: string;
  recovery: string;
}

export interface ImprovementPlan {
  id: string;
  institutionId: string;
  athleteId: string;
  athleteName: string;
  testId: string;
  testName: string;
  title: string;
  targetCapacity: PhysicalTestCategory;
  goalSummary: string;
  sessions: ImprovementPlanSession[];
  createdAtISO: string;
  status: 'Activo' | 'Completado' | 'En revisión';
}

export interface EvaluacionFisicaProStore {
  athletes: EvalAthleteOption[];
  evaluations: EvaluationRecord[];
  improvementPlans: ImprovementPlan[];
  customTests: PhysicalTestDef[];
  nextEvaluationDateISO: string;
  nextEvaluationTestName: string;
}

export const EVAL_CATEGORIES: PhysicalTestCategory[] = [
  'Resistencia Aeróbica',
  'Velocidad',
  'Fuerza',
  'Potencia',
  'Agilidad',
  'Movilidad',
  'Equilibrio',
  'Coordinación',
  'Tests por Deporte',
];

export const EVAL_IMAGES = {
  cooper: '/src/assets/images/eval_cooper_track_1797616117858.jpg',
  sprint: '/src/assets/images/eval_sprint_speed_1797616117627.jpg',
  power: '/src/assets/images/eval_strength_power_1797616118864.jpg',
  agility: '/src/assets/images/eval_agility_drills_1797616119155.jpg',
  gym: '/src/assets/images/module_smart_gym_1797184782636.jpg',
  field: '/src/assets/images/sportpro_training_field_1796765379589.jpg',
  sunset: '/src/assets/images/muro_training_sunset_1796851686436.jpg',
  arena: '/src/assets/images/card_football_arena_1796865131409.jpg',
};

const WORKOUTS_AEROBIC: RecommendedWorkout[] = [
  {
    id: 'w_ccp',
    title: 'Carrera Continua Progresiva',
    subtitle: '30-40 min · Intensidad moderada',
    frequency: '3x por semana',
    duration: '30-40 min',
    intensity: '70-82% FCmax',
    recovery: '5 min caminata y movilidad',
    imageUrl: EVAL_IMAGES.cooper,
    exercises: ['10 min entrada en calor suave', '20 min carrera continua progresiva', '5-10 min vuelta a la calma'],
  },
  {
    id: 'w_ssg',
    title: 'Juegos Reducidos',
    subtitle: '4v4 o 5v5 · 15-20 min',
    frequency: '2x por semana',
    duration: '15-20 min netos',
    intensity: 'Alta intermitente',
    recovery: '2 min pausa activa entre bloques',
    imageUrl: EVAL_IMAGES.agility,
    exercises: ['4 bloques de 4 min en 30x25 m', 'Presión alta tras pérdida', 'Hidratación en micro-pausas'],
  },
  {
    id: 'w_hiit',
    title: 'Intervalos de Alta Intensidad',
    subtitle: '30" esfuerzo / 30" pausa · 12-15 rep',
    frequency: '2x por semana',
    duration: '12-15 min netos',
    intensity: '90-95% VAM',
    recovery: '3 min pausa pasiva entre series',
    imageUrl: EVAL_IMAGES.sprint,
    exercises: ['2 series de 6-8 repeticiones 30"/30"', 'Trote de regeneración 4 min', 'Estiramiento tren inferior'],
  },
];

const WORKOUTS_SPEED: RecommendedWorkout[] = [
  {
    id: 'w_acc',
    title: 'Aceleraciones Cortas 10-20 m',
    subtitle: '6-8 salidas · Pausa completa',
    frequency: '2x por semana',
    duration: '25 min',
    intensity: 'Máxima (100%)',
    recovery: '2 min cada 10 m de sprint',
    imageUrl: EVAL_IMAGES.sprint,
    exercises: ['Técnica de empuje en pared', '6x15 m desde posición dividida', '2x20 m lanzados'],
  },
  {
    id: 'w_plyo',
    title: 'Pliometría Horizontal Reactiva',
    subtitle: 'Saltos y multisaltos · 4 series',
    frequency: '2x por semana',
    duration: '20 min',
    intensity: 'Alta explosiva',
    recovery: '90 s entre series',
    imageUrl: EVAL_IMAGES.power,
    exercises: ['4x5 saltos triples horizontales', '3x6 drop jumps cortos', 'Descargas excéntricas suaves'],
  },
  {
    id: 'w_tech',
    title: 'Mecánica de Carrera (Drills)',
    subtitle: 'Skip A/B y frecuencia · 15 min',
    frequency: '3x por semana',
    duration: '15 min',
    intensity: 'Moderada técnica',
    recovery: '45 s vuelta caminando',
    imageUrl: EVAL_IMAGES.cooper,
    exercises: ['Skipping alto 3x20 m', 'Talones a glúteo coordinativo', 'Progresiones al 85%'],
  },
];

const WORKOUTS_STRENGTH_POWER: RecommendedWorkout[] = [
  {
    id: 'w_str',
    title: 'Fuerza Base Tren Inferior',
    subtitle: 'Sentadilla / Bisagra · 4x5 rep',
    frequency: '2x por semana',
    duration: '40 min',
    intensity: '80-85% 1RM (RIR 2)',
    recovery: '2-3 min entre series',
    imageUrl: EVAL_IMAGES.gym,
    exercises: ['Sentadilla con barra o trap bar 4x5', 'Peso muerto rumano 3x6', 'Core anti-extensión 3x30"'],
  },
  {
    id: 'w_pow',
    title: 'Transferencia Explosiva (CMJ)',
    subtitle: 'Saltos al cajón · 4x4 rep',
    frequency: '2x por semana',
    duration: '25 min',
    intensity: 'Máxima velocidad',
    recovery: '90-120 s entre series',
    imageUrl: EVAL_IMAGES.power,
    exercises: ['CMJ con pausa 4x4', 'Saltos a cajón aterrizaje estable', 'Lanzamiento de balón medicinal 3x6'],
  },
  {
    id: 'w_uni',
    title: 'Estabilidad Unilateral y Prevención',
    subtitle: 'Búlgara y excéntricos · 3x8',
    frequency: '2x por semana',
    duration: '25 min',
    intensity: 'Moderada-Alta controlada',
    recovery: '60 s entre piernas',
    imageUrl: EVAL_IMAGES.field,
    exercises: ['Sentadilla búlgara 3x8 por lado', 'Nordic hamstring asistido 3x5', 'Gemelos excéntricos 3x12'],
  },
];

const WORKOUTS_AGILITY_COORD: RecommendedWorkout[] = [
  {
    id: 'w_cod',
    title: 'Cambios de Dirección (COD)',
    subtitle: 'Cortes 45° y 90° · 6x4 rep',
    frequency: '2x por semana',
    duration: '25 min',
    intensity: 'Alta reactiva',
    recovery: '90 s entre repeticiones',
    imageUrl: EVAL_IMAGES.agility,
    exercises: ['Frenadas bilaterales controladas', 'Slalom en conos 4x15 m', 'Cortes en T con estímulo visual'],
  },
  {
    id: 'w_ladder',
    title: 'Coordinación y Apoyos Rápidos',
    subtitle: 'Escalera y aros · 15-20 min',
    frequency: '3x por semana',
    duration: '15-20 min',
    intensity: 'Media-Alta neuromuscular',
    recovery: '45-60 s entre pasadas',
    imageUrl: EVAL_IMAGES.field,
    exercises: ['Ickey shuffle y apoyos alternos', 'Reacción a señal sonora o color', 'Salida explosiva 5 m post-drill'],
  },
  {
    id: 'w_ssg_cod',
    title: 'Duelos y Agilidad Contextual',
    subtitle: '1v1 / 2v2 en espacios cortos',
    frequency: '2x por semana',
    duration: '20 min',
    intensity: 'Alta específica',
    recovery: '1:3 trabajo-pausa',
    imageUrl: EVAL_IMAGES.arena,
    exercises: ['Persecuciones reactivas en 12 m', 'Duelos 1v1 de desborde y freno', 'Finalización tras cambio de ritmo'],
  },
];

const WORKOUTS_MOBILITY_BAL: RecommendedWorkout[] = [
  {
    id: 'w_mob',
    title: 'Movilidad Dinámica de Cadera y Tobillo',
    subtitle: 'Circuito articular · 15 min',
    frequency: '4x por semana',
    duration: '15 min',
    intensity: 'Baja-Moderada control',
    recovery: 'Fluido continuo',
    imageUrl: EVAL_IMAGES.sunset,
    exercises: ['Dorsiflexión de tobillo en pared 2x10', '90/90 de cadera activo 2x8', 'Isquiotibiales PNF suave 2x20"'],
  },
  {
    id: 'w_bal',
    title: 'Propiocepción Monopodal y Core',
    subtitle: 'Estabilidad dinámica · 20 min',
    frequency: '3x por semana',
    duration: '20 min',
    intensity: 'Moderada postural',
    recovery: '30 s entre bloques',
    imageUrl: EVAL_IMAGES.power,
    exercises: ['Alcances en estrella 3x6 por pierna', 'Apoyo unipodal con perturbación 3x25"', 'Pallof press anti-rotación 3x10'],
  },
  {
    id: 'w_flex',
    title: 'Cadena Posterior y Recuperación',
    subtitle: 'Elongación guiada · 15 min',
    frequency: '3x por semana',
    duration: '15 min',
    intensity: 'Regenerativa',
    recovery: 'Respiración nasal lenta',
    imageUrl: EVAL_IMAGES.gym,
    exercises: ['Bisagra isquiotibial asistida 3x30"', 'Movilidad torácica en colchoneta', 'Respiración diafragmática final'],
  },
];

export const DEFAULT_TEST_LIBRARY: PhysicalTestDef[] = [
  {
    id: 'test_cooper',
    name: 'Test de Cooper',
    shortName: 'Test de Cooper',
    capacityCategory: 'Resistencia Aeróbica',
    sportScope: 'Todos',
    objective: 'Evalúa la capacidad de mantener un esfuerzo continuo durante 12 minutos.',
    description: 'El deportista recorre la máxima distancia posible en pista o terreno llano durante 12 minutos continuos a ritmo autorregulado.',
    protocol: 'Entrada en calor de 10 minutos. Señal de salida simultánea. Se registran vueltas completas y metros adicionales al minuto 12 exacto.',
    materials: ['Conos', 'Pista', 'Cronómetro', 'Silbato'],
    durationLabel: '12 min',
    attempts: 1,
    recoveryTime: '24-48 h sin carga intensa previa',
    unit: 'm',
    primaryFieldLabel: 'Distancia Recorrida (m)',
    primaryStep: 10,
    defaultSampleValue: 2850,
    secondaryFieldLabel: 'Frecuencia Cardíaca',
    secondaryUnit: 'lpm',
    secondaryDefaultValue: 182,
    defaultBenchmark: 2750,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.cooper,
    commonErrors: ['Salir demasiado rápido en los primeros 2 minutos', 'Frenar antes de la señal de 12 minutos', 'No medir el tramo parcial final'],
    safetyTips: ['Apto médico vigente obligatorio', 'Hidratación previa y evitar calor extremo'],
    recommendedWorkouts: WORKOUTS_AEROBIC,
  },
  {
    id: 'test_course_navette',
    name: 'Course Navette (Beep Test)',
    shortName: 'Course Navette',
    capacityCategory: 'Resistencia Aeróbica',
    sportScope: 'Todos',
    objective: 'Mide la potencia aeróbica intermitente en idas y vueltas de 20 metros.',
    description: 'Carreras progresivas entre dos líneas a 20 m guiadas por señal sonora que incrementa 0.5 km/h cada minuto.',
    protocol: 'Pisar la línea al sonar el pitido. La prueba termina cuando el deportista no alcanza la línea dos veces consecutivas.',
    materials: ['Audio Beep Test', 'Parlante', 'Cinta métrica', 'Conos'],
    durationLabel: 'Progresivo',
    attempts: 1,
    recoveryTime: '48 h previo descanso',
    unit: 'Nivel',
    primaryFieldLabel: 'Palier Alcanzado',
    primaryStep: 0.5,
    defaultSampleValue: 10.5,
    secondaryFieldLabel: 'Frecuencia Cardíaca',
    secondaryUnit: 'lpm',
    secondaryDefaultValue: 190,
    defaultBenchmark: 10,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.field,
    commonErrors: ['Girar antes de pisar la línea', 'Salir anticipado antes del beep'],
    safetyTips: ['Superficie seca y antideslizante', 'Detener ante mareo o fatiga atípica'],
    recommendedWorkouts: WORKOUTS_AEROBIC,
  },
  {
    id: 'test_yoyo_ir1',
    name: 'Yo-Yo IR1',
    shortName: 'Yo-Yo IR1',
    capacityCategory: 'Resistencia Aeróbica',
    sportScope: 'Fútbol, Hockey, Rugby',
    objective: 'Evalúa la capacidad de recuperación intermitente de alta intensidad.',
    description: 'Tramos de 2x20 m con 10 segundos de pausa activa (5 m) entre cada repetición a velocidad creciente.',
    protocol: 'Ejecutar ida y vuelta de 20 m siguiendo el audio. Recuperar 10 s trotando alrededor del cono de 5 m y aguardar nueva salida.',
    materials: ['Audio Yo-Yo IR1', 'Conos', 'Cinta 25 m'],
    durationLabel: '10-20 min',
    attempts: 1,
    recoveryTime: '48 h',
    unit: 'm',
    primaryFieldLabel: 'Distancia Acumulada (m)',
    primaryStep: 40,
    defaultSampleValue: 1680,
    secondaryFieldLabel: 'FC Máxima',
    secondaryUnit: 'lpm',
    secondaryDefaultValue: 192,
    defaultBenchmark: 1600,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.sunset,
    commonErrors: ['No detenerse en la zona de espera durante los 10 s', 'No tocar la línea de 20 m'],
    safetyTips: ['Controlar temperatura ambiente y calzado de agarre'],
    recommendedWorkouts: WORKOUTS_AEROBIC,
  },
  {
    id: 'test_sprint_30m',
    name: 'Sprint 30 metros',
    shortName: 'Sprint 30 m',
    capacityCategory: 'Velocidad',
    sportScope: 'Todos',
    objective: 'Evalúa aceleración lineal y velocidad pico en distancia corta.',
    description: 'Carrera máxima en línea recta de 30 metros con salida de pie controlada y registro electrónico o cronometrado.',
    protocol: 'Posición de salida estática detrás de la línea. Sin balanceo previo. Máximo esfuerzo cruzando la meta sin desacelerar antes.',
    materials: ['Fotocélulas', 'Conos', 'Pista'],
    durationLabel: '30 m',
    attempts: 3,
    recoveryTime: '3 min entre intentos',
    unit: 's',
    primaryFieldLabel: 'Mejor Tiempo (s)',
    primaryStep: 0.01,
    defaultSampleValue: 4.08,
    secondaryFieldLabel: 'Parcial 10 m',
    secondaryUnit: 's',
    secondaryDefaultValue: 1.76,
    defaultBenchmark: 4.15,
    higherIsBetter: false,
    imageUrl: EVAL_IMAGES.sprint,
    commonErrors: ['Desacelerar 2 m antes de la meta', 'Entrada en calor insuficiente'],
    safetyTips: ['Activación específica de isquiotibiales y gemelos obligatoria'],
    recommendedWorkouts: WORKOUTS_SPEED,
  },
  {
    id: 'test_sprint_10m',
    name: 'Aceleración 10 metros',
    shortName: 'Sprint 10 m',
    capacityCategory: 'Velocidad',
    sportScope: 'Fútbol, Básquet, Rugby',
    objective: 'Mide la capacidad de arranque explosivo en los primeros pasos.',
    description: 'Prueba neuromuscular de salida corta desde posición dividida hasta la marca de 10 m.',
    protocol: 'Dos a tres salidas máximas con recuperación completa. Se toma el mejor registro válido.',
    materials: ['Fotocélulas', 'Conos'],
    durationLabel: '10 m',
    attempts: 3,
    recoveryTime: '2 min entre intentos',
    unit: 's',
    primaryFieldLabel: 'Tiempo 10 m (s)',
    primaryStep: 0.01,
    defaultSampleValue: 1.74,
    secondaryFieldLabel: 'Intentos Válidos',
    secondaryUnit: 'rep',
    secondaryDefaultValue: 3,
    defaultBenchmark: 1.78,
    higherIsBetter: false,
    imageUrl: EVAL_IMAGES.sprint,
    commonErrors: ['Irguir el tronco demasiado pronto', 'Pisar línea de fotocélula al partir'],
    safetyTips: ['Verificar superficie seca sin desniveles'],
    recommendedWorkouts: WORKOUTS_SPEED,
  },
  {
    id: 'test_squat_1rm',
    name: 'Sentadilla 1RM Estimado',
    shortName: 'Sentadilla 1RM',
    capacityCategory: 'Fuerza',
    sportScope: 'Todos',
    objective: 'Estima la fuerza máxima relativa del tren inferior (fórmula Epley).',
    description: 'Valoración progresiva de carga submáxima (3 a 5 repeticiones controladas) para estimar fuerza máxima sin exponer fallo.',
    protocol: 'Aproximación gradual en 3 series. Se realiza serie de 3-5 rep con técnica limpia y profundidad paralela.',
    materials: ['Rack', 'Barra olímpica', 'Discos calibrados'],
    durationLabel: '15 min',
    attempts: 2,
    recoveryTime: '3-4 min entre series efectivas',
    unit: 'kg',
    primaryFieldLabel: '1RM Estimado (kg)',
    primaryStep: 1,
    defaultSampleValue: 108,
    secondaryFieldLabel: 'Peso Corporal',
    secondaryUnit: 'kg',
    secondaryDefaultValue: 70,
    defaultBenchmark: 100,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.gym,
    commonErrors: ['Valgo de rodilla en ascenso', 'Pérdida de neutralidad lumbar'],
    safetyTips: ['Utilizar topes de seguridad y supervisor lateral'],
    recommendedWorkouts: WORKOUTS_STRENGTH_POWER,
  },
  {
    id: 'test_plank_iso',
    name: 'Plancha Isométrica Core',
    shortName: 'Plancha Core',
    capacityCategory: 'Fuerza',
    sportScope: 'Todos',
    objective: 'Evalúa la resistencia isométrica estabilizadora de la zona media.',
    description: 'Mantener alineación neutra de hombros, cadera y tobillos sobre antebrazos durante el mayor tiempo con técnica estricta.',
    protocol: 'Cronómetro inicia al adoptar postura correcta. Se detiene si la cadera cae o se eleva de forma sostenida.',
    materials: ['Colchoneta', 'Cronómetro'],
    durationLabel: 'Máximo',
    attempts: 1,
    recoveryTime: '3 min',
    unit: 's',
    primaryFieldLabel: 'Tiempo Sostenido (s)',
    primaryStep: 5,
    defaultSampleValue: 125,
    secondaryFieldLabel: 'RPE Percibido',
    secondaryUnit: '/10',
    secondaryDefaultValue: 7,
    defaultBenchmark: 120,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.gym,
    commonErrors: ['Contener la respiración', 'Compensar arqueando zona lumbar'],
    safetyTips: ['Interrumpir si aparece molestia lumbar aguda'],
    recommendedWorkouts: WORKOUTS_STRENGTH_POWER,
  },
  {
    id: 'test_cmj',
    name: 'Salto Vertical CMJ',
    shortName: 'Salto CMJ',
    capacityCategory: 'Potencia',
    sportScope: 'Todos',
    objective: 'Evalúa la potencia explosiva del tren inferior con contramovimiento.',
    description: 'Salto vertical máximo con manos en cintura partiendo de posición erguida mediante flexo-extensión fluida.',
    protocol: 'Tres intentos sobre alfombra de contacto o plataforma. Se registra la mayor altura en centímetros.',
    materials: ['Plataforma de contacto', 'Tablet'],
    durationLabel: '3 saltos',
    attempts: 3,
    recoveryTime: '60 s entre saltos',
    unit: 'cm',
    primaryFieldLabel: 'Altura de Salto (cm)',
    primaryStep: 0.5,
    defaultSampleValue: 41.5,
    secondaryFieldLabel: 'Tiempo de Vuelo',
    secondaryUnit: 'ms',
    secondaryDefaultValue: 582,
    defaultBenchmark: 40,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.power,
    commonErrors: ['Flexionar rodillas durante el vuelo para falsear tiempo', 'Separar manos de la cadera'],
    safetyTips: ['Aterrizaje suave amortiguado con ambas piernas'],
    recommendedWorkouts: WORKOUTS_STRENGTH_POWER,
  },
  {
    id: 'test_broad_jump',
    name: 'Salto Horizontal a Pies Juntos',
    shortName: 'Salto Horizontal',
    capacityCategory: 'Potencia',
    sportScope: 'Todos',
    objective: 'Mide la producción de fuerza explosiva en vector horizontal.',
    description: 'Salto hacia adelante desde línea de salida buscando la mayor distancia posible manteniendo el aterrizaje estable.',
    protocol: 'Se mide desde la línea de salida hasta el talón más retrasado en contacto con el suelo.',
    materials: ['Cinta métrica', 'Superficie antideslizante'],
    durationLabel: '3 saltos',
    attempts: 3,
    recoveryTime: '60 s',
    unit: 'cm',
    primaryFieldLabel: 'Distancia (cm)',
    primaryStep: 1,
    defaultSampleValue: 238,
    secondaryFieldLabel: 'Simetría Percibida',
    secondaryUnit: '%',
    secondaryDefaultValue: 96,
    defaultBenchmark: 230,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.power,
    commonErrors: ['Pisar la línea antes de despegar', 'Dar un paso atrás al aterrizar'],
    safetyTips: ['Aterrizar sobre colchoneta fina o césped nivelado'],
    recommendedWorkouts: WORKOUTS_STRENGTH_POWER,
  },
  {
    id: 'test_t_test',
    name: 'T-Test de Agilidad',
    shortName: 'T-Test Agilidad',
    capacityCategory: 'Agilidad',
    sportScope: 'Fútbol, Básquet, Tenis',
    objective: 'Evalúa aceleración, desplazamiento lateral y retroceso en circuito en T.',
    description: 'Cuatro conos dispuestos a 9.14 m y 4.57 m que demandan cambios rápidos de dirección sin cruzar los pies.',
    protocol: 'Salida en A -> B (frente) -> C (lateral) -> D (lateral) -> B -> A (retroceso). Cronometrar el ciclo completo.',
    materials: ['4 Conos', 'Cinta métrica', 'Cronómetro'],
    durationLabel: '10 s aprox.',
    attempts: 2,
    recoveryTime: '3 min',
    unit: 's',
    primaryFieldLabel: 'Tiempo Total (s)',
    primaryStep: 0.05,
    defaultSampleValue: 9.65,
    secondaryFieldLabel: 'Frecuencia Cardíaca',
    secondaryUnit: 'lpm',
    secondaryDefaultValue: 168,
    defaultBenchmark: 9.8,
    higherIsBetter: false,
    imageUrl: EVAL_IMAGES.agility,
    commonErrors: ['Cruzar los pies en desplazamiento lateral', 'No tocar la base del cono'],
    safetyTips: ['Calzado acorde a la superficie para evitar torceduras'],
    recommendedWorkouts: WORKOUTS_AGILITY_COORD,
  },
  {
    id: 'test_sit_reach',
    name: 'Sit & Reach (Flexibilidad)',
    shortName: 'Sit & Reach',
    capacityCategory: 'Movilidad',
    sportScope: 'Todos',
    objective: 'Valora la extensibilidad de la cadena posterior (isquiotibiales y lumbar).',
    description: 'Flexión anterior de tronco sentado con rodillas extendidas empujando la regleta de medición suavemente.',
    protocol: 'Exhalar mientras se desliza la regleta y sostener 2 segundos la marca máxima sin rebotes.',
    materials: ['Cajón Sit & Reach', 'Colchoneta'],
    durationLabel: 'Estático',
    attempts: 3,
    recoveryTime: '30 s',
    unit: 'cm',
    primaryFieldLabel: 'Alcance Máximo (cm)',
    primaryStep: 0.5,
    defaultSampleValue: 29.5,
    secondaryFieldLabel: 'Asimetría',
    secondaryUnit: 'cm',
    secondaryDefaultValue: 1,
    defaultBenchmark: 28,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.sunset,
    commonErrors: ['Flexionar las rodillas durante el empuje', 'Realizar rebotes bruscos'],
    safetyTips: ['Evitar forzar en presencia de dolor agudo lumbar o ciático'],
    recommendedWorkouts: WORKOUTS_MOBILITY_BAL,
  },
  {
    id: 'test_y_balance',
    name: 'Y-Balance Test',
    shortName: 'Y-Balance',
    capacityCategory: 'Equilibrio',
    sportScope: 'Todos',
    objective: 'Mide control postural dinámico y simetría bilateral en apoyo monopodal.',
    description: 'Alcances máximos con el pie libre en tres vectores (anterior, posteromedial y posterolateral) sin perder apoyo.',
    protocol: 'Tres intentos por dirección y pierna. Se registra índice compuesto normalizado (% longitud de pierna).',
    materials: ['Kit Y-Balance', 'Cinta métrica'],
    durationLabel: '5 min',
    attempts: 3,
    recoveryTime: '30 s',
    unit: '%',
    primaryFieldLabel: 'Índice Compuesto (%)',
    primaryStep: 0.5,
    defaultSampleValue: 94.5,
    secondaryFieldLabel: 'Diferencia Bilateral',
    secondaryUnit: 'cm',
    secondaryDefaultValue: 2.5,
    defaultBenchmark: 92,
    higherIsBetter: true,
    imageUrl: EVAL_IMAGES.power,
    commonErrors: ['Apoyar el peso en el bloque deslizante', 'Levantar el talón de apoyo'],
    safetyTips: ['Asistir a deportistas con esguince reciente'],
    recommendedWorkouts: WORKOUTS_MOBILITY_BAL,
  },
  {
    id: 'test_reaction_light',
    name: 'Test de Reacción y Coordinación',
    shortName: 'Reacción Visual',
    capacityCategory: 'Coordinación',
    sportScope: 'Todos',
    objective: 'Evalúa velocidad de reacción visual-motora y coordinación de apoyos.',
    description: 'Secuencia de 10 estímulos aleatorios luminosos o sonoros con respuesta motora precisa en arco de 3 metros.',
    protocol: 'Partir desde punto central. Tocar cada sensor o cono indicado en el menor tiempo promedio posible.',
    materials: ['Luces reactivas / Conos de color', 'Cronómetro'],
    durationLabel: '30 s',
    attempts: 2,
    recoveryTime: '90 s',
    unit: 'ms',
    primaryFieldLabel: 'Tiempo Promedio (ms)',
    primaryStep: 5,
    defaultSampleValue: 410,
    secondaryFieldLabel: 'Aciertos',
    secondaryUnit: '/10',
    secondaryDefaultValue: 10,
    defaultBenchmark: 430,
    higherIsBetter: false,
    imageUrl: EVAL_IMAGES.agility,
    commonErrors: ['Anticipar el lado antes de la señal', 'No regresar al centro entre estímulos'],
    safetyTips: ['Despejar perímetro lateral de obstáculos'],
    recommendedWorkouts: WORKOUTS_AGILITY_COORD,
  },
  {
    id: 'test_rsa_futbol',
    name: 'RSA 6x30 m (Específico Fútbol)',
    shortName: 'RSA 6x30 m',
    capacityCategory: 'Tests por Deporte',
    sportScope: 'Fútbol',
    objective: 'Evalúa la capacidad de repetir sprints máximos con pausa incompleta.',
    description: 'Seis pasadas máximas de 30 metros iniciando cada 20 segundos para cuantificar el índice de fatiga.',
    protocol: 'Sprint 30 m, desaceleración y regreso en trote para estar listo en la línea al segundo 20.',
    materials: ['Fotocélulas', 'Conos', 'Cronómetro'],
    durationLabel: '6 x 30 m',
    attempts: 1,
    recoveryTime: 'Test de alta demanda (48 h post)',
    unit: 's',
    primaryFieldLabel: 'Promedio Sprints (s)',
    primaryStep: 0.02,
    defaultSampleValue: 4.48,
    secondaryFieldLabel: 'Índice de Fatiga',
    secondaryUnit: '%',
    secondaryDefaultValue: 4.2,
    defaultBenchmark: 4.55,
    higherIsBetter: false,
    imageUrl: EVAL_IMAGES.arena,
    commonErrors: ['Dosificar velocidad en la primera repetición', 'Llegar tarde a la línea de salida'],
    safetyTips: ['Requiere base aeróbica previa y entrada en calor progresiva'],
    recommendedWorkouts: WORKOUTS_AEROBIC,
  },
];

export const DEFAULT_ATHLETES: EvalAthleteOption[] = [];

export function loadAthletesFromSaludStore(institutionId: string): EvalAthleteOption[] {
  try {
    const raw = localStorage.getItem(`sportpro_salud_v2_${institutionId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<SaludStoreState>;
    if (!Array.isArray(parsed.athletes) || parsed.athletes.length === 0) {
      return [];
    }
    return parsed.athletes.map((a) => ({
      id: a.id,
      name: a.name,
      sport: a.discipline || 'Fútbol',
      category: a.category || 'Primera',
      team: a.position || a.category || 'Plantel',
    }));
  } catch {
    return [];
  }
}

export function estimateVo2MaxCooper(distanceMeters: number): number {
  const vo2 = (distanceMeters - 504.9) / 44.73;
  return Math.max(20, Math.round(vo2 * 10) / 10);
}

export function computeEvaluationMetrics(params: {
  test: PhysicalTestDef;
  athlete: EvalAthleteOption;
  primaryValue: number;
  secondaryValue?: number;
  previousSameTest?: EvaluationRecord;
  dateISO: string;
  evaluator: string;
  notes: string;
  institutionId: string;
}): EvaluationRecord {
  const { test, athlete, primaryValue, secondaryValue, previousSameTest, dateISO, evaluator, notes, institutionId } = params;
  const benchmark = test.defaultBenchmark;
  const diffRaw = primaryValue - benchmark;
  const diffRounded = Math.round(diffRaw * 100) / 100;

  let ratio = 1;
  if (benchmark > 0 && primaryValue > 0) {
    ratio = test.higherIsBetter ? primaryValue / benchmark : benchmark / primaryValue;
  }

  // Normalize score percentage (benchmark = ~68%, excellent = ~95-100%)
  const scorePct = Math.round(Math.max(18, Math.min(100, 68 * ratio)));

  let statusLevel: EvaluationStatusLevel = 'Bueno';
  if (scorePct >= 88) statusLevel = 'Excelente';
  else if (scorePct >= 78) statusLevel = 'Muy bueno';
  else if (scorePct >= 68) statusLevel = 'Bueno';
  else if (scorePct >= 58) statusLevel = 'Adecuado';
  else if (scorePct >= 46) statusLevel = 'En desarrollo';
  else statusLevel = 'Necesita mejorar';

  // Real evolution % vs previous evaluation of same test
  let evolutionPct: number | null = null;
  if (previousSameTest && previousSameTest.primaryValue > 0) {
    const rawChange = test.higherIsBetter
      ? ((primaryValue - previousSameTest.primaryValue) / previousSameTest.primaryValue) * 100
      : ((previousSameTest.primaryValue - primaryValue) / previousSameTest.primaryValue) * 100;
    evolutionPct = Math.round(rawChange * 10) / 10;
  }

  const diffSign = diffRounded > 0 ? '+' : '';
  const formattedDiff = `${diffSign}${Number.isInteger(diffRounded) ? diffRounded : diffRounded.toFixed(2)} ${test.unit}`;

  const vo2MaxEstimate = test.id === 'test_cooper' ? estimateVo2MaxCooper(primaryValue) : undefined;

  const statusPhrase =
    statusLevel === 'Excelente' || statusLevel === 'Muy bueno'
      ? `sobresaliente para la categoría ${athlete.category}`
      : statusLevel === 'Bueno'
      ? `bueno, mostrando una adecuada base en ${test.capacityCategory.toLowerCase()} para tu categoría y disciplina`
      : statusLevel === 'Adecuado'
      ? `en rango funcional, con margen claro de progresión para optimizar ${test.capacityCategory.toLowerCase()}`
      : `prioritario a fortalecer durante el próximo microciclo de entrenamiento`;

  const vo2Text = vo2MaxEstimate ? ` VO2max estimado: ${vo2MaxEstimate} ml/kg/min.` : '';

  const diagnosisText = `Tu rendimiento en ${test.name} se encuentra en un nivel ${statusPhrase}.${vo2Text}`;

  const aspectsByLevel: string[] =
    statusLevel === 'Excelente' || statusLevel === 'Muy bueno'
      ? [
          `Consolidar la marca alcanzada sin sobreentrenamiento.`,
          `Mantener la eficiencia técnica bajo fatiga competitiva.`,
          `Transferir la ganancia de ${test.capacityCategory.toLowerCase()} a acciones de juego.`,
        ]
      : [
          `Aumentar ${test.capacityCategory.toLowerCase()} para llegar al nivel óptimo.`,
          `Mejorar la recuperación entre esfuerzos repetidos.`,
          `Trabajar la capacidad de sostener ritmo alto y técnica estable.`,
        ];

  const recommendations: string[] = [
    `Respetar al menos ${test.recoveryTime.toLowerCase()} antes de repetir la prueba.`,
    `Registrar RPE post-sesión y monitorear sueño e hidratación en las 48 h previas.`,
    `Integrar 2 a 3 estímulos específicos de ${test.capacityCategory.toLowerCase()} en el plan semanal.`,
    `Reevaluar en 4 a 6 semanas para validar la tendencia evolutiva.`,
  ];

  return {
    id: `eval_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    institutionId,
    athleteId: athlete.id,
    athleteName: athlete.name,
    sport: athlete.sport,
    category: athlete.category,
    team: athlete.team,
    dateISO,
    testId: test.id,
    testName: test.name,
    capacityCategory: test.capacityCategory,
    primaryValue,
    secondaryValue,
    secondaryLabel: test.secondaryFieldLabel,
    secondaryUnit: test.secondaryUnit,
    unit: test.unit,
    benchmark,
    scorePct,
    statusLevel,
    differenceValue: diffRounded,
    differenceText: formattedDiff,
    evolutionPct,
    vo2MaxEstimate,
    diagnosisText,
    aspectsToImprove: aspectsByLevel,
    recommendations,
    evaluator,
    notes,
  };
}

export function buildEmptyEvaluacionStore(institutionId: string): EvaluacionFisicaProStore {
  return {
    athletes: loadAthletesFromSaludStore(institutionId),
    evaluations: [],
    improvementPlans: [],
    customTests: [],
    nextEvaluationDateISO: '',
    nextEvaluationTestName: '',
  };
}

export function buildSeedStore(institutionId: string): EvaluacionFisicaProStore {
  // Clean runtime policy: never auto-seed fake/simulated athletes, evaluations, or plans.
  return buildEmptyEvaluacionStore(institutionId);
}

export function getEvalStorageKey(institutionId: string): string {
  return `sportpro_eval_fisica_pro_v2_${institutionId}`;
}

export function loadEvaluacionStore(institutionId: string): EvaluacionFisicaProStore {
  const empty = buildEmptyEvaluacionStore(institutionId);
  try {
    const raw = localStorage.getItem(getEvalStorageKey(institutionId));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<EvaluacionFisicaProStore>;
    const freshRoster = loadAthletesFromSaludStore(institutionId);
    const savedAthletes = Array.isArray(parsed.athletes)
      ? parsed.athletes.filter((a) => !['ath_1', 'ath_2', 'ath_3', 'ath_4', 'ath_5'].includes(a.id))
      : [];
    const mergedMap = new Map<string, EvalAthleteOption>();
    for (const a of freshRoster) mergedMap.set(a.id, a);
    for (const a of savedAthletes) mergedMap.set(a.id, a);

    const evaluations = Array.isArray(parsed.evaluations)
      ? parsed.evaluations.filter((e) => !e.id.startsWith('eval_seed_'))
      : [];
    const improvementPlans = Array.isArray(parsed.improvementPlans)
      ? parsed.improvementPlans.filter((p) => !p.id.startsWith('plan_seed_'))
      : [];
    return {
      athletes: Array.from(mergedMap.values()),
      evaluations,
      improvementPlans,
      customTests: Array.isArray(parsed.customTests) ? parsed.customTests : [],
      nextEvaluationDateISO: parsed.nextEvaluationDateISO === '2026-12-22' ? '' : parsed.nextEvaluationDateISO || '',
      nextEvaluationTestName: parsed.nextEvaluationTestName === 'Yo-Yo IR1' ? '' : parsed.nextEvaluationTestName || '',
    };
  } catch {
    return empty;
  }
}

export function saveEvaluacionStore(institutionId: string, store: EvaluacionFisicaProStore): void {
  try {
    setCloudLocalItem(getEvalStorageKey(institutionId), JSON.stringify(store));
  } catch {
    // ignore storage quota
  }
}

export function formatDisplayDate(iso: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatNumericValue(value: number, unit: string): string {
  if (!Number.isFinite(value)) return `0 ${unit}`;
  const formatted =
    Math.abs(value) >= 1000 && Number.isInteger(value)
      ? value.toLocaleString('es-AR')
      : Number.isInteger(value)
      ? String(value)
      : value.toFixed(2).replace(/\.00$/, '');
  return `${formatted} ${unit}`;
}

export function exportEvaluacionesCSV(records: EvaluationRecord[], filename = 'evaluaciones_fisicas.csv'): void {
  const headers = ['Fecha', 'Deportista', 'Categoría', 'Deporte', 'Test', 'Capacidad', 'Resultado', 'Unidad', 'Referencia', 'Diferencia', 'Puntaje %', 'Estado', 'Evolución %', 'Evaluador'];
  const rows = records.map((r) => [
    r.dateISO,
    r.athleteName,
    r.category,
    r.sport,
    r.testName,
    r.capacityCategory,
    r.primaryValue,
    r.unit,
    r.benchmark,
    r.differenceText,
    `${r.scorePct}%`,
    r.statusLevel,
    r.evolutionPct !== null ? `${r.evolutionPct > 0 ? '+' : ''}${r.evolutionPct}%` : 'Base',
    r.evaluator,
  ]);
  const csv = [headers, ...rows]
    .map((line) => line.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportEvaluacionPDF(params: {
  institutionName: string;
  athlete: EvalAthleteOption;
  evaluations: EvaluationRecord[];
  activePlan?: ImprovementPlan;
}): void {
  const { institutionName, athlete, evaluations, activePlan } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const today = toLocalDateISO(new Date());

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setFillColor(185, 28, 28);
  doc.rect(0, 34, 210, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('INFORME DE EVALUACIÓN FÍSICA PRO', 14, 16);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(226, 232, 240);
  doc.text(`${institutionName}  ·  Fecha de emisión: ${formatDisplayDate(today)}`, 14, 25);

  // Athlete box
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Datos del Deportista', 14, 46);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Nombre: ${athlete.name}`, 14, 53);
  doc.text(`Disciplina: ${athlete.sport}`, 110, 53);
  doc.text(`Categoría: ${athlete.category}`, 14, 59);
  doc.text(`Plantel / Equipo: ${athlete.team}`, 110, 59);

  // Summary table
  const tableRows = evaluations.map((ev) => [
    formatDisplayDate(ev.dateISO),
    ev.testName,
    ev.capacityCategory,
    formatNumericValue(ev.primaryValue, ev.unit),
    `${ev.benchmark} ${ev.unit}`,
    `${ev.scorePct}%`,
    ev.statusLevel,
  ]);

  autoTable(doc, {
    startY: 66,
    head: [['Fecha', 'Test', 'Capacidad', 'Resultado', 'Referencia', 'Índice', 'Estado']],
    body: tableRows.length > 0 ? tableRows : [['—', 'Sin evaluaciones registradas', '—', '—', '—', '—', '—']],
    headStyles: { fillColor: [185, 28, 28], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  const lastY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 110;
  let cursorY = lastY + 12;

  if (evaluations[0]) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Último Diagnóstico Técnico', 14, cursorY);
    cursorY += 6;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    const splitDiag = doc.splitTextToSize(evaluations[0].diagnosisText, 182);
    doc.text(splitDiag, 14, cursorY);
    cursorY += splitDiag.length * 5 + 4;
  }

  if (activePlan) {
    if (cursorY > 235) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`Plan de Mejora Activo: ${activePlan.title}`, 14, cursorY);
    cursorY += 6;
    autoTable(doc, {
      startY: cursorY,
      head: [['Sesión', 'Objetivo', 'Volumen', 'Frecuencia', 'Intensidad']],
      body: activePlan.sessions.map((s) => [
        `${s.sessionNumber}. ${s.title}`,
        s.description,
        s.durationOrVolume,
        s.frequency,
        s.intensity,
      ]),
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 14, right: 14 },
    });
  }

  // Footer signature lines
  doc.setDrawColor(148, 163, 184);
  doc.line(25, 272, 85, 272);
  doc.line(125, 272, 185, 272);
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Firma del Preparador Físico', 55, 277, { align: 'center' });
  doc.text('Firma del Coordinador Deportivo', 155, 277, { align: 'center' });

  doc.save(`evaluacion_fisica_${athlete.name.toLowerCase().replace(/\s+/g, '_')}_${today}.pdf`);
}
