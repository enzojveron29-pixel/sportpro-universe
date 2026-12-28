import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStartStateFromPreviousStage,
  buildSequenceMergedProject,
  computeSequenceTimeline,
  createNextStageFromStage,
  deleteStageById,
  duplicateProjectWithSequence,
  duplicateStage,
  ensureProjectHasStages,
  extractEndStateOfStage,
  getStageProgressStatus,
  pasteStageAfter,
  propagateContinuityFrom,
  reorderStages,
  rescaleStageDuration,
  setPlayerStageSpeedType,
  togglePlayerStationaryInStage,
} from './tacticalSequenceUtils';
import { TacticalArenaProject } from './tacticalArenaUtils';

function makeBaseProject(): TacticalArenaProject {
  return {
    id: 'proj_legacy_1',
    title: 'Salida desde el fondo',
    moduleOrigin: 'tactica',
    sportId: 'futbol',
    objective: 'Progresar superando primera línea de presión',
    description: 'Prueba de compatibilidad',
    durationMin: 15,
    intensity: 'Media',
    tags: ['Salida'],
    coachNotes: '',
    coachingRules: '',
    progressions: '',
    dateISO: '2026-12-18',
    ownerName: 'DT',
    institutionId: 'inst_1',
    durationSec: 6,
    teams: {
      A: {
        name: 'Local',
        primaryColor: '#3B7DDD',
        secondaryColor: '#fff',
        shortsColor: '#1e3a8a',
        socksColor: '#3B7DDD',
        gkColor: '#2E8B6D',
        visible: true,
      },
      B: {
        name: 'Rival',
        primaryColor: '#C94040',
        secondaryColor: '#fff',
        shortsColor: '#7f1d1d',
        socksColor: '#C94040',
        gkColor: '#C68A32',
        visible: true,
      },
    },
    players: [
      {
        id: 'p_def',
        name: 'Defensor Central',
        number: '2',
        roleLabel: 'DFC',
        lineGroup: 'Defensores',
        team: 'A',
        visible: true,
        x: 20,
        z: 50,
        yawDeg: 0,
        keypoints: [
          { id: 'kp1', timeSec: 0, x: 20, z: 50, action: 'recibir' },
          { id: 'kp2', timeSec: 6, x: 35, z: 40, action: 'pasar' },
        ],
      },
      {
        id: 'p_mid',
        name: 'Mediocampista',
        number: '5',
        roleLabel: 'MCD',
        lineGroup: 'Mediocampistas',
        team: 'A',
        visible: true,
        x: 42,
        z: 45,
        yawDeg: 0,
        keypoints: [{ id: 'kp3', timeSec: 0, x: 42, z: 45, action: 'quieto' }],
      },
    ],
    balls: [
      {
        id: 'ball_1',
        label: 'Balón Principal',
        x: 21,
        y: 0.115,
        z: 50,
        color: '#ffffff',
        visible: true,
        keypoints: [
          { id: 'bk1', timeSec: 0, x: 21, y: 0.115, z: 50, style: 'suelo' },
          { id: 'bk2', timeSec: 6, x: 42, y: 0.115, z: 45, style: 'pase' },
        ],
      },
    ],
    objects: [
      {
        id: 'obj_1',
        kind: 'cono',
        label: 'Cono',
        x: 50,
        z: 20,
        rotationDeg: 0,
        scale: 1,
        color: '#C96846',
        visible: true,
      },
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
      environment: 'estadio_profesional',
      lighting: 'noche',
      quality: 'alta',
      clubName: 'Club',
      crestInitials: 'CL',
      stadiumName: 'Arena',
      boardColor: '#0b0e14',
      accentColor: '#C83246',
      showCrowd: true,
      showPerimeterAds: true,
      showScoreboard: true,
      showFloodlights: true,
    },
    savedCameras: [],
    createdAtISO: '2026-12-18T00:00:00.000Z',
    updatedAtISO: '2026-12-18T00:00:00.000Z',
  };
}

describe('tacticalSequenceUtils', () => {
  it('migrates a legacy single-stage project cleanly without losing entities', () => {
    const legacy = makeBaseProject();
    const { project, stages, activeStage, activeStageIndex } = ensureProjectHasStages(legacy);
    assert.equal(stages.length, 1);
    assert.equal(activeStageIndex, 0);
    assert.equal(activeStage.name, 'Animación 1');
    assert.equal(activeStage.players.length, 2);
    assert.equal(activeStage.balls.length, 1);
    assert.equal(activeStage.objects.length, 1);
    assert.equal(project.activeStageId, activeStage.id);
  });

  it('chains stage 2 strictly from stage 1 ending player and ball positions with zero duplicates', () => {
    const { stages } = ensureProjectHasStages(makeBaseProject());
    const st1 = stages[0];
    const st1End = extractEndStateOfStage(st1, 'futbol');
    const st2 = createNextStageFromStage(st1, 1, 'futbol');

    assert.equal(st2.name, 'Animación 2');
    assert.equal(st2.players.length, st1.players.length);
    assert.equal(st2.balls.length, st1.balls.length);

    const defInSt2 = st2.players.find((p) => p.id === 'p_def')!;
    assert.equal(defInSt2.x, st1End.players.p_def.x);
    assert.equal(defInSt2.z, st1End.players.p_def.z);
    assert.equal(defInSt2.keypoints.length, 1);
    assert.equal(defInSt2.keypoints[0].timeSec, 0);

    const ballInSt2 = st2.balls.find((b) => b.id === 'ball_1')!;
    assert.equal(ballInSt2.x, st1End.balls.ball_1.x);
    assert.equal(ballInSt2.z, st1End.balls.ball_1.z);
  });

  it('propagates edited end positions forward while preserving intentional later movement keypoints', () => {
    const { stages } = ensureProjectHasStages(makeBaseProject());
    const st1 = stages[0];
    const st2 = createNextStageFromStage(st1, 1, 'futbol');
    // User adds an intentional end movement in stage 2
    st2.players[0].keypoints.push({
      id: 'st2_move',
      timeSec: 4,
      x: 68,
      z: 30,
      action: 'esprintar',
    });
    // Now user modifies st1 end position for p_def
    const editedSt1 = {
      ...st1,
      players: st1.players.map((p) =>
        p.id === 'p_def'
          ? {
              ...p,
              keypoints: [
                p.keypoints[0],
                { ...p.keypoints[1], x: 39, z: 33 },
              ],
            }
          : p
      ),
    };
    const st3 = createNextStageFromStage(st2, 2, 'futbol');
    const propagated = propagateContinuityFrom([editedSt1, st2, st3], 0, 'futbol');

    const st2Def = propagated[1].players.find((p) => p.id === 'p_def')!;
    assert.equal(st2Def.x, 39);
    assert.equal(st2Def.z, 33);
    assert.equal(st2Def.keypoints.length, 2);
    assert.equal(st2Def.keypoints[1].x, 68);
    assert.equal(st2Def.keypoints[1].z, 30);

    // Stage 3 start reflects Stage 2's intentional end (68, 30)
    const st3Def = propagated[2].players.find((p) => p.id === 'p_def')!;
    assert.equal(st3Def.x, 68);
    assert.equal(st3Def.z, 30);
  });

  it('respects manualStartOverride so unlinked stages keep custom starting positions', () => {
    const { stages } = ensureProjectHasStages(makeBaseProject());
    const st1 = stages[0];
    const st2 = {
      ...createNextStageFromStage(st1, 1, 'futbol'),
      manualStartOverride: true,
    };
    st2.players[0].x = 55;
    st2.players[0].z = 70;
    st2.players[0].keypoints[0].x = 55;
    st2.players[0].keypoints[0].z = 70;

    const synced = applyStartStateFromPreviousStage(st1, { ...st2, manualStartOverride: false }, 'futbol');
    assert.equal(synced.players[0].x, 35);

    const propagated = propagateContinuityFrom([st1, st2], 0, 'futbol');
    assert.equal(propagated[1].players[0].x, 55);
  });

  it('handles duplicate, paste, reorder, and safe delete without emptying sequence', () => {
    const { stages } = ensureProjectHasStages(makeBaseProject());
    const st1 = stages[0];
    const st2 = duplicateStage(st1, 1);
    assert.notEqual(st2.id, st1.id);
    assert.equal(st2.players[0].id, st1.players[0].id);

    const pasted = pasteStageAfter([st1, st2], st1, 0, 'futbol');
    assert.equal(pasted.stages.length, 3);
    assert.equal(pasted.stages[1].id, pasted.insertedStage.id);

    const reordered = reorderStages(pasted.stages, 2, 0, 'futbol');
    assert.equal(reordered[0].id, st2.id);
    assert.equal(reordered[0].order, 0);
    assert.equal(reordered[2].order, 2);

    const del1 = deleteStageById(reordered, st2.id, 'futbol');
    assert.equal(del1.stages.length, 2);
    const delLast = deleteStageById([st1], st1.id, 'futbol');
    assert.equal(delLast.stages.length, 1);
  });

  it('computes sequence timeline offsets and playback statuses accurately', () => {
    const { stages } = ensureProjectHasStages(makeBaseProject());
    const st1 = { ...stages[0], durationSec: 5, pauseAfterSec: 1, speedMultiplier: 1 as const };
    const st2 = { ...createNextStageFromStage(st1, 1, 'futbol'), durationSec: 4, pauseAfterSec: 0.5, speedMultiplier: 2 as const };
    const timeline = computeSequenceTimeline([st1, st2], 1);

    assert.equal(timeline.segments.length, 2);
    assert.equal(timeline.segments[0].startSec, 0);
    assert.equal(timeline.segments[0].endSec, 5);
    assert.equal(timeline.segments[0].pauseEndSec, 6);
    assert.equal(timeline.segments[1].startSec, 6);
    assert.equal(timeline.segments[1].endSec, 10);
    assert.equal(timeline.segments[1].pauseAfterSec, 0);
    assert.equal(timeline.totalDurationSec, 10);
    assert.equal(timeline.segments[1].effectivePlaySec, 2);

    assert.equal(getStageProgressStatus(0, 1), 'completed');
    assert.equal(getStageProgressStatus(1, 1), 'active');
    assert.equal(getStageProgressStatus(2, 1), 'pending');
    assert.equal(getStageProgressStatus(2, 1, true), 'completed');
  });

  it('builds merged project for aggregate analytics and duplicates entire sequence cleanly', () => {
    const base = makeBaseProject();
    const { project, stages } = ensureProjectHasStages(base);
    const st2 = createNextStageFromStage(stages[0], 1, 'futbol', { durationSec: 5 });
    const fullProj = { ...project, stages: [stages[0], st2] };

    const merged = buildSequenceMergedProject(fullProj);
    assert.equal(merged.durationSec, 11);
    assert.equal(merged.players.find((p) => p.id === 'p_def')!.keypoints.length, 3);

    const dupProj = duplicateProjectWithSequence(fullProj);
    assert.notEqual(dupProj.id, fullProj.id);
    assert.equal(dupProj.stages!.length, 2);
    assert.notEqual(dupProj.stages![0].id, fullProj.stages![0].id);
  });

  it('toggles stationary/moving state, speedType, and rescales duration cleanly', () => {
    const { stages } = ensureProjectHasStages(makeBaseProject());
    const st = stages[0];
    const stationary = togglePlayerStationaryInStage(st, 'p_def', true);
    const pDef = stationary.players.find((p) => p.id === 'p_def')!;
    assert.equal(pDef.locked, true);
    assert.equal(pDef.keypoints.length, 1);

    const faster = setPlayerStageSpeedType(st, 'p_def', 'sprint');
    assert.equal(faster.players.find((p) => p.id === 'p_def')!.keypoints[0].speedType, 'sprint');

    const rescaled = rescaleStageDuration(st, 12, true);
    assert.equal(rescaled.durationSec, 12);
    assert.equal(rescaled.players.find((p) => p.id === 'p_def')!.keypoints[1].timeSec, 12);
  });
});
