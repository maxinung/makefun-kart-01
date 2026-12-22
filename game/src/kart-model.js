// One chunky sticker-style kart plus its helmeted driver, tinted per
// racer. Forward is +z in local space so heading maps straight to yaw.
import { plateTexture } from './canvas-textures.js';
import {
  glossyPaint, matteSurface, brushedMetal, glowingTrim,
} from './materials-and-light.js';

const THREE = window.THREE;
const INK = 0x142e2c;

// Lacquered paint for bodywork; matte and metal finishes for the rest.
function lambert(color) { return glossyPaint(color, { roughness: 0.46 }); }
function part(geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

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
  const inkMat = matteSurface(INK, { roughness: 0.72 });
  const chrome = brushedMetal(0xd7e3ee);

  // Soft grounding blob beneath the chassis, under the real shadow.
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 26),
    new THREE.MeshBasicMaterial({
      color: 0x0a2432, transparent: true, opacity: 0.32, depthWrite: false,
    }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.035;
  blob.scale.set(1, 1.45, 1);
  kart.add(blob);
  // Dark floor pan and a painted deck stripe layer the bodywork.
  kart.add(outlined(part(new THREE.BoxGeometry(2.18, 0.22, 3.75), inkMat, 0, 0.33, 0)));
  kart.add(part(new THREE.BoxGeometry(0.62, 0.1, 2.5), accentMat, 0, 1.0, 0.55));

  const tub = outlined(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 3.1), bodyMat));
  tub.position.y = 0.62;
  kart.add(tub);
  const nose = outlined(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.5, 1.15), bodyMat));
  nose.position.set(0, 0.55, 1.95);
  nose.rotation.x = 0.1;
  kart.add(nose);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), bodyMat);
  snout.scale.set(1.15, 0.62, 1);
  snout.position.set(0, 0.58, 2.45);
  snout.castShadow = true;
  kart.add(snout);
  const frontWing = outlined(part(new THREE.BoxGeometry(2.5, 0.14, 0.62), bodyMat, 0, 0.34, 2.72));
  frontWing.rotation.x = -0.16;
  kart.add(frontWing);
  for (const side of [-1, 1]) {
    kart.add(part(new THREE.SphereGeometry(0.21, 14, 10),
      glowingTrim(0xf0d9a8, 0.9), side * 0.52, 0.8, 2.6));
    kart.add(part(new THREE.BoxGeometry(0.12, 0.44, 0.66), accentMat, side * 1.24, 0.48, 2.72));
  }
  for (const side of [-1, 1]) {
    const pod = outlined(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 1.85), bodyMat));
    pod.position.set(side * 1.14, 0.6, -0.2);
    kart.add(pod);
    for (let v = 0; v < 3; v++) {
      kart.add(part(new THREE.BoxGeometry(0.08, 0.1, 0.42), inkMat,
        side * 1.45, 0.72, -0.72 + v * 0.52));
    }
    kart.add(part(new THREE.BoxGeometry(0.16, 0.34, 2.6), bodyMat, side * 1.22, 0.3, 0.15));
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.95, 14), chrome);
    pipe.castShadow = true;
    pipe.rotation.x = Math.PI / 2.25;
    pipe.position.set(side * 0.55, 0.78, -1.85);
    kart.add(pipe);
  }
  const seat = outlined(new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.42), lambert(INK)));
  seat.position.set(0, 1.05, -1.05);
  seat.rotation.x = -0.16;
  kart.add(seat);
  kart.add(part(new THREE.BoxGeometry(0.78, 0.42, 0.2), accentMat, 0, 1.74, -1.26));
  kart.add(part(new THREE.TorusGeometry(0.56, 0.07, 10, 22, Math.PI), chrome, 0, 1.3, -1.32));
  const wing = outlined(new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 0.62), bodyMat));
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
    glossyPaint(0xffffff, {
      map: plateTexture(plateText, '#' + new THREE.Color(colorHex).getHexString()),
      roughness: 0.4,
    }),
  );
  plate.position.set(0, 0.95, -2.02);
  plate.rotation.y = Math.PI;
  kart.add(plate);

  // Driver: suit torso, big helmet, dark visor, arms to the wheel.
  const driver = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.55, 6, 12), bodyMat);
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
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.54, 20, 14, -0.78, 1.56, 1.02, 0.74),
    glossyPaint(0x101c38, { roughness: 0.08 }));
  visor.position.set(0, 2.06, -0.36);
  driver.add(visor);
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }));
  glint.position.set(-0.24, 2.32, 0.06);
  driver.add(glint);
  driver.add(part(new THREE.BoxGeometry(0.16, 0.78, 0.08), bodyMat, 0, 1.36, -0.1));
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 22), lambert(INK));
  wheel.position.set(0, 1.32, 0.28);
  wheel.rotation.x = -0.5;
  driver.add(wheel);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.62, 4, 8), accentMat);
    arm.position.set(side * 0.48, 1.38, -0.12);
    arm.rotation.set(1.15, 0, side * 0.5);
    driver.add(arm);
    driver.add(part(new THREE.SphereGeometry(0.19, 12, 10), bodyMat, side * 0.4, 1.38, 0.3));
    const boot = part(new THREE.BoxGeometry(0.3, 0.22, 0.55), inkMat, side * 0.42, 0.72, 0.95);
    boot.rotation.x = -0.35;
    driver.add(boot);
  }
  kart.add(driver);

  // Wheels spin around x; front pair also steers.
  const wheels = [];
  const tyreGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.44, 18);
  const hubGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.47, 12);
  for (const [x, z, front] of [[-1.05, 1.35, 1], [1.05, 1.35, 1], [-1.08, -1.25, 0], [1.08, -1.25, 0]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, front ? 0.52 : 0.6, z);
    const tyre = new THREE.Mesh(tyreGeo, matteSurface(0x1e2226, { roughness: 0.96 }));
    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, brushedMetal(accentHex, { roughness: 0.3 }));
    hub.rotation.z = Math.PI / 2;
    const spinner = new THREE.Group();
    spinner.add(tyre, hub);
    // Tread blocks and three spokes make wheel spin readable at speed.
    const treadGeo = new THREE.BoxGeometry(0.4, 0.09, 0.2);
    const treadMat = matteSurface(0x2e3438, { roughness: 1 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const block = new THREE.Mesh(treadGeo, treadMat);
      block.position.set(0, Math.sin(a) * 0.52, Math.cos(a) * 0.52);
      block.rotation.x = -a;
      spinner.add(block);
    }
    const spokeGeo = new THREE.BoxGeometry(0.5, 0.16, 0.78);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(spokeGeo, brushedMetal(0xf2f6fa, { roughness: 0.28 }));
      spoke.rotation.x = (i / 3) * Math.PI;
      spinner.add(spoke);
    }
    if (!front) spinner.scale.setScalar(1.16);
    pivot.add(spinner);
    kart.add(pivot);
    wheels.push({ pivot, spinner, front: !!front });
  }

  // Boost flames and the bubble shield start hidden.
  const flames = [];
  for (const side of [-1, 1]) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 2.3, 14),
      new THREE.MeshBasicMaterial({ color: 0x5fa88a, transparent: true, opacity: 0.88 }),
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(side * 0.55, 0.76, -3.15);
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
    new THREE.SphereGeometry(2.4, 26, 18),
    glossyPaint(0xa8c8c4, {
      roughness: 0.1, transparent: true, opacity: 0.3,
      emissive: 0x177e7a, emissiveIntensity: 0.55,
    }),
  );
  shield.material.depthWrite = false;
  const equator = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.05, 8, 40), glowingTrim(0xd8e4dc, 0.7),
  );
  equator.rotation.x = Math.PI / 2;
  shield.add(equator);
  shield.position.y = 1.2;
  shield.visible = false;
  kart.add(shield);

  return { group: kart, wheels, flames, shield, driver };
}
