// Every painted surface in the plant is drawn here on small canvases:
// road markings, checkerboard floor, bottle labels, banners, crates.
// Nothing is fetched; the whole factory is procedural.
const THREE = window.THREE;

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function roadTexture() {
  // Dark blue-grey asphalt with aggregate speckle, twin tyre-polished
  // racing lines, painted edge bands and one centre dash per tile.
  const tex = makeCanvas(256, 256, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, w, 0);
    base.addColorStop(0, '#2b2f33'); base.addColorStop(0.5, '#383e42');
    base.addColorStop(1, '#2b2f33');
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const tone = 140 + Math.floor(Math.random() * 115);
      g.fillStyle = 'rgba(' + tone + ',' + (tone + 14) + ',' + (tone + 30) + ',' +
        (0.10 + Math.random() * 0.22) + ')';
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    for (const laneX of [w * 0.30, w * 0.70]) {
      const polish = g.createLinearGradient(laneX - 26, 0, laneX + 26, 0);
      polish.addColorStop(0, 'rgba(8,18,28,0)');
      polish.addColorStop(0.5, 'rgba(8,18,28,0.42)');
      polish.addColorStop(1, 'rgba(8,18,28,0)');
      g.fillStyle = polish; g.fillRect(laneX - 26, 0, 52, h);
    }
    g.fillStyle = '#d94f30'; g.fillRect(0, 0, 15, h); g.fillRect(w - 15, 0, 15, h);
    g.fillStyle = '#f3ead8'; g.fillRect(15, 0, 7, h); g.fillRect(w - 22, 0, 7, h);
    g.fillStyle = 'rgba(29,20,64,0.55)';
    g.fillRect(22, 0, 3, h); g.fillRect(w - 25, 0, 3, h);
    g.fillStyle = '#e3a63b';
    g.fillRect(w / 2 - 6, 16, 12, 96);
    g.fillStyle = 'rgba(255,225,77,0.35)';
    g.fillRect(w / 2 - 6, 128, 12, 40);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function conveyorTexture() {
  const tex = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#173f52'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = '#0e2c3c'; g.fillRect(0, y, w, 7);
      g.fillStyle = 'rgba(127,227,242,0.5)'; g.fillRect(0, y + 7, w, 3);
      g.fillStyle = '#9fb6c4';
      for (const bx of [26, w - 34]) { g.beginPath(); g.arc(bx, y + 20, 5, 0, 7); g.fill(); }
    }
    g.fillStyle = '#e3a63b';
    g.beginPath();
    g.moveTo(38, 168); g.lineTo(128, 66); g.lineTo(218, 168);
    g.lineTo(218, 214); g.lineTo(128, 112); g.lineTo(38, 214);
    g.closePath(); g.fill();
    g.fillStyle = '#e4573d'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function floorTexture() {
  const tex = makeCanvas(256, 256, (g, w, h) => {
    const cells = 4, cell = w / cells;
    for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
      g.fillStyle = (x + y) % 2 ? '#5f7a52' : '#71865c';
      g.fillRect(x * cell, y * cell, cell, cell);
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(x * cell, y * cell, cell, 7);
      g.fillStyle = 'rgba(10,40,44,0.20)';
      g.fillRect(x * cell, y * cell + cell - 8, cell, 8);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = 'rgba(20,50,54,' + (0.05 + Math.random() * 0.13) + ')';
        g.fillRect(x * cell + Math.random() * cell, y * cell + Math.random() * cell, 3, 3);
      }
    }
    g.strokeStyle = 'rgba(46,62,48,0.55)'; g.lineWidth = 4;
    for (let i = 0; i <= cells; i++) {
      g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * cell); g.lineTo(w, i * cell); g.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(46, 46);
  return tex;
}

// Distant bottling-hall wall: panel seams, a row of lit windows and a
// hazard stripe along the skirting, wrapped around the backdrop ring.
export function factoryWallTexture(tint) {
  const tex = makeCanvas(512, 256, (g, w, h) => {
    g.fillStyle = tint; g.fillRect(0, 0, w, h);
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(255,255,255,0.20)');
    shade.addColorStop(0.55, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(8,24,40,0.38)');
    g.fillStyle = shade; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(13,42,52,0.45)'; g.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const wx = 14 + i * 64;
      g.fillStyle = '#17384a'; g.fillRect(wx, 52, 38, 64);
      g.fillStyle = i % 3 ? '#cfdfd8' : '#eed9ae';
      g.fillRect(wx + 4, 56, 30, 56);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.beginPath();
      g.moveTo(wx + 6, 112); g.lineTo(wx + 22, 56); g.lineTo(wx + 32, 56);
      g.lineTo(wx + 16, 112); g.closePath(); g.fill();
      g.strokeStyle = '#17384a'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(wx + 19, 52); g.lineTo(wx + 19, 116); g.stroke();
    }
    for (let x = -40; x < w + 40; x += 44) {
      g.fillStyle = '#e3a63b';
      g.beginPath();
      g.moveTo(x, h); g.lineTo(x + 22, h - 34); g.lineTo(x + 44, h - 34);
      g.lineTo(x + 22, h); g.closePath(); g.fill();
      g.fillStyle = '#142e2c';
      g.beginPath();
      g.moveTo(x + 22, h); g.lineTo(x + 44, h - 34); g.lineTo(x + 66, h - 34);
      g.lineTo(x + 44, h); g.closePath(); g.fill();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = 2;
  return tex;
}

export function checkerTexture(cols = 10, rows = 2) {
  return makeCanvas(cols * 32, rows * 32, (g) => {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      g.fillStyle = (x + y) % 2 ? '#142e2c' : '#ffffff';
      g.fillRect(x * 32, y * 32, 32, 32);
    }
  });
}

export function bannerTexture() {
  return makeCanvas(1024, 160, (g, w, h) => {
    g.fillStyle = '#f3ead8'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w / 40; x++) {
      g.fillStyle = x % 2 ? '#142e2c' : '#ffffff';
      g.fillRect(x * 40, 0, 40, 26); g.fillRect(x * 40 + (x % 2 ? -40 : 40), h - 26, 40, 26);
    }
    g.font = '76px "Racing Sans One", "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = '#142e2c';
    g.strokeText('POP! GRAND PRIX', w / 2, h / 2 + 4);
    g.fillStyle = '#14555a';
    g.fillText('POP! GRAND PRIX', w / 2, h / 2 + 4);
  });
}

export function labelTexture(word, bg, fg) {
  const tex = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    // Pop-art halftone dots swelling toward the base of the bottle.
    g.fillStyle = 'rgba(255,255,255,0.34)';
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        g.beginPath();
        g.arc(16 + col * 28 + (row % 2) * 13, 14 + row * 28, 2 + row * 0.85, 0, 7);
        g.fill();
      }
    }
    // Rising fizz bubbles over the dots.
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 40; i++) {
      g.beginPath();
      g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 0, 7);
      g.fill();
    }
    g.fillStyle = fg; g.fillRect(0, h * 0.33, w, h * 0.34);
    g.fillStyle = '#f3ead8';
    g.fillRect(0, h * 0.33, w, 7); g.fillRect(0, h * 0.67 - 7, w, 7);
    g.font = '50px "Racing Sans One", "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 11; g.strokeStyle = '#142e2c';
    g.strokeText(word, w / 2, h * 0.5);
    g.fillStyle = '#ffffff';
    g.fillText(word, w / 2, h * 0.5);
    // Glass shine streak down one side.
    const shine = g.createLinearGradient(18, 0, 74, 0);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.5, 'rgba(255,255,255,0.42)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = shine; g.fillRect(18, 0, 56, h);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = 2;
  return tex;
}

export function crateTexture() {
  return makeCanvas(128, 128, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#e8b34e'); grad.addColorStop(0.55, '#dfa23c');
    grad.addColorStop(1, '#cf8f30');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.30)';
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
      g.beginPath(); g.arc(14 + col * 26, 14 + row * 26, 4.5, 0, 7); g.fill();
    }
    g.strokeStyle = '#14555a'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.strokeStyle = 'rgba(243,234,216,0.9)'; g.lineWidth = 4;
    g.strokeRect(17, 17, w - 34, h - 34);
    g.font = '72px "Racing Sans One", "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#142e2c';
    g.strokeText('?', w / 2, h / 2 + 4);
    g.fillStyle = '#14555a'; g.fillText('?', w / 2, h / 2 + 4);
  });
}

export function padTexture() {
  const tex = makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#22332f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e3a63b';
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
    g.strokeStyle = '#142e2c'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.font = '52px "Racing Sans One", "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

export function plateTexture(text, bg) {
  return makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#142e2c'; g.lineWidth = 9; g.strokeRect(5, 5, w - 10, h - 10);
    g.font = '62px "Racing Sans One", "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.fillText(text, w / 2, h / 2 + 3);
  });
}
