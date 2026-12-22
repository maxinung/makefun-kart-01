// DOM heads-up display: lap, place, clock, held item, drift meter and
// a live minimap with one dot per kart.
import { loopPoints, shortcutPoints, TOTAL_LAPS, TRACK_LENGTH } from './track-shape.js';
import { ITEM_INFO } from './item-system.js';
import { formatClock, ordinal } from './seeded-random.js';

const el = (id) => document.getElementById(id);

export class HudView {
  constructor() {
    this.root = el('hud');
    this.lapNum = el('lapNum');
    this.posNum = el('posNum');
    this.clock = el('clock');
    this.itemName = el('itemName');
    this.itemBox = el('itemBox');
    this.speedNum = el('speedNum');
    this.speedFill = el('speedFill');
    this.speedBar = el('speedBar');
    this.driftFill = el('driftFill');
    this.driftWrap = el('driftWrap');
    this.driftTier = el('driftTier');
    this.lapPips = [...el('lapPips').children];
    this.banner = el('banner');
    this.toast = el('toast');
    this.toastUntil = 0;
    this.map = el('minimap').getContext('2d');
    this.mapPath = this.buildMapPath();
  }

  buildMapPath() {
    const xs = loopPoints.map((p) => p.x), zs = loopPoints.map((p) => p.z);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const scale = 158 / Math.max(maxX - minX, maxZ - minZ);
    const project = (x, z) => [
      95 + (x - (minX + maxX) / 2) * scale,
      95 + (z - (minZ + maxZ) / 2) * scale,
    ];
    return {
      project,
      loop: loopPoints.filter((_, i) => i % 8 === 0).map((p) => project(p.x, p.z)),
      chord: shortcutPoints.filter((_, i) => i % 6 === 0).map((p) => project(p.x, p.z)),
    };
  }

  show() { this.root.classList.remove('hidden'); }

  // On the results sheet the standings card owns the right side, so the
  // place pill, minimap and meters step aside instead of peeking out.
  setResultsMode(on) {
    for (const id of ['posBox', 'mapWrap', 'speedBox', 'driftWrap']) {
      document.getElementById(id).style.visibility = on ? 'hidden' : 'visible';
    }
  }
  hide() { this.root.classList.add('hidden'); }

  setBanner(text) { this.banner.textContent = text; }
  showToast(text, seconds = 2.2) {
    this.toast.textContent = text;
    this.toastUntil = performance.now() / 1000 + seconds;
  }

  update(player, racers, raceTime) {
    const lap = Math.min(TOTAL_LAPS, Math.max(1, Math.floor(player.total / TRACK_LENGTH) + 1));
    this.lapNum.textContent = lap + '/' + TOTAL_LAPS;
    this.posNum.textContent = ordinal(player.place);
    this.clock.textContent = formatClock(raceTime);
    const kmh = Math.max(0, Math.round(player.speed * 3.6));
    this.speedNum.textContent = String(kmh);
    this.speedFill.style.width = Math.min(100, kmh / 1.6).toFixed(0) + '%';
    this.speedBar.classList.toggle('hot', kmh >= 112);
    this.lapPips.forEach((pip, i) => pip.classList.toggle('on', i < lap));
    if (player.item) {
      this.itemName.textContent = ITEM_INFO[player.item].label;
      this.itemBox.style.setProperty('--item', ITEM_INFO[player.item].color);
    } else {
      this.itemName.textContent = '— grab a crate —';
      this.itemBox.style.setProperty('--item', '#5c6e58');
    }
    const charge = player.drifting ? Math.min(1, player.driftCharge / 0.9) : 0;
    this.driftFill.style.width = (charge * 100).toFixed(0) + '%';
    const tier = charge >= 0.94 ? 3 : charge >= 0.5 ? 2 : charge > 0.04 ? 1 : 0;
    this.driftWrap.className = tier ? 't' + tier : '';
    this.driftTier.textContent =
      tier === 3 ? 'MAX BOOST!' : tier === 2 ? 'BOOST READY' : tier === 1 ? 'CHARGING…' : '';
    if (performance.now() / 1000 > this.toastUntil) this.toast.textContent = '';
    this.drawMap(player, racers);
  }

  drawMap(player, racers) {
    const g = this.map;
    g.clearRect(0, 0, 190, 190);
    const trace = (pts, close) => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
      if (close) g.closePath();
      g.stroke();
    };
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(243,234,216,0.92)'; g.lineWidth = 13;
    trace(this.mapPath.loop, true);
    g.strokeStyle = '#2b2f33'; g.lineWidth = 8;
    trace(this.mapPath.loop, true);
    g.strokeStyle = '#e3a63b'; g.lineWidth = 5;
    g.setLineDash([7, 5]);
    trace(this.mapPath.chord, false);
    g.setLineDash([]);
    const [sx, sy] = this.mapPath.loop[0];
    g.fillStyle = '#ffffff';
    g.fillRect(sx - 5, sy - 5, 10, 10);
    g.strokeStyle = '#10282a'; g.lineWidth = 2;
    g.strokeRect(sx - 5, sy - 5, 10, 10);
    for (const racer of racers) {
      if (racer === player) continue;
      const [x, y] = this.mapPath.project(racer.x, racer.z);
      g.beginPath();
      g.arc(x, y, 6, 0, Math.PI * 2);
      g.fillStyle = '#' + racer.color.toString(16).padStart(6, '0');
      g.fill();
      g.strokeStyle = 'rgba(243,234,216,0.9)'; g.lineWidth = 2; g.stroke();
    }
    const [px, py] = this.mapPath.project(player.x, player.z);
    g.beginPath();
    g.arc(px, py, 9, 0, Math.PI * 2);
    g.fillStyle = '#e4573d'; g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 3.5; g.stroke();
    g.strokeStyle = 'rgba(243,234,216,0.55)'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(px, py, 11, 0, Math.PI * 2); g.stroke();
  }
}
