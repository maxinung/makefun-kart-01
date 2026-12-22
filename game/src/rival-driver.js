// Rival brains: follow a personal racing line, brake for the sharp
// stuff, drift the long bends, and occasionally brave the conveyor.
import {
  pointAt, shortcutPointAt, bendAhead,
  SHORTCUT_FROM, SHORTCUT_TO, TRACK_LENGTH,
} from './track-shape.js';
import { headingToward } from './kart-physics.js';
import { clamp, wrapAngle } from './seeded-random.js';

export const RIVAL_DEFS = [
  { name: 'FIZZO', color: 0x0e9db8, accent: 0xffc21c, plate: 'F',
    ai: { pace: 32.6, line: -1.8, nerve: 0.9, shortcutFan: true, driftFan: true } },
  { name: 'LEMMY', color: 0xf5b800, accent: 0xe63b7a, plate: 'L',
    ai: { pace: 31.8, line: 2.2, nerve: 0.75, shortcutFan: false, driftFan: true } },
  { name: 'GRAPE', color: 0x7c3aed, accent: 0x12c98f, plate: 'G',
    ai: { pace: 32.2, line: 0.6, nerve: 0.82, shortcutFan: true, driftFan: false } },
  { name: 'COLA-9', color: 0x8a5a3b, accent: 0xff4769, plate: '9',
    ai: { pace: 31.2, line: -2.8, nerve: 0.68, shortcutFan: false, driftFan: false } },
  { name: 'MINTY', color: 0x0bbf8a, accent: 0x5e35c9, plate: 'M',
    ai: { pace: 32.9, line: 1.4, nerve: 0.94, shortcutFan: false, driftFan: true } },
  { name: 'BERRY', color: 0xd81f4e, accent: 0xffffff, plate: 'B',
    ai: { pace: 31.5, line: -0.8, nerve: 0.72, shortcutFan: true, driftFan: false } },
  { name: 'TANGY', color: 0xf07600, accent: 0x0e9db8, plate: 'T',
    ai: { pace: 30.8, line: 3.0, nerve: 0.62, shortcutFan: false, driftFan: true } },
];

function aheadOnLoop(racer, gap) {
  const look = 11 + Math.abs(racer.speed) * 0.42;
  const wander = Math.sin(racer.total * 0.018 + racer.slot * 2.1) * 1.5;
  return pointAt(racer.s + look, clamp(racer.ai.line + wander, -4.6, 4.6));
}

function shortcutTarget(racer) {
  // Steer for the belt mouth, then along it, then back to the loop.
  if (!racer.onShortcut && racer.s < SHORTCUT_FROM - 4) {
    const mouth = shortcutPointAt(0.04, 0);
    return { x: mouth.x, z: mouth.z };
  }
  const span = SHORTCUT_TO - SHORTCUT_FROM;
  const t = clamp((racer.s - SHORTCUT_FROM) / span, 0, 1);
  const onBelt = shortcutPointAt(Math.min(1, t + 0.16), 0);
  return { x: onBelt.x, z: onBelt.z };
}

export function rivalDrive(racer, player, raceTime, hazards) {
  const ai = racer.ai;
  // Gentle rubber-banding keeps the pack honest without feeling rigged.
  const gap = player.total - racer.total;
  const band = clamp(gap * 0.006, -1.5, 2.1);
  racer.topSpeed = ai.pace + band;

  const nearShortcut = racer.s > SHORTCUT_FROM - 46 && racer.s < SHORTCUT_TO + 6 &&
    racer.total > 0;
  const wantsShortcut = ai.shortcutFan && nearShortcut &&
    Math.floor(racer.total / TRACK_LENGTH) !== 1; // lap 2 they play safe
  let target = wantsShortcut ? shortcutTarget(racer) : aheadOnLoop(racer, gap);

  // Sidestep syrup slicks and dropped hazards when they loom close.
  for (const hazard of hazards) {
    const dx = hazard.x - racer.x, dz = hazard.z - racer.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 15 && dist > 0.1) {
      const side = (dx * Math.cos(racer.heading) - dz * Math.sin(racer.heading)) > 0 ? -1 : 1;
      target = {
        x: target.x + Math.cos(racer.heading) * side * 4.5,
        z: target.z - Math.sin(racer.heading) * side * 4.5,
      };
    }
  }

  const desired = headingToward(racer.x, racer.z, target.x, target.z);
  const diff = wrapAngle(desired - racer.heading);
  const steer = clamp(diff * 2.4, -1, 1);

  const bend = Math.abs(bendAhead(racer.s + 6, 26));
  const bendFar = Math.abs(bendAhead(racer.s + 26, 30));
  let throttle = 1;
  const safeSpeed = 34 - Math.max(bend, bendFar * 0.85) * 17 * (1.15 - ai.nerve * 0.35);
  if (racer.speed > safeSpeed && bend > 0.32) throttle = racer.speed > safeSpeed + 6 ? -0.6 : 0.15;
  if (Math.abs(diff) > 1.15 && racer.speed > 16) throttle = -0.4;

  const drift = ai.driftFan && bend > 0.42 && racer.speed > 19 && Math.abs(diff) > 0.16;
  return { throttle, steer, drift };
}

// Rivals spend items on a loose timer once they are holding one.
export function rivalWantsItem(racer, dt, random) {
  if (!racer.item) { racer.itemTimer = 0; return false; }
  racer.itemTimer += dt;
  const patience = racer.item === 'shield' ? 0.4 : 1.6 + (racer.slot % 3);
  if (racer.itemTimer > patience && random() < dt * 0.8) {
    racer.itemTimer = 0;
    return true;
  }
  return false;
}
