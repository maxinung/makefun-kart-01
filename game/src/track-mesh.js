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

const THREE = window.THREE;
const INK = 0x1d1440;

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
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(235, 48),
    new THREE.MeshLambertMaterial({ map: floorTexture() }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);
  const apron = new THREE.Mesh(
    new THREE.RingGeometry(ROAD_HALF + 0.4, ROAD_HALF + 3.4, 8, 1),
    new THREE.MeshLambertMaterial({ color: 0xffd1e8 }),
  );
  apron.visible = false; // kept out; curbs carry the edge read instead
  scene.add(apron);
}

function buildCurbsAndRails(scene) {
  const step = 6; // samples between curb blocks (~5 m)
  const spots = [];
  for (let i = 0; i < loopPoints.length; i += step) spots.push(loopPoints[i]);
  const curbGeo = new THREE.BoxGeometry(1.15, 0.34, 4.6);
  const curbMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const curbs = new THREE.InstancedMesh(curbGeo, curbMat, spots.length * 2);
  const postGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.5, 8);
  const posts = new THREE.InstancedMesh(postGeo, curbMat.clone(), spots.length * 2);
  const railGeo = new THREE.BoxGeometry(0.22, 0.5, 5.4);
  const rails = new THREE.InstancedMesh(railGeo, curbMat.clone(), spots.length * 2);
  const dummy = new THREE.Object3D();
  const red = new THREE.Color(0xff4769), white = new THREE.Color(0xfff7e6);
  const teal = new THREE.Color(0x22c8e5), pink = new THREE.Color(0xff5d8f);
  let k = 0;
  spots.forEach((p, i) => {
    for (const side of [-1, 1]) {
      const yaw = Math.atan2(p.tx, p.tz);
      dummy.rotation.set(0, yaw, 0);
      dummy.position.set(p.x + p.nx * side * (ROAD_HALF + 0.55), 0.17, p.z + p.nz * side * (ROAD_HALF + 0.55));
      dummy.updateMatrix();
      curbs.setMatrixAt(k, dummy.matrix);
      curbs.setColorAt(k, i % 2 ? red : white);
      dummy.position.set(p.x + p.nx * side * (ROAD_HALF + 1.5), 0.75, p.z + p.nz * side * (ROAD_HALF + 1.5));
      dummy.updateMatrix();
      posts.setMatrixAt(k, dummy.matrix);
      posts.setColorAt(k, new THREE.Color(INK));
      dummy.position.y = 1.32;
      dummy.updateMatrix();
      rails.setMatrixAt(k, dummy.matrix);
      rails.setColorAt(k, i % 2 ? teal : pink);
      k++;
    }
  });
  curbs.receiveShadow = true;
  scene.add(curbs, posts, rails);
}

function buildStartGantry(scene) {
  const at = pointAt(0);
  const group = new THREE.Group();
  const postMat = new THREE.MeshLambertMaterial({ color: 0x7c4dff });
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.8, 11, 14), postMat);
    post.position.set(side * (ROAD_HALF + 2.2), 5.5, 0); // group rotation aims local x across the road
    post.castShadow = true;
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 18, 14),
      new THREE.MeshLambertMaterial({ color: side < 0 ? 0xff5d8f : 0xffe14d }),
    );
    ball.position.copy(post.position); ball.position.y = 11.6;
    ball.castShadow = true;
    group.add(post, ball);
  }
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry((ROAD_HALF + 2.2) * 2, 4.1, 0.5),
    new THREE.MeshLambertMaterial({ map: bannerTexture() }),
  );
  banner.position.y = 9.7;
  banner.castShadow = true;
  group.add(banner);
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
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 7),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.95 }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -Math.atan2(at.tx, at.tz);
    mesh.position.set(at.x, 0.045, at.z);
    scene.add(mesh);
    pads.push({ ...pad, x: at.x, z: at.z, mesh });
  }
  return pads;
}

function buildShortcut(scene) {
  const belt = flatMesh(
    ribbon(shortcutPoints, SHORTCUT_HALF, 0.085, false),
    new THREE.MeshLambertMaterial({ map: conveyorTexture() }),
    0.02,
  );
  scene.add(belt);
  // Roller drums peeking out from under both belt edges.
  const rollerGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.4, 10);
  const rollerMat = new THREE.MeshLambertMaterial({ color: 0xffb020 });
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
    new THREE.MeshLambertMaterial({ map: signTexture('SHORTCUT →', '#e63b7a') }),
  );
  board.position.y = 4.6; board.castShadow = true;
  sign.add(board);
  for (const dx of [-3.6, 3.6]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 4.6, 8),
      new THREE.MeshLambertMaterial({ color: INK }),
    );
    leg.position.set(dx, 2.3, 0);
    sign.add(leg);
  }
  sign.position.set(mouth.x, 0, mouth.z);
  // Board face (+z local) points back at approaching karts.
  sign.rotation.y = Math.atan2(-mouth.tx, -mouth.tz);
  scene.add(sign);
}

export function buildTrack(scene) {
  buildGround(scene);
  const road = flatMesh(
    ribbon(loopPoints, ROAD_HALF, 1 / 9, true),
    new THREE.MeshLambertMaterial({ map: roadTexture() }),
    0,
  );
  scene.add(road);
  buildCurbsAndRails(scene);
  buildStartGantry(scene);
  buildShortcut(scene);
  return { pads: buildBoostPads(scene) };
}
