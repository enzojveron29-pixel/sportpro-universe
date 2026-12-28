import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx';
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
  ExerciseCatalogItem,
  loadSharedExercises,
  normalizeExerciseItem,
  saveSharedExercises,
} from './planningUtils';

export type TacticalSportId =
  | 'futbol'
  | 'futsal'
  | 'basquet'
  | 'voley'
  | 'handball'
  | 'rugby'
  | 'hockey'
  | 'tenis';

export type StadiumEnvironmentType =
  | 'estadio_profesional'
  | 'cancha_entrenamiento'
  | 'complejo_deportivo'
  | 'cancha_reducida'
  | 'campo_abierto'
  | 'gimnasio_cubierto';

export type GraphicsQualityTier = 'alta' | 'media' | 'rendimiento';
export type LightingTimeMode = 'noche' | 'dia' | 'atardecer';

export type CameraPresetId =
  | 'general'
  | 'aerea'
  | 'lateral'
  | 'frontal'
  | 'arco'
  | 'mediocampo'
  | 'entrenador'
  | 'jugador'
  | 'seguimiento_balon'
  | 'cinematica';

export type PlayerActionType =
  | 'quieto'
  | 'caminar'
  | 'correr'
  | 'esprintar'
  | 'girar'
  | 'recibir'
  | 'pasar'
  | 'conducir'
  | 'patear'
  | 'saltar'
  | 'marcar'
  | 'desmarcarse';

export type FieldObjectKind =
  | 'cono'
  | 'valla'
  | 'escalera'
  | 'aro'
  | 'dummy'
  | 'maniqui'
  | 'porteria'
  | 'miniporteria'
  | 'barrera'
  | 'pica';

export interface SportFieldSpec {
  id: TacticalSportId;
  label: string;
  lengthM: number;
  widthM: number;
  surfaceType: 'grass' | 'turf' | 'hardwood' | 'synthetic' | 'clay';
  primaryFieldColor: string;
  secondaryFieldColor: string;
  lineColor: string;
  defaultEnvironment: StadiumEnvironmentType;
  ballRadiusM: number;
  ballKind: 'soccer' | 'basketball' | 'volleyball' | 'handball' | 'rugby' | 'hockey' | 'tennis';
  defaultTeamSize: number;
  roles: string[];
  formations: Record<string, Array<{ number: string; role: string; line: PlayerLineGroup; x: number; z: number }>>;
}

export type PlayerLineGroup = 'Arquero' | 'Defensores' | 'Mediocampistas' | 'Delanteros';

export interface PlayerKeypoint {
  id: string;
  timeSec: number;
  x: number; // 0..100 along field length
  z: number; // 0..100 along field width
  yawDeg?: number;
  action: PlayerActionType;
  speedType?: 'lento' | 'medio' | 'rapido' | 'sprint';
}

export interface TacticalPlayer {
  id: string;
  name: string;
  number: string;
  roleLabel: string;
  lineGroup: PlayerLineGroup;
  team: 'A' | 'B' | 'neutral';
  visible: boolean;
  locked?: boolean;
  x: number;
  z: number;
  yawDeg: number;
  heightScale?: number;
  colorOverride?: string;
  keypoints: PlayerKeypoint[];
}

export interface BallKeypoint {
  id: string;
  timeSec: number;
  x: number;
  y: number; // meters above ground at keypoint
  z: number;
  style: 'suelo' | 'pase' | 'elevado' | 'remate' | 'conduccion';
  linkedPlayerId?: string;
}

export interface TacticalBall {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  color: string;
  visible: boolean;
  keypoints: BallKeypoint[];
}

export interface TacticalFieldObject {
  id: string;
  kind: FieldObjectKind;
  label: string;
  x: number;
  z: number;
  rotationDeg: number;
  scale: number;
  color: string;
  locked?: boolean;
  visible: boolean;
}

export interface TacticalZone {
  id: string;
  kind: 'rect' | 'circle' | 'polygon';
  label: string;
  color: string;
  opacity: number;
  points: Array<{ x: number; z: number }>;
  visible: boolean;
}

export interface TacticalStroke {
  id: string;
  kind: 'arrow' | 'dashed' | 'shot' | 'dribble' | 'line' | 'freehand' | 'text';
  color: string;
  width: number;
  points: Array<{ x: number; z: number }>;
  text?: string;
  visible: boolean;
}

export interface TeamUniformConfig {
  name: string;
  primaryColor: string;
  secondaryColor: string;
  shortsColor: string;
  socksColor: string;
  gkColor: string;
  visible: boolean;
}

export interface LayerVisibility {
  trajectories: boolean;
  zones: boolean;
  indications: boolean;
  markers: boolean;
  distances: boolean;
  influence: boolean;
  names: boolean;
}

export interface SavedCameraBookmark {
  id: string;
  name: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  presetHint?: string;
}

export interface StadiumConfig {
  environment: StadiumEnvironmentType;
  lighting: LightingTimeMode;
  quality: GraphicsQualityTier;
  clubName: string;
  crestInitials: string;
  stadiumName: string;
  boardColor: string;
  accentColor: string;
  showCrowd: boolean;
  showPerimeterAds: boolean;
  showScoreboard: boolean;
  showFloodlights: boolean;
}

export type StageTransitionType = 'continua' | 'suave' | 'corte' | 'fundido';
export type StagePlaybackSpeed = 0.25 | 0.5 | 1 | 1.5 | 2;

export interface TacticalAnimationStage {
  id: string;
  order: number;
  name: string;
  description: string;
  objective: string;
  durationSec: number;
  speedMultiplier: StagePlaybackSpeed;
  pauseAfterSec: number;
  transitionType: StageTransitionType;
  players: TacticalPlayer[];
  balls: TacticalBall[];
  objects: TacticalFieldObject[];
  zones: TacticalZone[];
  strokes: TacticalStroke[];
  notes?: string;
  inheritPositionsFromPrev?: boolean;
  manualStartOverride?: boolean;
}

export interface TacticalArenaProject {
  id: string;
  title: string;
  moduleOrigin: 'tactica' | 'abp_balon_parado';
  sportId: TacticalSportId;
  categoryId?: string;
  categoryName?: string;
  areaId?: string;
  areaName?: string;
  objective: string;
  description: string;
  durationMin: number;
  intensity: 'Baja' | 'Media' | 'Alta' | 'Máxima';
  tags: string[];
  coachNotes: string;
  coachingRules: string;
  progressions: string;
  dateISO: string;
  ownerName: string;
  institutionId: string;
  isFavorite?: boolean;
  isTemplate?: boolean;
  linkedExerciseId?: string;
  linkedModuleItemId?: string;
  durationSec: number;
  teams: {
    A: TeamUniformConfig;
    B: TeamUniformConfig;
  };
  players: TacticalPlayer[];
  balls: TacticalBall[];
  objects: TacticalFieldObject[];
  zones: TacticalZone[];
  strokes: TacticalStroke[];
  layers: LayerVisibility;
  stadium: StadiumConfig;
  savedCameras: SavedCameraBookmark[];
  thumbnailDataUrl?: string;
  /** Secuencia opcional de etapas animadas (compatible con jugadas previas de 1 sola etapa) */
  stages?: TacticalAnimationStage[];
  activeStageId?: string;
  sequencePlaybackSpeed?: StagePlaybackSpeed;
  createdAtISO: string;
  updatedAtISO: string;
}

export const SPORT_FIELD_SPECS: Record<TacticalSportId, SportFieldSpec> = {
  futbol: {
    id: 'futbol',
    label: 'Fútbol 11',
    lengthM: 105,
    widthM: 68,
    surfaceType: 'grass',
    primaryFieldColor: '#1f5e2c',
    secondaryFieldColor: '#256c33',
    lineColor: '#f1f5f9',
    defaultEnvironment: 'estadio_profesional',
    ballRadiusM: 0.115,
    ballKind: 'soccer',
    defaultTeamSize: 11,
    roles: ['POR', 'LD', 'DFC', 'LI', 'MCD', 'MC', 'MCO', 'ED', 'EI', 'DC'],
    formations: {
      '4-3-3': [
        { number: '1', role: 'POR', line: 'Arquero', x: 7, z: 50 },
        { number: '4', role: 'LD', line: 'Defensores', x: 24, z: 18 },
        { number: '2', role: 'DFC', line: 'Defensores', x: 21, z: 39 },
        { number: '6', role: 'DFC', line: 'Defensores', x: 21, z: 61 },
        { number: '3', role: 'LI', line: 'Defensores', x: 24, z: 82 },
        { number: '5', role: 'MCD', line: 'Mediocampistas', x: 41, z: 50 },
        { number: '8', role: 'MC', line: 'Mediocampistas', x: 48, z: 29 },
        { number: '10', role: 'MCO', line: 'Mediocampistas', x: 51, z: 71 },
        { number: '7', role: 'ED', line: 'Delanteros', x: 73, z: 21 },
        { number: '9', role: 'DC', line: 'Delanteros', x: 78, z: 50 },
        { number: '11', role: 'EI', line: 'Delanteros', x: 73, z: 79 },
      ],
      '4-4-2': [
        { number: '1', role: 'POR', line: 'Arquero', x: 7, z: 50 },
        { number: '4', role: 'LD', line: 'Defensores', x: 24, z: 16 },
        { number: '2', role: 'DFC', line: 'Defensores', x: 22, z: 38 },
        { number: '6', role: 'DFC', line: 'Defensores', x: 22, z: 62 },
        { number: '3', role: 'LI', line: 'Defensores', x: 24, z: 84 },
        { number: '7', role: 'MD', line: 'Mediocampistas', x: 49, z: 18 },
        { number: '5', role: 'MC', line: 'Mediocampistas', x: 45, z: 40 },
        { number: '8', role: 'MC', line: 'Mediocampistas', x: 45, z: 60 },
        { number: '11', role: 'MI', line: 'Mediocampistas', x: 49, z: 82 },
        { number: '9', role: 'DC', line: 'Delanteros', x: 76, z: 39 },
        { number: '10', role: 'DC', line: 'Delanteros', x: 76, z: 61 },
      ],
      '3-5-2': [
        { number: '1', role: 'POR', line: 'Arquero', x: 7, z: 50 },
        { number: '2', role: 'DFC', line: 'Defensores', x: 23, z: 25 },
        { number: '6', role: 'DFC', line: 'Defensores', x: 21, z: 50 },
        { number: '3', role: 'DFC', line: 'Defensores', x: 23, z: 75 },
        { number: '7', role: 'CAD', line: 'Mediocampistas', x: 46, z: 13 },
        { number: '5', role: 'MCD', line: 'Mediocampistas', x: 43, z: 36 },
        { number: '10', role: 'MCO', line: 'Mediocampistas', x: 54, z: 50 },
        { number: '8', role: 'MC', line: 'Mediocampistas', x: 43, z: 64 },
        { number: '11', role: 'CAI', line: 'Mediocampistas', x: 46, z: 87 },
        { number: '9', role: 'DC', line: 'Delanteros', x: 77, z: 39 },
        { number: '19', role: 'DC', line: 'Delanteros', x: 77, z: 61 },
      ],
    },
  },
  futsal: {
    id: 'futsal',
    label: 'Futsal',
    lengthM: 40,
    widthM: 20,
    surfaceType: 'synthetic',
    primaryFieldColor: '#134e6f',
    secondaryFieldColor: '#165b80',
    lineColor: '#f8fafc',
    defaultEnvironment: 'gimnasio_cubierto',
    ballRadiusM: 0.1,
    ballKind: 'soccer',
    defaultTeamSize: 5,
    roles: ['POR', 'CIE', 'ALA', 'PIV'],
    formations: {
      '1-2-1 Rombo': [
        { number: '1', role: 'POR', line: 'Arquero', x: 8, z: 50 },
        { number: '4', role: 'CIE', line: 'Defensores', x: 25, z: 50 },
        { number: '7', role: 'ALA', line: 'Mediocampistas', x: 46, z: 20 },
        { number: '10', role: 'ALA', line: 'Mediocampistas', x: 46, z: 80 },
        { number: '9', role: 'PIV', line: 'Delanteros', x: 70, z: 50 },
      ],
      '2-2 Cuadrado': [
        { number: '1', role: 'POR', line: 'Arquero', x: 8, z: 50 },
        { number: '2', role: 'CIE', line: 'Defensores', x: 27, z: 30 },
        { number: '5', role: 'CIE', line: 'Defensores', x: 27, z: 70 },
        { number: '8', role: 'PIV', line: 'Delanteros', x: 64, z: 30 },
        { number: '9', role: 'PIV', line: 'Delanteros', x: 64, z: 70 },
      ],
    },
  },
  basquet: {
    id: 'basquet',
    label: 'Básquet',
    lengthM: 28,
    widthM: 15,
    surfaceType: 'hardwood',
    primaryFieldColor: '#b97b42',
    secondaryFieldColor: '#c98a4f',
    lineColor: '#f8fafc',
    defaultEnvironment: 'gimnasio_cubierto',
    ballRadiusM: 0.12,
    ballKind: 'basketball',
    defaultTeamSize: 5,
    roles: ['BASE', 'ESC', 'ALERO', 'AP', 'PIVOT'],
    formations: {
      '5-Out Motion': [
        { number: '1', role: 'BASE', line: 'Mediocampistas', x: 56, z: 50 },
        { number: '2', role: 'ESC', line: 'Mediocampistas', x: 64, z: 18 },
        { number: '3', role: 'ALERO', line: 'Delanteros', x: 64, z: 82 },
        { number: '4', role: 'AP', line: 'Defensores', x: 86, z: 12 },
        { number: '5', role: 'PIVOT', line: 'Delanteros', x: 86, z: 88 },
      ],
    },
  },
  voley: {
    id: 'voley',
    label: 'Vóley',
    lengthM: 18,
    widthM: 9,
    surfaceType: 'synthetic',
    primaryFieldColor: '#d97724',
    secondaryFieldColor: '#2563eb',
    lineColor: '#ffffff',
    defaultEnvironment: 'gimnasio_cubierto',
    ballRadiusM: 0.105,
    ballKind: 'volleyball',
    defaultTeamSize: 6,
    roles: ['ARM', 'OP', 'P1', 'P2', 'C1', 'LIB'],
    formations: {
      'Sistema 5-1': [
        { number: '1', role: 'ARM', line: 'Mediocampistas', x: 18, z: 22 },
        { number: '4', role: 'P1', line: 'Delanteros', x: 38, z: 22 },
        { number: '7', role: 'C1', line: 'Delanteros', x: 38, z: 50 },
        { number: '10', role: 'OP', line: 'Delanteros', x: 38, z: 78 },
        { number: '6', role: 'LIB', line: 'Defensores', x: 16, z: 50 },
        { number: '9', role: 'P2', line: 'Defensores', x: 18, z: 78 },
      ],
    },
  },
  handball: {
    id: 'handball',
    label: 'Handball',
    lengthM: 40,
    widthM: 20,
    surfaceType: 'synthetic',
    primaryFieldColor: '#2563eb',
    secondaryFieldColor: '#0284c7',
    lineColor: '#ffffff',
    defaultEnvironment: 'gimnasio_cubierto',
    ballRadiusM: 0.095,
    ballKind: 'handball',
    defaultTeamSize: 7,
    roles: ['ARQ', 'EXT', 'LAT', 'CEN', 'PIV'],
    formations: {
      'Ataque 3-3': [
        { number: '1', role: 'ARQ', line: 'Arquero', x: 7, z: 50 },
        { number: '4', role: 'EXT', line: 'Delanteros', x: 76, z: 12 },
        { number: '7', role: 'LAT', line: 'Mediocampistas', x: 58, z: 24 },
        { number: '10', role: 'CEN', line: 'Mediocampistas', x: 54, z: 50 },
        { number: '8', role: 'LAT', line: 'Mediocampistas', x: 58, z: 76 },
        { number: '11', role: 'EXT', line: 'Delanteros', x: 76, z: 88 },
        { number: '9', role: 'PIV', line: 'Delanteros', x: 72, z: 50 },
      ],
    },
  },
  rugby: {
    id: 'rugby',
    label: 'Rugby XV',
    lengthM: 100,
    widthM: 70,
    surfaceType: 'grass',
    primaryFieldColor: '#1f5e2c',
    secondaryFieldColor: '#276f34',
    lineColor: '#ffffff',
    defaultEnvironment: 'estadio_profesional',
    ballRadiusM: 0.135,
    ballKind: 'rugby',
    defaultTeamSize: 15,
    roles: ['PIL', 'HOK', 'SEG', 'ALA', 'OCT', 'MED', 'APE', 'CEN', 'WIN', 'FB'],
    formations: {
      'Línea Ofensiva': [
        { number: '1', role: 'PIL', line: 'Defensores', x: 35, z: 42 },
        { number: '2', role: 'HOK', line: 'Defensores', x: 35, z: 50 },
        { number: '3', role: 'PIL', line: 'Defensores', x: 35, z: 58 },
        { number: '9', role: 'MED', line: 'Mediocampistas', x: 41, z: 50 },
        { number: '10', role: 'APE', line: 'Mediocampistas', x: 49, z: 62 },
        { number: '12', role: 'CEN', line: 'Delanteros', x: 56, z: 72 },
        { number: '13', role: 'CEN', line: 'Delanteros', x: 61, z: 82 },
        { number: '14', role: 'WIN', line: 'Delanteros', x: 66, z: 91 },
        { number: '15', role: 'FB', line: 'Defensores', x: 24, z: 50 },
      ],
    },
  },
  hockey: {
    id: 'hockey',
    label: 'Hockey Césped',
    lengthM: 91.4,
    widthM: 55,
    surfaceType: 'turf',
    primaryFieldColor: '#0284c7',
    secondaryFieldColor: '#0369a1',
    lineColor: '#ffffff',
    defaultEnvironment: 'complejo_deportivo',
    ballRadiusM: 0.045,
    ballKind: 'hockey',
    defaultTeamSize: 11,
    roles: ['ARQ', 'DEF', 'VOL', 'DEL'],
    formations: {
      '4-3-3 Hockey': [
        { number: '1', role: 'ARQ', line: 'Arquero', x: 7, z: 50 },
        { number: '2', role: 'DEF', line: 'Defensores', x: 24, z: 20 },
        { number: '4', role: 'DEF', line: 'Defensores', x: 22, z: 40 },
        { number: '6', role: 'DEF', line: 'Defensores', x: 22, z: 60 },
        { number: '3', role: 'DEF', line: 'Defensores', x: 24, z: 80 },
        { number: '5', role: 'VOL', line: 'Mediocampistas', x: 45, z: 50 },
        { number: '8', role: 'VOL', line: 'Mediocampistas', x: 48, z: 28 },
        { number: '10', role: 'VOL', line: 'Mediocampistas', x: 48, z: 72 },
        { number: '7', role: 'DEL', line: 'Delanteros', x: 74, z: 22 },
        { number: '9', role: 'DEL', line: 'Delanteros', x: 78, z: 50 },
        { number: '11', role: 'DEL', line: 'Delanteros', x: 74, z: 78 },
      ],
    },
  },
  tenis: {
    id: 'tenis',
    label: 'Tenis',
    lengthM: 23.77,
    widthM: 10.97,
    surfaceType: 'clay',
    primaryFieldColor: '#b4532a',
    secondaryFieldColor: '#9a4320',
    lineColor: '#ffffff',
    defaultEnvironment: 'complejo_deportivo',
    ballRadiusM: 0.042,
    ballKind: 'tennis',
    defaultTeamSize: 2,
    roles: ['JUG', 'DOB'],
    formations: {
      'Singles / Fondo': [
        { number: '1', role: 'JUG', line: 'Delanteros', x: 11, z: 52 },
      ],
    },
  },
};

export function inferSportIdFromDiscipline(discipline?: string): TacticalSportId {
  const s = (discipline || '').toLowerCase();
  if (s.includes('futsal') || s.includes('sala')) return 'futsal';
  if (s.includes('basquet') || s.includes('básquet') || s.includes('basket')) return 'basquet';
  if (s.includes('voley') || s.includes('vóley') || s.includes('volley')) return 'voley';
  if (s.includes('hand')) return 'handball';
  if (s.includes('rugby')) return 'rugby';
  if (s.includes('hockey')) return 'hockey';
  if (s.includes('tenis') || s.includes('padel')) return 'tenis';
  return 'futbol';
}

export function fieldPercentToMeters(
  nx: number,
  nz: number,
  sportId: TacticalSportId
): { xM: number; zM: number } {
  const spec = SPORT_FIELD_SPECS[sportId] || SPORT_FIELD_SPECS.futbol;
  return {
    xM: ((nx / 100) - 0.5) * spec.lengthM,
    zM: ((nz / 100) - 0.5) * spec.widthM,
  };
}

export function metersToFieldPercent(
  xM: number,
  zM: number,
  sportId: TacticalSportId
): { nx: number; nz: number } {
  const spec = SPORT_FIELD_SPECS[sportId] || SPORT_FIELD_SPECS.futbol;
  return {
    nx: Math.max(0, Math.min(100, (xM / spec.lengthM + 0.5) * 100)),
    nz: Math.max(0, Math.min(100, (zM / spec.widthM + 0.5) * 100)),
  };
}

export interface EvaluatedPlayerState {
  id: string;
  x: number;
  z: number;
  yawRad: number;
  action: PlayerActionType;
  speedMps: number;
  movePhase: number;
  isMoving: boolean;
}

export interface EvaluatedBallState {
  id: string;
  x: number;
  y: number;
  z: number;
  speedMps: number;
  spinRad: number;
  inFlight: boolean;
}

export interface SimulationEvaluation {
  timeSec: number;
  players: Record<string, EvaluatedPlayerState>;
  balls: Record<string, EvaluatedBallState>;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothStep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

/**
 * Evaluates exact player & ball state deterministically at timestamp t (seconds).
 * Scrubbing forward/backward guarantees 100% identical state at every timestamp.
 */
export function evaluateSimulationAtTime(
  project: TacticalArenaProject,
  tInput: number
): SimulationEvaluation {
  const duration = Math.max(1, project.durationSec);
  const t = Math.max(0, Math.min(duration, tInput));
  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;

  const playersOut: Record<string, EvaluatedPlayerState> = {};

  for (const p of project.players) {
    const sorted = [...(p.keypoints || [])].sort((a, b) => a.timeSec - b.timeSec);
    if (sorted.length === 0) {
      playersOut[p.id] = {
        id: p.id,
        x: p.x,
        z: p.z,
        yawRad: (p.yawDeg * Math.PI) / 180,
        action: 'quieto',
        speedMps: 0,
        movePhase: 0,
        isMoving: false,
      };
      continue;
    }

    if (t <= sorted[0].timeSec) {
      const k0 = sorted[0];
      const yaw = typeof k0.yawDeg === 'number' ? (k0.yawDeg * Math.PI) / 180 : (p.yawDeg * Math.PI) / 180;
      playersOut[p.id] = {
        id: p.id,
        x: k0.x,
        z: k0.z,
        yawRad: yaw,
        action: k0.action || 'quieto',
        speedMps: 0,
        movePhase: 0,
        isMoving: false,
      };
      continue;
    }

    // Accumulate stride phase deterministically from distance traveled up to t
    let totalDistM = 0;
    let activeX = sorted[sorted.length - 1].x;
    let activeZ = sorted[sorted.length - 1].z;
    let activeAction: PlayerActionType = sorted[sorted.length - 1].action || 'quieto';
    let activeYaw =
      typeof sorted[sorted.length - 1].yawDeg === 'number'
        ? (sorted[sorted.length - 1].yawDeg! * Math.PI) / 180
        : (p.yawDeg * Math.PI) / 180;
    let activeSpeedMps = 0;
    let isMoving = false;

    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const segDxM = ((b.x - a.x) / 100) * spec.lengthM;
      const segDzM = ((b.z - a.z) / 100) * spec.widthM;
      const segDistM = Math.hypot(segDxM, segDzM);
      const dtSeg = Math.max(0.05, b.timeSec - a.timeSec);

      if (t >= b.timeSec) {
        totalDistM += segDistM;
        if (segDistM > 0.15) {
          activeYaw = Math.atan2(segDxM, segDzM);
        }
        continue;
      }

      if (t >= a.timeSec && t < b.timeSec) {
        const rawAlpha = (t - a.timeSec) / dtSeg;
        const alpha = smoothStep(rawAlpha);
        activeX = a.x + (b.x - a.x) * alpha;
        activeZ = a.z + (b.z - a.z) * alpha;
        const partialDistM = segDistM * alpha;
        totalDistM += partialDistM;

        if (segDistM > 0.15) {
          activeSpeedMps = segDistM / dtSeg;
          activeYaw = Math.atan2(segDxM, segDzM);
          isMoving = true;
          activeAction =
            b.action !== 'quieto'
              ? b.action
              : activeSpeedMps > 6.2
              ? 'esprintar'
              : activeSpeedMps > 2.6
              ? 'correr'
              : 'caminar';
        } else {
          activeAction = b.action || a.action || 'quieto';
          activeYaw =
            typeof b.yawDeg === 'number'
              ? (b.yawDeg * Math.PI) / 180
              : typeof a.yawDeg === 'number'
              ? (a.yawDeg * Math.PI) / 180
              : activeYaw;
        }
        break;
      }
    }

    // If t is right around a specific non-locomotion action keypoint (kick, jump, pass, receive)
    for (const kp of sorted) {
      if (Math.abs(t - kp.timeSec) < 0.45 && ['patear', 'pasar', 'saltar', 'recibir', 'girar'].includes(kp.action)) {
        activeAction = kp.action;
      }
    }

    // Stride frequency proportional to distance traveled so feet stay planted
    const strideCyclesPerMeter = 1.65;
    const movePhase = totalDistM * strideCyclesPerMeter * Math.PI;

    playersOut[p.id] = {
      id: p.id,
      x: activeX,
      z: activeZ,
      yawRad: activeYaw,
      action: activeAction,
      speedMps: activeSpeedMps,
      movePhase,
      isMoving,
    };
  }

  const resolveGroundY = (rawY?: number, style?: BallKeypoint['style']): number => {
    if (!rawY || rawY <= 0) return spec.ballRadiusM;
    // Snap legacy oversized ground heights (<= 0.32m) onto the turf at exact regulation radius
    if (rawY <= 0.32 && (!style || style === 'suelo' || style === 'pase' || style === 'conduccion')) {
      return spec.ballRadiusM;
    }
    return Math.max(spec.ballRadiusM, rawY);
  };

  const ballsOut: Record<string, EvaluatedBallState> = {};
  for (const ball of project.balls) {
    const sorted = [...(ball.keypoints || [])].sort((a, b) => a.timeSec - b.timeSec);
    if (sorted.length === 0) {
      ballsOut[ball.id] = {
        id: ball.id,
        x: ball.x,
        y: resolveGroundY(ball.y, 'suelo'),
        z: ball.z,
        speedMps: 0,
        spinRad: 0,
        inFlight: false,
      };
      continue;
    }

    if (t <= sorted[0].timeSec) {
      ballsOut[ball.id] = {
        id: ball.id,
        x: sorted[0].x,
        y: resolveGroundY(sorted[0].y, sorted[0].style),
        z: sorted[0].z,
        speedMps: 0,
        spinRad: 0,
        inFlight: false,
      };
      continue;
    }

    const lastKp = sorted[sorted.length - 1];
    let bx = lastKp.x;
    let by = resolveGroundY(lastKp.y, lastKp.style);
    let bz = lastKp.z;
    let totalSpin = 0;
    let speedMps = 0;
    let inFlight = false;
    const spinRadius = Math.max(0.04, spec.ballRadiusM);

    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const dxM = ((b.x - a.x) / 100) * spec.lengthM;
      const dzM = ((b.z - a.z) / 100) * spec.widthM;
      const distM = Math.hypot(dxM, dzM);
      const dtSeg = Math.max(0.05, b.timeSec - a.timeSec);

      if (t >= b.timeSec) {
        totalSpin += distM / spinRadius;
        continue;
      }

      if (t >= a.timeSec && t < b.timeSec) {
        const u = clamp01((t - a.timeSec) / dtSeg);
        // Parabolic curve for elevated passes / shots; linear with slight ease for ground passes
        const easeU = b.style === 'conduccion' ? smoothStep(u) : u;
        bx = a.x + (b.x - a.x) * easeU;
        bz = a.z + (b.z - a.z) * easeU;
        const baseYA = resolveGroundY(a.y, a.style);
        const baseYB = resolveGroundY(b.y, b.style);
        const linearY = baseYA + (baseYB - baseYA) * u;

        let arcHeight = 0;
        if (b.style === 'elevado') arcHeight = Math.min(6.2, Math.max(1.8, distM * 0.16));
        else if (b.style === 'remate') arcHeight = Math.min(3.1, Math.max(0.9, distM * 0.09));
        else if (b.style === 'pase') arcHeight = Math.min(1.1, distM * 0.035);

        const parabola = 4 * u * (1 - u) * arcHeight;
        by = linearY + parabola;
        speedMps = distM / dtSeg;
        totalSpin += (distM * u) / spinRadius;
        inFlight = arcHeight > 0.25;
        break;
      }
    }

    ballsOut[ball.id] = {
      id: ball.id,
      x: bx,
      y: by,
      z: bz,
      speedMps,
      spinRad: totalSpin,
      inFlight,
    };
  }

  return {
    timeSec: t,
    players: playersOut,
    balls: ballsOut,
  };
}

export interface PlayerProgrammedMetric {
  playerId: string;
  number: string;
  name: string;
  team: 'A' | 'B' | 'neutral';
  distanceM: number;
  avgSpeedKmh: number;
  peakSpeedKmh: number;
  activeSec: number;
  actionsCount: number;
}

export interface ProgrammedTacticalAnalytics {
  isProgrammedEstimate: true;
  totalDistanceTeamAM: number;
  totalDistanceTeamBM: number;
  programmedPasses: number;
  programmedShots: number;
  ballTravelMeters: number;
  occupationZones: {
    defensivePct: number;
    middlePct: number;
    offensivePct: number;
  };
  playerMetrics: PlayerProgrammedMetric[];
}

export function calculateProgrammedAnalytics(
  project: TacticalArenaProject
): ProgrammedTacticalAnalytics {
  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;
  const playerMetrics: PlayerProgrammedMetric[] = [];
  let totalA = 0;
  let totalB = 0;
  let defCount = 0;
  let midCount = 0;
  let offCount = 0;

  for (const p of project.players) {
    if (!p.visible) continue;
    if (p.x < 33.3) defCount++;
    else if (p.x < 66.6) midCount++;
    else offCount++;

    const sorted = [...(p.keypoints || [])].sort((a, b) => a.timeSec - b.timeSec);
    let distM = 0;
    let activeSec = 0;
    let peakMps = 0;

    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const dxM = ((b.x - a.x) / 100) * spec.lengthM;
      const dzM = ((b.z - a.z) / 100) * spec.widthM;
      const d = Math.hypot(dxM, dzM);
      const dt = Math.max(0.1, b.timeSec - a.timeSec);
      if (d > 0.15) {
        distM += d;
        activeSec += dt;
        const mps = d / dt;
        if (mps > peakMps) peakMps = mps;
      }
    }

    if (p.team === 'A') totalA += distM;
    if (p.team === 'B') totalB += distM;

    playerMetrics.push({
      playerId: p.id,
      number: p.number,
      name: p.name,
      team: p.team,
      distanceM: Math.round(distM * 10) / 10,
      avgSpeedKmh: activeSec > 0 ? Math.round(((distM / activeSec) * 3.6) * 10) / 10 : 0,
      peakSpeedKmh: Math.round((peakMps * 3.6) * 10) / 10,
      activeSec: Math.round(activeSec * 10) / 10,
      actionsCount: sorted.length,
    });
  }

  let passes = 0;
  let shots = 0;
  let ballTravelMeters = 0;

  for (const b of project.balls) {
    const sorted = [...(b.keypoints || [])].sort((a, c) => a.timeSec - c.timeSec);
    for (let i = 0; i < sorted.length - 1; i++) {
      const k1 = sorted[i];
      const k2 = sorted[i + 1];
      const dxM = ((k2.x - k1.x) / 100) * spec.lengthM;
      const dzM = ((k2.z - k1.z) / 100) * spec.widthM;
      const d = Math.hypot(dxM, dzM);
      if (d > 0.5) {
        ballTravelMeters += d;
        if (k2.style === 'remate') shots++;
        else if (k2.style === 'pase' || k2.style === 'elevado') passes++;
      }
    }
  }

  // Also factor drawn arrows/shots if ball keyframes weren't explicitly placed
  if (passes === 0 && shots === 0) {
    passes = project.strokes.filter((s) => s.kind === 'arrow').length;
    shots = project.strokes.filter((s) => s.kind === 'shot').length;
  }

  const totalPos = Math.max(1, defCount + midCount + offCount);

  return {
    isProgrammedEstimate: true,
    totalDistanceTeamAM: Math.round(totalA * 10) / 10,
    totalDistanceTeamBM: Math.round(totalB * 10) / 10,
    programmedPasses: passes,
    programmedShots: shots,
    ballTravelMeters: Math.round(ballTravelMeters * 10) / 10,
    occupationZones: {
      defensivePct: Math.round((defCount / totalPos) * 100),
      middlePct: Math.round((midCount / totalPos) * 100),
      offensivePct: Math.round((offCount / totalPos) * 100),
    },
    playerMetrics,
  };
}

export function buildTeamFromFormation(
  sportId: TacticalSportId,
  formationKey: string,
  team: 'A' | 'B'
): TacticalPlayer[] {
  const spec = SPORT_FIELD_SPECS[sportId] || SPORT_FIELD_SPECS.futbol;
  const fKeys = Object.keys(spec.formations);
  const template = spec.formations[formationKey] || spec.formations[fKeys[0]] || [];

  return template.map((slot, idx) => {
    const x = team === 'A' ? slot.x : 100 - slot.x;
    const z = team === 'A' ? slot.z : 100 - slot.z;
    const yawDeg = team === 'A' ? 90 : -90;
    return {
      id: `p_${team}_${idx}_${Date.now().toString(36)}`,
      name: `${slot.role} #${slot.number}`,
      number: slot.number,
      roleLabel: slot.role,
      lineGroup: slot.line,
      team,
      visible: true,
      x,
      z,
      yawDeg,
      heightScale: 1,
      keypoints: [
        {
          id: `kp_init_${team}_${idx}`,
          timeSec: 0,
          x,
          z,
          yawDeg,
          action: 'quieto',
        },
      ],
    };
  });
}

export function createEmptyTacticalProject(
  institutionId: string,
  clubName: string,
  crestInitials: string,
  accentColor: string,
  moduleOrigin: 'tactica' | 'abp_balon_parado' = 'tactica'
): TacticalArenaProject {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const env: StadiumEnvironmentType =
    moduleOrigin === 'abp_balon_parado' ? 'estadio_profesional' : 'cancha_entrenamiento';
  return {
    id: `arena_blank_${institutionId}_${moduleOrigin}`,
    title: moduleOrigin === 'abp_balon_parado' ? 'Nueva Pizarra ABP' : 'Nueva Pizarra Táctica',
    moduleOrigin,
    sportId: 'futbol',
    categoryName: '',
    areaName: moduleOrigin === 'abp_balon_parado' ? 'Balón Parado (ABP)' : 'Táctica',
    objective: '',
    description: '',
    durationMin: 15,
    intensity: 'Media',
    tags: [],
    coachNotes: '',
    coachingRules: '',
    progressions: '',
    dateISO: today,
    ownerName: '',
    institutionId,
    isFavorite: false,
    isTemplate: false,
    durationSec: 12,
    teams: {
      A: { name: 'Equipo Local', primaryColor: '#3B7DDD', secondaryColor: '#f8fafc', shortsColor: '#1e3a8a', socksColor: '#3B7DDD', gkColor: '#2E8B6D', visible: true },
      B: { name: 'Equipo Rival', primaryColor: '#C94040', secondaryColor: '#ffffff', shortsColor: '#7f1d1d', socksColor: '#C94040', gkColor: '#C68A32', visible: true },
    },
    players: [],
    balls: [],
    objects: [],
    zones: [],
    strokes: [],
    layers: {
      trajectories: true,
      zones: true,
      indications: true,
      markers: true,
      distances: false,
      influence: false,
      names: true,
    },
    stadium: {
      environment: env,
      lighting: 'dia',
      quality: 'alta',
      clubName: clubName || 'Club Deportivo',
      crestInitials: crestInitials || 'SP',
      stadiumName: `${clubName || 'SportPro'} Arena`,
      boardColor: '#0b0e14',
      accentColor: accentColor || '#C83246',
      showCrowd: true,
      showPerimeterAds: false,
      showScoreboard: false,
      showFloodlights: false,
    },
    savedCameras: [],
    createdAtISO: now,
    updatedAtISO: now,
  };
}

function sanitizeTacticalDocId(raw: string): string {
  return (raw || `tac_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 110);
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripUndefinedDeep) as unknown as T;
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

export function compressTacticalDataUrl(
  rawDataUrl: string,
  maxWidth = 960,
  quality = 0.82
): Promise<string> {
  if (!rawDataUrl || !rawDataUrl.startsWith('data:image/')) {
    return Promise.resolve(rawDataUrl);
  }
  if (typeof document === 'undefined' || rawDataUrl.length < 140_000) {
    return Promise.resolve(rawDataUrl);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function drawCanvasArrowHead(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  color: string
) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - size * Math.cos(angle - Math.PI / 6), y1 - size * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x1 - size * Math.cos(angle + Math.PI / 6), y1 - size * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Generates a crisp, sport-accurate 2D tactical diagram JPEG Data URL
 * directly from any TacticalArenaProject (pitch, lines, zones, trajectories,
 * strokes/arrows, cones/goals/objects, players with jersey colors & dorsals, balls).
 */
export function renderTacticalProjectThumbnailDataUrl(
  project: TacticalArenaProject,
  options?: { width?: number; height?: number }
): string {
  if (typeof document === 'undefined') return '';
  const W = options?.width ?? 960;
  const H = options?.height ?? 560;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;

  // 1. Stadium Backdrop
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.65);
  bgGrad.addColorStop(0, '#141c2c');
  bgGrad.addColorStop(1, '#070a10');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Compute centered field box preserving sport aspect ratio
  const padX = 36;
  const padY = 28;
  const availW = W - padX * 2;
  const availH = H - padY * 2;
  const targetRatio = spec.lengthM / Math.max(1, spec.widthM);
  let fW = availW;
  let fH = fW / targetRatio;
  if (fH > availH) {
    fH = availH;
    fW = fH * targetRatio;
  }
  const fX = (W - fW) / 2;
  const fY = (H - fH) / 2;

  const toX = (pctX: number) => fX + (pctX / 100) * fW;
  const toY = (pctZ: number) => fY + (pctZ / 100) * fH;

  // Field outer shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = spec.primaryFieldColor;
  ctx.fillRect(fX, fY, fW, fH);
  ctx.restore();

  // Clip to field
  ctx.save();
  ctx.beginPath();
  ctx.rect(fX, fY, fW, fH);
  ctx.clip();

  // Surface stripes or two-tone courts
  if (spec.surfaceType === 'grass') {
    const stripes = 14;
    const sw = fW / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? spec.primaryFieldColor : spec.secondaryFieldColor;
      ctx.fillRect(fX + i * sw, fY, sw + 0.6, fH);
    }
  } else if (spec.id === 'voley') {
    ctx.fillStyle = spec.secondaryFieldColor;
    ctx.fillRect(fX, fY, fW, fH);
    ctx.fillStyle = spec.primaryFieldColor;
    ctx.fillRect(fX + fW * 0.06, fY + fH * 0.06, fW * 0.88, fH * 0.88);
  } else {
    ctx.fillStyle = spec.primaryFieldColor;
    ctx.fillRect(fX, fY, fW, fH);
  }

  // Regulation Field Lines
  ctx.strokeStyle = spec.lineColor;
  ctx.fillStyle = spec.lineColor;
  ctx.lineWidth = Math.max(1.5, W * 0.0022);
  ctx.globalAlpha = 0.88;

  // Outer touchline
  ctx.strokeRect(toX(2), toY(3), fW * 0.96, fH * 0.94);
  // Halfway line
  ctx.beginPath();
  ctx.moveTo(toX(50), toY(3));
  ctx.lineTo(toX(50), toY(97));
  ctx.stroke();

  if (spec.id === 'futbol') {
    const centerR = (11 / 100) * Math.min(fW, fH);
    ctx.beginPath();
    ctx.arc(toX(50), toY(50), centerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(toX(50), toY(50), 3, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes
    ctx.strokeRect(toX(2), toY(22), fW * 0.16, fH * 0.56);
    ctx.strokeRect(toX(2), toY(37), fW * 0.055, fH * 0.26);
    ctx.strokeRect(toX(82), toY(22), fW * 0.16, fH * 0.56);
    ctx.strokeRect(toX(92.5), toY(37), fW * 0.055, fH * 0.26);
    ctx.beginPath();
    ctx.arc(toX(12.5), toY(50), 2.5, 0, Math.PI * 2);
    ctx.arc(toX(87.5), toY(50), 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.id === 'basquet') {
    ctx.fillStyle = 'rgba(29,78,216,0.38)';
    ctx.fillRect(toX(2), toY(34), fW * 0.19, fH * 0.32);
    ctx.fillRect(toX(79), toY(34), fW * 0.19, fH * 0.32);
    ctx.strokeRect(toX(2), toY(34), fW * 0.19, fH * 0.32);
    ctx.strokeRect(toX(79), toY(34), fW * 0.19, fH * 0.32);
    ctx.beginPath();
    ctx.arc(toX(50), toY(50), fH * 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(toX(7), toY(50), fH * 0.38, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(toX(93), toY(50), fH * 0.38, Math.PI * 0.58, Math.PI * 1.42);
    ctx.stroke();
  } else if (spec.id === 'futsal' || spec.id === 'handball' || spec.id === 'hockey') {
    ctx.beginPath();
    ctx.arc(toX(50), toY(50), fH * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(toX(2), toY(50), fW * 0.16, fH * 0.3, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(toX(98), toY(50), fW * 0.16, fH * 0.3, 0, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
  } else if (spec.id === 'voley') {
    ctx.beginPath();
    ctx.moveTo(toX(34), toY(6));
    ctx.lineTo(toX(34), toY(94));
    ctx.moveTo(toX(66), toY(6));
    ctx.lineTo(toX(66), toY(94));
    ctx.stroke();
  } else if (spec.id === 'rugby') {
    [22, 40, 60, 78].forEach((px) => {
      ctx.beginPath();
      if (px === 40 || px === 60) ctx.setLineDash([6, 6]);
      else ctx.setLineDash([]);
      ctx.moveTo(toX(px), toY(3));
      ctx.lineTo(toX(px), toY(97));
      ctx.stroke();
    });
    ctx.setLineDash([]);
  } else if (spec.id === 'tenis') {
    ctx.strokeRect(toX(2), toY(14), fW * 0.96, fH * 0.72);
    ctx.strokeRect(toX(24), toY(14), fW * 0.52, fH * 0.72);
    ctx.beginPath();
    ctx.moveTo(toX(24), toY(50));
    ctx.lineTo(toX(76), toY(50));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 3. Tactical Zones
  if (project.layers?.zones !== false) {
    for (const z of project.zones || []) {
      if (!z.visible || z.points.length < 2) continue;
      const p0 = z.points[0];
      const p1 = z.points[1];
      ctx.save();
      ctx.fillStyle = z.color || '#C83246';
      ctx.strokeStyle = z.color || '#C83246';
      ctx.lineWidth = 2;
      if (z.kind === 'circle') {
        const cx = toX(p0.x);
        const cy = toY(p0.z);
        const r = Math.max(10, Math.hypot(toX(p1.x) - cx, toY(p1.z) - cy));
        ctx.globalAlpha = Math.max(0.15, Math.min(0.45, z.opacity ?? 0.25));
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
      } else {
        const rx = Math.min(toX(p0.x), toX(p1.x));
        const ry = Math.min(toY(p0.z), toY(p1.z));
        const rw = Math.abs(toX(p1.x) - toX(p0.x));
        const rh = Math.abs(toY(p1.z) - toY(p0.z));
        ctx.globalAlpha = Math.max(0.15, Math.min(0.45, z.opacity ?? 0.25));
        ctx.fillRect(rx, ry, rw, rh);
        ctx.globalAlpha = 0.85;
        ctx.strokeRect(rx, ry, rw, rh);
      }
      ctx.restore();
    }
  }

  // 4. Trajectories
  if (project.layers?.trajectories !== false) {
    for (const pl of project.players || []) {
      if (!pl.visible || (pl.keypoints?.length || 0) < 2) continue;
      if (pl.team === 'A' && project.teams?.A?.visible === false) continue;
      if (pl.team === 'B' && project.teams?.B?.visible === false) continue;
      const pts = [...pl.keypoints].sort((a, b) => a.timeSec - b.timeSec);
      const col = pl.team === 'A' ? '#60a5fa' : pl.team === 'B' ? '#f87171' : '#fbbf24';
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      pts.forEach((k, idx) => {
        if (idx === 0) ctx.moveTo(toX(k.x), toY(k.z));
        else ctx.lineTo(toX(k.x), toY(k.z));
      });
      ctx.stroke();
      ctx.setLineDash([]);
      const prev = pts[pts.length - 2];
      const last = pts[pts.length - 1];
      if (Math.hypot(last.x - prev.x, last.z - prev.z) > 0.5) {
        drawCanvasArrowHead(ctx, toX(prev.x), toY(prev.z), toX(last.x), toY(last.z), 9, col);
      }
      ctx.restore();
    }
    for (const b of project.balls || []) {
      if (!b.visible || (b.keypoints?.length || 0) < 2) continue;
      const pts = [...b.keypoints].sort((a, c) => a.timeSec - c.timeSec);
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      pts.forEach((k, idx) => {
        if (idx === 0) ctx.moveTo(toX(k.x), toY(k.z));
        else ctx.lineTo(toX(k.x), toY(k.z));
      });
      ctx.stroke();
      const prev = pts[pts.length - 2];
      const last = pts[pts.length - 1];
      if (Math.hypot(last.x - prev.x, last.z - prev.z) > 0.5) {
        drawCanvasArrowHead(ctx, toX(prev.x), toY(prev.z), toX(last.x), toY(last.z), 9, '#ffffff');
      }
      ctx.restore();
    }
  }

  // 5. Strokes & Drawings
  if (project.layers?.indications !== false) {
    for (const st of project.strokes || []) {
      if (!st.visible || !st.points || st.points.length === 0) continue;
      const col = st.color || '#ffffff';
      if (st.kind === 'text') {
        ctx.save();
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = '#090d16';
        const txt = st.text || 'Nota';
        const m = ctx.measureText(txt);
        const tx = toX(st.points[0].x);
        const ty = toY(st.points[0].z);
        ctx.fillRect(tx - 4, ty - 13, m.width + 8, 18);
        ctx.fillStyle = col;
        ctx.fillText(txt, tx, ty);
        ctx.restore();
        continue;
      }
      if (st.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = st.kind === 'shot' ? 3.5 : 2.5;
      if (st.kind === 'dashed') ctx.setLineDash([7, 5]);
      ctx.beginPath();
      st.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(toX(pt.x), toY(pt.z));
        else ctx.lineTo(toX(pt.x), toY(pt.z));
      });
      ctx.stroke();
      ctx.setLineDash([]);
      if (st.kind !== 'line' && st.kind !== 'freehand') {
        const p0 = st.points[st.points.length - 2];
        const p1 = st.points[st.points.length - 1];
        drawCanvasArrowHead(ctx, toX(p0.x), toY(p0.z), toX(p1.x), toY(p1.z), 10, col);
      }
      ctx.restore();
    }
  }

  // 6. Field Equipment Objects (Cones, Goals, Hurdles, Dummies, Barriers)
  for (const obj of project.objects || []) {
    if (!obj.visible) continue;
    const ox = toX(obj.x);
    const oy = toY(obj.z);
    const col = obj.color || '#f97316';
    ctx.save();
    if (obj.kind === 'porteria' || obj.kind === 'miniporteria') {
      const gw = obj.kind === 'porteria' ? 14 : 10;
      const gh = obj.kind === 'porteria' ? 34 : 24;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(ox - gw / 2, oy - gh / 2, gw, gh);
      ctx.strokeRect(ox - gw / 2, oy - gh / 2, gw, gh);
    } else if (obj.kind === 'cono') {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 8);
      ctx.lineTo(ox + 7, oy + 6);
      ctx.lineTo(ox - 7, oy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (obj.kind === 'barrera' || obj.kind === 'dummy' || obj.kind === 'maniqui') {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.fillRect(ox - 7, oy - 11, 14, 22);
      ctx.strokeRect(ox - 7, oy - 11, 14, 22);
    } else {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(ox - 10, oy - 6, 20, 12, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Players
  for (const pl of project.players || []) {
    const teamVis =
      pl.team === 'A'
        ? project.teams?.A?.visible !== false
        : pl.team === 'B'
        ? project.teams?.B?.visible !== false
        : true;
    if (!pl.visible || !teamVis) continue;
    const px = toX(pl.x);
    const py = toY(pl.z);
    const uniform = pl.team === 'B' ? project.teams?.B : project.teams?.A;
    const fill =
      pl.colorOverride ||
      (pl.team === 'neutral'
        ? '#C68A32'
        : pl.lineGroup === 'Arquero'
        ? uniform?.gkColor || '#2E8B6D'
        : uniform?.primaryColor || (pl.team === 'B' ? '#C94040' : '#3B7DDD'));

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(pl.number || ''), px, py + 0.5);

    if (project.layers?.names && pl.name) {
      ctx.font = '600 9px sans-serif';
      const nw = Math.min(82, ctx.measureText(pl.name).width + 8);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.84)';
      ctx.fillRect(px - nw / 2, py + 15, nw, 12);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(pl.name.slice(0, 12), px, py + 21.5);
    }
    ctx.restore();
  }

  // 8. Balls
  for (const b of project.balls || []) {
    if (!b.visible) continue;
    const bx = toX(b.x);
    const by = toY(b.z);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 5;
    ctx.fillStyle = b.color || '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // end field clip

  // Field border
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(fX, fY, fW, fH);

  try {
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return '';
  }
}

export function renderQuickPitchSketchThumbnailDataUrl(
  markers: Array<{ x: number; y: number; kind: 'home' | 'away' | 'ball' | 'zone'; label: string }>,
  title = 'Pizarra Táctica'
): string {
  const synthProject: TacticalArenaProject = {
    id: 'sketch_preview',
    title,
    moduleOrigin: 'tactica',
    sportId: 'futbol',
    objective: title,
    description: '',
    durationMin: 15,
    intensity: 'Media',
    tags: [],
    coachNotes: '',
    coachingRules: '',
    progressions: '',
    dateISO: new Date().toISOString().slice(0, 10),
    ownerName: '',
    institutionId: '',
    durationSec: 10,
    teams: {
      A: { name: 'Equipo Propio', primaryColor: '#3B7DDD', secondaryColor: '#fff', shortsColor: '#1e3a8a', socksColor: '#3B7DDD', gkColor: '#2E8B6D', visible: true },
      B: { name: 'Rival', primaryColor: '#C94040', secondaryColor: '#fff', shortsColor: '#7f1d1d', socksColor: '#C94040', gkColor: '#C68A32', visible: true },
    },
    players: markers
      .filter((m) => m.kind === 'home' || m.kind === 'away')
      .map((m, i) => ({
        id: `m_${i}`,
        name: m.label,
        number: m.label.slice(0, 3),
        roleLabel: '',
        lineGroup: 'Mediocampistas',
        team: m.kind === 'home' ? 'A' : 'B',
        visible: true,
        x: m.x,
        z: m.y,
        yawDeg: 0,
        keypoints: [],
      })),
    balls: markers
      .filter((m) => m.kind === 'ball')
      .map((m, i) => ({
        id: `b_${i}`,
        label: 'Balón',
        x: m.x,
        y: 0.115,
        z: m.y,
        color: '#ffffff',
        visible: true,
        keypoints: [],
      })),
    objects: [],
    zones: markers
      .filter((m) => m.kind === 'zone')
      .map((m, i) => ({
        id: `z_${i}`,
        kind: 'circle',
        label: m.label,
        color: '#fbbf24',
        opacity: 0.28,
        points: [
          { x: m.x, z: m.y },
          { x: Math.min(96, m.x + 8), z: m.y },
        ],
        visible: true,
      })),
    strokes: [],
    layers: {
      trajectories: true,
      zones: true,
      indications: true,
      markers: true,
      distances: false,
      influence: false,
      names: true,
    },
    stadium: {
      environment: 'cancha_entrenamiento',
      lighting: 'dia',
      quality: 'alta',
      clubName: '',
      crestInitials: 'SP',
      stadiumName: 'Pizarra',
      boardColor: '#0b0e14',
      accentColor: '#C83246',
      showCrowd: false,
      showPerimeterAds: false,
      showScoreboard: false,
      showFloodlights: false,
    },
    savedCameras: [],
    createdAtISO: '',
    updatedAtISO: '',
  };
  return renderTacticalProjectThumbnailDataUrl(synthProject);
}

export function buildTacticalStepsFromProject(project: TacticalArenaProject): string[] {
  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;
  const steps: string[] = [];
  const visA = project.players.filter((p) => p.visible && p.team === 'A').length;
  const visB = project.players.filter((p) => p.visible && p.team === 'B').length;
  const visN = project.players.filter((p) => p.visible && p.team === 'neutral').length;

  steps.push(
    `Organizar el espacio en cancha de ${spec.label} (${spec.lengthM}x${spec.widthM}m) con ${visA} jug. de ${project.teams?.A?.name || 'Equipo Local'} vs ${visB} jug. de ${project.teams?.B?.name || 'Equipo Rival'}${visN > 0 ? ` + ${visN} comodín(es)` : ''}.`
  );

  if (project.description?.trim()) {
    const split = project.description
      .split(/\n+|\.\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 6);
    split.slice(0, 4).forEach((s) => steps.push(s));
  }

  const movingPlayers = project.players.filter((p) => (p.keypoints?.length || 0) >= 2);
  if (movingPlayers.length > 0) {
    const summaryMoves = movingPlayers
      .slice(0, 4)
      .map((p) => {
        const acts = Array.from(new Set(p.keypoints.map((k) => k.action).filter((a) => a && a !== 'quieto')));
        return `#${p.number} (${p.name}${acts.length ? `: ${acts.join(' → ')}` : ''})`;
      })
      .join(', ');
    steps.push(`Ejecutar desmarques y desplazamientos programados (${project.durationSec}s): ${summaryMoves}.`);
  }

  const ballMoves = project.balls.filter((b) => (b.keypoints?.length || 0) >= 2);
  if (ballMoves.length > 0) {
    const styles = Array.from(
      new Set(ballMoves.flatMap((b) => b.keypoints.map((k) => k.style)).filter(Boolean))
    );
    steps.push(
      `Circulación de balón según trazado en pizarra (${ballMoves[0].keypoints.length} hitos: ${styles.join(', ')}).`
    );
  }

  if (project.stages && project.stages.length > 1) {
    const ordered = [...project.stages].sort((a, b) => a.order - b.order);
    ordered.forEach((st, idx) => {
      steps.push(
        `Etapa ${idx + 1} (${st.name} · ${st.durationSec}s): ${st.objective || st.description || 'Desarrollo táctico secuencial.'}`
      );
    });
  }

  if (project.progressions?.trim()) {
    steps.push(`Progresión: ${project.progressions.trim()}`);
  }

  return steps.slice(0, 10);
}

export function getSeededTacticalProjects(
  _institutionId: string,
  _clubName: string,
  _crestInitials: string,
  _accentColor: string,
  _moduleOrigin: 'tactica' | 'abp_balon_parado' = 'tactica'
): TacticalArenaProject[] {
  return [];
}

export function loadTacticalArenaProjects(
  institutionId: string,
  _clubName: string,
  _crestInitials: string,
  _accentColor: string,
  _moduleOrigin: 'tactica' | 'abp_balon_parado' = 'tactica'
): TacticalArenaProject[] {
  const key = `sportpro_tactical_arena_v2_${institutionId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as TacticalArenaProject[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // fallback limpio
  }
  return [];
}

export function saveTacticalArenaProjects(
  institutionId: string,
  projects: TacticalArenaProject[]
): void {
  const key = `sportpro_tactical_arena_v2_${institutionId}`;
  try {
    setCloudLocalItem(key, JSON.stringify(projects));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-tactical-arena-updated'));
    }
  } catch {
    // ignore quota
  }
}

export function upsertTacticalArenaProject(
  institutionId: string,
  project: TacticalArenaProject
): TacticalArenaProject[] {
  const existing = loadTacticalArenaProjects(
    institutionId,
    project.stadium.clubName,
    project.stadium.crestInitials,
    project.stadium.accentColor,
    project.moduleOrigin
  );
  const updatedProj: TacticalArenaProject = {
    ...project,
    institutionId,
    updatedAtISO: new Date().toISOString(),
  };
  const idx = existing.findIndex((p) => p.id === project.id);
  const next = idx >= 0 ? existing.map((p, i) => (i === idx ? updatedProj : p)) : [updatedProj, ...existing];
  saveTacticalArenaProjects(institutionId, next);
  return next;
}

export function deleteTacticalArenaProject(
  institutionId: string,
  projectId: string
): TacticalArenaProject[] {
  const key = `sportpro_tactical_arena_v2_${institutionId}`;
  try {
    const raw = localStorage.getItem(key);
    const list: TacticalArenaProject[] = raw ? JSON.parse(raw) : [];
    const next = list.filter((p) => p.id !== projectId);
    saveTacticalArenaProjects(institutionId, next);
    return next;
  } catch {
    return [];
  }
}

export async function syncTacticalArenaProjectToFirestore(
  institutionId: string,
  project: TacticalArenaProject
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !institutionId || !project?.id) return;

  const cleanId = sanitizeTacticalDocId(`tac_${project.id}`);
  const docPath = `institutions/${institutionId}/dynamic_module_records/${cleanId}`;
  const ref = doc(db, 'institutions', institutionId, 'dynamic_module_records', cleanId);

  try {
    let compactThumb = project.thumbnailDataUrl || '';
    if (compactThumb.startsWith('data:image/') && compactThumb.length > 160_000) {
      compactThumb = await compressTacticalDataUrl(compactThumb, 880, 0.78);
    }
    const cleanProject: TacticalArenaProject = stripUndefinedDeep({
      ...project,
      institutionId,
      thumbnailDataUrl:
        compactThumb && compactThumb.length < 220_000 ? compactThumb : undefined,
    });
    const projectJson = JSON.stringify(cleanProject).slice(0, 880_000);
    const dataMap = {
      projectId: cleanProject.id,
      title: (cleanProject.title || 'Pizarra Táctica').slice(0, 180),
      sportId: cleanProject.sportId,
      moduleOrigin: cleanProject.moduleOrigin,
      updatedAtISO: cleanProject.updatedAtISO || new Date().toISOString(),
      projectJson,
    };
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        category: cleanProject.moduleOrigin || 'tactica',
        subcategory: cleanProject.sportId || 'futbol',
        ownerName: fbUser.displayName || cleanProject.ownerName || fbUser.email || 'Staff',
        data: dataMap,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId,
        moduleId: 'tactical_arena_project',
        category: cleanProject.moduleOrigin || 'tactica',
        subcategory: cleanProject.sportId || 'futbol',
        ownerUid: fbUser.uid,
        ownerName: fbUser.displayName || cleanProject.ownerName || fbUser.email || 'Staff',
        data: dataMap,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export async function loadTacticalArenaProjectsFromFirestore(
  institutionId: string
): Promise<TacticalArenaProject[]> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !institutionId) return [];
  const colPath = `institutions/${institutionId}/dynamic_module_records`;
  try {
    const q = query(
      collection(db, 'institutions', institutionId, 'dynamic_module_records'),
      where('moduleId', '==', 'tactical_arena_project'),
      limit(100)
    );
    const snap = await getDocs(q);
    const out: TacticalArenaProject[] = [];
    snap.forEach((docSnap) => {
      const raw = docSnap.data() as { data?: { projectJson?: string } };
      const json = raw?.data?.projectJson;
      if (!json) return;
      try {
        const parsed = JSON.parse(json) as TacticalArenaProject;
        if (parsed && parsed.id && Array.isArray(parsed.players)) {
          out.push(parsed);
        }
      } catch {
        // skip malformed
      }
    });
    return out;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function deleteTacticalArenaProjectFromFirestore(
  institutionId: string,
  projectId: string
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !institutionId || !projectId) return;
  const cleanId = sanitizeTacticalDocId(`tac_${projectId}`);
  const docPath = `institutions/${institutionId}/dynamic_module_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'dynamic_module_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

export function mergeTacticalProjectsByRecency(
  primary: TacticalArenaProject[],
  secondary: TacticalArenaProject[]
): TacticalArenaProject[] {
  const map = new Map<string, TacticalArenaProject>();
  for (const p of [...primary, ...secondary]) {
    if (!p?.id) continue;
    const prev = map.get(p.id);
    if (!prev) {
      map.set(p.id, p);
      continue;
    }
    const prevTs = Date.parse(prev.updatedAtISO || prev.createdAtISO || '') || 0;
    const nextTs = Date.parse(p.updatedAtISO || p.createdAtISO || '') || 0;
    const winner = nextTs >= prevTs ? p : prev;
    const loser = nextTs >= prevTs ? prev : p;
    map.set(p.id, {
      ...winner,
      thumbnailDataUrl: winner.thumbnailDataUrl || loser.thumbnailDataUrl,
    });
  }
  return Array.from(map.values()).sort(
    (a, b) =>
      (Date.parse(b.updatedAtISO || b.createdAtISO || '') || 0) -
      (Date.parse(a.updatedAtISO || a.createdAtISO || '') || 0)
  );
}

export interface CuadernoDtTacticalSketch {
  id: string;
  title: string;
  category: string;
  content: string;
  dateISO: string;
  author: string;
  tags: string[];
  pitchMarkers: Array<{ x: number; y: number; kind: 'home' | 'away' | 'ball' | 'zone'; label: string }>;
  thumbnailDataUrl: string;
}

export function loadCuadernoDtTacticalSketches(institutionId: string): CuadernoDtTacticalSketch[] {
  const key = `sportpro_cuaderno_dt_v2_${institutionId}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as {
      notes?: Array<{
        id: string;
        title?: string;
        category?: string;
        content?: string;
        dateISO?: string;
        author?: string;
        tags?: string[];
        pitchMarkers?: Array<{ x: number; y: number; kind: 'home' | 'away' | 'ball' | 'zone'; label: string }>;
      }>;
    };
    const notes = Array.isArray(parsed?.notes) ? parsed.notes : [];
    return notes
      .filter((n) => Array.isArray(n.pitchMarkers) && n.pitchMarkers.length > 0)
      .map((n) => ({
        id: n.id,
        title: n.title || 'Boceto Táctico de Cuaderno DT',
        category: n.category || 'Táctica',
        content: n.content || '',
        dateISO: n.dateISO || new Date().toISOString().slice(0, 10),
        author: n.author || 'Cuerpo Técnico',
        tags: Array.isArray(n.tags) ? n.tags : ['#Táctica', '#Pizarra'],
        pitchMarkers: n.pitchMarkers || [],
        thumbnailDataUrl: renderQuickPitchSketchThumbnailDataUrl(
          n.pitchMarkers || [],
          n.title || 'Boceto Táctico'
        ),
      }));
  } catch {
    return [];
  }
}

export function convertArenaProjectToExerciseItem(
  project: TacticalArenaProject,
  thumbnailDataUrl?: string
): ExerciseCatalogItem {
  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;
  const equipmentNames = Array.from(
    new Set(
      (project.objects || []).map((o) => {
        if (o.kind === 'cono') return 'Conos';
        if (o.kind === 'valla') return 'Vallas';
        if (o.kind === 'escalera') return 'Escalera de coordinación';
        if (o.kind === 'aro') return 'Aros de coordinación';
        if (o.kind === 'pica') return 'Picas / Estacas';
        if (o.kind === 'dummy' || o.kind === 'maniqui') return 'Dummies / Maniquíes';
        if (o.kind === 'barrera') return 'Barrera ABP';
        if (o.kind === 'porteria' || o.kind === 'miniporteria') return 'Porterías / Mini-arcos';
        return 'Material táctico';
      })
    )
  );
  const equipmentStr =
    equipmentNames.length > 0
      ? `${equipmentNames.join(', ')}, Campo ${spec.label}`
      : `Campo ${spec.label} + Balón`;

  const visA = (project.players || []).filter((p) => p.visible && p.team === 'A').length;
  const visB = (project.players || []).filter((p) => p.visible && p.team === 'B').length;
  const visTotal = (project.players || []).filter((p) => p.visible).length;
  const visBalls = (project.balls || []).filter((b) => b.visible).length;
  const durationMin = Math.max(1, project.durationMin || 15);
  const rpe =
    project.intensity === 'Máxima'
      ? 9
      : project.intensity === 'Alta'
      ? 8
      : project.intensity === 'Baja'
      ? 5
      : 6;
  const difficulty =
    project.intensity === 'Máxima' || project.intensity === 'Alta'
      ? 'Avanzado'
      : project.intensity === 'Baja'
      ? 'Inicial'
      : 'Intermedio';
  const blockType =
    project.moduleOrigin === 'abp_balon_parado' ? 'ABP / Balón Parado' : 'Técnico-Táctico';

  const resolvedThumb =
    thumbnailDataUrl ||
    project.thumbnailDataUrl ||
    renderTacticalProjectThumbnailDataUrl(project) ||
    undefined;

  const teamSummary = `${project.teams?.A?.name || 'Equipo Local'} (${visA} jug.) vs ${project.teams?.B?.name || 'Equipo Rival'} (${visB} jug.)`;
  const richDescription = [
    project.description?.trim(),
    project.objective?.trim() ? `Objetivo táctico: ${project.objective.trim()}.` : '',
    `Estructura en cancha de ${spec.label}: ${teamSummary}, ${project.objects?.length || 0} elementos de campo y ${visBalls || 1} balón(es).`,
  ]
    .filter(Boolean)
    .join(' ');

  const steps = buildTacticalStepsFromProject(project);
  const progVariants = project.progressions
    ? project.progressions
        .split(/\n|;/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const now = new Date().toISOString();
  const id = project.linkedExerciseId || `ex_tac_${project.id}`;
  return normalizeExerciseItem({
    id,
    code: `TAC-${project.sportId.slice(0, 3).toUpperCase()}-${project.id.slice(-4).toUpperCase()}`,
    name: project.title || `Ejercicio Táctico ${spec.label}`,
    nameEn: project.title || `Tactical Drill ${spec.label}`,
    blockType,
    discipline: spec.label,
    category: project.categoryName || blockType,
    muscleGroup: 'Táctico / Toma de Decisiones',
    primaryMuscles: ['Tren Inferior', 'Core'],
    secondaryMuscles: ['Cardiorrespiratorio'],
    primaryObjective: project.objective?.trim() || 'Principios técnico-tácticos colectivos',
    secondaryObjectives: ['Toma de decisiones', 'Coordinación colectiva'],
    objectives: [
      project.objective?.trim() || 'Principios técnico-tácticos colectivos',
      'Toma de decisiones',
    ],
    difficulty,
    level: difficulty,
    exerciseType: 'Técnico-Táctico',
    movementPattern: 'Técnico-Táctico Específico',
    laterality: 'Mixto',
    isBodyweight: false,
    tags: Array.from(
      new Set([
        ...(project.tags || []),
        'Pizarra Táctica',
        project.moduleOrigin === 'abp_balon_parado' ? 'ABP' : 'Táctica',
        spec.label,
      ])
    ),
    targetMetric: `${durationMin} min · ${visA}v${visB} (${project.durationSec}s sim)`,
    defaultDurationMin: durationMin,
    defaultRpe: rpe,
    prRecord: `${visTotal} jugadores · ${visBalls || 1} balón(es)`,
    progressionLabel: project.progressions?.trim() || 'Progresión táctica en campo',
    variants:
      progVariants.length > 0
        ? progVariants
        : ['Limitar toques por jugador', 'Aumentar presión tras pérdida'],
    equipment: equipmentStr,
    instructions: richDescription,
    description: richDescription,
    initialPosition: `Disposición en campo de ${spec.label} (${spec.lengthM}x${spec.widthM}m): ${teamSummary}, con ${equipmentStr}.`,
    stepByStep: steps,
    breathing: 'Respiración rítmica adaptada a esfuerzos intermitentes de alta intensidad.',
    commonErrors: [
      'Pérdida de distancias entre líneas o falta de amplitud',
      'Pase sin orientación corporal previa ni lectura del tercer hombre',
    ],
    technicalRecommendations:
      project.coachNotes?.trim() ||
      'Mantener perfiles orientados, comunicación constante y ritmo alto de circulación.',
    precautions:
      project.coachingRules?.trim() ||
      'Respetar densidad trabajo/pausa para sostener calidad técnica y prevenir sobrecarga.',
    recommendedParams: {
      sets: 3,
      reps: `${durationMin} min`,
      load: `${visA}v${visB}`,
      time: `${durationMin} min`,
      distance: `${spec.lengthM}x${spec.widthM}m`,
      rest: '90 s',
      intensity: project.intensity || 'Media',
      rpe,
      rir: 2,
      tempo: `${project.durationSec || 12}s / jugada`,
      frequency: '2-3x / semana',
    },
    imageUrl: resolvedThumb,
    sportId: project.sportId,
    categoryId: project.categoryId,
    areaId: project.areaId,
    categoryBindings:
      project.sportId || project.categoryId || project.areaId
        ? [
            {
              sportId: project.sportId || '',
              categoryId: project.categoryId || '',
              areaId: project.areaId,
            },
          ]
        : undefined,
    scope: 'institutional',
    status: 'publicado',
    ownerName: project.ownerName || 'Cuerpo Técnico DT',
    institutionId: project.institutionId,
    isCustom: true,
    createdAtISO: project.createdAtISO || now,
    updatedAtISO: now,
    progressionHistory: [{ sem: 'S1', val: 85 }],
  });
}

export function saveArenaProjectToSharedExercises(
  institutionId: string,
  project: TacticalArenaProject,
  thumbnailDataUrl?: string
): ExerciseCatalogItem {
  const existing = loadSharedExercises(institutionId);
  const effectiveThumb =
    thumbnailDataUrl ||
    project.thumbnailDataUrl ||
    renderTacticalProjectThumbnailDataUrl(project) ||
    undefined;
  const item = convertArenaProjectToExerciseItem(project, effectiveThumb);
  const idx = existing.findIndex((e) => e.id === item.id);
  const next = idx >= 0 ? existing.map((e, i) => (i === idx ? item : e)) : [item, ...existing];
  saveSharedExercises(institutionId, next);
  try {
    setCloudLocalItem(
      `sportpro_exercise_board_${item.id}`,
      JSON.stringify({ ...project, thumbnailDataUrl: effectiveThumb, linkedExerciseId: item.id })
    );
  } catch {
    // ignore
  }
  return item;
}

export function convertExerciseItemToArenaProject(
  exercise: ExerciseCatalogItem,
  institutionId: string,
  clubName: string,
  crestInitials: string,
  accentColor: string
): TacticalArenaProject {
  // Check if this exercise was originally saved from Tactical Arena
  try {
    const savedRaw = localStorage.getItem(`sportpro_exercise_board_${exercise.id}`);
    if (savedRaw) {
      const parsed = JSON.parse(savedRaw) as TacticalArenaProject;
      return {
        ...parsed,
        id: `arena_clone_${exercise.id}_${Date.now().toString(36)}`,
        linkedExerciseId: exercise.id,
        updatedAtISO: new Date().toISOString(),
      };
    }
  } catch {
    // build fresh
  }

  const sportId = inferSportIdFromDiscipline(exercise.discipline);
  const spec = SPORT_FIELD_SPECS[sportId];
  const fKey = Object.keys(spec.formations)[0];
  const now = new Date().toISOString();

  return {
    id: `arena_ex_${exercise.id}_${Date.now().toString(36)}`,
    title: exercise.name,
    moduleOrigin: exercise.blockType === 'ABP / Balón Parado' ? 'abp_balon_parado' : 'tactica',
    sportId,
    categoryId: exercise.categoryId,
    categoryName: exercise.category || 'Primera División',
    areaId: exercise.areaId,
    objective: exercise.primaryObjective || exercise.targetMetric || 'Desarrollo técnico-táctico de la tarea',
    description: exercise.instructions || exercise.description || '',
    durationMin: exercise.defaultDurationMin || 15,
    intensity: exercise.defaultRpe >= 8 ? 'Alta' : 'Media',
    tags: exercise.tags || [exercise.blockType],
    coachNotes: exercise.technicalRecommendations || '',
    coachingRules: exercise.precautions || '',
    progressions: exercise.progressionLabel || '',
    dateISO: now.slice(0, 10),
    ownerName: exercise.ownerName || 'Cuerpo Técnico DT',
    institutionId,
    linkedExerciseId: exercise.id,
    durationSec: 12,
    teams: {
      A: { name: 'Equipo A', primaryColor: '#3B7DDD', secondaryColor: '#f8fafc', shortsColor: '#1e3a8a', socksColor: '#3B7DDD', gkColor: '#2E8B6D', visible: true },
      B: { name: 'Equipo B', primaryColor: '#C94040', secondaryColor: '#fef2f2', shortsColor: '#7f1d1d', socksColor: '#C94040', gkColor: '#C68A32', visible: true },
    },
    players: [
      ...buildTeamFromFormation(sportId, fKey, 'A'),
      ...buildTeamFromFormation(sportId, fKey, 'B').slice(0, Math.min(5, spec.defaultTeamSize)),
    ],
    balls: [
      {
        id: 'ball_ex',
        label: 'Balón Principal',
        x: 45,
        y: spec.ballRadiusM,
        z: 50,
        color: '#ffffff',
        visible: true,
        keypoints: [
          { id: 'k1', timeSec: 0, x: 45, y: spec.ballRadiusM, z: 50, style: 'suelo' },
          { id: 'k2', timeSec: 4, x: 64, y: spec.ballRadiusM, z: 36, style: 'pase' },
        ],
      },
    ],
    objects: [
      { id: 'ex_c1', kind: 'cono', label: 'Cono 1', x: 35, z: 25, rotationDeg: 0, scale: 1, color: '#C96846', visible: true },
      { id: 'ex_c2', kind: 'cono', label: 'Cono 2', x: 35, z: 75, rotationDeg: 0, scale: 1, color: '#C96846', visible: true },
    ],
    zones: [],
    strokes: [],
    layers: {
      trajectories: true,
      zones: true,
      indications: true,
      markers: true,
      distances: false,
      influence: false,
      names: true,
    },
    stadium: {
      environment: spec.defaultEnvironment,
      lighting: 'noche',
      quality: 'alta',
      clubName,
      crestInitials,
      stadiumName: `${clubName} Tactical Arena`,
      boardColor: '#0b0e14',
      accentColor,
      showCrowd: true,
      showPerimeterAds: true,
      showScoreboard: true,
      showFloodlights: true,
    },
    savedCameras: [],
    createdAtISO: now,
    updatedAtISO: now,
  };
}

export function exportProjectToJsonFile(project: TacticalArenaProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.title.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.sportpro3d.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadCanvasImage(
  dataUrl: string,
  baseName: string,
  format: 'png' | 'jpg'
): void {
  if (!dataUrl) return;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${baseName.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function exportArenaToPdf(
  project: TacticalArenaProject,
  snapshotDataUrl: string | null,
  analytics: ProgrammedTacticalAnalytics
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;

  doc.setFillColor(11, 14, 20);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setTextColor(255, 41, 75);
  doc.setFontSize(10);
  doc.text('SPORTPRO TACTICAL ARENA · DOSSIER TÁCTICO 2D/3D', 14, 10);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(project.title, 14, 19);

  doc.setTextColor(40, 40, 40);
  doc.setFontSize(9.5);
  let y = 33;
  doc.text(
    `Deporte: ${spec.label}  |  Categoría: ${project.categoryName || 'General'}  |  Duración: ${project.durationMin} min  |  Intensidad: ${project.intensity}  |  Fecha: ${project.dateISO}`,
    14,
    y
  );
  y += 6;
  const objLines = doc.splitTextToSize(`Objetivo: ${project.objective}`, 150);
  doc.text(objLines, 14, y);
  y += objLines.length * 4.5 + 3;

  if (snapshotDataUrl) {
    try {
      doc.addImage(snapshotDataUrl, 'PNG', 14, y, 148, 86);
    } catch {
      // ignore image error
    }
  }

  doc.setFontSize(10);
  doc.text('Indicaciones & Consignas DT', 168, y + 4);
  doc.setFontSize(8.5);
  const notesLines = doc.splitTextToSize(
    `Descripción: ${project.description || '-'}\n\nConsignas: ${project.coachNotes || '-'}\n\nReglas: ${project.coachingRules || '-'}\n\nProgresiones: ${project.progressions || '-'}`,
    115
  );
  doc.text(notesLines, 168, y + 10);

  const summaryY = y + 92;
  doc.setFontSize(8.5);
  doc.text(
    `Datos Programados de Simulación: Equipo A ${analytics.totalDistanceTeamAM} m | Equipo B ${analytics.totalDistanceTeamBM} m | Pases prog.: ${analytics.programmedPasses} | Remates prog.: ${analytics.programmedShots} | Recorrido balón: ${analytics.ballTravelMeters} m`,
    14,
    summaryY
  );

  autoTable(doc, {
    startY: summaryY + 5,
    head: [['#', 'Jugador', 'Equipo', 'Dist. Prog. (m)', 'Vel. Media (km/h)', 'Pico (km/h)', 'Hitos']],
    body: analytics.playerMetrics.slice(0, 14).map((m) => [
      m.number,
      m.name,
      m.team,
      `${m.distanceM}`,
      `${m.avgSpeedKmh}`,
      `${m.peakSpeedKmh}`,
      `${m.actionsCount}`,
    ]),
    styles: { fontSize: 7.5 },
    headStyles: { fillColor: [255, 41, 75] },
  });

  if (project.stages && project.stages.length > 1) {
    const orderedStages = [...project.stages].sort((a, b) => a.order - b.order);
    doc.addPage();
    doc.setFillColor(11, 14, 20);
    doc.rect(0, 0, 297, 20, 'F');
    doc.setTextColor(255, 41, 75);
    doc.setFontSize(10);
    doc.text('SECUENCIA DE ANIMACIONES POR ETAPAS', 14, 13);
    autoTable(doc, {
      startY: 26,
      head: [['Etapa', 'Nombre', 'Duración', 'Vel.', 'Pausa', 'Transición', 'Objetivo / Descripción']],
      body: orderedStages.map((st, idx) => [
        `${idx + 1}`,
        st.name,
        `${st.durationSec}s`,
        `${st.speedMultiplier}x`,
        `${st.pauseAfterSec}s`,
        st.transitionType,
        st.objective || st.description || '-',
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [255, 41, 75] },
    });
  }

  doc.save(`${project.title.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}_tactico.pdf`);
}

export async function exportArenaToDocx(
  project: TacticalArenaProject,
  analytics: ProgrammedTacticalAnalytics
): Promise<void> {
  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;
  const rows = [
    new TableRow({
      children: ['#', 'Jugador', 'Equipo', 'Dist. Prog. (m)', 'Vel. Media', 'Pico'].map(
        (h) =>
          new TableCell({
            width: { size: 16, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })],
          })
      ),
    }),
    ...analytics.playerMetrics.map(
      (m) =>
        new TableRow({
          children: [m.number, m.name, m.team, `${m.distanceM} m`, `${m.avgSpeedKmh} km/h`, `${m.peakSpeedKmh} km/h`].map(
            (val) =>
              new TableCell({
                children: [new Paragraph({ children: [new TextRun(val)] })],
              })
          ),
        })
    ),
  ];

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: project.title, heading: HeadingLevel.HEADING_1 }),
          new Paragraph({
            text: `Disciplina: ${spec.label} | Categoría: ${project.categoryName || 'General'} | Duración: ${project.durationMin} min | Intensidad: ${project.intensity} | Simulación: ${project.durationSec}s`,
          }),
          new Paragraph({ text: 'Objetivo Táctico', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: project.objective }),
          new Paragraph({ text: 'Descripción & Desarrollo', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: project.description || 'Sin descripción adicional.' }),
          new Paragraph({ text: 'Consignas & Reglas de Provocación', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: `Consignas: ${project.coachNotes || '-'}` }),
          new Paragraph({ text: `Reglas: ${project.coachingRules || '-'}` }),
          new Paragraph({ text: `Progresiones: ${project.progressions || '-'}` }),
          new Paragraph({
            text: 'Métricas Programadas de Simulación (Estimado por Trayectorias)',
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            text: `Equipo A: ${analytics.totalDistanceTeamAM} m | Equipo B: ${analytics.totalDistanceTeamBM} m | Pases: ${analytics.programmedPasses} | Remates: ${analytics.programmedShots}`,
          }),
          ...(project.stages && project.stages.length > 1
            ? [
                new Paragraph({
                  text: 'Secuencia de Animaciones por Etapas',
                  heading: HeadingLevel.HEADING_2,
                }),
                ...[...project.stages]
                  .sort((a, b) => a.order - b.order)
                  .map(
                    (st, idx) =>
                      new Paragraph({
                        text: `Etapa ${idx + 1} · ${st.name} (${st.durationSec}s, ${st.speedMultiplier}x, pausa ${st.pauseAfterSec}s, ${st.transitionType}): ${st.objective || st.description || 'Sin descripción.'}`,
                      })
                  ),
              ]
            : []),
          new Table({ rows }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.title.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
