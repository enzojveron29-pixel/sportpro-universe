import {
  BallKeypoint,
  PlayerKeypoint,
  SPORT_FIELD_SPECS,
  StagePlaybackSpeed,
  StageTransitionType,
  TacticalAnimationStage,
  TacticalArenaProject,
  TacticalBall,
  TacticalPlayer,
  TacticalSportId,
  evaluateSimulationAtTime,
} from './tacticalArenaUtils';

export const STAGE_SPEED_OPTIONS: StagePlaybackSpeed[] = [0.25, 0.5, 1, 1.5, 2];

export const STAGE_TRANSITION_OPTIONS: Array<{
  value: StageTransitionType;
  label: string;
  hint: string;
}> = [
  { value: 'continua', label: 'Continua', hint: 'Enlaza directo manteniendo posiciones finales' },
  { value: 'suave', label: 'Suave', hint: 'Transición fluida con breve realce visual' },
  { value: 'corte', label: 'Corte directo', hint: 'Cambio inmediato entre etapas' },
  { value: 'fundido', label: 'Fundido', hint: 'Atenuación rápida entre escenas' },
];

export interface StageEndState {
  players: Record<string, { x: number; z: number; yawDeg: number }>;
  balls: Record<string, { x: number; y: number; z: number }>;
}

export interface SequenceTimelineSegment {
  stageId: string;
  index: number;
  name: string;
  durationSec: number;
  pauseAfterSec: number;
  speedMultiplier: StagePlaybackSpeed;
  startSec: number;
  endSec: number;
  pauseEndSec: number;
  effectivePlaySec: number;
}

export interface SequenceTimelineSummary {
  segments: SequenceTimelineSegment[];
  totalDurationSec: number;
  totalPauseSec: number;
  totalEffectiveSec: number;
}

export type StagePlaybackStatus = 'completed' | 'active' | 'pending';

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

let stageSeqCounter = 0;
export function makeStageId(prefix = 'stg'): string {
  stageSeqCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${stageSeqCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function normalizeSpeed(raw: number | undefined): StagePlaybackSpeed {
  if (raw === 0.25 || raw === 0.5 || raw === 1 || raw === 1.5 || raw === 2) return raw;
  return 1;
}

function normalizeTransition(raw: string | undefined): StageTransitionType {
  if (raw === 'continua' || raw === 'suave' || raw === 'corte' || raw === 'fundido') return raw;
  return 'continua';
}

function refreshKeypointIds(players: TacticalPlayer[], balls: TacticalBall[]): {
  players: TacticalPlayer[];
  balls: TacticalBall[];
} {
  const newPlayers = players.map((pl) => ({
    ...pl,
    keypoints: (pl.keypoints || []).map((kp) => ({
      ...kp,
      id: makeStageId('kp'),
    })),
  }));
  const newBalls = balls.map((b) => ({
    ...b,
    keypoints: (b.keypoints || []).map((bk) => ({
      ...bk,
      id: makeStageId('bk'),
    })),
  }));
  return { players: newPlayers, balls: newBalls };
}

export function normalizeStageOrder(stages: TacticalAnimationStage[]): TacticalAnimationStage[] {
  return stages.map((st, idx) => ({
    ...st,
    order: idx,
    durationSec: Math.max(1, Number((st.durationSec || 6).toFixed(1))),
    speedMultiplier: normalizeSpeed(st.speedMultiplier),
    pauseAfterSec: Math.max(0, Number((st.pauseAfterSec ?? 0.3).toFixed(1))),
    transitionType: normalizeTransition(st.transitionType),
  }));
}

/**
 * Ensures any legacy or newly created project has at least 1 valid animation stage
 * without removing or altering any existing player, ball, object, zone, or stroke.
 */
export function ensureProjectHasStages(project: TacticalArenaProject): {
  project: TacticalArenaProject;
  stages: TacticalAnimationStage[];
  activeStage: TacticalAnimationStage;
  activeStageIndex: number;
} {
  if (!Array.isArray(project.stages) || project.stages.length === 0) {
    const firstStage: TacticalAnimationStage = {
      id: project.activeStageId || makeStageId('stg'),
      order: 0,
      name: 'Animación 1',
      description: project.description || '',
      objective: project.objective || 'Inicio de la jugada',
      durationSec: Math.max(1, Number((project.durationSec || 8).toFixed(1))),
      speedMultiplier: 1,
      pauseAfterSec: 0.4,
      transitionType: 'continua',
      players: deepClone(project.players || []),
      balls: deepClone(project.balls || []),
      objects: deepClone(project.objects || []),
      zones: deepClone(project.zones || []),
      strokes: deepClone(project.strokes || []),
      inheritPositionsFromPrev: false,
      manualStartOverride: false,
    };
    const nextProject: TacticalArenaProject = {
      ...project,
      stages: [firstStage],
      activeStageId: firstStage.id,
      sequencePlaybackSpeed: normalizeSpeed(project.sequencePlaybackSpeed),
    };
    return {
      project: nextProject,
      stages: [firstStage],
      activeStage: firstStage,
      activeStageIndex: 0,
    };
  }

  const ordered = normalizeStageOrder([...project.stages].sort((a, b) => a.order - b.order));
  const foundIdx = ordered.findIndex((s) => s.id === project.activeStageId);
  const activeIdx = foundIdx >= 0 ? foundIdx : 0;
  const activeStage = ordered[activeIdx];
  const nextProject: TacticalArenaProject = {
    ...project,
    stages: ordered,
    activeStageId: activeStage.id,
    sequencePlaybackSpeed: normalizeSpeed(project.sequencePlaybackSpeed),
  };
  return {
    project: nextProject,
    stages: ordered,
    activeStage,
    activeStageIndex: activeIdx,
  };
}

/**
 * Projects a single stage into a TacticalArenaProject view so 2D and 3D renderers,
 * thumbnail capture, and analytics all work seamlessly without duplicating engine logic.
 */
export function projectStageToArenaProject(
  baseProject: TacticalArenaProject,
  stage: TacticalAnimationStage
): TacticalArenaProject {
  return {
    ...baseProject,
    durationSec: Math.max(1, stage.durationSec || 6),
    players: stage.players,
    balls: stage.balls,
    objects: stage.objects,
    zones: stage.zones,
    strokes: stage.strokes,
  };
}

/**
 * Writes updated stages and active stage mirror back onto the root project
 * so backwards-compatible fields (players/balls/objects/zones/strokes/durationSec) stay synced.
 */
export function syncProjectWithActiveStage(
  project: TacticalArenaProject,
  nextStages: TacticalAnimationStage[],
  nextActiveStageId: string
): TacticalArenaProject {
  const ordered = normalizeStageOrder(nextStages);
  const active = ordered.find((s) => s.id === nextActiveStageId) || ordered[0];
  if (!active) return project;
  return {
    ...project,
    stages: ordered,
    activeStageId: active.id,
    durationSec: active.durationSec,
    players: deepClone(active.players),
    balls: deepClone(active.balls),
    objects: deepClone(active.objects),
    zones: deepClone(active.zones),
    strokes: deepClone(active.strokes),
  };
}

/**
 * Evaluates a stage at its final timestamp t = stage.durationSec and extracts
 * exact ending positions, orientation, and elevation for every player and ball.
 */
export function extractEndStateOfStage(
  stage: TacticalAnimationStage,
  sportId: TacticalSportId
): StageEndState {
  const spec = SPORT_FIELD_SPECS[sportId] || SPORT_FIELD_SPECS.futbol;
  const dummyProject = {
    sportId,
    durationSec: Math.max(0.1, stage.durationSec || 6),
    players: stage.players || [],
    balls: stage.balls || [],
    objects: stage.objects || [],
    zones: stage.zones || [],
    strokes: stage.strokes || [],
    teams: {
      A: { name: 'A', primaryColor: '#3B7DDD', secondaryColor: '#fff', shortsColor: '#1e3a8a', socksColor: '#3B7DDD', gkColor: '#2E8B6D', visible: true },
      B: { name: 'B', primaryColor: '#C94040', secondaryColor: '#fff', shortsColor: '#7f1d1d', socksColor: '#C94040', gkColor: '#C68A32', visible: true },
    },
    layers: {
      trajectories: true,
      zones: true,
      indications: true,
      markers: true,
      distances: false,
      influence: false,
      names: true,
    },
  } as unknown as TacticalArenaProject;

  const evalEnd = evaluateSimulationAtTime(dummyProject, Math.max(0, stage.durationSec || 0));
  const players: StageEndState['players'] = {};
  for (const pl of stage.players || []) {
    const ev = evalEnd.players[pl.id];
    const yawDeg = ev ? Number(((ev.yawRad * 180) / Math.PI).toFixed(1)) : pl.yawDeg;
    players[pl.id] = {
      x: Number((ev ? ev.x : pl.x).toFixed(2)),
      z: Number((ev ? ev.z : pl.z).toFixed(2)),
      yawDeg,
    };
  }
  const balls: StageEndState['balls'] = {};
  for (const b of stage.balls || []) {
    const ev = evalEnd.balls[b.id];
    balls[b.id] = {
      x: Number((ev ? ev.x : b.x).toFixed(2)),
      y: Number((ev ? Math.max(spec.ballRadiusM, ev.y) : Math.max(spec.ballRadiusM, b.y)).toFixed(3)),
      z: Number((ev ? ev.z : b.z).toFixed(2)),
    };
  }
  return { players, balls };
}

/**
 * Applies prevStage's ending player and ball positions as the initial t=0 state
 * of nextStage while preserving all intentional later movement keypoints (t > 0.35).
 * Never duplicates players or balls.
 */
export function applyStartStateFromPreviousStage(
  prevStage: TacticalAnimationStage,
  nextStage: TacticalAnimationStage,
  sportId: TacticalSportId
): TacticalAnimationStage {
  const endState = extractEndStateOfStage(prevStage, sportId);
  const spec = SPORT_FIELD_SPECS[sportId] || SPORT_FIELD_SPECS.futbol;

  const updatedPlayers: TacticalPlayer[] = (nextStage.players || []).map((pl) => {
    const prevEnd = endState.players[pl.id];
    if (!prevEnd) return pl;

    const kps = [...(pl.keypoints || [])].sort((a, b) => a.timeSec - b.timeSec);
    const startIdx = kps.findIndex((k) => k.timeSec <= 0.35);
    let nextKps: PlayerKeypoint[];
    if (startIdx >= 0) {
      nextKps = kps.map((k, i) =>
        i === startIdx
          ? { ...k, timeSec: 0, x: prevEnd.x, z: prevEnd.z, yawDeg: prevEnd.yawDeg }
          : k
      );
    } else {
      nextKps = [
        {
          id: makeStageId('kp0'),
          timeSec: 0,
          x: prevEnd.x,
          z: prevEnd.z,
          yawDeg: prevEnd.yawDeg,
          action: 'quieto',
        },
        ...kps,
      ];
    }

    return {
      ...pl,
      x: prevEnd.x,
      z: prevEnd.z,
      yawDeg: prevEnd.yawDeg,
      keypoints: nextKps.sort((a, b) => a.timeSec - b.timeSec),
    };
  });

  const updatedBalls: TacticalBall[] = (nextStage.balls || []).map((b) => {
    const prevEnd = endState.balls[b.id];
    if (!prevEnd) return b;
    const kps = [...(b.keypoints || [])].sort((a, c) => a.timeSec - c.timeSec);
    const startIdx = kps.findIndex((k) => k.timeSec <= 0.35);
    let nextKps: BallKeypoint[];
    if (startIdx >= 0) {
      nextKps = kps.map((k, i) =>
        i === startIdx
          ? { ...k, timeSec: 0, x: prevEnd.x, y: Math.max(spec.ballRadiusM, prevEnd.y), z: prevEnd.z }
          : k
      );
    } else {
      nextKps = [
        {
          id: makeStageId('bk0'),
          timeSec: 0,
          x: prevEnd.x,
          y: Math.max(spec.ballRadiusM, prevEnd.y),
          z: prevEnd.z,
          style: 'suelo',
        },
        ...kps,
      ];
    }
    return {
      ...b,
      x: prevEnd.x,
      y: Math.max(spec.ballRadiusM, prevEnd.y),
      z: prevEnd.z,
      keypoints: nextKps.sort((a, c) => a.timeSec - c.timeSec),
    };
  });

  return {
    ...nextStage,
    players: updatedPlayers,
    balls: updatedBalls,
  };
}

/**
 * Propagates continuity forward from `fromIndex` through subsequent stages
 * that have inheritPositionsFromPrev !== false and !manualStartOverride.
 */
export function propagateContinuityFrom(
  stages: TacticalAnimationStage[],
  fromIndex: number,
  sportId: TacticalSportId
): TacticalAnimationStage[] {
  if (fromIndex < 0 || fromIndex >= stages.length - 1) return normalizeStageOrder(stages);
  const next = [...stages];
  for (let i = fromIndex + 1; i < next.length; i++) {
    const target = next[i];
    if (target.inheritPositionsFromPrev === false || target.manualStartOverride) {
      break;
    }
    next[i] = applyStartStateFromPreviousStage(next[i - 1], target, sportId);
  }
  return normalizeStageOrder(next);
}

/**
 * Creates a brand new stage chained seamlessly from prevStage's ending state.
 * Players and balls preserve exact ending positions & IDs (no duplicates, no jumps).
 */
export function createNextStageFromStage(
  prevStage: TacticalAnimationStage,
  orderIndex: number,
  sportId: TacticalSportId,
  options?: {
    name?: string;
    objective?: string;
    description?: string;
    durationSec?: number;
    copyDrawings?: boolean;
  }
): TacticalAnimationStage {
  const endState = extractEndStateOfStage(prevStage, sportId);
  const spec = SPORT_FIELD_SPECS[sportId] || SPORT_FIELD_SPECS.futbol;

  const players: TacticalPlayer[] = (prevStage.players || []).map((pl) => {
    const end = endState.players[pl.id] || { x: pl.x, z: pl.z, yawDeg: pl.yawDeg };
    return {
      ...deepClone(pl),
      x: end.x,
      z: end.z,
      yawDeg: end.yawDeg,
      locked: false,
      keypoints: [
        {
          id: makeStageId('kp0'),
          timeSec: 0,
          x: end.x,
          z: end.z,
          yawDeg: end.yawDeg,
          action: 'quieto',
        },
      ],
    };
  });

  const balls: TacticalBall[] = (prevStage.balls || []).map((b) => {
    const end = endState.balls[b.id] || { x: b.x, y: b.y, z: b.z };
    const safeY = Math.max(spec.ballRadiusM, end.y);
    return {
      ...deepClone(b),
      x: end.x,
      y: safeY,
      z: end.z,
      keypoints: [
        {
          id: makeStageId('bk0'),
          timeSec: 0,
          x: end.x,
          y: safeY,
          z: end.z,
          style: 'suelo',
        },
      ],
    };
  });

  return {
    id: makeStageId('stg'),
    order: orderIndex,
    name: options?.name?.trim() || `Animación ${orderIndex + 1}`,
    description: options?.description || '',
    objective: options?.objective || 'Continuación de la jugada',
    durationSec: Math.max(1, Number((options?.durationSec ?? prevStage.durationSec ?? 6).toFixed(1))),
    speedMultiplier: normalizeSpeed(prevStage.speedMultiplier),
    pauseAfterSec: Math.max(0, Number((prevStage.pauseAfterSec ?? 0.4).toFixed(1))),
    transitionType: 'continua',
    players,
    balls,
    objects: deepClone(prevStage.objects || []),
    zones: options?.copyDrawings ? deepClone(prevStage.zones || []) : [],
    strokes: options?.copyDrawings ? deepClone(prevStage.strokes || []) : [],
    inheritPositionsFromPrev: true,
    manualStartOverride: false,
  };
}

/**
 * Duplicates a stage keeping player/ball entity IDs intact (for continuity)
 * while generating fresh stage and keypoint IDs.
 */
export function duplicateStage(
  stage: TacticalAnimationStage,
  orderIndex: number,
  nameSuffix = ' (Copia)'
): TacticalAnimationStage {
  const cloned = deepClone(stage);
  const refreshed = refreshKeypointIds(cloned.players || [], cloned.balls || []);
  return {
    ...cloned,
    id: makeStageId('stg'),
    order: orderIndex,
    name: `${cloned.name}${nameSuffix}`,
    players: refreshed.players,
    balls: refreshed.balls,
  };
}

/**
 * Pastes a copied stage immediately after `insertAfterIndex`, then normalizes orders
 * and applies continuity if enabled.
 */
export function pasteStageAfter(
  stages: TacticalAnimationStage[],
  clipboardStage: TacticalAnimationStage,
  insertAfterIndex: number,
  sportId: TacticalSportId
): { stages: TacticalAnimationStage[]; insertedStage: TacticalAnimationStage } {
  const insertAt = Math.max(0, Math.min(stages.length, insertAfterIndex + 1));
  const rawCopy = duplicateStage(clipboardStage, insertAt, ' (Pegada)');
  let nextCopy = rawCopy;
  if (insertAt > 0 && rawCopy.inheritPositionsFromPrev !== false) {
    nextCopy = applyStartStateFromPreviousStage(stages[insertAt - 1], rawCopy, sportId);
  }
  const list = [...stages];
  list.splice(insertAt, 0, nextCopy);
  const normalized = normalizeStageOrder(list);
  const propagated =
    insertAt < normalized.length - 1
      ? propagateContinuityFrom(normalized, insertAt, sportId)
      : normalized;
  return {
    stages: propagated,
    insertedStage: propagated[insertAt],
  };
}

/**
 * Reorders stages (drag-and-drop) and updates their sequence order numbers.
 */
export function reorderStages(
  stages: TacticalAnimationStage[],
  fromIndex: number,
  toIndex: number,
  sportId: TacticalSportId,
  syncContinuity = false
): TacticalAnimationStage[] {
  if (
    fromIndex < 0 ||
    fromIndex >= stages.length ||
    toIndex < 0 ||
    toIndex >= stages.length ||
    fromIndex === toIndex
  ) {
    return normalizeStageOrder(stages);
  }
  const list = [...stages];
  const [moved] = list.splice(fromIndex, 1);
  list.splice(toIndex, 0, moved);
  const normalized = normalizeStageOrder(list);
  if (syncContinuity && normalized.length > 1) {
    return propagateContinuityFrom(normalized, 0, sportId);
  }
  return normalized;
}

/**
 * Deletes a stage safely, guaranteeing at least 1 stage always remains.
 */
export function deleteStageById(
  stages: TacticalAnimationStage[],
  stageId: string,
  sportId: TacticalSportId
): { stages: TacticalAnimationStage[]; nextActiveStageId: string } {
  if (stages.length <= 1) {
    return { stages: normalizeStageOrder(stages), nextActiveStageId: stages[0]?.id || '' };
  }
  const idx = stages.findIndex((s) => s.id === stageId);
  if (idx < 0) {
    return { stages: normalizeStageOrder(stages), nextActiveStageId: stages[0].id };
  }
  const filtered = stages.filter((s) => s.id !== stageId);
  const normalized = normalizeStageOrder(filtered);
  const nextIdx = Math.min(idx, normalized.length - 1);
  const propagated =
    idx > 0 && idx < normalized.length
      ? propagateContinuityFrom(normalized, idx - 1, sportId)
      : normalized;
  return {
    stages: propagated,
    nextActiveStageId: propagated[nextIdx].id,
  };
}

/**
 * Computes cumulative timeline offsets across all stages (for Reproducir todo & progress bars).
 */
export function computeSequenceTimeline(
  stages: TacticalAnimationStage[],
  globalSpeed: StagePlaybackSpeed = 1
): SequenceTimelineSummary {
  const ordered = normalizeStageOrder([...stages].sort((a, b) => a.order - b.order));
  const safeGlobal = normalizeSpeed(globalSpeed);
  let cursor = 0;
  let totalPause = 0;
  let totalEffective = 0;

  const segments: SequenceTimelineSegment[] = ordered.map((st, index) => {
    const dur = Math.max(1, st.durationSec || 6);
    const pause = index === ordered.length - 1 ? 0 : Math.max(0, st.pauseAfterSec || 0);
    const startSec = Number(cursor.toFixed(2));
    const endSec = Number((cursor + dur).toFixed(2));
    const pauseEndSec = Number((endSec + pause).toFixed(2));
    const effPlay = dur / Math.max(0.25, st.speedMultiplier * safeGlobal);
    cursor = pauseEndSec;
    totalPause += pause;
    totalEffective += effPlay + pause / Math.max(0.25, safeGlobal);
    return {
      stageId: st.id,
      index,
      name: st.name,
      durationSec: dur,
      pauseAfterSec: pause,
      speedMultiplier: st.speedMultiplier,
      startSec,
      endSec,
      pauseEndSec,
      effectivePlaySec: Number(effPlay.toFixed(2)),
    };
  });

  return {
    segments,
    totalDurationSec: Number(cursor.toFixed(1)),
    totalPauseSec: Number(totalPause.toFixed(1)),
    totalEffectiveSec: Number(totalEffective.toFixed(1)),
  };
}

export function getStageProgressStatus(
  stageIndex: number,
  activeIndex: number,
  sequenceFinished = false
): StagePlaybackStatus {
  if (sequenceFinished) return 'completed';
  if (stageIndex < activeIndex) return 'completed';
  if (stageIndex === activeIndex) return 'active';
  return 'pending';
}

/**
 * Merges all stages into one continuous TacticalArenaProject timeline for
 * aggregate analytics (distance, passes, shots, peak speeds across the whole play).
 */
export function buildSequenceMergedProject(
  baseProject: TacticalArenaProject
): TacticalArenaProject {
  const { stages } = ensureProjectHasStages(baseProject);
  if (stages.length === 1) {
    return projectStageToArenaProject(baseProject, stages[0]);
  }

  let offsetSec = 0;
  const playerMap = new Map<string, TacticalPlayer>();
  const ballMap = new Map<string, TacticalBall>();
  const zones = deepClone(stages[stages.length - 1].zones || []);
  const strokes = deepClone(stages[stages.length - 1].strokes || []);
  const objects = deepClone(stages[0].objects || []);

  for (const st of stages) {
    const dur = Math.max(1, st.durationSec || 6);
    for (const pl of st.players || []) {
      const shiftedKps = (pl.keypoints || []).map((k) => ({
        ...k,
        id: makeStageId('mkp'),
        timeSec: Number((offsetSec + Math.min(dur, Math.max(0, k.timeSec))).toFixed(2)),
      }));
      const existing = playerMap.get(pl.id);
      if (!existing) {
        playerMap.set(pl.id, {
          ...deepClone(pl),
          keypoints: shiftedKps,
        });
      } else {
        existing.keypoints = [...existing.keypoints, ...shiftedKps].sort((a, b) => a.timeSec - b.timeSec);
      }
    }
    for (const b of st.balls || []) {
      const shiftedKps = (b.keypoints || []).map((k) => ({
        ...k,
        id: makeStageId('mbk'),
        timeSec: Number((offsetSec + Math.min(dur, Math.max(0, k.timeSec))).toFixed(2)),
      }));
      const existing = ballMap.get(b.id);
      if (!existing) {
        ballMap.set(b.id, {
          ...deepClone(b),
          keypoints: shiftedKps,
        });
      } else {
        existing.keypoints = [...existing.keypoints, ...shiftedKps].sort((a, c) => a.timeSec - c.timeSec);
      }
    }
    offsetSec += dur;
  }

  return {
    ...baseProject,
    durationSec: Math.max(1, Number(offsetSec.toFixed(1))),
    players: Array.from(playerMap.values()),
    balls: Array.from(ballMap.values()),
    objects,
    zones,
    strokes,
  };
}

/**
 * Toggles a player between stationary (locked at t=0 position) and moving in a stage.
 */
export function togglePlayerStationaryInStage(
  stage: TacticalAnimationStage,
  playerId: string,
  makeStationary: boolean
): TacticalAnimationStage {
  return {
    ...stage,
    players: (stage.players || []).map((pl) => {
      if (pl.id !== playerId) return pl;
      if (makeStationary) {
        const startKp = [...(pl.keypoints || [])].sort((a, b) => a.timeSec - b.timeSec)[0];
        const sx = startKp ? startKp.x : pl.x;
        const sz = startKp ? startKp.z : pl.z;
        return {
          ...pl,
          x: sx,
          z: sz,
          locked: true,
          keypoints: [
            {
              id: makeStageId('kp0'),
              timeSec: 0,
              x: sx,
              z: sz,
              yawDeg: pl.yawDeg,
              action: 'quieto',
            },
          ],
        };
      }
      return {
        ...pl,
        locked: false,
      };
    }),
  };
}

/**
 * Sets individual movement speed tier across all keypoints of a player in a stage.
 */
export function setPlayerStageSpeedType(
  stage: TacticalAnimationStage,
  playerId: string,
  speedType: 'lento' | 'medio' | 'rapido' | 'sprint'
): TacticalAnimationStage {
  return {
    ...stage,
    players: (stage.players || []).map((pl) => {
      if (pl.id !== playerId) return pl;
      const kps = (pl.keypoints || []).map((kp) => ({
        ...kp,
        speedType,
      }));
      return { ...pl, keypoints: kps };
    }),
  };
}

/**
 * Creates a full duplicate of a tactical play including every animation stage.
 */
export function duplicateProjectWithSequence(
  project: TacticalArenaProject
): TacticalArenaProject {
  const { stages } = ensureProjectHasStages(project);
  const now = new Date().toISOString();
  const dupStages = stages.map((st, idx) => duplicateStage(st, idx, ''));
  const firstStage = dupStages[0];
  return {
    ...deepClone(project),
    id: `arena_dup_${Date.now().toString(36)}`,
    title: `${project.title} (Copia)`,
    linkedExerciseId: undefined,
    linkedModuleItemId: undefined,
    stages: dupStages,
    activeStageId: firstStage.id,
    durationSec: firstStage.durationSec,
    players: deepClone(firstStage.players),
    balls: deepClone(firstStage.balls),
    objects: deepClone(firstStage.objects),
    zones: deepClone(firstStage.zones),
    strokes: deepClone(firstStage.strokes),
    createdAtISO: now,
    updatedAtISO: now,
  };
}

/**
 * Helper to adjust a stage's keypoint times proportionally when the user shrinks/expands durationSec.
 */
export function rescaleStageDuration(
  stage: TacticalAnimationStage,
  newDurationSec: number,
  scaleKeypoints = false
): TacticalAnimationStage {
  const clamped = Math.max(1, Math.min(120, Number(newDurationSec.toFixed(1))));
  const oldDur = Math.max(1, stage.durationSec || 6);
  const ratio = clamped / oldDur;

  const players = (stage.players || []).map((pl) => ({
    ...pl,
    keypoints: (pl.keypoints || []).map((k) => ({
      ...k,
      timeSec: Number(
        Math.min(clamped, Math.max(0, scaleKeypoints ? k.timeSec * ratio : k.timeSec)).toFixed(2)
      ),
    })),
  }));

  const balls = (stage.balls || []).map((b) => ({
    ...b,
    keypoints: (b.keypoints || []).map((k) => ({
      ...k,
      timeSec: Number(
        Math.min(clamped, Math.max(0, scaleKeypoints ? k.timeSec * ratio : k.timeSec)).toFixed(2)
      ),
    })),
  }));

  return {
    ...stage,
    durationSec: clamped,
    players,
    balls,
  };
}
