import { setCloudLocalItem } from './cloudLocalWrite';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  ExerciseBlockType,
  ExerciseCatalogItem,
  ExerciseGroupingMode,
  ExerciseType,
  MatchDayTag,
  PlannedSession,
  SessionBlock,
  SessionExerciseSlot,
  SPORTS_DISCIPLINES_CATALOG,
  TRAINING_OBJECTIVES_CATALOG,
  normalizeExerciseItem,
} from './planningUtils';
import { CategoryAreaBinding } from './categoriesUtils';
import { AthleteSessionLog, deriveWeekDayFromISO } from './trainingsUtils';

export type WorkoutStatus =
  | 'Borrador'
  | 'En preparación'
  | 'Programado'
  | 'En ejecución'
  | 'Finalizado'
  | 'Cancelado';

export type WorkoutLevel = 'Inicial' | 'Intermedio' | 'Avanzado' | 'Elite / Profesional';

export type WorkoutViewMode = 'lista' | 'tarjetas' | 'circuito' | 'estaciones';

export type WorkoutFieldSurface =
  | 'Fútbol'
  | 'Fútbol reducido'
  | 'Básquet'
  | 'Vóley'
  | 'Handball'
  | 'Cancha genérica'
  | 'Gimnasio'
  | 'Espacio personalizado';

export const WORKOUT_STATUS_LIST: WorkoutStatus[] = [
  'Borrador',
  'En preparación',
  'Programado',
  'En ejecución',
  'Finalizado',
  'Cancelado',
];

export const WORKOUT_LEVELS: WorkoutLevel[] = [
  'Inicial',
  'Intermedio',
  'Avanzado',
  'Elite / Profesional',
];

export const PREDEFINED_TRAINING_BLOCKS: Array<{
  key: string;
  name: string;
  color: string;
  blockType: ExerciseBlockType;
  defaultDurationMin: number;
  defaultIntensity: 'Muy Baja' | 'Baja' | 'Media' | 'Alta' | 'Máxima';
  description: string;
  objective: string;
}> = [
  {
    key: 'entrada_calor',
    name: 'Entrada en calor',
    color: '#C68A32',
    blockType: 'Activación / Movilidad',
    defaultDurationMin: 12,
    defaultIntensity: 'Baja',
    description: 'Elevación térmica progresiva y preparación cardiorrespiratoria.',
    objective: 'Elevar temperatura central y preparar el sistema nervioso.',
  },
  {
    key: 'movilidad_articular',
    name: 'Movilidad articular',
    color: '#C68A32',
    blockType: 'Activación / Movilidad',
    defaultDurationMin: 8,
    defaultIntensity: 'Muy Baja',
    description: 'Rango de movimiento activo en cadera, tobillo y columna torácica.',
    objective: 'Optimizar amplitudes articulares previas a cargas o sprints.',
  },
  {
    key: 'activacion_muscular',
    name: 'Activación muscular',
    color: '#C96846',
    blockType: 'Activación / Movilidad',
    defaultDurationMin: 10,
    defaultIntensity: 'Media',
    description: 'Reclutamiento específico de core, glúteos y estabilizadores.',
    objective: 'Estabilidad lumbopélvica y prevención articular.',
  },
  {
    key: 'activacion_especifica',
    name: 'Activación específica',
    color: '#C96846',
    blockType: 'Activación / Movilidad',
    defaultDurationMin: 10,
    defaultIntensity: 'Media',
    description: 'Rondos, desplazamientos específicos y gestos de la disciplina.',
    objective: 'Conectar coordinación neuromotora con el contenido principal.',
  },
  {
    key: 'parte_principal',
    name: 'Parte principal',
    color: '#C83246',
    blockType: 'Técnico-Táctico',
    defaultDurationMin: 30,
    defaultIntensity: 'Alta',
    description: 'Núcleo prioritario de la sesión según el objetivo del microciclo.',
    objective: 'Consolidar el estímulo central físico o táctico del día.',
  },
  {
    key: 'fuerza',
    name: 'Fuerza',
    color: '#C94040',
    blockType: 'Fuerza & Potencia',
    defaultDurationMin: 25,
    defaultIntensity: 'Alta',
    description: 'Levantamientos estructurales, VBT, contraste o empuje/tracción.',
    objective: 'Desarrollar fuerza máxima, explosiva o estabilidad bajo carga.',
  },
  {
    key: 'velocidad',
    name: 'Velocidad',
    color: '#C83246',
    blockType: 'Fuerza & Potencia',
    defaultDurationMin: 18,
    defaultIntensity: 'Máxima',
    description: 'Aceleración, velocidad máxima, cambios de dirección y reactividad.',
    objective: 'Máxima velocidad de ejecución con pausas completas.',
  },
  {
    key: 'resistencia',
    name: 'Resistencia',
    color: '#3B7DDD',
    blockType: 'Metabólico / Resistencia',
    defaultDurationMin: 20,
    defaultIntensity: 'Alta',
    description: 'Intermitentes HIIT, RSA, juegos reducidos o zonas aeróbicas.',
    objective: 'Capacidad de repetir esfuerzos de alta intensidad.',
  },
  {
    key: 'tecnica',
    name: 'Técnica',
    color: '#2B8499',
    blockType: 'Técnico-Táctico',
    defaultDurationMin: 18,
    defaultIntensity: 'Media',
    description: 'Perfeccionamiento analítico o contextual del gesto deportivo.',
    objective: 'Precisión biomecánica y eficacia bajo fatiga controlada.',
  },
  {
    key: 'tactica',
    name: 'Táctica',
    color: '#735EC2',
    blockType: 'Técnico-Táctico',
    defaultDurationMin: 25,
    defaultIntensity: 'Alta',
    description: 'Situaciones colectivas, principios de juego, superioridades y ABP.',
    objective: 'Toma de decisiones colectiva y coordinación posicional.',
  },
  {
    key: 'complementario',
    name: 'Trabajo complementario',
    color: '#6E5DC6',
    blockType: 'Fuerza & Potencia',
    defaultDurationMin: 12,
    defaultIntensity: 'Media',
    description: 'Preventivos excéntricos, core anti-rotación y asimetrías.',
    objective: 'Refuerzo individualizado y compensación de cargas.',
  },
  {
    key: 'recuperacion',
    name: 'Recuperación',
    color: '#2E8B6D',
    blockType: 'Recuperación',
    defaultDurationMin: 10,
    defaultIntensity: 'Baja',
    description: 'Descarga progresiva, respiración diafragmática y movilidad suave.',
    objective: 'Facilitar retorno a la homeostasis post-estímulo.',
  },
  {
    key: 'vuelta_calma',
    name: 'Vuelta a la calma',
    color: '#2B8499',
    blockType: 'Recuperación',
    defaultDurationMin: 8,
    defaultIntensity: 'Muy Baja',
    description: 'Elongación asistida, foam roller, crioterapia o feedback grupal.',
    objective: 'Cierre de sesión, descarga tisular y registro de RPE.',
  },
];

export const STANDARD_MATERIALS_CATALOG = [
  'Conos',
  'Pelotas',
  'Barras',
  'Mancuernas',
  'Discos',
  'Bandas elásticas',
  'Vallas',
  'Escaleras de coordinación',
  'Colchonetas',
  'Máquinas',
  'Petos / Pecheras',
  'Arcos portátiles',
  'Cronómetro / Células',
  'Encoder VBT',
  'Medicine Ball / Ketlebells',
] as const;

export const WORKOUT_TIMERS_PRESETS = [
  { id: 'general', label: 'Cronómetro General', mode: 'stopwatch' as const, workSec: 0, restSec: 0, rounds: 1 },
  { id: 'regresivo_15', label: 'Regresivo 15 min', mode: 'countdown' as const, workSec: 900, restSec: 0, rounds: 1 },
  { id: 'hiit_30_30', label: 'HIIT 30s x 30s (8 rondas)', mode: 'hiit' as const, workSec: 30, restSec: 30, rounds: 8 },
  { id: 'tabata_20_10', label: 'Tabata 20s x 10s (8 rondas)', mode: 'hiit' as const, workSec: 20, restSec: 10, rounds: 8 },
  { id: 'estacion_45_15', label: 'Circuito Estaciones 45s x 15s (6)', mode: 'station' as const, workSec: 45, restSec: 15, rounds: 6 },
  { id: 'ronda_3x60', label: 'Rondas 3 min x 60s pausa (4)', mode: 'round' as const, workSec: 180, restSec: 60, rounds: 4 },
];

export interface WorkoutExerciseConfigPreset {
  id: string;
  label: string;
  exerciseId: string;
  sets?: number;
  reps?: string;
  loadKg?: number;
  durationSec?: number;
  distanceMeters?: number;
  restBetweenSetsSec?: number;
  intensityLabel?: string;
  loadPct?: number;
  rpe: number;
  rir?: number;
  tempo?: string;
  velocityTarget?: string;
  frequencyLabel?: string;
  roundsCount?: number;
  stationsCount?: number;
  roundRestSec?: number;
  technicalCues?: string;
  notes?: string;
}

export interface LabWorkoutExercise extends SessionExerciseSlot {
  blockId: string;
  speedTarget?: string;
  roundsCount?: number;
  stationsCount?: number;
  roundRestSec?: number;
  groupId?: string;
  stationNumber?: number;
  participantTarget?: string;
  customConfigLabel?: string;
  attachedMediaTarget?: 'exercise' | 'instructions' | 'notes';
  instructionsMediaIds?: string[];
  notesMediaIds?: string[];
}

export interface LabCircuitConfig {
  enabled: boolean;
  circuitName: string;
  stationsCount: number;
  stationDurationSec: number;
  stationRestSec: number;
  roundsCount: number;
  roundRestSec: number;
  autoRotateGroups: boolean;
  notes?: string;
}

export interface LabWorkoutBlock extends SessionBlock {
  description: string;
  objective: string;
  intensityLabel: 'Muy Baja' | 'Baja' | 'Media' | 'Alta' | 'Máxima';
  isCollapsed?: boolean;
  groupMode?: ExerciseGroupingMode;
  circuit?: LabCircuitConfig;
}

export interface LabWorkoutGroup {
  id: string;
  name: string;
  color: string;
  responsible: string;
  scheduleNote: string;
  venueZone: string;
  materialsNote: string;
  durationMin: number;
  observations: string;
  sameAsMain: boolean;
  assignedStation: number;
  athleteIds: string[];
}

export interface LabMaterialItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  autoCalculated: boolean;
  isCustom?: boolean;
  ready?: boolean;
  notes?: string;
}

export interface WhiteboardElement {
  id: string;
  kind: 'player_a' | 'player_b' | 'gk' | 'cone' | 'ball' | 'goal' | 'zone' | 'text' | 'arrow' | 'path' | 'circuit_num';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  points?: Array<{ x: number; y: number }>;
  color: string;
  label?: string;
  size?: number;
}

export interface LabWhiteboardDiagram {
  id: string;
  title: string;
  surface: WorkoutFieldSurface;
  customWidth?: number;
  customHeight?: number;
  elements: WhiteboardElement[];
  previewDataUrl?: string;
  attachedToWorkout: boolean;
  updatedAtISO: string;
}

export interface LabTimerConfig {
  id: string;
  label: string;
  mode: 'stopwatch' | 'countdown' | 'exercise' | 'station' | 'round' | 'interval' | 'hiit' | 'custom';
  workSec: number;
  restSec: number;
  rounds: number;
  soundEnabled: boolean;
  visualFlashEnabled: boolean;
}

export interface LabExecutionSummary {
  actualStartTime: string;
  actualEndTime: string;
  actualDurationMin: number;
  elapsedSeconds?: number;
  completedExerciseIds: string[];
  skippedExerciseIds: string[];
  completedSetsBySlotId?: Record<string, number[]>;
  modifiedExerciseNotes: Record<string, { actualSets?: number; actualReps?: string; actualLoadKg?: number; note?: string }>;
  perceivedTeamRpe: number;
  weatherCondition?: string;
  surfaceCondition?: string;
  organizationalIncidents: string;
  generalObservations: string;
  finalizedAtISO?: string;
}

export interface WorkoutMediaLink {
  id: string;
  assetId: string;
  targetScope: 'workout' | 'block' | 'exercise' | 'instructions' | 'notes' | 'diagram';
  targetId: string;
  title: string;
  mediaType: 'image' | 'video' | 'gif' | 'pdf';
}

export interface DailyWorkoutLab {
  id: string;
  code: string;
  title: string;
  sport: string;
  institutionId: string;
  institutionName: string;
  teamName: string;
  categoryId: string;
  categoryName: string;
  division: string;
  groupName: string;
  dateISO: string;
  dayLabel: 'Lun' | 'Mar' | 'Mié' | 'Jue' | 'Vie' | 'Sáb' | 'Dom';
  mdTag: MatchDayTag;
  startTime: string;
  endTime: string;
  estimatedDurationMin: number;
  venue: string;
  headCoach: string;
  fitnessCoach: string;
  participantCount: number;
  level: WorkoutLevel;
  mainObjective: string;
  secondaryObjectives: string[];
  expectedIntensity: 'Muy Baja' | 'Baja' | 'Media' | 'Alta' | 'Máxima';
  targetRpe: number;
  loadAu: number;
  modality: string;
  customTags: string[];
  generalObservations: string;
  status: WorkoutStatus;
  scope: 'institutional' | 'personal';
  ownerUid: string;
  ownerName: string;
  planId?: string;
  microcycleId?: string;
  macrocycleId?: string;
  syncedModuleItemId?: string;
  viewMode: WorkoutViewMode;
  blocks: LabWorkoutBlock[];
  exercises: LabWorkoutExercise[];
  groups: LabWorkoutGroup[];
  materials: LabMaterialItem[];
  mediaAssetIds: string[];
  mediaLinks: WorkoutMediaLink[];
  diagrams: LabWhiteboardDiagram[];
  timers: LabTimerConfig[];
  participants: AthleteSessionLog[];
  execution: LabExecutionSummary;
  isFavorite?: boolean;
  lastUsedAtISO?: string;
  version: number;
  createdAtISO: string;
  updatedAtISO: string;
  // Vinculación centralizada por IDs reales
  sportId?: string;
  categoryIds?: string[];
  areaId?: string;
  subareaId?: string;
  categoryBindings?: CategoryAreaBinding[];
  linkedPlanSessionId?: string;
}

export interface WorkoutTemplateLab {
  id: string;
  institutionId: string;
  name: string;
  description: string;
  sport: string;
  sportId?: string;
  categoryId?: string;
  areaId?: string;
  subareaId?: string;
  categoryBindings?: CategoryAreaBinding[];
  level: WorkoutLevel;
  scope: 'personal' | 'institutional';
  isFavorite: boolean;
  ownerUid: string;
  ownerName: string;
  blocks: LabWorkoutBlock[];
  exercises: LabWorkoutExercise[];
  materials: LabMaterialItem[];
  tags: string[];
  estimatedDurationMin: number;
  targetRpe: number;
  createdAtISO: string;
}

export interface WorkoutHistoryItem {
  id: string;
  workoutId: string;
  workoutTitle: string;
  action: 'creado' | 'borrador' | 'editado' | 'duplicado' | 'plantilla' | 'iniciado' | 'finalizado' | 'ia_aplicada' | 'eliminado';
  actorName: string;
  actorRole: string;
  summary: string;
  version: number;
  createdAtISO: string;
}

export interface TrainingLabStore {
  workouts: DailyWorkoutLab[];
  templates: WorkoutTemplateLab[];
  history: WorkoutHistoryItem[];
  savedExerciseConfigs: WorkoutExerciseConfigPreset[];
}

export function buildDefaultMaterialsFromWorkout(
  blocks: LabWorkoutBlock[],
  exercises: LabWorkoutExercise[],
  exerciseCatalog: ExerciseCatalogItem[],
  participantsCount: number,
  groupsCount: number
): LabMaterialItem[] {
  const counts = new Map<string, { qty: number; unit: string; notes: string }>();

  const bump = (name: string, qty: number, unit: string, notes: string) => {
    const clean = name.trim();
    if (!clean) return;
    const prev = counts.get(clean);
    if (prev) {
      prev.qty = Math.max(prev.qty, qty);
      if (notes && !prev.notes.includes(notes)) prev.notes = `${prev.notes}; ${notes}`;
    } else {
      counts.set(clean, { qty, unit, notes });
    }
  };

  exercises.forEach((slot) => {
    const lib = exerciseCatalog.find((e) => e.id === slot.exerciseId);
    const eqRaw = lib?.equipment || slot.librarySnapshot?.equipment || '';
    const stations = slot.stationsCount || Math.max(1, groupsCount);
    const lower = eqRaw.toLowerCase();

    if (lower.includes('cono')) bump('Conos', Math.max(12, stations * 4), 'unidades', slot.exerciseName);
    if (lower.includes('pelota') || lower.includes('balón') || lower.includes('balon')) {
      bump('Pelotas', Math.max(6, Math.ceil(participantsCount / 2)), 'unidades', slot.exerciseName);
    }
    if (lower.includes('barra')) bump('Barras', Math.max(2, Math.ceil(participantsCount / 4)), 'unidades', slot.exerciseName);
    if (lower.includes('mancuerna')) bump('Mancuernas', Math.max(4, Math.ceil(participantsCount / 2)), 'pares', slot.exerciseName);
    if (lower.includes('disco')) bump('Discos', Math.max(8, participantsCount), 'unidades', slot.exerciseName);
    if (lower.includes('banda') || lower.includes('miniband')) bump('Bandas elásticas', Math.max(6, Math.ceil(participantsCount / 2)), 'unidades', slot.exerciseName);
    if (lower.includes('valla')) bump('Vallas', Math.max(6, stations * 3), 'unidades', slot.exerciseName);
    if (lower.includes('escalera')) bump('Escaleras de coordinación', Math.max(2, stations), 'unidades', slot.exerciseName);
    if (lower.includes('colchoneta')) bump('Colchonetas', Math.max(6, Math.ceil(participantsCount / 2)), 'unidades', slot.exerciseName);
    if (lower.includes('máquina') || lower.includes('maquina') || lower.includes('polea')) {
      bump('Máquinas', Math.max(1, stations), 'estaciones', slot.exerciseName);
    }
    if (lower.includes('peto') || lower.includes('pechera')) {
      bump('Petos / Pecheras', Math.max(10, Math.ceil(participantsCount * 0.6)), 'unidades', slot.exerciseName);
    }

    if (eqRaw && !['cono', 'pelota', 'bal', 'barra', 'mancuerna', 'disco', 'banda', 'valla', 'escalera', 'colchoneta', 'maquin', 'máquin', 'peto', 'peso corporal'].some((k) => lower.includes(k))) {
      eqRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((item) => bump(item, Math.max(1, stations), 'unidades', slot.exerciseName));
    }
  });

  // Account for circuits
  const circuitBlocks = blocks.filter((b) => b.circuit?.enabled);
  if (circuitBlocks.length > 0) {
    const maxStations = Math.max(...circuitBlocks.map((b) => b.circuit?.stationsCount || 4));
    bump('Conos', Math.max(12, maxStations * 3), 'unidades', 'Delimitación de circuito');
  }

  return Array.from(counts.entries()).map(([name, meta], idx) => ({
    id: `mat_auto_${idx}_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
    name,
    quantity: meta.qty,
    unit: meta.unit,
    autoCalculated: true,
    notes: meta.notes,
  }));
}

export function mapPlannedStatusToWorkoutStatus(status: PlannedSession['status']): WorkoutStatus {
  if (status === 'Completada') return 'Finalizado';
  if (status === 'Publicada en Entrenamientos') return 'Programado';
  return 'En preparación';
}

export function mapWorkoutStatusToPlannedStatus(status: WorkoutStatus): PlannedSession['status'] {
  if (status === 'Finalizado') return 'Completada';
  if (status === 'Programado' || status === 'En ejecución') return 'Publicada en Entrenamientos';
  return 'Planificada';
}

export function plannedSessionToLabWorkout(
  ses: PlannedSession,
  institutionId: string,
  institutionName: string,
  participants: AthleteSessionLog[],
  exerciseCatalog: ExerciseCatalogItem[]
): DailyWorkoutLab {
  const [startTimeRaw, endTimeRaw] = (ses.timeRange || '09:00 - 10:30').split('-').map((s) => s.trim());
  const startTime = startTimeRaw || '09:00';
  const endTime = endTimeRaw || computeEndTimeFromStart(startTime, ses.durationMin);

  const rawBlocks: SessionBlock[] =
    ses.blocks && ses.blocks.length > 0
      ? ses.blocks
      : [
          { id: 'blk_warmup', name: 'Entrada en calor', color: '#C68A32', order: 0, durationMin: 15, notes: '' },
          { id: 'blk_main', name: 'Parte principal', color: '#C83246', order: 1, durationMin: Math.max(20, ses.durationMin - 25), notes: '' },
          { id: 'blk_cool', name: 'Vuelta a la calma', color: '#2E8B6D', order: 2, durationMin: 10, notes: '' },
        ];

  const blocks: LabWorkoutBlock[] = rawBlocks.map((b, idx) => ({
    ...b,
    order: idx,
    description: b.notes || `Bloque de ${b.name}`,
    objective: ses.objective || 'Objetivo específico de la fase.',
    intensityLabel: ses.targetRpe >= 8 ? 'Alta' : ses.targetRpe >= 5 ? 'Media' : 'Baja',
    isCollapsed: false,
    groupMode: 'normal',
  }));

  const exercises: LabWorkoutExercise[] = ses.exercises.map((slot, idx) => {
    const matchedBlk =
      blocks.find((b) => b.id === slot.blockId) ||
      blocks.find((b) => b.name.toLowerCase().includes(slot.blockType.split(' ')[0].toLowerCase())) ||
      blocks[Math.min(1, blocks.length - 1)] ||
      blocks[0];
    return {
      ...slot,
      blockId: matchedBlk?.id || blocks[0]?.id || 'blk_main',
      order: idx,
    };
  });

  const materials = buildDefaultMaterialsFromWorkout(
    blocks,
    exercises,
    exerciseCatalog,
    Math.max(12, participants.length || 18),
    1
  );

  return {
    id: ses.id,
    code: `ENT-${ses.id.slice(-4).toUpperCase()}`,
    title: ses.title,
    sport: SPORTS_DISCIPLINES_CATALOG[0],
    institutionId,
    institutionName,
    teamName: ses.categoryName,
    categoryId: ses.categoryId,
    categoryName: ses.categoryName,
    division: ses.categoryName,
    groupName: ses.groupName || 'Plantel Principal',
    dateISO: ses.dateISO,
    dayLabel: ses.dayLabel,
    mdTag: ses.mdTag,
    startTime,
    endTime,
    estimatedDurationMin: ses.durationMin,
    venue: ses.venue,
    headCoach: ses.assignedCoaches?.split('·')[0]?.trim() || ses.responsible || 'Entrenador Principal',
    fitnessCoach: ses.assignedCoaches?.split('·')[1]?.trim() || 'Preparador Físico',
    participantCount: Math.max(1, participants.length || 18),
    level: 'Intermedio',
    mainObjective: ses.objective,
    secondaryObjectives: ses.secondaryObjectives || [],
    expectedIntensity: ses.intensityLabel || (ses.targetRpe >= 8 ? 'Alta' : ses.targetRpe >= 5 ? 'Media' : 'Baja'),
    targetRpe: ses.targetRpe,
    loadAu: ses.loadAu,
    modality: ses.modality || 'Cancha Principal (Campo)',
    customTags: [ses.mdTag, ses.categoryName].filter(Boolean),
    generalObservations: ses.observations || ses.coachNotes || '',
    status: mapPlannedStatusToWorkoutStatus(ses.status),
    scope: 'institutional',
    ownerUid: auth.currentUser?.uid || 'staff_local',
    ownerName: ses.responsible || 'Cuerpo Técnico',
    planId: ses.planId,
    microcycleId: ses.microcycleId,
    macrocycleId: ses.macrocycleId,
    syncedModuleItemId: ses.syncedModuleItemId,
    viewMode: 'lista',
    blocks,
    exercises,
    groups: [
      {
        id: 'grp_all',
        name: 'Plantel Completo',
        color: '#C83246',
        responsible: ses.assignedCoaches || 'Cuerpo Técnico',
        scheduleNote: `${startTime} - ${endTime}`,
        venueZone: ses.venue,
        materialsNote: ses.equipmentList || '',
        durationMin: ses.durationMin,
        observations: 'Todos los deportistas realizan el mismo flujo.',
        sameAsMain: true,
        assignedStation: 1,
        athleteIds: participants.map((p) => p.athleteId),
      },
    ],
    materials,
    mediaAssetIds: ses.mediaAssetIds || [],
    mediaLinks: [],
    diagrams: [],
    timers: [
      {
        id: 'tm_main',
        label: 'Cronómetro Principal Sesión',
        mode: 'stopwatch',
        workSec: ses.durationMin * 60,
        restSec: 0,
        rounds: 1,
        soundEnabled: true,
        visualFlashEnabled: true,
      },
    ],
    participants,
    execution: {
      actualStartTime: startTime,
      actualEndTime: endTime,
      actualDurationMin: ses.durationMin,
      completedExerciseIds: [],
      skippedExerciseIds: [],
      modifiedExerciseNotes: {},
      perceivedTeamRpe: ses.targetRpe,
      organizationalIncidents: '',
      generalObservations: '',
    },
    isFavorite: false,
    version: 1,
    createdAtISO: ses.updatedAtISO || new Date().toISOString(),
    updatedAtISO: ses.updatedAtISO || new Date().toISOString(),
    sportId: ses.sportId,
    areaId: ses.areaId,
    subareaId: ses.subareaId,
    categoryBindings: ses.categoryBindings,
    linkedPlanSessionId: ses.id,
  };
}

export function labWorkoutToPlannedSession(w: DailyWorkoutLab): PlannedSession {
  const safeDur = Math.max(10, w.estimatedDurationMin);
  const safeRpe = Math.min(10, Math.max(1, w.targetRpe));
  return {
    id: w.linkedPlanSessionId || w.id,
    planId: w.planId,
    microcycleId: w.microcycleId || 'micro_custom',
    macrocycleId: w.macrocycleId || 'macro_1',
    categoryId: w.categoryId || 'cat_custom',
    categoryName: w.categoryName || 'Plantel General',
    groupName: w.groupName,
    responsible: w.headCoach,
    dayLabel: w.dayLabel || deriveWeekDayFromISO(w.dateISO),
    mdTag: w.mdTag || 'MD-3',
    dateISO: w.dateISO,
    timeRange: `${w.startTime} - ${w.endTime}`,
    venue: w.venue,
    title: w.title,
    objective: w.mainObjective || TRAINING_OBJECTIVES_CATALOG[0],
    secondaryObjectives: w.secondaryObjectives,
    targetRpe: safeRpe,
    intensityLabel: w.expectedIntensity,
    durationMin: safeDur,
    loadAu: safeDur * safeRpe,
    status: mapWorkoutStatusToPlannedStatus(w.status),
    syncedModuleItemId: w.syncedModuleItemId,
    coachNotes: w.generalObservations,
    observations: w.generalObservations,
    blocks: w.blocks.map((b) => ({
      id: b.id,
      name: b.name,
      color: b.color,
      order: b.order,
      durationMin: b.durationMin,
      restAfterBlockSec: b.restAfterBlockSec,
      isRestPause: b.isRestPause,
      notes: b.description || b.notes,
      mediaAssetIds: b.mediaAssetIds,
    })),
    mediaAssetIds: w.mediaAssetIds,
    updatedAtISO: w.updatedAtISO,
    exercises: w.exercises,
    modality: w.modality,
    assignedCoaches: [w.headCoach, w.fitnessCoach].filter(Boolean).join(' · '),
    equipmentList: w.materials.map((m) => `${m.quantity} ${m.name}`).join(', '),
    sportId: w.sportId,
    areaId: w.areaId,
    subareaId: w.subareaId,
    categoryBindings: w.categoryBindings,
    linkedWorkoutId: w.id,
    linkedWorkoutTitle: w.title,
  };
}

export function computeEndTimeFromStart(startHHMM: string, durationMin: number): string {
  const [hStr, mStr] = (startHHMM || '09:00').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return '10:30';
  const total = h * 60 + m + Math.max(5, durationMin);
  const endH = Math.floor((total % (24 * 60)) / 60);
  const endM = total % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

export function timeDiffMinutes(startHHMM: string, endHHMM: string): number {
  const [sh, sm] = (startHHMM || '09:00').split(':').map(Number);
  const [eh, em] = (endHHMM || '10:30').split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff <= 0) diff += 24 * 60;
  return diff;
}

export function buildSeedTemplates(_institutionId: string): WorkoutTemplateLab[] {
  return [];
}

export function loadTrainingLabStore(
  institutionId: string,
  institutionName: string,
  legacySessions: PlannedSession[],
  defaultParticipants: AthleteSessionLog[],
  exerciseCatalog: ExerciseCatalogItem[]
): TrainingLabStore {
  const key = `sportpro_training_lab_v1_${institutionId}`;
  const convertedMap = new Map<string, DailyWorkoutLab>();

  legacySessions.forEach((ses) => {
    convertedMap.set(
      ses.id,
      plannedSessionToLabWorkout(ses, institutionId, institutionName, defaultParticipants, exerciseCatalog)
    );
  });

  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TrainingLabStore>;
      const storedWorkouts = Array.isArray(parsed.workouts) ? parsed.workouts : [];
      storedWorkouts.forEach((w) => {
        if (w && w.id) convertedMap.set(w.id, w);
      });
      return {
        workouts: Array.from(convertedMap.values()),
        templates: Array.isArray(parsed.templates) ? parsed.templates : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        savedExerciseConfigs: Array.isArray(parsed.savedExerciseConfigs) ? parsed.savedExerciseConfigs : [],
      };
    }
  } catch {
    // fallback to empty
  }

  return {
    workouts: Array.from(convertedMap.values()),
    templates: [],
    history: [],
    savedExerciseConfigs: [],
  };
}

export function saveTrainingLabStore(institutionId: string, store: TrainingLabStore): void {
  const key = `sportpro_training_lab_v1_${institutionId}`;
  try {
    setCloudLocalItem(key, JSON.stringify(store));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-training-lab-updated'));
    }
  } catch {
    // ignore quota errors
  }
}

export function buildBlankDailyWorkout(params: {
  institutionId: string;
  institutionName: string;
  categoryId: string;
  categoryName: string;
  headCoach: string;
  fitnessCoach: string;
  venue: string;
  existingCount: number;
  participants: AthleteSessionLog[];
}): DailyWorkoutLab {
  const todayISO = new Date().toISOString().slice(0, 10);
  const nowISO = new Date().toISOString();
  const id = `ses_lab_${Date.now()}`;
  const code = `ENT-${String(params.existingCount + 1).padStart(3, '0')}`;
  const blocks: LabWorkoutBlock[] = [
    {
      id: `${id}_blk_1`,
      name: 'Entrada en calor',
      color: '#C68A32',
      order: 0,
      durationMin: 15,
      description: 'Elevación térmica y movilidad articular.',
      objective: 'Preparación física y cognitiva inicial.',
      intensityLabel: 'Baja',
      isCollapsed: false,
      groupMode: 'normal',
    },
    {
      id: `${id}_blk_2`,
      name: 'Parte principal',
      color: '#C83246',
      order: 1,
      durationMin: 45,
      description: 'Bloque principal de la sesión.',
      objective: 'Desarrollo del objetivo central del entrenamiento.',
      intensityLabel: 'Alta',
      isCollapsed: false,
      groupMode: 'normal',
    },
    {
      id: `${id}_blk_3`,
      name: 'Vuelta a la calma',
      color: '#2E8B6D',
      order: 2,
      durationMin: 10,
      description: 'Descarga, elongación y cierre con el plantel.',
      objective: 'Recuperación y feedback post-sesión.',
      intensityLabel: 'Muy Baja',
      isCollapsed: false,
      groupMode: 'normal',
    },
  ];

  return {
    id,
    code,
    title: '',
    sport: SPORTS_DISCIPLINES_CATALOG[0],
    institutionId: params.institutionId,
    institutionName: params.institutionName,
    teamName: params.categoryName,
    categoryId: params.categoryId,
    categoryName: params.categoryName,
    division: params.categoryName,
    groupName: 'Plantel Principal',
    dateISO: todayISO,
    dayLabel: deriveWeekDayFromISO(todayISO),
    mdTag: 'MD-3',
    startTime: '09:00',
    endTime: '10:10',
    estimatedDurationMin: 70,
    venue: params.venue || 'Cancha Principal',
    headCoach: params.headCoach || 'Entrenador Principal',
    fitnessCoach: params.fitnessCoach || 'Preparador Físico',
    participantCount: Math.max(1, params.participants.length || 18),
    level: 'Intermedio',
    mainObjective: TRAINING_OBJECTIVES_CATALOG[0],
    secondaryObjectives: [],
    expectedIntensity: 'Media',
    targetRpe: 6,
    loadAu: 420,
    modality: 'Cancha Principal (Campo)',
    customTags: [],
    generalObservations: '',
    status: 'Borrador',
    scope: 'institutional',
    ownerUid: auth.currentUser?.uid || 'staff_local',
    ownerName: params.headCoach || 'Cuerpo Técnico',
    viewMode: 'lista',
    blocks,
    exercises: [],
    groups: [
      {
        id: 'grp_a',
        name: 'Grupo A',
        color: '#C83246',
        responsible: params.headCoach || 'DT Principal',
        scheduleNote: '09:00 - 10:10',
        venueZone: params.venue || 'Sector Principal',
        materialsNote: '',
        durationMin: 70,
        observations: 'Grupo completo o estación inicial 1.',
        sameAsMain: true,
        assignedStation: 1,
        athleteIds: params.participants.slice(0, Math.ceil(params.participants.length / 2)).map((p) => p.athleteId),
      },
    ],
    materials: [],
    mediaAssetIds: [],
    mediaLinks: [],
    diagrams: [],
    timers: [
      {
        id: 'tm_default',
        label: 'Cronómetro Principal',
        mode: 'stopwatch',
        workSec: 4200,
        restSec: 0,
        rounds: 1,
        soundEnabled: true,
        visualFlashEnabled: true,
      },
    ],
    participants: params.participants,
    execution: {
      actualStartTime: '09:00',
      actualEndTime: '10:10',
      actualDurationMin: 70,
      completedExerciseIds: [],
      skippedExerciseIds: [],
      modifiedExerciseNotes: {},
      perceivedTeamRpe: 6,
      organizationalIncidents: '',
      generalObservations: '',
    },
    isFavorite: false,
    version: 1,
    createdAtISO: nowISO,
    updatedAtISO: nowISO,
  };
}

export function buildAdaptiveExerciseSlotForBlock(
  ex: ExerciseCatalogItem,
  blockId: string,
  order: number,
  fallbackObjective: string
): LabWorkoutExercise {
  const norm = normalizeExerciseItem(ex);
  const rp = norm.recommendedParams;
  const exType = norm.exerciseType || 'Fuerza';
  return {
    id: `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    exerciseId: norm.id,
    exerciseName: norm.name,
    blockType: norm.blockType,
    blockId,
    order,
    exerciseType: exType,
    setsReps: rp?.reps || norm.targetMetric,
    sets: rp?.sets ?? (exType === 'Movilidad / Flexibilidad' ? 2 : 3),
    reps: rp?.reps || norm.targetMetric,
    loadKg: exType === 'Fuerza' ? 40 : undefined,
    durationSec: exType === 'Velocidad / Sprint' ? 15 : exType === 'Movilidad / Flexibilidad' ? 45 : undefined,
    distanceMeters: exType === 'Velocidad / Sprint' ? 20 : exType === 'Cardio / Metabólico' ? 400 : undefined,
    restBetweenSetsSec: exType === 'Velocidad / Sprint' ? 90 : 60,
    restBetweenExercisesSec: 90,
    durationMin: norm.defaultDurationMin || 12,
    intensityRpe: rp?.rpe ?? norm.defaultRpe ?? 6,
    intensityLabel: rp?.intensity || (norm.defaultRpe >= 8 ? 'Alta' : norm.defaultRpe >= 5 ? 'Media' : 'Baja'),
    loadPct: exType === 'Fuerza' ? 75 : undefined,
    rir: rp?.rir ?? (exType === 'Fuerza' ? 2 : undefined),
    tempo: rp?.tempo || (exType === 'Fuerza' ? '2-0-1-0' : undefined),
    speedTarget: exType === 'Velocidad / Sprint' ? '> 90% Vmax' : undefined,
    frequencyLabel: rp?.frequency || '1x bloque',
    roundsCount: 1,
    stationsCount: 1,
    roundRestSec: 90,
    technicalCues: norm.technicalRecommendations || norm.instructions,
    specificObjective: norm.primaryObjective || fallbackObjective,
    variantLabel: norm.variants?.[0],
    progressionLabel: norm.progressionLevel || norm.progressionLabel,
    groupMode: 'normal',
    mediaAssetIds: norm.mediaAssetIds ? [...norm.mediaAssetIds] : [],
    librarySnapshot: {
      code: norm.code,
      name: norm.name,
      nameEn: norm.nameEn,
      discipline: norm.discipline,
      muscleGroup: norm.muscleGroup,
      equipment: norm.equipment,
      imageUrl: norm.imageUrl,
      gifUrl: norm.gifUrl,
      videoUrl: norm.videoUrl,
      technicalCues: norm.technicalRecommendations || norm.instructions,
      variantLabel: norm.variants?.[0],
      progressionLevel: norm.progressionLevel,
      capturedAtISO: new Date().toISOString(),
    },
    notes: norm.instructions || '',
  };
}

export function getAdaptiveFieldsForExerciseType(type?: ExerciseType): Array<
  'sets' | 'reps' | 'loadKg' | 'durationSec' | 'distanceMeters' | 'rest' | 'intensity' | 'loadPct' | 'rpe' | 'rir' | 'tempo' | 'speedTarget' | 'frequency' | 'rounds' | 'stations' | 'roundRest'
> {
  switch (type) {
    case 'Fuerza':
    case 'Potencia / Pliometría':
      return ['sets', 'reps', 'loadKg', 'loadPct', 'rest', 'rpe', 'rir', 'tempo', 'intensity'];
    case 'Velocidad / Sprint':
      return ['sets', 'reps', 'distanceMeters', 'durationSec', 'rest', 'speedTarget', 'rpe', 'intensity', 'rounds', 'roundRest'];
    case 'Cardio / Metabólico':
      return ['sets', 'durationSec', 'distanceMeters', 'rest', 'intensity', 'rpe', 'frequency', 'rounds', 'roundRest'];
    case 'Movilidad / Flexibilidad':
    case 'Recuperación':
      return ['sets', 'durationSec', 'reps', 'rest', 'rpe', 'frequency'];
    case 'Técnico-Táctico':
      return ['sets', 'reps', 'durationSec', 'rest', 'intensity', 'rpe', 'rounds', 'stations', 'roundRest'];
    default:
      return ['sets', 'reps', 'loadKg', 'durationSec', 'rest', 'rpe', 'intensity'];
  }
}

export function computePlannedVsActualSummary(workout: DailyWorkoutLab): {
  plannedDuration: number;
  actualDuration: number;
  durationDelta: number;
  plannedExercises: number;
  completedExercises: number;
  skippedExercises: number;
  compliancePct: number;
  plannedLoadAu: number;
  actualLoadAu: number;
  plannedRpe: number;
  actualRpe: number;
} {
  const plannedDuration = Math.max(1, workout.estimatedDurationMin);
  const actualDuration = Math.max(1, workout.execution.actualDurationMin || plannedDuration);
  const plannedExercises = workout.exercises.length;
  const completedExercises = workout.execution.completedExerciseIds.length;
  const skippedExercises = workout.execution.skippedExerciseIds.length;
  const compliancePct = plannedExercises > 0 ? Math.round((completedExercises / plannedExercises) * 100) : 100;
  const plannedRpe = workout.targetRpe;
  const actualRpe = workout.execution.perceivedTeamRpe || plannedRpe;
  return {
    plannedDuration,
    actualDuration,
    durationDelta: actualDuration - plannedDuration,
    plannedExercises,
    completedExercises,
    skippedExercises,
    compliancePct,
    plannedLoadAu: plannedDuration * plannedRpe,
    actualLoadAu: actualDuration * actualRpe,
    plannedRpe,
    actualRpe,
  };
}

// ---------- Firebase Multi-Collection Sync Helpers (12 Collections) ----------

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripUndefinedDeep) as unknown as T;
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

export async function syncWorkoutLabToFirestore(
  institutionId: string,
  workout: DailyWorkoutLab,
  historyEntry?: WorkoutHistoryItem
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const uid = auth.currentUser.uid;
  const cleanWorkoutId = sanitizeId(workout.id);
  const scope = workout.scope === 'personal' ? 'personal' : 'institutional';

  const masterPayload = stripUndefinedDeep({
    code: workout.code,
    sport: workout.sport,
    teamName: workout.teamName,
    categoryId: workout.categoryId,
    categoryName: workout.categoryName,
    division: workout.division,
    groupName: workout.groupName,
    dateISO: workout.dateISO,
    dayLabel: workout.dayLabel,
    mdTag: workout.mdTag,
    startTime: workout.startTime,
    endTime: workout.endTime,
    estimatedDurationMin: workout.estimatedDurationMin,
    venue: workout.venue,
    headCoach: workout.headCoach,
    fitnessCoach: workout.fitnessCoach,
    participantCount: workout.participantCount,
    level: workout.level,
    mainObjective: workout.mainObjective,
    secondaryObjectives: workout.secondaryObjectives,
    expectedIntensity: workout.expectedIntensity,
    targetRpe: workout.targetRpe,
    loadAu: workout.loadAu,
    modality: workout.modality,
    customTags: workout.customTags,
    generalObservations: workout.generalObservations,
    planId: workout.planId,
    microcycleId: workout.microcycleId,
    macrocycleId: workout.macrocycleId,
    sportId: workout.sportId,
    categoryIds: workout.categoryIds,
    areaId: workout.areaId,
    subareaId: workout.subareaId,
    categoryBindings: workout.categoryBindings,
    linkedPlanSessionId: workout.linkedPlanSessionId,
    viewMode: workout.viewMode,
    isFavorite: Boolean(workout.isFavorite),
    updatedAtISO: workout.updatedAtISO,
  });

  const masterPath = `institutions/${institutionId}/dailyWorkouts/${cleanWorkoutId}`;
  const masterRef = doc(db, 'institutions', institutionId, 'dailyWorkouts', cleanWorkoutId);
  const code = (workout.code || 'ENT-001').slice(0, 40);
  const title = (workout.title || 'Entrenamiento SportPro').slice(0, 200);
  const version = Math.max(1, Math.min(9999, workout.version || 1));
  try {
    const existingMaster = await getDoc(masterRef);
    if (existingMaster.exists()) {
      await updateDoc(masterRef, {
        code,
        title,
        status: workout.status,
        scope,
        version,
        payload: masterPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(masterRef, {
        id: cleanWorkoutId,
        institutionId,
        ownerUid: workout.ownerUid && workout.ownerUid !== 'staff_local' ? workout.ownerUid : uid,
        code,
        title,
        status: workout.status,
        scope,
        version,
        payload: masterPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, masterPath);
  }

  const componentSyncs: Array<{ col: string; docId: string; payload: Record<string, unknown> }> = [
    {
      col: 'workoutBlocks',
      docId: `${cleanWorkoutId}_blocks`,
      payload: stripUndefinedDeep({ items: workout.blocks }),
    },
    {
      col: 'workoutExercises',
      docId: `${cleanWorkoutId}_exercises`,
      payload: stripUndefinedDeep({ items: workout.exercises }),
    },
    {
      col: 'workoutGroups',
      docId: `${cleanWorkoutId}_groups`,
      payload: stripUndefinedDeep({ items: workout.groups }),
    },
    {
      col: 'workoutParticipants',
      docId: `${cleanWorkoutId}_participants`,
      payload: stripUndefinedDeep({ items: workout.participants }),
    },
    {
      col: 'workoutMaterials',
      docId: `${cleanWorkoutId}_materials`,
      payload: stripUndefinedDeep({ items: workout.materials }),
    },
    {
      col: 'workoutTimers',
      docId: `${cleanWorkoutId}_timers`,
      payload: stripUndefinedDeep({ items: workout.timers }),
    },
    {
      col: 'workoutExecution',
      docId: `${cleanWorkoutId}_exec`,
      payload: stripUndefinedDeep(workout.execution as unknown as Record<string, unknown>),
    },
    {
      col: 'workoutDiagrams',
      docId: `${cleanWorkoutId}_diagrams`,
      payload: stripUndefinedDeep({
        items: workout.diagrams.map((d) => ({
          ...d,
          // Avoid storing huge inline data: strings in Firestore component payloads
          previewDataUrl: d.previewDataUrl && d.previewDataUrl.startsWith('https://') ? d.previewDataUrl : undefined,
        })),
      }),
    },
  ];

  await Promise.all(
    componentSyncs.map(async (item) => {
      const id = sanitizeId(item.docId);
      const path = `institutions/${institutionId}/${item.col}/${id}`;
      const compRef = doc(db, 'institutions', institutionId, item.col, id);
      try {
        const existingComp = await getDoc(compRef);
        if (existingComp.exists()) {
          await updateDoc(compRef, {
            status: 'active',
            scope,
            payload: item.payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(compRef, {
            id,
            institutionId,
            workoutId: cleanWorkoutId,
            ownerUid: uid,
            scope,
            status: 'active',
            payload: item.payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    })
  );

  if (historyEntry) {
    const hId = sanitizeId(historyEntry.id);
    const hPath = `institutions/${institutionId}/workoutHistory/${hId}`;
    try {
      await setDoc(doc(db, 'institutions', institutionId, 'workoutHistory', hId), {
        id: hId,
        institutionId,
        workoutId: cleanWorkoutId,
        ownerUid: uid,
        action: historyEntry.action.slice(0, 80),
        summary: historyEntry.summary.slice(0, 400),
        version: Math.max(1, Math.min(9999, historyEntry.version || 1)),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, hPath);
    }
  }
}

export async function syncWorkoutTemplateToFirestore(
  institutionId: string,
  template: WorkoutTemplateLab
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const uid = auth.currentUser.uid;
  const id = sanitizeId(template.id);
  const path = `institutions/${institutionId}/workoutTemplates/${id}`;
  const tplRef = doc(db, 'institutions', institutionId, 'workoutTemplates', id);
  const tplPayload = stripUndefinedDeep(template as unknown as Record<string, unknown>);
  try {
    const existingTpl = await getDoc(tplRef);
    if (existingTpl.exists()) {
      await updateDoc(tplRef, {
        status: 'active',
        scope: template.scope,
        payload: tplPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(tplRef, {
        id,
        institutionId,
        workoutId: id,
        ownerUid: template.ownerUid && template.ownerUid !== 'staff_system' ? template.ownerUid : uid,
        scope: template.scope,
        status: 'active',
        payload: tplPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteWorkoutLabFromFirestore(
  institutionId: string,
  workoutId: string
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const cleanId = sanitizeId(workoutId);
  const masterPath = `institutions/${institutionId}/dailyWorkouts/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'dailyWorkouts', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, masterPath);
  }
}

export async function fetchRemoteDailyWorkouts(
  institutionId: string
): Promise<Partial<DailyWorkoutLab>[]> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return [];
  const path = `institutions/${institutionId}/dailyWorkouts`;
  try {
    const q = query(
      collection(db, 'institutions', institutionId, 'dailyWorkouts'),
      where('institutionId', '==', institutionId),
      where('scope', '==', 'institutional'),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      const payload = (raw.payload && typeof raw.payload === 'object' ? raw.payload : {}) as Record<string, unknown>;
      return {
        ...(payload as Partial<DailyWorkoutLab>),
        id: String(raw.id || d.id),
        title: String(raw.title || payload.title || 'Entrenamiento'),
        status: (raw.status as WorkoutStatus) || 'Programado',
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}
