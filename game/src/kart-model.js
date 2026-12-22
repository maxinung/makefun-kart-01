// One chunky sticker-style kart plus its helmeted driver, tinted per
// racer. Forward is +z in local space so heading maps straight to yaw.
import { plateTexture } from './canvas-textures.js';

const THREE = window.THREE;
const INK = 0x1d1440;

function lambert(color) { return new THREE.MeshLambertMaterial({ color }); }

function outlined(mesh) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({ color: INK }),
  );
  mesh.add(edges);
  mesh.castShadow = true;
  return mesh;
}

export function buildKart(colorHex, accentHex, plateText) {
  const kart = new THREE.Group();
  const bodyMat = lambert(colorHex);
  const accentMat = lambert(accentHex);

  const tub = outlined(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 3.1), bodyMat));
  tub.position.y = 0.62;
  kart.add(tub);
  const nose = outlined(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.5, 1.15), accentMat));
  nose.position.set(0, 0.55, 1.95);
  nose.rotation.x = 0.1;
  kart.add(nose);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), bodyMat);
  snout.scale.set(1.15, 0.62, 1);
  snout.position.set(0, 0.58, 2.45);
  snout.castShadow = true;
  kart.add(snout);
  for (const side of [-1, 1]) {
    const pod = outlined(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.7), accentMat));
    pod.position.set(side * 1.12, 0.58, -0.25);
    kart.add(pod);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.85, 10), lambert(0xcfd8e3));
    pipe.rotation.x = Math.PI / 2.25;
    pipe.position.set(side * 0.55, 0.78, -1.85);
    kart.add(pipe);
  }
  const seat = outlined(new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.42), lambert(INK)));
  seat.position.set(0, 1.05, -1.05);
  seat.rotation.x = -0.16;
  kart.add(seat);
  const wing = outlined(new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 0.62), accentMat));
  wing.position.set(0, 1.52, -1.78);
  wing.rotation.x = 0.22;
  kart.add(wing);
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.14), lambert(INK));
    strut.position.set(side * 0.8, 1.12, -1.72);
    kart.add(strut);
  }
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.95, 0.1),
    new THREE.MeshLambertMaterial({ map: plateTexture(plateText, '#' + new THREE.Color(colorHex).getHexString()) }),
  );
  plate.position.set(0, 0.95, -2.02);
  plate.rotation.y = Math.PI;
  kart.add(plate);

  // Driver: suit torso, big helmet, dark visor, arms to the wheel.
  const driver = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.55, 6, 12), accentMat);
  torso.position.set(0, 1.28, -0.55);
  torso.rotation.x = 0.18;
  torso.castShadow = true;
  driver.add(torso);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 16), bodyMat);
  helmet.position.set(0, 2.02, -0.42);
  helmet.castShadow = true;
  driver.add(helmet);
  const stripe = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 8, -0.42, 0.84, 0, 1.25), accentMat,
  );
  stripe.position.copy(helmet.position);
  driver.add(stripe);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 12, -0.75, 1.5, 1.05, 0.72), lambert(0x14213d));
  visor.position.set(0, 2.04, -0.36);
  driver.add(visor);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 22), lambert(INK));
  wheel.position.set(0, 1.32, 0.28);
  wheel.rotation.x = -0.5;
  driver.add(wheel);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.62, 4, 8), accentMat);
    arm.position.set(side * 0.48, 1.38, -0.12);
    arm.rotation.set(1.15, 0, side * 0.5);
    driver.add(arm);
  }
  kart.add(driver);

  // Wheels spin around x; front pair also steers.
  const wheels = [];
  const tyreGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.44, 18);
  const hubGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.47, 12);
  for (const [x, z, front] of [[-1.05, 1.35, 1], [1.05, 1.35, 1], [-1.08, -1.25, 0], [1.08, -1.25, 0]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.52, z);
    const tyre = new THREE.Mesh(tyreGeo, lambert(0x23203a));
    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, lambert(0xffe14d));
    hub.rotation.z = Math.PI / 2;
    const spinner = new THREE.Group();
    spinner.add(tyre, hub);
    pivot.add(spinner);
    kart.add(pivot);
    wheels.push({ pivot, spinner, front: !!front });
  }

  // Boost flames and the bubble shield start hidden.
  const flames = [];
  for (const side of [-1, 1]) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 1.9, 12),
      new THREE.MeshBasicMaterial({ color: 0x3dffc8, transparent: true, opacity: 0.9 }),
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(side * 0.55, 0.72, -2.85);
    flame.visible = false;
    kart.add(flame);
    flames.push(flame);
    const core = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 1.25, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }),
    );
    core.rotation.x = -Math.PI / 2;
    core.position.set(side * 0.55, 0.72, -2.55);
    core.visible = false;
    kart.add(core);
    flames.push(core);
  }
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 22, 16),
    new THREE.MeshLambertMaterial({
      color: 0x7fe3f2, transparent: true, opacity: 0.34,
      emissive: 0x1b7f96, depthWrite: false,
    }),
  );
  shield.position.y = 1.15;
  shield.visible = false;
  kart.add(shield);

  return { group: kart, wheels, flames, shield, driver };
}
