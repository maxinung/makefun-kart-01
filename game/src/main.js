// POP! GRAND PRIX — boot, rendering, camera work and scene staging.
// The race rules live in race-director.js; this file makes it visible.
import { buildTrack } from './track-mesh.js';
import { buildScenery } from './factory-scenery.js';
import { buildKart } from './kart-model.js';
import { ItemSystem, ITEM_INFO } from './item-system.js';
import { RaceDirector } from './race-director.js';
import { HudView } from './hud-view.js';
import { Input } from './keyboard-input.js';
import { SoundSynth } from './sound-synth.js';
import { ParticlePool, CONFETTI } from './visual-effects.js';
import { pointAt, shortcutPointAt, TRACK_LENGTH, TOTAL_LAPS } from './track-shape.js';
import { makeRandom, clamp, formatClock, ordinal, wrapAngle } from './seeded-random.js';

const THREE = window.THREE;
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const random = makeRandom(seed * 7919 + 13);
const shot = params.get('shot');

const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById('gl'), antialias: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xaee9f5, 190, 430);
const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 900);

function buildSky() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(620, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position;' +
        ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vP;' +
        'void main(){ float h = clamp(normalize(vP).y, -0.08, 1.0);' +
        ' vec3 low = vec3(0.98, 0.90, 0.78); vec3 mid = vec3(0.55, 0.90, 0.97);' +
        ' vec3 top = vec3(0.16, 0.62, 0.94);' +
        ' vec3 c = mix(low, mid, smoothstep(0.0, 0.24, h));' +
        ' c = mix(c, top, smoothstep(0.22, 0.75, h));' +
        ' gl_FragColor = vec4(c, 1.0); }',
    }),
  );
  scene.add(sky);
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(34, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff3a6, fog: false }),
  );
  sun.position.set(-330, 300, -430);
  sun.lookAt(0, 0, 0);
  scene.add(sun);
}
buildSky();

const hemi = new THREE.HemisphereLight(0xd8f6ff, 0xffd9a8, 0.8);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xffffff, 1.55);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -85;
sunLight.shadow.camera.right = 85;
sunLight.shadow.camera.top = 85;
sunLight.shadow.camera.bottom = -85;
sunLight.shadow.camera.far = 320;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight, sunLight.target);

const { pads } = buildTrack(scene);
const { clouds } = buildScenery(scene);
const particles = new ParticlePool(scene);
const hud = new HudView();
const input = new Input();
const sound = new SoundSynth();

const items = new ItemSystem(scene, random, {
  onPickup(racer, crate) {
    particles.burst(crate.x, 2, crate.z, CONFETTI, 16, 5, 0.7, 0.9);
    if (racer.isPlayer) {
      sound.pickup();
      hud.showToast(ITEM_INFO[racer.item].label + '!', 1.5);
    }
  },
  onUse(racer, item) {
    if (!racer.isPlayer) return;
    if (item === 'burst') { sound.boost(); hud.showToast('SODA BURST!', 1.1); }
    if (item === 'shield') { sound.shieldUp(); hud.showToast('BUBBLE UP!', 1.1); }
    if (item === 'syrup') { sound.splat(); hud.showToast('SYRUP DROPPED!', 1.1); }
    if (item === 'cap') { sound.launch(); hud.showToast('CAP AWAY!', 1.1); }
  },
  onHit(victim, source, shielded) {
    particles.burst(victim.x, 1.6, victim.z,
      shielded ? [0x7fe3f2, 0xffffff] : CONFETTI, 22, 7, 0.85, 1);
    if (victim.isPlayer) {
      sound[shielded ? 'shieldUp' : 'spin']();
      hud.showToast(shielded ? 'SHIELD SAVED YOU!' : 'SPUN OUT!', 1.6);
    } else if (source === 'cap') {
      hud.showToast('CAP HIT ' + victim.name + '!', 1.4);
      sound.thud();
    }
  },
  onSplat(racer) {
    particles.burst(racer.x, 0.7, racer.z, [0x9b5de5, 0xd8b4fe], 14, 4, 0.6, 0.9);
    if (racer.isPlayer) { sound.splat(); hud.showToast('STUCK IN SYRUP!', 1.4); }
  },
});

const director = new RaceDirector(pads, items, random, {
  banner: (text) => hud.setBanner(text),
  toast: (text, secs) => hud.showToast(text, secs),
  sound: (name, arg) => {
    if (name === 'beep') sound.beep(arg);
    else if (sound[name]) sound[name]();
  },
  onPlayerFinish: (player, standings) => showResults(player, standings),
});

for (const racer of director.racers) {
  racer.mesh = buildKart(racer.color, racer.accent, racer.plate);
  scene.add(racer.mesh.group);
}

let camHeading = director.player.heading;
let camFov = 62;
const camPos = new THREE.Vector3(0, 40, -160);
const camTarget = new THREE.Vector3();

function syncKartMesh(racer, dt, time) {
  const mesh = racer.mesh;
  mesh.group.position.set(racer.x, 0, racer.z);
  mesh.group.rotation.set(0, racer.heading + racer.yawOffset + racer.spinAngle, 0);
  const lean = clamp(-racer.steerVisual * Math.abs(racer.speed) * 0.004, -0.14, 0.14);
  mesh.group.rotation.z = lean + (racer.drifting ? racer.driftDir * 0.07 : 0);
  mesh.group.rotation.x = racer.boostTime > 0 ? -0.035 : clamp(-racer.speed * 0.0006, -0.02, 0.02);
  mesh.group.position.y = Math.abs(racer.speed) > 2
    ? Math.abs(Math.sin(time * 22 + racer.slot * 3)) * 0.045 : 0;
  for (const wheel of mesh.wheels) {
    wheel.spinner.rotation.x += racer.speed * dt / 0.52;
    if (wheel.front) wheel.pivot.rotation.y = racer.steerVisual * 0.42;
  }
  const boosting = racer.boostTime > 0;
  mesh.flames.forEach((flame, i) => {
    flame.visible = boosting;
    if (boosting) {
      const flicker = 0.85 + Math.sin(time * 46 + i * 2.4 + racer.slot) * 0.3;
      flame.scale.set(flicker, flicker * (1 + racer.boostPower * 0.03), flicker);
    }
  });
  mesh.shield.visible = racer.shieldTime > 0;
  if (mesh.shield.visible) {
    mesh.shield.rotation.y += dt * 1.8;
    const pulse = 1 + Math.sin(time * 6 + racer.slot) * 0.045;
    mesh.shield.scale.setScalar(pulse);
  }
  mesh.driver.rotation.z = racer.steerVisual * 0.16;
  mesh.driver.position.y = Math.sin(time * 9 + racer.slot * 2) * 0.03;

  // Tyre smoke while drifting, sparkle trail while boosting.
  if (racer.drifting && Math.abs(racer.speed) > 10 && Math.random() < 0.75) {
    const back = { x: racer.x - Math.sin(racer.heading) * 1.5, z: racer.z - Math.cos(racer.heading) * 1.5 };
    const tier = racer.driftCharge > 0.85 ? 0xff5d8f : racer.driftCharge > 0.45 ? 0xffe14d : 0xffffff;
    particles.spawn(back.x, 0.45, back.z, {
      vx: (Math.random() - 0.5) * 2.4, vy: 1.6 + Math.random() * 1.6,
      vz: (Math.random() - 0.5) * 2.4, life: 0.65, size: 1.15, grow: 2.4, color: tier,
    });
  }
  if (boosting && Math.random() < 0.8) {
    particles.spawn(
      racer.x - Math.sin(racer.heading) * 2.6, 0.75,
      racer.z - Math.cos(racer.heading) * 2.6,
      { vx: -Math.sin(racer.heading) * 6, vy: 0.6, vz: -Math.cos(racer.heading) * 6,
        life: 0.4, size: 0.85, color: Math.random() < 0.5 ? 0x3dffc8 : 0xffffff },
    );
  }
}

function chaseCamera(dt, wide = 1) {
  const player = director.player;
  const diff = wrapAngle(player.heading - camHeading);
  camHeading += diff * Math.min(1, dt * 3.4);
  const back = 11.5 * wide, up = 5.3 * wide;
  const desired = new THREE.Vector3(
    player.x - Math.sin(camHeading) * back,
    up,
    player.z - Math.cos(camHeading) * back,
  );
  camPos.lerp(desired, Math.min(1, dt * 5.5));
  camera.position.copy(camPos);
  camTarget.set(
    player.x + Math.sin(camHeading) * 10, 1.7,
    player.z + Math.cos(camHeading) * 10,
  );
  camera.lookAt(camTarget);
  const targetFov = 62 + (player.boostTime > 0 ? 9 : 0) + clamp(player.speed - 26, 0, 14) * 0.35;
  camFov += (targetFov - camFov) * Math.min(1, dt * 4);
  if (Math.abs(camera.fov - camFov) > 0.05) {
    camera.fov = camFov;
    camera.updateProjectionMatrix();
  }
}

// ---------- results sheet ----------
function showResults(player, standings) {
  hud.setResultsMode(true);
  sound.fanfare();
  sound.stopMusic();
  const titles = { 1: 'YOU WIN!', 2: 'SO CLOSE!', 3: 'PODIUM!' };
  document.getElementById('resultTitle').textContent =
    titles[player.place] || ('FINISHED ' + ordinal(player.place).toUpperCase());
  const list = document.getElementById('standings');
  list.innerHTML = '';
  standings.forEach((racer, i) => {
    const li = document.createElement('li');
    if (racer.isPlayer) li.className = 'me';
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = '#' + racer.color.toString(16).padStart(6, '0');
    const when = document.createElement('span');
    when.className = 'when';
    when.textContent = formatClock(racer.finished ? racer.finishTime : racer.projectedTime);
    li.append(String(i + 1) + '.', swatch, racer.name, when);
    list.appendChild(li);
  });
  document.getElementById('results').classList.remove('hidden');
  for (let i = 0; i < 5; i++) {
    particles.burst(player.x + (Math.random() - 0.5) * 14, 6 + i,
      player.z + (Math.random() - 0.5) * 14, CONFETTI, 34, 8, 1.6, 1.05);
  }
}

function beginRace() {
  sound.unlock();
  sound.startMusic();
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('results').classList.add('hidden');
  hud.show();
  hud.setResultsMode(false);
  hud.setBanner('');
  camHeading = director.player.heading;
  const p = director.player;
  camPos.set(p.x - Math.sin(camHeading) * 13, 6.4, p.z - Math.cos(camHeading) * 13);
  director.startCountdown();
}

document.getElementById('startBtn').addEventListener('click', beginRace);
document.getElementById('againBtn').addEventListener('click', () => {
  director.reset();
  beginRace();
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && director.state === 'menu') beginRace();
  if (event.code === 'KeyM') {
    sound.unlock();
    hud.showToast(sound.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.2);
  }
  if (event.code === 'KeyP' && director.state === 'racing') {
    director.paused = !director.paused;
    hud.setBanner(director.paused ? 'PAUSED' : '');
  }
});

// ---------- deterministic staging for screenshots ----------
function placeAt(racer, s, lateral, speed, lapBase = 0) {
  const at = pointAt(s, lateral);
  racer.x = at.x; racer.z = at.z;
  racer.heading = Math.atan2(at.tx, at.tz);
  racer.vx = at.tx * speed; racer.vz = at.tz * speed;
  racer.speed = speed;
  racer.s = ((s % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  racer.total = lapBase + s;
  racer.hint = at.index;
  racer.located = null;
}

function stageShot(name) {
  document.getElementById('menu').classList.add('hidden');
  hud.show();
  const player = director.player;
  const rivals = director.racers.filter((r) => !r.isPlayer);
  if (name === 'grid') {
    director.state = 'countdown';
    hud.showToast('ON YOUR MARKS!', 99);
    const camAt = pointAt(-46, -12.5);
    const lookAt = pointAt(15, 0);
    camera.position.set(camAt.x, 13.5, camAt.z);
    camera.lookAt(lookAt.x, 1.2, lookAt.z);
    director.raceTime = 0;
  } else if (name === 'race') {
    director.state = 'racing';
    director.raceTime = 39.4;
    const rowS = TRACK_LENGTH * 0.52;
    placeAt(player, rowS - 17, -2.2, 31, TRACK_LENGTH);
    player.drifting = true; player.driftDir = 1; player.driftCharge = 0.95;
    player.yawOffset = 0.5; player.steerVisual = 0.9;
    player.boostTime = 1.4; player.boostPower = 13;
    player.item = 'burst';
    placeAt(rivals[0], rowS - 4, 2.6, 30, TRACK_LENGTH);
    placeAt(rivals[1], rowS + 7, -3.4, 29, TRACK_LENGTH);
    placeAt(rivals[2], rowS - 27, 3.2, 30, TRACK_LENGTH);
    placeAt(rivals[3], rowS - 34, -4.2, 28, TRACK_LENGTH);
    placeAt(rivals[4], rowS - 44, 1.4, 28, TRACK_LENGTH);
    placeAt(rivals[5], rowS - 55, -1.6, 27, TRACK_LENGTH);
    placeAt(rivals[6], rowS - 66, 3.8, 27, TRACK_LENGTH);
    rivals[0].shieldTime = 6;
    items.launchCap(player);
    const cap = items.caps[items.caps.length - 1];
    const capAt = pointAt(rowS - 9, 0.6);
    cap.x = capAt.x; cap.z = capAt.z;
    cap.mesh.position.set(cap.x, 1.3, cap.z);
    const slickAt = pointAt(rowS - 7, 4.7);
    items.dropPuddle(slickAt.x, slickAt.z, rivals[2]);
    for (let i = 0; i < 26; i++) {
      const back = 1.6 + i * 0.34;
      particles.spawn(
        player.x - Math.sin(player.heading) * back + (Math.random() - 0.5) * 1.6,
        0.5 + i * 0.05,
        player.z - Math.cos(player.heading) * back + (Math.random() - 0.5) * 1.6,
        { vx: 0, vy: 0.7, vz: 0, life: 1.6, size: 1.0 + i * 0.05,
          color: i % 3 ? 0xffffff : 0xff5d8f },
      );
    }
    hud.showToast('DRIFT BOOST READY!', 99);
    camHeading = player.heading;
    camPos.set(player.x - Math.sin(camHeading) * 12.5, 5.8, player.z - Math.cos(camHeading) * 12.5);
    chaseCamera(1);
  } else if (name === 'shortcut') {
    director.state = 'racing';
    director.raceTime = 31.2;
    const at = shortcutPointAt(0.42, -0.6);
    player.x = at.x; player.z = at.z;
    player.heading = Math.atan2(at.tx, at.tz);
    player.vx = at.tx * 34; player.vz = at.tz * 34; player.speed = 34;
    player.s = TRACK_LENGTH * 0.30;
    player.total = TRACK_LENGTH + player.s;
    player.boostTime = 1.6; player.boostPower = 13;
    player.item = 'shield';
    const rivalAt = pointAt(player.s - 27, 2.5);
    placeAt(rivals[0], player.s + 16, -2.5, 29, TRACK_LENGTH);
    rivals[1].x = rivalAt.x; rivals[1].z = rivalAt.z;
    rivals[1].heading = Math.atan2(rivalAt.tx, rivalAt.tz);
    rivals[1].total = TRACK_LENGTH + player.s - 27;
    rivals[1].s = player.s - 27; rivals[1].speed = 28;
    rivals.slice(2).forEach((rival, i) =>
      placeAt(rival, player.s - 46 - i * 13, (i % 2 ? 3 : -3), 27, TRACK_LENGTH));
    hud.showToast('CONVEYOR SHORTCUT!', 99);
    camHeading = player.heading;
    const side = { x: Math.cos(camHeading), z: -Math.sin(camHeading) };
    camera.position.set(
      player.x - Math.sin(camHeading) * 12 + side.x * 4.5, 6.6,
      player.z - Math.cos(camHeading) * 12 + side.z * 4.5,
    );
    const ahead = shortcutPointAt(0.62, 0);
    camera.lookAt(ahead.x, 1.4, ahead.z);
  } else if (name === 'finish') {
    director.state = 'finished';
    director.raceTime = 72.6;
    placeAt(player, 3.5, -2.4, 30, TRACK_LENGTH * TOTAL_LAPS);
    player.finished = true;
    player.finishTime = 72.6;
    player.boostTime = 1.2; player.boostPower = 11;
    rivals.forEach((rival, i) => {
      placeAt(rival, -14 - i * 11, i % 2 ? 3.1 : -3.1, 27, TRACK_LENGTH * TOTAL_LAPS);
      rival.projectedTime = 74.1 + i * 1.9;
    });
    director.updatePlaces();
    hud.showToast('', 0);
    const camAt = pointAt(30, 13);
    camera.position.set(camAt.x, 6.5, camAt.z);
    const lookAt = pointAt(-3, 0);
    camera.lookAt(lookAt.x, 3.2, lookAt.z);
    for (let i = 0; i < 4; i++) {
      particles.burst(player.x + (i - 1.5) * 5, 6 + i * 1.4, player.z + (i % 2) * 4,
        CONFETTI, 30, 7, 2.2, 1.05);
    }
    showResults(player, director.standings);
  }
  director.updatePlaces();
  for (const racer of director.racers) syncKartMesh(racer, 0.016, 2.5);
  hud.update(player, director.racers, director.raceTime);
}

// ---------- main loop ----------
function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

if (shot) stageShot(shot);

let last = performance.now();
let elapsed = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  for (const cloud of clouds) {
    cloud.position.x += dt * 1.1;
    if (cloud.position.x > 210) cloud.position.x = -210;
  }
  const player = director.player;
  if (!shot) {
    if (director.state === 'menu') {
      const a = elapsed * 0.07;
      camera.position.set(Math.cos(a) * 118, 46, Math.sin(a) * 118 - 10);
      camera.lookAt(0, 2, -18);
      for (const racer of director.racers) syncKartMesh(racer, dt, elapsed);
    } else {
      const steps = 2;
      for (let i = 0; i < steps; i++) {
        director.step(dt / steps, input.drive());
      }
      for (const racer of director.racers) syncKartMesh(racer, dt, elapsed);
      chaseCamera(dt, director.state === 'countdown' ? 1.18 : 1);
      hud.update(player, director.racers, director.raceTime);
      sound.setEngine(
        clamp(Math.abs(player.speed) / 44, 0, 1),
        player.drifting,
        director.state === 'racing' || director.state === 'countdown',
      );
    }
    input.endFrame();
  } else {
    // Staged scenes stay frozen except for sparkle and crate bobbing.
    items.time += dt;
    for (const crate of items.crates) {
      crate.mesh.rotation.y += dt * 2.4;
      crate.mesh.position.y = 1.55 + Math.sin(items.time * 3 + crate.phase) * 0.28;
    }
    for (const racer of director.racers) {
      racer.mesh.flames.forEach((flame, i) => {
        if (flame.visible) {
          const flicker = 0.9 + Math.sin(elapsed * 40 + i * 2.4) * 0.25;
          flame.scale.set(flicker, flicker * 1.35, flicker);
        }
      });
    }
  }
  particles.update(shot ? dt * 0.35 : dt);
  sunLight.position.set(player.x - 70, 110, player.z - 45);
  sunLight.target.position.set(player.x, 0, player.z);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

