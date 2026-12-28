'use strict';
// Detalles de los cuartos: vestíbulo, salón principal, patio frontal, estacionamiento y patio de reclusos.
// Usa su propio generador al azar para no mover las ruinas que coloca world.js.
(function () {
  const { X, Z } = G, M = G.M, r = G.rng(4404), rr = (a, b) => a + r() * (b - a);
  const inn = (c, o) => G.mat(null, Object.assign({ color: c }, o || {}));
  const outm = (c) => G.mat(null, { color: c, emissive: new THREE.Color(c).multiplyScalar(0.24) });
  const D = {
    crt: inn(0x6a6450), key: inn(0x3a372e), plast: inn(0x8a4a28), plast2: inn(0x4a5a62), leaf: inn(0x4a4a22), pot: inn(0x7a4226), red: inn(0x8a2018, { emissive: 0x1a0402 }), white: inn(0xa89c84), glass: inn(0x24343a, { emissive: 0x0a1418 }),
    oPlast: outm(0x8a4a28), oBlue: outm(0x3a4e62), oWhite: outm(0xb0a890), oLeaf: outm(0x4c4a24), oRed: outm(0x8a2a1a), oOrange: outm(0xb05a1c), oBlack: outm(0x24211e), oBall: outm(0xa8501e), oSteel: M.metalOut,
    paint: G.floorMat(null, { color: 0xb8ae98, emissive: 0x3a3a36, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, true),
    yellow: G.floorMat(null, { color: 0xa88430, emissive: 0x2e260e, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, true),
    sand: G.floorMat(G.T.dirt, { color: 0xffe2b0, emissive: 0x4a443a, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  };
  // Mueble armado con cajas alrededor de un punto, con giro y una sola colisión. col: [ancho, fondo, alto, etiqueta]
  function obj(px, py, ry, col, fn) {
    const g = new THREE.Group(), x = X(px), z = Z(py); g.position.set(x, 0, z); g.rotation.y = ry || 0;
    fn((w, h, d, m, ox, oy, oz, rx, rz, ry2) => { const me = new THREE.Mesh(G.boxGeo(w, h, d, 1), m); me.position.set(ox || 0, (oy || 0) + h / 2, oz || 0); me.rotation.set(rx || 0, ry2 || 0, rz || 0); g.add(me); return me; }, g);
    G.statics.push(g);
    if (col) { const ca = Math.abs(Math.cos(ry || 0)), sa = Math.abs(Math.sin(ry || 0)), hw = (col[0] * ca + col[1] * sa) / 2, hd = (col[0] * sa + col[1] * ca) / 2; G.addCol(x - hw, z - hd, x + hw, z + hd, 0, col[2], col[3]); }
    return g;
  }
  const mesh = (g, geo, m, x, y, z, rx, ry, rz) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx || 0, ry || 0, rz || 0); g.add(me); return me; };
  const cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 8);

  // ---------- Letreros ----------
  function signTex(lines, bg, fg, w, h) {
    const c = document.createElement('canvas'); c.width = 256; c.height = Math.round((256 * h) / w / 8) * 8; const x = c.getContext('2d'), H = c.height;
    x.fillStyle = bg; x.fillRect(0, 0, 256, H); x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(5, 5, 246, H - 10);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    let s = Math.min(60, (H - 24) / lines.length); for (; s > 8; s--) { x.font = `bold ${s | 0}px Arial, sans-serif`; if (lines.every((l) => x.measureText(l).width < 228)) break; }
    lines.forEach((l, i) => x.fillText(l, 128, H / 2 + (i - (lines.length - 1) / 2) * s * 1.1));
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(30,18,8,${0.15 + r() * 0.35})`; x.fillRect(r() * 256, r() * H, 1 + r() * 5, 1 + r() * 9); }
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
  }
  // ry 0: se lee mirando hacia el norte (de cara a +z)
  function sign(px, py, y, w, h, ry, lines, bg, fg, o) {
    o = o || {}; const t = signTex(lines, bg || '#2f4636', fg || '#d8ccaa', w, h), m = G.mat(t, { emissive: o.out ? 0x6a7078 : 0x3a3a34 }); m.emissiveMap = t;
    const g = new THREE.Group(); g.position.set(X(px) + (o.dx || 0), y, Z(py) + (o.dz || 0)); g.rotation.set(0, ry || 0, o.tilt || 0);
    const back = new THREE.Mesh(G.boxGeo(w + 0.06, h + 0.06, 0.05), o.out ? M.metalOut : M.metal); g.add(back);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); f.position.z = 0.032; g.add(f);
    if (o.both) { const b = f.clone(); b.position.z = -0.032; b.rotation.y = Math.PI; g.add(b); }
    if (o.hang) for (const sx of [-1, 1]) { const c = new THREE.Mesh(G.boxGeo(0.03, 3.2 - y - h / 2, 0.03), M.metal); c.position.set(sx * w * 0.4, (3.2 - y - h / 2) / 2 + h / 2, 0); g.add(c); }
    G.statics.push(g);
    if (o.post) for (const s of w > 1.4 ? [-1, 1] : [0]) { const bx = X(px) + s * w * 0.42 * Math.cos(ry || 0), bz = Z(py) - s * w * 0.42 * Math.sin(ry || 0) - 0.06; G.box(bx, bz, 0.09, 0.09, y + h / 2, o.out ? M.metalOut : M.metal); }
  }

  // ---------- Muebles ----------
  const chair = (px, py, ry, m, down) => obj(px, py, ry, down ? [0.6, 0.6, 0.34] : [0.46, 0.46, 0.46], (b, g) => {
    if (down) { g.rotation.order = 'YXZ'; g.rotation.x = -Math.PI / 2; g.position.y = 0.24; }
    b(0.44, 0.05, 0.44, m, 0, 0.42, 0); b(0.44, 0.46, 0.05, m, 0, 0.5, 0.21); for (const x of [-0.19, 0.19]) for (const z of [-0.19, 0.19]) b(0.04, 0.42, 0.04, m === D.oPlast || m === D.oBlue ? M.metalOut : M.metal, x, 0, z);
  });
  // Fila de asientos de sala de espera; mira hacia -z con ry = 0
  const seats = (px, py, ry, n, m) => obj(px, py, ry, [n * 0.58, 0.55, 0.45], (b) => {
    b(n * 0.58, 0.06, 0.08, M.metal, 0, 0.32, 0); for (const s of [-1, 1]) b(0.06, 0.32, 0.5, M.metal, s * (n * 0.29 - 0.2), 0, 0);
    for (let i = 0; i < n; i++) { if (r() < 0.14) continue; const x = (i - (n - 1) / 2) * 0.58; b(0.5, 0.06, 0.46, m, x, 0.39, 0); b(0.5, 0.46, 0.06, m, x, 0.46, 0.23, -0.15); }
  });
  // Computadora de tubo sobre una mesa
  const computer = (px, py, y, ry, on) => obj(px, py, ry, null, (b) => {
    b(0.5, 0.42, 0.42, D.crt, 0, y + 0.06, -0.05); b(0.3, 0.06, 0.3, D.crt, 0, y, -0.05); b(0.4, 0.3, 0.02, on ? M.screen : M.dark, 0, y + 0.13, 0.17); b(0.48, 0.035, 0.18, D.key, 0.02, y, 0.42, 0, 0, 0.1); b(0.09, 0.04, 0.13, D.key, 0.38, y, 0.42, 0, 0, 0.4);
  });
  const paperPile = (px, py, y) => obj(px, py, rr(0, 3), null, (b) => { for (let i = 0; i < 3; i++) b(0.24, 0.02, 0.32, D.white, rr(-0.05, 0.05), y + i * 0.02, rr(-0.05, 0.05), 0, 0, rr(-0.5, 0.5)); });
  const plant = (px, py, s, out) => { const o = out ? D.oLeaf : D.leaf; obj(px, py, rr(0, 6), [0.6 * s, 0.6 * s, 0.6 * s], (b, g) => {
    mesh(g, cyl(0.32 * s, 0.24 * s, 0.55 * s, 7), out ? D.oPlast : D.pot, 0, 0.275 * s, 0);
    for (let i = 0; i < 9; i++) { const a = i * 0.72, l = rr(0.5, 1.1) * s, t = rr(0.25, 0.95), q = new THREE.PlaneGeometry(0.13 * s, l); q.translate(0, l / 2, 0); const me = mesh(g, q, o, 0, 0.5 * s, 0, 0, a, 0); me.rotation.order = 'YXZ'; me.rotation.x = t; }
  }); };
  const bin = (px, py, m) => obj(px, py, 0, [0.5, 0.5, 0.75], (b, g) => { mesh(g, cyl(0.26, 0.21, 0.75, 8), m, 0, 0.375, 0); mesh(g, cyl(0.28, 0.28, 0.05, 8), M.dark, 0, 0.76, 0); });
  const tv = (px, py, ry, y, on) => obj(px, py, ry, null, (b) => { b(0.95, 0.68, 0.5, D.crt, 0, y, 0, 0.16); b(0.76, 0.5, 0.03, on ? M.screen : M.dark, 0, y + 0.05, 0.27, 0.16); b(0.05, 3.2 - y - 0.6, 0.05, M.metal, 0, y + 0.6, -0.12); });
  const vending = (px, py, ry) => obj(px, py, ry, [1.0, 0.8, 1.95], (b) => { b(1.0, 1.95, 0.75, D.red, 0, 0, 0); b(0.62, 1.2, 0.03, D.glass, -0.13, 0.55, 0.38); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (r() < 0.45) b(0.09, 0.15, 0.03, [D.plast, D.white, D.plast2][(r() * 3) | 0], -0.36 + i * 0.15, 0.65 + j * 0.27, 0.4); b(0.16, 0.36, 0.03, D.key, 0.35, 1.05, 0.39); b(0.6, 0.18, 0.03, M.dark, -0.13, 0.2, 0.39); });
  const cabinet = (px, py, ry) => obj(px, py, ry, [0.5, 0.6, 1.35], (b) => { b(0.5, 1.35, 0.6, M.metal); for (let i = 0; i < 4; i++) { const op = r() < 0.25 ? 0.24 : 0; b(0.44, 0.29, 0.04 + op, D.plast2, 0, 0.05 + i * 0.325, 0.31 + op / 2); b(0.14, 0.03, 0.03, M.metal, 0, 0.2 + i * 0.325, 0.35 + op); } });
  const clock = (px, py, ry, y) => obj(px, py, ry, null, (b, g) => { mesh(g, cyl(0.28, 0.28, 0.07, 12), D.white, 0, y, 0, Math.PI / 2); b(0.03, 0.2, 0.02, M.dark, 0, y, 0.05); b(0.13, 0.03, 0.02, M.dark, 0.05, y - 0.01, 0.05); });
  const extinguisher = (px, py, ry) => obj(px, py, ry, null, (b, g) => { b(0.34, 0.75, 0.05, D.white, 0, 0.75, 0); mesh(g, cyl(0.09, 0.09, 0.5, 7), D.red, 0, 1.08, 0.12); b(0.08, 0.1, 0.08, M.dark, 0, 1.33, 0.12); });
  const phones = (px, py, ry, n) => obj(px, py, ry, [n * 0.8, 0.4, 1.9, 'see'], (b) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.8; b(0.05, 1.2, 0.4, M.metal, x - 0.38, 0.75, 0); b(0.4, 0.55, 0.14, D.plast2, x, 1.15, -0.1); b(0.08, 0.3, 0.08, M.dark, x - 0.13, 1.27, 0); for (let k = 0; k < 9; k++) b(0.035, 0.035, 0.02, D.white, x + 0.02 + (k % 3) * 0.055, 1.38 + ((k / 3) | 0) * 0.06, -0.02); } b(n * 0.8, 0.05, 0.4, M.metal, 0, 0.75, 0); b(n * 0.8, 1.9, 0.05, M.metal, 0, 0, -0.19); });
  // Mesa de trabajo: aquí se arma la armadura
  function workbench(px, py, ry, fx, fz) {
    obj(px, py, ry, [2.0, 0.8, 0.95], (b, g) => {
      b(2.0, 0.1, 0.8, M.wood, 0, 0.85, 0); for (const x of [-0.9, 0.9]) for (const z of [-0.3, 0.3]) b(0.12, 0.85, 0.12, M.wood, x, 0, z); b(1.8, 0.06, 0.6, M.wood, 0, 0.25, 0);
      b(2.0, 0.9, 0.05, M.wood, 0, 0.95, -0.38); for (let i = 0; i < 6; i++) b(0.05, rr(0.25, 0.5), 0.05, i % 2 ? M.rust : M.metal, -0.8 + i * 0.3, 1.15, -0.33, 0, rr(-0.2, 0.2));
      b(0.3, 0.2, 0.24, D.red, -0.65, 0.95, 0.05); b(0.36, 0.12, 0.2, M.metal, 0.6, 0.95, 0.1); b(0.12, 0.3, 0.12, M.metal, 0.7, 0.95, 0.1); b(0.5, 0.03, 0.4, M.metal, 0, 0.95, 0.1, 0, 0, 0.3); mesh(g, cyl(0.05, 0.05, 0.12, 6), M.bulb, -0.2, 1.75, -0.3);
    });
    G.inter.push({ type: 'bench', x: X(px) + fx * 0.6, z: Z(py) + fz * 0.6, px, py });
  }

  // ---------- Exterior ----------
  const bench = (px, py, ry) => obj(px, py, ry, [2.0, 0.6, 0.46], (b) => { for (let i = 0; i < 3; i++) if (r() > 0.12) b(2.0, 0.05, 0.15, M.woodOut, 0, 0.42, -0.18 + i * 0.18); for (let i = 0; i < 2; i++) b(2.0, 0.14, 0.05, M.woodOut, 0, 0.6 + i * 0.2, 0.28, -0.12); for (const x of [-0.8, 0.8]) { b(0.08, 0.42, 0.5, M.metalOut, x, 0, 0); b(0.06, 0.5, 0.06, M.metalOut, x, 0.42, 0.29, -0.12); } });
  const lamp = (px, py, ry, down) => { if (down) { obj(px, py, ry, null, (b) => { b(4.6, 0.13, 0.13, M.metalOut, 0, 0.05, 0); b(0.3, 0.16, 0.6, D.oBlack, 2.3, 0.05, 0.25); }); obj(px, py, 0, [0.4, 0.4, 0.4], (b) => b(0.4, 0.4, 0.4, M.concOut)); return; }
    obj(px, py, ry, [0.3, 0.3, 5], (b) => { b(0.4, 0.35, 0.4, M.concOut); b(0.13, 5, 0.13, M.metalOut, 0, 0.3, 0); b(0.09, 0.09, 1.3, M.metalOut, 0, 5.2, 0.6); b(0.3, 0.12, 0.6, D.oBlack, 0, 5.12, 1.2); b(0.22, 0.04, 0.45, D.oWhite, 0, 5.08, 1.2); }); };
  const hedge = (px, py, L, ry) => obj(px, py, ry, [L, 0.7, 0.75], (b) => { b(L, 0.3, 0.7, M.concOut); for (let i = 0; i < L * 5; i++) { const s = rr(0.2, 0.42); b(s, s * rr(0.7, 1.5), s, i % 3 ? D.oLeaf : M.woodOut, rr(-L / 2 + 0.2, L / 2 - 0.2), rr(0.25, 0.4), rr(-0.18, 0.18), rr(-0.5, 0.5), rr(-0.5, 0.5), rr(0, 3)); } });
  const cone = (px, py, down) => obj(px, py, rr(0, 6), [0.36, 0.36, 0.3], (b, g) => { if (down) { g.rotation.z = 1.45; g.position.y = 0.17; } b(0.42, 0.05, 0.42, D.oBlack); mesh(g, cyl(0.04, 0.17, 0.62, 7), D.oOrange, 0, 0.35, 0); mesh(g, cyl(0.095, 0.125, 0.13, 7), D.oWhite, 0, 0.39, 0); });
  const barrier = (px, py, ry) => obj(px, py, ry, [2.2, 0.55, 0.85], (b) => { b(2.2, 0.3, 0.6, M.concOut); b(2.2, 0.55, 0.28, M.concOut, 0, 0.3, 0); for (let i = 0; i < 4; i++) b(0.24, 0.2, 0.3, i % 2 ? D.oRed : D.oWhite, -0.8 + i * 0.53, 0.55, 0); });
  const tire = (px, py, y, flat) => obj(px, py, rr(0, 6), null, (b, g) => mesh(g, new THREE.TorusGeometry(0.27, 0.11, 5, 10), D.oBlack, 0, flat ? y + 0.11 : 0.38, 0, flat ? Math.PI / 2 : 0.25));
  const paint = (px, py, w, d, m, ry) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); G.add(g, m || D.paint, X(px), 0.045, Z(py), { ry: ry || 0 }); };
  const ringP = (cx, cz, rx, rz, t, m) => { const s = new THREE.Shape(); s.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absellipse(0, 0, rx - t, rz - t, 0, Math.PI * 2, true); s.holes.push(h); const g = new THREE.ShapeGeometry(s, 40); g.rotateX(-Math.PI / 2); G.add(g, m || D.paint, cx, 0.045, cz); };
  const fountainW = (px, py, ry) => obj(px, py, ry, [0.7, 0.55, 0.95], (b) => { b(0.7, 0.9, 0.45, M.concOut, 0, 0, -0.03); b(0.62, 0.08, 0.5, M.metalOut, 0, 0.88, 0.02); b(0.44, 0.03, 0.3, D.oBlack, 0, 0.955, 0.03); b(0.05, 0.16, 0.05, M.metalOut, 0.2, 0.95, -0.14); b(0.05, 0.04, 0.14, M.metalOut, 0.2, 1.08, -0.08); b(0.7, 0.5, 0.06, M.metalOut, 0, 0.95, -0.24); });

  function vestibulo(h) {
    const cz = 1490 + 1.5 * 12; // mostrador en arco
    computer(585 + 1.95 * 12, cz - 1, 1.05, Math.PI + 0.25, true); computer(585 - 1.95 * 12, cz - 1, 1.05, Math.PI - 0.25, false); paperPile(585 + 8, cz + 1, 1.05);
    chair(610, 1488, 0.4, D.plast2); chair(566, 1482, 2.4, D.plast2, true); cabinet(530, 1467, 0); cabinet(537, 1467, 0); cabinet(544, 1467, 0);
    sign(585, 1511, 2.75, 3.2, 0.5, 0, ['RECEPCIÓN'], '#2f4636', '#d8ccaa', { hang: true, both: true });
    sign(583, 1460, 2.78, 3.4, 0.5, 0, ['↑ SALÓN PRINCIPAL'], '#2f4636', '#d8ccaa', { dz: 0.2 });
    sign(418, 1490, 2.75, 2.2, 0.5, Math.PI / 2, ['CONTROL Y REVISIÓN'], '#6a2418', '#e6d8b4', { dx: 0.2 });
    sign(528, 1680, 2.75, 3.0, 0.5, Math.PI, ['SALIDA'], '#7a1810', '#f0e0c0', { dz: -0.32 });
    // arco detector de metales
    obj(533, 1642, 0, null, (b) => { for (const s of [-1, 1]) b(0.18, 2.2, 0.7, D.plast2, s * 1.1, 0, 0); b(2.38, 0.24, 0.7, D.plast2, 0, 2.2, 0); b(0.3, 0.1, 0.03, M.screen, 0.6, 2.27, 0.36); });
    for (const s of [-1, 1]) G.addCol(X(533) + s * 1.1 - 0.1, Z(1642) - 0.35, X(533) + s * 1.1 + 0.1, Z(1642) + 0.35, 0, 2.4, 'see');
    obj(575, 1642, 0, [1.6, 0.7, 0.85], (b) => { b(1.6, 0.08, 0.7, M.metal, 0, 0.77, 0); for (const x of [-0.7, 0.7]) b(0.08, 0.77, 0.6, M.metal, x); b(0.45, 0.1, 0.32, D.plast2, -0.3, 0.85, 0); b(0.45, 0.1, 0.32, D.plast2, 0.35, 0.85, 0.05, 0, 0, 0.4); });
    // sala de espera
    seats(655, 1575, 0, 5, D.plast); seats(655, 1592, Math.PI, 5, D.plast); seats(480, 1560, 0, 3, D.plast); seats(476, 1600, 0, 3, D.plast2); chair(505, 1612, 1.2, D.plast, true); chair(690, 1555, 2.6, D.plast, true);
    tv(428, 1538, Math.PI / 2 - 0.2, 2.05, true); tv(738, 1538, -Math.PI / 2 + 0.2, 2.05, false);
    vending(740, 1512, -Math.PI / 2); obj(740, 1530, -Math.PI / 2, [0.4, 0.4, 1.4], (b, g) => { b(0.36, 0.95, 0.36, D.white); mesh(g, cyl(0.15, 0.15, 0.42, 8), D.glass, 0, 1.16, 0); });
    for (const [x, z, s] of [[430, 1470, 1.2], [736, 1470, 1.3], [430, 1668, 1.1], [738, 1668, 1.2], [620, 1575, 0.8]]) plant(x, z, s);
    bin(690, 1584, M.metal); bin(452, 1660, M.metal); extinguisher(610, 1464, 0); clock(620, 1464, 0, 2.0);
    // tablero de avisos de pie y normas
    sign(486, 1652, 1.5, 1.8, 1.1, 0.35, ['REGLAMENTO', '1. Deje sus pertenencias', '2. No toque el vidrio', '3. No les hable del sótano'], '#c2ab7e', '#2a1a10', { post: true });
    sign(700, 1660, 1.45, 1.1, 0.8, -0.3, ['VISITAS', 'SUSPENDIDAS'], '#7a1810', '#f0e0c0', { post: true });
    h.litter(X(655), Z(1610), 6);
  }
  function salon(h) {
    // isla de guardia al centro
    computer(545, 1312, 1.0, 0, false); computer(583, 1312, 1.0, 0.15, true); computer(620, 1312, 1.0, -0.2, false); computer(565, 1334, 1.0, Math.PI, false); paperPile(604, 1330, 1.0); paperPile(530, 1332, 1.0);
    obj(640, 1322, 0, null, (b, g) => { mesh(g, cyl(0.09, 0.12, 0.05, 7), M.metal, -0.4, 1.03, 0); b(0.03, 0.4, 0.03, M.metal, -0.4, 1.05, 0, 0.2); mesh(g, cyl(0.06, 0.15, 0.16, 7), D.red, -0.4, 1.46, 0.12); });
    chair(545, 1292, 0.2, D.plast2); chair(600, 1289, 3.6, D.plast2); chair(622, 1352, 0.4, D.plast2, true); chair(570, 1353, 2.9, D.plast2);
    sign(418, 1320, 2.78, 2.7, 0.55, Math.PI / 2, ['← PASILLO IZQUIERDO', 'CASILLEROS · DIRECCIÓN'], '#2f4636', '#d8ccaa', { dx: 0.2 });
    sign(748, 1320, 2.78, 2.7, 0.55, -Math.PI / 2, ['PASILLO DERECHO →', 'ARMERÍA · CCTV'], '#2f4636', '#d8ccaa', { dx: -0.2 });
    sign(583, 1185, 2.78, 2.8, 0.5, 0, ['↑ PATIO INTERIOR'], '#2f4636', '#d8ccaa', { dz: 0.2 }); sign(583, 1460, 2.78, 2.8, 0.5, Math.PI, ['VESTÍBULO · SALIDA'], '#7a1810', '#f0e0c0', { dz: -0.2 });
    // carteles, extintores y televisores en las columnas
    for (const [cx, cy] of [[465, 1255], [700, 1255], [465, 1402], [700, 1402]]) { extinguisher(cx, cy + 9.4, 0); sign(cx, cy - 9.6, 1.6, 0.8, 1.0, Math.PI, [['SILENCIO'], ['CAMINE', 'EN FILA'], ['MANOS', 'A LA VISTA'], ['PROHIBIDO', 'CORRER']][(cx > 500 ? 1 : 0) + (cy > 1300 ? 2 : 0)], '#c2ab7e', '#5a140c'); }
    tv(478, 1255, Math.PI / 2, 2.1, false); tv(687, 1402, -Math.PI / 2, 2.1, true);
    // mesas con sillas
    for (const [x, z, a] of [[520, 1225, 0.1], [690, 1310, 1.5], [520, 1395, -0.1], [645, 1395, 0.2]]) { obj(x, z, a, [1.5, 0.8, 0.76], (b) => { b(1.5, 0.06, 0.8, M.wood, 0, 0.7, 0); for (const u of [-0.65, 0.65]) b(0.08, 0.7, 0.7, M.metal, u); }); chair(x - 4, z - 11, a + Math.PI, D.plast); chair(x + 7, z + 12, a + rr(-0.6, 0.6), D.plast, r() < 0.4); }
    seats(480, 1448, 0, 5, D.plast2); seats(660, 1196, Math.PI, 4, D.plast2); phones(432, 1385, Math.PI / 2, 3);
    // postes separadores de fila con cinta
    for (let i = 0; i < 4; i++) obj(545 + i * 25, 1432, 0, [0.2, 0.2, 0.95], (b, g) => { mesh(g, cyl(0.17, 0.19, 0.05, 8), M.metal, 0, 0.03, 0); b(0.05, 0.95, 0.05, M.metal); if (i !== 1 && i < 3) b(2.05, 0.06, 0.015, D.red, 1.04, 0.84, 0, 0, i === 0 ? -0.02 : 0.03); });
    for (const [x, z, s] of [[430, 1198, 1.3], [736, 1198, 1.2], [736, 1370, 1.1], [500, 1312, 0.9], [664, 1330, 0.9]]) plant(x, z, s);
    bin(478, 1412, M.metal); bin(712, 1268, M.metal); clock(618, 1189.6, 0, 2.0);
    obj(700, 1225, 0.7, [0.7, 0.9, 0.5], (b, g) => { b(0.5, 0.06, 0.5, D.plast2, 0, 0.48, 0); b(0.5, 0.55, 0.05, D.plast2, 0, 0.5, 0.25, -0.1); for (const s of [-1, 1]) mesh(g, new THREE.TorusGeometry(0.28, 0.025, 4, 12), M.metal, s * 0.3, 0.3, 0.1, 0, Math.PI / 2); }); // silla de ruedas
    workbench(715, 1450, Math.PI, 0, -1);
    sign(715, 1450, 2.05, 1.5, 0.35, Math.PI, ['MESA DE TRABAJO'], '#8a6a1a', '#1b120b', { dz: 0.1 });
  }
  function patioFrontal(h) {
    for (const z of [1715, 1760, 1805]) { hedge(486, z, 2.6, Math.PI / 2); hedge(589, z + 12, 2.2, Math.PI / 2); }
    for (const [x, z, a] of [[470, 1737, Math.PI / 2], [470, 1785, Math.PI / 2], [330, 1700, 0.3], [180, 1735, 1.9], [250, 1840, -0.4]]) bench(x, z, a);
    lamp(478, 1690, Math.PI / 2); lamp(478, 1825, Math.PI / 2, true); lamp(300, 1660, 0); lamp(150, 1800, 1.2);
    sign(410, 1800, 1.35, 4.2, 1.5, 0.45, ['PENITENCIARÍA', 'CENIZA'], '#3a3a36', '#c9b48a', { post: true, out: true }); hedge(410, 1808, 4.2, 0.45);
    sign(500, 1868, 1.7, 1.2, 0.7, 0, ['VISITANTES →', 'REGISTRO OBLIGATORIO'], '#2f4636', '#d8ccaa', { post: true, out: true });
    sign(476, 1700, 1.8, 1.0, 0.8, 0, ['PELIGRO', 'NO ENTRE', 'SIN ESCOLTA'], '#8a6a1a', '#1b120b', { post: true, out: true, tilt: 0.12 });
    // fuente seca
    obj(230, 1765, 0, [3.6, 3.6, 0.55], (b, g) => { mesh(g, cyl(2, 2.1, 0.55, 12), M.concOut, 0, 0.275, 0); mesh(g, cyl(1.75, 1.75, 0.02, 12), D.oBlack, 0, 0.56, 0); mesh(g, cyl(0.25, 0.35, 1.4, 7), M.concOut, 0, 1.0, 0); mesh(g, cyl(0.8, 0.3, 0.25, 9), M.concOut, 0, 1.75, 0, 0.12); });
    for (const [x, z] of [[190, 1690], [360, 1745]]) obj(x, z, rr(0, 1), [1.9, 1.7, 0.75], (b) => { b(1.9, 0.07, 0.8, M.woodOut, 0, 0.7, 0); for (const s of [-1, 1]) { b(1.9, 0.06, 0.28, M.woodOut, 0, 0.42, s * 0.72); b(0.09, 0.72, 1.4, M.woodOut, s * 0.7, 0, 0); } });
    // caseta: ventana, letrero y radio; costales y retén
    obj(487, 1861, Math.PI / 2, null, (b) => { b(1.6, 0.8, 0.05, D.glass, 0, 1.2, 0.02); b(1.8, 0.08, 0.3, M.metalOut, 0, 1.12, 0.1); }); sign(487, 1861, 2.2, 1.6, 0.35, Math.PI / 2, ['CASETA 1'], '#2f4636', '#d8ccaa', { dx: 0.05, out: true });
    for (let i = 0; i < 3; i++) obj(425 - i, 1828 + i * 5, 0.2, null, (b) => { for (let j = 0; j < 4; j++) b(0.62, 0.2, 0.34, M.rockOut, (j - 1.5) * 0.6 + (i % 2) * 0.25, i * 0.19, -i * 0.42, 0, 0, rr(-0.1, 0.1)); }); G.addCol(X(425) - 1.3, Z(1828) - 0.2, X(425) + 1.4, Z(1828) + 0.25, 0, 0.6);
    for (const [x, z, a] of [[508, 1885, 0.2], [566, 1880, -0.3], [600, 1690, 0.5]]) barrier(x, z, a);
    for (const [x, z] of [[455, 1760], [345, 1712], [272, 1790]]) bin(x, z, M.metalOut);
    for (const [x, z, s] of [[505, 1692, 1.3], [566, 1692, 1.3], [385, 1650, 1.1], [120, 1720, 1.2]]) plant(x, z, s, true);
    obj(390, 1690, 0.5, [2.2, 0.5, 0.7, 'see'], (b, g) => { for (let i = 0; i < 5; i++) mesh(g, new THREE.TorusGeometry(0.34, 0.03, 4, 10, Math.PI), M.metalOut, -0.9 + i * 0.45, 0.35, 0, 0, Math.PI / 2); b(2.2, 0.05, 0.08, M.metalOut, 0, 0.02, 0); });
    obj(130, 1845, 0.4, [1.0, 1.0, 2.2], (b) => { b(1, 0.1, 1, D.oRed, 0, 2.15, 0); for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) b(0.08, 2.2, 0.08, D.oRed, x, 0, z); b(0.35, 0.5, 0.15, D.oBlack, 0, 1.15, -0.35); b(0.85, 2, 0.03, D.glass, 0, 0.1, -0.47); });
    // cajón con el aviso, junto al camino de entrada
    obj(507, 1806, 0.2, [0.8, 0.6, 0.62], (b) => { b(0.8, 0.6, 0.6, M.woodOut); b(0.84, 0.08, 0.05, M.metalOut, 0, 0.25, 0.3); });
    for (const [x, z] of [[160, 1770], [420, 1720], [280, 1690], [530, 1760]]) h.litter(X(x), Z(z), 4);
  }
  function estacionamiento() {
    for (const px of [621, 679, 737, 795, 853]) { obj(px, 1712, 0, [1.7, 0.2, 0.14], (b) => b(1.7, 0.14, 0.2, M.concOut)); obj(px, 1868, 0, [1.7, 0.2, 0.14], (b) => b(1.7, 0.14, 0.2, M.concOut)); }
    // flechas de circulación y cajón reservado
    for (const px of [650, 760, 850]) { paint(px, 1790, 2.4, 0.22, D.yellow); paint(px + 13, 1786.5, 0.9, 0.2, D.yellow, -0.75); paint(px + 13, 1793.5, 0.9, 0.2, D.yellow, 0.75); }
    ringP(X(737), Z(1732), 0.9, 0.9, 0.16, D.yellow); paint(737, 1732, 0.2, 1.3, D.yellow);
    sign(737, 1706, 1.9, 0.9, 0.9, 0, ['SOLO', 'DIRECTOR'], '#24406a', '#e6e0cc', { post: true, out: true }); sign(612, 1704, 2.1, 0.8, 0.8, 0, ['E'], '#24406a', '#e6e0cc', { post: true, out: true });
    sign(905, 1812, 1.9, 1.2, 0.8, -Math.PI / 2, ['10 km/h', 'VEHÍCULOS', 'OFICIALES'], '#c2ab7e', '#5a140c', { post: true, out: true }); sign(842, 1848, 2.2, 1.6, 0.35, -Math.PI / 2, ['CASETA 2'], '#2f4636', '#d8ccaa', { dx: -0.05, out: true });
    // pluma de acceso rota
    obj(900, 1866, 0, [0.4, 0.4, 1.1], (b) => { b(0.4, 1.1, 0.4, D.oOrange); for (let i = 0; i < 6; i++) b(0.55, 0.1, 0.07, i % 2 ? D.oRed : D.oWhite, -0.45 - i * 0.5, 0.95 - i * 0.12, 0.05, 0, 0.24); });
    lamp(766, 1700, 0); lamp(594, 1790, -Math.PI / 2, true); lamp(925, 1760, -Math.PI / 2); lamp(766, 1885, Math.PI);
    // camión de traslados volcado contra el pasto
    obj(1000, 1722, 1.35, [2.5, 6.4, 2.6], (b, g) => { b(2.3, 2.1, 4.4, D.oWhite, 0, 0.5, 0.8); b(2.2, 1.5, 1.5, D.oBlue, 0, 0.5, -2.3); b(2.0, 0.6, 0.05, D.glass, 0, 1.3, -3.06); b(2.34, 0.25, 4.42, D.oBlue, 0, 1.2, 0.8); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b(0.03, 0.4, 0.55, M.bars, s * 1.17, 1.75, -0.7 + i * 0.95); for (const z of [-2, 1.9]) for (const s of [-1, 1]) mesh(g, cyl(0.45, 0.45, 0.3, 8), D.oBlack, s * 1.02, 0.45, z, 0, 0, Math.PI / 2); });
    // contenedor, llantas, conos, moto y tambos
    obj(720, 1700, 0, [2.1, 1.1, 1.3], (b) => { b(2.1, 1.1, 1.1, D.oBlue, 0, 0.12, 0); b(2.1, 0.06, 1.1, D.oBlack, 0, 1.25, -0.1, 0.25); });
    for (let i = 0; i < 4; i++) tire(945, 1850, i * 0.22, true); G.addCol(X(945) - 0.35, Z(1850) - 0.35, X(945) + 0.35, Z(1850) + 0.35, 0, 0.9); tire(955, 1842, 0, true); tire(938, 1838, 0); tire(705, 1765, 0, true);
    for (const [x, z, d] of [[620, 1770, 0], [640, 1772, 1], [700, 1815, 0], [735, 1818, 0], [770, 1812, 1], [880, 1790, 0], [890, 1740, 1]]) cone(x, z, d);
    obj(607, 1838, 0.5, [0.6, 1.8, 0.6], (b, g) => { g.rotation.z = 0.15; for (const z of [-0.65, 0.65]) mesh(g, new THREE.TorusGeometry(0.29, 0.07, 5, 12), D.oBlack, 0, 0.36, z, 0, Math.PI / 2); b(0.22, 0.3, 0.8, D.oRed, 0, 0.5, 0); b(0.24, 0.1, 0.6, D.oBlack, 0, 0.8, 0.3); b(0.7, 0.05, 0.05, M.metalOut, 0, 1.0, -0.5); });
    for (const [x, z] of [[930, 1700], [938, 1707], [925, 1711], [1060, 1840], [1068, 1846]]) obj(x, z, 0, [0.55, 0.55, 0.9], (b, g) => { mesh(g, cyl(0.29, 0.29, 0.9, 9), r() < 0.5 ? D.oRed : M.rustOut, 0, 0.45, 0); mesh(g, cyl(0.3, 0.3, 0.04, 9), D.oBlack, 0, 0.6, 0); });
    for (const [x, z, a] of [[925, 1885, 0.1], [812, 1882, -0.2], [1010, 1850, 1.2]]) barrier(x, z, a);
    bench(960, 1770, -1.2); bench(1060, 1720, -1.7); bin(972, 1758, M.metalOut); for (const [x, z] of [[1080, 1620], [860, 1660], [800, 1692]]) plant(x, z, 1.2, true);
  }
  function patioReclusos(h) {
    // ----- Cancha: líneas, gradas, marcador y sillas -----
    const [a, b1, c, d] = [97, 184, 472, 384], w = (c - a) / 12, l = (d - b1) / 12, mx = (a + c) / 2, mz = (b1 + d) / 2;
    paint(mx, b1, w, 0.09); paint(mx, d, w, 0.09); paint(a, mz, 0.09, l); paint(c, mz, 0.09, l); ringP(X(mx), Z(mz), 1.8, 1.8, 0.09);
    for (const s of [-1, 1]) { const ex = s < 0 ? a : c, k = -s; paint(ex + k * 35, mz - 29, 5.8, 0.09); paint(ex + k * 35, mz + 29, 5.8, 0.09); paint(ex + k * 70, mz, 0.09, 4.9); ringP(X(ex + k * 70), Z(mz), 1.8, 1.8, 0.09); }
    const stands = (px, py, L, s, n) => { for (let i = 0; i < n; i++) { const z = Z(py) + s * i * 0.75; G.box(X(px), z, L, 0.72, 0.4 * (i + 1), i % 2 ? M.concOut : M.metalOut); if (r() < 0.9) G.box(X(px) + rr(-0.3, 0.3), z, L - 0.6, 0.34, 0.05, M.woodOut, { y0: 0.4 * (i + 1), col: false }); }
      for (let i = 0; i <= L / 2.5; i++) G.box(X(px) - L / 2 + i * 2.5, Z(py) + s * (n * 0.75 - 0.42), 0.06, 0.06, 0.9, M.metalOut, { y0: 0.4 * n, col: false }); G.box(X(px), Z(py) + s * (n * 0.75 - 0.42), L, 0.06, 0.06, M.metalOut, { y0: 0.4 * n + 0.85, col: false }); };
    stands(225, 171, 12, -1, 4); stands(370, 171, 9, -1, 4); stands(300, 399, 13, 1, 4);
    obj(487, 330, -Math.PI / 2, [2.4, 0.3, 3.4], (b) => { for (const x of [-1.05, 1.05]) b(0.12, 3.4, 0.12, M.metalOut, x); b(2.4, 1.3, 0.12, D.oBlack, 0, 2.1, 0); }); sign(487, 330, 2.75, 2.2, 1.1, -Math.PI / 2, ['LOCAL  VISITA', '13 : 00'], '#16130f', '#c8562a', { dx: -0.1, out: true });
    for (const [x, z, y, f] of [[120, 402, 0.4, 0], [135, 405, 2.2, 1], [180, 396, -0.5, 0], [440, 402, 0.2, 0], [455, 410, 1.8, 1], [470, 174, 3.3, 0]]) chair(x, z, y, z % 2 ? D.oPlast : D.oBlue, f);
    for (const [x, z] of [[200, 300], [330, 240], [448, 350]]) { G.add(new THREE.SphereGeometry(0.13, 8, 6), D.oBall, X(x), 0.15, Z(z)); }
    // ----- Bebederos -----
    for (const x of [330, 341, 352, 363]) fountainW(x, 461, Math.PI); for (const x of [640, 651, 662]) fountainW(x, 461, Math.PI); for (const z of [250, 261]) fountainW(1099, z, -Math.PI / 2);
    sign(347, 452, 2.0, 1.4, 0.45, Math.PI, ['AGUA NO POTABLE'], '#7a1810', '#f0e0c0', { post: true, out: true });
    // ----- Zona de pesas -----
    const dumb = (px, py, y, s, ry) => obj(px, py, ry, null, (b, g) => { mesh(g, cyl(0.025, 0.025, 0.34 * s + 0.08, 5), M.metalOut, 0, y + 0.09 * s, 0, 0, 0, Math.PI / 2); for (const k of [-1, 1]) mesh(g, cyl(0.09 * s, 0.09 * s, 0.1 * s, 6), D.oBlack, k * 0.15 * s, y + 0.09 * s, 0, 0, 0, Math.PI / 2); });
    for (let i = 0; i < 26; i++) if (r() > 0.15) { const s = 0.8 + (i / 26) * 0.8; dumb(535 + i * 10, 198, 1.1, s, Math.PI / 2); if (r() > 0.4) dumb(535 + i * 10, 207, 1.1, s, Math.PI / 2); }
    for (let i = 0; i < 9; i++) dumb(rr(530, 790), rr(222, 340), 0.03, rr(1, 1.6), rr(0, 3));
    const plate = (g, x, y, z, R, m) => mesh(g, cyl(R, R, 0.07, 10), m || D.oBlack, x, y, z, 0, 0, Math.PI / 2);
    for (const px of [563, 660, 757]) obj(px, 258, 0, null, (b, g) => { for (const s of [-1, 1]) { b(0.08, 1.02, 0.08, M.metalOut, s * 0.6, 0, 0); if (r() < 0.8) plate(g, s * 0.92, 1.04, 0, 0.26); if (r() < 0.5) plate(g, s * 1.0, 1.04, 0, 0.2, M.rustOut); } });
    obj(590, 374, 0, null, (b, g) => { for (const s of [-1, 1]) { plate(g, s * 0.98, 1.53, 0, 0.3); plate(g, s * 1.06, 1.53, 0, 0.24, M.rustOut); } });
    obj(700, 330, 0.4, [0.6, 0.6, 1.2], (b, g) => { b(0.6, 0.08, 0.6, M.metalOut); b(0.08, 1.2, 0.08, M.metalOut); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) plate(g, s * 0.12, 0.35 + i * 0.36, 0, 0.28 - i * 0.05); });
    obj(785, 395, 0, [0.3, 0.3, 2.6], (b, g) => { b(0.14, 2.6, 0.14, M.metalOut, 0.6); b(1.3, 0.12, 0.12, M.metalOut, 0, 2.5, 0); b(0.03, 0.4, 0.03, M.metalOut, -0.3, 2.1, 0); mesh(g, cyl(0.19, 0.19, 1.1, 8), D.oRed, -0.3, 1.55, 0, 0.05); }); // costal de box
    for (const [x, z] of [[545, 330], [552, 336], [735, 300]]) { G.add(new THREE.SphereGeometry(0.19, 8, 6), D.oBlack, X(x), 0.2, Z(z)); }
    for (let i = 0; i < 5; i++) obj(620 + i * 9, 402, rr(0, 3), null, (b, g) => { mesh(g, new THREE.SphereGeometry(0.13, 7, 5), D.oBlack, 0, 0.16, 0); mesh(g, new THREE.TorusGeometry(0.08, 0.02, 4, 8), M.metalOut, 0, 0.3, 0); });
    sign(660, 428, 1.9, 2.0, 0.6, 0, ['ZONA DE PESAS', 'USE SIEMPRE COMPAÑERO'], '#2f4636', '#d8ccaa', { post: true, out: true, both: true }); bench(540, 425, Math.PI); bench(770, 430, Math.PI); chair(610, 432, 0.5, D.oBlue, true);
    // ----- Pista de atletismo: tres carriles, salida, vallas y foso de salto -----
    const cx = X(955), cz = Z(298); for (let i = 0; i <= 3; i++) ringP(cx, cz, 10.95 - i * 1.17, 13.1 - i * 1.17, 0.08);
    const sx = 955 + 9.2 * 12; paint(sx, 298, 3.5, 0.16); paint(sx, 296, 3.5, 0.05);
    [1, 2, 3].forEach((n, i) => { const t = signTex([String(n)], '#6a4a2a', '#e0d4b8', 1, 1), g = new THREE.PlaneGeometry(0.7, 0.7); g.rotateX(-Math.PI / 2); G.add(g, G.floorMat(t, { emissive: 0x3a3a36, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, true), X(sx) - 1.17 + i * 1.17, 0.045, Z(306)); });
    const hurdle = (px, py, ry, dn) => obj(px, py, ry, dn ? [1, 0.6, 0.2] : [1.05, 0.25, 0.85, 'see'], (b, g) => { if (dn) { g.rotation.order = 'YXZ'; g.rotation.x = 1.45; g.position.y = 0.08; } for (const s of [-1, 1]) { b(0.05, 0.8, 0.05, M.metalOut, s * 0.48); b(0.05, 0.05, 0.5, M.metalOut, s * 0.48, 0, 0.2); } for (let i = 0; i < 4; i++) b(0.25, 0.12, 0.04, i % 2 ? D.oRed : D.oWhite, -0.375 + i * 0.25, 0.76, 0); });
    const at = (t, q) => [955 + Math.cos(t) * (10.95 - q * 1.17 - 0.58) * 12, 298 + Math.sin(t) * (13.1 - q * 1.17 - 0.58) * 12];
    for (const [t, q, dn] of [[2.7, 0, 0], [2.7, 1, 1], [2.7, 2, 0], [3.5, 0, 0], [3.5, 1, 0], [3.5, 2, 1], [4.4, 1, 0], [0.8, 0, 1]]) { const p = at(t, q); hurdle(p[0], p[1], Math.PI - t, dn); }
    G.add((() => { const g = new THREE.PlaneGeometry(2.6, 6); g.rotateX(-Math.PI / 2); return g; })(), D.sand, X(920), 0.045, Z(345)); for (const s of [-1, 1]) G.box(X(920) + s * 1.35, Z(345), 0.12, 6.2, 0.14, M.woodOut);
    obj(955, 250, 0, [2.7, 0.8, 0.6], (b) => { b(0.9, 0.6, 0.8, D.oWhite); b(0.9, 0.4, 0.8, D.oWhite, -0.9); b(0.9, 0.25, 0.8, D.oWhite, 0.9); });
    for (const [x, z, y, f] of [[975, 310, 0.3, 0], [985, 312, -0.4, 0], [1000, 340, 1.9, 1], [890, 270, 2, 0]]) chair(x, z, y, D.oPlast, f);
    sign(838, 455, 1.9, 2.0, 0.6, Math.PI, ['PISTA DE ATLETISMO', '20 VUELTAS POR TURNO'], '#2f4636', '#d8ccaa', { post: true, out: true, both: true });
    lamp(505, 160, 0); lamp(815, 440, Math.PI); lamp(68, 310, Math.PI / 2); bin(500, 410, M.metalOut); bin(812, 300, M.metalOut); bin(190, 455, M.metalOut);
    h.litter(X(300), Z(430), 5); h.litter(X(660), Z(440), 4);
  }
  G.decorate = function (h) {
    vestibulo(h); salon(h); patioFrontal(h); estacionamiento(h); patioReclusos(h);
    workbench(1000, 505, 0, 0, 1); workbench(1090, 890, -Math.PI / 2, -1, 0); workbench(90, 770, Math.PI / 2, 1, 0);
  };
})();
