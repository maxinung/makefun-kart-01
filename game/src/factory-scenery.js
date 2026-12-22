// The soda plant around the circuit: bottle towers, fizz tanks, pipes,
// crate stacks, clouds and bunting. All chunky pop-art primitives.
import { locate } from './track-shape.js';
import { labelTexture, signTexture } from './canvas-textures.js';
import { makeRandom } from './seeded-random.js';

const THREE = window.THREE;
const INK = 0x1d1440;
const FLAVOURS = [
  ['POP!', '#ff5d8f', '#e63b7a'], ['FIZZ', '#22c8e5', '#0e7d94'],
  ['LEMMY', '#ffe14d', '#e0a800'], ['GRAPE', '#9b5de5', '#6d28b8'],
  ['MINT', '#3dffc8', '#0aa87e'], ['BERRY', '#ff4769', '#b81f45'],
  ['TANG', '#ff9f1c', '#d96f00'], ['COLA', '#8a5a3b', '#5d3a22'],
];

function lambert(color) { return new THREE.MeshLambertMaterial({ color }); }

function bottleTower(flavour, height) {
  const [word, body, band] = flavour;
  const group = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.7, height * 0.62, 20),
    new THREE.MeshLambertMaterial({
      map: labelTexture(word, body, band), transparent: true, opacity: 0.96,
    }),
  );
  glass.position.y = height * 0.31;
  const shoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 3.4, height * 0.2, 20), lambert(new THREE.Color(body)),
  );
  shoulder.position.y = height * 0.72;
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, height * 0.12, 16), lambert(new THREE.Color(body)),
  );
  neck.position.y = height * 0.88;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, height * 0.07, 18), lambert(0xffe14d),
  );
  cap.position.y = height * 0.97;
  for (const part of [glass, shoulder, neck, cap]) {
    part.castShadow = true;
    group.add(part);
  }
  return group;
}

function fizzTank(color, height) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, height, 22), lambert(color));
  body.position.y = height / 2;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), lambert(0xfff7e6));
  dome.position.y = height;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(5.35, 5.35, 1.6, 22), lambert(0xff5d8f));
  stripe.position.y = height * 0.62;
  const pipe = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.55, 10, 20, Math.PI), lambert(0x22c8e5));
  pipe.position.set(5.2, height * 0.8, 0);
  pipe.rotation.z = Math.PI;
  for (const part of [body, dome, stripe, pipe]) { part.castShadow = true; group.add(part); }
  return group;
}

function crateStack(random) {
  const group = new THREE.Group();
  const colors = [0xff5d8f, 0x22c8e5, 0xffe14d, 0x9b5de5, 0x3dffc8];
  const levels = 2 + Math.floor(random() * 3);
  for (let i = 0; i < levels; i++) {
    const size = 3.4 - i * 0.35;
    const box = new THREE.Mesh(new THREE.BoxGeometry(size, 2.1, size),
      lambert(colors[Math.floor(random() * colors.length)]));
    box.position.y = 1.05 + i * 2.12;
    box.rotation.y = (random() - 0.5) * 0.5;
    box.castShadow = true;
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(box.geometry),
      new THREE.LineBasicMaterial({ color: INK }),
    );
    box.add(edges);
    group.add(box);
  }
  return group;
}

function cloudPuff(random) {
  const group = new THREE.Group();
  const mat = lambert(0xffffff);
  const blobs = 4 + Math.floor(random() * 3);
  for (let i = 0; i < blobs; i++) {
    const r = 3.2 + random() * 3.4;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    puff.position.set(i * 4.2 - blobs * 2, (random() - 0.5) * 1.6, (random() - 0.5) * 3);
    puff.scale.y = 0.55;
    group.add(puff);
  }
  return group;
}

function bunting(from, to, sag) {
  const group = new THREE.Group();
  const colors = [0xff5d8f, 0xffe14d, 0x22c8e5, 0x3dffc8, 0x9b5de5];
  const flags = 14;
  for (let i = 0; i <= flags; i++) {
    const t = i / flags;
    const x = from.x + (to.x - from.x) * t;
    const z = from.z + (to.z - from.z) * t;
    const y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * sag;
    const shape = new THREE.Shape();
    shape.moveTo(-0.85, 0); shape.lineTo(0.85, 0); shape.lineTo(0, -1.7); shape.closePath();
    const flag = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshLambertMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }),
    );
    flag.position.set(x, y, z);
    flag.rotation.y = Math.atan2(to.x - from.x, to.z - from.z) + Math.PI / 2;
    group.add(flag);
  }
  return group;
}

export function buildScenery(scene) {
  const random = makeRandom(20261222);
  const placed = [];
  const tryPlace = (make, x, z, clearance) => {
    if (locate(x, z).dist < clearance) return false;
    for (const p of placed) if (Math.hypot(p.x - x, p.z - z) < 15) return false;
    const obj = make();
    obj.position.set(x, 0, z);
    obj.rotation.y = random() * Math.PI * 2;
    scene.add(obj);
    placed.push({ x, z });
    return true;
  };

  // Bottle towers ringing the plant, tallest behind the start straight.
  const bottleSpots = [
    [-30, -128], [26, -132], [78, -118], [132, -64], [136, 6], [118, 74],
    [66, 128], [2, 134], [-64, 124], [-126, 84], [-138, 4], [-122, -72],
    [-24, -34], [34, 34], [-38, 44], [18, -38],
  ];
  bottleSpots.forEach(([x, z], i) => {
    tryPlace(() => bottleTower(FLAVOURS[i % FLAVOURS.length], 26 + (i % 4) * 6), x, z, 17);
  });
  const tankSpots = [[-72, -118], [118, -104], [128, 44], [-104, 112], [44, 118], [-58, 6], [52, -52]];
  const tankColors = [0xb8f1ff, 0xffd1e8, 0xd9f99d, 0xffe9a8];
  tankSpots.forEach(([x, z], i) => {
    tryPlace(() => fizzTank(tankColors[i % tankColors.length], 15 + (i % 3) * 4), x, z, 19);
  });
  for (let i = 0; i < 26; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 46 + random() * 105;
    tryPlace(() => crateStack(random), Math.cos(angle) * radius, Math.sin(angle) * radius, 14.5);
  }

  // A welcome billboard on the infield, readable from the grid.
  const billboard = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(24, 6, 0.6),
    new THREE.MeshLambertMaterial({ map: signTexture('FIZZWORKS', '#7c4dff') }),
  );
  board.position.y = 11;
  board.castShadow = true;
  billboard.add(board);
  for (const dx of [-11, 11]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 13, 10), lambert(INK));
    leg.position.set(dx, 6.5, 0);
    billboard.add(leg);
  }
  billboard.position.set(-18, 0, -40);
  billboard.rotation.y = Math.PI + 0.35; // face the start straight
  scene.add(billboard);

  // Clouds drift overhead; the main loop nudges them along.
  const clouds = [];
  for (let i = 0; i < 11; i++) {
    const cloud = cloudPuff(random);
    cloud.position.set((random() - 0.5) * 340, 52 + random() * 26, (random() - 0.5) * 340);
    scene.add(cloud);
    clouds.push(cloud);
  }
  scene.add(bunting({ x: -34, y: 13, z: -112 }, { x: 34, y: 13, z: -112 }, 3.2));
  scene.add(bunting({ x: -118, y: 12, z: 40 }, { x: -70, y: 12, z: 84 }, 2.6));
  scene.add(bunting({ x: 92, y: 12, z: 96 }, { x: 40, y: 12, z: 122 }, 2.6));

  // Candy-striped perimeter posts so the plant feels enclosed.
  const postGeo = new THREE.CylinderGeometry(0.5, 0.5, 7, 10);
  const postMat = lambert(0xffffff);
  const ring = new THREE.InstancedMesh(postGeo, postMat, 72);
  const dummy = new THREE.Object3D();
  const pink = new THREE.Color(0xff5d8f), teal = new THREE.Color(0x22c8e5);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 168, 3.5, Math.sin(a) * 168);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    ring.setMatrixAt(i, dummy.matrix);
    ring.setColorAt(i, i % 2 ? pink : teal);
  }
  scene.add(ring);
  return { clouds };
}
