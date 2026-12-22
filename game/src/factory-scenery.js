// The soda plant around the circuit: bottle towers, fizz tanks, pipes,
// crate stacks, clouds and bunting. All chunky pop-art primitives.
import { locate, pointAt, TRACK_LENGTH } from './track-shape.js';
import {
  labelTexture, signTexture, factoryWallTexture, conveyorTexture,
} from './canvas-textures.js';
import { makeRandom } from './seeded-random.js';
import {
  glossyPaint, matteSurface, brushedMetal, bottleGlass, glowingTrim,
} from './materials-and-light.js';

const THREE = window.THREE;
const INK = 0x142e2c;
const FLAVOURS = [
  ['POP!', '#e4573d', '#d94f30'], ['FIZZ', '#2e8b8b', '#14555a'],
  ['LEMMY', '#e3a63b', '#c98f2e'], ['GRAPE', '#6e4a7e', '#4e3560'],
  ['MINT', '#5fa88a', '#3e7c4f'], ['BERRY', '#c94a4a', '#8e3340'],
  ['TANG', '#d97e36', '#b45f28'], ['COLA', '#7a4a2e', '#54331f'],
];

function lambert(color) { return glossyPaint(color, { roughness: 0.38 }); }
function solid(geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function bottleTower(flavour, height) {
  const [word, body, band] = flavour;
  const group = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.7, height * 0.62, 26),
    bottleGlass(0xffffff, {
      map: labelTexture(word, body, band), opacity: 0.97,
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
    new THREE.CylinderGeometry(1.45, 1.45, height * 0.07, 24),
    brushedMetal(0xd99a3d, { roughness: 0.3 }),
  );
  cap.position.y = height * 0.97;
  for (const part of [glass, shoulder, neck, cap]) {
    part.castShadow = true;
    group.add(part);
  }
  // Plinth ring, neck band and cap ridges finish the bottle silhouette.
  group.add(solid(new THREE.CylinderGeometry(4.3, 4.7, 1.1, 26),
    matteSurface(INK, { roughness: 0.8 }), 0, 0.55, 0));
  const neckBand = solid(new THREE.TorusGeometry(1.22, 0.2, 10, 22),
    glossyPaint(new THREE.Color(band)), 0, height * 0.845, 0);
  neckBand.rotation.x = Math.PI / 2;
  group.add(neckBand);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    group.add(solid(new THREE.BoxGeometry(0.22, height * 0.07, 0.22),
      brushedMetal(0xc98f2e, { roughness: 0.35 }),
      Math.cos(a) * 1.48, height * 0.97, Math.sin(a) * 1.48));
  }
  return group;
}

function fizzTank(color, height) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.2, height, 28),
    brushedMetal(color, { roughness: 0.42 }),
  );
  body.position.y = height / 2;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    glossyPaint(0xf3ead8, { roughness: 0.3 }),
  );
  dome.position.y = height;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(5.35, 5.35, 1.6, 28), glossyPaint(0xd94f30),
  );
  stripe.position.y = height * 0.62;
  const pipe = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.55, 12, 22, Math.PI),
    brushedMetal(0x2e8b8b, { roughness: 0.3 }),
  );
  pipe.position.set(5.2, height * 0.8, 0);
  pipe.rotation.z = Math.PI;
  for (const part of [body, dome, stripe, pipe]) { part.castShadow = true; group.add(part); }
  // Riveted steel bands, a pressure gauge and a valve wheel.
  for (const bandY of [height * 0.22, height * 0.86]) {
    const band = solid(new THREE.TorusGeometry(5.28, 0.22, 10, 32),
      brushedMetal(0x5d7d90, { roughness: 0.38 }), 0, bandY, 0);
    band.rotation.x = Math.PI / 2;
    group.add(band);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      group.add(solid(new THREE.SphereGeometry(0.17, 8, 6),
        brushedMetal(0xd7e3ee), Math.cos(a) * 5.42, bandY, Math.sin(a) * 5.42));
    }
  }
  const gauge = solid(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 18),
    glossyPaint(0xf3ead8, { roughness: 0.35 }), 0, height * 0.45, 5.25);
  gauge.rotation.x = Math.PI / 2;
  group.add(gauge);
  const needle = solid(new THREE.BoxGeometry(0.12, 0.68, 0.1),
    glowingTrim(0xc94a4a, 0.6), 0.18, height * 0.45 + 0.14, 5.46);
  needle.rotation.z = -0.7;
  group.add(needle);
  const valve = solid(new THREE.TorusGeometry(0.8, 0.14, 8, 18),
    glossyPaint(0xc94a4a), 5.6, height * 0.34, 0);
  valve.rotation.y = Math.PI / 2;
  group.add(valve);
  group.add(solid(new THREE.CylinderGeometry(5.9, 6.4, 1.0, 28),
    matteSurface(INK, { roughness: 0.85 }), 0, 0.5, 0));
  return group;
}

function crateStack(random) {
  const group = new THREE.Group();
  const colors = [0xe4573d, 0x2e8b8b, 0xe3a63b, 0x6e4a7e, 0x5fa88a];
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
  const litMat = matteSurface(0xffffff, { roughness: 1, flatShading: true });
  const shadeMat = matteSurface(0xc9d2c8, { roughness: 1, flatShading: true });
  const blobs = 5 + Math.floor(random() * 3);
  for (let i = 0; i < blobs; i++) {
    const r = 3.2 + random() * 3.6;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), litMat);
    puff.position.set(i * 4.2 - blobs * 2, (random() - 0.5) * 1.8, (random() - 0.5) * 3);
    puff.scale.y = 0.58;
    group.add(puff);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(r * 0.92, 12, 9), shadeMat);
    belly.position.set(puff.position.x, puff.position.y - r * 0.34, puff.position.z);
    belly.scale.y = 0.42;
    group.add(belly);
  }
  return group;
}

function bunting(from, to, sag) {
  const group = new THREE.Group();
  const colors = [0xe4573d, 0xe3a63b, 0x2e8b8b, 0x5fa88a, 0x6e4a7e];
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
      glossyPaint(colors[i % colors.length], { side: THREE.DoubleSide, roughness: 0.55 }),
    );
    flag.position.set(x, y, z);
    flag.rotation.y = Math.atan2(to.x - from.x, to.z - from.z) + Math.PI / 2;
    group.add(flag);
  }
  return group;
}

// Bottling-hall skyline ringing the plant: windowed wall blocks at
// three depths so every camera angle has a parallax backdrop.
function buildBackdrop(scene, random) {
  const tints = ['#3e6668', '#55687a', '#71836b', '#9c5b4f', '#c2a878'];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + random() * 0.08;
    const radius = 222 + (i % 3) * 24 + random() * 8;
    const width = 38 + random() * 28;
    const height = 22 + random() * 24;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 10),
      matteSurface(0xffffff, {
        map: factoryWallTexture(tints[i % tints.length]), roughness: 0.9,
      }),
    );
    wall.position.set(Math.cos(a) * radius, height / 2 - 0.5, Math.sin(a) * radius);
    wall.rotation.y = -a + Math.PI / 2;
    scene.add(wall);
    const roof = solid(new THREE.BoxGeometry(width + 2, 1.6, 12),
      matteSurface(INK, { roughness: 0.85 }),
      wall.position.x, height + 0.3, wall.position.z);
    roof.rotation.y = wall.rotation.y;
    scene.add(roof);
    if (i % 4 === 0) {
      const stack = solid(new THREE.CylinderGeometry(2.2, 2.8, 20, 14),
        brushedMetal(0x9fb6c4, { roughness: 0.45 }),
        wall.position.x, height + 10, wall.position.z);
      scene.add(stack);
      const stackBand = solid(new THREE.CylinderGeometry(2.45, 2.45, 3, 14),
        glossyPaint(0xc94a4a), wall.position.x, height + 17.5, wall.position.z);
      scene.add(stackBand);
    }
  }
}

// Pipe arch vaulting the circuit: twin legs, a bent main and a valve.
function pipeArch(s, color) {
  const at = pointAt(s, 0);
  const group = new THREE.Group();
  const pipeMat = brushedMetal(color, { roughness: 0.3 });
  const arch = solid(new THREE.TorusGeometry(11.5, 0.85, 14, 30, Math.PI), pipeMat, 0, 0, 0);
  group.add(arch);
  const inner = solid(new THREE.TorusGeometry(10.1, 0.42, 10, 26, Math.PI),
    brushedMetal(0xd7e3ee, { roughness: 0.35 }), 0, 0, 1.1);
  group.add(inner);
  for (const side of [-1, 1]) {
    group.add(solid(new THREE.CylinderGeometry(1.5, 1.9, 2.2, 14),
      matteSurface(INK, { roughness: 0.85 }), side * 11.5, 1.1, 0));
    const flange = solid(new THREE.TorusGeometry(1.05, 0.3, 10, 18), pipeMat,
      side * 11.5, 3.4, 0);
    flange.rotation.x = Math.PI / 2;
    group.add(flange);
  }
  const valve = solid(new THREE.TorusGeometry(1.15, 0.2, 8, 20),
    glossyPaint(0xc94a4a), 0, 12.6, 0);
  group.add(valve);
  group.position.set(at.x, 0, at.z);
  group.rotation.y = Math.atan2(-at.nz, at.nx);
  return group;
}

// Elevated bottling conveyor crossing the infield, crates riding it.
function elevatedConveyor() {
  const group = new THREE.Group();
  const beltTex = conveyorTexture();
  beltTex.repeat.set(1, 9);
  const belt = solid(new THREE.BoxGeometry(4.6, 0.5, 74),
    matteSurface(0xffffff, { map: beltTex, roughness: 0.6 }), 0, 8.4, 0);
  group.add(belt);
  for (const side of [-1, 1]) {
    group.add(solid(new THREE.BoxGeometry(0.35, 1.1, 74),
      brushedMetal(0x3d6a82, { roughness: 0.4 }), side * 2.45, 8.9, 0));
  }
  for (let i = 0; i < 6; i++) {
    const z = -32 + i * 13;
    for (const side of [-1, 1]) {
      group.add(solid(new THREE.CylinderGeometry(0.4, 0.5, 8.4, 10),
        brushedMetal(0x5d7d90), side * 2.1, 4.2, z));
    }
    group.add(solid(new THREE.BoxGeometry(5.2, 0.4, 0.4),
      brushedMetal(0x5d7d90), 0, 7.9, z));
  }
  const riders = [];
  const riderColors = [0xe4573d, 0x2e8b8b, 0xe3a63b, 0x6e4a7e, 0x5fa88a, 0xd97e36];
  for (let i = 0; i < 7; i++) {
    const crate = solid(new THREE.BoxGeometry(2.6, 2.2, 2.6),
      glossyPaint(riderColors[i % riderColors.length], { roughness: 0.45 }),
      0, 9.8, -33 + i * 10.5);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(crate.geometry),
      new THREE.LineBasicMaterial({ color: INK }),
    );
    crate.add(edges);
    group.add(crate);
    riders.push(crate);
  }
  return { group, riders, beltTex };
}

// Giant rotating bottle-cap sign on a pole, the plant's landmark.
function bottleCapSign() {
  const group = new THREE.Group();
  group.add(solid(new THREE.CylinderGeometry(0.7, 1.0, 17, 12),
    brushedMetal(0x5d7d90), 0, 8.5, 0));
  const cap = new THREE.Group();
  const disc = solid(new THREE.CylinderGeometry(6.4, 6.4, 1.1, 36),
    brushedMetal(0xd99a3d, { roughness: 0.28 }), 0, 0, 0);
  disc.rotation.x = Math.PI / 2;
  cap.add(disc);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    cap.add(solid(new THREE.BoxGeometry(0.7, 1.15, 1.2),
      brushedMetal(0xc98f2e, { roughness: 0.35 }),
      Math.cos(a) * 6.45, Math.sin(a) * 6.45, 0));
  }
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(5.5, 36),
    glossyPaint(0xffffff, { map: signTexture('POP!', '#d94f30'), roughness: 0.4 }),
  );
  face.position.z = 0.62;
  cap.add(face);
  const faceBack = face.clone();
  faceBack.position.z = -0.62;
  faceBack.rotation.y = Math.PI;
  cap.add(faceBack);
  cap.position.y = 20;
  group.add(cap);
  return { group, cap };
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
  const tankColors = [0xcfd8cc, 0xd8c4b2, 0xb9c4ae, 0xe3d3ae];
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
    glossyPaint(0xffffff, { map: signTexture('FIZZWORKS', '#14555a'), roughness: 0.45 }),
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

  // Layered depth: hall skyline, pipe arches over the road, a working
  // elevated conveyor and the rotating bottle-cap landmark.
  buildBackdrop(scene, random);
  scene.add(pipeArch(TRACK_LENGTH * 0.17, 0x2e8b8b));
  scene.add(pipeArch(TRACK_LENGTH * 0.44, 0xe4573d));
  scene.add(pipeArch(TRACK_LENGTH * 0.71, 0xd99a3d));
  const conveyor = elevatedConveyor();
  conveyor.group.position.set(-30, 0, 20);
  conveyor.group.rotation.y = 0.48;
  scene.add(conveyor.group);
  const capSign = bottleCapSign();
  capSign.group.position.set(26, 0, -54);
  scene.add(capSign.group);
  const driftBoard = new THREE.Group();
  const driftFace = solid(new THREE.BoxGeometry(20, 5.2, 0.6),
    glossyPaint(0xffffff, { map: signTexture('DRIFT!', '#177e7a'), roughness: 0.45 }),
    0, 9.5, 0);
  driftBoard.add(driftFace);
  for (const dx of [-9, 9]) {
    driftBoard.add(solid(new THREE.CylinderGeometry(0.45, 0.45, 11, 10),
      brushedMetal(0x5d7d90), dx, 5.5, 0));
  }
  driftBoard.position.set(38, 0, 68);
  driftBoard.rotation.y = -2.25;
  scene.add(driftBoard);
  const animated = { riders: conveyor.riders, beltTex: conveyor.beltTex, cap: capSign.cap };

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
  const pink = new THREE.Color(0xe4573d), teal = new THREE.Color(0x2e8b8b);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 168, 3.5, Math.sin(a) * 168);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    ring.setMatrixAt(i, dummy.matrix);
    ring.setColorAt(i, i % 2 ? pink : teal);
  }
  scene.add(ring);
  return { clouds, animated };
}
