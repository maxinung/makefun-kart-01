// Crates on the circuit and the four things inside them. Karts running
// at the back draw stronger cards, so a race is never settled early.
import { pointAt, shortcutPointAt, CRATE_ROWS, CRATE_LATERALS } from './track-shape.js';
import { crateTexture } from './canvas-textures.js';
import { applyBoost, spinOut, forwardOf } from './kart-physics.js';
import { pickWeighted } from './seeded-random.js';
import {
  glossyPaint, brushedMetal, glowingTrim,
} from './materials-and-light.js';

const THREE = window.THREE;

export const ITEM_INFO = {
  burst: { label: 'SODA BURST', color: '#ff9f1c' },
  shield: { label: 'BUBBLE SHIELD', color: '#22c8e5' },
  syrup: { label: 'SYRUP SLICK', color: '#9b5de5' },
  cap: { label: 'BOTTLE CAP', color: '#ff4769' },
};

// Comeback table: the further back you run, the better the draw.
function drawItem(place, random) {
  const back = (place - 1) / 7; // 0 leading, 1 last
  return pickWeighted(random, [
    { value: 'burst', weight: 1.2 + back * 4.2 },
    { value: 'shield', weight: 3.4 - back * 1.4 },
    { value: 'syrup', weight: 3.8 - back * 2.4 },
    { value: 'cap', weight: 0.8 + back * 3.6 },
  ]);
}

export class ItemSystem {
  constructor(scene, random, hooks) {
    this.scene = scene;
    this.random = random;
    this.hooks = hooks; // {onPickup, onUse, onHit, onSplat}
    this.crates = [];
    this.puddles = [];
    this.caps = [];
    this.time = 0;
    const tex = crateTexture();
    const addCrate = (x, z, phase) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 2.15, 2.15),
        glossyPaint(0xffffff, {
          map: tex, emissive: 0x8a5a12, emissiveIntensity: 0.55,
          transparent: true, opacity: 0.97, roughness: 0.35,
        }),
      );
      mesh.position.set(x, 1.55, z);
      mesh.castShadow = true;
      // Glowing core and a tilted halo ring so a crate reads as a
      // pickup from halfway down the straight.
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.62), glowingTrim(0xffe14d, 1.15),
      );
      mesh.add(core);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.85, 0.09, 8, 30), glowingTrim(0x3dffc8, 0.9),
      );
      halo.rotation.x = Math.PI / 2.6;
      mesh.add(halo);
      scene.add(mesh);
      this.crates.push({ x, z, mesh, phase, cooldown: 0 });
    };
    CRATE_ROWS.forEach((s, row) => {
      CRATE_LATERALS.forEach((lateral, i) => {
        const at = pointAt(s, lateral);
        addCrate(at.x, at.z, row * 1.7 + i * 0.9);
      });
    });
    for (const t of [0.3, 0.68]) {
      const at = shortcutPointAt(t, t < 0.5 ? -1.8 : 1.8);
      addCrate(at.x, at.z, t * 9);
    }
    // One permanent syrup slick guards the middle of the conveyor.
    const slick = shortcutPointAt(0.5, 0.4);
    this.dropPuddle(slick.x, slick.z, null, true);
  }

  dropPuddle(x, z, owner, permanent = false) {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(3.1, 22),
      glossyPaint(0x7b2dbe, {
        roughness: 0.12, emissive: 0x2c0a4a, emissiveIntensity: 0.8,
        transparent: true, opacity: 0.9,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.06, z);
    const shine = new THREE.Mesh(
      new THREE.CircleGeometry(1.5, 18),
      new THREE.MeshBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.55 }),
    );
    shine.rotation.x = -Math.PI / 2;
    shine.position.set(x - 0.7, 0.075, z - 0.5);
    this.scene.add(mesh, shine);
    this.puddles.push({ x, z, mesh, shine, owner, age: 0, permanent });
  }

  launchCap(owner) {
    const f = forwardOf(owner.heading);
    const mesh = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.95, 0.42, 24),
      brushedMetal(0xff4769, { roughness: 0.3, emissive: 0x550f22 }),
    );
    cap.castShadow = true;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.44, 0.16),
        brushedMetal(0xb81f45, { roughness: 0.35 }),
      );
      ridge.position.set(Math.cos(a) * 0.94, 0, Math.sin(a) * 0.94);
      mesh.add(ridge);
    }
    const star = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.5, 5),
      glowingTrim(0xffe14d, 0.75),
    );
    mesh.add(cap, star);
    mesh.position.set(owner.x + f.x * 2.6, 1.1, owner.z + f.z * 2.6);
    this.scene.add(mesh);
    this.caps.push({
      x: mesh.position.x, z: mesh.position.z,
      vx: f.x * 52 + owner.vx * 0.35, vz: f.z * 52 + owner.vz * 0.35,
      owner, mesh, life: 4.2,
    });
  }

  useItem(racer) {
    const item = racer.item;
    if (!item) return false;
    racer.item = null;
    if (item === 'burst') applyBoost(racer, 2.1, 14);
    else if (item === 'shield') racer.shieldTime = 9;
    else if (item === 'syrup') {
      const f = forwardOf(racer.heading);
      this.dropPuddle(racer.x - f.x * 3.4, racer.z - f.z * 3.4, racer);
    } else if (item === 'cap') this.launchCap(racer);
    this.hooks.onUse(racer, item);
    return true;
  }

  // A hit lands unless a bubble shield eats it. Returns what happened.
  landHit(victim, source) {
    if (victim.ghostTime > 0 || victim.spinTime > 0) return 'ignored';
    if (victim.shieldTime > 0) {
      victim.shieldTime = 0;
      this.hooks.onHit(victim, source, true);
      return 'shielded';
    }
    if (spinOut(victim)) {
      this.hooks.onHit(victim, source, false);
      return 'spun';
    }
    return 'ignored';
  }

  update(dt, racers) {
    this.time += dt;
    for (const crate of this.crates) {
      crate.cooldown = Math.max(0, crate.cooldown - dt);
      crate.mesh.visible = crate.cooldown === 0;
      crate.mesh.rotation.y += dt * 2.4;
      crate.mesh.rotation.x = Math.sin(this.time * 2 + crate.phase) * 0.22;
      crate.mesh.position.y = 1.55 + Math.sin(this.time * 3 + crate.phase) * 0.28;
      if (crate.cooldown > 0) continue;
      for (const racer of racers) {
        if (racer.item || racer.finished) continue;
        if (Math.hypot(racer.x - crate.x, racer.z - crate.z) < 2.5) {
          racer.item = drawItem(racer.place, this.random);
          crate.cooldown = 7;
          this.hooks.onPickup(racer, crate);
          break;
        }
      }
    }

    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const puddle = this.puddles[i];
      puddle.age += dt;
      if (!puddle.permanent && puddle.age > 26) {
        this.scene.remove(puddle.mesh, puddle.shine);
        this.puddles.splice(i, 1);
        continue;
      }
      for (const racer of racers) {
        if (racer === puddle.owner && puddle.age < 1.4) continue;
        if (racer.stickyTime > 0 || racer.spinTime > 0) continue;
        if (Math.hypot(racer.x - puddle.x, racer.z - puddle.z) < 3.0) {
          if (racer.shieldTime > 0) {
            racer.shieldTime = 0;
            this.hooks.onHit(racer, 'syrup', true);
          } else {
            racer.stickyTime = 1.7;
            racer.vx *= 0.55; racer.vz *= 0.55;
            this.hooks.onSplat(racer);
          }
        }
      }
    }

    for (let i = this.caps.length - 1; i >= 0; i--) {
      const cap = this.caps[i];
      cap.life -= dt;
      // Mild homing toward the nearest kart ahead of the thrower.
      let target = null, bestScore = Infinity;
      for (const racer of racers) {
        if (racer === cap.owner || racer.finished) continue;
        const dx = racer.x - cap.x, dz = racer.z - cap.z;
        const dist = Math.hypot(dx, dz);
        const ahead = (dx * cap.vx + dz * cap.vz) > 0;
        if (ahead && dist < 58 && dist < bestScore) { bestScore = dist; target = racer; }
      }
      if (target) {
        const dx = target.x - cap.x, dz = target.z - cap.z;
        const dist = Math.hypot(dx, dz) || 1;
        const speed = Math.hypot(cap.vx, cap.vz);
        const steer = 2.6 * dt;
        cap.vx += (dx / dist * speed - cap.vx) * steer;
        cap.vz += (dz / dist * speed - cap.vz) * steer;
      }
      cap.x += cap.vx * dt;
      cap.z += cap.vz * dt;
      cap.mesh.position.set(cap.x, 1.1 + Math.sin(this.time * 14) * 0.12, cap.z);
      cap.mesh.rotation.y += dt * 16;
      let dead = cap.life <= 0;
      for (const racer of racers) {
        if (racer === cap.owner) continue;
        if (Math.hypot(racer.x - cap.x, racer.z - cap.z) < 2.3) {
          this.landHit(racer, 'cap');
          dead = true;
          break;
        }
      }
      if (dead) {
        this.scene.remove(cap.mesh);
        this.caps.splice(i, 1);
      }
    }
  }

  hazards() {
    return this.puddles;
  }
}
