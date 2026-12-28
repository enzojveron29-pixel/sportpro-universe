import { setCloudLocalItem } from './cloudLocalWrite';
import {
  CategoriesStoreState,
  CategoryAreaBinding,
  CategoryDivisionRecord,
  TrainingAreaRecord,
  WeekDayShort,
} from './categoriesUtils';

export type ExerciseBlockType =
  | 'Activación / Movilidad'
  | 'Fuerza & Potencia'
  | 'Metabólico / Resistencia'
  | 'Técnico-Táctico'
  | 'ABP / Balón Parado'
  | 'Recuperación';

export type PeriodizationModel =
  | 'Periodización Táctica'
  | 'ATR (Acumulación-Transformación-Realización)'
  | 'Microciclo Estructurado'
  | 'Lineal / Clásica';

export type MesocyclePhase =
  | 'Preparatorio General'
  | 'Preparatorio Específico'
  | 'Competitivo'
  | 'Transición / Descarga';

export type MicrocycleType =
  | 'Carga / Impacto'
  | 'Competitivo Estándar'
  | 'Doble Competencia'
  | 'Descarga / Tapering'
  | 'Pretemporada';

export type MatchDayTag =
  | 'MD-5'
  | 'MD-4'
  | 'MD-3'
  | 'MD-2'
  | 'MD-1'
  | 'MD'
  | 'MD+1'
  | 'MD+2';

export type ExerciseDifficulty = 'Inicial' | 'Intermedio' | 'Avanzado';

export type ExerciseType =
  | 'Fuerza'
  | 'Potencia / Pliometría'
  | 'Velocidad / Sprint'
  | 'Cardio / Metabólico'
  | 'Movilidad / Flexibilidad'
  | 'Técnico-Táctico'
  | 'Core / Estabilidad'
  | 'Recuperación';

export type PlanLevel = 'Inicial' | 'Intermedio' | 'Avanzado';
export type PlanType = 'Individual' | 'Grupal' | 'Colectiva';
export type PlanStatus = 'Borrador' | 'Pendiente' | 'Activa' | 'Finalizada' | 'Archivada';
export type ExerciseGroupingMode = 'normal' | 'superserie' | 'circuito' | 'estacion';

export type ExerciseScope = 'global' | 'institutional' | 'personal';
export type ExerciseLifecycleStatus = 'borrador' | 'publicado' | 'archivado';
export type ExerciseLaterality = 'Bilateral' | 'Unilateral' | 'Mixto';

export interface ExerciseRecommendedParams {
  sets?: number;
  reps?: string;
  load?: string;
  time?: string;
  distance?: string;
  rest?: string;
  intensity?: string;
  rpe?: number;
  rir?: number;
  tempo?: string;
  frequency?: string;
}

export interface ExerciseCatalogItem {
  id: string;
  code: string;
  name: string;
  nameEn?: string;
  blockType: ExerciseBlockType;
  discipline: string;
  category?: string;
  muscleGroup: string;
  involvedMuscles?: string[];
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  primaryObjective?: string;
  secondaryObjectives?: string[];
  objectives?: string[];
  difficulty?: ExerciseDifficulty;
  level?: string;
  exerciseType?: ExerciseType;
  movementPattern?: string;
  laterality?: ExerciseLaterality;
  isBodyweight?: boolean;
  tags?: string[];
  targetMetric: string;
  defaultDurationMin: number;
  defaultRpe: number;
  prRecord: string;
  progressionLabel: string;
  equipment: string;
  instructions: string;
  description?: string;
  initialPosition?: string;
  stepByStep?: string[];
  breathing?: string;
  commonErrors?: string[];
  variants?: string[];
  technicalRecommendations?: string;
  precautions?: string;
  recommendedParams?: ExerciseRecommendedParams;
  parentExerciseId?: string;
  variantIds?: string[];
  progressionLevel?: string;
  previousExerciseIds?: string[];
  nextExerciseIds?: string[];
  progressionRequirements?: string;
  progressionObjective?: string;
  progressionNotes?: string;
  collectionIds?: string[];
  scope?: ExerciseScope;
  status?: ExerciseLifecycleStatus;
  ownerUid?: string;
  ownerName?: string;
  institutionId?: string;
  permissions?: {
    scope: ExerciseScope;
    editableByRoles?: string[];
  };
  imageUrl?: string;
  videoUrl?: string;
  gifUrl?: string;
  mediaAssetIds?: string[];
  isFavorite?: boolean;
  lastUsedAtISO?: string;
  createdAtISO?: string;
  updatedAtISO?: string;
  isCustom?: boolean;
  // Vinculación centralizada por IDs reales (Categorías por Disciplina)
  sportId?: string;
  categoryId?: string;
  categoryIds?: string[];
  areaId?: string;
  subareaId?: string;
  categoryBindings?: CategoryAreaBinding[];
  // Vinculación opcional a usuarios, deportistas, alumnos o personas
  linkedUserIds?: string[];
  linkedUsers?: LinkedPersonRef[];
  progressionHistory: { sem: string; val: number }[];
}

export interface LinkedPersonRef {
  id: string;
  name: string;
  kind: string;
  detail?: string;
}

export interface SessionBlock {
  id: string;
  name: string;
  color: string;
  order: number;
  durationMin: number;
  restAfterBlockSec?: number;
  isRestPause?: boolean;
  notes?: string;
  mediaAssetIds?: string[];
}

export interface SessionExerciseSlot {
  id: string;
  exerciseId: string;
  exerciseName: string;
  blockType: ExerciseBlockType;
  blockId?: string;
  order?: number;
  exerciseType?: ExerciseType;
  setsReps: string;
  sets?: number;
  reps?: string;
  loadKg?: number;
  durationSec?: number;
  distanceMeters?: number;
  restBetweenSetsSec?: number;
  restBetweenExercisesSec?: number;
  durationMin: number;
  intensityRpe: number;
  intensityLabel?: string;
  loadPct?: number;
  rir?: number;
  tempo?: string;
  velocityTarget?: string;
  frequencyLabel?: string;
  technicalCues?: string;
  specificObjective?: string;
  variantLabel?: string;
  progressionLabel?: string;
  groupMode?: ExerciseGroupingMode;
  groupTag?: string;
  isPauseSlot?: boolean;
  mediaAssetIds?: string[];
  librarySnapshot?: {
    code: string;
    name: string;
    nameEn?: string;
    discipline?: string;
    muscleGroup: string;
    equipment: string;
    imageUrl?: string;
    gifUrl?: string;
    videoUrl?: string;
    technicalCues?: string;
    variantLabel?: string;
    progressionLevel?: string;
    capturedAtISO: string;
  };
  distanceLabel?: string;
  physicalCapacity?: string;
  materialRequired?: string;
  referenceImageUrl?: string;
  referenceVideoUrl?: string;
  notes: string;
}

export interface PlannedSession {
  id: string;
  planId?: string;
  microcycleId: string;
  macrocycleId: string;
  categoryId: string;
  categoryName: string;
  groupName?: string;
  responsible?: string;
  dayLabel: WeekDayShort;
  mdTag: MatchDayTag;
  dateISO: string;
  timeRange: string;
  venue: string;
  title: string;
  objective: string;
  secondaryObjectives?: string[];
  targetRpe: number;
  intensityLabel?: 'Muy Baja' | 'Baja' | 'Media' | 'Alta' | 'Máxima';
  durationMin: number;
  loadAu: number;
  status: 'Planificada' | 'Publicada en Entrenamientos' | 'Completada';
  syncedModuleItemId?: string;
  coachNotes: string;
  observations?: string;
  blocks?: SessionBlock[];
  isRestDay?: boolean;
  competitionLabel?: string;
  mediaAssetIds?: string[];
  updatedAtISO?: string;
  exercises: SessionExerciseSlot[];
  modality?: string;
  assignedCoaches?: string;
  equipmentList?: string;
  warmupNotes?: string;
  mainPartNotes?: string;
  cooldownNotes?: string;
  materials?: string[];
  volumeLabel?: string;
  pauseProtocol?: string;
  linkedBookingSlotId?: string;
  linkedFacilityId?: string;
  eventKind?: 'Entrenamiento' | 'Competencia' | 'Partido' | 'Evaluación' | 'Descanso' | 'Concentración' | 'Evento';
  // Vinculación centralizada con Categorías por Disciplina y Training Lab
  sportId?: string;
  areaId?: string;
  subareaId?: string;
  categoryBindings?: CategoryAreaBinding[];
  linkedWorkoutId?: string;
  linkedWorkoutTitle?: string;
}

export interface MicrocycleWeek {
  id: string;
  macrocycleId: string;
  mesocycleId: string;
  code: string;
  name: string;
  weekNumber: number;
  startDateISO: string;
  endDateISO: string;
  microType: MicrocycleType;
  matchDayLabel: string;
  targetLoadAu: number;
  status: 'Borrador' | 'Publicado' | 'Completado';
  objectives?: string;
  physicalCapacities?: string[];
  technicalContents?: string[];
  tacticalContents?: string[];
  intensityLabel?: string;
  volumeLabel?: string;
  weeklyFrequency?: number;
  plannedEvaluations?: string[];
  observations?: string;
}

export interface MesocycleBlock {
  id: string;
  macrocycleId: string;
  name: string;
  phase: MesocyclePhase;
  startWeek: number;
  weeksCount: number;
  focusVolumePct: number;
  focusIntensityPct: number;
  targetAcwrMin: number;
  targetAcwrMax: number;
  objective: string;
  startDateISO?: string;
  endDateISO?: string;
  stageType?: 'Preparación General' | 'Preparación Específica' | 'Competitiva' | 'Transición' | 'Recuperación';
  physicalCapacities?: string[];
  technicalContents?: string[];
  tacticalContents?: string[];
  intensityLabel?: string;
  volumeLabel?: string;
  weeklyFrequency?: number;
  plannedLoadAu?: number;
  plannedEvaluations?: string[];
  observations?: string;
}

export interface MacrocyclePlan {
  id: string;
  code: string;
  title: string;
  seasonYear: number;
  categoryId: string;
  categoryName: string;
  disciplineName: string;
  headCoach: string;
  fitnessCoach: string;
  modelType: PeriodizationModel;
  startDateISO: string;
  endDateISO: string;
  primaryObjective: string;
  competitions: string;
  status: 'En Curso' | 'Planificado' | 'Finalizado';
  sportId?: string;
  areaId?: string;
  subareaId?: string;
  categoryBindings?: CategoryAreaBinding[];
  observations?: string;
  plannedEvaluations?: string[];
}

export interface PlanningStoreState {
  macrocycles: MacrocyclePlan[];
  mesocycles: MesocycleBlock[];
  microcycles: MicrocycleWeek[];
  sessions: PlannedSession[];
}

export interface TrainingPlan {
  id: string;
  code: string;
  name: string;
  sport: string;
  institutionId: string;
  teamName: string;
  categoryId: string;
  categoryName: string;
  groupName: string;
  headCoach: string;
  fitnessCoach: string;
  startDateISO: string;
  endDateISO: string;
  totalDays: number;
  weeksCount: number;
  level: PlanLevel;
  planType: PlanType;
  status: PlanStatus;
  generalObjective: string;
  specificObjectives: string[];
  objectiveTags: string[];
  customObjectives: string[];
  observations: string;
  assignedAthleteIds: string[];
  mediaAssetIds: string[];
  macrocycleId?: string;
  createdAtISO: string;
  updatedAtISO: string;
  updatedBy: string;
  sportId?: string;
  areaId?: string;
  subareaId?: string;
  categoryBindings?: CategoryAreaBinding[];
  scopeKind?: 'Diaria' | 'Semanal' | 'Mensual' | 'Temporada' | 'Por Objetivo' | 'Por Etapa';
  season?: string;
  year?: number;
  sharedWithCoaches?: string[];
  archivedAtISO?: string;
}

export interface PlanAssignment {
  id: string;
  planId: string;
  planName: string;
  targetType: 'Deportista' | 'Equipo' | 'Categoría' | 'División' | 'Grupo' | 'Institución';
  targetId: string;
  targetLabel: string;
  startDateISO: string;
  endDateISO: string;
  allowAthleteLoadEdit: boolean;
  status: 'Activa' | 'Pausada' | 'Completada';
  assignedBy: string;
  assignedAtISO: string;
}

export interface ExerciseActualEntry {
  actualSets?: number;
  actualReps?: string;
  actualLoadKg?: number;
  actualRpe?: number;
  comment?: string;
}

export interface SessionExecutionLog {
  id: string;
  planId: string;
  sessionId: string;
  sessionTitle: string;
  athleteId: string;
  athleteName: string;
  categoryName: string;
  groupName: string;
  dateISO: string;
  status: 'Pendiente' | 'Completada' | 'Parcial' | 'Ausente';
  attendance: 'Presente' | 'Ausente' | 'Diferenciado';
  plannedDurationMin: number;
  actualDurationMin: number;
  plannedLoadAu: number;
  actualRpe: number;
  actualLoadAu: number;
  completedSlotIds: string[];
  exerciseActuals: Record<string, ExerciseActualEntry>;
  athleteComment: string;
  coachFeedback: string;
  loggedAtISO: string;
}

export interface PlanTemplate {
  id: string;
  name: string;
  scope: 'Personal' | 'Institucional' | 'Compartida';
  sport: string;
  level: PlanLevel;
  planType: PlanType;
  objectiveTags: string[];
  description: string;
  createdBy: string;
  createdAtISO: string;
  snapshot: {
    plan?: Partial<TrainingPlan>;
    microcycles?: MicrocycleWeek[];
    mesocycles?: MesocycleBlock[];
    sessions: PlannedSession[];
  };
}

export interface PlanVersionEntry {
  id: string;
  planId: string;
  versionNumber: number;
  label: string;
  actorName: string;
  actorRole: string;
  createdAtISO: string;
  summary: string;
  snapshot: {
    plans: TrainingPlan[];
    macrocycles: MacrocyclePlan[];
    mesocycles: MesocycleBlock[];
    microcycles: MicrocycleWeek[];
    sessions: PlannedSession[];
  };
}

export interface PlanningPermissionRule {
  role: string;
  canView: boolean;
  canCreateEdit: boolean;
  canAssign: boolean;
  canUploadMedia: boolean;
  canDelete: boolean;
  canExport: boolean;
  canUseAI: boolean;
  canLogExecution: boolean;
}

export interface PlanningProStoreState {
  plans: TrainingPlan[];
  assignments: PlanAssignment[];
  executions: SessionExecutionLog[];
  templates: PlanTemplate[];
  versions: PlanVersionEntry[];
  permissions: PlanningPermissionRule[];
}

export const EXERCISE_BLOCK_TYPES: ExerciseBlockType[] = [
  'Activación / Movilidad',
  'Fuerza & Potencia',
  'Metabólico / Resistencia',
  'Técnico-Táctico',
  'ABP / Balón Parado',
  'Recuperación',
];

export const DEFAULT_SESSION_BLOCKS: Array<Omit<SessionBlock, 'id' | 'order'>> = [
  { name: 'Entrada en calor', color: '#C68A32', durationMin: 12 },
  { name: 'Movilidad articular', color: '#3B7DDD', durationMin: 10 },
  { name: 'Activación muscular', color: '#735EC2', durationMin: 12 },
  { name: 'Parte principal', color: '#C83246', durationMin: 35 },
  { name: 'Parte complementaria', color: '#2E8B6D', durationMin: 15 },
  { name: 'Vuelta a la calma', color: '#64748b', durationMin: 10 },
];

export const TRAINING_OBJECTIVES_CATALOG: string[] = [
  'Fuerza máxima',
  'Fuerza explosiva',
  'Fuerza resistencia',
  'Resistencia aeróbica',
  'Resistencia anaeróbica',
  'Velocidad',
  'Aceleración',
  'Potencia',
  'Agilidad',
  'Coordinación',
  'Movilidad',
  'Flexibilidad',
  'Estabilidad',
  'Prevención de lesiones',
  'Técnica individual',
  'Táctica colectiva',
  'Recuperación',
  'Preparación física general',
  'Preparación física específica',
];

export const SPORTS_DISCIPLINES_CATALOG: string[] = [
  'Fútbol',
  'Básquet',
  'Vóley',
  'Atletismo',
  'Gimnasio / Musculación',
  'Preparación Física',
  'Entrenamiento Funcional',
  'Hockey',
  'Tenis & Pádel',
  'Natación',
  'Rugby',
  'Handball',
  'Multi-deporte',
];

export const EXERCISE_TYPES_CATALOG: ExerciseType[] = [
  'Fuerza',
  'Potencia / Pliometría',
  'Velocidad / Sprint',
  'Cardio / Metabólico',
  'Movilidad / Flexibilidad',
  'Técnico-Táctico',
  'Core / Estabilidad',
  'Recuperación',
];

export const EXERCISE_DIFFICULTIES: ExerciseDifficulty[] = ['Inicial', 'Intermedio', 'Avanzado'];

export const MOVEMENT_PATTERNS_CATALOG: string[] = [
  'Dominante de rodilla',
  'Dominante de cadera / Bisagra',
  'Empuje horizontal',
  'Empuje vertical',
  'Tracción horizontal',
  'Tracción vertical',
  'Locomoción / Sprint',
  'Salto / Pliometría',
  'Anti-rotación / Estabilidad Core',
  'Rotación / Lanzamiento',
  'Cambio de dirección / Agilidad',
  'Técnico-Táctico Específico',
  'Movilidad / Regeneración',
];

export const MUSCLE_GROUPS_CATALOG: string[] = [
  'Tren Inferior',
  'Cadena Posterior',
  'Cuádriceps',
  'Glúteos',
  'Isquiosurales',
  'Core / Zona Media',
  'Tren Superior — Empuje',
  'Tren Superior — Tracción',
  'Hombros & Manguito Rotador',
  'Gemelos / Sóleo / Tobillo',
  'Cuerpo Completo / Funcional',
  'Sistema Cardiorrespiratorio',
];

export const DEFAULT_EXERCISE_LEVELS: string[] = [
  'Inicial',
  'Básico',
  'Intermedio',
  'Avanzado',
  'Experto',
];

export const PLAN_STATUSES: PlanStatus[] = [
  'Borrador',
  'Pendiente',
  'Activa',
  'Finalizada',
  'Archivada',
];

export const PLAN_LEVELS: PlanLevel[] = ['Inicial', 'Intermedio', 'Avanzado'];
export const PLAN_TYPES: PlanType[] = ['Individual', 'Grupal', 'Colectiva'];

export const PERIODIZATION_MODELS: PeriodizationModel[] = [
  'Periodización Táctica',
  'ATR (Acumulación-Transformación-Realización)',
  'Microciclo Estructurado',
  'Lineal / Clásica',
];

export const MESOCYCLE_PHASES: MesocyclePhase[] = [
  'Preparatorio General',
  'Preparatorio Específico',
  'Competitivo',
  'Transición / Descarga',
];

export const MICROCYCLE_TYPES: MicrocycleType[] = [
  'Carga / Impacto',
  'Competitivo Estándar',
  'Doble Competencia',
  'Descarga / Tapering',
  'Pretemporada',
];

export const MATCH_DAY_TAGS: MatchDayTag[] = [
  'MD-5',
  'MD-4',
  'MD-3',
  'MD-2',
  'MD-1',
  'MD',
  'MD+1',
  'MD+2',
];

const WEEK_OFFSET_MAP: Record<WeekDayShort, number> = {
  Lun: 0,
  Mar: 1,
  Mié: 2,
  Jue: 3,
  Vie: 4,
  Sáb: 5,
  Dom: 6,
};

export function getMondayISO(baseDate = new Date()): string {
  const d = new Date(baseDate);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

export function addDaysISO(baseISO: string, days: number): string {
  const d = new Date(`${baseISO}T12:00:00`);
  if (Number.isNaN(d.getTime())) return baseISO;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function diffDaysISO(startISO: string, endISO: string): number {
  const a = new Date(`${startISO}T12:00:00`);
  const b = new Date(`${endISO}T12:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24)) + 1);
}

export function getWeekDayShortFromISO(dateISO: string): WeekDayShort {
  const d = new Date(`${dateISO}T12:00:00`);
  const map: WeekDayShort[] = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return map[d.getDay()] || 'Lun';
}

export function createDefaultSessionBlocks(seedPrefix = 'blk'): SessionBlock[] {
  return DEFAULT_SESSION_BLOCKS.map((b, idx) => ({
    id: `${seedPrefix}_${idx + 1}`,
    name: b.name,
    color: b.color,
    order: idx,
    durationMin: b.durationMin,
  }));
}

export function inferBlockIndexForSlot(blockType: ExerciseBlockType): number {
  switch (blockType) {
    case 'Activación / Movilidad':
      return 0;
    case 'Fuerza & Potencia':
    case 'Técnico-Táctico':
      return 3;
    case 'Metabólico / Resistencia':
    case 'ABP / Balón Parado':
      return 4;
    case 'Recuperación':
      return 5;
    default:
      return 3;
  }
}

export function normalizeSessionBlocksAndSlots(session: PlannedSession): {
  blocks: SessionBlock[];
  exercises: SessionExerciseSlot[];
  totalDurationMin: number;
} {
  const blocks =
    Array.isArray(session.blocks) && session.blocks.length > 0
      ? [...session.blocks].sort((a, b) => a.order - b.order)
      : createDefaultSessionBlocks(`blk_${session.id.slice(-6)}`);

  const blockIds = new Set(blocks.map((b) => b.id));
  const exercises = (session.exercises || []).map((slot, idx) => {
    let blockId = slot.blockId;
    if (!blockId || !blockIds.has(blockId)) {
      const targetIdx = Math.min(blocks.length - 1, inferBlockIndexForSlot(slot.blockType));
      blockId = blocks[targetIdx]?.id || blocks[0].id;
    }
    return {
      ...slot,
      blockId,
      order: slot.order ?? idx,
      sets: slot.sets ?? 3,
      reps: slot.reps ?? slot.setsReps ?? '8-10',
      restBetweenSetsSec: slot.restBetweenSetsSec ?? 90,
      restBetweenExercisesSec: slot.restBetweenExercisesSec ?? 120,
      groupMode: slot.groupMode ?? 'normal',
    };
  });

  const blockSum = blocks.reduce((acc, b) => {
    const slotDurationSum = exercises
      .filter((e) => e.blockId === b.id)
      .reduce((s, e) => s + (Number(e.durationMin) || 0), 0);
    return acc + Math.max(Number(b.durationMin) || 0, slotDurationSum);
  }, 0);

  return {
    blocks,
    exercises,
    totalDurationMin: blockSum > 0 ? blockSum : session.durationMin || 60,
  };
}

export function normalizeExerciseItem(item: ExerciseCatalogItem): ExerciseCatalogItem {
  const blockToType: Record<ExerciseBlockType, ExerciseType> = {
    'Activación / Movilidad': 'Movilidad / Flexibilidad',
    'Fuerza & Potencia': 'Fuerza',
    'Metabólico / Resistencia': 'Cardio / Metabólico',
    'Técnico-Táctico': 'Técnico-Táctico',
    'ABP / Balón Parado': 'Técnico-Táctico',
    Recuperación: 'Recuperación',
  };
  const difficulty =
    item.difficulty || (item.defaultRpe >= 7 ? 'Avanzado' : item.defaultRpe >= 5 ? 'Intermedio' : 'Inicial');
  const objectives =
    item.objectives && item.objectives.length > 0
      ? item.objectives
      : [item.blockType === 'Fuerza & Potencia' ? 'Fuerza explosiva' : 'Preparación física específica'];
  const involved =
    item.involvedMuscles && item.involvedMuscles.length > 0
      ? item.involvedMuscles
      : [item.muscleGroup];
  const eqLower = (item.equipment || '').toLowerCase();
  const inferredBodyweight =
    typeof item.isBodyweight === 'boolean'
      ? item.isBodyweight
      : eqLower.includes('peso corporal') ||
        eqLower.includes('sin equipamiento') ||
        eqLower.includes('propio peso') ||
        eqLower.trim() === 'ninguno';

  const inferredPattern =
    item.movementPattern ||
    (item.blockType === 'Técnico-Táctico' || item.blockType === 'ABP / Balón Parado'
      ? 'Técnico-Táctico Específico'
      : item.blockType === 'Recuperación'
      ? 'Movilidad / Regeneración'
      : item.name.toLowerCase().includes('sentadilla')
      ? 'Dominante de rodilla'
      : item.name.toLowerCase().includes('hip thrust')
      ? 'Dominante de cadera / Bisagra'
      : item.name.toLowerCase().includes('salto') || item.name.toLowerCase().includes('sprint')
      ? 'Salto / Pliometría'
      : 'Locomoción / Sprint');

  return {
    ...item,
    nameEn: item.nameEn || item.name,
    category: item.category || item.blockType,
    involvedMuscles: involved,
    primaryMuscles:
      item.primaryMuscles && item.primaryMuscles.length > 0 ? item.primaryMuscles : involved.slice(0, 2),
    secondaryMuscles:
      item.secondaryMuscles && item.secondaryMuscles.length > 0
        ? item.secondaryMuscles
        : involved.slice(2),
    primaryObjective: item.primaryObjective || objectives[0],
    secondaryObjectives:
      item.secondaryObjectives && item.secondaryObjectives.length > 0
        ? item.secondaryObjectives
        : objectives.slice(1),
    objectives,
    difficulty,
    level: item.level || difficulty,
    exerciseType: item.exerciseType || blockToType[item.blockType] || 'Fuerza',
    movementPattern: inferredPattern,
    laterality:
      item.laterality ||
      (item.name.toLowerCase().includes('unilateral') || item.name.toLowerCase().includes('búlgar')
        ? 'Unilateral'
        : 'Bilateral'),
    isBodyweight: inferredBodyweight,
    tags: item.tags && item.tags.length > 0 ? item.tags : [item.discipline, item.blockType],
    description: item.description || item.instructions,
    initialPosition:
      item.initialPosition || 'Postura atlética equilibrada, activación de zona media y alineación articular neutra.',
    stepByStep:
      item.stepByStep && item.stepByStep.length > 0
        ? item.stepByStep
        : [
            'Adoptar posición inicial controlada y estabilizar pelvis y cintura escapular.',
            'Ejecutar la fase principal respetando el tempo y la velocidad objetivo.',
            'Controlar retorno o desaceleración sin perder técnica postural.',
          ],
    breathing:
      item.breathing ||
      'Inhalar en fase preparatoria/excéntrica activando bracing 360°; exhalar de forma controlada al completar la fase concéntrica.',
    commonErrors:
      item.commonErrors && item.commonErrors.length > 0
        ? item.commonErrors
        : [
            'Valgo dinámico o compensación lumbar bajo fatiga.',
            'Pérdida de ritmo o acortamiento del rango completo.',
          ],
    variants:
      item.variants && item.variants.length > 0
        ? item.variants
        : ['Progresión unilateral / carga externa', 'Regresión con menor velocidad o rango asistido'],
    technicalRecommendations:
      item.technicalRecommendations ||
      'Priorizar calidad técnica por sobre carga absoluta. Ajustar densidad según RPE objetivo.',
    precautions:
      item.precautions ||
      'Detener ante molestia articular aguda; verificar entrada en calor articular previa.',
    recommendedParams: {
      sets: item.recommendedParams?.sets ?? 4,
      reps: item.recommendedParams?.reps ?? item.targetMetric,
      load: item.recommendedParams?.load ?? (inferredBodyweight ? 'Peso corporal' : '75-80% 1RM'),
      time: item.recommendedParams?.time ?? `${item.defaultDurationMin} min`,
      distance: item.recommendedParams?.distance ?? 'N/A',
      rest: item.recommendedParams?.rest ?? '90 s',
      intensity:
        item.recommendedParams?.intensity ??
        (item.defaultRpe >= 8 ? 'Alta' : item.defaultRpe >= 5 ? 'Media' : 'Baja'),
      rpe: item.recommendedParams?.rpe ?? item.defaultRpe,
      rir: item.recommendedParams?.rir ?? (item.defaultRpe >= 8 ? 2 : 3),
      tempo: item.recommendedParams?.tempo ?? '2-0-X-0',
      frequency: item.recommendedParams?.frequency ?? '2x / semana',
    },
    progressionLevel: item.progressionLevel || difficulty,
    previousExerciseIds: item.previousExerciseIds || [],
    nextExerciseIds: item.nextExerciseIds || [],
    variantIds: item.variantIds || [],
    collectionIds: item.collectionIds || [],
    scope: item.scope || (item.isCustom ? 'institutional' : 'global'),
    status: item.status || 'publicado',
    permissions: item.permissions || {
      scope: item.scope || (item.isCustom ? 'institutional' : 'global'),
      editableByRoles: ['Superadmin', 'Presidente', 'Administrador', 'Director Técnico (DT)', 'Entrenador', 'Preparador Físico'],
    },
    createdAtISO: item.createdAtISO || '2026-12-01T10:00:00.000Z',
    updatedAtISO: item.updatedAtISO || item.lastUsedAtISO || '2026-12-01T10:00:00.000Z',
    categoryBindings: Array.isArray(item.categoryBindings)
      ? item.categoryBindings
      : item.categoryId || item.sportId || item.areaId
      ? [{
          sportId: item.sportId || '',
          categoryId: item.categoryId || '',
          areaId: item.areaId,
          subareaId: item.subareaId,
        }]
      : [],
    ...(Array.isArray(item.linkedUserIds) && item.linkedUserIds.length > 0
      ? { linkedUserIds: Array.from(new Set(item.linkedUserIds)) }
      : {}),
    ...(Array.isArray(item.linkedUsers) && item.linkedUsers.length > 0
      ? { linkedUsers: item.linkedUsers }
      : {}),
  };
}

export function loadCategoriesSnapshot(institutionId: string): CategoriesStoreState {
  const key = `sportpro_categories_v2_${institutionId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CategoriesStoreState>;
      if (parsed && Array.isArray(parsed.categories)) {
        const disciplines = Array.isArray(parsed.disciplines) ? parsed.disciplines : [];
        const areas: TrainingAreaRecord[] = Array.isArray(parsed.areas) ? parsed.areas : [];
        return {
          disciplines,
          categories: parsed.categories,
          promotions: Array.isArray(parsed.promotions) ? parsed.promotions : [],
          areas,
        };
      }
    }
  } catch {
    // fallback to empty
  }
  return {
    disciplines: [],
    categories: [],
    promotions: [],
    areas: [],
  };
}

export function buildSeedExerciseLibrary(_institutionId: string): ExerciseCatalogItem[] {
  return [];
}
export function loadSharedExercises(institutionId: string): ExerciseCatalogItem[] {
  const key = `sportpro_exercises_v2_${institutionId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as ExerciseCatalogItem[];
      if (Array.isArray(parsed)) {
        return parsed.map(normalizeExerciseItem);
      }
    }
  } catch {
    // fallback to empty
  }
  return [];
}

export function saveSharedExercises(
  institutionId: string,
  exercises: ExerciseCatalogItem[]
): void {
  const key = `sportpro_exercises_v2_${institutionId}`;
  try {
    setCloudLocalItem(key, JSON.stringify(exercises));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-exercises-updated'));
    }
  } catch {
    // ignore
  }
}

function getMdTagForDayIndex(index: number, totalDays: number): MatchDayTag {
  if (totalDays <= 2) return index === 0 ? 'MD-3' : 'MD-1';
  if (totalDays === 3) return (['MD-4', 'MD-2', 'MD-1'] as MatchDayTag[])[index] || 'MD-2';
  if (totalDays === 4) return (['MD-4', 'MD-3', 'MD-2', 'MD-1'] as MatchDayTag[])[index] || 'MD-2';
  const map: MatchDayTag[] = ['MD+2', 'MD-4', 'MD-3', 'MD-2', 'MD-1', 'MD', 'MD+1'];
  return map[index % map.length];
}

function getFocusByMdTag(tag: MatchDayTag, microType: MicrocycleType): {
  title: string;
  objective: string;
  rpe: number;
  duration: number;
  preferredBlocks: ExerciseBlockType[];
} {
  const intensityShift =
    microType === 'Descarga / Tapering'
      ? -1
      : microType === 'Carga / Impacto' || microType === 'Pretemporada'
      ? 1
      : 0;

  if (tag === 'MD+1' || tag === 'MD+2') {
    return {
      title: 'Regenerativo Post-Competencia & Compensación',
      objective: 'Acelerar recuperación neuromuscular y compensar suplentes',
      rpe: Math.max(2, 4 + intensityShift),
      duration: 55,
      preferredBlocks: ['Recuperación', 'Activación / Movilidad'],
    };
  }
  if (tag === 'MD-4' || tag === 'MD-5') {
    return {
      title: 'Tensión: Fuerza Estructural & Duelos Reducidos',
      objective: 'Desarrollo de fuerza máxima/VBT y duelos 1v1-4v4 en espacios reducidos',
      rpe: Math.min(9, 8 + intensityShift),
      duration: 85,
      preferredBlocks: ['Activación / Movilidad', 'Fuerza & Potencia', 'Técnico-Táctico'],
    };
  }
  if (tag === 'MD-3') {
    return {
      title: 'Duración: Metabólico & Modelo de Juego 11v11',
      objective: 'Resistencia específica de partido, HSR y subprincipios tácticos colectivos',
      rpe: Math.min(9, 8 + intensityShift),
      duration: 90,
      preferredBlocks: ['Activación / Movilidad', 'Metabólico / Resistencia', 'Técnico-Táctico'],
    };
  }
  if (tag === 'MD-2') {
    return {
      title: 'Velocidad: Potencia Elástica & Transiciones Rápidas',
      objective: 'Sprints cortos, saltos CMJ y automatismos de contraataque sin fatiga residual',
      rpe: Math.max(4, 6 + intensityShift),
      duration: 70,
      preferredBlocks: ['Activación / Movilidad', 'Fuerza & Potencia', 'Técnico-Táctico'],
    };
  }
  if (tag === 'MD-1') {
    return {
      title: 'Activación Pre-Partido & Balón Parado (ABP)',
      objective: 'Chispa neuromuscular, rondos lúdicos y estrategia fija ofensiva/defensiva',
      rpe: 4,
      duration: 50,
      preferredBlocks: ['Activación / Movilidad', 'ABP / Balón Parado'],
    };
  }
  return {
    title: 'Día de Partido / Competencia Oficial',
    objective: 'Activación pre-competitiva y monitoreo de carga oficial de juego',
    rpe: 9,
    duration: 95,
    preferredBlocks: ['Activación / Movilidad'],
  };
}

export function autoGenerateMicrocycleSessions(params: {
  microcycle: MicrocycleWeek;
  category: CategoryDivisionRecord;
  exercises: ExerciseCatalogItem[];
  planId?: string;
}): PlannedSession[] {
  const { microcycle, category, exercises, planId } = params;
  const days = category.days.length > 0 ? category.days : (['Lun', 'Mié', 'Vie'] as WeekDayShort[]);

  return days.map((dayLabel, idx) => {
    const mdTag = getMdTagForDayIndex(idx, days.length);
    const focus = getFocusByMdTag(mdTag, microcycle.microType);
    const dateISO = addDaysISO(microcycle.startDateISO, WEEK_OFFSET_MAP[dayLabel] ?? idx);
    const sesId = `ses_${microcycle.id}_${dayLabel}_${Date.now()}_${idx}`;
    const blocks = createDefaultSessionBlocks(`blk_${sesId.slice(-6)}`);

    const matchedSlots: SessionExerciseSlot[] = [];
    focus.preferredBlocks.forEach((blk) => {
      const candidate =
        exercises.find((e) => e.blockType === blk) ||
        exercises[idx % Math.max(1, exercises.length)];
      if (candidate && !matchedSlots.some((s) => s.exerciseId === candidate.id)) {
        const blockIdx = Math.min(blocks.length - 1, inferBlockIndexForSlot(candidate.blockType));
        matchedSlots.push({
          id: `slot_${Date.now()}_${idx}_${matchedSlots.length}`,
          exerciseId: candidate.id,
          exerciseName: candidate.name,
          blockType: candidate.blockType,
          blockId: blocks[blockIdx]?.id,
          order: matchedSlots.length,
          exerciseType: candidate.exerciseType,
          setsReps: candidate.targetMetric,
          sets: 4,
          reps: candidate.targetMetric,
          restBetweenSetsSec: 90,
          restBetweenExercisesSec: 120,
          durationMin: candidate.defaultDurationMin,
          intensityRpe: candidate.defaultRpe,
          intensityLabel: candidate.defaultRpe >= 8 ? 'Alta' : candidate.defaultRpe >= 5 ? 'Media' : 'Baja',
          technicalCues: candidate.technicalRecommendations || candidate.instructions,
          specificObjective: candidate.objectives?.[0] || focus.objective,
          groupMode: 'normal',
          notes: candidate.instructions,
        });
      }
    });

    const totalExDur = matchedSlots.reduce((s, e) => s + e.durationMin, 0);
    const durationMin = Math.max(focus.duration, totalExDur || focus.duration);
    const loadAu = durationMin * focus.rpe;

    return {
      id: sesId,
      planId,
      microcycleId: microcycle.id,
      macrocycleId: microcycle.macrocycleId,
      categoryId: category.id,
      categoryName: category.name,
      groupName: 'Plantel Principal',
      responsible: category.headCoach,
      dayLabel,
      mdTag,
      dateISO,
      timeRange: category.timeRange,
      venue: category.venue,
      title: `${mdTag} · ${focus.title}`,
      objective: focus.objective,
      secondaryObjectives: ['Prevención de lesiones', 'Estabilidad'],
      targetRpe: focus.rpe,
      intensityLabel: focus.rpe >= 8 ? 'Alta' : focus.rpe >= 6 ? 'Media' : 'Baja',
      durationMin,
      loadAu,
      status: 'Planificada',
      coachNotes: `Sesión autogenerada para ${category.name} (${category.headCoach}).`,
      blocks,
      exercises: matchedSlots,
    };
  });
}

export function computeMicrocycleLoadStats(sessions: PlannedSession[]): {
  totalLoadAu: number;
  totalMinutes: number;
  avgRpe: number;
  monotony: number;
  strain: number;
  acwrEstimate: number;
} {
  if (sessions.length === 0) {
    return {
      totalLoadAu: 0,
      totalMinutes: 0,
      avgRpe: 0,
      monotony: 0,
      strain: 0,
      acwrEstimate: 1.0,
    };
  }
  const loads = sessions.map((s) => s.loadAu);
  const totalLoadAu = loads.reduce((a, b) => a + b, 0);
  const totalMinutes = sessions.reduce((a, b) => a + b.durationMin, 0);
  const avgRpe =
    Math.round((sessions.reduce((a, s) => a + s.targetRpe, 0) / sessions.length) * 10) / 10;

  const mean = totalLoadAu / sessions.length;
  const variance =
    loads.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / loads.length;
  const stdDev = Math.sqrt(variance);
  const monotony = stdDev > 10 ? Math.round((mean / stdDev) * 100) / 100 : 1.45;
  const strain = Math.round(totalLoadAu * monotony);
  const acwrEstimate = Math.round((totalLoadAu / 2400) * 100) / 100;

  return { totalLoadAu, totalMinutes, avgRpe, monotony, strain, acwrEstimate };
}

export function buildSeedPlanningStore(_institutionId: string): PlanningStoreState {
  return { macrocycles: [], mesocycles: [], microcycles: [], sessions: [] };
}

export function buildDefaultPlanningPermissions(): PlanningPermissionRule[] {
  return [
    { role: 'Superadmin', canView: true, canCreateEdit: true, canAssign: true, canUploadMedia: true, canDelete: true, canExport: true, canUseAI: true, canLogExecution: true },
    { role: 'Presidente', canView: true, canCreateEdit: true, canAssign: true, canUploadMedia: true, canDelete: true, canExport: true, canUseAI: true, canLogExecution: true },
    { role: 'Administrador', canView: true, canCreateEdit: true, canAssign: true, canUploadMedia: true, canDelete: true, canExport: true, canUseAI: true, canLogExecution: true },
    { role: 'Director Técnico (DT)', canView: true, canCreateEdit: true, canAssign: true, canUploadMedia: true, canDelete: true, canExport: true, canUseAI: true, canLogExecution: true },
    { role: 'Preparador Físico', canView: true, canCreateEdit: true, canAssign: true, canUploadMedia: true, canDelete: false, canExport: true, canUseAI: true, canLogExecution: true },
    { role: 'Entrenador', canView: true, canCreateEdit: true, canAssign: true, canUploadMedia: true, canDelete: false, canExport: true, canUseAI: true, canLogExecution: true },
    { role: 'Profesor', canView: true, canCreateEdit: true, canAssign: true, canUploadMedia: true, canDelete: false, canExport: true, canUseAI: true, canLogExecution: true },
    { role: 'Fisioterapeuta', canView: true, canCreateEdit: false, canAssign: false, canUploadMedia: true, canDelete: false, canExport: true, canUseAI: false, canLogExecution: true },
    { role: 'Nutricionista', canView: true, canCreateEdit: false, canAssign: false, canUploadMedia: false, canDelete: false, canExport: true, canUseAI: false, canLogExecution: false },
    { role: 'Atleta/Deportista', canView: true, canCreateEdit: false, canAssign: false, canUploadMedia: false, canDelete: false, canExport: true, canUseAI: false, canLogExecution: true },
    { role: 'Alumno', canView: true, canCreateEdit: false, canAssign: false, canUploadMedia: false, canDelete: false, canExport: false, canUseAI: false, canLogExecution: true },
    { role: 'Cliente', canView: true, canCreateEdit: false, canAssign: false, canUploadMedia: false, canDelete: false, canExport: false, canUseAI: false, canLogExecution: true },
  ];
}

export function buildSeedPlanningProStore(
  _institutionId: string,
  _institutionName: string,
  _baseStore: PlanningStoreState
): PlanningProStoreState {
  return {
    plans: [],
    assignments: [],
    executions: [],
    templates: [],
    versions: [],
    permissions: buildDefaultPlanningPermissions(),
  };
}

export function loadPlanningProStore(
  institutionId: string,
  institutionName: string,
  baseStore: PlanningStoreState
): PlanningProStoreState {
  const key = `sportpro_planning_pro_v1_${institutionId}`;
  const empty = buildSeedPlanningProStore(institutionId, institutionName, baseStore);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlanningProStoreState>;
      return {
        plans: Array.isArray(parsed.plans) ? parsed.plans : [],
        assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
        executions: Array.isArray(parsed.executions) ? parsed.executions : [],
        templates: Array.isArray(parsed.templates) ? parsed.templates : [],
        versions: Array.isArray(parsed.versions) ? parsed.versions : [],
        permissions:
          Array.isArray(parsed.permissions) && parsed.permissions.length > 0
            ? parsed.permissions
            : empty.permissions,
      };
    }
  } catch {
    // fallback to empty
  }
  return empty;
}

export function savePlanningProStore(institutionId: string, store: PlanningProStoreState): void {
  const key = `sportpro_planning_pro_v1_${institutionId}`;
  try {
    setCloudLocalItem(key, JSON.stringify(store));
  } catch {
    // ignore
  }
}

export function exportPlanningCSV(
  macro: MacrocyclePlan | null,
  sessions: PlannedSession[]
): void {
  const headers = [
    'Macrociclo',
    'Categoria',
    'Fecha',
    'Dia',
    'Etiqueta MD',
    'Horario',
    'Cancha / Sala',
    'Titulo Sesion',
    'Objetivo',
    'Duracion (min)',
    'RPE',
    'Carga (AU)',
    'Ejercicios',
    'Estado',
  ];

  const rows = sessions.map((s) => [
    macro?.title || s.macrocycleId,
    s.categoryName,
    s.dateISO,
    s.dayLabel,
    s.mdTag,
    s.timeRange,
    s.venue,
    s.title,
    s.objective,
    String(s.durationMin),
    String(s.targetRpe),
    String(s.loadAu),
    s.exercises.map((e) => `${e.exerciseName} (${e.setsReps})`).join(' | '),
    s.status,
  ]);

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_planificacion_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
