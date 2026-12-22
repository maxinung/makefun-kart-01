// The circuit's geometry of record: one closed loop around the soda
// plant, plus a narrow conveyor chord that cuts the east wiggle.
// Everything that needs "where am I on the lap?" asks this module.
import { clamp } from './seeded-random.js';

export const ROAD_HALF = 7.2;
export const SHORTCUT_HALF = 4.4;
export const TOTAL_LAPS = 3;

// Hand-placed corners of the loop, in metres, x east and z south.
// The start line sits on the southern straight at the first point and
// the field runs east, up the bottling hall, and back through the yard.
const CORNERS = [
  [0, -95], [48, -94], [86, -76], [104, -38], [96, 2], [66, 22],
  [78, 58], [52, 90], [6, 100], [-44, 92], [-84, 62], [-100, 14],
  [-88, -36], [-52, -78],
];

// The conveyor chord: leaves the loop before the east wiggle and
// rejoins after it. Shorter, narrower, and a syrup slick guards it.
const CHORD = { ax: 100, az: -26, mx: 85, mz: 8, bx: 77, bz: 47 };

const SAMPLES = 760;
const CHORD_SAMPLES = 110;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    z: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  };
}

function buildLoop() {
  const pts = [];
  const n = CORNERS.length;
  const per = Math.ceil(SAMPLES / n);
  for (let i = 0; i < n; i++) {
    const p0 = CORNERS[(i + n - 1) % n], p1 = CORNERS[i];
    const p2 = CORNERS[(i + 1) % n], p3 = CORNERS[(i + 2) % n];
    for (let j = 0; j < per; j++) pts.push(catmull(p0, p1, p2, p3, j / per));
  }
  return finishSamples(pts, true);
}

function finishSamples(pts, closed) {
  const count = pts.length;
  let length = 0;
  for (let i = 0; i < count; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % count];
    a.s = length;
    if (closed || i < count - 1) length += Math.hypot(b.x - a.x, b.z - a.z);
  }
  for (let i = 0; i < count; i++) {
    const prev = pts[(i + count - 1) % count];
    const next = pts[(i + 1) % count];
    let tx = next.x - prev.x, tz = next.z - prev.z;
    const m = Math.hypot(tx, tz) || 1;
    pts[i].tx = tx / m; pts[i].tz = tz / m;
    pts[i].nx = -pts[i].tz; pts[i].nz = pts[i].tx; // left-hand normal
  }
  return { pts, length };
}

const loop = buildLoop();
export const TRACK_LENGTH = loop.length;
export const loopPoints = loop.pts;

// Where the chord leaves and rejoins, expressed in loop metres. The
// belt mouths snap onto the loop centreline itself so the two ribbons
// truly merge instead of leaving a trapping gap between them.
function nearestLoopPoint(x, z) {
  let best = loop.pts[0], bestD = Infinity;
  for (const p of loop.pts) {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
const chordMouth = nearestLoopPoint(CHORD.ax, CHORD.az);
const chordExit = nearestLoopPoint(CHORD.bx, CHORD.bz);
CHORD.ax = chordMouth.x; CHORD.az = chordMouth.z;
CHORD.bx = chordExit.x; CHORD.bz = chordExit.z;
export const SHORTCUT_FROM = chordMouth.s;
export const SHORTCUT_TO = chordExit.s;

const chordPts = [];
for (let i = 0; i <= CHORD_SAMPLES; i++) {
  const t = i / CHORD_SAMPLES, u = 1 - t;
  chordPts.push({
    x: u * u * CHORD.ax + 2 * u * t * CHORD.mx + t * t * CHORD.bx,
    z: u * u * CHORD.az + 2 * u * t * CHORD.mz + t * t * CHORD.bz,
  });
}
const chord = finishSamples(chordPts, false);
for (let i = 0; i < chord.pts.length; i++) {
  const t = i / (chord.pts.length - 1);
  chord.pts[i].s = SHORTCUT_FROM + (SHORTCUT_TO - SHORTCUT_FROM) * t;
}
export const shortcutPoints = chord.pts;
export const SHORTCUT_LENGTH = chord.length;

// Point at a given lap distance, pushed sideways by `lateral` metres.
export const LOOP_SAMPLE_COUNT = loop.pts.length;

export function pointAt(s, lateral = 0) {
  const wrapped = ((s % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  // Samples are evenly spaced per corner segment, not per metre, so
  // the index for a given lap distance needs a search, not a ratio.
  let lo = 0, hi = loop.pts.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (loop.pts[mid].s <= wrapped) lo = mid; else hi = mid - 1;
  }
  const idx = lo;
  const a = loop.pts[idx];
  const b = loop.pts[(idx + 1) % loop.pts.length];
  const span = ((b.s - a.s) + TRACK_LENGTH) % TRACK_LENGTH || 1;
  const t = clamp((wrapped - a.s) / span, 0, 1);
  const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
  const tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t;
  const m = Math.hypot(tx, tz) || 1;
  const nx = -tz / m, nz = tx / m;
  return { x: x + nx * lateral, z: z + nz * lateral, tx: tx / m, tz: tz / m, nx, nz, index: idx };
}

export function shortcutPointAt(t, lateral = 0) {
  const f = clamp(t, 0, 1) * (chord.pts.length - 1);
  const i = Math.min(chord.pts.length - 2, Math.floor(f));
  const a = chord.pts[i], b = chord.pts[i + 1], k = f - i;
  return {
    x: a.x + (b.x - a.x) * k + a.nx * lateral,
    z: a.z + (b.z - a.z) * k + a.nz * lateral,
    tx: a.tx, tz: a.tz, nx: a.nx, nz: a.nz,
  };
}

// Nearest place on either drivable ribbon. `hint` is the caller's last
// loop index so the search stays in a small window each frame.
export function locate(x, z, hint = -1) {
  let best = null;
  const consider = (p, half, onShortcut, index) => {
    const dx = x - p.x, dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (!best || d2 < best.d2) {
      best = {
        d2, dist: Math.sqrt(d2), s: p.s, cx: p.x, cz: p.z,
        tx: p.tx, tz: p.tz, nx: p.nx, nz: p.nz,
        lateral: dx * p.nx + dz * p.nz, half, onShortcut, index,
      };
    }
  };
  const n = loop.pts.length;
  if (hint >= 0) {
    for (let k = -46; k <= 46; k++) {
      const i = ((hint + k) % n + n) % n;
      consider(loop.pts[i], ROAD_HALF, false, i);
    }
  } else {
    for (let i = 0; i < n; i++) consider(loop.pts[i], ROAD_HALF, false, i);
  }
  for (let i = 0; i < chord.pts.length; i++) consider(chord.pts[i], SHORTCUT_HALF, true, hint);
  return best;
}

// How sharply the loop bends a little way ahead (radians of turn).
export function bendAhead(s, metres) {
  const a = pointAt(s), b = pointAt(s + metres);
  const cross = a.tx * b.tz - a.tz * b.tx;
  const dot = a.tx * b.tx + a.tz * b.tz;
  return Math.atan2(cross, dot);
}

// Fixed furniture positions, in lap metres.
export const CRATE_ROWS = [16, TRACK_LENGTH * 0.24, TRACK_LENGTH * 0.52, TRACK_LENGTH * 0.78];
export const CRATE_LATERALS = [-4.6, -1.6, 1.6, 4.6];
export const BOOST_PADS = [
  { s: TRACK_LENGTH * 0.13, lateral: -2.6 },
  { s: TRACK_LENGTH * 0.44, lateral: 2.8 },
  { s: TRACK_LENGTH * 0.66, lateral: -3.0 },
  { s: TRACK_LENGTH * 0.90, lateral: 2.4 },
];
export const GRID_SLOTS = 8;
export function gridSlot(slot) {
  const row = Math.floor(slot / 2);
  const side = slot % 2 === 0 ? -3.1 : 3.1;
  return pointAt(-10 - row * 7.5, side);
}
