// Arcade kart motion: grippy velocity with a deliberate drift state.
// Holding drift through a bend banks charge; letting go spends it as
// a boost whose strength matches how long the slide lasted.
import {
  locate, pointAt, TRACK_LENGTH, LOOP_SAMPLE_COUNT, ROAD_HALF,
} from './track-shape.js';
import { clamp, wrapAngle } from './seeded-random.js';

export const BASE_TOP_SPEED = 33;

export function forwardOf(heading) {
  return { x: Math.sin(heading), z: Math.cos(heading) };
}

export function makeRacer(def, slot) {
  const at = pointAt(-10 - Math.floor(slot / 2) * 7.5, slot % 2 === 0 ? -3.1 : 3.1);
  return {
    ...def,
    slot,
    x: at.x, z: at.z,
    heading: Math.atan2(at.tx, at.tz),
    vx: 0, vz: 0, speed: 0,
    steerVisual: 0, yawOffset: 0,
    drifting: false, driftDir: 0, driftCharge: 0,
    boostTime: 0, boostPower: 0,
    spinTime: 0, spinAngle: 0,
    shieldTime: 0, stickyTime: 0, ghostTime: 0,
    item: null, itemTimer: 0,
    s: -10 - Math.floor(slot / 2) * 7.5, total: -10 - Math.floor(slot / 2) * 7.5,
    hint: at.index, lateral: slot % 2 === 0 ? -3.1 : 3.1,
    onShortcut: false, place: slot + 1,
    finished: false, finishTime: Infinity,
    wallBump: 0, padCooldown: 0,
    ai: def.ai || null,
    mesh: null,
  };
}

export function respawn(racer) {
  const at = pointAt(racer.s, 0);
  racer.x = at.x; racer.z = at.z;
  racer.heading = Math.atan2(at.tx, at.tz);
  const f = forwardOf(racer.heading);
  racer.vx = f.x * 9; racer.vz = f.z * 9;
  racer.spinTime = 0; racer.drifting = false; racer.driftCharge = 0;
  racer.ghostTime = 1.2; racer.hint = at.index;
}

function applyBoost(racer, seconds, power) {
  racer.boostTime = Math.max(racer.boostTime, seconds);
  racer.boostPower = Math.max(racer.boostPower, power);
}
export { applyBoost };

export function spinOut(racer) {
  if (racer.spinTime > 0 || racer.ghostTime > 0) return false;
  racer.spinTime = 1.15;
  racer.spinAngle = 0;
  racer.drifting = false;
  racer.driftCharge = 0;
  racer.boostTime = 0;
  return true;
}

// Advance one kart. `drive` is {throttle, steer, drift}; events the
// caller may want to sonify are returned as flags on the racer.
export function stepKart(racer, drive, dt, events) {
  const f = forwardOf(racer.heading);
  const forwardSpeed = racer.vx * f.x + racer.vz * f.z;
  racer.speed = forwardSpeed;
  racer.wallBump = Math.max(0, racer.wallBump - dt);
  racer.padCooldown = Math.max(0, racer.padCooldown - dt);
  racer.shieldTime = Math.max(0, racer.shieldTime - dt);
  racer.stickyTime = Math.max(0, racer.stickyTime - dt);
  racer.ghostTime = Math.max(0, racer.ghostTime - dt);
  racer.boostTime = Math.max(0, racer.boostTime - dt);
  if (racer.boostTime === 0) racer.boostPower = 0;

  if (racer.spinTime > 0) {
    racer.spinTime -= dt;
    racer.spinAngle += dt * (Math.PI * 2 / 1.15);
    // One full spin, then a grace window: a second hit cannot chain.
    if (racer.spinTime <= 0) {
      racer.spinTime = 0;
      racer.spinAngle = 0;
      racer.ghostTime = Math.max(racer.ghostTime, 1.1);
    }
    racer.vx *= Math.pow(0.12, dt);
    racer.vz *= Math.pow(0.12, dt);
    racer.x += racer.vx * dt;
    racer.z += racer.vz * dt;
    updateProgress(racer);
    return;
  }

  // Drift entry needs speed and a steering lean; it locks a direction.
  const wantDrift = drive.drift && Math.abs(drive.steer) > 0.25 && forwardSpeed > 13;
  if (wantDrift && !racer.drifting) {
    racer.drifting = true;
    racer.driftDir = Math.sign(drive.steer);
    racer.driftCharge = 0;
  }
  if (racer.drifting) {
    if (!drive.drift || forwardSpeed < 8) {
      // Release: banked charge becomes the boost, in three tiers.
      const charge = racer.driftCharge;
      if (charge > 0.85) { applyBoost(racer, 1.5, 15); events.driftBoost = 3; }
      else if (charge > 0.45) { applyBoost(racer, 1.0, 11); events.driftBoost = 2; }
      else if (charge > 0.18) { applyBoost(racer, 0.55, 7); events.driftBoost = 1; }
      racer.drifting = false;
      racer.driftCharge = 0;
    } else {
      racer.driftCharge = Math.min(1.2, racer.driftCharge + dt * 0.62);
    }
  }

  const topSpeed = (racer.topSpeed || BASE_TOP_SPEED) +
    (racer.boostTime > 0 ? racer.boostPower : 0);
  const stickyCap = racer.stickyTime > 0 ? 13 : Infinity;

  // Steering authority grows with speed, then eases at the top end.
  const speedRatio = clamp(Math.abs(forwardSpeed) / BASE_TOP_SPEED, 0, 1.25);
  let turnRate = 1.85 * clamp(speedRatio * 1.6, 0, 1) * (1 - speedRatio * 0.22);
  if (racer.drifting) turnRate *= 1.55;
  // While drifting, steering into the slide tightens it and steering
  // out widens it, but the locked direction never flips mid-slide.
  const effectiveSteer = racer.drifting
    ? racer.driftDir * clamp(0.75 + drive.steer * racer.driftDir * 0.45, 0.35, 1.25)
    : drive.steer;
  racer.heading += effectiveSteer * turnRate * dt * (forwardSpeed < -0.5 ? -1 : 1);
  racer.steerVisual += (drive.steer - racer.steerVisual) * Math.min(1, dt * 10);
  const targetYaw = racer.drifting ? racer.driftDir * 0.52 : 0;
  racer.yawOffset += (targetYaw - racer.yawOffset) * Math.min(1, dt * 7);

  const nf = forwardOf(racer.heading);
  // Engine and brake along the nose.
  if (drive.throttle > 0) {
    const accel = racer.boostTime > 0 ? 30 : 21;
    if (forwardSpeed < Math.min(topSpeed, stickyCap)) {
      racer.vx += nf.x * accel * dt;
      racer.vz += nf.z * accel * dt;
    }
  } else if (drive.throttle < 0) {
    if (forwardSpeed > 1) {
      racer.vx -= nf.x * 34 * dt;
      racer.vz -= nf.z * 34 * dt;
    } else if (forwardSpeed > -9) {
      racer.vx -= nf.x * 13 * dt;
      racer.vz -= nf.z * 13 * dt;
    }
  }
  if (racer.boostTime > 0 && forwardSpeed < topSpeed) {
    racer.vx += nf.x * 26 * dt;
    racer.vz += nf.z * 26 * dt;
  }

  // Grip: bleed sideways velocity hard, gently while drifting.
  const side = { x: nf.z, z: -nf.x };
  const lateralSpeed = racer.vx * side.x + racer.vz * side.z;
  const grip = racer.drifting ? 2.1 : 9.5;
  const bleed = lateralSpeed * (1 - Math.exp(-grip * dt));
  racer.vx -= side.x * bleed;
  racer.vz -= side.z * bleed;

  // Drag and the sticky-syrup ceiling.
  const drag = drive.throttle === 0 ? 0.55 : 0.16;
  const keep = Math.exp(-drag * dt);
  racer.vx *= keep; racer.vz *= keep;
  const speedNow = Math.hypot(racer.vx, racer.vz);
  const cap = Math.min(topSpeed + 4, stickyCap + (racer.boostTime > 0 ? 8 : 0));
  if (speedNow > cap) {
    racer.vx *= cap / speedNow;
    racer.vz *= cap / speedNow;
  }

  // The conveyor belt hauls karts along: quicker, but the syrup slick
  // and narrow walls make the shortcut a gamble, not a gift.
  if (racer.onShortcut && forwardSpeed > 4) {
    racer.vx += nf.x * 17 * dt;
    racer.vz += nf.z * 17 * dt;
  }

  racer.x += racer.vx * dt;
  racer.z += racer.vz * dt;
  collideWithRails(racer, events);
  updateProgress(racer);

  // Riding the kerb rumbles and scrubs a little speed: the fast line
  // clips the apex, it does not live on the paint.
  racer.onKerb = !racer.onShortcut &&
    Math.abs(racer.lateral) > ROAD_HALF - 1.35 && Math.abs(forwardSpeed) > 12;
  if (racer.onKerb) {
    racer.vx *= Math.exp(-0.5 * dt);
    racer.vz *= Math.exp(-0.5 * dt);
    events.kerb = true;
  }
}

function collideWithRails(racer, events) {
  const here = locate(racer.x, racer.z, racer.hint);
  const limit = here.half - 1.05;
  if (here.dist > limit && here.dist > 0.001) {
    const pushX = (racer.x - here.cx) / here.dist;
    const pushZ = (racer.z - here.cz) / here.dist;
    racer.x = here.cx + pushX * limit;
    racer.z = here.cz + pushZ * limit;
    const outward = racer.vx * pushX + racer.vz * pushZ;
    if (outward > 0) {
      racer.vx -= pushX * outward * 1.35;
      racer.vz -= pushZ * outward * 1.35;
      racer.vx *= 0.86; racer.vz *= 0.86;
      if (outward > 5 && racer.wallBump === 0) {
        racer.wallBump = 0.35;
        events.wallHit = outward;
      }
    }
  }
  racer.located = here;
}

export function updateProgress(racer) {
  const here = locate(racer.x, racer.z, racer.hint);
  racer.located = here;
  if (!here.onShortcut) racer.hint = here.index;
  else {
    // Keep the loop search window travelling with the belt so the
    // exit merge is inside it when the kart rejoins the road.
    racer.hint = Math.floor(here.s / TRACK_LENGTH * LOOP_SAMPLE_COUNT) % LOOP_SAMPLE_COUNT;
  }
  racer.lateral = here.lateral;
  racer.onShortcut = here.onShortcut;
  let delta = here.s - racer.s;
  // A jump larger than half the circuit is the start-line wrap.
  if (delta > TRACK_LENGTH / 2) delta -= TRACK_LENGTH;
  if (delta < -TRACK_LENGTH / 2) delta += TRACK_LENGTH;
  delta = clamp(delta, -4, 4);
  racer.total += delta;
  racer.s = here.s;
}

export function headingToward(fromX, fromZ, toX, toZ) {
  return Math.atan2(toX - fromX, toZ - fromZ);
}
export { wrapAngle };
