import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import type { MediaAttachment } from './mediaUtils';

export type GymLevel = 'Principiante' | 'Intermedio' | 'Avanzado';
export type GymPlanStatus = 'Activa' | 'Anterior' | 'Borrador';
export type GymStudentStatus = 'Activo' | 'Inactivo';
export type GymSessionStatus = 'Programada' | 'Completada' | 'Cancelada';
export type GymExerciseType =
  | 'Fuerza'
  | 'Hipertrofia'
  | 'Cardio'
  | 'Funcional'
  | 'Movilidad'
  | 'Potencia'
  | 'Core';

export const GYM_WEEKDAYS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;

export const GYM_MUSCLE_GROUPS = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Cuádriceps',
  'Isquiotibiales',
  'Glúteos',
  'Pantorrillas',
  'Core / Abdomen',
  'Cuerpo completo',
  'Cardiovascular',
] as const;

export const GYM_EXERCISE_TYPES: GymExerciseType[] = [
  'Fuerza',
  'Hipertrofia',
  'Cardio',
  'Funcional',
  'Movilidad',
  'Potencia',
  'Core',
];

export interface GymCategory {
  id: string;
  name: string;
  description: string;
  color: string;
  subcategories: string[];
}

export interface GymExercise {
  id: string;
  name: string;
  description: string;
  technique?: string;
  tips?: string;
  commonMistakes?: string;
  categoryId: string;
  muscleGroup: string;
  primaryMuscles: string;
  secondaryMuscles: string;
  exerciseType: GymExerciseType;
  equipment: string;
  difficulty: GymLevel;
  media: MediaAttachment[];
  linkedUserIds?: string[];
  linkedUsers?: Array<{ id: string; name: string; kind: string; detail?: string }>;
  createdAtISO: string;
}

export interface GymPrescriptionItem {
  id: string;
  exerciseId: string;
  sets: number;
  reps: string;
  weightKg: number;
  restSec: number;
  durationLabel?: string;
  tempo?: string;
  notes: string;
  media?: MediaAttachment[];
}

export interface GymDayBlock {
  id: string;
  dayName: string;
  focus: string;
  items: GymPrescriptionItem[];
}

export interface GymRoutine {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  level: GymLevel;
  isTemplate: boolean;
  days: GymDayBlock[];
  assignedStudentIds: string[];
  media?: MediaAttachment[];
  createdAtISO: string;
}

export interface GymPlan {
  id: string;
  name: string;
  description: string;
  objective: string;
  categoryId: string;
  level: GymLevel;
  status: GymPlanStatus;
  durationWeeks: number;
  startDate: string;
  days: GymDayBlock[];
  routineIds: string[];
  assignedStudentIds: string[];
  media?: MediaAttachment[];
  createdAtISO: string;
}

export interface GymStudent {
  id: string;
  fullName: string;
  dni: string;
  email: string;
  phone: string;
  birthDate: string;
  goal: string;
  level: GymLevel;
  weightKg: number;
  heightCm: number;
  medicalNotes: string;
  status: GymStudentStatus;
  joinedAtISO: string;
  assignedPlanIds: string[];
  assignedRoutineIds: string[];
}

export interface GymProgressEntry {
  id: string;
  studentId: string;
  date: string;
  bodyWeightKg: number;
  bodyFatPct?: number;
  chestCm?: number;
  waistCm?: number;
  armCm?: number;
  legCm?: number;
  topLoadKg: number;
  performanceScore: number;
  personalRecord: string;
  trainerNotes: string;
}

export interface GymCalendarSession {
  id: string;
  title: string;
  studentId: string;
  routineId?: string;
  planId?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMin: number;
  status: GymSessionStatus;
  notes: string;
}

export interface GymWorkoutSetLog {
  setNumber: number;
  targetReps: string;
  actualReps: string;
  targetWeightKg: number;
  actualWeightKg: number;
  completed: boolean;
  notes: string;
  completedAtISO?: string;
}

export interface GymWorkoutExerciseLog {
  key: string;
  dayName: string;
  dayFocus: string;
  exerciseId: string;
  exerciseName: string;
  targetSets: number;
  targetReps: string;
  targetWeightKg: number;
  restSec: number;
  durationLabel?: string;
  coachNotes: string;
  skipped: boolean;
  sets: GymWorkoutSetLog[];
}

export interface GymWorkoutLog {
  id: string;
  sourceType: 'plan' | 'routine';
  planId?: string;
  planName?: string;
  routineId?: string;
  routineName?: string;
  studentId?: string;
  studentName?: string;
  objective: string;
  startedAtISO: string;
  finishedAtISO: string;
  durationSec: number;
  exercisesTotal: number;
  exercisesCompleted: number;
  exercisesSkipped: number;
  setsCompleted: number;
  setsTotal: number;
  totalRepsPerformed: number;
  maxWeightKg: number;
  totalVolumeKg: number;
  notes: string;
  exercises: GymWorkoutExerciseLog[];
}

export interface GymWorkoutSettings {
  defaultRestSec: number;
  useCustomRestOverride: boolean;
  soundsEnabled: boolean;
  volumePct: number;
  autoAdvance: boolean;
  prepSecondsBetweenExercises: number;
  showMedia: boolean;
  setCompleteAlerts: boolean;
}

export const DEFAULT_GYM_WORKOUT_SETTINGS: GymWorkoutSettings = {
  defaultRestSec: 90,
  useCustomRestOverride: false,
  soundsEnabled: true,
  volumePct: 85,
  autoAdvance: false,
  prepSecondsBetweenExercises: 10,
  showMedia: true,
  setCompleteAlerts: true,
};

export interface GymLiveWorkoutDraft {
  sourceType: 'plan' | 'routine';
  planId?: string;
  planName?: string;
  routineId?: string;
  routineName?: string;
  objective: string;
  studentId: string;
  selectedDay: string;
  phase: 'briefing' | 'exercise' | 'transition' | 'complete';
  activeExerciseIndex: number;
  startedAtMs: number;
  elapsedBeforePauseSec: number;
  exerciseLogs: GymWorkoutExerciseLog[];
  workoutNotes: string;
  savedLogId?: string;
  updatedAtISO: string;
}

export interface GymHubState {
  categories: GymCategory[];
  exercises: GymExercise[];
  routines: GymRoutine[];
  plans: GymPlan[];
  students: GymStudent[];
  progress: GymProgressEntry[];
  sessions: GymCalendarSession[];
  workoutLogs: GymWorkoutLog[];
}

export const GYM_HUB_MODULE_IDS = [
  'gim_pro_panel',
  'gim_pro_planificaciones',
  'gim_pro_alumnos',
  'gim_pro_ejercicios',
  'gim_pro_rutinas',
  'gim_pro_categorias',
  'gim_pro_progreso',
  'gim_pro_calendario',
  'gim_pro_informes',
] as const;

export type GymHubModuleId = (typeof GYM_HUB_MODULE_IDS)[number];

export function isGymHubModule(moduleId: string): boolean {
  return (GYM_HUB_MODULE_IDS as readonly string[]).includes(moduleId);
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetDateISO(daysDelta: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysDelta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const INITIAL_GYM_CATEGORIES: GymCategory[] = [
  {
    id: 'cat_musculacion',
    name: 'Musculación',
    description: 'Trabajo estructural con pesas libres y máquinas.',
    color: '#C83246',
    subcategories: ['Full Body', 'Torso / Pierna', 'Weider'],
  },
  {
    id: 'cat_hipertrofia',
    name: 'Hipertrofia',
    description: 'Volumen e intensidad orientados al desarrollo muscular.',
    color: '#E11D48',
    subcategories: ['Push / Pull / Legs', 'Tensión Mecánica', 'Estrés Metabólico'],
  },
  {
    id: 'cat_fuerza',
    name: 'Fuerza',
    description: 'Progresión de cargas máximas y básicos compuestos.',
    color: '#F59E0B',
    subcategories: ['Powerlifting', '5x5', 'Fuerza Relativa'],
  },
  {
    id: 'cat_resistencia',
    name: 'Resistencia',
    description: 'Capacidad aeróbica y tolerancia al trabajo prolongado.',
    color: '#10B981',
    subcategories: ['Aeróbica Base', 'Circuitos', 'Resistencia Muscular'],
  },
  {
    id: 'cat_funcional',
    name: 'Entrenamiento funcional',
    description: 'Patrones de movimiento multiarticulares y estabilidad.',
    color: '#06B6D4',
    subcategories: ['Kettlebell', 'TRX / Suspensión', 'Core & Estabilidad'],
  },
  {
    id: 'cat_cardio',
    name: 'Cardio',
    description: 'Sesiones cardiovasculares continuas e interválicas.',
    color: '#3B82F6',
    subcategories: ['HIIT', 'Zona 2', 'Indoor Cycling'],
  },
  {
    id: 'cat_perdida_peso',
    name: 'Pérdida de peso',
    description: 'Gasto energético sostenible conservando masa magra.',
    color: '#8B5CF6',
    subcategories: ['Metabólico', 'Recomposición', 'Principiantes'],
  },
  {
    id: 'cat_personalizado',
    name: 'Entrenamiento personalizado',
    description: 'Programas individuales adaptados a metas específicas.',
    color: '#EC4899',
    subcategories: ['Readaptación', '1 a 1 Elite', 'Adultos Mayores'],
  },
];

export function createInitialGymHubState(): GymHubState {
  const today = todayISO();
  const exercises: GymExercise[] = [
    {
      id: 'ex_sentadilla_barra',
      name: 'Sentadilla con Barra',
      description: 'Ejercicio básico compuesto para fuerza y masa muscular del tren inferior.',
      technique: 'Coloca los pies al ancho de hombros, pecho alto, inhala y desciende controlando la cadera hacia atrás y abajo hasta romper paralelo; empuja fuerte el suelo manteniendo rodillas alineadas.',
      tips: 'Activa el core antes de bajar y fija la mirada en un punto neutro al frente.',
      commonMistakes: 'Colapsar las rodillas hacia adentro, redondear la zona lumbar o despegar los talones.',
      categoryId: 'cat_fuerza',
      muscleGroup: 'Cuádriceps',
      primaryMuscles: 'Cuádriceps, Glúteo mayor',
      secondaryMuscles: 'Isquiotibiales, Erectores espinales, Core',
      exerciseType: 'Fuerza',
      equipment: 'Barra olímpica, Rack, Discos',
      difficulty: 'Intermedio',
      media: [],
      createdAtISO: today,
    },
    {
      id: 'ex_press_banca',
      name: 'Press de Banca Plano',
      description: 'Empuje horizontal clave para desarrollo de pectoral, deltoides anterior y tríceps.',
      technique: 'Retrae y deprime escápulas, apoya firme los pies, desciende la barra controlada hacia la línea media del pecho y empuja en arco suave hacia la vertical.',
      tips: 'Mantén muñecas neutras y codos a unos 45° respecto del torso.',
      commonMistakes: 'Rebotar la barra en el pecho, abrir demasiado los codos a 90° o levantar la cadera del banco.',
      categoryId: 'cat_hipertrofia',
      muscleGroup: 'Pecho',
      primaryMuscles: 'Pectoral mayor',
      secondaryMuscles: 'Deltoides anterior, Tríceps',
      exerciseType: 'Hipertrofia',
      equipment: 'Banco plano, Barra olímpica, Discos',
      difficulty: 'Intermedio',
      media: [],
      createdAtISO: today,
    },
    {
      id: 'ex_peso_muerto',
      name: 'Peso Muerto Rumano',
      description: 'Bisagra de cadera enfocada en cadena posterior con tensión controlada.',
      technique: 'Con rodillas levemente flexionadas, lleva la cadera hacia atrás manteniendo la barra pegada a los muslos hasta sentir estiramiento en isquios; regresa extendiendo glúteos.',
      tips: 'Imagina que cierras una puerta con los glúteos en cada repetición.',
      commonMistakes: 'Encorvar la espalda alta/lumbar, alejar la barra del cuerpo o hiperextender al subir.',
      categoryId: 'cat_musculacion',
      muscleGroup: 'Isquiotibiales',
      primaryMuscles: 'Isquiotibiales, Glúteos',
      secondaryMuscles: 'Lumbar, Antebrazos, Trapecio',
      exerciseType: 'Fuerza',
      equipment: 'Barra o Mancuernas',
      difficulty: 'Intermedio',
      media: [],
      createdAtISO: today,
    },
    {
      id: 'ex_dominadas',
      name: 'Dominadas Pronas',
      description: 'Tracción vertical con peso corporal o lastre para amplitud dorsal.',
      technique: 'Agarra la barra ligeramente más ancho que los hombros, inicia deprimiendo escápulas y tira llevando el pecho hacia la barra; desciende en control total.',
      tips: 'Aprieta glúteos y abdomen para evitar balanceos durante la subida.',
      commonMistakes: 'Impulsarse con las piernas, hacer medio recorrido o encoger hombros hacia las orejas.',
      categoryId: 'cat_fuerza',
      muscleGroup: 'Espalda',
      primaryMuscles: 'Dorsal ancho',
      secondaryMuscles: 'Bíceps, Romboides, Core',
      exerciseType: 'Fuerza',
      equipment: 'Barra fija, Cinturón lastre (opcional)',
      difficulty: 'Avanzado',
      media: [],
      createdAtISO: today,
    },
    {
      id: 'ex_plancha',
      name: 'Plancha Isométrica',
      description: 'Control anti-extensión del core para estabilidad lumbopélvica.',
      technique: 'Antebrazos apoyados bajo los hombros, cuerpo formando una línea recta de cabeza a talones, retroversión pélvica suave y respiración nasal pausada.',
      tips: 'Contrae glúteos y cuádriceps para maximizar la estabilidad del tronco.',
      commonMistakes: 'Dejar caer la cadera arqueando la lumbar o elevar demasiado los glúteos.',
      categoryId: 'cat_funcional',
      muscleGroup: 'Core / Abdomen',
      primaryMuscles: 'Transverso abdominal, Recto abdominal',
      secondaryMuscles: 'Hombros, Glúteos',
      exerciseType: 'Core',
      equipment: 'Colchoneta',
      difficulty: 'Principiante',
      media: [],
      createdAtISO: today,
    },
    {
      id: 'ex_remo_ergo',
      name: 'Remo Concept2 Intervalos',
      description: 'Trabajo cardiovascular de bajo impacto para potencia aeróbica y resistencia.',
      technique: 'Secuencia de impulso: 1) empuja con piernas, 2) inclina ligeramente el torso, 3) tracciona con brazos al abdomen bajo. Regresa en orden inverso.',
      tips: 'Prioriza una remada larga y potente con ritmo de recuperación controlado.',
      commonMistakes: 'Tirar primero con los brazos, encorvar la espalda o encoger demasiado en la salida.',
      categoryId: 'cat_cardio',
      muscleGroup: 'Cardiovascular',
      primaryMuscles: 'Sistema cardiorrespiratorio, Piernas, Espalda',
      secondaryMuscles: 'Bíceps, Core',
      exerciseType: 'Cardio',
      equipment: 'Remo ergómetro',
      difficulty: 'Principiante',
      media: [],
      createdAtISO: today,
    },
  ];

  const routines: GymRoutine[] = [
    {
      id: 'rut_fuerza_a',
      name: 'Fuerza Base A (Torso / Pierna)',
      description: 'Sesión principal de básicos con descansos amplios para progresión de cargas.',
      categoryId: 'cat_fuerza',
      level: 'Intermedio',
      isTemplate: true,
      days: [
        {
          id: 'day_fa_1',
          dayName: 'Lunes',
          focus: 'Pierna & Core',
          items: [
            { id: 'it_1', exerciseId: 'ex_sentadilla_barra', sets: 4, reps: '6', weightKg: 80, restSec: 150, notes: 'Controlar profundidad y pausa abajo.' },
            { id: 'it_2', exerciseId: 'ex_peso_muerto', sets: 3, reps: '8', weightKg: 60, restSec: 120, notes: 'Espalda neutra en todo el recorrido.' },
            { id: 'it_3', exerciseId: 'ex_plancha', sets: 3, reps: '45 seg', weightKg: 0, restSec: 60, notes: 'Respiración controlada.' },
          ],
        },
        {
          id: 'day_fa_2',
          dayName: 'Miércoles',
          focus: 'Torso Completo',
          items: [
            { id: 'it_4', exerciseId: 'ex_press_banca', sets: 4, reps: '6-8', weightKg: 65, restSec: 120, notes: 'Escápulas retraídas.' },
            { id: 'it_5', exerciseId: 'ex_dominadas', sets: 4, reps: '6', weightKg: 0, restSec: 120, notes: 'Usar banda si es necesario.' },
          ],
        },
        {
          id: 'day_fa_3',
          dayName: 'Viernes',
          focus: 'Metabólico & Cardio',
          items: [
            { id: 'it_6', exerciseId: 'ex_remo_ergo', sets: 5, reps: '500 m', weightKg: 0, restSec: 90, notes: 'Ritmo sostenido Zona 4.' },
            { id: 'it_7', exerciseId: 'ex_plancha', sets: 3, reps: '60 seg', weightKg: 0, restSec: 45, notes: 'Activar glúteos.' },
          ],
        },
      ],
      assignedStudentIds: ['stu_1', 'stu_2'],
      createdAtISO: today,
    },
    {
      id: 'rut_hipertrofia_inicio',
      name: 'Adaptación Hipertrofia Full Body',
      description: 'Rutina de 2 días orientada a técnica, control y ganancia muscular inicial.',
      categoryId: 'cat_hipertrofia',
      level: 'Principiante',
      isTemplate: true,
      days: [
        {
          id: 'day_hb_1',
          dayName: 'Martes',
          focus: 'Cuerpo Completo A',
          items: [
            { id: 'it_8', exerciseId: 'ex_sentadilla_barra', sets: 3, reps: '10', weightKg: 40, restSec: 90, notes: 'RIR 2.' },
            { id: 'it_9', exerciseId: 'ex_press_banca', sets: 3, reps: '10', weightKg: 35, restSec: 90, notes: 'Controlar bajada 2s.' },
          ],
        },
        {
          id: 'day_hb_2',
          dayName: 'Jueves',
          focus: 'Cuerpo Completo B',
          items: [
            { id: 'it_10', exerciseId: 'ex_peso_muerto', sets: 3, reps: '12', weightKg: 30, restSec: 90, notes: 'Enfoque en estiramiento.' },
            { id: 'it_11', exerciseId: 'ex_plancha', sets: 3, reps: '30 seg', weightKg: 0, restSec: 60, notes: 'Cadera alineada.' },
          ],
        },
      ],
      assignedStudentIds: ['stu_3'],
      createdAtISO: today,
    },
  ];

  const plans: GymPlan[] = [
    {
      id: 'plan_fuerza_q1',
      name: 'Plan Progresión Fuerza 8 Semanas',
      description: 'Bloque de fuerza base e hipertrofia complementaria para alumnos intermedios.',
      objective: 'Aumentar un 10% las cargas en sentadilla y press de banca manteniendo técnica.',
      categoryId: 'cat_fuerza',
      level: 'Intermedio',
      status: 'Activa',
      durationWeeks: 8,
      startDate: offsetDateISO(-14),
      days: routines[0].days.map((d) => ({ ...d, items: d.items.map((it) => ({ ...it })) })),
      routineIds: ['rut_fuerza_a'],
      assignedStudentIds: ['stu_1', 'stu_2'],
      createdAtISO: today,
    },
  ];

  const students: GymStudent[] = [
    {
      id: 'stu_1',
      fullName: 'Martín Álvarez',
      dni: '38451209',
      email: 'martin.alvarez@ejemplo.com',
      phone: '11-5520-1144',
      birthDate: '1995-04-12',
      goal: 'Fuerza máxima y composición corporal',
      level: 'Intermedio',
      weightKg: 79.4,
      heightCm: 178,
      medicalNotes: 'Apto médico vigente. Sin lesiones.',
      status: 'Activo',
      joinedAtISO: offsetDateISO(-90),
      assignedPlanIds: ['plan_fuerza_q1'],
      assignedRoutineIds: ['rut_fuerza_a'],
    },
    {
      id: 'stu_2',
      fullName: 'Valentina Sosa',
      dni: '41203891',
      email: 'valentina.sosa@ejemplo.com',
      phone: '11-4890-3321',
      birthDate: '1998-09-25',
      goal: 'Hipertrofia y rendimiento deportivo',
      level: 'Intermedio',
      weightKg: 62.0,
      heightCm: 166,
      medicalNotes: 'Apto médico al día.',
      status: 'Activo',
      joinedAtISO: offsetDateISO(-60),
      assignedPlanIds: ['plan_fuerza_q1'],
      assignedRoutineIds: ['rut_fuerza_a'],
    },
    {
      id: 'stu_3',
      fullName: 'Lucas Ferreyra',
      dni: '43910224',
      email: 'lucas.ferreyra@ejemplo.com',
      phone: '11-6211-8890',
      birthDate: '2001-01-17',
      goal: 'Adaptación inicial y pérdida de peso',
      level: 'Principiante',
      weightKg: 88.2,
      heightCm: 181,
      medicalNotes: 'Priorizar movilidad de tobillo.',
      status: 'Activo',
      joinedAtISO: offsetDateISO(-21),
      assignedPlanIds: [],
      assignedRoutineIds: ['rut_hipertrofia_inicio'],
    },
  ];

  const progress: GymProgressEntry[] = [
    {
      id: 'prg_1',
      studentId: 'stu_1',
      date: offsetDateISO(-28),
      bodyWeightKg: 80.5,
      bodyFatPct: 16.4,
      chestCm: 101,
      waistCm: 84,
      armCm: 36,
      legCm: 58,
      topLoadKg: 72.5,
      performanceScore: 76,
      personalRecord: 'Sentadilla 4x6 con 72.5 kg',
      trainerNotes: 'Buena adherencia semanal.',
    },
    {
      id: 'prg_2',
      studentId: 'stu_1',
      date: offsetDateISO(-14),
      bodyWeightKg: 80.0,
      bodyFatPct: 15.8,
      chestCm: 102,
      waistCm: 83,
      armCm: 36.5,
      legCm: 58.5,
      topLoadKg: 77.5,
      performanceScore: 83,
      personalRecord: 'Sentadilla 4x6 con 77.5 kg',
      trainerNotes: 'Progresión limpia sin fatiga excesiva.',
    },
    {
      id: 'prg_3',
      studentId: 'stu_1',
      date: today,
      bodyWeightKg: 79.4,
      bodyFatPct: 15.1,
      chestCm: 102.5,
      waistCm: 82,
      armCm: 37,
      legCm: 59,
      topLoadKg: 82.5,
      performanceScore: 90,
      personalRecord: 'Sentadilla 4x6 con 82.5 kg (PR)',
      trainerNotes: 'Excelente técnica y recuperación.',
    },
    {
      id: 'prg_4',
      studentId: 'stu_2',
      date: offsetDateISO(-14),
      bodyWeightKg: 62.4,
      bodyFatPct: 21.0,
      chestCm: 89,
      waistCm: 67,
      armCm: 28,
      legCm: 54,
      topLoadKg: 55,
      performanceScore: 82,
      personalRecord: 'Peso Muerto Rumano 3x8 con 55 kg',
      trainerNotes: 'Gran estabilidad lumbar.',
    },
    {
      id: 'prg_5',
      studentId: 'stu_2',
      date: today,
      bodyWeightKg: 62.0,
      bodyFatPct: 20.4,
      chestCm: 89.5,
      waistCm: 66.5,
      armCm: 28.5,
      legCm: 54.5,
      topLoadKg: 60,
      performanceScore: 88,
      personalRecord: 'Peso Muerto Rumano 3x8 con 60 kg (PR)',
      trainerNotes: 'Aumentar volumen en tren superior.',
    },
  ];

  const sessions: GymCalendarSession[] = [
    {
      id: 'ses_1',
      title: 'Pierna & Core · Martín',
      studentId: 'stu_1',
      routineId: 'rut_fuerza_a',
      planId: 'plan_fuerza_q1',
      date: today,
      time: '09:00',
      durationMin: 60,
      status: 'Programada',
      notes: 'Revisar técnica en sentadilla.',
    },
    {
      id: 'ses_2',
      title: 'Torso Fuerza · Valentina',
      studentId: 'stu_2',
      routineId: 'rut_fuerza_a',
      planId: 'plan_fuerza_q1',
      date: offsetDateISO(1),
      time: '18:00',
      durationMin: 60,
      status: 'Programada',
      notes: 'Controlar pausas en banca.',
    },
    {
      id: 'ses_3',
      title: 'Adaptación Full Body · Lucas',
      studentId: 'stu_3',
      routineId: 'rut_hipertrofia_inicio',
      date: offsetDateISO(-1),
      time: '17:00',
      durationMin: 50,
      status: 'Completada',
      notes: 'Excelente tolerancia al volumen.',
    },
  ];

  return {
    categories: INITIAL_GYM_CATEGORIES,
    exercises,
    routines,
    plans,
    students,
    progress,
    sessions,
    workoutLogs: [],
  };
}

export function getGymHubStorageKey(institutionId: string): string {
  return `sportpro_gym_hub_v1_${institutionId || 'default'}`;
}

export function loadGymHubState(institutionId: string): GymHubState {
  const key = getGymHubStorageKey(institutionId);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return createInitialGymHubState();
    const parsed = JSON.parse(raw) as Partial<GymHubState>;
    if (!parsed || typeof parsed !== 'object') return createInitialGymHubState();
    return {
      categories: Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : INITIAL_GYM_CATEGORIES,
      exercises: Array.isArray(parsed.exercises) ? parsed.exercises : [],
      routines: Array.isArray(parsed.routines) ? parsed.routines : [],
      plans: Array.isArray(parsed.plans) ? parsed.plans : [],
      students: Array.isArray(parsed.students) ? parsed.students : [],
      progress: Array.isArray(parsed.progress) ? parsed.progress : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      workoutLogs: Array.isArray(parsed.workoutLogs) ? parsed.workoutLogs : [],
    };
  } catch {
    return createInitialGymHubState();
  }
}

export function saveGymHubState(institutionId: string, state: GymHubState): void {
  const key = getGymHubStorageKey(institutionId);
  try {
    setCloudLocalItem(key, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function getGymWorkoutSettingsKey(institutionId: string): string {
  return `sportpro_gym_live_settings_v1_${institutionId || 'default'}`;
}

export function loadGymWorkoutSettings(institutionId: string): GymWorkoutSettings {
  try {
    const raw = window.localStorage.getItem(getGymWorkoutSettingsKey(institutionId));
    if (!raw) return DEFAULT_GYM_WORKOUT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GymWorkoutSettings>;
    return {
      ...DEFAULT_GYM_WORKOUT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_GYM_WORKOUT_SETTINGS;
  }
}

export function saveGymWorkoutSettings(
  institutionId: string,
  settings: GymWorkoutSettings
): void {
  try {
    window.localStorage.setItem(
      getGymWorkoutSettingsKey(institutionId),
      JSON.stringify(settings)
    );
  } catch {
    // ignore
  }
}

export function getGymLiveDraftKey(institutionId: string): string {
  return `sportpro_gym_live_draft_v1_${institutionId || 'default'}`;
}

export function loadGymLiveDraft(institutionId: string): GymLiveWorkoutDraft | null {
  try {
    const raw = window.localStorage.getItem(getGymLiveDraftKey(institutionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GymLiveWorkoutDraft;
    if (!parsed || !Array.isArray(parsed.exerciseLogs) || parsed.exerciseLogs.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGymLiveDraft(
  institutionId: string,
  draft: GymLiveWorkoutDraft
): void {
  try {
    window.localStorage.setItem(getGymLiveDraftKey(institutionId), JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function clearGymLiveDraft(institutionId: string): void {
  try {
    window.localStorage.removeItem(getGymLiveDraftKey(institutionId));
  } catch {
    // ignore
  }
}

export function estimateWorkoutMinutes(
  exercises: Array<{ sets: number; restSec: number }>
): number {
  const totalSec = exercises.reduce((acc, ex) => {
    const workPerSet = 45;
    const rest = Math.max(20, ex.restSec || 60);
    return acc + ex.sets * (workPerSet + rest);
  }, 0);
  return Math.max(5, Math.round(totalSec / 60));
}

export function exportGymCsvReport(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\n'
  );
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportGymPdfReport(instName: string, state: GymHubState): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 16;
  let y = margin;

  pdf.setFillColor(200, 50, 70);
  pdf.roundedRect(margin, y, pageW - margin * 2, 18, 3, 3, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.text(`INFORME DEL ÁREA DE GIMNASIO · ${instName.toUpperCase().slice(0, 34)}`, margin + 6, y + 11);
  y += 26;

  pdf.setTextColor(30, 41, 59);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.text(`Generado: ${new Date().toLocaleString('es-AR')}`, margin, y);
  y += 8;

  const activeStudents = state.students.filter((s) => s.status === 'Activo').length;
  const completedSessions = state.sessions.filter((s) => s.status === 'Completada').length;
  const summaryRows: Array<[string, string]> = [
    ['Alumnos Activos / Total', `${activeStudents} / ${state.students.length}`],
    ['Planificaciones Creadas', `${state.plans.length}`],
    ['Rutinas Registradas', `${state.routines.length}`],
    ['Ejercicios en Biblioteca', `${state.exercises.length}`],
    ['Categorías Configuradas', `${state.categories.length}`],
    ['Registros de Progreso', `${state.progress.length}`],
    ['Sesiones Completadas / Total', `${completedSessions} / ${state.sessions.length}`],
  ];

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text('Resumen Ejecutivo', margin, y);
  y += 6;

  pdf.setFontSize(9.5);
  for (const [label, value] of summaryRows) {
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text(label, margin, y);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text(value, margin + 80, y);
    y += 6;
  }

  y += 6;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text('Alumnos y Asignaciones', margin, y);
  y += 6;

  pdf.setFontSize(8.8);
  for (const stu of state.students) {
    if (y > pageH - 22) {
      pdf.addPage();
      y = margin;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text(`${stu.fullName} (${stu.status} · ${stu.level})`, margin, y);
    y += 4.8;
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    const planNames = stu.assignedPlanIds
      .map((id) => state.plans.find((p) => p.id === id)?.name)
      .filter(Boolean)
      .join(', ');
    const routineNames = stu.assignedRoutineIds
      .map((id) => state.routines.find((r) => r.id === id)?.name)
      .filter(Boolean)
      .join(', ');
    pdf.text(
      `Objetivo: ${stu.goal || 'N/A'} | Planes: ${planNames || 'Ninguno'} | Rutinas: ${routineNames || 'Ninguna'}`,
      margin + 2,
      y,
      { maxWidth: pageW - margin * 2 - 4 }
    );
    y += 7;
  }

  pdf.save(`informe_gimnasio_${todayISO()}.pdf`);
}
