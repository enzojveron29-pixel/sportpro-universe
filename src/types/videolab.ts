export type VideoLabNavSection =
  | 'biblioteca'
  | 'reproductor'
  | 'clips'
  | 'pizarra'
  | 'player_tracking'
  | 'etiquetado'
  | 'tactica'
  | 'colectivo'
  | 'jugador'
  | 'rival'
  | 'comparador'
  | 'estadisticas'
  | 'ia_vision'
  | 'mapas_tracking'
  | 'pelota_parada'
  | 'informes'
  | 'playlists';

export type VideoLabSportKind =
  | 'Fútbol'
  | 'Básquet'
  | 'Vóley'
  | 'Hockey'
  | 'Rugby'
  | 'Tenis'
  | 'Multideporte';

export type VideoLabEventKind = 'Partido' | 'Entrenamiento' | 'Scouting' | 'Otro';
export type VideoLabVisibility = 'staff' | 'team' | 'shared_athletes';
export type VideoLabStorageMode =
  | 'supabase'
  | 'server_chunked'
  | 'firebase'
  | 'indexeddb'
  | 'external_url'
  | 'youtube'
  | 'tactical_sim';

export type VideoLabTeamSide = 'Propio' | 'Rival' | 'Neutro';
export type VideoLabActionOutcome = 'Positivo' | 'Neutral' | 'A Mejorar' | 'Crítico';
export type VideoLabMatchPeriod = '1T' | '2T' | 'ET' | 'Entrenamiento';

export type VideoLabPhase =
  | 'Organización Ofensiva'
  | 'Transición Defensiva'
  | 'Organización Defensiva'
  | 'Transición Ofensiva'
  | 'ABP / Balón Parado'
  | 'Individual / Técnica';

export interface VideoLabPoint {
  x: number; // 0..100 % width
  y: number; // 0..100 % height
}

export interface VideoLabSubtitleTrack {
  id: string;
  label: string;
  lang: string;
  vttContent: string;
}

export interface VideoLabFolder {
  id: string;
  name: string;
  parentId?: string;
  color: string;
  createdAtISO: string;
}

export interface VideoLabVideoAsset {
  id: string;
  institutionId: string;
  folderId?: string;
  title: string;
  description: string;
  discipline: string;
  sportKind: VideoLabSportKind;
  categoryId?: string;
  categoryName: string;
  teamName: string;
  season: string;
  eventKind: VideoLabEventKind;
  dateISO: string;
  opponent: string;
  competition: string;
  scoreline: string;
  tags: string[];
  isFavorite: boolean;
  archived: boolean;
  lastOpenedAtISO?: string;
  storageMode: VideoLabStorageMode;
  serverFileId?: string;
  storagePath?: string;
  streamUrl?: string;
  youtubeId?: string;
  localMediaKey?: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  fps: number;
  aspectRatio: 'auto' | '16:9' | '4:3' | '21:9' | '1:1';
  visibility: VideoLabVisibility;
  allowedAthleteIds: string[];
  thumbnailDataUrl?: string;
  subtitles?: VideoLabSubtitleTrack[];
  analystName: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface VideoLabTagCategory {
  id: string;
  label: string;
  subcategory: string;
  phase: VideoLabPhase;
  color: string;
  defaultTeamSide: VideoLabTeamSide;
  preRollSec: number;
  postRollSec: number;
  hotkey?: string;
  isCustom?: boolean;
}

export interface VideoLabBookmark {
  id: string;
  videoId: string;
  timeSec: number;
  label: string;
  kind: 'kickoff' | 'goal' | 'halftime' | 'sub' | 'tactical' | 'note';
  color: string;
}

export interface VideoLabEventClip {
  id: string;
  videoId: string;
  startSec: number;
  endSec: number;
  timestampSec: number;
  title: string;
  tagCategoryId: string;
  tag: string;
  subcategory?: string;
  phase: VideoLabPhase;
  teamSide: VideoLabTeamSide;
  outcome: VideoLabActionOutcome;
  period: VideoLabMatchPeriod;
  players: string[]; // display labels e.g. "#10 Enganche" or athlete full name
  playerIds: string[]; // central personas ids
  description: string;
  comment: string;
  tags: string[];
  color: string;
  starred?: boolean;
  pitchPos?: VideoLabPoint;
  endPitchPos?: VideoLabPoint;
  linkedAbpId?: string;
  audioDataUrl?: string;
  sharedWithAthletes?: boolean;
  allowedAthleteIds?: string[];
  createdBy: string;
  createdAtISO: string;
  origin?: 'analyst' | 'ai_reviewed';
  reviewedAtISO?: string;
}

// Suggestions stay outside the event library until an analyst confirms them.
export interface VideoLabReviewSuggestion {
  id: string;
  videoId: string;
  timeSec: number;
  observation: string;
  evidenceSource: string;
  status: 'pending' | 'accepted' | 'dismissed';
  createdAtISO: string;
  reviewedAtISO?: string;
  clipId?: string;
}

export interface VideoLabCompilation {
  id: string;
  title: string;
  description: string;
  clipIds: string[];
  tags: string[];
  visibility: VideoLabVisibility;
  allowedAthleteIds: string[];
  createdBy: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export type TelestrationToolPro =
  | 'select'
  | 'arrow'
  | 'line'
  | 'curve'
  | 'circle'
  | 'rect'
  | 'color_zone'
  | 'pressure_zone'
  | 'trajectory'
  | 'freehand'
  | 'text'
  | 'number'
  | 'marker'
  | 'player_icon'
  | 'ball'
  | 'cone'
  | 'eraser';

export interface TelestrationKeyframe {
  tNorm: number; // 0..1 within stroke duration
  dx: number; // % offset x
  dy: number; // % offset y
}

export interface VideoLabTelestrationStroke {
  id: string;
  videoId: string;
  tool: Exclude<TelestrationToolPro, 'select' | 'eraser'>;
  color: string;
  strokeWidth: number;
  opacity: number; // 0.1 .. 1
  startSec: number;
  endSec: number;
  points: VideoLabPoint[];
  text?: string;
  numberLabel?: string;
  keyframes?: TelestrationKeyframe[];
  sequenceGroupId?: string;
  clipId?: string;
  visible?: boolean;
  createdAtISO: string;
}

export interface VideoLabTelestrationSequence {
  id: string;
  name: string;
  description: string;
  strokes: Omit<VideoLabTelestrationStroke, 'id' | 'videoId' | 'createdAtISO'>[];
  createdAtISO: string;
}

export interface VideoLabTacticalAnalysis {
  id: string;
  videoId: string;
  title: string;
  systemOfPlay: string;
  defensiveBlockHeight: 'Alto' | 'Medio' | 'Bajo' | 'Mixto';
  pressingModel: string;
  defensiveOrganization: string;
  buildupPattern: string;
  widthAndDepth: string;
  numericalSuperiorities: string;
  runsAndMovements: string;
  offensiveTransition: string;
  defensiveTransition: string;
  linesBehavior: {
    defensa: string;
    laterales: string;
    centrales: string;
    mediocampo: string;
    delanteros: string;
  };
  wingVsCentralPlay: string;
  setPiecesNotes: string;
  linkedClipIds: string[];
  collectiveSummary: string;
  updatedAtISO: string;
}

export interface VideoLabPlayerDossier {
  id: string;
  athleteId: string;
  athleteName: string;
  position: string;
  categoryName: string;
  strengths: string;
  areasToImprove: string;
  coachNotes: string;
  decisionMakingSummary: string;
  offBallMovementsNotes: string;
  updatedAtISO: string;
}

export interface VideoLabRivalDossier {
  id: string;
  rivalName: string;
  competition: string;
  baseFormation: string;
  tacticalVariants: string;
  buildup: string;
  pressing: string;
  restDefense: string;
  attackingPatterns: string;
  transitions: string;
  setPieces: string;
  strengths: string;
  weaknesses: string;
  keyPlayers: string[];
  gamePatterns: string[];
  referenceClipIds: string[];
  matchComparisonNotes: Array<{
    id: string;
    matchLabel: string;
    dateISO: string;
    formation: string;
    keyFinding: string;
  }>;
  preMatchDossier: string;
  updatedAtISO: string;
}

export type SetPieceCategory =
  | 'Córner Ofensivo'
  | 'Córner Defensivo'
  | 'Tiro Libre Directo'
  | 'Tiro Libre Indirecto'
  | 'Lateral Largo'
  | 'Penal';

export interface SetPieceToken {
  id: string;
  label: string;
  team: 'home' | 'away' | 'ball' | 'cone';
  roleHint?: string;
  x: number;
  y: number;
}

export interface SetPieceArrow {
  id: string;
  kind: 'run' | 'pass' | 'block' | 'clearance' | 'second_ball';
  color: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface SetPiecePhase {
  id: string;
  name: string;
  durationSec: number;
  tokens: SetPieceToken[];
  arrows: SetPieceArrow[];
  note: string;
}

export interface VideoLabSetPieceRoutine {
  id: string;
  title: string;
  category: SetPieceCategory;
  side: VideoLabTeamSide;
  blocksDetail: string;
  runsDetail: string;
  clearancesDetail: string;
  secondBallsDetail: string;
  phases: SetPiecePhase[];
  linkedClipIds: string[];
  updatedAtISO: string;
}

export interface VideoLabTrackingSample {
  id: string;
  videoId: string;
  timeSec: number;
  playerId?: string;
  playerLabel: string;
  teamSide: VideoLabTeamSide;
  x: number; // 0..100 pitch x
  y: number; // 0..100 pitch y
  source: 'manual_calibrated' | 'vision_motion';
}

export type VideoLabReportKind =
  | 'partido'
  | 'equipo'
  | 'jugador'
  | 'rival'
  | 'pelota_parada'
  | 'categoria'
  | 'comparativo'
  | 'evolucion';

export interface VideoLabReportFrame {
  id: string;
  videoId?: string;
  title: string;
  timeLabel: string;
  dataUrl: string;
  note: string;
}

export interface VideoLabReport {
  id: string;
  kind: VideoLabReportKind;
  title: string;
  subtitle: string;
  videoId?: string;
  athleteId?: string;
  rivalId?: string;
  summary: string;
  conclusions: string;
  sections?: Partial<Record<'strengths' | 'weaknesses' | 'attack' | 'defense' | 'transitions' | 'individual' | 'training', string>>;
  includedClipIds: string[];
  capturedFrames: VideoLabReportFrame[];
  createdBy: string;
  createdAtISO: string;
}

export interface VideoLabPlaylist {
  id: string;
  name: string;
  theme: string;
  description: string;
  targetAudience:
    | 'Plantel Completo'
    | 'Defensores'
    | 'Mediocampistas'
    | 'Delanteros'
    | 'Arqueros'
    | 'Cuerpo Técnico'
    | 'Individual';
  clipIds: string[];
  visibility: VideoLabVisibility;
  allowedAthleteIds: string[];
  createdBy: string;
  createdAtISO: string;
}

export interface VideoLabKeyboardShortcuts {
  playPause: string;
  frameBack: string;
  frameForward: string;
  jumpBack: string;
  jumpForward: string;
  markIn: string;
  markOut: string;
  toggleLoop: string;
  captureFrame: string;
  resetZoom: string;
  fullscreen: string;
}

export type TrackingIndicatorStyle =
  | 'circle'
  | 'arrow'
  | 'rect'
  | 'silhouette'
  | 'custom_badge'
  | 'jersey'
  | 'name'
  | 'trail';

export interface PlayerTrackKeyframe {
  timeSec: number;
  x: number; // 0..100 % video width (box center)
  y: number; // 0..100 % video height (box center)
  w: number; // 0..100 % video width
  h: number; // 0..100 % video height
  confidence: number; // 0..1 real CV match score
  source: 'cv_auto' | 'manual_anchor' | 'reacquired';
}

export interface PlayerTrackTarget {
  id: string;
  videoId: string;
  athleteId?: string;
  playerName: string;
  jerseyNumber: string;
  teamSide: VideoLabTeamSide;
  roleLabel?: string;
  color: string;
  indicators: TrackingIndicatorStyle[];
  status: 'idle' | 'tracking' | 'paused' | 'lost' | 'completed' | 'failed';
  lostAtTimeSec?: number;
  lastError?: string;
  keyframes: PlayerTrackKeyframe[];
  // Compact HSV appearance histogram (48 floats rounded to 3 decimals) for Firestore safety
  signatureHsv?: number[];
  coachNotes?: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface FieldCalibration {
  id: string;
  videoId: string;
  p1: VideoLabPoint; // 0..100 % video frame
  p2: VideoLabPoint; // 0..100 % video frame
  knownMeters: number;
  speedUnit: 'km/h' | 'mph';
  createdAtISO: string;
}

export interface TacticalLinkDistance {
  id: string;
  videoId: string;
  kind: 'line' | 'triangle';
  trackIds: string[]; // 2 for line, 3 for triangle
  color: string;
  showDistance: boolean;
  label?: string;
  startSec: number;
  endSec: number;
  createdAtISO: string;
}

export interface VideoLabWorkspaceState {
  institutionId: string;
  folders: VideoLabFolder[];
  videos: VideoLabVideoAsset[];
  tagCategories: VideoLabTagCategory[];
  bookmarks: VideoLabBookmark[];
  clips: VideoLabEventClip[];
  reviewSuggestions?: VideoLabReviewSuggestion[];
  compilations: VideoLabCompilation[];
  telestrations: VideoLabTelestrationStroke[];
  telestrationSequences: VideoLabTelestrationSequence[];
  tacticalAnalyses: VideoLabTacticalAnalysis[];
  playerDossiers: VideoLabPlayerDossier[];
  rivalDossiers: VideoLabRivalDossier[];
  setPieces: VideoLabSetPieceRoutine[];
  trackingSamples: VideoLabTrackingSample[];
  playerTracks?: PlayerTrackTarget[];
  fieldCalibrations?: FieldCalibration[];
  tacticalLinks?: TacticalLinkDistance[];
  reports: VideoLabReport[];
  playlists: VideoLabPlaylist[];
  shortcuts: VideoLabKeyboardShortcuts;
  jumpSeconds: number;
  updatedAtISO: string;
}
