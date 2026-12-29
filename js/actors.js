'use strict';
// Modelos low-poly del operativo (jugador) y del prisionero, más la IA del prisionero.
(function () {
  const T = G.T;
  const am = (tex, o) => G.mat(tex, o, false);
  const MA = {
    cloth: am(T.cloth), olive: am(T.olive), black: am(null, { color: 0x2e2b27 }), lens: am(null, { color: 0x3a2a10, emissive: 0x6a4a18 }),
    steel: am(T.metal), flesh: am(T.sick), pink: am(T.gown), band: am(T.cloth, { color: 0xffe8c0 }), sore: am(null, { color: 0x6e1c14 }), pus: am(null, { color: 0x9a8a3a }), blind: am(null, { color: 0xb8b48a, emissive: 0x5a5836 }), mouth: am(null, { color: 0x2a0a06 }), teeth: am(null, { color: 0x9a8a50 }),
    eye: am(null, { color: 0x080404, emissive: 0x200404 }), wood: am(T.wood), bell: am(null, { color: 0x8a7030, emissive: 0x201808 }), blood: G.fogMat(new THREE.MeshBasicMaterial({ color: 0x5a0a06 })),
  };
  const box = (w, h, d) => G.boxGeo(w, h, d, 0.5);
  function part(geo, m, x, y, z, p) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; p.add(me); return me; }
  function cyl(rt, rb, h, s) { return new THREE.CylinderGeometry(rt, rb, h, s || 7); }

  // ---------- Operativo con máscara de gas ----------
  G.buildPlayer = function () {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const leg = (sx) => {
      const g = new THREE.Group(); g.position.set(sx * 0.12, 0.92, 0); body.add(g);
      part(box(0.17, 0.48, 0.2), MA.cloth, 0, -0.24, 0, g);
      part(box(0.19, 0.16, 0.08), MA.black, 0, -0.5, -0.1, g);
      part(box(0.15, 0.36, 0.17), MA.cloth, 0, -0.66, 0, g);
      part(box(0.18, 0.13, 0.3), MA.black, 0, -0.86, -0.05, g);
      return g;
    };
    const legL = leg(-1), legR = leg(1);
    part(box(0.42, 0.55, 0.25), MA.cloth, 0, 1.2, 0, body);
    part(box(0.48, 0.46, 0.33), MA.black, 0, 1.24, 0, body);
    for (const x of [-0.14, 0, 0.14]) part(box(0.11, 0.14, 0.06), MA.olive, x, 1.12, -0.18, body);
    part(box(0.18, 0.1, 0.05), MA.olive, 0.13, 1.38, -0.18, body);
    part(box(0.44, 0.1, 0.28), MA.olive, 0, 0.97, 0, body);
    const arm = (sx) => {
      const g = new THREE.Group(); g.position.set(sx * 0.31, 1.44, 0); body.add(g);
      part(box(0.14, 0.32, 0.15), MA.cloth, 0, -0.16, 0, g);
      part(box(0.16, 0.12, 0.16), MA.black, 0, -0.04, 0, g);
      part(box(0.12, 0.28, 0.13), MA.cloth, 0, -0.44, 0, g);
      part(box(0.12, 0.1, 0.13), MA.black, 0, -0.62, 0, g);
      return g;
    };
    const armL = arm(-1), armR = arm(1);
    const head = new THREE.Group(); head.position.set(0, 1.56, 0); body.add(head);
    part(box(0.13, 0.08, 0.13), MA.cloth, 0, -0.02, 0, head);
    const helm = new THREE.SphereGeometry(0.17, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2); part(helm, MA.olive, 0, 0.12, 0.01, head);
    part(cyl(0.18, 0.18, 0.03, 8), MA.olive, 0, 0.12, 0.01, head);
    part(box(0.25, 0.2, 0.18), MA.black, 0, 0.06, -0.02, head);
    for (const x of [-0.065, 0.065]) { const l = part(cyl(0.05, 0.05, 0.04, 8), MA.lens, x, 0.09, -0.12, head); l.rotation.x = Math.PI / 2; }
    const f = part(cyl(0.065, 0.065, 0.1, 8), MA.steel, 0, -0.02, -0.15, head); f.rotation.x = Math.PI / 2;
    for (const x of [-0.08, 0.08]) { const h = part(cyl(0.02, 0.02, 0.32, 4), MA.black, x, -0.12, -0.12, head); h.rotation.x = 0.5; }
    // linterna en el hombro
    part(box(0.06, 0.06, 0.14), MA.steel, -0.2, 1.42, -0.16, body);
    // Armas en la mano derecha. En el marco del brazo, -y apunta hacia la mano (adelante al apuntar) y +z queda hacia abajo.
    const hand = new THREE.Group(); hand.position.set(0, -0.66, 0); armR.add(hand);
    const pistol = new THREE.Group(); hand.add(pistol);
    part(box(0.05, 0.27, 0.07), MA.black, 0, -0.1, -0.01, pistol);
    part(box(0.045, 0.05, 0.15), MA.black, 0, 0.02, 0.08, pistol);
    part(box(0.03, 0.03, 0.03), MA.steel, 0, -0.24, -0.04, pistol);
    const shotgun = new THREE.Group(); hand.add(shotgun);
    part(box(0.05, 0.8, 0.05), MA.steel, 0, -0.32, -0.02, shotgun);
    part(box(0.06, 0.34, 0.06), MA.wood, 0, -0.26, 0.05, shotgun);
    part(box(0.07, 0.36, 0.1), MA.wood, 0, 0.2, 0.04, shotgun);
    part(box(0.04, 0.06, 0.12), MA.black, 0, 0.02, 0.08, shotgun);
    const knife = new THREE.Group(); hand.add(knife);
    part(box(0.03, 0.1, 0.04), MA.black, 0, 0, 0, knife);
    part(box(0.015, 0.24, 0.04), MA.steel, 0, -0.17, 0, knife);
    return { root, body, legL, legR, armL, armR, head, pistol, shotgun, knife };
  };
  G.animPlayer = function (m, P, dt) {
    const mv = P.moveAmt, ph = P.walkPh;
    let sw = Math.sin(ph) * 0.7 * mv;
    m.body.rotation.x = 0; m.body.position.set(0, 0, 0); m.body.scale.set(1, 1, 1); m.armL.rotation.set(0, 0, 0); m.armR.rotation.set(0, 0, 0);
    if (P.stance === 'prone') {
      m.body.rotation.x = -Math.PI / 2 + 0.05; m.body.position.set(0, 0.16, 0.85);
      sw *= 0.6; m.armL.rotation.x = Math.PI + sw; m.armR.rotation.x = Math.PI - sw; m.legL.rotation.x = sw * 0.4; m.legR.rotation.x = -sw * 0.4;
    } else {
      if (P.stance === 'crouch') { m.body.scale.y = 0.7; m.body.rotation.x = 0.15; }
      m.legL.rotation.x = sw; m.legR.rotation.x = -sw;
      m.armL.rotation.set(-sw * 0.8, 0, 0); m.armR.rotation.set(sw * 0.8, 0, 0);
      // Rotación positiva en x lleva el brazo hacia ADELANTE (el modelo mira hacia -z)
      const w = P.wep, pitch = G.view === 'tp' ? G.clamp(P.pitch, -0.8, 0.8) : 0, kick = G.muzzle > 0 ? 0.18 : 0;
      if (w === 'pistola') {
        if (P.aiming) { m.armR.rotation.set(Math.PI / 2 + pitch + kick, 0, -0.12); m.armL.rotation.set(Math.PI / 2 + pitch + kick - 0.08, 0, 0.42); }
        else { m.armR.rotation.set(0.55 + sw * 0.2, 0, -0.08); }
      } else if (w === 'escopeta') {
        if (P.aiming) { m.armR.rotation.set(Math.PI / 2 - 0.25 + pitch + kick, 0, -0.05); m.armL.rotation.set(Math.PI / 2 + 0.05 + pitch + kick, 0, 0.5); }
        else { m.armR.rotation.set(0.55, 0, -0.1); m.armL.rotation.set(0.95, 0, 0.55); }
      } else if (w === 'cuchillo') m.armR.rotation.x = 0.35 + sw * 0.5;
      if (P.atkAnim > 0 && w !== 'pistola' && w !== 'escopeta') m.armR.rotation.x = 1.7 - (1 - P.atkAnim) * 1.3;
      if (P.vy > 0.5 || P.y > 0.1) { m.legL.rotation.x = 0.5; m.legR.rotation.x = -0.3; }
    }
    m.pistol.visible = P.wep === 'pistola'; m.shotgun.visible = P.wep === 'escopeta'; m.knife.visible = P.wep === 'cuchillo';
  };

  // ---------- Modelo en primera persona ----------
  G.buildViewModel = function () {
    const vm = new THREE.Group();
    const mk = (geo, col, x, y, z) => { const me = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, depthTest: false, fog: false })); me.position.set(x, y, z); me.renderOrder = 999; vm.add(me); return me; };
    const arm = mk(new THREE.BoxGeometry(0.08, 0.08, 0.4), 0x1e1c1a, 0.22, -0.2, -0.3);
    const glove = mk(new THREE.BoxGeometry(0.09, 0.09, 0.1), 0x141210, 0.22, -0.19, -0.52);
    const knife = mk(new THREE.BoxGeometry(0.015, 0.03, 0.24), 0x9a988e, 0.22, -0.16, -0.66);
    const pistol = new THREE.Group(); vm.add(pistol);
    for (const [w, h, d, x, y, z, c] of [[0.05, 0.06, 0.26, 0, 0, 0, 0x2a2826], [0.04, 0.12, 0.05, 0, -0.07, 0.07, 0x1a1816]]) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c, depthTest: false, fog: false })); me.position.set(x, y, z); me.renderOrder = 999; pistol.add(me); }
    pistol.position.set(0.2, -0.14, -0.55);
    const shotgun = new THREE.Group(); vm.add(shotgun);
    for (const [w, h, d, x, y, z, c] of [[0.05, 0.06, 0.7, 0, 0, -0.1, 0x3a3832], [0.07, 0.09, 0.3, 0, -0.03, 0.25, 0x4a3020]]) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c, depthTest: false, fog: false })); me.position.set(x, y, z); me.renderOrder = 999; shotgun.add(me); }
    shotgun.position.set(0.18, -0.17, -0.5);
    const lArm = mk(new THREE.BoxGeometry(0.08, 0.08, 0.36), 0x1e1c1a, -0.24, -0.22, -0.32);
    const lighter = mk(new THREE.BoxGeometry(0.04, 0.06, 0.03), 0x7a3a1c, -0.24, -0.15, -0.5);
    const flame = mk(new THREE.BoxGeometry(0.02, 0.05, 0.02), 0xffb040, -0.24, -0.09, -0.5);
    return { vm, arm, glove, knife, pistol, shotgun, lArm, lighter, flame, mats: [arm, glove, knife, lArm, lighter] };
  };

  // ---------- Prisionero ----------
  // Interno enfermo: alto, encorvado y en los huesos, con la bata rasgada, vendas, tumores y la mandíbula suelta. Cada uno sale distinto.
  function buildPrisoner(id) {
    const r = G.rng(id * 977 + 31), side = r() < 0.5 ? -1 : 1, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const ball = (R, m, x, y, z, p, sx, sy, sz) => { const b = part(new THREE.SphereGeometry(R, 7, 5), m, x, y, z, p); b.scale.set(sx || 1, sy || 1, sz || 1); return b; };
    root.scale.set(0.94 + r() * 0.12, 0.97 + r() * 0.06, 0.94 + r() * 0.12);
    const leg = (sx) => {
      const g = new THREE.Group(); g.position.set(sx * 0.11, 0.86, 0); body.add(g);
      part(box(0.1, 0.42, 0.11), MA.flesh, 0, -0.2, 0, g); ball(0.07, MA.flesh, 0, -0.42, -0.01, g); part(box(0.075, 0.38, 0.08), MA.flesh, 0, -0.62, 0.01, g); part(box(0.1, 0.06, 0.24), MA.flesh, 0, -0.83, -0.05, g);
      if (sx === side) part(box(0.1, 0.16, 0.105), MA.band, 0, -0.62, 0.01, g); else ball(0.035, MA.sore, 0.03, -0.55, -0.04, g);
      return g;
    };
    const legL = leg(-1), legR = leg(1);
    // bata rasgada, abierta al frente
    part(cyl(0.2, 0.27, 0.62, 7), MA.pink, 0, 0.98, 0.01, body);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + r(), h = 0.1 + r() * 0.24, s = part(box(0.11, h, 0.02), MA.pink, Math.sin(a) * 0.25, 0.68 - h / 2, Math.cos(a) * 0.25, body); s.rotation.y = a; }
    const chest = new THREE.Group(); chest.position.set(0, 1.26, 0.02); chest.rotation.x = 0.2; body.add(chest);
    part(cyl(0.23, 0.18, 0.34, 7), MA.pink, 0, 0.14, 0, chest); part(box(0.17, 0.32, 0.05), MA.flesh, 0, 0.12, -0.2, chest);
    for (let i = 0; i < 4; i++) part(box(0.16, 0.014, 0.02), MA.mouth, 0, 0.02 + i * 0.065, -0.232, chest); // costillas
    ball(0.15, MA.flesh, side * 0.05, 0.3, 0.12, chest, 1.2, 0.8, 1); for (let i = 0; i < 4; i++) ball(0.03, MA.flesh, 0, 0.36 - i * 0.09, 0.2 + (i === 0 ? 0.03 : 0), chest); // joroba y vértebras
    const arm = (sx) => {
      const g = new THREE.Group(); g.position.set(sx * 0.27, 1.5, 0); body.add(g);
      part(box(0.13, 0.17, 0.14), MA.pink, 0, -0.05, 0, g); part(box(0.075, 0.4, 0.08), MA.flesh, 0, -0.24, 0, g); ball(0.05, MA.flesh, 0, -0.44, 0, g); part(box(0.065, 0.38, 0.065), MA.flesh, 0, -0.63, 0, g); part(box(0.09, 0.1, 0.05), MA.flesh, 0, -0.86, 0, g);
      for (let i = -1; i <= 1; i++) { const f = part(box(0.02, 0.17, 0.02), i ? MA.flesh : MA.sore, i * 0.034, -0.98, -0.02, g); f.rotation.x = 0.25; }
      if (sx !== side) part(box(0.085, 0.2, 0.085), MA.band, 0, -0.62, 0, g); else for (let i = 0; i < 3; i++) ball(0.022 + r() * 0.015, i % 2 ? MA.pus : MA.sore, 0.03, -0.2 - i * 0.16, -0.035, g);
      return g;
    };
    const armL = arm(-1), armR = arm(1);
    const neck = part(cyl(0.05, 0.065, 0.2, 6), MA.flesh, 0, 1.6, -0.05, body); neck.rotation.x = 0.35;
    const head = new THREE.Group(); head.position.set(0, 1.64, -0.09); body.add(head);
    ball(0.15, MA.flesh, 0, 0.19, 0, head, 0.92, 1.2, 1.05); ball(0.13, MA.flesh, side * 0.03, 0.31, 0.12, head, 0.9, 0.95, 1.25); // cráneo estirado hacia atrás
    for (let i = 0, n = 2 + ((r() * 3) | 0); i < n; i++) { const a = r() * 3 - 0.4; ball(0.035 + r() * 0.04, i % 2 ? MA.sore : MA.flesh, Math.cos(a) * 0.12, 0.2 + r() * 0.2, 0.02 + r() * 0.16, head); }
    part(box(0.17, 0.05, 0.05), MA.flesh, 0, 0.25, -0.13, head); // ceño
    for (const x of [-0.06, 0.06]) { part(box(0.075, 0.065, 0.03), MA.mouth, x, 0.2, -0.142, head); if (Math.sign(x) !== side || r() < 0.5) ball(0.02, MA.blind, x, 0.2, -0.155, head); }
    part(box(0.035, 0.05, 0.03), MA.mouth, 0, 0.135, -0.15, head); // sin nariz
    part(box(0.12, 0.13, 0.05), MA.mouth, 0, 0.035, -0.115, head); part(box(0.11, 0.022, 0.025), MA.teeth, 0, 0.095, -0.14, head);
    const jaw = part(box(0.15, 0.045, 0.14), MA.flesh, side * 0.02, -0.05, -0.09, head); jaw.rotation.set(0.35, 0, side * 0.16); part(box(0.1, 0.022, 0.022), MA.teeth, side * 0.02, -0.02, -0.145, head); part(box(0.03, 0.15, 0.015), MA.sore, side * 0.04, -0.09, -0.16, head);
    if (r() < 0.65) { const b = part(box(0.3, 0.06, 0.33), MA.band, 0, 0.3, 0.02, head); b.rotation.z = side * 0.3; }
    part(cyl(0.085, 0.085, 0.03, 7), MA.black, 0, -0.07, 0.02, head); const bell = ball(0.035, MA.bell, 0, -0.12, -0.08, head); // cascabel al cuello
    return { root, body, legL, legR, armL, armR, head, bell };
  }

  // Aviso antes del golpe: parte del intervalo entre ataques, no se suma
  const windup = () => Math.min(0.7, G.diff().cd * 0.6);
  const ST = { patrol: 1.0, investigate: 1.5, chase: 2.85, search: 1.3, hunt: 1.9, leave: 2.0 };
  class Prisoner {
    constructor(id, x, z) {
      this.id = id; this.x = x; this.z = z; this.home = { x, z }; this.hp = 100; this.dead = false;
      this.state = 'patrol'; this.face = Math.random() * 6.28; this.path = null; this.pi = 0; this.repath = 0;
      this.atkCd = 2; this.wind = 0; this.regenT = 30; this.lost = 0; this.searchT = 0; this.stun = 0;
      this.bellT = Math.random() * 3; this.groanT = 5 + Math.random() * 10; this.walkPh = 0; this.goal = null; this.seen = false; this.fall = 0;
      this.m = buildPrisoner(id); this.m.root.position.set(x, 0, z); G.scene.add(this.m.root);
    }
    get y() { return G.floorY(this.x, this.z); }
    headPos() { return new THREE.Vector3(this.x, this.y + (this.dead ? 0.3 : 1.82), this.z); }
    damage(d, head, from) {
      if (this.dead) return;
      this.hp -= d; this.stun = 0.35; this.wind = 0;
      G.A.play('ehurt', this.x, this.z);
      G.blood(this.x, this.y + (head ? 1.8 : 1.0), this.z, head ? 14 : 8);
      if (from) { const dx = this.x - from.x, dz = this.z - from.z, L = Math.hypot(dx, dz) || 1; this.x += (dx / L) * 0.25; this.z += (dz / L) * 0.25; }
      if (this.hp <= 0) { this.hp = 0; this.dead = true; this.state = 'dead'; G.A.play('edie', this.x, this.z); G.onKill && G.onKill(this); return; }
      this.alert(G.P.x, G.P.z, true);
    }
    alert(x, z, sure) {
      if (this.dead) return;
      if (sure) { if (this.state !== 'chase') { G.A.play('groan', this.x, this.z); G.P.adr = Math.min(100, G.P.adr + 6); } this.state = 'chase'; this.lost = 0; this.last = { x, z }; }
      else if (this.state !== 'chase' && this.state !== 'hunt') { this.state = 'investigate'; this.goal = { x, z }; this.invSpd = 1.5; this.path = null; this.repath = 0; }
    }
    // Ruido del jugador. Cerca: va directo al origen y rápido. Lejos: se acerca solo una parte del camino, más lento.
    hear(x, z, near) {
      if (this.dead || this.state === 'chase' || this.state === 'hunt') return;
      if (near) { this.alert(x, z, false); this.invSpd = 2.1; return; }
      if (this.state === 'investigate' && this.invSpd > 1.5) return;
      const g = randomNear(this.x + (x - this.x) * 0.45, this.z + (z - this.z) * 0.45, 2.5); if (!g) return;
      this.alert(g.x, g.z, false); this.invSpd = 1.3;
    }
    // El jugador se escondió sin que lo viera entrar: revisa los casilleros o pierde el interés, según la distancia que sacó
    loseTo(l) {
      const d = Math.hypot(this.x - l.x, this.z - l.z), r = G.roomAt(l.x, l.z);
      this.last = { x: l.x, z: l.z }; this.path = null; this.repath = 0; this.wind = 0; this.away = r;
      if (Math.random() < G.clamp((d - 6) / 12, 0.1, 0.9)) { this.state = 'search'; this.searchT = 5; this.goal = null; this.last = { x: this.x, z: this.z }; }
      else { this.state = 'hunt'; this.spot = { x: l.x, z: l.z }; this.huntT = 10; this.arrived = false; this.goal = null; this.tries = 25; }
    }
    canSee() {
      const P = G.P; if (P.hidden) return P.hiddenSeen.has(this.id);
      const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz);
      let range = P.flash ? 19 : P.lighter ? 12 : 7;
      const room = G.roomAt(P.x, P.z); if (room && room.out) range = Math.max(range, 11);
      if (P.stance === 'crouch') range *= 0.65; else if (P.stance === 'prone') range *= 0.45;
      if (this.state === 'chase') range = Math.max(range, 13);
      if (d > range) return false;
      const fx = -Math.sin(this.face), fz = -Math.cos(this.face), dot = (dx * fx + dz * fz) / (d || 1);
      if (d > 2.2 && dot < 0.35 && this.state !== 'chase') return false;
      return G.los(this.x, this.z, P.x, P.z);
    }
    moveTo(tx, tz, spd, dt) {
      const P = { x: this.x, z: this.z };
      if (G.walkLine(this.x, this.z, tx, tz)) { this.path = [{ x: tx, z: tz }]; this.pi = 0; }
      else if (!this.path || this.repath <= 0) { this.path = G.findPath(this.x, this.z, tx, tz); this.pi = 1; this.repath = this.path && this.path.partial ? 2.2 + Math.random() : 0.8; }
      if (!this.path || !this.path.length) return true;
      let wp = this.path[Math.min(this.pi, this.path.length - 1)];
      let dx = wp.x - this.x, dz = wp.z - this.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { if (this.pi < this.path.length - 1) { this.pi++; wp = this.path[this.pi]; dx = wp.x - this.x; dz = wp.z - this.z; d = Math.hypot(dx, dz); } else return true; }
      if (d > 0.01) {
        const s = Math.min(d, spd * dt);
        P.x += (dx / d) * s; P.z += (dz / d) * s;
        const tf = Math.atan2(-dx, -dz); let df = tf - this.face; df = Math.atan2(Math.sin(df), Math.cos(df)); this.face += df * Math.min(1, dt * 6);
      }
      { const y = this.y; G.collide(P, 0.32, y, y + 1.9); }
      this.x = P.x; this.z = P.z; this.walkPh += dt * spd * 3.2;
      return false;
    }
    update(dt) {
      const m = this.m;
      if (this.dead) {
        this.fall = Math.min(1, this.fall + dt * 2);
        m.body.rotation.x = this.fall * 1.5; m.body.position.y = -this.fall * 0.05; m.root.position.set(this.x, this.y, this.z); m.root.rotation.y = this.face;
        return;
      }
      const P = G.P;
      this.repath -= dt; this.atkCd -= dt; this.bellT -= dt; this.groanT -= dt;
      this.regenT -= dt; if (this.regenT <= 0) { this.regenT = 30; this.hp = Math.min(100, this.hp + 5); }
      const dx = P.x - this.x, dz = P.z - this.z, dist = Math.hypot(dx, dz);
      const sees = P.dead ? false : this.canSee();
      const thru = dist < 2.2 && !P.hidden && G.gateBetween(this.x, this.z, P.x, P.z); // una reja cerrada de por medio
      if (sees) { if (this.state !== 'chase') { G.A.play('groan', this.x, this.z); P.adr = Math.min(100, P.adr + 8); } this.state = 'chase'; this.lost = 0; this.last = { x: P.x, z: P.z }; }
      let moving = false, spd = ST[this.state] || 1;
      if (this.stun > 0) { this.stun -= dt; }
      else if (this.wind > 0) {
        this.wind -= dt; this.face = Math.atan2(-dx, -dz);
        if (this.wind <= 0) {
          this.atkCd = G.diff().cd - windup(); // de golpe a golpe pasa exactamente cd
          const reach = P.hidden ? 1.6 : 1.9;
          if (dist < reach && !P.dead && (P.hidden ? sees : !thru)) { G.hurtPlayer(10 * G.diff().e, this); G.A.play('punch', P.x, P.z); }
          else G.A.play('swing', this.x, this.z);
        }
      } else if (this.state === 'chase') {
        const tgt = sees ? (P.hidden ? { x: P.hidden.x, z: P.hidden.z } : { x: P.x, z: P.z }) : this.last;
        if (dist < 1.45 && sees && !thru) { if (this.atkCd <= 0) { this.wind = this.windMax = windup(); if (G.diff().cd >= 1 || Math.random() < 0.3) G.A.play('groan', this.x, this.z); } }
        else if (tgt) { moving = !this.moveTo(tgt.x, tgt.z, spd, dt) || moving; if (!moving && !sees) this.lost += dt * 3; moving = true; }
        if (!sees) { this.lost += dt; if (this.lost > 6) { this.state = 'search'; this.searchT = 9; this.goal = null; P.hiddenSeen.delete(this.id); } }
      } else if (this.state === 'hunt') {
        // Llega al escondite, revisa 10 segundos y se va del cuarto
        if (!this.arrived) { this.tries -= dt; if (this.moveTo(this.spot.x, this.spot.z, spd, dt) || Math.hypot(this.spot.x - this.x, this.spot.z - this.z) < 0.9 || this.tries <= 0) { this.arrived = true; this.look = 0; } moving = !this.arrived; }
        else {
          this.huntT -= dt; this.look -= dt;
          if (this.look <= 0) { this.look = 1.4 + Math.random() * 1.6; this.goal = Math.random() < 0.6 ? randomNear(this.spot.x, this.spot.z, 2.6) : null; this.path = null; this.repath = 0; this.turn = this.face + (Math.random() - 0.5) * 3; }
          if (this.goal) { if (this.moveTo(this.goal.x, this.goal.z, 1.0, dt)) this.goal = null; moving = true; } else this.face += (this.turn - this.face) * Math.min(1, dt * 2);
          if (this.huntT <= 0) { this.state = 'leave'; this.goal = null; this.tries = 30; G.A.play('groan', this.x, this.z); }
        }
      } else if (this.state === 'leave') {
        // Meta en otro cuarto al que sí pueda llegar (sin rejas cerradas de por medio)
        if (!this.goal) {
          this.goal = wayOut(this); this.path = null; this.repath = 0;
          if (!this.goal) this.goal = this.home;
        }
        this.tries -= dt; moving = true;
        if (this.moveTo(this.goal.x, this.goal.z, spd, dt) || this.tries <= 0) { this.state = 'patrol'; this.home = { x: this.x, z: this.z }; this.goal = null; }
      } else if (this.state === 'investigate' || this.state === 'search') {
        if (this.state === 'search') { this.searchT -= dt; if (this.searchT <= 0) { this.state = 'patrol'; this.goal = null; } }
        if (!this.goal) { const c = this.last || this; this.goal = randomNear(c.x, c.z, 5); this.path = null; }
        if (this.goal) { if (this.moveTo(this.goal.x, this.goal.z, this.state === 'investigate' ? this.invSpd || spd : spd, dt)) { if (this.state === 'investigate') { this.state = 'search'; this.searchT = 6; this.last = this.goal; } this.goal = null; } moving = true; }
      } else {
        if (!this.goal || Math.random() < 0.002) { this.goal = randomNear(this.home.x, this.home.z, 11); if (this.goal && G.calm(this.goal.x, this.goal.z)) this.goal = null; this.path = null; this.idle = 1 + Math.random() * 3; }
        if (this.idle > 0) this.idle -= dt;
        else if (this.goal && this.moveTo(this.goal.x, this.goal.z, spd, dt)) this.goal = null;
        moving = this.idle <= 0;
      }
      // En isométrica solo se dibuja a los que el jugador podría ver: detrás de un muro se oyen, pero no aparecen
      if (G.view === 'iso' && dist < 45) { this.losT = (this.losT || 0) - dt; if (this.losT <= 0) { this.losT = 0.15; if (dist < 2.5 || G.los(P.x, P.z, this.x, this.z)) this.shown = 0.6; } this.shown = (this.shown || 0) - dt; m.root.visible = this.shown > 0; } else m.root.visible = dist < 45;
      // separación entre prisioneros
      for (const o of G.enemies) if (o !== this && !o.dead) { const ex = this.x - o.x, ez = this.z - o.z, d = Math.hypot(ex, ez); if (d < 0.7 && d > 0.01) { this.x += (ex / d) * (0.7 - d) * 0.5; this.z += (ez / d) * (0.7 - d) * 0.5; } }
      if (moving && this.bellT <= 0) { this.bellT = 1.6 + Math.random() * 2.5; G.A.play('bell', this.x, this.z); }
      if (this.groanT <= 0) { this.groanT = 8 + Math.random() * 12; if (Math.hypot(dx, dz) < 22) G.A.play('groan', this.x, this.z); }
      // animación
      const sw = moving ? Math.sin(this.walkPh) * 0.5 : 0;
      m.legL.rotation.x = sw; m.legR.rotation.x = -sw;
      m.armL.rotation.x = 0.3 - sw * 0.4; m.armR.rotation.x = 0.3 + sw * 0.4;
      if (this.wind > 0) { m.armL.rotation.x = m.armR.rotation.x = 2.6 - (1 - this.wind / this.windMax) * 1.12; }
      m.body.rotation.x = this.state === 'chase' ? 0.18 : 0.08;
      m.body.position.y = Math.abs(Math.sin(this.walkPh)) * 0.05;
      m.body.rotation.z = moving ? Math.sin(this.walkPh) * 0.07 : 0; // cojea
      const tw = Math.sin(G.time * 0.9 + this.id * 2.3) > 0.93 ? Math.sin(G.time * 47) * 0.22 : 0; // espasmos
      m.head.rotation.z = Math.sin(G.time * 1.3 + this.id) * 0.15 + tw;
      this.vy = this.vy == null ? this.y : this.vy + (this.y - this.vy) * Math.min(1, dt * 10); m.root.position.set(this.x, this.vy, this.z); m.root.rotation.y = this.face;
    }
  }
  // Un punto al azar en otro cuarto, elegido entre todo lo que alcanza a pie con las rejas como están
  function wayOut(e) {
    const { NW, NH, NC, OX, OZ, blk } = G.nav, seen = new Uint8Array(NW * NH); let s = G.cell(e.x, e.z), q = [], pick = null, n = 0;
    if (s < 0) return null; if (blk[s]) { const p = randomNear(e.x, e.z, 1.5); if (!p) return null; s = G.cell(p.x, p.z); }
    seen[s] = 1; q.push(s);
    for (let h = 0; h < q.length && h < 9000; h++) {
      const k = q[h], i = k % NW, j = (k / NW) | 0, x = OX + (i + 0.5) * NC, z = OZ + (j + 0.5) * NC;
      if (h % 5 === 0) { const r = G.roomAt(x, z); if (r && r !== e.away && Math.hypot(x - e.x, z - e.z) > 6 && Math.random() < 1 / ++n) pick = { x, z }; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, m = J * NW + I; if (I >= 0 && J >= 0 && I < NW && J < NH && !seen[m] && !blk[m]) { seen[m] = 1; q.push(m); } }
    }
    return pick;
  }
  function randomNear(x, z, r) {
    for (let i = 0; i < 20; i++) { const a = Math.random() * 6.28, d = Math.random() * r, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (G.walkable(px, pz)) return { x: px, z: pz }; }
    return null;
  }
  G.Prisoner = Prisoner; G.randomNear = randomNear;

  // ---------- Partículas de sangre ----------
  const parts = [];
  G.blood = function (x, y, z, k) {
    for (let i = 0; i < k; i++) {
      const me = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), MA.blood); me.position.set(x, y, z); G.scene.add(me);
      parts.push({ me, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3, vz: (Math.random() - 0.5) * 3, life: 1.5 + Math.random(), f: G.floorY(x, z) + 0.02 });
    }
  };
  G.updateParticles = function (dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; p.vy -= 9.8 * dt;
      p.me.position.x += p.vx * dt; p.me.position.y = Math.max(p.f, p.me.position.y + p.vy * dt); p.me.position.z += p.vz * dt;
      if (p.me.position.y <= p.f) { p.vx *= 0.5; p.vz *= 0.5; p.me.scale.set(2, 0.2, 2); }
      if (p.life <= 0) { G.scene.remove(p.me); p.me.geometry.dispose(); parts.splice(i, 1); }
    }
  };
})();
