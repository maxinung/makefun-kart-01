// Builds the drivable ribbons and their furniture: candy curbs, guard
// rails, the start gantry, fizz boost pads and the conveyor chord.
import {
  loopPoints, shortcutPoints, ROAD_HALF, SHORTCUT_HALF,
  BOOST_PADS, pointAt, shortcutPointAt,
} from './track-shape.js';
import {
  roadTexture, conveyorTexture, floorTexture, checkerTexture,
  bannerTexture, padTexture, signTexture,
} from './canvas-textures.js';
import {
  glossyPaint, matteSurface, brushedMetal, glowingTrim,
} from './materials-and-light.js';

const THREE = window.THREE;
const INK = 0x142e2c;

function ribbon(points, half, uvScale, closed) {
  const positions = [], uvs = [], indices = [];
  const count = points.length;
  const rows = closed ? count + 1 : count;
  for (let r = 0; r < rows; r++) {
    const p = points[r % count];
    const v = (closed && r === count ? points[0].s + 0 : p.s) * uvScale +
      (closed && r === count ? lastGap(points) * uvScale : 0);
    positions.push(p.x - p.nx * half, 0, p.z - p.nz * half);
    positions.push(p.x + p.nx * half, 0, p.z + p.nz * half);
    uvs.push(0, v, 1, v);
    if (r > 0) {
      const a = (r - 1) * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function lastGap(points) {
  const a = points[points.length - 1], b = points[0];
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function flatMesh(geo, material, y) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
}

function buildGround(scene) {
  const floorTex = floorTexture();
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(245, 56),
    matteSurface(0xffffff, {
      map: floorTex, bumpMap: floorTex, bumpScale: 0.25, roughness: 0.88,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.14;
  ground.receiveShadow = true;
  scene.add(ground);
  // Dark service apron hugging the circuit lifts the road off the
  // factory floor and gives the kerbs a shadowed plinth to sit on.
  const apron = flatMesh(
    ribbon(loopPoints, ROAD_HALF + 3.1, 0.05, true),
    matteSurface(0x5c6e58, { roughness: 0.95 }), -0.06,
  );
  scene.add(apron);
  const plinth = flatMesh(
    ribbon(loopPoints, ROAD_HALF + 1.15, 0.05, true),
    matteSurface(0x142e2c, { roughness: 0.9 }), -0.025,
  );
  scene.add(plinth);
}

function buildCurbsAndRails(scene) {
  const step = 6; // samples between curb blocks (~5 m)
  const spots = [];
  for (let i = 0; i < loopPoints.length; i += step) spots.push(loopPoints[i]);
  const curbGeo = new THREE.BoxGeometry(1.25, 0.52, 4.6);
  const curbMat = glossyPaint(0xffffff, { roughness: 0.42 });
  const curbs = new THREE.InstancedMesh(curbGeo, curbMat, spots.length * 2);
  const postGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.5, 8);
  const posts = new THREE.InstancedMesh(postGeo, curbMat.clone(), spots.length * 2);
  const railGeo = new THREE.BoxGeometry(0.24, 0.52, 5.4);
  const rails = new THREE.InstancedMesh(railGeo, curbMat.clone(), spots.length * 2);
  const lowRails = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.18, 0.34, 5.4), curbMat.clone(), spots.length * 2,
  );
  const dummy = new THREE.Object3D();
  const red = new THREE.Color(0xa63a28), white = new THREE.Color(0xf3ead8);
  const teal = new THREE.Color(0x14555a), pink = new THREE.Color(0xf3ead8);
  let k = 0;
  spots.forEach((p, i) => {
    for (const side of [-1, 1]) {
      const yaw = Math.atan2(p.tx, p.tz);
      dummy.rotation.set(0, yaw, 0);
      dummy.position.set(p.x + p.nx * side * (ROAD_HALF + 0.6), 0.26, p.z + p.nz * side * (ROAD_HALF + 0.6));
      dummy.updateMatrix();
      curbs.setMatrixAt(k, dummy.matrix);
      curbs.setColorAt(k, i % 2 ? red : white);
      dummy.position.set(p.x + p.nx * side * (ROAD_HALF + 1.5), 0.75, p.z + p.nz * side * (ROAD_HALF + 1.5));
      dummy.updateMatrix();
      posts.setMatrixAt(k, dummy.matrix);
      posts.setColorAt(k, new THREE.Color(INK));
      dummy.position.y = 1.38;
      dummy.updateMatrix();
      rails.setMatrixAt(k, dummy.matrix);
      rails.setColorAt(k, i % 2 ? teal : pink);
      dummy.position.y = 0.72;
      dummy.updateMatrix();
      lowRails.setMatrixAt(k, dummy.matrix);
      lowRails.setColorAt(k, i % 2 ? pink : teal);
      k++;
    }
  });
  curbs.receiveShadow = true;
  curbs.castShadow = true;
  rails.castShadow = true;
  lowRails.castShadow = true;
  posts.castShadow = true;
  scene.add(curbs, posts, rails, lowRails);
}

// Painted direction chevrons on the asphalt plus orange apex cones
// where the circuit bends hardest — the racing line, drawn on the road.
function buildRacingLineMarks(scene) {
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(-1.7, -1.1); chevronShape.lineTo(0, 1.5);
  chevronShape.lineTo(1.7, -1.1); chevronShape.lineTo(1.7, -2.1);
  chevronShape.lineTo(0, 0.5); chevronShape.lineTo(-1.7, -2.1);
  chevronShape.closePath();
  const chevronGeo = new THREE.ShapeGeometry(chevronShape);
  const spots = [];
  for (let i = 24; i < loopPoints.length; i += 52) spots.push(loopPoints[i]);
  const chevrons = new THREE.InstancedMesh(
    chevronGeo,
    new THREE.MeshBasicMaterial({
      color: 0xe3a63b, transparent: true, opacity: 0.55, depthWrite: false,
      side: THREE.DoubleSide,
    }),
    spots.length,
  );
  const dummy = new THREE.Object3D();
  spots.forEach((p, i) => {
    dummy.position.set(p.x, 0.055, p.z);
    dummy.rotation.set(-Math.PI / 2, 0, -Math.atan2(p.tx, p.tz));
    dummy.updateMatrix();
    chevrons.setMatrixAt(i, dummy.matrix);
  });
  scene.add(chevrons);

  // Cones on the inside of the sharpest bends, found from curvature.
  const coneSpots = [];
  for (let i = 0; i < loopPoints.length; i += 8) {
    const a = loopPoints[(i + loopPoints.length - 14) % loopPoints.length];
    const b = loopPoints[(i + 14) % loopPoints.length];
    const turn = a.tx * b.tz - a.tz * b.tx;
    if (Math.abs(turn) > 0.34) coneSpots.push({ p: loopPoints[i], turn });
  }
  const cones = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.55, 1.35, 12),
    glossyPaint(0xc96a32, { roughness: 0.5 }),
    Math.max(1, coneSpots.length),
  );
  const bands = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.4, 0.47, 0.34, 12),
    glossyPaint(0xffffff, { roughness: 0.5 }),
    Math.max(1, coneSpots.length),
  );
  coneSpots.forEach(({ p, turn }, i) => {
    const inside = turn > 0 ? 1 : -1;
    const cx = p.x + p.nx * inside * (ROAD_HALF - 0.9);
    const cz = p.z + p.nz * inside * (ROAD_HALF - 0.9);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(cx, 0.68, cz);
    dummy.updateMatrix();
    cones.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 0.72;
    dummy.updateMatrix();
    bands.setMatrixAt(i, dummy.matrix);
  });
  cones.count = coneSpots.length;
  bands.count = coneSpots.length;
  cones.castShadow = true;
  scene.add(cones, bands);
}

function buildStartGantry(scene) {
  const at = pointAt(0);
  const group = new THREE.Group();
  const postMat = glossyPaint(0x14555a, { roughness: 0.35 });
  const checkerMat = glossyPaint(0xffffff, { map: checkerTexture(3, 9), roughness: 0.45 });
  for (const side of [-1, 1]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 1.1, 14), checkerMat);
    base.position.set(side * (ROAD_HALF + 2.2), 0.55, 0);
    base.castShadow = true;
    group.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.8, 11, 14), postMat);
    post.position.set(side * (ROAD_HALF + 2.2), 5.5, 0); // group rotation aims local x across the road
    post.castShadow = true;
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 20, 16),
      glossyPaint(side < 0 ? 0xd94f30 : 0xe3a63b, { roughness: 0.22 }),
    );
    ball.position.copy(post.position); ball.position.y = 11.6;
    ball.castShadow = true;
    group.add(post, ball);
  }
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry((ROAD_HALF + 2.2) * 2, 4.1, 0.5),
    glossyPaint(0xffffff, { map: bannerTexture(), roughness: 0.5 }),
  );
  banner.position.y = 9.7;
  banner.castShadow = true;
  group.add(banner);
  // Steel truss behind the banner and a start-light gantry under it.
  const trussMat = brushedMetal(0x8fa6b8);
  for (let i = 0; i < 9; i++) {
    const diag = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.1, 8), trussMat);
    diag.position.set(-ROAD_HALF - 1 + i * 2.35, 9.7, -0.85);
    diag.rotation.z = i % 2 ? 0.72 : -0.72;
    group.add(diag);
  }
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.15, 0.5), matteSurface(INK, { roughness: 0.6 }),
  );
  lightBar.position.set(0, 7.15, 0.4);
  lightBar.castShadow = true;
  group.add(lightBar);
  [0xc94a32, 0xe3a63b, 0x3e7c4f].forEach((color, i) => {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12), glowingTrim(color, 1.1),
    );
    lamp.position.set(-1.7 + i * 1.7, 7.15, 0.78);
    group.add(lamp);
  });
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_HALF * 2, 3.4),
    new THREE.MeshBasicMaterial({ map: checkerTexture(12, 3) }),
  );
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.03;
  group.add(line);
  group.position.set(at.x, 0, at.z);
  // Local x must lie across the road, along the track normal.
  group.rotation.y = Math.atan2(-at.nz, at.nx);
  scene.add(group);
}

function buildBoostPads(scene) {
  const pads = [];
  const tex = padTexture();
  for (const pad of BOOST_PADS) {
    const at = pointAt(pad.s, pad.lateral);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(6.1, 0.22, 7.7),
      brushedMetal(0x2c4a5e, { roughness: 0.45 }),
    );
    frame.rotation.y = Math.atan2(at.tx, at.tz);
    frame.position.set(at.x, 0.1, at.z);
    frame.receiveShadow = true;
    scene.add(frame);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 7),
      new THREE.MeshStandardMaterial({
        map: tex, emissive: 0xd99a3d, emissiveMap: tex,
        emissiveIntensity: 0.85, roughness: 0.35,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -Math.atan2(at.tx, at.tz);
    mesh.position.set(at.x, 0.23, at.z);
    scene.add(mesh);
    pads.push({ ...pad, x: at.x, z: at.z, mesh });
  }
  return pads;
}

function buildShortcut(scene) {
  const beltTex = conveyorTexture();
  const belt = flatMesh(
    ribbon(shortcutPoints, SHORTCUT_HALF, 0.085, false),
    matteSurface(0xffffff, { map: beltTex, roughness: 0.55 }),
    0.05,
  );
  scene.add(belt);
  const beltPlinth = flatMesh(
    ribbon(shortcutPoints, SHORTCUT_HALF + 1.3, 0.05, false),
    matteSurface(0x142e2c, { roughness: 0.9 }), -0.02,
  );
  scene.add(beltPlinth);
  // Low steel guide walls so the belt reads as a machine, not a road.
  const wallSpots = [];
  for (let i = 2; i < shortcutPoints.length; i += 4) wallSpots.push(shortcutPoints[i]);
  const walls = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.32, 1.05, 3.4),
    brushedMetal(0x3d6a82, { roughness: 0.4 }),
    wallSpots.length * 2,
  );
  const wallDummy = new THREE.Object3D();
  let w = 0;
  for (const p of wallSpots) {
    for (const side of [-1, 1]) {
      wallDummy.position.set(
        p.x + p.nx * side * (SHORTCUT_HALF + 0.45), 0.52,
        p.z + p.nz * side * (SHORTCUT_HALF + 0.45),
      );
      wallDummy.rotation.set(0, Math.atan2(p.tx, p.tz), 0);
      wallDummy.updateMatrix();
      walls.setMatrixAt(w++, wallDummy.matrix);
    }
  }
  walls.castShadow = true;
  walls.receiveShadow = true;
  scene.add(walls);
  // Roller drums peeking out from under both belt edges.
  const rollerGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.4, 10);
  const rollerMat = brushedMetal(0xd99a3d, { roughness: 0.32 });
  const count = Math.floor(shortcutPoints.length / 6) * 2;
  const rollers = new THREE.InstancedMesh(rollerGeo, rollerMat, count);
  const dummy = new THREE.Object3D();
  let k = 0;
  for (let i = 3; i < shortcutPoints.length && k < count; i += 6) {
    const p = shortcutPoints[i];
    for (const side of [-1, 1]) {
      dummy.position.set(p.x + p.nx * side * (SHORTCUT_HALF + 0.5), 0.42, p.z + p.nz * side * (SHORTCUT_HALF + 0.5));
      // Cylinder axis (local y) laid across the belt, along its normal.
      dummy.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0), new THREE.Vector3(p.nx, 0, p.nz));
      dummy.updateMatrix();
      rollers.setMatrixAt(k++, dummy.matrix);
    }
  }
  rollers.count = k;
  scene.add(rollers);
  // A hand-painted sign at the mouth so the risk reads as a choice.
  const mouth = shortcutPointAt(0.02, -(SHORTCUT_HALF + 3.4));
  const sign = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 2.4, 0.35),
    glossyPaint(0xffffff, { map: signTexture('SHORTCUT →', '#c94a32'), roughness: 0.45 }),
  );
  board.position.y = 4.6; board.castShadow = true;
  sign.add(board);
  for (const dx of [-3.6, 3.6]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 4.6, 8),
      matteSurface(INK, { roughness: 0.7 }),
    );
    leg.position.set(dx, 2.3, 0);
    sign.add(leg);
  }
  sign.position.set(mouth.x, 0, mouth.z);
  // Board face (+z local) points back at approaching karts.
  sign.rotation.y = Math.atan2(-mouth.tx, -mouth.tz);
  scene.add(sign);
  return beltTex;
}

export function buildTrack(scene) {
  buildGround(scene);
  const roadTex = roadTexture();
  const road = flatMesh(
    ribbon(loopPoints, ROAD_HALF, 1 / 9, true),
    matteSurface(0xffffff, {
      map: roadTex, bumpMap: roadTex, bumpScale: 0.35, roughness: 0.82,
    }),
    0.02,
  );
  scene.add(road);
  buildRacingLineMarks(scene);
  buildCurbsAndRails(scene);
  buildStartGantry(scene);
  const beltTexture = buildShortcut(scene);
  return { pads: buildBoostPads(scene), beltTexture };
}
