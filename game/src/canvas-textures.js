// Every painted surface in the plant is drawn here on small canvases:
// road markings, checkerboard floor, bottle labels, banners, crates.
// Nothing is fetched; the whole factory is procedural.
const THREE = window.THREE;

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function roadTexture() {
  const tex = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#1e3f55'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 260; i++) g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    g.fillStyle = '#ff5d8f'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h);
    g.fillStyle = '#fff7e6'; g.fillRect(14, 0, 8, h); g.fillRect(w - 22, 0, 8, h);
    g.fillStyle = '#ffe14d';
    g.fillRect(w / 2 - 6, 18, 12, 92); // one centre dash per tile
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function conveyorTexture() {
  const tex = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#0e9db8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0b7d94';
    for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 5);
    g.fillStyle = '#ffe14d';
    g.beginPath();
    g.moveTo(38, 168); g.lineTo(128, 66); g.lineTo(218, 168);
    g.lineTo(218, 214); g.lineTo(128, 112); g.lineTo(38, 214);
    g.closePath(); g.fill();
    g.fillStyle = '#ff5d8f'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function floorTexture() {
  const tex = makeCanvas(256, 256, (g, w, h) => {
    const cells = 4, cell = w / cells;
    for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
      g.fillStyle = (x + y) % 2 ? '#74dcbc' : '#ffe6b3';
      g.fillRect(x * cell, y * cell, cell, cell);
    }
    g.strokeStyle = 'rgba(29,20,64,0.18)'; g.lineWidth = 3;
    for (let i = 0; i <= cells; i++) {
      g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * cell); g.lineTo(w, i * cell); g.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  return tex;
}

export function checkerTexture(cols = 10, rows = 2) {
  return makeCanvas(cols * 32, rows * 32, (g) => {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      g.fillStyle = (x + y) % 2 ? '#1d1440' : '#ffffff';
      g.fillRect(x * 32, y * 32, 32, 32);
    }
  });
}

export function bannerTexture() {
  return makeCanvas(1024, 160, (g, w, h) => {
    g.fillStyle = '#fff7e6'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w / 40; x++) {
      g.fillStyle = x % 2 ? '#1d1440' : '#ffffff';
      g.fillRect(x * 40, 0, 40, 26); g.fillRect(x * 40 + (x % 2 ? -40 : 40), h - 26, 40, 26);
    }
    g.font = '900 84px "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = '#1d1440';
    g.strokeText('POP! GRAND PRIX', w / 2, h / 2 + 4);
    g.fillStyle = '#ff5d8f';
    g.fillText('POP! GRAND PRIX', w / 2, h / 2 + 4);
  });
}

export function labelTexture(word, bg, fg) {
  const tex = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 46; i++) {
      g.beginPath();
      g.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 9, 0, 7);
      g.fill();
    }
    g.fillStyle = fg; g.fillRect(0, h * 0.34, w, h * 0.32);
    g.font = '900 54px "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.fillText(word, w / 2, h * 0.5);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = 2;
  return tex;
}

export function crateTexture() {
  return makeCanvas(128, 128, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#ff8fb8'); grad.addColorStop(0.5, '#ffe14d');
    grad.addColorStop(1, '#22c8e5');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d1440'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.font = '900 74px "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#1d1440';
    g.strokeText('?', w / 2, h / 2 + 4);
    g.fillStyle = '#ffffff'; g.fillText('?', w / 2, h / 2 + 4);
  });
}

export function padTexture() {
  const tex = makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#123a4d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3dffc8';
    for (let i = 0; i < 3; i++) {
      const y = 18 + i * 36;
      g.beginPath();
      g.moveTo(18, y + 26); g.lineTo(w / 2, y); g.lineTo(w - 18, y + 26);
      g.lineTo(w - 18, y + 40); g.lineTo(w / 2, y + 14); g.lineTo(18, y + 40);
      g.closePath(); g.fill();
    }
  });
  return tex;
}

export function signTexture(text, bg) {
  return makeCanvas(512, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d1440'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.font = '900 58px "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

export function plateTexture(text, bg) {
  return makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d1440'; g.lineWidth = 9; g.strokeRect(5, 5, w - 10, h - 10);
    g.font = '900 66px "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.fillText(text, w / 2, h / 2 + 3);
  });
}
