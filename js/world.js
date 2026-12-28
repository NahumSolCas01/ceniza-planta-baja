'use strict';
// Planta baja de la penitenciaría (plano nuevo, nivel 0), en ruinas. Coordenadas del plano (px) convertidas a metros (12 px = 1 m).
(function () {
  const { X, Z } = G, M = G.M;
  const R = G.rng(2027);
  const rr = (a, b) => a + R() * (b - a);

  // ---------- Cuartos ----------
  const ROOMS = [
    ['esc', 'Esclusa al patio', 62, 472, 308, 579], ['aud', 'Auditorio', 308, 472, 858, 579], ['tal', 'Taller ocupacional', 858, 472, 1101, 579],
    ['lav', 'Lavandería', 62, 579, 198, 745], ['ofi', 'Oficinas administrativas', 62, 745, 198, 965],
    ['subL', 'Escaleras a planta alta', 62, 965, 198, 1020], ['elvL', 'Elevador', 62, 1020, 198, 1075], ['bajL', 'Escaleras a sótano', 62, 1075, 198, 1130],
    ['bh', 'Baño hombres', 62, 1130, 198, 1295], ['dir', 'Dirección', 62, 1295, 198, 1515],
    ['alm', 'Almacén', 965, 579, 1101, 745], ['gua', 'Sala de guardias', 965, 745, 1101, 965],
    ['subR', 'Escaleras a planta alta', 965, 965, 1101, 1020], ['elvR', 'Elevador', 965, 1020, 1101, 1075], ['bajR', 'Escaleras a sótano', 965, 1075, 1101, 1130],
    ['bm', 'Baño mujeres', 965, 1130, 1101, 1295], ['cctv', 'Centro de control CCTV', 965, 1295, 1101, 1515],
    ['com', 'Comedor', 252, 635, 583, 800], ['coc', 'Cocina', 583, 635, 913, 800],
    ['enf', 'Enfermería', 252, 800, 418, 1020], ['pat', 'Patio interior', 418, 800, 748, 1185, 1], ['bib', 'Biblioteca', 748, 800, 913, 1020],
    ['cas', 'Casilleros', 252, 1020, 418, 1295], ['arm', 'Armamentística', 748, 1020, 913, 1295],
    ['sal', 'Salón principal', 418, 1185, 748, 1460], ['ctl', 'Control y revisión', 198, 1350, 418, 1515], ['vis', 'Sala de visitas', 748, 1350, 965, 1515],
    ['ves', 'Vestíbulo', 418, 1460, 748, 1680],
    ['pas1', 'Pasillo', 198, 579, 965, 635], ['pas2', 'Pasillo', 198, 635, 252, 1350], ['pas3', 'Pasillo', 913, 635, 965, 1350],
    ['pas4', 'Pasillo', 252, 1295, 418, 1350], ['pas5', 'Pasillo', 748, 1295, 913, 1350],
    ['can', 'Cancha de básquetbol', 58, 136, 500, 469, 1], ['pes', 'Zona de pesas', 500, 136, 820, 469, 1], ['pis', 'Pista de caminata', 820, 136, 1105, 469, 1],
    ['pfr', 'Patio frontal', 58, 1515, 580, 1894, 1], ['est', 'Estacionamiento', 580, 1515, 1105, 1894, 1],
  ];
  G.ROOMS = ROOMS.map(([id, name, a, b, c, d, out]) => ({ id, name, px: [a, b, c, d], x1: X(a), z1: Z(b), x2: X(c), z2: Z(d), out: !!out }));
  G.roomAt = function (x, z) {
    for (const r of G.ROOMS) if (x >= r.x1 && x < r.x2 && z >= r.z1 && z < r.z2) return r;
    return null;
  };
  G.BOUNDS = { px: [55, 133, 1108, 1897], x1: X(55) + 0.6, x2: X(1108) - 0.6, z1: Z(133) + 0.6, z2: Z(1897) - 0.5 };
  G.WALLS = []; // para dibujar el mapa del diario
  G.drips = []; // goteras

  // ---------- Muros ----------
  function segs(a, b, gaps) {
    const g = gaps.map(([c, w]) => [c - w / 2, c + w / 2]).sort((p, q) => p[0] - q[0]);
    const out = []; let cur = a;
    for (const [s, e] of g) { if (s > cur) out.push([cur, s]); cur = Math.max(cur, e); }
    if (cur < b) out.push([cur, b]);
    return out;
  }
  // Varillas de acero que salen de un muro roto
  function rebar(x, y, z, k) {
    for (let i = 0; i < k; i++) {
      const L = rr(0.4, 1.2), g = new THREE.CylinderGeometry(0.018, 0.018, L, 3); g.translate(0, L / 2, 0);
      G.add(g, M.rustOut, x + rr(-0.5, 0.5), y - 0.05, z + rr(-0.15, 0.15), { rx: rr(-0.5, 0.5), rz: rr(-0.6, 0.6) });
    }
  }
  // Tramo de muro en metros con remate irregular, boquetes y varillas (ruina)
  function wallSeg(x1, z1, x2, z2, o) {
    const horiz = Math.abs(z1 - z2) < 1e-6, L = horiz ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    if (L < 0.05) return;
    const nCh = Math.max(1, Math.ceil(L / 2.2)), cl = L / nCh;
    const mats = o.ms || [o.m], t = o.t / mats.length;
    for (let i = 0; i < nCh; i++) {
      let h = o.h;
      const ruin = o.ruin && R() < (o.ruinP || 0.38);
      if (ruin) h = Math.max(o.min || 2.05, o.h - rr(0.5, 1.7));
      const c0 = (horiz ? Math.min(x1, x2) : Math.min(z1, z2)) + cl * (i + 0.5);
      const hole = o.ruin && !o.noHole && cl > 1.6 && h > 2.5 && R() < 0.16;
      mats.forEach((m, k) => {
        const off = (k - (mats.length - 1) / 2) * t * (o.flip ? -1 : 1);
        const put = (c, len, hh, y0) => { if (len < 0.02 || hh < 0.02) return; if (horiz) G.box(c, z1 + off, len + 0.01, t, hh, m, { col: false, y0 }); else G.box(x1 + off, c, t, len + 0.01, hh, m, { col: false, y0 }); };
        if (hole) {
          const hw = Math.min(cl - 0.5, rr(0.7, 1.4)), hy0 = rr(0.7, 1.1), hy1 = Math.min(h - 0.3, hy0 + rr(0.8, 1.3));
          const side = (cl - hw) / 2;
          put(c0 - cl / 2 + side / 2, side, h, 0); put(c0 + cl / 2 - side / 2, side, h, 0);
          put(c0, hw, hy0, 0); put(c0, hw, h - hy1, hy1);
        } else put(c0, cl, h, 0);
      });
      if (horiz) G.addCol(c0 - cl / 2, z1 - o.t / 2, c0 + cl / 2, z1 + o.t / 2, 0, h);
      else G.addCol(x1 - o.t / 2, c0 - cl / 2, x1 + o.t / 2, c0 + cl / 2, 0, h);
      if (ruin) {
        if (horiz) rebar(c0, h, z1, 2 + ((R() * 3) | 0)); else rebar(x1, h, c0, 2 + ((R() * 3) | 0));
        if (o.rubble !== false) {
          const side = R() < 0.5 ? -1 : 1;
          if (horiz) debris(c0 + rr(-0.6, 0.6), z1 + side * 0.7, 0.7, 6, o.out ? M.rockOut : M.rock);
          else debris(x1 + side * 0.7, c0 + rr(-0.6, 0.6), 0.7, 6, o.out ? M.rockOut : M.rock);
        }
      }
    }
  }
  function lintel(x, z, w, horiz, o) {
    const y0 = 2.35, h = o.h - y0; if (h <= 0.05) return;
    const m = o.m || o.ms[o.ms.length - 1];
    if (horiz) G.box(x, z, w, o.t, h, m, { y0, col: false }); else G.box(x, z, o.t, w, h, m, { y0, col: false });
  }
  const doors = [];
  const nearDoor = (x, z, r) => doors.some((d) => Math.abs(d.x - x) < r + d.w / 2 && Math.abs(d.z - z) < r + d.w / 2);
  // Rooms where auto-placed rubble must stay low (walkable) so corridors never get sealed
  const lowRubble = (x, z) => { const r = G.roomAt(x, z); return !r || r.id.startsWith('pas') || r.id === 'ves' || r.id === 'sal' || r.id === 'esc'; };
  function wallH(a, b, py, gaps, o) {
    for (const [c, w] of gaps) doors.push({ x: X(c), z: Z(py), w: w / G.PXM });
    G.WALLS.push(['h', a, b, py, gaps, o.peri ? 1 : 0]);
    for (const [s, e] of segs(a, b, gaps)) wallSeg(X(s), Z(py), X(e), Z(py), o);
    if (!o.noLintel) for (const [c, w, nb] of gaps) if (!nb) lintel(X(c), Z(py), w / G.PXM, true, o);
  }
  function wallV(px, a, b, gaps, o) {
    for (const [c, w] of gaps) doors.push({ x: X(px), z: Z(c), w: w / G.PXM });
    G.WALLS.push(['v', px, a, b, gaps, o.peri ? 1 : 0]);
    for (const [s, e] of segs(a, b, gaps)) wallSeg(X(px), Z(s), X(px), Z(e), o);
    if (!o.noLintel) for (const [c, w, nb] of gaps) if (!nb) lintel(X(px), Z(c), w / G.PXM, false, o);
  }
  // Brecha: tramo de muro derrumbado con restos bajos que se pueden saltar
  function breach(px, py, wpx, horiz, m) {
    const x = X(px), z = Z(py), w = wpx / G.PXM;
    if (horiz) G.box(x, z, w, 0.4, 0.7, m); else G.box(x, z, 0.4, 0.7, w, m);
    debris(x + (horiz ? 0 : 0.9), z + (horiz ? 0.9 : 0), 0.8, 7, M.rock);
    debris(x - (horiz ? 0 : 0.9), z - (horiz ? 0.9 : 0), 0.7, 6, M.rock);
    rebar(x, 0.7, z, 3);
  }

  // ---------- Escombros ----------
  const rockGeo = [new THREE.DodecahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 0), new THREE.TetrahedronGeometry(1, 0)];
  function debris(x, z, rad, k, m) {
    for (let i = 0; i < k; i++) {
      const s = rr(0.12, 0.3) * (rad + 0.4);
      G.add(rockGeo[(R() * 3) | 0], m || M.rock, x + rr(-rad, rad), s * 0.35, z + rr(-rad, rad), { ry: rr(0, 6), rx: rr(0, 3), sc: [s, s * 0.6, s * 1.2] });
    }
    if (R() < 0.7) G.box(x + rr(-rad, rad), z + rr(-rad, rad), rr(0.4, 1.1), rr(0.3, 0.7), 0.12, R() < 0.5 ? M.conc : M.brick, { ry: rr(0, 3), rz: rr(-0.3, 0.3), col: false });
  }
  // Montón de escombro con colisión. h: altura (<0.35 se pisa, <1 se salta, >1.6 bloquea)
  function pile(x, z, rad, h, m) {
    const k = Math.round(rad * 9 + h * 6);
    for (let i = 0; i < k; i++) {
      const a = R() * 6.28, d = Math.sqrt(R()) * rad, s = rr(0.15, 0.4) * (0.6 + h * 0.6);
      const y = Math.max(0, (1 - d / rad) * h - s * 0.3);
      G.add(rockGeo[(R() * 3) | 0], m || M.rock, x + Math.cos(a) * d, y, z + Math.sin(a) * d, { ry: rr(0, 6), rx: rr(0, 3), sc: [s * 1.3, s, s] });
    }
    for (let i = 0; i < 2 + h * 2; i++) G.box(x + rr(-rad, rad) * 0.7, z + rr(-rad, rad) * 0.7, rr(0.5, 1.4), rr(0.4, 0.8), 0.14, R() < 0.5 ? M.conc : M.brick, { y0: rr(0, h * 0.6), ry: rr(0, 3), rx: rr(-0.4, 0.4), col: false });
    if (h > 0.5 && R() < 0.5) rebar(x, h * 0.7, z, 3);
    G.addCol(x - rad * 0.7, z - rad * 0.7, x + rad * 0.7, z + rad * 0.7, 0, h);
  }
  // Colisión de una losa inclinada: franjas que siguen la pendiente. Donde queda baja es maciza; donde queda alta se pasa por debajo.
  function tiltCols(cx, cy, cz, w, h, d, rx, rz) {
    const a = rz || rx, alX = !!rz, L = (alX ? w : d) * Math.cos(a) / 2 + (h / 2) * Math.abs(Math.sin(a)), W = (alX ? d : w) / 2, k = Math.tan(a) * (alX ? 1 : -1), n = Math.max(6, Math.ceil(L * 6)), st = (2 * L) / n, half = h / 2 / Math.cos(a) + (Math.abs(k) * st) / 2;
    for (let i = 0; i < n; i++) {
      const t = -L + (i + 0.5) * st, y = cy + t * k; let y0 = y - half; const y1 = y + half; if (y0 > 2.2) continue; if (y0 < 0.95) y0 = 0;
      if (alX) G.addCol(cx + t - st / 2, cz - W, cx + t + st / 2, cz + W, y0, y1); else G.addCol(cx - W, cz + t - st / 2, cx + W, cz + t + st / 2, y0, y1);
    }
  }
  // Viga caída: solo se pasa arrastrándose
  function beam(x, z, len, horiz) {
    const w = horiz ? len : 0.3, d = horiz ? 0.3 : len;
    G.box(x, z, w, d, 0.32, M.wood, { y0: 0.62, rz: horiz ? 0.05 : 0, rx: horiz ? 0 : 0.05, col: false });
    G.addCol(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.58, 2.6, 'see');
    G.box(x + (horiz ? -len / 2 + 0.2 : 0), z + (horiz ? 0 : -len / 2 + 0.2), 0.25, 0.25, 0.62, M.wood, { col: false });
    G.box(x + (horiz ? len / 2 - 0.2 : 0), z + (horiz ? 0 : len / 2 - 0.2), 0.25, 0.25, 0.62, M.wood, { col: false });
    G.box(x, z, horiz ? len : 1.2, horiz ? 1.2 : len, 0.9, M.conc, { y0: 1.5, rx: horiz ? 0.4 : 0, rz: horiz ? 0 : 0.4, col: false });
    G.addCol(x - (horiz ? len / 2 : 0.65), z - (horiz ? 0.65 : len / 2), x + (horiz ? len / 2 : 0.65), z + (horiz ? 0.65 : len / 2), 1.3, 2.8, 'see');
    debris(x, z, 0.6, 5, M.rock);
  }
  // Charco: refleja la linterna
  function puddle(x, z, r, out) {
    const g = new THREE.CircleGeometry(1, 7); g.rotateX(-Math.PI / 2);
    G.add(g, out ? M.puddleOut : M.puddle, x, 0.05, z, { ry: rr(0, 6), sc: [r * rr(0.8, 1.4), 1, r * rr(0.6, 1.1)] });
  }
  // Gotera: gotas que caen del techo sobre un charco
  function drip(x, z) { puddle(x, z, rr(0.6, 1.2)); G.drips.push({ x: x + rr(-0.2, 0.2), z: z + rr(-0.2, 0.2), t: rr(0, 2), y: 3.1, d: null }); }
  // Hojas sueltas y basura en el piso
  function litter(x, z, k) {
    for (let i = 0; i < k; i++) {
      const g = new THREE.PlaneGeometry(rr(0.18, 0.32), rr(0.25, 0.4)); g.rotateX(-Math.PI / 2);
      G.add(g, M.paperF, x + rr(-1.5, 1.5), 0.06, z + rr(-1.5, 1.5), { ry: rr(0, 6) });
    }
  }
  G.slabs = []; G.pile = pile; G.debris = debris; G.doorPts = doors;

  // Atajos por rectángulo en px del plano
  function B(a, b, c, d, h, m, o) { return G.box((X(a) + X(c)) / 2, (Z(b) + Z(d)) / 2, Math.abs(X(c) - X(a)), Math.abs(Z(d) - Z(b)), h, m, o); }
  // Suelo subdividido en losas de ~2 m para que el temblor de vértices no deforme la textura
  function floor(a, b, c, d, m, y) {
    const w = X(c) - X(a), dd = Z(d) - Z(b);
    const g = new THREE.PlaneGeometry(w, dd, Math.max(1, Math.ceil(w / 2)), Math.max(1, Math.ceil(dd / 2))); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 3, (uv.getY(i) * dd) / 3);
    G.add(g, m, (X(a) + X(c)) / 2, y || 0, (Z(b) + Z(d)) / 2);
  }
  function inRect(px, py, r) { return px > r[0] && px < r[2] && py > r[1] && py < r[3]; }

  G.inter = []; // interactuables
  G.lights = [];
  G.lockers = [];

  G.buildWorld = function () {
    G.scene.add(G.world); G.scene.add(G.ceil);
    for (const g of GATES) doors.push({ x: X(g.px), z: Z(g.py), w: g.w / G.PXM });
    // ---- Suelos exteriores ----
    // Cada zona tiene su propio suelo: nada pasa por debajo del vestíbulo ni se encima a la misma altura
    floor(55, 133, 1108, 470, M.fDirt, 0);
    floor(55, 1515, 418, 1897, M.fGrass, 0); floor(748, 1515, 1108, 1897, M.fGrass, 0); floor(418, 1680, 748, 1897, M.fGrass, 0);
    floor(93, 180, 476, 388, M.fCourt, 0.03);
    floor(514, 180, 807, 417, M.fConcOut, 0.03);
    floor(418, 1680, 748, 1700, M.fConcOut, 0.03);
    floor(495, 1700, 580, 1897, M.fConcOut, 0.03);
    floor(580, 1700, 912, 1897, M.fAsph, 0.03);
    // pista de atletismo
    ring(X(955), Z(298), 11, 13.15, 7.4, 9.55, M.fTrack, 0.03);
    // ---- Suelos interiores ----
    for (const r of G.ROOMS) {
      if (r.out && r.id !== 'pat') continue;
      const [a, b, c, d] = r.px;
      if (r.id === 'pat') { floor(a, b, c, d, M.fGrass, 0.01); ring(X(583), Z(1000), 9.3, 5.3, 8.3, 4.3, M.fConcOut, 0.04); continue; }
      if (r.id === 'bajL' || r.id === 'bajR') { const L = r.id === 'bajL'; if (L) floor(170, b, c, d, M.fTile, 0.01); else floor(a, b, 993, d, M.fTile, 0.01); const u = L ? a : 993, v = L ? 170 : c; floor(u, b, v, b + 6, M.fTile, 0.01); floor(u, d - 6, v, d, M.fTile, 0.01); continue; }
      const m = r.id.startsWith('pas') ? M.fConc : r.id === 'aud' || r.id === 'bib' || r.id === 'dir' ? M.fWood : M.fTile;
      floor(a, b, c, d, m, 0.01);
    }

    // ---- Muros del edificio ----
    const outer = { h: 3.4, t: 0.5, ms: [M.brickOut, M.brick], ruin: true, min: 2.1, out: true };
    const outerB = { h: 3.4, t: 0.5, ms: [M.brick, M.brickOut], ruin: true, min: 2.1, out: true };
    const facade = { h: 3.4, t: 0.5, ms: [M.brick, M.brickOut], ruin: true, ruinP: 0.55, min: 1.7, out: true };
    const inner = { h: 3.2, t: 0.3, m: M.brick, ruin: true };
    const innerC = { h: 3.2, t: 0.3, m: M.conc, ruin: true };
    // perímetro del edificio
    wallH(60, 1103, 470, [[130, 40]], outer);
    wallV(60, 470, 1515, [], outer);
    wallV(1103, 470, 1515, [], outerB);
    wallH(60, 418, 1515, [], facade);
    wallH(748, 1103, 1515, [[880, 34, 1]], facade);
    wallV(418, 1515, 1680, [], { ...facade, ms: [M.brickOut, M.brick] });
    wallV(748, 1515, 1680, [], facade);
    wallH(418, 748, 1680, [[528, 60]], facade);
    // fila norte (esclusa, auditorio, taller)
    wallH(60, 1103, 579, [[231, 30], [405, 30], [700, 30], [937, 30], [1030, 30, 1]], innerC);
    wallV(308, 470, 579, [], inner); wallV(858, 470, 579, [], inner);
    // columnas laterales
    for (const py of [745, 965, 1020, 1075, 1130, 1295]) { wallH(60, 198, py, [], inner); wallH(965, 1103, py, [], inner); }
    wallV(198, 579, 1515, [[660, 30], [850, 30], [992, 26], [1047, 26], [1102, 26], [1210, 30], [1320, 28]], innerC);
    wallV(965, 579, 1515, [[660, 30], [850, 30], [992, 26], [1047, 26], [1102, 26], [1210, 30], [1320, 28]], innerC);
    // bloque central
    wallH(252, 913, 635, [[323, 30], [845, 30]], innerC);
    wallV(252, 635, 1295, [[718, 30, 1], [985, 30], [1055, 30]], innerC);
    wallV(913, 635, 1295, [[985, 30]], innerC);
    wallV(583, 635, 800, [[770, 30]], inner);
    wallH(252, 913, 800, [[500, 30]], inner);
    wallH(252, 418, 1020, [], inner); wallH(748, 913, 1020, [], inner);
    wallV(418, 800, 1515, [[1320, 30], [1490, 28]], inner);
    wallV(748, 800, 1515, [[1320, 30]], inner);
    wallH(418, 748, 1185, [[583, 40]], inner);
    wallH(252, 418, 1295, [[331, 30]], innerC); wallH(748, 913, 1295, [[828, 30]], innerC);
    wallH(198, 418, 1350, [[368, 30]], innerC); wallH(748, 965, 1350, [[845, 30]], innerC);
    wallH(418, 748, 1460, [[583, 50]], innerC);
    // Brechas saltables
    breach(880, 1515, 34, true, M.brick);
    breach(252, 718, 30, false, M.conc);
    breach(1030, 579, 30, true, M.conc);
    // Ruinas de la planta alta sobre los muros exteriores (columnas y losas rotas)
    upperRuins();

    // ---- Muro perimetral, reja frontal y torres ----
    const peri = { h: 4.2, t: 0.6, m: M.concOut, ruin: true, ruinP: 0.3, min: 3.3, noLintel: true, noHole: true, peri: true, out: true };
    wallH(55, 1108, 133, [], peri);
    wallV(55, 133, 1897, [], peri);
    wallV(1108, 133, 1897, [], peri);
    fence(55, 1108, 1897, [[537, 80], [870, 80]]);
    gate(X(537), Z(1897), 80 / G.PXM, 'La reja peatonal está soldada desde afuera.');
    gate(X(870), Z(1897), 80 / G.PXM, 'El portón vehicular no se mueve. Está encadenado.');
    for (const [px, py] of [[75, 153], [1088, 153], [75, 1877], [1088, 1877]]) tower(X(px), Z(py));
    for (const [a, b, horiz, p] of [[55, 1108, true, 133], [133, 1897, false, 55], [133, 1897, false, 1108]]) {
      const L = (b - a) / G.PXM, g = new THREE.CylinderGeometry(0.03, 0.03, L, 3);
      if (horiz) { g.rotateZ(Math.PI / 2); G.add(g, M.rustOut, (X(a) + X(b)) / 2, 4.45, Z(p)); G.add(g, M.rustOut, (X(a) + X(b)) / 2, 4.7, Z(p)); }
      else { g.rotateX(Math.PI / 2); G.add(g, M.rustOut, X(p), 4.45, (Z(a) + Z(b)) / 2); G.add(g, M.rustOut, X(p), 4.7, (Z(a) + Z(b)) / 2); }
    }

    // ---- Techo con agujeros y derrumbes ----
    const patR = [418, 800, 748, 1185];
    const roofRects = [[60, 470, 1103, 1515], [418, 1515, 748, 1680]];
    for (const [a, b, c, d] of roofRects) for (let x = X(a); x < X(c) - 0.1; x += 3) for (let z = Z(b); z < Z(d) - 0.1; z += 3) {
      const w = Math.min(3, X(c) - x), dd = Math.min(3, Z(d) - z), cx = x + w / 2, cz = z + dd / 2;
      if (inRect(G.toPX(cx), G.toPY(cz), patR)) continue;
      const rid = (G.roomAt(cx, cz) || {}).id;
      const safe = rid === 'dir' || rid === 'bajL' || rid === 'bajR' || rid === 'subL' || rid === 'subR' || rid === 'elvL' || rid === 'elvR';
      const k = R();
      if (k < 0.12 && !safe) { moonShaft(cx, cz, w, dd); continue; }
      if (k < 0.16 && !safe && !nearDoor(cx, cz, 1.5)) { collapse(cx, cz, w, dd); continue; }
      G.box(cx, cz, w, dd, 0.3, M.conc, { y0: 3.2, col: false, ceil: true });
      if (R() < 0.07 && !safe) drip(cx + rr(-0.8, 0.8), cz + rr(-0.8, 0.8));
    }

    // ---- Exterior: patio de reclusos ----
    hoop(X(110), Z(284), 1); hoop(X(460), Z(284), -1);
    G.box(X(284), Z(284), 0.12, (388 - 180) / G.PXM, 0.03, M.concOut, { col: false, y0: 0.025 });
    B(528, 192, 792, 213, 1.1, M.metalOut); // rack de mancuernas
    for (const px of [563, 660, 757]) { B(px - 10, 245, px + 10, 305, 0.5, M.metalOut); G.box(X(px), Z(258), 2.2, 0.08, 0.08, M.metalOut, { y0: 1.0, col: false }); }
    B(528, 350, 652, 398, 0.25, M.concOut); squat(X(590), Z(374)); pullup(X(728), Z(374));
    B(910, 292, 998, 300, 0.45, M.woodOut);
    for (let i = 0; i < 12; i++) { const a = R() * 6.28; pile(X(955) + Math.cos(a) * rr(3, 8), Z(298) + Math.sin(a) * rr(3, 8), rr(0.4, 1), rr(0.2, 0.8), M.rockOut); }
    for (let i = 0; i < 12; i++) pile(X(rr(90, 1080)), Z(rr(170, 450)), rr(0.5, 1.4), rr(0.2, 1.2), M.rockOut);
    for (let i = 0; i < 8; i++) puddle(X(rr(90, 1080)), Z(rr(170, 450)), rr(0.8, 1.8), true);
    deadTree(X(495), Z(440)); deadTree(X(820), Z(165)); deadTree(X(80), Z(440)); deadTree(X(1080), Z(440));

    // ---- Exterior: frente, patio frontal y estacionamiento ----
    for (const [px, py] of [[108, 1570], [250, 1607], [130, 1670], [1047, 1570], [900, 1607], [1028, 1670], [295, 1718], [405, 1763], [200, 1820], [1000, 1800]]) deadTree(X(px), Z(py));
    B(303, 1772, 352, 1782, 0.45, M.woodOut);
    G.box(X(458), Z(1715), 0.12, 0.12, 7, M.metalOut, { col: true });
    G.box(X(458) + 0.6, Z(1715), 1.1, 0.02, 0.7, M.rustOut, { y0: 5.4, col: false, rz: -0.2 });
    B(437, 1842, 487, 1880, 2.4, M.concOut); B(433, 1838, 491, 1884, 0.15, M.rustOut, { y0: 2.4, col: false });
    B(842, 1828, 884, 1868, 2.4, M.concOut); B(838, 1824, 888, 1872, 0.15, M.rustOut, { y0: 2.4, col: false });
    for (const px of [593, 650, 708, 766, 824, 882]) { G.box(X(px), Z(1730), 0.08, 5.6, 0.02, M.concOut, { col: false, y0: 0.03 }); G.box(X(px), Z(1850), 0.08, 5.6, 0.02, M.concOut, { col: false, y0: 0.03 }); }
    for (const [px, py, burnt] of [[623, 1730, 0], [679, 1730, 1], [796, 1730, 0], [852, 1730, 0], [679, 1850, 0], [796, 1850, 1]]) car(X(px), Z(py), burnt);
    for (let i = 0; i < 14; i++) pile(X(rr(80, 1080)), Z(rr(1540, 1880)), rr(0.4, 1.2), rr(0.2, 0.9), M.rockOut);
    for (let i = 0; i < 10; i++) puddle(X(rr(80, 1080)), Z(rr(1540, 1880)), rr(0.8, 2.0), true);
    // fachada derrumbada: grandes montones al pie de los muros
    for (const [px, py, r, h] of [[150, 1545, 2.2, 1.4], [330, 1540, 1.6, 0.9], [440, 1600, 1.4, 0.8], [770, 1640, 1.5, 0.7], [960, 1545, 2.4, 1.6], [1060, 1550, 1.4, 0.8], [690, 1700, 1.2, 0.4]]) pile(X(px), Z(py), r, h, M.rockOut);
    for (let i = 0; i < 16; i++) debris(X(rr(70, 1090)), Z(rr(1525, 1580)), 0.8, 5, M.rockOut);
    // jaula oxidada en la que llegó el jugador
    cage(X(560), Z(1855));

    // ---- Interior ----
    furnish();

    G.mergeStatics();
    G.buildNav();
    // Dónde cae la lluvia: exteriores y huecos del techo
    { const { NC, OX, OZ, NW, NH } = G.nav, sky = (G.sky = new Uint8Array(NW * NH));
      for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = OX + (i + 0.5) * NC, z = OZ + (j + 0.5) * NC, r = G.roomAt(x, z), bx = G.toPX(x), by = G.toPY(z); if (r ? r.out : !(by > 470 && by < 1515 && bx > 55 && bx < 1108)) sky[j * NW + i] = 1; }
      for (const m of G.moonSpots || []) for (let a = -1; a <= 1; a += 0.5) for (let b = -1; b <= 1; b += 0.5) { const k = G.cell(m.x + a, m.z + b); if (k >= 0) sky[k] = 1; } }
  };

  function ring(cx, cz, rx, rz, ix, iz, m, y) {
    const sh = new THREE.Shape(); sh.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.absellipse(0, 0, ix, iz, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ShapeGeometry(sh, 28); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
    G.add(g, m, cx, y, cz);
  }
  function fence(a, b, py, gaps) {
    G.WALLS.push(['h', a, b, py, gaps, 1]);
    for (const [s, e] of segs(a, b, gaps)) {
      const x1 = X(s), x2 = X(e), z = Z(py);
      for (let x = x1; x <= x2; x += 2.5) G.box(x, z, 0.12, 0.12, 3.2, M.metalOut, { col: false });
      G.box((x1 + x2) / 2, z, x2 - x1, 0.05, 2.8, M.bars, { col: false, y0: 0.2 });
      G.box((x1 + x2) / 2, z, x2 - x1, 0.08, 0.08, M.rustOut, { col: false, y0: 3.0 });
      G.addCol(x1, z - 0.15, x2, z + 0.15, 0, 3.2, 'see');
    }
  }
  function upperRuins() {
    // columnas y vigas de concreto de la planta alta, casi todas caídas
    const edges = [[60, 470, 1103, 470], [60, 1515, 418, 1515], [748, 1515, 1103, 1515], [60, 470, 60, 1515], [1103, 470, 1103, 1515], [418, 1680, 748, 1680]];
    for (const [a, b, c, d] of edges) {
      const horiz = b === d, L = horiz ? (c - a) / G.PXM : (d - b) / G.PXM, n = Math.floor(L / 6);
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const t = i / Math.max(1, n), x = X(a + (c - a) * t), z = Z(b + (d - b) * t);
        if (R() < 0.35) { prev = null; continue; }
        const h = rr(0.6, 3.6);
        G.box(x, z, 0.45, 0.45, h, M.concOut, { y0: 3.4, col: false });
        if (h > 1.2) rebar(x, 3.4 + h, z, 3);
        if (prev && prev.h > 2.6 && h > 2.6 && R() < 0.7) {
          const mx = (prev.x + x) / 2, mz = (prev.z + z) / 2, len = Math.hypot(x - prev.x, z - prev.z);
          G.box(mx, mz, horiz ? len : 0.4, horiz ? 0.4 : len, 0.35, M.concOut, { y0: 3.4 + Math.min(prev.h, h) - 0.4, col: false });
        }
        // losa colgando
        if (R() < 0.3) G.box(x + (horiz ? rr(-1.5, 1.5) : 0.8), z + (horiz ? 0.8 : rr(-1.5, 1.5)), horiz ? rr(2, 4) : 1.6, horiz ? 1.6 : rr(2, 4), 0.22, M.concOut, { y0: 3.3, rx: horiz ? rr(0.2, 0.6) : 0, rz: horiz ? 0 : rr(0.2, 0.6), col: false });
        prev = { x, z, h };
      }
    }
  }

  function gate(x, z, w, msg) {
    for (let i = 0; i <= w * 4; i++) G.box(x - w / 2 + i / 4, z, 0.06, 0.06, 3.6, M.rustOut, { col: false });
    G.box(x, z, w, 0.1, 0.12, M.rustOut, { y0: 1.8, col: false }); G.box(x, z, w, 0.1, 0.12, M.rustOut, { y0: 3.5, col: false });
    G.addCol(x - w / 2, z - 0.15, x + w / 2, z + 0.15, 0, 4, 'see');
    G.inter.push({ type: 'msg', x, z: z - 0.6, text: msg });
  }
  function tower(x, z) {
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) G.box(x + dx * 1.1, z + dz * 1.1, 0.25, 0.25, 6, M.metalOut);
    G.box(x, z, 3, 3, 0.2, M.woodOut, { y0: 6, col: false });
    G.box(x, z, 3, 3, 1.1, M.concOut, { y0: 6.2, col: false });
    G.box(x, z, 3.4, 3.4, 0.2, M.rustOut, { y0: 8.2, col: false, rz: 0.12 });
    G.box(x, z, 2.6, 2.6, 0.08, M.dark, { y0: 7.3, col: false });
  }
  function hoop(x, z, dir) {
    G.box(x, z, 0.15, 0.15, 3.2, M.metalOut);
    G.box(x + dir * 0.5, z, 0.1, 1.6, 1.1, M.woodOut, { y0: 2.7, col: false });
    const t = new THREE.TorusGeometry(0.3, 0.03, 3, 8); t.rotateX(Math.PI / 2);
    G.add(t, M.rustOut, x + dir * 0.85, 3.05, z);
  }
  function squat(x, z) { G.box(x - 0.9, z, 0.1, 0.1, 2.1, M.metalOut); G.box(x + 0.9, z, 0.1, 0.1, 2.1, M.metalOut); G.box(x, z, 2.2, 0.05, 0.05, M.metalOut, { y0: 1.5, col: false }); }
  function pullup(x, z) { G.box(x - 1.2, z, 0.1, 0.1, 2.5, M.metalOut); G.box(x + 1.2, z, 0.1, 0.1, 2.5, M.metalOut); G.box(x, z, 2.4, 0.05, 0.05, M.metalOut, { y0: 2.4, col: false }); }
  function deadTree(x, z, m) {
    m = m || M.woodOut;
    const h = rr(3.5, 6), g = new THREE.CylinderGeometry(0.12, 0.25, h, 5);
    G.add(g, m, x, h / 2, z, { rz: rr(-0.08, 0.08) });
    G.addCol(x - 0.25, z - 0.25, x + 0.25, z + 0.25, 0, h);
    for (let i = 0; i < 5; i++) {
      const L = rr(1, 2.4), b = new THREE.CylinderGeometry(0.03, 0.08, L, 4); b.translate(0, L / 2, 0);
      const me = new THREE.Mesh(b, m); me.position.set(x, rr(h * 0.45, h * 0.95), z); me.rotation.set(rr(-1.1, 1.1), rr(0, 6), rr(-1.1, 1.1)); G.statics.push(me);
    }
  }
  function car(x, z, burnt) {
    const m = burnt ? M.rockOut : M.rustOut, ry = rr(-0.2, 0.2);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const a = new THREE.Mesh(G.boxGeo(1.9, 0.75, 4.2), m); a.position.y = 0.55; g.add(a);
    const c = new THREE.Mesh(G.boxGeo(1.7, 0.6, 2.2), m); c.position.set(0, 1.2, 0.2); g.add(c);
    const wnd = new THREE.Mesh(G.boxGeo(1.72, 0.45, 2.0), M.dark); wnd.position.set(0, 1.2, 0.2); g.add(wnd);
    for (const [dx, dz] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 7), M.dark); w.rotation.z = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w); }
    G.statics.push(g);
    G.addCol(x - 1.1, z - 2.1, x + 1.1, z + 2.1, 0, 1.5);
  }
  function cage(x, z) {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; G.box(x + Math.cos(a) * 1.1, z + Math.sin(a) * 1.1, 0.07, 0.07, 2.6, M.rustOut, { col: false }); }
    const ring2 = new THREE.TorusGeometry(1.1, 0.06, 3, 10); ring2.rotateX(Math.PI / 2);
    G.add(ring2, M.rustOut, x, 2.6, z); G.add(ring2, M.rustOut, x, 0.1, z);
    const ch = new THREE.CylinderGeometry(0.04, 0.04, 30, 3); G.add(ch, M.metalOut, x, 17.6, z);
    G.addCol(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 0, 2.6);
  }
  function moonShaft(cx, cz, w, d) {
    for (let i = 0; i < 5; i++) G.box(cx + rr(-1, 1), cz + rr(-1, 1), rr(0.4, 1), rr(0.4, 1), 0.25, M.conc, { y0: 3.15, ry: rr(0, 3), rx: rr(-0.5, 0.5), col: false, ceil: true });
    const g = new THREE.PlaneGeometry(w * 0.9, d * 0.9); g.rotateX(-Math.PI / 2);
    G.add(g, M.tileMoon, cx, 0.03, cz);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.4, w * 0.55, 3.2, 6, 1, true), G.fogMat(new THREE.MeshBasicMaterial({ color: 0x6a7f96, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true })));
    sh.position.set(cx, 1.6, cz); G.ceil.add(sh);
    { const px = cx + rr(-0.6, 0.6), pz = cz + rr(-0.6, 0.6), rad = rr(0.6, 1.1);
      if (R() < 0.7 && !nearDoor(px, pz, rad + 1.2)) pile(px, pz, rad, lowRubble(px, pz) ? 0.28 : rr(0.25, 0.7), M.concMoon); }
    if (R() < 0.6) drip(cx + rr(-1, 1), cz + rr(-1, 1));
    G.moonSpots = G.moonSpots || []; G.moonSpots.push({ x: cx, z: cz });
  }
  // Losa del techo caída en diagonal
  function collapse(cx, cz, w, d) {
    const along = R() < 0.5;
    const sw = along ? w * 1.05 : w * 0.95, sd = along ? d * 0.95 : d * 1.05, rx = along ? 0 : rr(0.5, 0.8) * (R() < 0.5 ? 1 : -1), rz = along ? rr(0.5, 0.8) * (R() < 0.5 ? 1 : -1) : 0;
    // Como la losa es sólida, se corre lo necesario para dejar libre el paso de las puertas cercanas
    let sx = cx, sz = cz;
    for (let n = 0; n < 3; n++) for (const p of G.doorPts) {
      const ex = Math.max(0, Math.abs(p.x - sx) - sw / 2), ez = Math.max(0, Math.abs(p.z - sz) - sd / 2), need = p.w / 2 + 0.7; if (Math.max(ex, ez) >= need) continue;
      if (ex >= ez) sx += Math.sign(sx - p.x || 1) * (need - ex); else sz += Math.sign(sz - p.z || 1) * (need - ez);
    }
    G.box(sx, sz, sw, sd, 0.25, M.conc, { y0: 1.4, rx, rz, col: false, ceil: false });
    tiltCols(sx, 1.525, sz, sw, 0.25, sd, rx, rz); G.slabs.push({ x: sx, z: sz, rx, rz });
    rebar(cx, 2.6, cz, 4);
    if (!nearDoor(cx, cz, 2.2)) pile(cx, cz, 1.0, lowRubble(cx, cz) ? 0.28 : 0.8);
    const g = new THREE.PlaneGeometry(w * 0.9, d * 0.9); g.rotateX(-Math.PI / 2);
    G.add(g, M.tileMoon, cx, 0.03, cz);
    G.moonSpots = G.moonSpots || []; G.moonSpots.push({ x: cx, z: cz });
  }

  function locker(x, z, face) { // face: 1 mira a +z, -1 mira a -z
    G.box(x, z, 0.62, 0.5, 2.0, M.locker);
    G.box(x, z + face * 0.26, 0.5, 0.02, 1.7, M.metal, { y0: 0.15, col: false });
    G.inter.push({ type: 'locker', x, z: z + face * 0.6, lx: x, lz: z, yaw: face > 0 ? Math.PI : 0 });
  }
  // Casillero suelto (cambia de lugar en cada partida). fx, fz: hacia dónde mira la puerta
  G.addLocker = function (x, z, fx, fz) {
    const g = new THREE.Group(), a = new THREE.Mesh(G.boxGeo(0.62, 2.0, 0.5), M.locker), b = new THREE.Mesh(G.boxGeo(0.5, 1.7, 0.02), M.metal);
    a.position.y = 1; b.position.set(0, 1, 0.26); a.castShadow = a.receiveShadow = b.receiveShadow = true; g.add(a, b);
    g.position.set(x, 0, z); g.rotation.y = Math.atan2(fx, fz); G.scene.add(g);
    const hx = fx ? 0.25 : 0.31, hz = fx ? 0.31 : 0.25;
    G.inter.push({ type: 'locker', x: x + fx * 0.6, z: z + fz * 0.6, lx: x, lz: z, yaw: Math.atan2(-fx, -fz), mesh: g, col: G.addCol(x - hx, z - hz, x + hx, z + hz, 0, 2), rnd: true });
  };
  function bed(x, z, rot) {
    G.box(x, z, 0.9, 2.0, 0.45, M.metal, { ry: rot });
    G.box(x, z, 0.85, 1.9, 0.14, M.rock, { y0: 0.45, ry: rot, col: false });
  }
  function bulb(x, z, intensity) {
    const g = new THREE.CylinderGeometry(0.01, 0.01, 0.8, 3); G.add(g, M.metal, x, 2.8, z);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), G.fogMat(M.bulb.clone())); b.position.set(x, 2.38, z); G.scene.add(b);
    const L = new THREE.PointLight(0xffb070, intensity, 10, 2); L.position.set(x, 2.2, z); G.scene.add(L);
    G.lights.push({ L, b, base: intensity, ph: R() * 10 });
  }
  // Brillo suave para que notas y objetos no se pierdan en la oscuridad
  G.halo = function (hex, op) {
    if (!G.haloTex) { const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), g = q.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 32, 32); G.haloTex = new THREE.CanvasTexture(c); }
    return new THREE.Sprite(G.fogMat(new THREE.SpriteMaterial({ map: G.haloTex, color: hex, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  };
  function docAt(id, x, y, z) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), G.fogMat(new THREE.MeshLambertMaterial({ map: G.T.paper, emissive: 0x6a5a38, emissiveMap: G.T.paper, side: THREE.DoubleSide })));
    s.rotation.x = -Math.PI / 2; s.rotation.z = rr(0, 6); s.position.set(x, y + 0.02, z); G.scene.add(s);
    const hl = G.halo(0xffd890, 0.4); hl.scale.set(1.1, 1.1, 1); hl.position.set(x, y + 0.12, z); G.scene.add(hl);
    G.inter.push({ type: 'doc', id, x, y, z, mesh: s, halo: hl });
  }
  G.docAt = docAt;
  function toilets(a, b, c, wallSink) {
    for (let i = 0; i < 3; i++) {
      const x = X(a + 18 + i * 33);
      G.box(x, Z(1250), 0.45, 0.6, 0.45, M.conc);
      if (i < 2) G.box(x + 1.4, Z(1240), 0.06, 1.6, 2.0, M.metal, { y0: 0.2 });
    }
    B(wallSink - 7, 1147, wallSink + 7, 1200, 0.85, M.conc);
    pile(X((a + c) / 2), Z(1175), 0.7, 0.3);
    drip(X((a + c) / 2) + 1, Z(1220));
  }
  // Escalera al sótano: fosa con escalones bajando hacia el muro exterior
  function stairsDown(left) {
    const x0 = left ? X(170) : X(993), dir = left ? -1 : 1, zc = Z(1102), zw = (1125 - 1080) / G.PXM;
    for (let i = 0; i < 12; i++) G.box(x0 + dir * (i * 0.6 + 0.3), zc, 0.6, zw, 0.25, M.conc, { y0: -0.3 - i * 0.26, col: false });
    G.box(x0 + dir * 4, zc, 8, zw, 0.1, M.dark, { y0: -3.4, col: false });
    const xa = Math.min(x0, x0 + dir * 8.2), xb = Math.max(x0, x0 + dir * 8.2);
    G.addCol(xa, zc - zw / 2, xb, zc + zw / 2, -4, 3);
    G.box((xa + xb) / 2, zc - zw / 2 - 0.1, xb - xa, 0.2, 1.0, M.conc, { col: false }); G.box((xa + xb) / 2, zc + zw / 2 + 0.1, xb - xa, 0.2, 1.0, M.conc, { col: false });
    G.box(x0 + dir * 0.05, zc, 0.12, zw, 1.0, M.rust, { col: false, y0: 0 }); // baranda
  }

  // ---------- Rejas y puertas con llave ----------
  // along: 'x' si la reja cruza a lo ancho en x (corta el paso norte-sur), 'z' si está en un muro vertical.
  // w: ancho total del hueco en px. leaf: ancho de la hoja en metros (el resto son paneles fijos).
  G.gateCols = [];
  // Color plano: ni la linterna lo deslava ni la oscuridad lo esconde
  const tagMat = (c, k) => G.fogMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
  function lockGate(o) {
    const x = X(o.px), z = Z(o.py), W = o.w / G.PXM, lw = Math.min(W, o.leaf || W), H = 2.35, alX = o.along === 'x';
    const piece = (w, h, d, m, lx, y, solid) => { const b = new THREE.Mesh(alX ? G.boxGeo(w, h, d) : G.boxGeo(d, h, w), m); b.position.set(alX ? lx : 0, y, alX ? 0 : lx); b.castShadow = b.receiveShadow = true; return b; };
    const tag = o.need && G.ITEMS[o.need].tag, tm = tag ? tagMat(tag, 0.5) : M.rust, tp = tag && tagMat(tag, 0.8); // del color de su llave
    const bars = (len, put) => {
      if (o.solid) { put(piece(len, H, 0.09, M.wood, len / 2, H / 2)); for (const y of [0.35, 1.2, 2.05]) put(piece(len, 0.12, 0.13, tm, len / 2, y)); return; }
      const n = Math.max(2, Math.round(len / 0.24));
      for (let i = 0; i <= n; i++) put(piece(0.055, H, 0.055, M.rust, (len * i) / n, H / 2));
      for (const y of [0.12, 1.15, H - 0.05]) put(piece(len, 0.1, 0.09, tm, len / 2, y));
    };
    const side = (W - lw) / 2;
    if (side > 0.05) for (const s0 of [-W / 2, W / 2 - side]) {
      bars(side, (b) => { b.position.x += x + (alX ? s0 : 0); b.position.z += z + (alX ? 0 : s0); G.statics.push(b); });
      const c = alX ? G.addCol(x + s0, z - 0.1, x + s0 + side, z + 0.1, 0, 3, 'see') : G.addCol(x - 0.1, z + s0, x + 0.1, z + s0 + side, 0, 3, 'see'); G.gateCols.push(c);
    }
    if (side > 0.05) G.box(x, z, alX ? W : 0.16, alX ? 0.16 : W, 0.8, M.rust, { y0: H, col: false });
    const grp = new THREE.Group(); grp.position.set(x - (alX ? lw / 2 : 0), 0, z - (alX ? 0 : lw / 2)); G.scene.add(grp);
    bars(lw, (b) => grp.add(b));
    if (tag) grp.add(piece(0.62, 0.42, 0.16, tp, lw / 2, 1.62), piece(0.3, 0.1, 0.18, M.dark, lw / 2, 1.62));
    const lock = piece(0.2, 0.26, 0.2, M.metal, lw - 0.22, 1.15); grp.add(lock);
    const col = alX ? G.addCol(x - lw / 2, z - 0.12, x + lw / 2, z + 0.12, 0, 3, o.solid ? null : 'see') : G.addCol(x - 0.12, z - lw / 2, x + 0.12, z + lw / 2, 0, 3, o.solid ? null : 'see');
    G.gateCols.push(col);
    G.inter.push({ type: 'door', id: o.id, x, z, px: o.px, py: o.py, mesh: grp, col, need: o.need, text: o.text, from: o.from, hinge: o.ang || 1.5, name: o.name });
  }
  const GATES = [
    { id: 'izq', px: 418, py: 1320, w: 30, along: 'z', need: 'llave_izq', ang: -1.5, name: 'Reja del pasillo izquierdo', text: 'Reja del pasillo izquierdo. La llave anda cerca de la entrada: estacionamiento, patio frontal, vestíbulo o salón principal.' },
    { id: 'der', px: 748, py: 1320, w: 30, along: 'z', need: 'llave_der', ang: 1.5, name: 'Reja del pasillo derecho', text: 'Reja del pasillo derecho. Su llave está en algún lugar del interior de la prisión.' },
    { id: 'ctl', px: 368, py: 1350, w: 30, along: 'x', need: 'llave_ctl', solid: true, name: 'Puerta de Control y revisión', text: 'La puerta de Control y revisión está cerrada. La llave está en el interior de la prisión.' },
    { id: 'vis', px: 845, py: 1350, w: 30, along: 'x', need: 'llave_vis', name: 'Reja de la Sala de visitas', text: 'La reja de la Sala de visitas está cerrada. La llave está en el interior de la prisión.' },
    { id: 'dir', px: 198, py: 1320, w: 28, along: 'z', need: 'llave_dir', solid: true, name: 'Puerta de la Dirección', text: 'La Dirección está cerrada con llave. La llave está en el interior de la prisión.' },
    { id: 'nso', px: 225, py: 1020, w: 54, along: 'x', leaf: 1.9, need: 'llave_nso', name: 'Reja norte–sur, pasillo izquierdo', text: 'Reja norte–sur del pasillo izquierdo. Necesita su propia llave.' },
    { id: 'nse', px: 939, py: 1020, w: 52, along: 'x', leaf: 1.9, need: 'llave_nse', name: 'Reja norte–sur, pasillo derecho', text: 'Reja norte–sur del pasillo derecho. Necesita su propia llave.' },
    { id: 'pat', px: 583, py: 1185, w: 40, along: 'x', from: 'n', name: 'Reja del patio interior', text: 'La reja del patio interior tiene un pasador puesto del otro lado.' },
  ];

  function furnish() {
    GATES.forEach(lockGate);
    // ===== Esclusa al patio: dos rejas con huecos =====
    for (const py of [520, 553]) {
      const xs = X(78), xe = X(292), n = Math.round((xe - xs) / 0.3), gap0 = py === 520 ? 5 : 40, gap1 = gap0 + 9;
      for (let i = 0; i <= n; i++) { if (i > gap0 && i < gap1) continue; G.box(xs + i * 0.3, Z(py), 0.06, 0.06, 3.0, M.rust, { col: false }); }
      G.addCol(xs, Z(py) - 0.1, xs + gap0 * 0.3, Z(py) + 0.1, 0, 3, 'see');
      G.addCol(xs + gap1 * 0.3, Z(py) - 0.1, xe, Z(py) + 0.1, 0, 3, 'see');
      G.box((xs + xe) / 2, Z(py), xe - xs, 0.1, 0.12, M.rust, { y0: 2.9, col: false });
    }
    G.box(X(180), Z(536), 1.2, 0.08, 2.6, M.rust, { rz: 1.2, ry: 0.4, col: false, y0: 0.1 });
    // ===== Auditorio =====
    B(486, 474, 679, 500, 0.6, M.wood); // escenario
    G.box(X(582), Z(474) + 0.2, (679 - 486) / G.PXM, 0.1, 2.4, M.pink, { y0: 0.6, col: false, rz: 0.03 }); // telón rasgado
    for (let r = 0; r < 4; r++) for (const [a, c] of [[330, 390], [420, 565], [600, 685], [715, 835]]) {
      if (R() < 0.15) { debris(X((a + c) / 2), Z(515 + r * 12), 0.8, 5, M.rock); continue; }
      B(a, 512 + r * 12, c, 517 + r * 12, 0.45, M.wood, { ry: rr(-0.03, 0.03) });
    }
    pile(X(420), Z(495), 1.4, 1.0); drip(X(720), Z(560));
    // ===== Taller ocupacional =====
    B(872, 520, 963, 548, 0.9, M.wood); B(991, 520, 1082, 548, 0.9, M.wood);
    for (let i = 0; i < 3; i++) G.box(X(890 + i * 25), Z(530), 0.4, 0.3, 0.25, M.metal, { y0: 0.9, col: false });
    G.box(X(1036), Z(534), 0.8, 0.2, 0.08, M.rust, { y0: 0.9, col: false, ry: 0.5 });
    // ===== Lavandería =====
    for (const px of [86, 122, 158]) { B(px - 14, 680, px + 14, 710, 1.0, M.metal); G.add(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 8), M.dark, X(px), 0.6, Z(680) - 0.02, { rx: Math.PI / 2 }); }
    pile(X(130), Z(620), 0.9, 0.5); litter(X(120), Z(640), 6); drip(X(150), Z(735));
    // ===== Oficinas administrativas =====
    B(73, 845, 125, 870, 0.8, M.wood); B(73, 908, 125, 935, 0.8, M.wood, { ry: 0.2 }); B(66, 752, 150, 762, 2.0, M.metal);
    G.box(X(99), Z(884), 0.5, 0.5, 0.5, M.metal); G.box(X(99), Z(948), 0.5, 0.5, 0.5, M.metal, { ry: 0.7 });
    litter(X(120), Z(860), 10); litter(X(110), Z(920), 8);
    // ===== Escaleras a planta alta (bloqueadas) =====
    for (const left of [true, false]) {
      const x0 = left ? X(192) : X(971), dir = left ? -1 : 1;
      for (let i = 0; i < 12; i++) G.box(x0 + dir * (i * 0.85 + 0.4), Z(992), 0.85, (1015 - 970) / G.PXM, 0.25 + i * 0.26, M.conc);
      pile(x0 + dir * 4, Z(992), 1.6, 2.4, M.rock);
      G.inter.push({ type: 'msg', x: left ? X(206) : X(957), z: Z(992), text: 'Los escombros tapan la escalera a la planta alta. (Planta alta: próximamente)' });
    }
    // ===== Elevadores (sin energía) =====
    for (const left of [true, false]) {
      const xd = left ? X(197) : X(966);
      G.box(xd, Z(1047), 0.2, 2.0, 2.4, M.metal);
      G.box(xd, Z(1047), 0.22, 0.04, 2.4, M.dark, { col: false });
      B(left ? 75 : 978, 1030, left ? 185 : 1088, 1065, 0.1, M.dark, { col: false, y0: 0.02 });
      G.inter.push({ type: 'msg', x: left ? X(212) : X(951), z: Z(1047), text: 'El elevador no tiene energía. Las puertas no ceden.' });
    }
    // ===== Escaleras al sótano =====
    stairsDown(true); stairsDown(false);
    { // reja con candado (izquierda)
      const grp = new THREE.Group();
      for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(G.boxGeo(0.06, 2.4, 0.06), M.rust); b.position.set(0, 1.2, -0.96 + i * 0.24); grp.add(b); }
      for (const y of [0.3, 1.3, 2.3]) { const b = new THREE.Mesh(G.boxGeo(0.08, 0.08, 2.0), M.rust); b.position.y = y; grp.add(b); }
      const lock = new THREE.Mesh(G.boxGeo(0.12, 0.22, 0.18), M.metal); lock.position.set(0.06, 1.2, 0.5); grp.add(lock);
      grp.position.set(X(194), 0, Z(1102)); G.scene.add(grp);
      const col = G.addCol(X(194) - 0.2, Z(1102) - 1.05, X(194) + 0.2, Z(1102) + 1.05, 0, 3, 'see');
      G.inter.push({ type: 'door', id: 'sot', x: X(212), z: Z(1102), px: 198, py: 1102, mesh: grp, col, need: 'llave_sot', text: 'Una reja con candado nuevo cierra la escalera al sótano.' });
    }
    pile(X(1030), Z(1102), 2.0, 2.4, M.rock); // derecha: derrumbe
    G.inter.push({ type: 'msg', x: X(951), z: Z(1102), text: 'La escalera al sótano de este lado está sepultada en escombros.' });
    // ===== Baños =====
    toilets(62, 1130, 198, 179); toilets(965, 1130, 1101, 1084);
    // ===== Dirección =====
    B(77, 1395, 154, 1425, 0.8, M.wood); B(70, 1477, 180, 1488, 1.8, M.wood);
    G.box(X(93), Z(1380), 0.5, 0.5, 0.5, M.wood); G.box(X(133), Z(1380), 0.5, 0.5, 0.5, M.wood, { ry: 0.4 }); G.box(X(115), Z(1440), 0.5, 0.5, 0.5, M.wood);
    litter(X(120), Z(1450), 8);
    bulb(X(130), Z(1400), 0.7);
    // ===== Almacén =====
    B(978, 670, 1092, 682, 2.0, M.metal); B(978, 700, 1092, 712, 2.0, M.metal, { ry: 0.06 });
    for (let i = 0; i < 6; i++) G.box(X(990 + i * 18), Z(676), 0.6, 0.6, 0.5, M.wood, { y0: R() < 0.5 ? 0.9 : 1.5, col: false, ry: rr(-0.3, 0.3) });
    pile(X(1030), Z(620), 1.0, 0.6); drip(X(1060), Z(730));
    // ===== Sala de guardias =====
    B(990, 845, 1082, 877, 0.7, M.rust); B(1012, 912, 1062, 934, 0.7, M.wood);
    G.box(X(1037), Z(950), 0.5, 0.5, 0.5, M.metal, { ry: 0.9 });
    litter(X(1040), Z(900), 6);
    // ===== Centro de control CCTV =====
    B(992, 1386, 1092, 1400, 1.6, M.metal);
    for (let i = 0; i < 4; i++) { G.box(X(1004 + i * 24), Z(1400) + 0.02, 0.8, 0.02, 0.5, M.screen, { y0: 0.95, col: false }); }
    B(1004, 1413, 1076, 1433, 0.85, M.wood);
    G.box(X(1019), Z(1452), 0.5, 0.5, 0.5, M.metal); G.box(X(1050), Z(1452), 0.5, 0.5, 0.5, M.metal, { ry: 0.6 });
    { const L = new THREE.PointLight(0x7fd08a, 0.6, 6, 2); L.position.set(X(1035), 1.3, Z(1420)); G.scene.add(L); G.lights.push({ L, base: 0.6, ph: 3, tv: true }); }
    // ===== Comedor =====
    for (const px of [299, 391, 483]) for (const py of [661, 716, 766]) {
      if (px === 391 && py === 716) { G.box(X(px), Z(py), 5.2, 0.1, 0.9, M.wood, { ry: 0.08 }); continue; } // volcada
      const ry = R() < 0.3 ? rr(-0.5, 0.5) : 0;
      G.box(X(px), Z(py), (66) / G.PXM, 1.0, 0.75, M.wood, { ry });
      if (!ry) { G.box(X(px), Z(py) - 0.85, 5.0, 0.3, 0.45, M.wood); G.box(X(px), Z(py) + 0.85, 5.0, 0.3, 0.45, M.wood); }
    }
    pile(X(540), Z(690), 1.2, 0.7); litter(X(400), Z(740), 8); drip(X(330), Z(700));
    bulb(X(420), Z(700), 0.55);
    // ===== Cocina =====
    B(697, 637, 887, 657, 0.95, M.metal); B(887, 637, 910, 795, 0.95, M.metal);
    B(670, 708, 807, 744, 0.95, M.metal);
    for (let i = 0; i < 4; i++) G.add(new THREE.CylinderGeometry(0.18, 0.15, 0.3, 6), M.rust, X(690 + i * 32), 1.1, Z(726));
    pile(X(620), Z(680), 1.0, 0.5); drip(X(760), Z(780));
    // ===== Enfermería =====
    for (const px of [282, 319, 356]) bed(X(px), Z(891), 0);
    for (let i = 0; i < 13; i++) if (i % 4 !== 1) G.box(X(268) + i * 0.95, Z(937), 0.8, 0.04, 1.9, M.rock, { y0: 0.3, col: false, ry: rr(-0.3, 0.3) });
    B(300, 943, 373, 966, 0.8, M.wood); B(395, 830, 414, 900, 1.9, M.metal);
    pile(X(380), Z(990), 0.8, 0.5);
    bulb(X(320), Z(960), 0.8);
    // ===== Patio interior (a cielo abierto) =====
    for (const [px, py] of [[455, 882], [708, 882], [455, 1138], [708, 1138]]) deadTree(X(px), Z(py), M.woodOut);
    B(550, 876, 615, 886, 0.45, M.woodOut); B(550, 1115, 615, 1125, 0.45, M.woodOut);
    G.add(new THREE.CylinderGeometry(1.9, 2.0, 0.5, 10), M.concOut, X(583), 0.25, Z(1000)); G.addCol(X(583) - 1.6, Z(1000) - 1.6, X(583) + 1.6, Z(1000) + 1.6, 0, 0.5);
    { const g = new THREE.CircleGeometry(1.75, 10); g.rotateX(-Math.PI / 2); G.add(g, M.puddleOut, X(583), 0.45, Z(1000)); }
    for (let i = 0; i < 6; i++) puddle(X(rr(440, 730)), Z(rr(820, 1170)), rr(0.8, 1.6), true);
    for (let i = 0; i < 5; i++) pile(X(rr(440, 730)), Z(rr(820, 1170)), rr(0.5, 1.1), rr(0.2, 0.7), M.rockOut);
    // ===== Biblioteca =====
    B(758, 858, 903, 869, 2.0, M.wood); B(758, 887, 903, 898, 2.0, M.wood, { ry: 0.05 });
    G.box(X(830), Z(915), 4.8, 0.3, 2.0, M.wood, { rz: 1.25, col: false, y0: 0.15 }); G.addCol(X(830) - 1.7, Z(915) - 0.2, X(830) + 1.7, Z(915) + 0.2, 0, 2.3, 'see'); // estante caído
    B(780, 937, 880, 970, 0.75, M.wood);
    litter(X(830), Z(920), 14); litter(X(800), Z(990), 8);
    // ===== Casilleros: tres filas, se puede esconder =====
    for (const [py, face] of [[1094, 1], [1154, -1], [1214, 1]]) for (let i = 0; i < 16; i++) {
      if ((py === 1094 && (i === 7 || i === 8)) || (py === 1154 && i === 3) || (py === 1214 && (i === 11 || i === 12))) continue;
      locker(X(271) + i * 0.72, Z(py), face); G.lockers.push(1);
    }
    B(275, 1120, 400, 1127, 0.45, M.wood); B(275, 1240, 400, 1247, 0.45, M.wood);
    pile(X(390), Z(1270), 0.8, 0.5); drip(X(300), Z(1270));
    // ===== Armamentística y bóveda =====
    B(890, 1030, 908, 1185, 2.2, M.metal);
    for (let i = 0; i < 8; i++) G.box(X(899), Z(1040 + i * 19), 0.5, 1.1, 0.06, M.rust, { y0: 0.5 + (i % 3) * 0.6, col: false });
    {
      const vm = { h: 2.6, t: 0.25, m: M.metal, ruin: false, noLintel: true };
      wallH(774, 850, 1193, [[812, 24]], vm); wallH(774, 850, 1262, [], vm); wallV(774, 1193, 1262, [], vm); wallV(850, 1193, 1262, [], vm);
      B(774, 1190, 850, 1265, 0.2, M.metal, { y0: 2.6, col: false });
      B(782, 1238, 806, 1256, 0.8, M.wood); B(825, 1210, 845, 1222, 0.6, M.wood);
      const door = G.box(X(812), Z(1193), 2.0, 0.14, 2.35, M.metal, { dyn: true, tag: 'see' });
      door.userData.col.tag = null;
      { const t = G.ITEMS.llave_bov.tag, p = new THREE.Mesh(G.boxGeo(0.7, 0.45, 0.2), tagMat(t, 0.8)); p.position.y = 0.4; door.add(p); }
      G.inter.push({ type: 'door', id: 'bov', x: X(812), z: Z(1193) - 0.9, px: 812, py: 1193, mesh: door, col: door.userData.col, need: 'llave_bov', text: 'La puerta de la bóveda está cerrada con llave.' });
    }
    pile(X(780), Z(1060), 1.0, 0.7);
    // ===== Salón principal =====
    for (const [px, py] of [[465, 1255], [700, 1255], [465, 1402], [700, 1402]]) B(px - 9, py - 9, px + 9, py + 9, 3.2, M.conc);
    B(523, 1300, 642, 1343, 1.0, M.wood);
    pile(X(650), Z(1220), 1.3, 0.9); pile(X(470), Z(1330), 0.9, 0.4); drip(X(600), Z(1420)); litter(X(583), Z(1380), 8);
    bulb(X(583), Z(1260), 0.6);
    // ===== Control y revisión =====
    B(305, 1378, 312, 1412, 2.2, M.metal); B(365, 1378, 372, 1412, 2.2, M.metal); B(305, 1376, 372, 1382, 0.2, M.rust, { y0: 2.2, col: false });
    B(212, 1457, 394, 1477, 0.9, M.metal); B(270, 1455, 340, 1479, 0.5, M.dark, { y0: 0.9, col: false });
    beam(X(331), Z(1295), 2.8, true); // viga caída en la puerta Casilleros–Pasillo: solo arrastrándose
    // ===== Sala de visitas =====
    B(758, 1444, 930, 1450, 1.0, M.conc);
    G.addCol(X(758), Z(1447) - 0.2, X(930), Z(1447) + 0.2, 0, 2.4, 'see');
    for (let i = 0; i < 5; i++) G.box(X(797 + i * 39), Z(1447), 0.08, 1.4, 1.8, M.conc);
    for (let i = 0; i < 19; i++) if (R() > 0.35) G.box(X(760) + i * 0.75, Z(1447), 0.04, 0.04, 1.3, M.metal, { y0: 1.0, col: false });
    for (let i = 0; i < 5; i++) { G.box(X(777 + i * 39), Z(1430), 0.35, 0.35, 0.45, M.metal); G.box(X(777 + i * 39), Z(1465), 0.35, 0.35, 0.45, M.rust); }
    pile(X(930), Z(1380), 1.0, 0.7);
    // ===== Vestíbulo =====
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + (i / 6) * 0.7), cx = X(585) + Math.cos(a) * 5.2, cz = Z(1490) + Math.sin(a) * 1.6; G.box(cx, cz, 1.6, 0.6, 1.05, M.wood, { ry: -a + Math.PI / 2 }); }
    B(432, 1560, 446, 1640, 0.45, M.wood); B(722, 1560, 736, 1640, 0.45, M.wood);
    G.add(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 7), M.conc, X(720), 0.3, Z(1486));
    pile(X(470), Z(1500), 1.0, 0.6); pile(X(700), Z(1620), 0.8, 0.4); drip(X(640), Z(1600)); litter(X(560), Z(1560), 6);
    G.box(X(528) - 1.6, Z(1680) - 0.9, 1.3, 0.1, 2.3, M.metal, { ry: 0.9 }); // puerta reventada
    // ===== Pasillos =====
    for (const [px, py, r, h] of [[300, 612, 0.9, 0.28], [520, 591, 0.8, 0.9], [760, 600, 0.9, 0.28], [952, 760, 0.6, 0.8], [210, 760, 0.6, 0.8], [225, 1180, 1.0, 0.28], [940, 900, 0.9, 0.28], [952, 1240, 0.6, 0.9], [300, 1325, 0.8, 0.28], [880, 1325, 0.9, 0.28]]) pile(X(px), Z(py), r, h);
    for (let i = 0; i < 18; i++) {
      const strip = [[198, 579, 965, 635], [198, 635, 252, 1350], [913, 635, 965, 1350]][(R() * 3) | 0];
      debris(X(rr(strip[0] + 8, strip[2] - 8)), Z(rr(strip[1] + 8, strip[3] - 8)), 0.5, 3, M.rock);
    }
    for (const [px, py] of [[400, 607], [700, 607], [225, 900], [940, 1100], [225, 1260]]) drip(X(px), Z(py));
    G.add(new THREE.CylinderGeometry(0.12, 0.12, 7, 6), M.rust, X(640), 1.9, Z(607), { rz: Math.PI / 2 - 0.35 }); tiltCols(X(640), 1.9, Z(607), 7, 0.24, 0.24, 0, -0.35); // tubería caída
    G.box(X(225), Z(945), 0.25, 4.5, 0.25, M.wood, { y0: 0.05, ry: 0.25, col: false });
    bulb(X(580), Z(607), 0.6); bulb(X(225), Z(1000), 0.5); bulb(X(940), Z(1000), 0.5);

    // ===== Documentos =====
    docAt('traslado', X(585), 1.05, Z(1490) + 1.6);
    docAt('aviso', X(507), 0.63, Z(1806));
    G.decorate({ litter, pile, puddle });
    docAt('carta', X(816), 0.45, Z(1430));
    docAt('guardia', X(330), 0.45, Z(1123));
    docAt('raciones', X(483), 0.75, Z(661));
    docAt('doctor', X(330), 0.8, Z(955));
    docAt('cinta', X(1009), 0.85, Z(1423));
    docAt('director', X(95), 0.8, Z(1419));
  }
})();
