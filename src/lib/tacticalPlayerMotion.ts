import type { PlayerActionType } from './tacticalArenaUtils';

export interface PlayerMotion {
  x: number;
  z: number;
  yaw: number;
  phase: number;
  speed: number;
  resting: number;
}

interface MotionTarget {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  distancePhase: number;
  playing: boolean;
  snap: boolean;
}

const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const stride = (speed: number) => speed > 5.8 ? 3.1 : speed > 2.5 ? 2.35 : 1.45;

// The editor's target stays exact; this state only controls the visible athlete.
// Gait phase advances with distance, so feet do not cycle while the player is stopped.
export function advancePlayerMotion(previous: PlayerMotion | undefined, target: MotionTarget, dt: number): PlayerMotion {
  if (!previous || target.snap) {
    const distance = target.distancePhase / (1.65 * Math.PI);
    return {
      x: target.x, z: target.z, yaw: target.yaw,
      phase: distance / stride(target.speed) * Math.PI * 2,
      speed: target.playing ? target.speed : 0, resting: 0,
    };
  }
  const next = { ...previous };
  const dx = target.x - previous.x, dz = target.z - previous.z;
  const distance = Math.hypot(dx, dz);
  let travelled = 0;
  let desiredYaw = target.yaw;
  if (target.playing) {
    // Follow the evaluated timeline smoothly instead of snapping to its latest
    // frame. This also absorbs delayed React frames and stage transitions.
    const follow = 1 - Math.exp(-14 * Math.max(0.001, dt));
    next.x += dx * follow;
    next.z += dz * follow;
    travelled = Math.hypot(next.x - previous.x, next.z - previous.z);
    next.speed += (target.speed - next.speed) * (1 - Math.exp(-12 * dt));
  } else if (distance > 0.018) {
    desiredYaw = Math.atan2(dx, dz);
    // Accelerate toward the dragged position and brake as the athlete approaches it.
    const facingError = Math.abs(angleDelta(previous.yaw, desiredYaw));
    const alignment = Math.max(0, Math.cos(facingError * 0.7));
    const wanted = Math.min(10.5, distance * 7) * alignment;
    next.speed += clamp(wanted - next.speed, -20 * dt, 16 * dt);
    travelled = Math.min(distance, next.speed * dt);
    next.x += dx / distance * travelled;
    next.z += dz / distance * travelled;
  } else {
    next.x = target.x; next.z = target.z;
    next.speed *= Math.exp(-15 * dt);
  }
  next.resting = travelled > 0.001 ? 0 : previous.resting + dt;
  if (!target.playing && distance <= 0.018 && next.resting < 0.25) desiredYaw = previous.yaw;
  const turn = angleDelta(previous.yaw, desiredYaw);
  next.yaw = previous.yaw + clamp(turn, -10 * dt, 10 * dt);
  next.phase += travelled / stride(Math.max(next.speed, 0.1)) * Math.PI * 2;
  // Keep long editing sessions numerically stable.
  if (next.phase > Math.PI * 2000) next.phase %= Math.PI * 2;
  return next;
}

export function motionAction(motion: PlayerMotion, targetAction: PlayerActionType, playing: boolean): PlayerActionType {
  if (playing) return targetAction;
  if (motion.speed > 5.8) return 'esprintar';
  if (motion.speed > 2.5) return 'correr';
  if (motion.speed > 0.35) return 'caminar';
  return targetAction;
}
