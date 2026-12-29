'use strict';
// Núcleo: ajustes, texturas procedurales, materiales "32 bits", render, colisiones y navegación.
(function () {
  const G = (window.G = {});

  // ---------- Ajustes ----------
  const DEF = { master: 0.8, music: 0.6, sfx: 0.9, res: 240, jitter: true, dither: true, fog: 1, bright: 1.3, gamma: 1, fov: 72, hud: true, cross: true, sens: 1, invY: false, pad: 1, tsens: 1, touch: true, tips: true };
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('ceniza.cfg') || '{}'); } catch (e) {}
  G.S = Object.assign({}, DEF, saved);
  G.saveCfg = () => { try { localStorage.setItem('ceniza.cfg', JSON.stringify(G.S)); } catch (e) {} };

  G.rng = function (a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // Conversión del plano (píxeles) a metros
  // Plano nuevo: 12 px por metro, centro en (580, 1015)
  G.PXM = 12;
  G.X = (px) => (px - 580) / 12;
  // El ala norte (py 470–579: esclusa, auditorio y taller) se estira 12 m más de fondo y el patio de reclusos se recorre lo mismo
  const NX = 144, NK = (109 + NX) / 109;
  G.Z = (py) => ((py <= 470 ? py - NX : py < 579 ? 470 - NX + (py - 470) * NK : py) - 1015) / 12;
  G.toPX = (x) => x * 12 + 580;
  G.toPY = (z) => { const p = z * 12 + 1015; return p <= 470 - NX ? p + NX : p < 579 ? 470 + (p - 470 + NX) / NK : p; };
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- Texturas ----------
  function ct(size, seed, fn) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    fn(x, size, G.rng(seed));
    const t = new THREE.CanvasTexture(c);
    // Mipmaps con muestreo "nearest": sigue viéndose pixelado de cerca, pero el piso lejano ya no parpadea ni pierde la textura
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  function fill(x, s, f) {
    const d = x.createImageData(s, s);
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const c = f(i, j), k = (j * s + i) * 4;
      d.data[k] = c[0]; d.data[k + 1] = c[1]; d.data[k + 2] = c[2]; d.data[k + 3] = 255;
    }
    x.putImageData(d, 0, 0);
  }
  const n = (r, a) => (r() - 0.5) * 2 * a;
  function streaks(x, s, r, k, a) {
    for (let i = 0; i < k; i++) { x.fillStyle = 'rgba(14,9,5,' + (0.12 + r() * a) + ')'; x.fillRect((r() * s) | 0, (r() * s) | 0, 1 + ((r() * 2) | 0), (3 + r() * s * 0.5) | 0); }
  }
  function cracks(x, s, r, k) {
    x.strokeStyle = 'rgba(10,6,4,.7)'; x.lineWidth = 1;
    for (let i = 0; i < k; i++) {
      let px = r() * s, py = r() * s; x.beginPath(); x.moveTo(px, py);
      for (let j = 0; j < 5; j++) { px += n(r, 7); py += n(r, 7); x.lineTo(px, py); }
      x.stroke();
    }
  }
  const T = (G.T = {});
  T.brick = ct(64, 11, (x, s, r) => {
    fill(x, s, (i, j) => {
      const row = j >> 3, off = row & 1 ? 8 : 0, bi = (i + off) >> 4;
      if ((j & 7) === 7 || ((i + off) & 15) === 15) { const v = 30 + n(r, 5); return [v, v * 0.8, v * 0.62]; }
      const h = Math.abs((Math.sin(row * 91.7 + bi * 13.13) * 1e4) % 1), v = n(r, 9) - j * 0.2;
      return [76 + h * 34 + v, 50 + h * 16 + v, 37 + h * 8 + v];
    });
    streaks(x, s, r, 14, 0.25);
    for (let k = 0; k < 3; k++) { x.fillStyle = 'rgba(12,8,5,.75)'; x.fillRect(((r() * 4) | 0) * 16 + (r() < 0.5 ? 8 : 0), ((r() * 8) | 0) * 8, 15, 7); }
  });
  T.conc = ct(64, 12, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 12); return [84 + v, 75 + v, 62 + v]; }); streaks(x, s, r, 10, 0.2); cracks(x, s, r, 4); });
  T.tile = ct(64, 13, (x, s, r) => {
    fill(x, s, (i, j) => {
      if (i % 16 === 0 || j % 16 === 0) return [40, 32, 24];
      const t = ((i >> 4) + (j >> 4)) & 1, v = n(r, 8);
      return t ? [104 + v, 92 + v, 74 + v] : [86 + v, 78 + v, 62 + v];
    });
    for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(20,14,8,.6)'; x.fillRect(((r() * 4) | 0) * 16 + 1, ((r() * 4) | 0) * 16 + 1, 15, 15); }
    cracks(x, s, r, 5); streaks(x, s, r, 6, 0.2);
  });
  // Pared pintada: blanco arriba, raya amarilla a media altura y azul abajo. La textura cubre todo el alto del muro
  T.paint = ct(256, 61, (x, s, r) => {
    fill(x, s, (i, j) => { const v = n(r, 7) + Math.sin(i * 0.07) * Math.cos(j * 0.05) * 6; if (j > 124 && j < 132) return [186 + v, 142 + v, 34 + v * 0.4]; return j < 128 ? [172 + v, 166 + v, 148 + v] : [42 + v * 0.7, 70 + v * 0.8, 112 + v]; });
    for (let k = 0; k < 26; k++) { let a = r() * s, b = r() * s; const R = 3 + r() * 11, c = b < 128 ? '118,106,86' : '96,90,78'; for (let q = 0; q < R * 12; q++) { const t = r() * 6.28, d = Math.sqrt(r()) * R; x.fillStyle = `rgba(${c},.8)`; x.fillRect((a + Math.cos(t) * d) | 0, (b + Math.sin(t) * d * 0.7) | 0, 2, 2); } }
    streaks(x, s, r, 34, 0.18); for (let k = 0; k < 3; k++) cracks(x, s, r, 6);
    for (let j = 224; j < 256; j++) { x.fillStyle = `rgba(12,8,5,${(j - 224) / 60})`; x.fillRect(0, j, s, 1); }
  });
  // Sala de visitas: blanca y agrietada
  T.white = ct(256, 62, (x, s, r) => {
    fill(x, s, (i, j) => { const v = n(r, 7) + Math.sin(i * 0.06) * Math.cos(j * 0.04) * 7; return [180 + v, 176 + v, 162 + v]; }); streaks(x, s, r, 26, 0.12);
    const crack = (a, b, t, l, w) => { x.strokeStyle = 'rgba(20,14,10,.9)'; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); for (let q = 0; q < l; q++) { t += n(r, 0.7); a += Math.cos(t) * 7; b += Math.sin(t) * 7; x.lineTo(a, b); if (w > 1 && r() < 0.28) { const pa = a, pb = b; x.stroke(); crack(pa, pb, t + (r() < 0.5 ? 0.9 : -0.9), 5, 1); x.strokeStyle = 'rgba(20,14,10,.9)'; x.lineWidth = w; x.beginPath(); x.moveTo(pa, pb); } } x.stroke(); };
    for (let k = 0; k < 9; k++) crack(r() * s, r() * s, r() * 6.28, 12 + r() * 16, 2);
  });
  T.dirt = ct(64, 14, (x, s, r) => { fill(x, s, () => { const v = n(r, 16); return [66 + v, 50 + v * 0.8, 34 + v * 0.6]; }); for (let k = 0; k < 30; k++) { const v = 90 + r() * 30; x.fillStyle = `rgb(${v},${v * 0.85},${v * 0.65})`; x.fillRect((r() * s) | 0, (r() * s) | 0, 1 + (r() * 2) | 0, 1); } });
  T.grass = ct(64, 15, (x, s, r) => { fill(x, s, () => { const v = n(r, 14); return [70 + v, 66 + v, 38 + v * 0.6]; }); for (let k = 0; k < 90; k++) { x.fillStyle = r() < 0.5 ? '#5a5226' : '#3e3a1c'; x.fillRect((r() * s) | 0, (r() * s) | 0, 1, 2 + (r() * 3) | 0); } });
  T.metal = ct(32, 16, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 10); const rust = Math.sin(i * 0.7 + j * 0.3) + n(r, 1) > 1.1; return rust ? [120 + v, 60 + v, 26] : [72 + v, 70 + v, 64 + v]; }); streaks(x, s, r, 6, 0.3); });
  T.rust = ct(32, 17, (x, s, r) => { fill(x, s, () => { const v = n(r, 18); return [110 + v, 56 + v * 0.7, 26 + v * 0.4]; }); streaks(x, s, r, 8, 0.3); });
  T.wood = ct(64, 18, (x, s, r) => { fill(x, s, (i, j) => { const pl = j >> 4, v = n(r, 6) + Math.sin(i * 0.35 + pl * 9) * 6 - (j % 16 === 0 ? 30 : 0); return [82 + v + pl * 3, 56 + v, 36 + v]; }); streaks(x, s, r, 6, 0.25); });
  T.asph = ct(64, 19, (x, s, r) => { fill(x, s, () => { const v = n(r, 10); return [44 + v, 42 + v, 40 + v]; }); cracks(x, s, r, 5); });
  T.court = ct(64, 20, (x, s, r) => { fill(x, s, () => { const v = n(r, 12); return [112 + v, 58 + v * 0.7, 34 + v * 0.5]; }); cracks(x, s, r, 6); streaks(x, s, r, 6, 0.2); });
  T.track = ct(32, 21, (x, s, r) => { fill(x, s, () => { const v = n(r, 12); return [138 + v, 106 + v, 66 + v]; }); });
  T.flesh = ct(32, 22, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 10) + Math.sin(i * 0.9) * Math.cos(j * 0.7) * 8; return [158 + v, 146 + v, 120 + v]; }); for (let k = 0; k < 8; k++) { x.fillStyle = 'rgba(80,90,110,.35)'; x.fillRect((r() * s) | 0, (r() * s) | 0, 1, 3 + (r() * 5) | 0); } });
  // Piel enferma: pálida y verdosa, con venas, moretones y llagas
  T.sick = ct(64, 52, (x, s, r) => {
    fill(x, s, (i, j) => { const v = n(r, 9) + Math.sin(i * 0.4) * Math.cos(j * 0.3) * 9; return [128 + v, 134 + v, 98 + v]; });
    for (let k = 0; k < 9; k++) { const a = r() * s, b = r() * s, R = 3 + r() * 7; for (let q = 0; q < R * 14; q++) { const t = r() * 6.28, d = Math.sqrt(r()) * R; x.fillStyle = `rgba(${70 + r() * 30},${40 + r() * 20},${78 + r() * 25},.4)`; x.fillRect((a + Math.cos(t) * d) | 0, (b + Math.sin(t) * d) | 0, 1, 1); } }
    x.strokeStyle = 'rgba(58,66,96,.75)'; for (let k = 0; k < 11; k++) { let a = r() * s, b = r() * s; x.beginPath(); x.moveTo(a, b); for (let q = 0; q < 6; q++) { a += n(r, 5); b += r() * 6; x.lineTo(a, b); } x.stroke(); }
    for (let k = 0; k < 16; k++) { const a = (r() * s) | 0, b = (r() * s) | 0; x.fillStyle = '#6e1c14'; x.fillRect(a, b, 4, 3); x.fillStyle = '#b8a238'; x.fillRect(a + 1, b + 1, 2, 1); }
  });
  T.gown = ct(64, 53, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 9) - (i % 9 === 0 ? 12 : 0); return [138 + v, 92 + v, 92 + v]; }); streaks(x, s, r, 16, 0.4); for (let k = 0; k < 7; k++) { const a = r() * s, b = r() * s, R = 3 + r() * 8, c = r() < 0.6 ? '86,16,10' : '120,112,40'; for (let q = 0; q < R * 16; q++) { const t = r() * 6.28, d = Math.sqrt(r()) * R; x.fillStyle = `rgba(${c},.5)`; x.fillRect((a + Math.cos(t) * d) | 0, (b + Math.sin(t) * d) | 0, 1, 1 + ((r() * 3) | 0)); } } });
  T.pink = ct(32, 23, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 12) - (j % 8 === 0 ? 14 : 0); return [146 + v, 92 + v, 96 + v]; }); streaks(x, s, r, 8, 0.3); });
  T.cloth = ct(32, 24, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 6) + ((i + j) % 4 === 0 ? 4 : 0); return [56 + v, 54 + v, 50 + v]; }); });
  T.olive = ct(32, 25, (x, s, r) => { fill(x, s, () => { const v = n(r, 8); return [62 + v, 58 + v, 42 + v]; }); });
  T.rock = ct(32, 26, (x, s, r) => { fill(x, s, () => { const v = n(r, 16); return [82 + v, 72 + v, 60 + v]; }); cracks(x, s, r, 3); });
  T.locker = ct(64, 27, (x, s, r) => {
    fill(x, s, (i, j) => { const v = n(r, 6); const vent = j > 6 && j < 18 && i > 10 && i < 54 && j % 3 === 0; const edge = i < 2 || i > 61; return vent || edge ? [26, 28, 24] : [70 + v, 78 + v, 64 + v]; });
    streaks(x, s, r, 10, 0.35); x.fillStyle = '#2a2a22'; x.fillRect(48, 30, 4, 8);
  });
  T.bars = ct(32, 28, (x, s, r) => { fill(x, s, (i) => { const v = n(r, 8); return i % 8 < 2 ? [70 + v, 44 + v, 30] : [12, 9, 7]; }); });
  T.paper = ct(32, 29, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 8); const line = j % 5 === 0 && i > 4 && i < 28 && j > 6; return line ? [90, 70, 50] : [196 + v, 180 + v, 140 + v]; }); });
  // Pisos: 128 px, con mipmaps suaves (el píxel sigue marcado de cerca, pero no parpadea a lo lejos)
  function ft(seed, fn) { const t = ct(128, seed, fn); t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; }
  function stains(x, s, r, k) { for (let i = 0; i < k; i++) { const cx = r() * s, cy = r() * s, R = 5 + r() * 16; for (let j = 0; j < R * 5; j++) { const a = r() * 6.28, d = Math.sqrt(r()) * R; x.fillStyle = 'rgba(16,11,7,' + (0.1 + r() * 0.25) + ')'; x.fillRect((cx + Math.cos(a) * d) | 0, (cy + Math.sin(a) * d) | 0, 2, 2); } } }
  T.fTile = ft(41, (x, s, r) => {
    const h = Array.from({ length: 16 }, () => r());
    fill(x, s, (i, j) => {
      const a = i & 31, b = j & 31, id = (i >> 5) + (j >> 5) * 4, v = n(r, 6) + h[id] * 16;
      if (a < 2 || b < 2) return [30 + n(r, 4), 24, 18];
      const e = a === 2 || b === 2 ? 14 : a === 31 || b === 31 ? -14 : 0;
      return ((i >> 5) + (j >> 5)) & 1 ? [100 + v + e, 88 + v + e, 70 + v + e] : [74 + v + e, 68 + v + e, 56 + v + e];
    });
    for (let k = 0; k < 3; k++) { const a = ((r() * 4) | 0) * 32 + 2, b = ((r() * 4) | 0) * 32 + 2; for (let q = 0; q < 700; q++) { const v = 34 + r() * 26; x.fillStyle = `rgb(${v},${v * 0.82},${v * 0.64})`; x.fillRect(a + ((r() * 30) | 0), b + ((r() * 30) | 0), 1, 1); } }
    cracks(x, s, r, 12); stains(x, s, r, 7);
  });
  T.fConc = ft(42, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 9) + Math.sin(i * 0.098) * Math.cos(j * 0.098) * 7; return i % 64 < 2 || j % 64 < 2 ? [38, 32, 26] : [82 + v, 74 + v, 62 + v]; }); stains(x, s, r, 9); cracks(x, s, r, 11); for (let k = 0; k < 60; k++) { const v = 95 + r() * 25; x.fillStyle = `rgb(${v},${v * 0.9},${v * 0.76})`; x.fillRect((r() * s) | 0, (r() * s) | 0, 2, 1); } });
  T.fWood = ft(43, (x, s, r) => { const h = Array.from({ length: 8 }, () => r()); fill(x, s, (i, j) => { const pl = j >> 4, v = n(r, 5) + Math.sin(i * 0.2 + pl * 9 + Math.sin(j * 0.9)) * 6 + h[pl] * 18; const seam = j % 16 === 0 || (i + pl * 47) % 128 < 1; return seam ? [22, 14, 9] : [76 + v, 52 + v * 0.8, 34 + v * 0.6]; }); stains(x, s, r, 6); streaks(x, s, r, 5, 0.2); });
  T.fGrass = ft(44, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 12) + Math.sin(i * 0.147) * Math.sin(j * 0.098) * 10; return [58 + v, 56 + v, 34 + v * 0.6]; }); for (let k = 0; k < 520; k++) { x.fillStyle = ['#5a5226', '#3e3a1c', '#6a6432', '#2e2a16'][(r() * 4) | 0]; x.fillRect((r() * s) | 0, (r() * s) | 0, 1, 2 + (r() * 4) | 0); } });
  T.fDirt = ft(45, (x, s, r) => { fill(x, s, (i, j) => { const v = n(r, 12) + Math.sin(i * 0.098 + 2) * Math.cos(j * 0.147) * 9; return [62 + v, 48 + v * 0.8, 33 + v * 0.6]; }); for (let k = 0; k < 150; k++) { const v = 70 + r() * 45; x.fillStyle = `rgb(${v},${v * 0.85},${v * 0.66})`; x.fillRect((r() * s) | 0, (r() * s) | 0, 1 + ((r() * 3) | 0), 1 + ((r() * 2) | 0)); } stains(x, s, r, 4); });
  T.fAsph = ft(46, (x, s, r) => { fill(x, s, () => { const v = n(r, 11); return [46 + v, 44 + v, 42 + v]; }); stains(x, s, r, 5); cracks(x, s, r, 12); });
  T.fCourt = ft(47, (x, s, r) => { fill(x, s, () => { const v = n(r, 11); return [106 + v, 56 + v * 0.7, 34 + v * 0.5]; }); stains(x, s, r, 6); cracks(x, s, r, 11); });
  T.screen = (function () {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.userData = { c, x: c.getContext('2d') };
    return t;
  })();
  G.updateScreens = function () {
    const { x } = T.screen.userData, d = x.createImageData(32, 32);
    for (let k = 0; k < d.data.length; k += 4) { const v = Math.random() * 120 + 30; d.data[k] = v * 0.7; d.data[k + 1] = v; d.data[k + 2] = v * 0.8; d.data[k + 3] = 255; }
    x.putImageData(d, 0, 0); T.screen.needsUpdate = true;
  };
  G.updateScreens();

  // ---------- Materiales con temblor de vértices ----------
  G.snapU = { value: new THREE.Vector2(160, 120) };
  G.clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.35);
  G.clipMats = [];
  // Niebla medida desde el jugador (en isométrica) o en radio desde la cámara. x,z: jugador · w: 1 = desde el jugador
  G.fogU = { value: new THREE.Vector4(0, 0, 0, 0) };
  const FOGV = `#ifdef USE_FOG
    { vec4 fw = modelMatrix * vec4(position, 1.0);
    #ifdef USE_SIZEATTENUATION
      fw = modelMatrix[3];
    #endif
    fogDepth = uFogC.w > 0.5 ? length(fw.xz - uFogC.xy) : length(mvPosition.xyz); }
  #endif`;
  function fogV(sh) { sh.uniforms.uFogC = G.fogU; sh.vertexShader = 'uniform vec4 uFogC;\n' + sh.vertexShader.replace('#include <fog_vertex>', FOGV); }
  G.fogMat = function (m) { m.onBeforeCompile = fogV; m.customProgramCacheKey = () => 'fogr'; return m; };
  function psx(m) {
    m.onBeforeCompile = (sh) => {
      fogV(sh);
      sh.uniforms.uSnap = G.snapU;
      sh.vertexShader = 'uniform vec2 uSnap;\n' + sh.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nif(uSnap.x>0.0&&gl_Position.w>1.2){vec4 q=gl_Position;q.xy=floor(q.xy/q.w*uSnap+0.5)/uSnap*q.w;gl_Position=q;}');
    };
    m.customProgramCacheKey = () => 'psx';
    return m;
  }
  // Pisos: nunca llevan temblor de vértices (al mover los vértices de dos capas casi pegadas, una atravesaba a la otra),
  // no proyectan sombra sobre sí mismos y llevan manchas grandes para que la textura no se note repetida.
  function floorMat(tex, o, plain) {
    const m = new THREE.MeshPhongMaterial(Object.assign({ map: tex, shininess: 0, specular: 0 }, o || {}));
    if (o && o.emissive != null && tex) m.emissiveMap = tex;
    m.userData.floor = true;
    m.onBeforeCompile = (sh) => {
      fogV(sh);
      if (plain) return;
      sh.vertexShader = 'varying vec2 vFw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFw=(modelMatrix*vec4(position,1.)).xz;');
      sh.fragmentShader = `varying vec2 vFw;
float fh(vec2 p){p=fract(p*vec2(.1031,.1030)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float fn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y);}
` + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat gr=fn(vFw*.33+40.)*.6+fn(vFw*1.1+90.)*.4;gr=mix(.5,1.2,smoothstep(.2,.75,gr));diffuseColor.rgb*=gr;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=gr;');
    };
    m.customProgramCacheKey = () => (plain ? 'floorp' : 'floor');
    return m;
  }
  G.psx = psx; G.floorMat = floorMat;
  function mat(tex, o, clip) {
    const m = psx(new THREE.MeshPhongMaterial(Object.assign({ map: tex, shininess: 0, specular: 0 }, o || {})));
    if (clip !== false) { G.clipMats.push(m); m.side = THREE.DoubleSide; }
    return m;
  }
  G.mat = mat;
  const moon = (c) => ({ emissive: c, emissiveMap: null });
  function outMat(tex, c, o) { const m = mat(tex, Object.assign({ emissive: c }, o || {})); m.emissiveMap = tex; return m; }
  G.M = {
    brick: mat(T.brick), brickOut: outMat(T.brick, 0x3a424c), conc: mat(T.conc), concOut: outMat(T.conc, 0x3c444e),
    paint: mat(T.paint), paintOut: outMat(T.paint, 0x363c46), white: mat(T.white), tile: mat(T.tile), tileMoon: floorMat(T.fTile, { emissive: 0x4a5662, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), dirt: outMat(T.dirt, 0x3a434c), grass: outMat(T.grass, 0x3a434c),
    metal: mat(T.metal), metalOut: outMat(T.metal, 0x3a424c), rust: mat(T.rust), rustOut: outMat(T.rust, 0x3a424c),
    wood: mat(T.wood), woodOut: outMat(T.wood, 0x343c44), asph: outMat(T.asph, 0x3a424c), court: outMat(T.court, 0x3a424c),
    track: outMat(T.track, 0x343c44), rock: mat(T.rock), rockOut: outMat(T.rock, 0x3a424c), locker: mat(T.locker),
    bars: mat(T.bars, { transparent: false }), concMoon: outMat(T.conc, 0x46525e),
    puddle: floorMat(null, { color: 0x15181b, shininess: 90, specular: 0x8a8a80, emissive: 0x0a0d10, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, true),
    puddleOut: floorMat(null, { color: 0x15181b, shininess: 90, specular: 0x8a8a80, emissive: 0x2a3440, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, true),
    paperF: floorMat(T.paper, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, true),
    screen: mat(T.screen, { emissive: 0x9fd0a0 }), dark: mat(null, { color: 0x060403 }),
    bulb: G.fogMat(new THREE.MeshBasicMaterial({ color: 0xffd9a0 })),
    fTile: floorMat(T.fTile), fConc: floorMat(T.fConc), fWood: floorMat(T.fWood),
    fGrass: floorMat(T.fGrass, { emissive: 0x3a434c, shininess: 12, specular: 0x14181c }), fDirt: floorMat(T.fDirt, { emissive: 0x3a434c, shininess: 12, specular: 0x14181c }),
    fAsph: floorMat(T.fAsph, { emissive: 0x3a424c, shininess: 40, specular: 0x30343a }), fCourt: floorMat(T.fCourt, { emissive: 0x3a424c, shininess: 40, specular: 0x30343a }),
    fConcOut: floorMat(T.fConc, { emissive: 0x3c444e, shininess: 40, specular: 0x30343a }), fTrack: floorMat(T.track, { emissive: 0x343c44, shininess: 30, specular: 0x202428 }),
  };
  // Materiales a la intemperie: el relámpago sube su luz propia
  const outMats = Object.values(G.M).filter((m) => m.emissive && m.emissive.getHex() && m !== G.M.screen).map((m) => ({ m, c: m.emissive.clone() }));
  G.setLightning = (L) => { for (const o of outMats) o.m.emissive.copy(o.c).multiplyScalar(1 + L * 3.5); };
  G.M.screen.emissiveMap = T.screen;
  G.M.paint.userData.paint = G.M.paintOut.userData.paint = G.M.white.userData.paint = true;
  void moon;

  // ---------- Render y posproceso ----------
  const FS = `
uniform sampler2D tD; uniform vec2 res; uniform float t,nv,camOn,dmg,dith,bright,gamma,boost,fade;
varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
void main(){
  vec2 uv=vUv; vec2 px=floor(uv*res);
  vec3 c=texture2D(tD,uv).rgb*bright;
  c=pow(max(c,0.),vec3(1./gamma));
  float vig=length(uv-.5);
  if(nv>.5){ float l=dot(c,vec3(.3,.59,.11)); l=pow(l,.75)*1.5+.035; l+=(h(px+fract(t)*91.)-.5)*.16; c=vec3(.28,1.,.38)*l; c*=1.-smoothstep(.36,.78,vig); }
  if(camOn>.5){ c*=1.-smoothstep(.42,.85,vig)*.65; c*=.9+.1*step(.5,fract(px.y*.5)); }
  else { c*=1.-smoothstep(.5,.95,vig)*.55; }
  c=mix(c,c*vec3(1.3,.92,.82),boost);
  c=mix(c,vec3(.5,.02,.0),dmg*smoothstep(.15,.7,vig));
  float d=(b4(px)-.5)*dith;
  c=floor(c*31.+.5+d)/31.;
  c*=1.-fade;
  gl_FragColor=vec4(c,1.);
}`;
  G.initRender = function (canvas) {
    const r = (G.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }));
    r.setPixelRatio(1);
    r.localClippingEnabled = true;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.BasicShadowMap;
    G.scene = new THREE.Scene();
    G.scene.background = new THREE.Color(0x0a0705);
    G.scene.fog = new THREE.Fog(0x0a0705, 3, 30);
    G.cam = new THREE.PerspectiveCamera(G.S.fov, 1, 0.1, 260);
    G.scene.add(G.cam);
    // stencilBuffer pide profundidad de 24 bits; con la de 16 los pisos cercanos entre sí parpadeaban
    G.rt = new THREE.WebGLRenderTarget(320, 240, { stencilBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    G.post = new THREE.ShaderMaterial({
      uniforms: { tD: { value: G.rt.texture }, res: { value: new THREE.Vector2(320, 240) }, t: { value: 0 }, nv: { value: 0 }, camOn: { value: 0 }, dmg: { value: 0 }, dith: { value: 1 }, bright: { value: 1 }, gamma: { value: 1 }, boost: { value: 0 }, fade: { value: 0 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: FS, depthTest: false, depthWrite: false,
    });
    G.postScene = new THREE.Scene();
    G.postCam = new THREE.Camera();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), G.post); q.frustumCulled = false; G.postScene.add(q);
    addEventListener('resize', G.resize);
    G.resize();
  };
  G.resize = function () {
    const w = innerWidth, h = innerHeight;
    G.renderer.setSize(w, h);
    const ih = G.S.res, iw = Math.round((ih * w) / h);
    G.rt.setSize(iw, ih);
    G.post.uniforms.res.value.set(iw, ih);
    G.snapU.value.set(G.S.jitter ? iw / 2 : 0, ih / 2);
    G.cam.aspect = w / h; G.cam.updateProjectionMatrix();
  };
  G.render = function () {
    const u = G.post.uniforms;
    u.dith.value = G.S.dither ? 1 : 0; u.bright.value = G.S.bright; u.gamma.value = G.S.gamma;
    G.renderer.setRenderTarget(G.rt); G.renderer.render(G.scene, G.cam);
    G.renderer.setRenderTarget(null); G.renderer.render(G.postScene, G.postCam);
  };
  G.setClip = function (on) { for (const m of G.clipMats) m.clippingPlanes = on ? [G.clipPlane] : null; };

  // ---------- Geometría ----------
  G.boxGeo = function (w, h, d, s) {
    s = s || 2;
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const sp = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, (uv.getX(i) * sp[f][0]) / s, (uv.getY(i) * sp[f][1]) / s); }
    return g;
  };
  // En las paredes pintadas la textura se acomoda según la altura real, para que la raya siga pareja en todos los tramos
  G.paintUV = function (me, H) {
    const p = me.geometry.attributes.position, uv = me.geometry.attributes.uv, nr = me.geometry.attributes.normal;
    for (let i = 0; i < p.count; i++) { const along = Math.abs(nr.getX(i)) > 0.5 ? me.position.z + p.getZ(i) : me.position.x + p.getX(i); if (Math.abs(nr.getY(i)) > 0.5) uv.setXY(i, along / 3.2, 0.93); else uv.setXY(i, along / 3.2, (me.position.y + p.getY(i)) / H); }
  };
  G.statics = []; G.ceilStatics = [];
  G.world = new THREE.Group();
  G.ceil = new THREE.Group();
  // Caja estática con colisión opcional. o: {y0, ry, rx, rz, s, col, ceil, dyn, y1}
  G.box = function (x, z, w, d, h, m, o) {
    o = o || {};
    const y0 = o.y0 || 0, me = new THREE.Mesh(G.boxGeo(w, h, d, o.s), m);
    me.position.set(x, y0 + h / 2, z);
    if (o.ry) me.rotation.y = o.ry; if (o.rx) me.rotation.x = o.rx; if (o.rz) me.rotation.z = o.rz;
    if (o.dyn) { me.castShadow = me.receiveShadow = true; G.scene.add(me); } else (o.ceil ? G.ceilStatics : G.statics).push(me);
    let c = null;
    if (o.col !== false) {
      let hw = w / 2, hd = d / 2;
      if (o.ry) { const ca = Math.abs(Math.cos(o.ry)), sa = Math.abs(Math.sin(o.ry)); const a = hw * ca + hd * sa, b = hw * sa + hd * ca; hw = a * 0.85; hd = b * 0.85; }
      c = G.addCol(x - hw, z - hd, x + hw, z + hd, y0, o.y1 != null ? o.y1 : y0 + h, o.tag);
    }
    me.userData.col = c;
    return me;
  };
  G.add = function (geo, m, x, y, z, o) {
    o = o || {};
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z);
    if (o.ry) me.rotation.y = o.ry; if (o.rx) me.rotation.x = o.rx; if (o.rz) me.rotation.z = o.rz;
    if (o.sc) me.scale.set(o.sc[0], o.sc[1], o.sc[2]);
    if (o.dyn) G.scene.add(me); else (o.ceil ? G.ceilStatics : G.statics).push(me);
    return me;
  };
  function merge(list, parent) {
    const groups = new Map();
    for (const it of list) {
      it.updateMatrixWorld(true);
      it.traverse((me) => {
        if (!me.isMesh) return;
        let g = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone();
        g.applyMatrix4(me.matrixWorld);
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        g.computeBoundingBox(); const bb = g.boundingBox;
        const key = me.material.id + ':' + Math.floor((bb.min.x + bb.max.x) / 2 / 20) + ':' + Math.floor((bb.min.z + bb.max.z) / 2 / 20);
        let L = groups.get(key); if (!L) groups.set(key, (L = { m: me.material, gs: [] }));
        L.gs.push(g);
      });
    }
    for (const [, LL] of groups) {
      const m = LL.m, L = LL.gs;
      let cnt = 0; for (const g of L) cnt += g.attributes.position.count;
      const P = new Float32Array(cnt * 3), N = new Float32Array(cnt * 3), U = new Float32Array(cnt * 2);
      let o = 0;
      for (const g of L) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(N, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      bg.computeBoundingSphere();
      const me = new THREE.Mesh(bg, m); me.castShadow = !m.userData.floor; me.receiveShadow = true;
      parent.add(me);
    }
  }
  G.mergeStatics = function () { merge(G.statics, G.world); merge(G.ceilStatics, G.ceil); G.statics = []; G.ceilStatics = []; };

  // ---------- Colisiones ----------
  G.cols = []; const CS = 4, cgrid = new Map(); let stamp = 1;
  G.STEP = 0.35;
  // Altura del piso: 0 en todos lados menos en el auditorio, que baja hacia el escenario (world.js la define)
  G.floorY = () => 0;
  G.addCol = function (x1, z1, x2, z2, y0, y1, tag) {
    const c = { x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2), y0: y0 || 0, y1: y1 == null ? 3 : y1, tag, off: false, s: 0 };
    G.cols.push(c);
    for (let i = Math.floor(c.x1 / CS); i <= Math.floor(c.x2 / CS); i++)
      for (let j = Math.floor(c.z1 / CS); j <= Math.floor(c.z2 / CS); j++) {
        const k = i * 1000 + j; let L = cgrid.get(k); if (!L) cgrid.set(k, (L = [])); L.push(c);
      }
    return c;
  };
  G.removeCol = function (c) {
    G.cols.splice(G.cols.indexOf(c), 1);
    for (const L of cgrid.values()) { const i = L.indexOf(c); if (i >= 0) L.splice(i, 1); }
  };
  G.near = function (x, z, r) {
    stamp++; const out = [];
    for (let i = Math.floor((x - r) / CS); i <= Math.floor((x + r) / CS); i++)
      for (let j = Math.floor((z - r) / CS); j <= Math.floor((z + r) / CS); j++) {
        const L = cgrid.get(i * 1000 + j); if (!L) continue;
        for (const c of L) if (c.s !== stamp && !c.off) { c.s = stamp; out.push(c); }
      }
    return out;
  };
  // Empuja un círculo fuera de los colisionadores que intersectan su franja vertical [yb, yt]
  G.collide = function (p, r, yb, yt) {
    const L = G.near(p.x, p.z, r + 0.2);
    for (let it = 0; it < 3; it++) for (const c of L) {
      if (c.y1 <= yb + G.STEP || c.y0 >= yt) continue;
      const cx = G.clamp(p.x, c.x1, c.x2), cz = G.clamp(p.z, c.z1, c.z2);
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); }
      else {
        const l = p.x - c.x1, rr = c.x2 - p.x, t = p.z - c.z1, b = c.z2 - p.z, m = Math.min(l, rr, t, b);
        if (m === l) p.x = c.x1 - r; else if (m === rr) p.x = c.x2 + r; else if (m === t) p.z = c.z1 - r; else p.z = c.z2 + r;
      }
    }
  };
  G.groundAt = function (x, z, y, r) {
    let g = G.floorY(x, z); const L = G.near(x, z, r);
    for (const c of L) {
      if (c.y1 > y + G.STEP || c.y1 > 1.4 || c.y0 > 0.05) continue;
      if (x + r * 0.5 > c.x1 && x - r * 0.5 < c.x2 && z + r * 0.5 > c.z1 && z - r * 0.5 < c.z2) g = Math.max(g, c.y1);
    }
    return g;
  };
  G.headBlocked = function (x, z, r, from, to) {
    const L = G.near(x, z, r);
    for (const c of L) if (c.y0 >= from - 0.01 && c.y0 < to && x + r > c.x1 && x - r < c.x2 && z + r > c.z1 && z - r < c.z2) return true;
    return false;
  };
  G.pointBlocked = function (x, y, z) {
    const L = G.near(x, z, 0.1);
    for (const c of L) if (y > c.y0 && y < c.y1 && x > c.x1 && x < c.x2 && z > c.z1 && z < c.z2) return true;
    return false;
  };

  // ---------- Rejilla de navegación y visión ----------
  G.curtains = [];
  const NC = 0.5, OX = -46, OZ = -90, NW = 186, NH = 336;
  G.nav = { NC, OX, OZ, NW, NH, blk: new Uint8Array(NW * NH), opq: new Uint8Array(NW * NH) };
  G.buildNav = function () {
    const { blk, opq } = G.nav; blk.fill(0); opq.fill(0);
    const er = 0.3;
    for (const c of G.cols) {
      if (c.off) continue;
      const b = G.floorY((c.x1 + c.x2) / 2, (c.z1 + c.z2) / 2);
      if (c.y0 - b < 1.3 && c.y1 - b > 0.3) mark(blk, c.x1 - er, c.z1 - er, c.x2 + er, c.z2 + er);
      if (c.y1 - b > 1.6 && c.y0 - b < 1.5 && c.tag !== 'see') mark(opq, c.x1, c.z1, c.x2, c.z2);
    }
    for (const c of G.curtains) if (c.shut) mark(opq, c.x1, c.z1, c.x2, c.z2); // las cortinas cerradas tapan la vista, pero se atraviesan
  };
  function mark(a, x1, z1, x2, z2) {
    const i1 = Math.max(0, Math.floor((x1 - OX) / NC)), i2 = Math.min(NW - 1, Math.floor((x2 - OX) / NC));
    const j1 = Math.max(0, Math.floor((z1 - OZ) / NC)), j2 = Math.min(NH - 1, Math.floor((z2 - OZ) / NC));
    for (let j = j1; j <= j2; j++) for (let i = i1; i <= i2; i++) a[j * NW + i] = 1;
  }
  const cell = (x, z) => { const i = Math.floor((x - OX) / NC), j = Math.floor((z - OZ) / NC); return i < 0 || j < 0 || i >= NW || j >= NH ? -1 : j * NW + i; };
  G.cell = cell;
  G.walkable = (x, z) => { const k = cell(x, z); return k >= 0 && !G.nav.blk[k]; };
  function lineClear(a, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), st = Math.max(1, Math.ceil(L / 0.25));
    for (let s = 1; s < st; s++) { const k = cell(ax + (dx * s) / st, az + (dz * s) / st); if (k < 0 || a[k]) return false; }
    return true;
  }
  G.los = (ax, az, bx, bz) => lineClear(G.nav.opq, ax, az, bx, bz);
  G.walkLine = (ax, az, bx, bz) => lineClear(G.nav.blk, ax, az, bx, bz);
  // Distancia hasta la primera celda opaca a lo largo de un rayo horizontal
  G.wallDist = function (ax, az, dx, dz, max) {
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    for (let t = 0.25; t < max; t += 0.2) { const k = cell(ax + dx * t, az + dz * t); if (k < 0 || G.nav.opq[k]) return t; }
    return max;
  };

  // A* sobre la rejilla
  const gS = new Float32Array(NW * NH), par = new Int32Array(NW * NH), seen = new Uint32Array(NW * NH); let gen = 1;
  const heap = [], hf = [];
  function hpush(k, f) { heap.push(k); hf.push(f); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; [hf[p], hf[i]] = [hf[i], hf[p]]; i = p; } }
  function hpop() {
    const top = heap[0], lk = heap.pop(), lf = hf.pop();
    if (heap.length) { heap[0] = lk; hf[0] = lf; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m; } }
    return top;
  }
  function nearestFree(k) {
    const { blk } = G.nav; if (k >= 0 && !blk[k]) return k; if (k < 0) return -1;
    const ci = k % NW, cj = (k / NW) | 0;
    for (let r = 1; r < 6; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (i < 0 || j < 0 || i >= NW || j >= NH) continue; const q = j * NW + i; if (!blk[q]) return q;
    }
    return -1;
  }
  G.findPath = function (sx, sz, tx, tz) {
    const { blk } = G.nav;
    const s = nearestFree(cell(sx, sz)), t = nearestFree(cell(tx, tz));
    if (s < 0 || t < 0) return null;
    gen++; heap.length = 0; hf.length = 0;
    const ti = t % NW, tj = (t / NW) | 0;
    seen[s] = gen; gS[s] = 0; par[s] = -1; hpush(s, 0);
    let it = 0, found = false, best = s, bh = 1e9;
    while (heap.length && it++ < 24000) {
      const k = hpop(); if (k === t) { found = true; break; }
      const ci = k % NW, cj = (k / NW) | 0, hh = Math.hypot(ti - ci, tj - cj); if (hh < bh) { bh = hh; best = k; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NW || j >= NH) continue;
        const q = j * NW + i; if (blk[q]) continue;
        if (di && dj && (blk[cj * NW + i] || blk[j * NW + ci])) continue;
        const ng = gS[k] + (di && dj ? 1.414 : 1);
        if (seen[q] === gen && gS[q] <= ng) continue;
        seen[q] = gen; gS[q] = ng; par[q] = k;
        hpush(q, ng + Math.hypot(ti - i, tj - j));
      }
    }
    // Sin camino completo (una reja cerrada): llega lo más cerca posible
    const pts = []; let k = found ? t : best;
    while (k >= 0) { pts.push({ x: OX + ((k % NW) + 0.5) * NC, z: OZ + (((k / NW) | 0) + 0.5) * NC }); k = par[k]; }
    pts.reverse();
    // Suavizado por línea de paso
    const out = [pts[0]]; let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !G.walkLine(pts[i].x, pts[i].z, pts[j].x, pts[j].z)) j--;
      out.push(pts[j]); i = j;
    }
    out.partial = !found;
    return out;
  };
})();
