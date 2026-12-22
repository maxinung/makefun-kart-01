// A small pooled particle system: drift smoke, boost sparkles, pickup
// bursts and finish confetti all share the same instanced spheres.
const THREE = window.THREE;
const MAX = 420;

export class ParticlePool {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.32, 8, 6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92 }),
      MAX,
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.items = Array.from({ length: MAX }, () => ({
      life: 0, maxLife: 1, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0,
      size: 1, grow: 0, gravity: 0,
    }));
    this.cursor = 0;
    this.dummy = new THREE.Object3D();
    this.color = new THREE.Color();
    for (let i = 0; i < MAX; i++) this.mesh.setColorAt(i, this.color.setHex(0xffffff));
  }

  spawn(x, y, z, options = {}) {
    const p = this.items[this.cursor];
    const index = this.cursor;
    this.cursor = (this.cursor + 1) % MAX;
    p.life = p.maxLife = options.life ?? 0.7;
    p.x = x; p.y = y; p.z = z;
    p.vx = options.vx ?? 0; p.vy = options.vy ?? 1.5; p.vz = options.vz ?? 0;
    p.size = options.size ?? 1;
    p.grow = options.grow ?? 0;
    p.gravity = options.gravity ?? 0;
    this.mesh.setColorAt(index, this.color.setHex(options.color ?? 0xffffff));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  burst(x, y, z, colors, count, speed = 6, life = 0.8, size = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = Math.random() * speed * 0.9 + 2;
      this.spawn(x, y, z, {
        vx: Math.cos(a) * speed * Math.random(),
        vy: up,
        vz: Math.sin(a) * speed * Math.random(),
        life: life * (0.6 + Math.random() * 0.7),
        size: size * (0.7 + Math.random() * 0.7),
        gravity: -9,
        color: colors[i % colors.length],
      });
    }
  }

  update(dt) {
    for (let i = 0; i < MAX; i++) {
      const p = this.items[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.25 && p.gravity < 0) { p.y = 0.25; p.vy *= -0.35; }
        p.size += p.grow * dt;
      }
      const scale = p.life > 0 ? p.size * Math.min(1, p.life / (p.maxLife * 0.45)) : 0.0001;
      this.dummy.position.set(p.x, p.life > 0 ? p.y : -60, p.z);
      this.dummy.scale.setScalar(Math.max(0.0001, scale));
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export const CONFETTI = [0xff5d8f, 0xffe14d, 0x22c8e5, 0x3dffc8, 0x9b5de5, 0xff9f1c];
