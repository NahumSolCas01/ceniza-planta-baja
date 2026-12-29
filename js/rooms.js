'use strict';
// Cuartos amueblados uno por uno, casetas, auditorio en desnivel, bosque y cámaras de seguridad.
// Dentro de cada cuarto las medidas van en metros desde su esquina noroeste. Usa su propio azar para no mover las ruinas de world.js.
(function () {
  const { X, Z } = G, M = G.M, K = G.kit, D = K.D, r = G.rng(9091), rr = (a, b) => a + r() * (b - a), PI = Math.PI;
  const { mesh, cyl } = K, pick = (a) => a[(r() * a.length) | 0];

  // ---------- Texturas y materiales ----------
  function tex(w, h, seed, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h, G.rng(seed));
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const rowTex = (seed, cols, fn) => tex(128, 128, seed, (x, w, h, q) => { x.fillStyle = '#17110c'; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < w;) { const u = fn.w[0] + ((q() * fn.w[1]) | 0), t = fn.h[0] + q() * fn.h[1]; if (q() > 0.12) { x.fillStyle = cols[(q() * cols.length) | 0]; x.fillRect(i, j * 32 + 32 - t, u - 1, t); fn.d(x, i, j * 32 + 32 - t, u - 1, t, q); } i += u; } });
  const books = G.mat(rowTex(1, ['#5a1f17', '#27402f', '#24344f', '#6a5128', '#43301f', '#7a6a4a', '#3a2438'], { w: [4, 6], h: [20, 10], d: (x, a, b, w, h) => { x.fillStyle = 'rgba(210,180,110,.6)'; x.fillRect(a, b + 4, w, 1); x.fillRect(a, b + h - 5, w, 1); } }));
  const cans = G.mat(rowTex(2, ['#7a3a24', '#6a6a60', '#7a5a24', '#46583a', '#4a5a68'], { w: [10, 4], h: [15, 6], d: (x, a, b, w, h) => { x.fillStyle = 'rgba(210,200,170,.75)'; x.fillRect(a, b + 5, w, 4); x.fillStyle = 'rgba(150,150,140,.8)'; x.fillRect(a, b, w, 2); } }));
  const meds = G.mat(rowTex(3, ['#a8a290', '#8a4a30', '#c0b8a0', '#4a7068', '#8a2a20', '#b0a070'], { w: [6, 6], h: [9, 13], d: (x, a, b, w, h) => { x.fillStyle = '#e0d8c0'; x.fillRect(a + 1, b + h * 0.45, w - 2, 3); } }));
  const hazT = tex(32, 32, 4, (x, w, h, q) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { x.fillStyle = (i + j) % 16 < 8 ? '#b0861c' : '#181410'; x.fillRect(i, j, 1, 1); } for (let k = 0; k < 50; k++) { x.fillStyle = 'rgba(60,40,20,.5)'; x.fillRect(q() * w, q() * h, 2, 1); } });
  const beltT = tex(32, 32, 5, (x, w, h, q) => { for (let j = 0; j < h; j++) { const v = j % 8 < 1 ? 14 : j % 8 === 1 ? 62 : 38 + q() * 6; x.fillStyle = `rgb(${v},${v},${v - 2})`; x.fillRect(0, j, w, 1); } for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(90,80,64,.5)'; x.fillRect(q() * w, q() * h, 3, 1); } });
  const corkT = tex(128, 96, 6, (x, w, h, q) => { x.fillStyle = '#6a4a28'; x.fillRect(0, 0, w, h); for (let k = 0; k < 500; k++) { x.fillStyle = q() < 0.5 ? '#5a3c1e' : '#7a5834'; x.fillRect(q() * w, q() * h, 2, 1); } for (let k = 0; k < 17; k++) { const a = q() * (w - 26), b = q() * (h - 28), u = 14 + q() * 12, t = 14 + q() * 14; x.fillStyle = pickQ(q, ['#c8bc98', '#c8bc98', '#c2ac4a', '#a8b4a0', '#c08a70']); x.fillRect(a, b, u, t); x.fillStyle = 'rgba(40,30,20,.75)'; for (let i = 4; i < t - 2; i += 3) x.fillRect(a + 2, b + i, (u - 4) * (0.5 + q() * 0.5), 1); x.fillStyle = '#8a1c12'; x.fillRect(a + u / 2, b + 1, 2, 2); } });
  function pickQ(q, a) { return a[(q() * a.length) | 0]; }
  const dipT = tex(64, 48, 7, (x, w, h) => { x.fillStyle = '#c8bc98'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6a4a1c'; x.strokeRect(3.5, 3.5, w - 7, h - 7); x.fillStyle = '#2a1a10'; x.fillRect(16, 9, 32, 3); for (let i = 0; i < 4; i++) x.fillRect(12 + i * 2, 17 + i * 5, 40 - i * 4, 1); x.fillStyle = '#8a1c12'; x.beginPath(); x.arc(48, 36, 5, 0, 7); x.fill(); });
  const targT = tex(64, 64, 8, (x, w, h, q) => { x.fillStyle = '#b8ac8c'; x.fillRect(0, 0, w, h); for (let i = 5; i > 0; i--) { x.fillStyle = i % 2 ? '#1c1612' : '#b8ac8c'; x.beginPath(); x.arc(32, 32, i * 6, 0, 7); x.fill(); } x.fillStyle = '#8a1c12'; x.beginPath(); x.arc(32, 32, 3, 0, 7); x.fill(); x.fillStyle = '#000'; for (let k = 0; k < 14; k++) x.fillRect(12 + q() * 40, 12 + q() * 40, 3, 3); });
  const pulseT = tex(64, 32, 9, (x, w, h) => { x.fillStyle = '#04120a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#46d070'; x.beginPath(); x.moveTo(0, 18); x.lineTo(14, 18); x.lineTo(18, 12); x.lineTo(22, 26); x.lineTo(26, 5); x.lineTo(30, 20); x.lineTo(34, 18); x.lineTo(64, 18); x.stroke(); });
  const inn = (c, o) => G.mat(null, Object.assign({ color: c }, o || {}));
  const glow = (c) => G.fogMat(new THREE.MeshBasicMaterial({ color: c }));
  const C = {
    hazard: G.mat(hazT), belt: G.mat(beltT), cork: G.mat(corkT), diploma: G.mat(dipT, { emissive: 0x14100a }), target: G.mat(targT, { emissive: 0x1a1610 }), pulse: glow(0xffffff),
    enamel: inn(0xa8a494), steel: G.mat(null, { color: 0x7c7e7a, shininess: 40, specular: 0x4a4a46 }), fabric: inn(0x3c4c60), sheet: inn(0x9aa09a), curtain: inn(0x5f8078), meat: inn(0x7c2c22), fat: inn(0xb09078), rot: inn(0x4a5226), mold: inn(0x76803e), bread: inn(0x6a5030), stone: M.conc, felt: inn(0x24523a), rubber: inn(0x1a1816), sack: inn(0x8a7650), orange: inn(0x9a4a18), skin: inn(0xa08060), blue: inn(0x2c4a74), mirror: G.mat(null, { color: 0x56666a, shininess: 90, specular: 0xb0c0c0, emissive: 0x0c1214 }),
    glassT: G.fogMat(new THREE.MeshPhongMaterial({ color: 0x7fa0a4, transparent: true, opacity: 0.2, shininess: 90, specular: 0x9ab0b0, depthWrite: false, side: THREE.DoubleSide })),
    redL: glow(0xff2a14), greenL: glow(0x3ad060), yellowF: D.yellow,
    pine: G.mat(null, { color: 0x1c2a1c, emissive: 0x0a1010 }), pine2: G.mat(null, { color: 0x26301c, emissive: 0x0c110e }), weed: G.mat(null, { color: 0x4c5424, emissive: 0x15180c }), weed2: G.mat(null, { color: 0x6a5e2c, emissive: 0x1c190e }),
  };
  C.pulse.map = pulseT; C.glassT.userData.floor = true; for (const k of ['pine', 'pine2', 'weed', 'weed2']) C[k].userData.floor = true; // sin sombra propia
  G.blink = [C.redL];

  // ---------- Cuarto con coordenadas propias ----------
  const ob = (x, z, ry, col, fn) => K.obj(G.toPX(x), G.toPY(z), ry, col, fn);
  function room(id, fn) {
    const q = G.ROOMS.find((o) => o.id === id), k = {};
    for (const n of ['chair', 'seats', 'computer', 'paperPile', 'plant', 'bin', 'tv', 'vending', 'cabinet', 'clock', 'extinguisher', 'phones', 'workbench', 'bench', 'lamp', 'cone', 'sign']) k[n] = (x, z, ...a) => K[n](G.toPX(q.x1 + x), G.toPY(q.z1 + z), ...a);
    k.w = q.x2 - q.x1; k.d = q.z2 - q.z1; k.x = (x) => q.x1 + x; k.z = (z) => q.z1 + z; k.px = (x) => G.toPX(q.x1 + x); k.py = (z) => G.toPY(q.z1 + z);
    fn((x, z, ry, col, f) => ob(q.x1 + x, q.z1 + z, ry, col, f), k, q);
  }
  // Muro interior nuevo (pintado). Se dibuja en el mapa. gaps: [centro, ancho] en metros
  const wallH = (k, x1, x2, z, gaps, o) => G.partW.wallH(k.px(x1), k.px(x2), k.py(z), (gaps || []).map(([c, w]) => [k.px(c), w * 12]), Object.assign({}, G.partW, o));
  const wallV = (k, x, z1, z2, gaps, o) => G.partW.wallV(k.px(x), k.py(z1), k.py(z2), (gaps || []).map(([c, w]) => [k.py(c), w * 12]), Object.assign({}, G.partW, o));

  // ---------- Piezas ----------
  const legs = (b, w, d, h, m) => { for (const x of [-1, 1]) for (const z of [-1, 1]) b(0.07, h, 0.07, m, x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08)); };
  const table = (o, x, z, ry, w, d, m, extra) => o(x, z, ry, [w, d, 0.76], (b, g) => { b(w, 0.06, d, m || M.wood, 0, 0.7, 0); legs(b, w, d, 0.7, M.metal); if (extra) extra(b, g); });
  // Librero pegado a la pared (frente hacia +z). t: textura del contenido
  const shelf = (o, x, z, ry, w, h, t, m, d) => { d = d || 0.36; m = m || M.wood; return o(x, z, ry, [w, d, h], (b) => { b(w, h, 0.04, m, 0, 0, -d / 2 + 0.02); for (const s of [-1, 1]) b(0.05, h, d, m, s * (w / 2 - 0.025)); const n = Math.floor(h / 0.44); for (let i = 0; i <= n; i++) { const y = Math.min(h - 0.04, i * 0.44 + 0.04); b(w, 0.04, d, m, 0, y, 0); if (i < n && t && r() > 0.1) { const u = (w - 0.12) * rr(0.6, 1), v = b(u, 0.24, d * 0.6, t, (r() - 0.5) * (w - 0.12 - u), y + 0.04, -0.02); const uv = v.geometry.attributes.uv, off = r(); for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) + off); } } }); };
  const flatBooks = (o, x, z, k, R) => { for (let i = 0; i < k; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R; o(x + Math.cos(a) * d, z + Math.sin(a) * d, rr(0, 6), null, (b) => { const m = pick([D.red, D.plast2, M.wood, D.leaf]); b(0.2, 0.035, 0.28, m, 0, 0.02, 0); if (r() < 0.4) { b(0.2, 0.02, 0.28, D.white, 0.19, 0.02, 0, 0, 0.12); } }); } };
  const clothes = (o, x, z, k, R) => { for (let i = 0; i < k; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R; o(x + Math.cos(a) * d, z + Math.sin(a) * d, rr(0, 6), null, (b) => { const m = pick([M_pink, D.white, D.plast2, C.sheet]); b(rr(0.4, 0.7), 0.05, rr(0.3, 0.5), m, 0, 0.02, 0); b(rr(0.2, 0.4), 0.08, rr(0.2, 0.3), m, rr(-0.1, 0.1), 0.05, rr(-0.1, 0.1), 0, 0.1, rr(0, 2)); }); } };
  const M_pink = G.mat(G.T.gown);
  const boxes = (o, x, z, k) => o(x, z, rr(-0.2, 0.2), [0.8, 0.7, k * 0.45], (b) => { for (let i = 0; i < k; i++) { b(0.7, 0.42, 0.55, C.sack, rr(-0.05, 0.05), i * 0.43, rr(-0.05, 0.05), 0, 0, rr(-0.2, 0.2)); b(0.1, 0.425, 0.56, C.bread, 0, i * 0.43, 0); } });
  const mug = (g, x, y, z) => mesh(g, cyl(0.045, 0.04, 0.1, 6), D.white, x, y + 0.05, z);
  const rotten = (g, b, x, y, z) => { mesh(g, cyl(0.17, 0.12, 0.03, 9), D.white, x, y + 0.015, z); const n = 2 + ((r() * 3) | 0); for (let i = 0; i < n; i++) mesh(g, new THREE.IcosahedronGeometry(rr(0.04, 0.08), 0), pick([C.rot, C.mold, C.meat, C.bread]), x + rr(-0.07, 0.07), y + 0.05, z + rr(-0.07, 0.07)); };
  const waterM = (o, x, z, ry) => o(x, z, ry, [0.4, 0.4, 1.4], (b, g) => { b(0.36, 0.95, 0.36, D.white); b(0.2, 0.18, 0.05, M.dark, 0, 0.62, 0.17); b(0.04, 0.06, 0.06, C.blue, -0.05, 0.75, 0.2); b(0.04, 0.06, 0.06, D.red, 0.05, 0.75, 0.2); mesh(g, cyl(0.15, 0.15, 0.42, 8), D.glass, 0, 1.16, 0); });
  const fridge = (o, x, z, ry, glass) => o(x, z, ry, [0.9, 0.75, 1.95], (b) => { b(0.9, 1.95, 0.7, C.enamel); if (glass) { b(0.78, 1.55, 0.03, D.glass, 0, 0.28, 0.35); for (let i = 0; i < 4; i++) { b(0.74, 0.02, 0.05, C.steel, 0, 0.4 + i * 0.36, 0.38); if (r() < 0.8) b(0.6 * rr(0.6, 1), 0.2, 0.03, r() < 0.5 ? cans : C.rot, rr(-0.08, 0.08), 0.42 + i * 0.36, 0.38); } b(0.03, 0.6, 0.05, C.steel, 0.4, 0.9, 0.4); } else { b(0.86, 0.02, 0.02, M.dark, 0, 1.3, 0.355); b(0.03, 0.4, 0.05, C.steel, -0.36, 0.8, 0.38); b(0.03, 0.25, 0.05, C.steel, -0.36, 1.4, 0.38); } });
  const stove = (o, x, z, ry, hood) => o(x, z, ry, [0.95, 0.8, 0.95], (b, g) => { b(0.95, 0.9, 0.75, C.steel); b(0.7, 0.42, 0.02, M.dark, 0, 0.2, 0.38); b(0.7, 0.03, 0.05, C.enamel, 0, 0.67, 0.4); for (let i = 0; i < 4; i++) mesh(g, cyl(0.035, 0.035, 0.04, 6), D.red, -0.3 + i * 0.2, 0.8, 0.39, PI / 2); for (const s of [-1, 1]) for (const t of [-1, 1]) { mesh(g, cyl(0.14, 0.14, 0.02, 8), M.dark, s * 0.22, 0.91, t * 0.17); mesh(g, new THREE.TorusGeometry(0.11, 0.012, 3, 8), M.rust, s * 0.22, 0.93, t * 0.17, PI / 2); } if (r() < 0.6) mesh(g, cyl(0.16, 0.14, 0.2, 8), M.rust, -0.22, 1.03, 0.17); if (hood) { b(1.0, 0.12, 0.85, C.steel, 0, 1.95, 0.02); b(0.8, 0.22, 0.6, C.steel, 0, 2.07, -0.05); b(0.45, 0.95, 0.35, C.steel, 0, 2.28, -0.15); b(0.8, 0.02, 0.6, M.dark, 0, 1.94, 0.02); } });
  const sink = (o, x, z, ry, w) => o(x, z, ry, [w, 0.6, 0.9], (b) => { b(w, 0.08, 0.6, C.steel, 0, 0.82, 0); b(w - 0.3, 0.02, 0.4, M.dark, 0, 0.895, 0.02); for (const s of [-1, 1]) b(0.06, 0.82, 0.5, M.metal, s * (w / 2 - 0.06)); b(0.04, 0.28, 0.04, M.metal, 0, 0.9, -0.24); b(0.04, 0.04, 0.2, M.metal, 0, 1.16, -0.16); b(w, 0.35, 0.03, C.steel, 0, 0.9, -0.29); });
  const sofa = (o, x, z, ry) => o(x, z, ry, [2.0, 0.9, 0.5], (b) => { const m = D.plast; b(2.0, 0.42, 0.85, m, 0, 0.05, 0); b(2.0, 0.5, 0.22, m, 0, 0.42, 0.33, -0.12); for (const s of [-1, 1]) b(0.2, 0.62, 0.85, m, s * 0.92, 0.05, 0); for (const s of [-1, 1]) b(0.78, 0.12, 0.6, D.plast2, s * 0.4, 0.45, -0.08, 0, rr(-0.05, 0.05)); });
  const stool = (o, x, z, m, h) => o(x, z, 0, [0.34, 0.34, h || 0.45], (b, g) => { mesh(g, cyl(0.18, 0.18, 0.05, 8), m || D.plast, 0, (h || 0.45) - 0.02, 0); mesh(g, cyl(0.03, 0.03, h || 0.45, 5), M.metal, 0, (h || 0.45) / 2, 0); mesh(g, cyl(0.16, 0.18, 0.03, 8), M.metal, 0, 0.015, 0); });
  const board = (o, x, z, ry, y, w, h) => o(x, z, ry, null, (b, g) => { b(w + 0.08, h + 0.08, 0.03, M.wood, 0, y - 0.04, 0); mesh(g, new THREE.PlaneGeometry(w, h), C.cork, 0, y + h / 2, 0.02); });
  const oldPhone = (b, x, y, z) => { b(0.22, 0.08, 0.2, D.oBlack, x, y, z); b(0.26, 0.05, 0.07, D.oBlack, x, y + 0.09, z); };
  const dead = (b, x, y, z) => { b(0.05, 0.4, 0.05, M.metal, x, y, z); b(0.22, 0.1, 0.16, C.felt, x, y + 0.36, z + 0.05, 0.3); };
  // Botiquín de pared y otros muebles que se registran. pool: qué puede traer
  function stash(x, z, id, name, pool) { G.inter.push({ type: 'stash', x, z, id, name, pool }); }
  function firstAid(o, k, x, z, ry, id) {
    o(x, z, ry, [0.7, 0.3, 1.9, 'see'], (b) => { b(0.7, 0.8, 0.25, D.white, 0, 1.05, 0); b(0.66, 0.02, 0.02, M.dark, 0, 1.45, 0.13); b(0.36, 0.1, 0.02, D.red, 0, 1.42, 0.14); b(0.1, 0.36, 0.02, D.red, 0, 1.29, 0.14); });
    k.sign(x, z, 2.2, 1.2, 0.3, ry, ['PRIMEROS AUXILIOS'], '#7a1810', '#f0e0c0');
    stash(k.x(x) + Math.sin(ry) * 0.6, k.z(z) + Math.cos(ry) * 0.6, id, 'el botiquín de pared', [['botiquin', 1, 0.5], ['vendas', 1, 1]]);
  }
  // Lámpara de tubo. on: 0 fundida, 1 fija, 2 parpadea
  function tube(x, z, on, o) {
    o = o || {}; const lit = on > 0, b = new THREE.Mesh(G.boxGeo(o.v ? 0.12 : 1.3, 0.06, o.v ? 1.3 : 0.12), lit ? G.fogMat(M.bulb.clone()) : D.white), y = 3.02 + G.floorY(x, z) * 0;
    b.position.set(x, y, z); if (o.fall) { b.rotation.z = 0.5; b.position.y -= 0.35; } G.ceil.add(b);
    G.box(x, z, o.v ? 0.24 : 1.4, o.v ? 1.4 : 0.24, 0.08, M.metal, { y0: 3.08, col: false, ceil: true });
    if (lit) G.lampAt({ x, z, y: 2.7, b, base: o.i || 0.55, hex: 0xe6ecd0, on: 0xf4f4dc, flick: on === 2 });
  }
  // Cámara de seguridad: el modelo y la vista que se usa en el CCTV
  G.CAMS = [];
  function cam(n, px, py, y, yaw, pitch) { const x = X(px), z = Z(py); G.CAMS.push({ n, x, y, z, yaw, pitch }); const g = new THREE.Group(); g.position.set(x, y + 0.12, z); g.rotation.set(0, yaw, 0); const a = new THREE.Mesh(G.boxGeo(0.14, 0.14, 0.32), D.white), b = new THREE.Mesh(G.boxGeo(0.05, 0.25, 0.05), M.metal), c = new THREE.Mesh(G.boxGeo(0.03, 0.03, 0.02), C.redL); a.position.z = 0.2; a.rotation.x = pitch; b.position.set(0, 0.15, 0.3); c.position.set(0.04, 0.08, 0.04); g.add(a, b, c); G.statics.push(g); }

  // ---------- Revisión: banda con rayos X y arco detector ----------
  const arch = (o, x, z, ry) => {
    const g = o(x, z, ry, null, (b, g) => {
      for (const s of [-1, 1]) { b(0.2, 2.2, 0.62, D.plast2, s * 0.68); b(0.21, 0.35, 0.64, C.hazard, s * 0.68, 0.02, 0); b(0.03, 1.5, 0.05, C.redL, s * 0.57, 0.5, 0.2); b(0.03, 1.5, 0.05, M.dark, s * 0.57, 0.5, 0.05); b(0.05, 1.3, 0.3, M.metal, s * 0.79, 0.5, 0); }
      b(1.56, 0.26, 0.62, D.plast2, 0, 2.2, 0); b(0.7, 0.16, 0.02, M.dark, 0, 2.25, 0.32); b(0.3, 0.1, 0.03, M.screen, -0.12, 2.28, 0.32); b(0.09, 0.09, 0.03, C.redL, 0.2, 2.29, 0.33); b(0.3, 0.12, 0.12, C.redL, 0, 2.46, 0); b(1.2, 0.02, 0.9, C.rubber, 0, 0.02, 0);
    });
    const c = Math.abs(Math.cos(ry || 0)) > 0.5, p = g.position; for (const s of [-1, 1]) { const ax = p.x + (c ? s * 0.68 : 0), az = p.z + (c ? 0 : s * 0.68), hx = c ? 0.1 : 0.31, hz = c ? 0.31 : 0.1; G.addCol(ax - hx, az - hz, ax + hx, az + hz, 0, 2.4, 'see'); }
  };
  const xray = (o, x, z, ry, L) => o(x, z, ry, [1.0, L, 0.9], (b, g) => {
    b(0.8, 0.05, L, C.belt, 0, 0.78, 0); b(0.92, 0.16, L, C.steel, 0, 0.62, 0); for (const s of [-1, 1]) { b(0.05, 0.08, L, C.steel, s * 0.45, 0.78, 0); b(0.03, 0.08, L, C.hazard, s * 0.475, 0.64, 0); mesh(g, cyl(0.07, 0.07, 0.8, 8), M.metal, 0, 0.75, s * (L / 2), 0, 0, PI / 2); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b(0.08, 0.62, 0.08, M.metal, s * 0.4, 0, -L / 2 + 0.25 + (i * (L - 0.5)) / 3);
    // túnel
    b(1.12, 0.62, 1.5, D.plast2, 0, 0, 0); b(1.12, 0.55, 1.5, D.plast2, 0, 1.35, 0); for (const s of [-1, 1]) { b(0.12, 0.6, 1.5, D.plast2, s * 0.5, 0.78, 0); b(0.88, 0.57, 0.02, M.dark, 0, 0.8, s * 0.7); for (let i = 0; i < 6; i++) b(0.12, rr(0.38, 0.54), 0.02, C.rubber, -0.34 + i * 0.137, 0.84, s * 0.745, s * rr(0, 0.15)); b(1.13, 0.1, 0.03, C.hazard, 0, 1.38, s * 0.755); b(0.12, 0.12, 0.12, C.redL, s * 0.42, 1.9, s * 0.6); }
    b(0.6, 0.02, 0.5, D.key, 0, 1.9, 0); b(0.5, 0.35, 0.3, D.crt, 0, 1.92, -0.2); b(0.4, 0.26, 0.02, M.screen, 0, 1.96, -0.04);
    // tablero lateral
    b(0.35, 0.7, 0.6, C.steel, 0.72, 0.2, 0.2); b(0.36, 0.05, 0.62, D.key, 0.72, 0.9, 0.2, 0, -0.15); for (let i = 0; i < 6; i++) b(0.05, 0.03, 0.05, [C.redL, C.greenL, D.white][i % 3], 0.65 + (i % 2) * 0.12, 0.95, 0.02 + ((i / 2) | 0) * 0.16); mesh(g, cyl(0.06, 0.06, 0.06, 8), D.red, 0.78, 0.98, 0.48);
    // charolas y maletas olvidadas
    for (const [z, k] of [[L / 2 - 0.35, 0], [L / 2 - 0.95, 1], [-L / 2 + 0.5, 2]]) if (Math.abs(z) > 0.95) { if (k === 2) { b(0.5, 0.3, 0.2, M.wood, 0, 0.83, z, 0, 0, 0.3); b(0.14, 0.05, 0.05, M.dark, 0, 1.13, z); } else { b(0.52, 0.03, 0.38, D.crt, 0, 0.83, z); for (const s of [-1, 1]) { b(0.52, 0.08, 0.02, D.crt, 0, 0.83, z + s * 0.19); b(0.02, 0.08, 0.38, D.crt, s * 0.26, 0.83, z); } if (k) b(0.18, 0.05, 0.28, D.oBlack, 0.05, 0.86, z, 0, 0, 0.4); else mesh(g, new THREE.TorusGeometry(0.07, 0.012, 3, 8), C.steel, -0.1, 0.88, z, PI / 2); } }
  });

  // ---------- Bosque y maleza ----------
  function pineTree(x, z, h) {
    const m = r() < 0.6 ? C.pine : C.pine2, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6;
    const t = new THREE.CylinderGeometry(h * 0.012, h * 0.028, h * 0.5, 5, 1, true); mesh(g, t, M.woodOut, 0, h * 0.25, 0);
    const n = 3 + (h > 9 ? 1 : 0); for (let i = 0; i < n; i++) { const R = h * (0.23 - i * 0.045), c = new THREE.ConeGeometry(R, h * 0.36, 6, 1, true); mesh(g, c, m, rr(-0.15, 0.15), h * (0.34 + (i * 0.6) / n), rr(-0.15, 0.15), 0, r() * 3); }
    G.statics.push(g);
  }
  function leafyTree(x, z, h) {
    const g = new THREE.Group(); g.position.set(x, 0, z); mesh(g, new THREE.CylinderGeometry(0.14, 0.26, h * 0.6, 6), M.woodOut, 0, h * 0.3, 0, rr(-0.06, 0.06));
    for (let i = 0; i < 6; i++) { const a = i * 1.05, R = h * rr(0.13, 0.2); mesh(g, new THREE.IcosahedronGeometry(R, 0), i % 2 ? C.pine2 : C.pine, Math.cos(a) * h * 0.17, h * rr(0.55, 0.85), Math.sin(a) * h * 0.17, a, a * 2); }
    for (let i = 0; i < 3; i++) { const b = new THREE.CylinderGeometry(0.04, 0.08, h * 0.35, 4); b.translate(0, h * 0.17, 0); mesh(g, b, M.woodOut, 0, h * 0.45, 0, rr(-0.9, 0.9), 0, rr(-0.9, 0.9)); }
    G.statics.push(g); G.addCol(x - 0.26, z - 0.26, x + 0.26, z + 0.26, 0, h * 0.5);
  }
  // Mata de maleza: hojas de un solo triángulo
  function weeds(cx, cz, rad, n, h, skip) {
    for (const m of [C.weed, C.weed2]) {
      const P = [], N = [];
      for (let i = 0; i < n / 2; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (skip && skip(x, z)) continue;
        for (let j = 0; j < 6; j++) { const t = r() * 6.28, H = h * rr(0.5, 1.15), w = 0.035 + r() * 0.03, bx = x + rr(-0.14, 0.14), bz = z + rr(-0.14, 0.14), lx = Math.cos(t + 1.57) * H * 0.35, lz = Math.sin(t + 1.57) * H * 0.35; P.push(bx - Math.cos(t) * w, 0, bz - Math.sin(t) * w, bx + Math.cos(t) * w, 0, bz + Math.sin(t) * w, bx + lx, H, bz + lz); for (let q = 0; q < 3; q++) N.push(0, 1, 0); } }
      if (!P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.statics.push(new THREE.Mesh(g, m));
    }
  }
  G.forest = function (floor) {
    for (const [a, b, c, d] of [[-365, -290, 1528, 130], [-365, 1900, 1528, 2320], [-365, 130, 52, 1900], [1111, 130, 1528, 1900]]) floor(a, b, c, d, M.fGrass, -0.03);
    const B = { x1: X(55), x2: X(1108), z1: Z(133), z2: Z(1897) };
    const out = (d) => { const L = [B.x2 - B.x1 + 2 * d, B.z2 - B.z1 + 2 * d]; let t = r() * 2 * (L[0] + L[1]); for (let i = 0; ; i = (i + 1) % 4) { const l = L[i % 2]; if (t < l) return i === 0 ? [B.x1 - d + t, B.z1 - d] : i === 1 ? [B.x2 + d, B.z1 - d + t] : i === 2 ? [B.x2 + d - t, B.z2 + d] : [B.x1 - d, B.z2 + d - t]; t -= l; } };
    for (let i = 0; i < 230; i++) { const [x, z] = out(rr(2.6, 12)); pineTree(x, z, rr(6.5, 13)); }
    for (let i = 0; i < 190; i++) { const [x, z] = out(rr(12, 32)); pineTree(x, z, rr(8, 15)); }
    // sotobosque: matorrales, troncos caídos y rocas; más denso frente a la reja, que es por donde se ve
    for (let i = 0; i < 70; i++) { const [x, z] = out(rr(1.5, 10)); weeds(x, z, 1.4, 10, 0.8); }
    for (let i = 0; i < 26; i++) { const x = rr(B.x1, B.x2), z = B.z2 + rr(1.2, 9); weeds(x, z, 1.6, 16, 0.9); if (i % 3 === 0) pineTree(x + 1, z + 2, rr(6, 11)); if (i % 5 === 0) G.add(new THREE.CylinderGeometry(0.2, 0.26, rr(3, 5), 6), M.woodOut, x, 0.2, z + 1, { rz: PI / 2, ry: r() * 3 }); if (i % 4 === 0) G.add(new THREE.DodecahedronGeometry(rr(0.4, 0.9), 0), M.rockOut, x - 2, 0.1, z); }
    // camino abandonado frente a los portones
    floor(497, 1897, 577, 2320, M.fDirt, 0.0); floor(830, 1897, 910, 2320, M.fAsph, 0.0);
  };

  // ---------- Casetas de vigilancia: se puede entrar ----------
  G.indoor = [];
  function winWall(x1, z1, x2, z2, h, m) { const hz = Math.abs(z1 - z2) < 0.01, L = hz ? x2 - x1 : z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, w = hz ? L : 0.2, d = hz ? 0.2 : L; for (const [y, t] of [[0, 1.0], [2.1, h - 2.1]]) { const b = G.box(cx, cz, w, d, t, m, { y0: y, col: false }); if (m.userData.paint) G.paintUV(b, h); } G.box(cx, cz, hz ? L : 0.03, hz ? 0.03 : L, 1.1, C.glassT, { y0: 1.0, col: false }); G.box(cx, cz, hz ? L : 0.3, hz ? 0.3 : L, 0.06, M.metalOut, { y0: 0.98, col: false }); for (const t of [-0.5, 0, 0.5]) G.box(cx + (hz ? t * (L - 0.06) : 0), cz + (hz ? 0 : t * (L - 0.06)), 0.06, 0.06, 1.1, M.metalOut, { y0: 1.0, col: false }); G.addCol(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 0, h, 'see'); }
  // p: rectángulo en px. east: la puerta queda del lado este (si no, del oeste)
  function caseta(p, east, name) {
    const [a, b, c, d] = p, x1 = X(a), z1 = Z(b), x2 = X(c), z2 = Z(d), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, o = { h: 2.6, t: 0.2, m: M.paintOut, ruin: false }, W = G.partW, f = east ? 1 : -1, dx = east ? x2 : x1, ox = east ? x1 : x2;
    W.wallH(a, c, d, [], o); W.wallV(east ? a : c, b, d, [], o); winWall(x1, z1, x2, z1, 2.6, M.paintOut);
    W.wallV(east ? c : a, b + 28, d, [[b + 40, 15]], o); winWall(dx, z1, dx, Z(b + 28), 2.6, M.paintOut);
    G.box(cx, cz, x2 - x1 + 0.7, z2 - z1 + 0.7, 0.18, M.rustOut, { y0: 2.6, col: false, ceil: true }); G.box(cx, cz, x2 - x1, z2 - z1, 0.04, M.fConcOut, { y0: 0, col: false });
    G.indoor.push([x1 - 0.2, z1 - 0.2, x2 + 0.2, z2 + 0.2]);
    ob(dx + f * 0.55, Z(b + 40) - 0.62, 0, null, (bx) => { bx(1.1, 2.1, 0.06, M.woodOut); bx(0.1, 0.05, 0.1, M.metalOut, f * 0.45, 1.0, 0.05); }); // puerta abierta hacia afuera
    G.addCol(Math.min(dx, dx + f * 1.1), Z(b + 40) - 0.68, Math.max(dx, dx + f * 1.1), Z(b + 40) - 0.56, 0, 2.1);
    // adentro: escritorio bajo la ventana, tablero de llaves, catre, archivero y monitores
    ob(cx, z1 + 0.62, 0, [2.6, 0.7, 0.78], (q, g) => { q(2.6, 0.06, 0.7, M.wood, 0, 0.72, 0); legs(q, 2.6, 0.7, 0.72, M.metal); oldPhone(q, 0.95, 0.78, 0); mug(g, 0.6, 0.78, 0.15); q(0.3, 0.02, 0.4, D.white, 0.35, 0.78, 0.05, 0, 0, 0.3); dead(q, -1.1, 0.78, -0.1); });
    K.computer(G.toPX(cx - 0.45), G.toPY(z1 + 0.55), 0.78, 0, east); K.chair(G.toPX(cx - 0.4), G.toPY(z1 + 1.5), 0.2, D.plast2);
    ob(ox + f * 0.62, z2 - 1.25, 0, [0.9, 2.0, 0.45], (q) => { q(0.9, 0.3, 2.0, M.metal, 0, 0.1, 0); q(0.85, 0.14, 1.95, C.sheet, 0, 0.4, 0); q(0.6, 0.1, 0.35, D.white, 0, 0.54, -0.75); q(0.9, 0.06, 1.1, D.leaf, 0, 0.53, 0.4, 0, 0, 0.06); });
    K.cabinet(G.toPX(cx + f * 0.3), G.toPY(z2 - 0.45), PI); board((x, z, ry, cl, fn) => ob(x, z, ry, cl, fn), ox + f * 0.13, z1 + 1.6, f * PI / 2, 1.2, 1.3, 0.8);
    ob(cx + f * 1.3, z2 - 0.13, PI, null, (q) => { q(0.9, 0.6, 0.04, M.wood, 0, 1.3, 0); for (let i = 0; i < 10; i++) q(0.04, 0.12, 0.03, i % 3 ? C.steel : D.red, -0.36 + (i % 5) * 0.18, 1.4 + ((i / 5) | 0) * 0.25, 0.04); });
    G.lampAt({ x: cx, z: cz, y: 2.2, b: (() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 4), G.fogMat(M.bulb.clone())); m.position.set(cx, 2.4, cz); G.scene.add(m); return m; })(), base: 0.7, flick: true });
    K.sign(G.toPX(dx + f * 0.13), G.toPY(z1 + 1.1), 2.32, 1.5, 0.3, f * PI / 2, [name], '#2f4636', '#d8ccaa', { out: true });
  }
  G.parking = function (car) {
    for (const px of [593, 650, 708]) for (const py of [1730, 1850]) K.paint(px, py, 0.08, 5.6);
    for (const px of [768, 824, 880, 936, 992, 1048]) for (const py of [1684, 1764]) K.paint(px, py, 0.08, 5.4);
    for (const px of [1010, 1060]) K.paint(px, 1850, 0.08, 5.6);
    for (const [px, py, b] of [[623, 1730, 0], [679, 1730, 1], [679, 1850, 0], [735, 1850, 1], [796, 1850, 0], [796, 1684, 1], [852, 1684, 0], [908, 1684, 0], [964, 1684, 1], [1020, 1684, 0], [796, 1764, 0], [852, 1764, 0], [908, 1764, 1], [1036, 1852, 0]]) car(X(px), Z(py), b);
    caseta([414, 1832, 488, 1890], true, 'CASETA 1'); caseta([920, 1832, 994, 1890], false, 'CASETA 2');
  };

  // ---------- Auditorio: gradas en medio círculo que bajan hacia el escenario ----------
  const AU = (() => { const q = G.ROOMS.find((o) => o.id === 'aud'); return { q, cx: (q.x1 + q.x2) / 2, cz: q.z1 + 3.6, R: 5.5, W: 1.55, N: 6, H: 0.32 }; })();
  const tier = (d) => (d < AU.R ? -AU.N * AU.H : d >= AU.R + AU.W * (AU.N - 1) ? 0 : -(AU.N - 1 - Math.floor((d - AU.R) / AU.W)) * AU.H);
  G.floorY = (x, z) => (x < AU.q.x1 || x > AU.q.x2 || z < AU.q.z1 || z > AU.q.z2 ? 0 : tier(Math.hypot(x - AU.cx, Math.max(0, z - AU.cz))));
  function auditorio() {
    const { q, cx, cz, R, W, N, H } = AU, zt = q.z1 - cz, S = 40; // zt: distancia (negativa) del centro al muro norte
    const arc = (rad, rev) => { const p = [[-rad, zt]]; for (let i = 0; i <= S; i++) { const a = PI - (i / S) * PI; p.push([Math.cos(a) * rad, Math.sin(a) * rad]); } p.push([rad, zt]); return rev ? p.reverse() : p; };
    const plate = (pts, y, m) => { const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, -b))), g = new THREE.ShapeGeometry(s); g.rotateX(-PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); G.add(g, m, cx, y, cz); };
    plate(arc(R), -N * H, M.fWood);
    const RR = Array.from({ length: N }, (_, k) => R + W * k); // orillas de cada escalón
    for (let k = 0; k < N - 1; k++) plate([...arc(RR[k + 1]), ...arc(RR[k], true)], -(N - 1 - k) * H, k % 2 ? M.fConc : M.fWood);
    const L = RR[N - 1]; plate([[q.x1 - cx, zt], [q.x1 - cx, q.z2 - cz], [q.x2 - cx, q.z2 - cz], [q.x2 - cx, zt], ...arc(L, true)], 0.01, M.fWood);
    // contrahuellas, con filo amarillo para verlas en lo oscuro
    RR.forEach((rad, k) => { const y0 = -(N - k) * H, P = arc(rad), v = [], n = [], u = [], v2 = []; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1], l = Math.hypot(c - a, d - b) || 1, nx = (d - b) / l, nz = -(c - a) / l; const f = (y1, y2, A) => A.push(a, y1, b, c, y1, d, c, y2, d, a, y1, b, c, y2, d, a, y2, b); f(y0, y0 + H, v); f(y0 + H - 0.05, y0 + H + 0.004, v2); for (let j = 0; j < 6; j++) { n.push(-nx, 0, -nz); u.push(((i * 0.4) + (j % 2) * 0.4) / 2, j === 2 || j > 3 ? H / 2 : 0); } }
      for (const [A, m, o] of [[v, M.wood, 0], [v2, C.hazard, 0.012]]) { const g = new THREE.BufferGeometry(), B = A.map((t, i) => (i % 3 === 1 || !o ? t : t * (1 - o / rad))); g.setAttribute('position', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.add(g, m, cx, 0, cz); } });
    const sk = G.box(cx, q.z1 + 0.22, L * 2, 0.1, N * H, M.wood, { y0: -N * H, col: false }); void sk; // zócalo bajo el muro norte
    // Butacas: siguen el arco y miran al centro. Tres pasillos y las dos orillas quedan libres
    const seat = (x, z, y, ry) => { const g = new THREE.Group(), down = r() < 0.25; g.position.set(x, y, z); g.rotation.y = ry; const b = (w, h, d, m, ox, oy, oz, rx) => { const me = new THREE.Mesh(G.boxGeo(w, h, d, 1), m); me.position.set(ox, oy + h / 2, oz); me.rotation.x = rx || 0; g.add(me); };
      if (r() < 0.05) g.rotation.x = 0.5; const m = r() < 0.12 ? M.rust : D.red; if (down) b(0.44, 0.09, 0.42, m, 0, 0.42, 0); else b(0.44, 0.42, 0.09, m, 0, 0.4, 0.14, 0.12); b(0.46, 0.52, 0.09, m, 0, 0.45, 0.22, 0.16); b(0.36, 0.1, 0.02, M.wood, 0, 0.84, 0.21, 0.16); for (const s of [-1, 1]) { b(0.05, 0.62, 0.36, M.metal, s * 0.27, 0, 0.06); b(0.07, 0.04, 0.4, M.wood, s * 0.27, 0.62, 0.02); } b(0.12, 0.42, 0.1, M.metal, 0, 0, 0.18); G.statics.push(g); };
    for (let k = 0; k < N - 1; k++) { const rad = RR[k] + 1.12, y = -(N - 1 - k) * H, n = Math.floor((rad * PI) / 0.62), da = PI / n;
      for (let i = 0; i < n; i++) { const a = (i + 0.5) * da, s = a * rad; if (s < 1.1 || PI * rad - s < 1.1 || [PI / 2, PI * 0.25, PI * 0.75].some((t) => Math.abs(a - t) * rad < 1.15)) continue; if (r() < 0.07) { if (r() < 0.4) mesh1(cx + Math.cos(a) * rad, y + 0.12, cz + Math.sin(a) * rad); continue; }
        const x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad; seat(x, z, y, PI / 2 - a); G.addCol(x - 0.2, z - 0.2, x + 0.2, z + 0.2, y - 0.4, y + 0.85); } }
    function mesh1(x, y, z) { G.box(x, z, 0.5, 0.4, 0.1, D.red, { y0: y, ry: r() * 3, rz: 0.3, col: false }); }
    // Escenario
    const fy = -N * H, sy = fy + 0.92, z1 = q.z1 + 0.25, z2 = cz + 1.0, sw = 9.6;
    G.box(cx, (z1 + z2) / 2, sw, z2 - z1, 0.92, M.wood, { y0: fy }); G.box(cx, z2 + 0.03, sw + 0.1, 0.06, 0.12, C.hazard, { y0: sy - 0.12, col: false });
    { const g = new THREE.PlaneGeometry(sw, z2 - z1, 5, 3); g.rotateX(-PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.6); G.add(g, M.fWood, cx, sy + 0.012, (z1 + z2) / 2); }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) G.box(cx + s * 3.9, z2 + 0.75 - i * 0.36, 1.2, 0.4, 0.31 * (i + 1), M.wood, { y0: fy });
    for (let i = 0; i < 15; i++) { const x = cx - 5 + i * 0.72; if (i > 4 && i < 10) continue; G.box(x, z1 + 0.35 + (i % 2) * 0.1, 0.7, 0.1, 4.1, M_cur, { y0: sy, col: false, rz: rr(-0.02, 0.02) }); } G.box(cx, z1 + 0.5, 11, 0.12, 0.7, M_cur, { y0: 2.4, col: false });
    G.box(cx, z1 + 0.12, 3.6, 0.05, 2.1, D.white, { y0: sy + 1.0, col: false, rz: 0.04 }); G.box(cx, z1 + 0.15, 3.8, 0.1, 0.1, M.metal, { y0: sy + 3.15, col: false });
    const st = (x, z, ry, fn) => { const g = new THREE.Group(); g.position.set(x, sy, z); g.rotation.y = ry; fn((w, h, d, m, ox, oy, oz, rx, rz) => { const me = new THREE.Mesh(G.boxGeo(w, h, d, 1), m); me.position.set(ox || 0, (oy || 0) + h / 2, oz || 0); me.rotation.set(rx || 0, 0, rz || 0); g.add(me); }, g); G.statics.push(g); };
    st(cx - 2.6, z2 - 1.2, 0.2, (b, g) => { b(0.6, 1.1, 0.45, M.wood); b(0.7, 0.05, 0.55, M.wood, 0, 1.1, 0, 0.2); b(0.03, 0.35, 0.03, C.steel, 0.1, 1.15, 0.1, 0.3); mesh(g, new THREE.SphereGeometry(0.045, 6, 5), M.dark, 0.1, 1.5, 0.2); });
    st(cx + 2.8, z2 - 1.9, -0.5, (b) => { b(1.5, 0.9, 0.55, M.dark, 0, 0.3, 0); b(1.4, 0.05, 0.3, D.white, 0, 0.78, 0.35); b(1.4, 0.02, 0.14, M.dark, 0, 0.82, 0.28); for (const s of [-1, 1]) b(0.1, 0.8, 0.1, M.dark, s * 0.65, 0, 0.35); b(0.7, 0.45, 0.3, D.red, 0, 0, 1.0); });
    for (const [x, d] of [[-0.6, 0.3], [0.4, 2.2], [1.1, 4.4]]) st(cx + x, z2 - 1.4 + (x % 1) * 0.5, d, (b) => { b(0.44, 0.05, 0.44, M.wood, 0, 0.42, 0); b(0.44, 0.46, 0.05, M.wood, 0, 0.5, 0.21); for (const u of [-0.19, 0.19]) for (const v of [-0.19, 0.19]) b(0.04, 0.42, 0.04, M.metal, u, 0, v); });
    for (let i = 0; i < 5; i++) { const x = cx - 4 + i * 2; G.box(x, z2 + 0.8, 0.26, 0.4, 0.3, M.dark, { y0: 2.7, col: false, rx: 0.6 }); } G.box(cx, z2 + 0.8, 10, 0.08, 0.08, M.metal, { y0: 2.98, col: false });
    K.sign(G.toPX(q.x1 + 8.1), G.toPY(q.z2 - 0.2), 2.7, 2.2, 0.4, PI, ['SALIDA'], '#7a1810', '#f0e0c0'); K.sign(G.toPX(q.x1 + 32.7), G.toPY(q.z2 - 0.2), 2.7, 2.2, 0.4, PI, ['SALIDA'], '#7a1810', '#f0e0c0');
    K.sign(G.toPX(cx), G.toPY(q.z2 - 0.2), 1.7, 3.0, 1.0, PI, ['HOY: ASAMBLEA', 'ASISTENCIA OBLIGATORIA'], '#c2ab7e', '#5a140c');
    for (const s of [-1, 1]) { K.seats(G.toPX(cx + s * 19), G.toPY(q.z2 - 3), 0, 4, D.plast2); K.plant(G.toPX(cx + s * 21.8), G.toPY(q.z2 - 0.8), 1.2); K.bin(G.toPX(cx + s * 17.5), G.toPY(q.z2 - 0.6), M.metal); }
    // tapas del auditorio: sillas apiladas, bocina y luces
    for (const s of [-1, 1]) { ob(cx + s * 20.5, q.z1 + 2.2, 0, [1.1, 0.8, 1.6], (b) => { for (let i = 0; i < 7; i++) { b(0.44, 0.05, 0.44, D.plast, -0.28, 0.42 + i * 0.13, 0); b(0.44, 0.4, 0.05, D.plast, -0.28, 0.48 + i * 0.13, 0.2); } b(0.7, 1.5, 0.6, M.dark, 0.35, 0, 0); }); }
    tube(cx - 14, q.z2 - 1.3, 2); tube(cx + 9, q.z2 - 1.3, 1); tube(cx, cz + 4, 2, { i: 0.7 }); tube(cx - 19, q.z1 + 8, 0); tube(cx + 19, q.z1 + 9, 2);
  }
  const M_cur = G.mat(G.T.pink, { color: 0x9a5a50 });

  // ---------- Esclusa: un solo camino en zigzag entre rejas ----------
  function esclusa() {
    room('esc', (o, k) => {
      const zs = [15.8, 10.6, 5.4], fence = (x1, x2, z) => { const n = Math.round((x2 - x1) / 0.26); for (let i = 0; i <= n; i++) G.box(k.x(x1 + (i * (x2 - x1)) / n), k.z(z), 0.05, 0.05, 2.9, M.rust, { col: false }); for (const y of [0.15, 1.4, 2.85]) G.box(k.x((x1 + x2) / 2), k.z(z), x2 - x1, 0.09, 0.09, M.rust, { y0: y, col: false }); for (let i = 0; i <= (x2 - x1) / 3; i++) G.box(k.x(Math.min(x2, x1 + i * 3)), k.z(z), 0.12, 0.12, 3.1, M.metal, { col: false }); G.addCol(k.x(x1), k.z(z) - 0.1, k.x(x2), k.z(z) + 0.1, 0, 3, 'see'); };
      fence(3.2, 20.2, zs[0]); fence(0.3, 8.2, zs[1]); fence(9.8, 17.3, zs[1]); fence(3.2, 13.2, zs[2]); fence(14.7, 20.2, zs[2]); // dos aberturas: reja del medio (x 9) y reja norte (x 14)
      G.box(k.x(9.4), k.z(9.6), 1.5, 0.06, 2.4, M.rust, { y0: 0.02, col: false, rx: 1.5, ry: 0.4 }); G.box(k.x(14.2), k.z(6.6), 1.4, 0.06, 2.3, M.rust, { y0: 0.02, col: false, rx: 1.5, ry: -0.3 });
      // líneas del piso: dos rayas amarillas siguen el recorrido, con flechas
      const P = [[14.1, 20.6], [14.1, 18.4], [1.75, 18.4], [1.75, 13.2], [18.8, 13.2], [18.8, 8.0], [1.75, 8.0], [1.75, 2.7], [5.7, 2.7], [5.7, 0.5]];
      const line = (x1, z1, x2, z2) => K.paint(k.px((x1 + x2) / 2), k.py((z1 + z2) / 2), Math.abs(x2 - x1) + 0.12, Math.abs(z2 - z1) + 0.12, D.yellow);
      const off = (s) => { const q = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], u = (v) => Math.sign(Math.abs(v) < 0.01 ? 0 : v); let n = [0, 0]; if (i > 0) { n[0] += -u(p[1] - a[1]); n[1] += u(p[0] - a[0]); } if (i < P.length - 1) { n[0] += -u(b[1] - p[1]); n[1] += u(b[0] - p[0]); } return [p[0] + G.clamp(n[0], -1, 1) * s, p[1] + G.clamp(n[1], -1, 1) * s]; }); for (let i = 0; i < q.length - 1; i++) line(...q[i], ...q[i + 1]); };
      off(0.85); off(-0.85);
      for (const [x, z, a] of [[9, 18.4, PI], [1.75, 15.8, PI / 2], [9, 13.2, 0], [18.8, 10.6, PI / 2], [10, 8.0, PI], [1.75, 5.4, PI / 2], [4, 2.7, 0], [15, 13.2, 0], [5, 8, PI]]) { K.paint(k.px(x), k.py(z), 1.2, 0.16, D.yellow, a); const c = Math.cos(a), s = Math.sin(a); for (const t of [-1, 1]) K.paint(k.px(x + c * 0.42 + s * 0.17 * t * 1), k.py(z - s * 0.42 + c * 0.17 * t), 0.55, 0.14, D.yellow, a + t * 0.75); }
      // rayas y flechas en las paredes
      for (const [x, w, z, ry] of [[7, 13, 20.92, PI], [13.5, 13, 0.18, 0]]) o(x, z, ry, null, (b) => b(w, 0.14, 0.02, C.hazard, 0, 1.15, 0)); for (const [x, ry] of [[0.27, PI / 2], [20.3, -PI / 2]]) o(x, 10.5, ry, null, (b) => b(19, 0.14, 0.02, C.hazard, 0, 1.15, 0));
      k.sign(9, 20.88, 1.9, 2.4, 0.5, PI, ['PATIO DE RECLUSOS →'], '#8a6a1a', '#1b120b'); k.sign(0.3, 13.5, 1.9, 2.2, 0.5, PI / 2, ['SIGA LA LÍNEA →'], '#8a6a1a', '#1b120b'); k.sign(20.28, 10.5, 1.9, 2.2, 0.5, -PI / 2, ['← SIGA LA LÍNEA'], '#8a6a1a', '#1b120b'); k.sign(5.7, 0.35, 2.75, 1.9, 0.4, 0, ['PATIO'], '#2f4636', '#d8ccaa'); k.sign(16.5, 0.2, 1.9, 2.4, 0.6, 0, ['FORME UNA FILA', 'MANOS ATRÁS'], '#7a1810', '#f0e0c0');
      o(18.6, 18.6, -0.4, [1.4, 0.7, 0.8], (b, g) => { b(1.4, 0.06, 0.7, M.metal, 0, 0.74, 0); legs(b, 1.4, 0.7, 0.74, M.metal); b(0.3, 0.02, 0.4, D.white, 0.2, 0.8, 0); mug(g, -0.4, 0.8, 0.1); }); k.chair(18.4, 19.6, 0.1, D.plast2); k.bin(19.8, 1, M.metal); k.bin(11.5, 20.3, M.metal);
      o(12, 1.0, 0, [3, 0.45, 0.45], (b) => { b(3, 0.06, 0.4, M.wood, 0, 0.4, 0); for (const s of [-1, 1]) b(0.08, 0.4, 0.35, M.metal, s * 1.3); }); clothes(o, 13, 3.6, 3, 1); tube(k.x(5), k.z(18), 2); tube(k.x(14), k.z(8), 1); tube(k.x(8), k.z(3), 0);
    });
  }
  // ---------- Taller: carpintería con 10 estaciones ----------
  function taller() {
    room('tal', (o, k) => {
      for (let i = 0; i < 10; i++) { const x = 2.4 + (i % 5) * 3.75, z = i < 5 ? 5.6 : 11.6, w = 2.1; o(x, z, 0, [w, 0.95, 0.95], (b, g) => {
        b(w, 0.1, 0.9, M.wood, 0, 0.82, 0); legs(b, w, 0.9, 0.82, M.wood); b(w - 0.2, 0.05, 0.7, M.wood, 0, 0.25, 0); b(0.3, 0.16, 0.2, M.metal, -w / 2 + 0.15, 0.92, 0.4); mesh(g, cyl(0.015, 0.015, 0.36, 4), C.steel, -w / 2 + 0.15, 1.0, 0.56, 0, 0, PI / 2);
        b(rr(0.9, 1.4), 0.05, 0.16, C.bread, 0.1, 0.92, rr(-0.2, 0.1), 0, 0, rr(-0.2, 0.2)); b(0.42, 0.02, 0.12, C.steel, 0.5, 0.93, 0.28, 0, 0, 0.5); b(0.12, 0.1, 0.05, M.wood, 0.72, 0.92, 0.18, 0, 0, 0.5); b(0.05, 0.05, 0.32, M.wood, -0.3, 0.92, 0.26, 0, 0, 1); b(0.1, 0.08, 0.06, M.dark, -0.18, 0.92, 0.34, 0, 0, 1);
        if (i % 2) { b(0.42, 0.22, 0.24, D.red, 0.75, 0.92, -0.25); b(0.3, 0.04, 0.04, M.metal, 0.75, 1.17, -0.25); } else { b(0.42, 0.22, 0.24, C.blue, -0.35, 0.3, 0); b(0.3, 0.04, 0.04, M.metal, -0.35, 0.55, 0); } for (let j = 0; j < 4; j++) b(0.06, 0.02, 0.09, C.sack, rr(-0.8, 0.8), 0.92, rr(-0.35, 0.35), 0, 0, r() * 3); });
        stool(o, x + rr(-0.3, 0.3), z + 1.0, M.wood, 0.5); k.sign(x, z - 0.55, 0.62, 0.36, 0.3, 0, [String(i + 1)], '#8a6a1a', '#1b120b'); }
      const planks = (x, z, ry, n) => o(x, z, ry, [3.0, 0.9, n * 0.16 + 0.1], (b) => { for (const s of [-1, 1]) b(0.1, 0.1, 0.9, M.wood, s * 1.1); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) b(3.0 + rr(-0.3, 0.1), 0.12, 0.26, j % 2 ? C.bread : M.wood, rr(-0.08, 0.08), 0.1 + i * 0.16, -0.3 + j * 0.3); });
      planks(2.2, 1.0, 0, 6); planks(5.6, 0.95, 0, 4); planks(19.3, 6, PI / 2, 6); planks(19.3, 10, PI / 2, 3); planks(0.95, 15.6, PI / 2, 5); planks(17.6, 20.2, 0, 4);
      o(9.7, 17.2, 0, [1.6, 1.1, 0.95], (b, g) => { b(1.6, 0.06, 1.1, C.steel, 0, 0.88, 0); b(1.2, 0.88, 0.8, D.leaf); mesh(g, cyl(0.28, 0.28, 0.02, 14), M.rust, 0, 0.98, 0, 0, 0, PI / 2); b(0.04, 0.1, 1.1, M.metal, 0.45, 0.94, 0); }); // sierra de mesa
      o(4.2, 17.4, 0.3, [1.7, 0.5, 1.1], (b, g) => { b(1.7, 0.8, 0.45, D.leaf); b(0.35, 0.35, 0.4, M.metal, -0.65, 0.8, 0); b(0.25, 0.28, 0.35, M.metal, 0.65, 0.8, 0); mesh(g, cyl(0.06, 0.07, 1.0, 7), C.bread, 0, 0.98, 0, 0, 0, PI / 2); }); // torno
      shelf(o, 0.5, 9.2, PI / 2, 2.2, 1.9, cans, M.metal); shelf(o, 12.5, 0.45, 0, 2.4, 1.9, cans, M.metal);
      o(16.6, 0.3, 0, null, (b) => { b(4.2, 1.2, 0.05, M.wood, 0, 1.1, 0); for (let i = 0; i < 14; i++) { const x = -1.9 + i * 0.29; if (i % 3 === 0) { b(0.32, 0.12, 0.02, C.steel, x, 1.5, 0.05, 0, 1.2); b(0.1, 0.12, 0.05, M.wood, x - 0.08, 1.75, 0.05); } else { b(0.04, rr(0.3, 0.5), 0.04, i % 2 ? M.metal : M.wood, x, 1.4, 0.05); b(0.13, 0.07, 0.06, M.metal, x, 1.78, 0.05); } } });
      for (const [x, z] of [[7.8, 9], [14, 14], [3, 13.6], [16.5, 16.5]]) o(x, z, r() * 6, [0.5, 0.35, 0.3], (b) => { b(0.5, 0.24, 0.26, D.red); b(0.36, 0.04, 0.04, M.metal, 0, 0.28, 0); b(0.3, 0.03, 0.06, C.steel, 0.4, 0.01, 0.2, 0, 0, 0.6); });
      for (let i = 0; i < 46; i++) o(rr(1, 19), rr(3, 18), r() * 6, null, (b) => b(rr(0.06, 0.4), 0.02, rr(0.04, 0.1), r() < 0.5 ? C.sack : C.bread, 0, 0.02, 0));
      k.workbench(9.6, 0.7, 0, 0, 1); k.sign(9.6, 0.35, 2.05, 1.5, 0.35, 0, ['MESA DE TRABAJO'], '#8a6a1a', '#1b120b'); k.sign(6.6, 20.85, 2.7, 1.9, 0.4, PI, ['SALIDA'], '#7a1810', '#f0e0c0'); k.sign(0.32, 6, 1.8, 1.6, 0.8, PI / 2, ['CARPINTERÍA', 'CUENTE SUS', 'HERRAMIENTAS'], '#c2ab7e', '#5a140c');
      k.bin(1, 19.8, M.metal); boxes(o, 11.5, 20.1, 3); tube(k.x(5), k.z(8), 2); tube(k.x(13.5), k.z(8), 1); tube(k.x(10), k.z(15), 0, { fall: 1 });
    });
  }
  Object.assign(G, { _rooms: { C, room, ob, wallH, wallV, legs, table, shelf, flatBooks, clothes, boxes, mug, rotten, waterM, fridge, stove, sink, sofa, stool, board, oldPhone, dead, stash, firstAid, tube, cam, arch, xray, leafyTree, pineTree, weeds, winWall, books, cans, meds, M_pink, M_cur, dipT, r, rr, pick, auditorio, esclusa, taller } });
})();
