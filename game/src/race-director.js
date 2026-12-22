// Race flow: grid, countdown, live places, lap calls, boost pads,
// kart-to-kart bumps and the finish. Driving itself lives elsewhere.
import { TRACK_LENGTH, TOTAL_LAPS } from './track-shape.js';
import { makeRacer, stepKart, applyBoost, respawn } from './kart-physics.js';
import { RIVAL_DEFS, rivalDrive, rivalWantsItem } from './rival-driver.js';

export const PLAYER_DEF = {
  name: 'YOU', color: 0xff5d8f, accent: 0x22c8e5, plate: '★', isPlayer: true,
};

export class RaceDirector {
  constructor(pads, items, random, hooks) {
    this.pads = pads;
    this.items = items;
    this.random = random;
    this.hooks = hooks; // {banner, toast, sound, confetti, onPlayerFinish}
    this.state = 'menu'; // menu | countdown | racing | finished
    this.countdown = 0;
    this.lastCount = 4;
    this.raceTime = 0;
    this.paused = false;
    this.buildField();
  }

  buildField() {
    // Player starts fifth: close enough to fight, far enough to chase.
    const order = [
      RIVAL_DEFS[4], RIVAL_DEFS[0], RIVAL_DEFS[2], RIVAL_DEFS[1],
      PLAYER_DEF,
      RIVAL_DEFS[5], RIVAL_DEFS[3], RIVAL_DEFS[6],
    ];
    this.racers = order.map((def, slot) => makeRacer(def, slot));
    this.player = this.racers.find((r) => r.isPlayer);
    this.updatePlaces();
  }

  reset() {
    const meshes = this.racers.map((r) => r.mesh);
    this.buildField();
    this.racers.forEach((racer, i) => { racer.mesh = meshes[i]; });
    this.raceTime = 0;
    this.state = 'menu';
    this.paused = false;
  }

  startCountdown() {
    this.state = 'countdown';
    this.countdown = 3.6;
    this.lastCount = 4;
    this.raceTime = 0;
  }

  updatePlaces() {
    const sorted = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.total - a.total;
    });
    sorted.forEach((racer, i) => { racer.place = i + 1; });
    this.standings = sorted;
    return sorted;
  }

  lapOf(racer) {
    return Math.min(TOTAL_LAPS, Math.max(1, Math.floor(racer.total / TRACK_LENGTH) + 1));
  }

  step(dt, playerDrive) {
    if (this.paused) return;
    if (this.state === 'countdown') {
      this.countdown -= dt;
      const count = Math.ceil(this.countdown - 0.6);
      if (count !== this.lastCount && count >= 0) {
        this.lastCount = count;
        this.hooks.banner(count === 0 ? 'GO!' : String(count));
        this.hooks.sound('beep', count === 0);
        if (count === 0) {
          this.state = 'racing';
          setTimeout(() => this.hooks.banner(''), 750);
        }
      }
      return;
    }
    if (this.state !== 'racing' && this.state !== 'finished') return;
    this.raceTime += dt; // clock keeps running for late finishers

    const playerLapBefore = this.lapOf(this.player);
    for (const racer of this.racers) {
      const events = {};
      let drive;
      if (racer.isPlayer) {
        drive = this.state === 'finished'
          ? rivalDrive({ ...racer, ai: { pace: 29, line: 0, nerve: 0.8, shortcutFan: false, driftFan: false } }, this.player, this.raceTime, [])
          : playerDrive;
        if (playerDrive.respawn && this.state === 'racing') respawn(racer);
        if (playerDrive.item && this.state === 'racing') this.items.useItem(racer);
      } else {
        drive = rivalDrive(racer, this.player, this.raceTime, this.items.hazards());
        if (rivalWantsItem(racer, dt, this.random)) this.items.useItem(racer);
      }
      if (racer.finished && !racer.isPlayer) drive = { ...drive, throttle: 0.55 };
      stepKart(racer, drive, dt, events);
      if (events.driftBoost && racer.isPlayer) this.hooks.sound('boost');
      if (events.wallHit && racer.isPlayer) this.hooks.sound('thud');
      this.checkPads(racer);
      if (racer.located && racer.located.dist > 30) respawn(racer);
      if (!racer.finished && racer.total >= TRACK_LENGTH * TOTAL_LAPS) {
        racer.finished = true;
        racer.finishTime = this.raceTime;
        if (racer.isPlayer) this.finishRace();
      }
    }
    this.bumpKarts();
    this.items.update(dt, this.racers);
    this.updatePlaces();

    const playerLap = this.lapOf(this.player);
    if (this.state === 'racing' && playerLap > playerLapBefore) {
      if (playerLap === TOTAL_LAPS) {
        this.hooks.toast('FINAL LAP!');
        this.hooks.sound('beep', true);
      } else {
        this.hooks.toast('LAP ' + playerLap + ' — ' + this.placeWord());
      }
    }
  }

  placeWord() {
    const p = this.player.place;
    return p === 1 ? 'YOU LEAD!' : 'P' + p + ' OF 8';
  }

  checkPads(racer) {
    if (racer.padCooldown > 0) return;
    for (const pad of this.pads) {
      if (Math.hypot(racer.x - pad.x, racer.z - pad.z) < 4.6) {
        applyBoost(racer, 1.15, 13);
        racer.padCooldown = 1.6;
        if (racer.isPlayer) {
          this.hooks.sound('boost');
          this.hooks.toast('FIZZ PAD!', 0.9);
        }
        return;
      }
    }
  }

  bumpKarts() {
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i], b = this.racers[j];
        const dx = b.x - a.x, dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.01 && dist < 2.6) {
          const push = (2.6 - dist) / 2;
          const nx = dx / dist, nz = dz / dist;
          a.x -= nx * push; a.z -= nz * push;
          b.x += nx * push; b.z += nz * push;
          const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
          if (rel < 0) {
            a.vx += nx * rel * 0.42; a.vz += nz * rel * 0.42;
            b.vx -= nx * rel * 0.42; b.vz -= nz * rel * 0.42;
            if ((a.isPlayer || b.isPlayer) && Math.abs(rel) > 6) this.hooks.sound('thud');
          }
        }
      }
    }
  }

  finishRace() {
    this.state = 'finished';
    this.updatePlaces();
    // Project unfinished rivals so the results sheet is complete.
    for (const racer of this.racers) {
      if (!racer.finished) {
        const remaining = TRACK_LENGTH * TOTAL_LAPS - racer.total;
        racer.projectedTime = this.raceTime + remaining / 27;
      }
    }
    this.hooks.onPlayerFinish(this.player, this.standings);
  }
}
