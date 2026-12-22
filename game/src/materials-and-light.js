// Shared surface recipes and the plant's lighting rig. Every mesh in
// the game picks a finish from here — lacquered kart paint, brushed
// tank metal, bottle glass, rough factory concrete — so sunlight rakes
// across the scene with real specular falloff instead of flat colour.

const THREE = window.THREE;

// Candy-lacquer paint: tight highlight, saturated body colour.
export function glossyPaint(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? 0.28, metalness: 0.08,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    map: opts.map ?? null,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    flatShading: !!opts.flatShading,
  });
}

// Chalky, light-swallowing surfaces: tyres, seats, concrete, curbs.
export function matteSurface(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? 0.92, metalness: 0.0,
    map: opts.map ?? null,
    bumpMap: opts.bumpMap ?? null, bumpScale: opts.bumpScale ?? 0,
    emissive: opts.emissive ?? 0x000000,
    side: opts.side ?? THREE.FrontSide,
    flatShading: !!opts.flatShading,
  });
}

// Pipes, exhausts, roller drums, tank bands.
export function brushedMetal(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? 0.34, metalness: 0.85,
    emissive: opts.emissive ?? 0x000000,
    map: opts.map ?? null,
  });
}

// Bottle towers and the bubble shield: see-through with a hard glint.
export function bottleGlass(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.12, metalness: 0.0,
    transparent: true, opacity: opts.opacity ?? 0.94,
    map: opts.map ?? null,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    clearcoat: 0.7, clearcoatRoughness: 0.25,
    depthWrite: opts.depthWrite ?? true,
  });
}

// Self-lit accents: boost pads, start lights, crate cores, signs.
export function glowingTrim(color, strength = 0.85) {
  return new THREE.MeshStandardMaterial({
    color, roughness: 0.4, metalness: 0.0,
    emissive: color, emissiveIntensity: strength,
  });
}

// Layered daylight: warm key sun with soft shadows, cool sky bounce
// from above, peach floor bounce from below, and a faint opposite fill
// so shadow sides keep their colour instead of going grey.
export function installLighting(scene) {
  const skyBounce = new THREE.HemisphereLight(0xd8e2d4, 0xcbb892, 0.36);
  scene.add(skyBounce);
  scene.add(new THREE.AmbientLight(0xfff2df, 0.07));

  const sun = new THREE.DirectionalLight(0xffe7bd, 1.28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -78;
  sun.shadow.camera.right = 78;
  sun.shadow.camera.top = 78;
  sun.shadow.camera.bottom = -78;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 340;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const fill = new THREE.DirectionalLight(0xbcd2cc, 0.22);
  fill.position.set(120, 70, 140);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xe8c39a, 0.14);
  rim.position.set(-40, 26, 180);
  scene.add(rim);
  return sun;
}

// Gradient dome with a warm horizon band, a saturated zenith and a
// soft sun glow baked toward the key light's side of the sky.
export function buildGradientSky(scene) {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(640, 32, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader:
        'varying vec3 vDir;' +
        'void main(){ vDir = normalize(position);' +
        ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec3 vDir;' +
        'void main(){' +
        ' float h = clamp(vDir.y, -0.06, 1.0);' +
        ' vec3 horizon = vec3(0.95, 0.85, 0.70);' +
        ' vec3 mid = vec3(0.58, 0.73, 0.72);' +
        ' vec3 zenith = vec3(0.23, 0.44, 0.54);' +
        ' vec3 c = mix(horizon, mid, smoothstep(0.0, 0.20, h));' +
        ' c = mix(c, zenith, smoothstep(0.18, 0.72, h));' +
        ' vec3 sunDir = normalize(vec3(-0.52, 0.62, -0.42));' +
        ' float glow = pow(max(dot(vDir, sunDir), 0.0), 18.0);' +
        ' c += vec3(1.0, 0.82, 0.55) * glow * 0.40;' +
        ' float disc = smoothstep(0.9993, 0.9997, dot(vDir, sunDir));' +
        ' c += vec3(1.0, 0.95, 0.80) * disc;' +
        ' gl_FragColor = vec4(c, 1.0); }',
    }),
  );
  scene.add(dome);
  return dome;
}
