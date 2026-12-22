// Tiny deterministic random source so staged scenes and item rolls
// can be replayed exactly from a seed in the page address.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function pickWeighted(random, entries) {
  let total = 0;
  for (const entry of entries) total += entry.weight;
  let roll = random() * total;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) return entry.value;
  }
  return entries[entries.length - 1].value;
}

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const lerp = (a, b, t) => a + (b - a) * t;

export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function formatClock(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.-';
  const mins = Math.floor(seconds / 60);
  const secs = seconds - mins * 60;
  return mins + ':' + secs.toFixed(1).padStart(4, '0');
}

export function ordinal(place) {
  return place + (['th', 'st', 'nd', 'rd'][place] || 'th');
}
