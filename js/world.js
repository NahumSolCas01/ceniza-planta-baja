'use strict';
// Planta baja de la penitenciaría, en ruinas. Coordenadas tomadas del plano (px) y convertidas a metros.
(function () {
  const { X, Z } = G, M = G.M;
  const R = G.rng(1337);
  const rr = (a, b) => a + R() * (b - a);

  G.ROOMS = [
    ['arm', 'Armamentística', 75, 565, 298, 790], ['cas', 'Casilleros', 298, 565, 500, 790],
    ['bh', 'Baño hombres', 500, 565, 625, 790], ['bm', 'Baño mujeres', 625, 565, 750, 790],
    ['esc', 'Esclusa', 750, 565, 838, 790], ['com', 'Comedor', 838, 565, 1087, 790],
    ['coc', 'Cocina', 1087, 565, 1268, 790], ['enf', 'Enfermería', 1268, 565, 1510, 790],
    ['pas', 'Pasillo principal', 75, 790, 1510, 868],
    ['vis', 'Sala de visitas', 75, 868, 320, 1100], ['ctl', 'Control y revisión', 320, 868, 500, 1100],
    ['ves', 'Vestíbulo', 500, 868, 838, 1100], ['ealt', 'Escaleras a planta alta', 838, 868, 973, 1100],
    ['elev', 'Elevador', 973, 868, 1087, 1100], ['esot', 'Escaleras a sótano', 1087, 868, 1222, 1100],
    ['cctv', 'Centro de control CCTV', 1222, 868, 1368, 1100], ['dir', 'Dirección', 1368, 868, 1510, 1100],
    ['can', 'Cancha de básquetbol', 45, 160, 650, 565], ['pes', 'Zona de pesas', 650, 160, 1100, 565],
    ['pis', 'Pista de caminata', 1100, 160, 1540, 565], ['pfr', 'Patio frontal', 45, 1100, 848, 1460],
    ['est', 'Estacionamiento', 848, 1100, 1540, 1460],
  ].map(([id, name, a, b, c, d]) => ({ id, name, px: [a, b, c, d], x1: X(a), z1: Z(b), x2: X(c), z2: Z(d), out: b < 565 || b >= 1100 }));
  G.roomAt = function (x, z) {
    for (const r of G.ROOMS) if (x >= r.x1 && x < r.x2 && z >= r.z1 && z < r.z2) return r;
    return null;
  };
  G.WALLS = []; // para dibujar el mapa del diario

  // ---------- Muros ----------
  function segs(a, b, gaps) {
    const g = gaps.map(([c, w]) => [c - w / 2, c + w / 2]).sort((p, q) => p[0] - q[0]);
    const out = []; let cur = a;
    for (const [s, e] of g) { if (s > cur) out.push([cur, s]); cur = Math.max(cur, e); }
    if (cur < b) out.push([cur, b]);
    return out;
  }
  // Tramo de muro en metros con remate irregular (ruina)
  function wallSeg(x1, z1, x2, z2, o) {
    const horiz = Math.abs(z1 - z2) < 1e-6, L = horiz ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    if (L < 0.05) return;
    const nCh = Math.max(1, Math.ceil(L / 2.4)), cl = L / nCh;
    for (let i = 0; i < nCh; i++) {
      let h = o.h;
      const ruin = o.ruin && R() < 0.24;
      if (ruin) h = Math.max(o.min || 2.05, o.h - rr(0.4, 1.3));
      const c0 = (horiz ? Math.min(x1, x2) : Math.min(z1, z2)) + cl * (i + 0.5);
      const mats = o.ms || [o.m];
      const t = o.t / mats.length;
      mats.forEach((m, k) => {
        const off = (k - (mats.length - 1) / 2) * t * (o.flip ? -1 : 1);
        if (horiz) G.box(c0, z1 + off, cl + 0.01, t, h, m, { col: false });
        else G.box(x1 + off, c0, t, cl + 0.01, h, m, { col: false });
      });
      if (horiz) G.addCol(c0 - cl / 2, z1 - o.t / 2, c0 + cl / 2, z1 + o.t / 2, 0, h);
      else G.addCol(x1 - o.t / 2, c0 - cl / 2, x1 + o.t / 2, c0 + cl / 2, 0, h);
      if (ruin && o.rubble !== false) {
        const side = R() < 0.5 ? -1 : 1;
        if (horiz) debris(c0 + rr(-0.6, 0.6), z1 + side * 0.7, 0.6, 5, M.rock);
        else debris(x1 + side * 0.7, c0 + rr(-0.6, 0.6), 0.6, 5, M.rock);
      }
    }
  }
  function lintel(x, z, w, horiz, o) {
    const y0 = 2.35, h = o.h - y0; if (h <= 0.05) return;
    const m = o.m || o.ms[o.ms.length - 1];
    if (horiz) G.box(x, z, w, o.t, h, m, { y0, col: false }); else G.box(x, z, o.t, w, h, m, { y0, col: false });
  }
  function wallH(a, b, py, gaps, o) {
    G.WALLS.push(['h', a, b, py, gaps]);
    for (const [s, e] of segs(a, b, gaps)) wallSeg(X(s), Z(py), X(e), Z(py), o);
    if (!o.noLintel) for (const [c, w] of gaps) lintel(X(c), Z(py), w / 16, true, o);
  }
  function wallV(px, a, b, gaps, o) {
    G.WALLS.push(['v', px, a, b, gaps]);
    for (const [s, e] of segs(a, b, gaps)) wallSeg(X(px), Z(s), X(px), Z(e), o);
    if (!o.noLintel) for (const [c, w] of gaps) lintel(X(px), Z(c), w / 16, false, o);
  }
  // Brecha: hueco en el muro con restos bajos que se pueden saltar
  function breach(x, z, w, horiz, m) {
    if (horiz) G.box(x, z, w, 0.35, 0.7, m); else G.box(x, z, 0.35, 0.7, w, m);
    debris(x + (horiz ? 0 : 0.8), z + (horiz ? 0.8 : 0), 0.7, 6, M.rock);
    debris(x - (horiz ? 0 : 0.8), z - (horiz ? 0.8 : 0), 0.6, 5, M.rock);
  }

  // ---------- Escombros ----------
  const rockGeo = [new THREE.DodecahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 0), new THREE.TetrahedronGeometry(1, 0)];
  function debris(x, z, rad, k, m) {
    for (let i = 0; i < k; i++) {
      const s = rr(0.12, 0.3) * (rad + 0.4);
      G.add(rockGeo[(R() * 3) | 0], m || M.rock, x + rr(-rad, rad), s * 0.35, z + rr(-rad, rad), { ry: rr(0, 6), rx: rr(0, 3), sc: [s, s * 0.6, s * 1.2] });
    }
    if (R() < 0.6) G.box(x + rr(-rad, rad), z + rr(-rad, rad), rr(0.4, 1.1), rr(0.3, 0.7), 0.12, R() < 0.5 ? M.conc : M.brick, { ry: rr(0, 3), rz: rr(-0.3, 0.3), col: false });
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
    G.addCol(x - rad * 0.7, z - rad * 0.7, x + rad * 0.7, z + rad * 0.7, 0, h);
  }
  // Viga caída: solo se pasa arrastrándose
  function beam(x, z, len, horiz) {
    const w = horiz ? len : 0.3, d = horiz ? 0.3 : len;
    G.box(x, z, w, d, 0.32, M.wood, { y0: 0.62, rz: horiz ? 0.05 : 0, col: false });
    G.addCol(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.58, 2.6, 'see');
    G.box(x + (horiz ? -len / 2 + 0.2 : 0), z + (horiz ? 0 : -len / 2 + 0.2), 0.25, 0.25, 0.62, M.wood, { col: false });
    G.box(x + (horiz ? len / 2 - 0.2 : 0), z + (horiz ? 0 : len / 2 - 0.2), 0.25, 0.25, 0.62, M.wood, { col: false });
    debris(x, z, 0.5, 4, M.rock);
  }
  G.pile = pile; G.debris = debris;

  // Atajos por rectángulo en px del plano
  function B(a, b, c, d, h, m, o) { return G.box((X(a) + X(c)) / 2, (Z(b) + Z(d)) / 2, Math.abs(X(c) - X(a)), Math.abs(Z(d) - Z(b)), h, m, o); }
  function floor(a, b, c, d, m, y) {
    const w = X(c) - X(a), dd = Z(d) - Z(b);
    const g = new THREE.PlaneGeometry(w, dd); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 3, (uv.getY(i) * dd) / 3);
    G.add(g, m, (X(a) + X(c)) / 2, y || 0, (Z(b) + Z(d)) / 2);
  }

  G.inter = []; // interactuables
  G.lights = [];
  G.lockers = [];

  G.buildWorld = function () {
    G.scene.add(G.world); G.scene.add(G.ceil);
    // ---- Suelos ----
    floor(45, 160, 1540, 1460, M.dirt, -0.01);
    floor(110, 222, 620, 495, M.court, 0.005);
    floor(677, 222, 1080, 495, M.concOut, 0.005);
    floor(865, 1115, 1540, 1460, M.asph, 0.005);
    floor(630, 1100, 720, 1460, M.concOut, 0.006);
    floor(520, 1100, 840, 1205, M.concOut, 0.006);
    floor(45, 1100, 630, 1460, M.grass, 0.004);
    floor(848, 1100, 865, 1460, M.grass, 0.007);
    // pista ovalada
    {
      const cx = X(1317), cz = Z(358), sh = new THREE.Shape();
      sh.absellipse(0, 0, 11.7, 8.5, 0, Math.PI * 2, false);
      const hole = new THREE.Path(); hole.absellipse(0, 0, 10.0, 6.9, 0, Math.PI * 2, true); sh.holes.push(hole);
      const g = new THREE.ShapeGeometry(sh, 24); g.rotateX(-Math.PI / 2);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
      G.add(g, M.track, cx, 0.008, cz);
    }
    // Suelos interiores por cuarto (la fosa de la escalera al sótano queda abierta)
    for (const r of G.ROOMS) {
      if (r.out) continue;
      const [a, b, c, d] = r.px;
      if (r.id === 'esot') { floor(a, b, c, 960, M.tile, 0.01); floor(a, 960, 1110, d, M.tile, 0.01); floor(1200, 960, c, d, M.tile, 0.01); continue; }
      floor(a, b, c, d, r.id === 'pas' ? M.conc : M.tile, 0.01);
    }

    // ---- Muros del edificio ----
    const outer = { h: 3.4, t: 0.5, ms: [M.brickOut, M.brick], ruin: true, min: 2.3 };
    const outerB = { h: 3.4, t: 0.5, ms: [M.brick, M.brickOut], ruin: true, min: 2.3 };
    const inner = { h: 3.2, t: 0.3, m: M.brick, ruin: true };
    const innerC = { h: 3.2, t: 0.3, m: M.conc, ruin: true };
    wallH(75, 1510, 565, [[795, 32]], outer);
    wallH(75, 1510, 1100, [[675, 48]], outerB);
    wallV(75, 565, 1100, [], outer);
    wallV(1510, 565, 1100, [], outerB);
    wallH(75, 1510, 790, [[222, 32], [447, 32], [566, 28], [690, 28], [795, 32], [948, 32], [1191, 32], [1340, 32]], innerC);
    wallH(75, 1510, 868, [[150, 40], [268, 32], [465, 32], [668, 40], [908, 32], [1032, 32], [1156, 32], [1315, 32], [1462, 32]], innerC);
    for (const px of [298, 625, 750, 1268]) wallV(px, 565, 790, [], inner);
    wallV(500, 565, 790, [[660, 40]], inner);
    wallV(838, 565, 790, [[720, 36]], inner);
    wallV(1087, 565, 790, [[690, 32]], inner);
    wallV(320, 868, 1100, [[950, 32]], inner);
    wallV(500, 868, 1100, [[950, 32]], inner);
    for (const px of [838, 973, 1087, 1222, 1368]) wallV(px, 868, 1100, [], inner);
    // Brechas saltables
    breach(X(500), Z(660), 2.5, false, M.brick);
    breach(X(838), Z(720), 2.25, false, M.brick);
    breach(X(150), Z(868), 2.5, true, M.conc);

    // ---- Muro perimetral y torres ----
    const peri = { h: 4.2, t: 0.6, m: M.concOut, ruin: true, min: 3.2, noLintel: true };
    wallH(45, 1540, 160, [], peri);
    wallH(45, 1540, 1460, [[675, 48], [1470, 80]], peri);
    wallV(45, 160, 1460, [], peri);
    wallV(1540, 160, 1460, [], peri);
    wallH(45, 75, 830, [], { h: 3.4, t: 0.5, m: M.concOut, noLintel: true });
    wallH(1510, 1540, 830, [], { h: 3.4, t: 0.5, m: M.concOut, noLintel: true });
    gate(X(675), Z(1460), 3, 'La reja peatonal está soldada desde afuera.');
    gate(X(1470), Z(1460), 5, 'El portón vehicular no se mueve. Está encadenado.');
    for (const [px, py] of [[70, 183], [1515, 183], [70, 1437], [1515, 1437]]) tower(X(px), Z(py));
    // alambre de púas sobre el muro
    for (const [a, b, horiz, p] of [[45, 1540, true, 160], [45, 1540, true, 1460], [160, 1460, false, 45], [160, 1460, false, 1540]]) {
      const L = (b - a) / 16, g = new THREE.CylinderGeometry(0.03, 0.03, L, 3);
      if (horiz) { g.rotateZ(Math.PI / 2); G.add(g, M.rustOut, (X(a) + X(b)) / 2, 4.45, Z(p)); G.add(g, M.rustOut, (X(a) + X(b)) / 2, 4.7, Z(p)); }
      else { g.rotateX(Math.PI / 2); G.add(g, M.rustOut, X(p), 4.45, (Z(a) + Z(b)) / 2); G.add(g, M.rustOut, X(p), 4.7, (Z(a) + Z(b)) / 2); }
    }

    // ---- Techo con agujeros ----
    for (let x = X(75); x < X(1510) - 0.1; x += 3) for (let z = Z(565); z < Z(1100) - 0.1; z += 3) {
      const w = Math.min(3, X(1510) - x), d = Math.min(3, Z(1100) - z);
      const cx = x + w / 2, cz = z + d / 2;
      if (R() < 0.11 && !(cx > X(1368) && cz > Z(868))) { moonShaft(cx, cz, w, d); continue; }
      G.box(cx, cz, w, d, 0.3, M.conc, { y0: 3.2, col: false, ceil: true });
    }

    // ---- Exterior: patio trasero ----
    hoop(X(118), Z(358), 1); hoop(X(612), Z(358), -1);
    // líneas de cancha
    G.box(X(365), Z(358), 0.12, Z(495) - Z(222), 0.02, M.concOut, { col: false });
    B(694, 236, 1062, 264, 1.1, M.metalOut); // rack de mancuernas
    for (const px of [735, 848, 960]) { B(px - 12, 305, px + 12, 380, 0.5, M.metalOut); G.box(X(px), Z(320), 2.2, 0.08, 0.08, M.metalOut, { y0: 1.0, col: false }); }
    B(694, 422, 862, 478, 0.25, M.concOut); squat(X(778), Z(450)); pullup(X(972), Z(450));
    B(1262, 352, 1368, 364, 0.45, M.woodOut);
    for (let i = 0; i < 16; i++) { const a = R() * 6.28; pile(X(1317) + Math.cos(a) * rr(3, 11), Z(358) + Math.sin(a) * rr(3, 8), rr(0.4, 1), rr(0.2, 0.8), M.rockOut); }
    for (let i = 0; i < 10; i++) pile(X(rr(120, 1050)), Z(rr(200, 540)), rr(0.5, 1.4), rr(0.2, 1.2), M.rockOut);
    deadTree(X(640), Z(520)); deadTree(X(1100), Z(200)); deadTree(X(90), Z(520));

    // ---- Exterior: patio frontal y estacionamiento ----
    for (const [px, py] of [[128, 1170], [364, 1180], [240, 1275], [364, 1355], [135, 1372], [792, 1288], [560, 1420]]) deadTree(X(px), Z(py));
    for (const py of [1257, 1358]) B(442, py - 6, 502, py + 6, 0.45, M.woodOut);
    G.box(X(564), Z(1269), 0.12, 0.12, 7, M.metalOut, { col: true });
    G.box(X(564) + 0.6, Z(1269), 1.1, 0.02, 0.7, M.rustOut, { y0: 5.4, col: false, rz: -0.2 });
    B(735, 1393, 795, 1440, 2.4, M.concOut); B(731, 1389, 799, 1444, 0.15, M.rustOut, { y0: 2.4, col: false });
    B(1350, 1360, 1400, 1405, 2.4, M.concOut);
    for (const [px, py] of [[920, 1183], [1060, 1183], [1130, 1183], [1272, 1183], [1343, 1183], [1487, 1183], [990, 1398], [1132, 1398], [1202, 1398]]) car(X(px), Z(py), R() < 0.3);
    for (let i = 0; i < 12; i++) pile(X(rr(80, 1500)), Z(rr(1130, 1440)), rr(0.4, 1.2), rr(0.2, 0.9), M.rockOut);
    // jaula oxidada en la que llegó el jugador
    cage(X(675) + 2.4, Z(1400));

    // ---- Interior ----
    furnish();

    G.mergeStatics();
    G.buildNav();
  };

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
    G.box(x, z, 3.4, 3.4, 0.2, M.rustOut, { y0: 8.2, col: false });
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
  function deadTree(x, z) {
    const h = rr(3.5, 6), g = new THREE.CylinderGeometry(0.12, 0.25, h, 5);
    G.add(g, M.woodOut, x, h / 2, z, { rz: rr(-0.08, 0.08) });
    G.addCol(x - 0.25, z - 0.25, x + 0.25, z + 0.25, 0, h);
    for (let i = 0; i < 5; i++) {
      const L = rr(1, 2.4), b = new THREE.CylinderGeometry(0.03, 0.08, L, 4); b.translate(0, L / 2, 0);
      const me = new THREE.Mesh(b, M.woodOut); me.position.set(x, rr(h * 0.45, h * 0.95), z); me.rotation.set(rr(-1.1, 1.1), rr(0, 6), rr(-1.1, 1.1)); G.statics.push(me);
    }
  }
  function car(x, z, burnt) {
    const m = burnt ? M.rockOut : M.rustOut, ry = rr(-0.25, 0.25);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const a = new THREE.Mesh(G.boxGeo(1.9, 0.75, 4.2), m); a.position.y = 0.55; g.add(a);
    const c = new THREE.Mesh(G.boxGeo(1.7, 0.6, 2.2), m); c.position.set(0, 1.2, 0.2); g.add(c);
    const wnd = new THREE.Mesh(G.boxGeo(1.72, 0.45, 2.0), M.dark); wnd.position.set(0, 1.2, 0.2); g.add(wnd);
    for (const [dx, dz] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 7), M.dark); w.rotation.z = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w); }
    G.statics.push(g);
    G.addCol(x - 1.2, z - 2.1, x + 1.2, z + 2.1, 0, 1.5);
  }
  function cage(x, z) {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; G.box(x + Math.cos(a) * 1.1, z + Math.sin(a) * 1.1, 0.07, 0.07, 2.6, M.rustOut, { col: false }); }
    const ring = new THREE.TorusGeometry(1.1, 0.06, 3, 10); ring.rotateX(Math.PI / 2);
    G.add(ring, M.rustOut, x, 2.6, z); G.add(ring, M.rustOut, x, 0.1, z);
    const ch = new THREE.CylinderGeometry(0.04, 0.04, 30, 3); G.add(ch, M.metalOut, x, 17.6, z);
    G.addCol(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 0, 2.6);
  }
  function moonShaft(cx, cz, w, d) {
    // borde roto del techo
    for (let i = 0; i < 4; i++) G.box(cx + rr(-1, 1), cz + rr(-1, 1), rr(0.4, 1), rr(0.4, 1), 0.25, M.conc, { y0: 3.15, ry: rr(0, 3), rx: rr(-0.5, 0.5), col: false, ceil: true });
    const g = new THREE.PlaneGeometry(w * 0.9, d * 0.9); g.rotateX(-Math.PI / 2);
    G.add(g, M.tileMoon, cx, 0.02, cz);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.4, w * 0.55, 3.2, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0x6a7f96, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true }));
    sh.position.set(cx, 1.6, cz); G.ceil.add(sh);
    if (R() < 0.7) pile(cx + rr(-0.6, 0.6), cz + rr(-0.6, 0.6), rr(0.6, 1.1), rr(0.25, 0.7), M.concMoon);
    G.moonSpots = G.moonSpots || []; G.moonSpots.push({ x: cx, z: cz });
  }

  function locker(x, z, face) { // face: 1 mira a +z, -1 mira a -z
    G.box(x, z, 0.62, 0.5, 2.0, M.locker, { col: false });
    G.box(x, z + face * 0.26, 0.5, 0.02, 1.7, M.metal, { y0: 0.15, col: false });
    G.inter.push({ type: 'locker', x, z: z + face * 0.45, lx: x, lz: z, face });
  }
  function bed(x, z, rot) {
    G.box(x, z, 0.9, 2.0, 0.45, M.metal, { ry: rot });
    G.box(x, z, 0.85, 1.9, 0.14, M.rock, { y0: 0.45, ry: rot, col: false });
  }
  function bulb(x, z, intensity) {
    const g = new THREE.CylinderGeometry(0.01, 0.01, 0.8, 3); G.add(g, M.metal, x, 2.8, z);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), M.bulb); b.position.set(x, 2.38, z); G.scene.add(b);
    const L = new THREE.PointLight(0xffb070, intensity, 9, 2); L.position.set(x, 2.2, z); G.scene.add(L);
    G.lights.push({ L, b, base: intensity, ph: R() * 10 });
  }
  function docAt(id, x, y, z) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), new THREE.MeshLambertMaterial({ map: G.T.paper, side: THREE.DoubleSide }));
    s.rotation.x = -Math.PI / 2; s.rotation.z = rr(0, 6); s.position.set(x, y + 0.02, z); G.scene.add(s);
    G.inter.push({ type: 'doc', id, x, z, mesh: s });
  }
  G.docAt = docAt;

  function furnish() {
    // Armamentística
    B(272, 578, 290, 780, 2.2, M.metal);
    for (let i = 0; i < 6; i++) G.box(X(281), Z(590 + i * 32), 0.5, 1.2, 0.06, M.rust, { y0: 0.5 + (i % 3) * 0.6, col: false });
    { // bóveda rota
      const vm = { h: 2.6, t: 0.25, m: M.metal, ruin: false, noLintel: true };
      wallH(90, 215, 675, [], vm); wallH(90, 215, 765, [], vm); wallV(90, 675, 765, [], vm); wallV(215, 675, 765, [[722, 30]], vm);
      G.box(X(215) + 0.9, Z(735), 0.15, 1.8, 2.3, M.rust, { ry: 0.9 });
      B(100, 690, 130, 715, 0.8, M.wood); B(150, 740, 200, 760, 0.6, M.wood);
    }
    pile(X(150), Z(610), 1.2, 0.9); B(220, 600, 260, 630, 0.7, M.wood);
    // Casilleros: dos filas, se puede esconder
    for (let i = 0; i < 15; i++) { const x = X(318) + i * 0.72; if (i === 6 || i === 7) continue; locker(x, Z(658), 1); G.lockers.push(1); }
    for (let i = 0; i < 15; i++) { const x = X(318) + i * 0.72; if (i === 11) continue; locker(x, Z(730), -1); }
    G.addCol(X(318) - 0.35, Z(658) - 0.25, X(318) + 4 * 0.72 + 0.35, Z(658) + 0.25, 0, 2);
    G.addCol(X(318) + 8 * 0.72 - 0.35, Z(658) - 0.25, X(318) + 14 * 0.72 + 0.35, Z(658) + 0.25, 0, 2);
    G.addCol(X(318) - 0.35, Z(730) - 0.25, X(318) + 10 * 0.72 + 0.35, Z(730) + 0.25, 0, 2);
    G.addCol(X(318) + 12 * 0.72 - 0.35, Z(730) - 0.25, X(318) + 14 * 0.72 + 0.35, Z(730) + 0.25, 0, 2);
    B(330, 690, 475, 698, 0.45, M.wood);
    pile(X(470), Z(600), 0.9, 0.5);
    // Baños
    for (const [a, b] of [[500, 625], [625, 750]]) {
      for (let i = 0; i < 3; i++) {
        const x = X(a + 18 + i * 28);
        G.box(x, Z(745), 0.45, 0.6, 0.45, M.conc);
        if (i < 2) G.box(x + 0.9, Z(735), 0.06, 1.6, 2.0, M.metal, { y0: 0.2 });
      }
      B(b - 20, 590, b - 6, 760, 0.85, M.conc);
      pile(X(a + 60), Z(640), 0.7, 0.3);
    }
    // Esclusa: rejas rotas
    for (const py of [668, 730]) {
      for (let i = 0; i < 18; i++) { if (i > 7 && i < 12) continue; G.box(X(752) + i * 0.3, Z(py), 0.06, 0.06, 3.0, M.rust, { col: false }); }
      G.addCol(X(752), Z(py) - 0.1, X(752) + 7 * 0.3, Z(py) + 0.1, 0, 3, 'see');
      G.addCol(X(752) + 12 * 0.3, Z(py) - 0.1, X(838), Z(py) + 0.1, 0, 3, 'see');
      G.box((X(750) + X(838)) / 2, Z(py), 5.4, 0.1, 0.12, M.rust, { y0: 2.9, col: false });
    }
    G.box(X(795) + 0.6, Z(700), 1.2, 0.08, 2.6, M.rust, { rz: 1.2, ry: 0.4, col: false, y0: 0.1 });
    // Comedor
    const tables = [[907, 658], [1020, 658], [907, 707], [1020, 707], [907, 758], [1020, 758]];
    tables.forEach(([px, py], i) => {
      const ry = i === 3 ? 0.5 : i === 4 ? -0.3 : 0;
      if (i === 1) { G.box(X(px), Z(py), 5.2, 0.1, 0.9, M.woodOut === 0 ? M.wood : M.wood, { ry: 0.08 }); return; } // volcada
      G.box(X(px), Z(py), 5.2, 1.0, 0.75, M.wood, { ry });
      if (!ry) { G.box(X(px), Z(py) - 0.85, 5.0, 0.3, 0.45, M.wood); G.box(X(px), Z(py) + 0.85, 5.0, 0.3, 0.45, M.wood); }
    });
    pile(X(960), Z(600), 1.1, 0.6);
    // Cocina
    B(1170, 570, 1240, 592, 0.95, M.metal); B(1240, 570, 1262, 780, 0.95, M.metal);
    B(1108, 695, 1220, 733, 0.95, M.metal);
    for (let i = 0; i < 4; i++) G.add(new THREE.CylinderGeometry(0.18, 0.15, 0.3, 6), M.rust, X(1120 + i * 28), 1.1, Z(714));
    pile(X(1140), Z(620), 1, 0.4);
    // Enfermería
    for (const px of [1395, 1435, 1475]) bed(X(px + 12), Z(612), 0);
    for (let i = 0; i < 14; i++) if (i % 4 !== 1) G.box(X(1385) + i * 0.62, Z(667), 0.5, 0.04, 1.9, M.rock, { y0: 0.3, col: false, ry: rr(-0.3, 0.3) });
    B(1285, 703, 1365, 735, 0.8, M.wood); B(1480, 700, 1505, 780, 1.9, M.metal);
    pile(X(1310), Z(600), 0.8, 0.5);
    bulb(X(1390), Z(720), 0.9);
    // Pasillo
    bulb(X(380), Z(829), 0.8); bulb(X(990), Z(829), 0.7);
    pile(X(300), Z(815), 0.9, 0.3); pile(X(720), Z(845), 1.1, 0.8); pile(X(1120), Z(812), 0.9, 0.45); pile(X(1420), Z(845), 1.0, 0.9);
    G.box(X(880), Z(825), 4.5, 0.25, 0.25, M.wood, { y0: 0.05, ry: 0.4, col: false });
    for (let i = 0; i < 10; i++) debris(X(rr(100, 1490)), Z(rr(800, 860)), 0.5, 3, M.rock);
    // tubería caída
    G.add(new THREE.CylinderGeometry(0.12, 0.12, 7, 6), M.rust, X(560), 1.9, Z(829), { rz: Math.PI / 2 - 0.35 });
    // Sala de visitas: cabinas con vidrio roto (reja)
    for (let i = 0; i < 5; i++) {
      const x = X(110 + i * 45);
      G.box(x, Z(985), 0.35, 0.35, 0.45, M.metal); G.box(x, Z(1030), 0.35, 0.35, 0.45, M.metal);
      if (i < 4) G.box(x + 1.4, Z(1007), 0.08, 1.2, 1.8, M.conc);
    }
    G.box(X(197), Z(1007), (320 - 90) / 16, 0.4, 1.0, M.conc, { col: false });
    G.addCol(X(130), Z(1007) - 0.2, X(320), Z(1007) + 0.2, 0, 2.4, 'see');
    for (let i = 0; i < 26; i++) if (i > 4) G.box(X(90) + i * 0.55, Z(1007), 0.04, 0.04, 1.3, M.metal, { y0: 1.0, col: false });
    // Control y revisión
    B(370, 965, 380, 1005, 2.2, M.metal); B(440, 965, 450, 1005, 2.2, M.metal); B(370, 960, 450, 968, 0.2, M.metal, { y0: 2.2, col: false });
    B(333, 1048, 492, 1072, 0.9, M.metal); B(360, 1046, 420, 1074, 0.5, M.dark, { y0: 0.9, col: false });
    // viga que solo deja pasar arrastrándose (puerta Control–Vestíbulo)
    beam(X(500), Z(950), 2.6, false);
    // Vestíbulo
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.1 + (i / 6) * 0.8), cx = X(673) + Math.cos(a) * 5, cz = Z(915) + Math.sin(a) * 2.4; G.box(cx, cz, 1.7, 0.6, 1.05, M.wood, { ry: -a + Math.PI / 2 }); }
    B(515, 980, 530, 1080, 0.45, M.wood); B(810, 980, 825, 1080, 0.45, M.wood);
    G.add(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 7), M.conc, X(812), 0.3, Z(897));
    pile(X(560), Z(905), 1.0, 0.6); pile(X(780), Z(1060), 0.8, 0.4);
    // Escaleras a planta alta (bloqueadas)
    for (let i = 0; i < 12; i++) G.box(X(905), Z(1090) - i * 0.6, 3.6, 0.6, 0.25 + i * 0.26, M.conc);
    pile(X(908), Z(880), 1.2, 2.2, M.rock);
    G.inter.push({ type: 'msg', x: X(908), z: Z(860), text: 'Los escombros tapan la escalera a la planta alta. (Planta alta: próximamente)' });
    // Elevador (puertas cerradas)
    G.box(X(1032), Z(870), 2.2, 0.2, 2.4, M.metal);
    G.box(X(1032), Z(869.5), 0.04, 0.22, 2.4, M.dark, { col: false });
    B(985, 880, 1075, 1090, 0.1, M.dark, { col: false, y0: 0.02 });
    G.inter.push({ type: 'msg', x: X(1032), z: Z(856), text: 'El elevador no tiene energía. Las puertas no ceden.' });
    // Escaleras a sótano: fosa con escalones y reja cerrada
    for (let i = 0; i < 10; i++) G.box(X(1155), Z(975) + i * 0.6, X(1200) - X(1110), 0.6, 0.25, M.conc, { y0: -0.3 - i * 0.28, col: false });
    G.box(X(1155), Z(1030), X(1200) - X(1110), 7, 0.1, M.dark, { y0: -3.3, col: false });
    G.addCol(X(1110), Z(960), X(1200), Z(1100), -4, 3);
    G.box(X(1110) - 0.1, Z(1030), 0.2, 4.4, 1.0, M.conc, { col: false }); G.box(X(1200) + 0.1, Z(1030), 0.2, 4.4, 1.0, M.conc, { col: false });
    {
      const grp = new THREE.Group();
      for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(G.boxGeo(0.06, 2.4, 0.06), M.rust); b.position.set(-0.96 + i * 0.24, 1.2, 0); grp.add(b); }
      for (const y of [0.3, 1.3, 2.3]) { const b = new THREE.Mesh(G.boxGeo(2.0, 0.08, 0.08), M.rust); b.position.y = y; grp.add(b); }
      const lock = new THREE.Mesh(G.boxGeo(0.18, 0.22, 0.12), M.metal); lock.position.set(0.5, 1.2, -0.06); grp.add(lock);
      grp.position.set(X(1156), 0, Z(868)); G.scene.add(grp);
      const col = G.addCol(X(1156) - 1.05, Z(868) - 0.2, X(1156) + 1.05, Z(868) + 0.2, 0, 3, 'see');
      G.inter.push({ type: 'door', id: 'sot', x: X(1156), z: Z(856), mesh: grp, col, need: 'llave_sot', text: 'Una reja con candado nuevo cierra la escalera al sótano.' });
    }
    // CCTV
    B(1235, 980, 1360, 1000, 0.85, M.metal);
    for (let i = 0; i < 5; i++) { G.box(X(1245 + i * 25), Z(988), 0.9, 0.5, 0.65, M.metal, { y0: 0.85, col: false }); G.box(X(1245 + i * 25), Z(988) - 0.26, 0.75, 0.02, 0.5, M.screen, { y0: 0.93, col: false }); }
    G.box(X(1280), Z(1030), 0.5, 0.5, 0.5, M.metal); G.box(X(1320), Z(1035), 0.5, 0.5, 0.5, M.metal, { ry: 0.6 });
    { const L = new THREE.PointLight(0x7fd08a, 0.6, 6, 2); L.position.set(X(1295), 1.3, Z(1010)); G.scene.add(L); G.lights.push({ L, base: 0.6, ph: 3, tv: true }); }
    // Dirección (puerta cerrada)
    B(1392, 988, 1480, 1022, 0.8, M.wood); B(1492, 940, 1505, 1075, 2.2, M.wood);
    G.box(X(1412), Z(1040), 0.5, 0.5, 0.5, M.wood); G.box(X(1440), Z(960), 0.5, 0.5, 0.5, M.wood); G.box(X(1470), Z(960), 0.5, 0.5, 0.5, M.wood, { ry: 0.5 });
    {
      const door = G.box(X(1462), Z(868), 2.0, 0.12, 2.35, M.wood, { dyn: true, tag: 'see' });
      door.userData.col.tag = null;
      G.inter.push({ type: 'door', id: 'dir', x: X(1462), z: Z(856), mesh: door, col: door.userData.col, need: 'llave_dir', text: 'La puerta de la Dirección está cerrada con llave.' });
    }
    // Entrada principal: puerta reventada
    G.box(X(675) - 1.6, Z(1100) + 0.9, 1.3, 0.1, 2.3, M.metal, { ry: 0.9, col: false, y0: 0 });

    // Documentos
    docAt('traslado', X(673), 1.05, Z(905));
    docAt('carta', X(160), 0.45, Z(985));
    docAt('guardia', X(400), 0.45, Z(694));
    docAt('raciones', X(1020), 0.75, Z(707));
    docAt('doctor', X(1320), 0.8, Z(718));
    docAt('cinta', X(1300), 0.85, Z(990));
    docAt('director', X(1436), 0.8, Z(1005));
  }
})();
