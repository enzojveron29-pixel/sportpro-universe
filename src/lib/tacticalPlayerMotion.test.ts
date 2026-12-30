import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { advancePlayerMotion } from './tacticalPlayerMotion';

describe('tacticalPlayerMotion', () => {
  it('moves toward the timeline target across playback frames instead of snapping', () => {
    const start = {
      x: 0,
      z: 0,
      yaw: 0,
      phase: 0,
      speed: 0,
      resting: 0,
    };
    const target = {
      x: 10,
      z: 0,
      yaw: Math.PI / 2,
      speed: 5,
      distancePhase: 0,
      playing: true,
      snap: false,
    };

    const firstFrame = advancePlayerMotion(start, target, 1 / 60);
    assert.ok(firstFrame.x > start.x);
    assert.ok(firstFrame.x < target.x);

    let motion = start;
    for (let frame = 0; frame < 120; frame += 1) {
      motion = advancePlayerMotion(motion, target, 1 / 60);
    }
    assert.ok(motion.x > 9.9);
  });

  it('snaps only when an explicit timeline seek requests it', () => {
    const previous = { x: 0, z: 0, yaw: 0, phase: 0, speed: 0, resting: 0 };
    const target = {
      x: 12,
      z: -4,
      yaw: 0.5,
      speed: 0,
      distancePhase: 0,
      playing: true,
      snap: false,
    };
    const followed = advancePlayerMotion(previous, target, 1 / 60);
    assert.notDeepEqual([followed.x, followed.z], [target.x, target.z]);
    const motion = advancePlayerMotion(previous, { ...target, snap: true }, 1 / 60);
    assert.deepEqual([motion.x, motion.z], [12, -4]);
  });
});
