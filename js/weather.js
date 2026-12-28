'use strict';
// Clima: lluvia, truenos, relámpagos, bruma y densidad de la niebla según la zona.
(function () {
  const N = 1500, R = 15, TOP = 9;
  let drops, pos, st, mist = [], L = 0, flashT = 9, seq = [], near = 3, far = 26, thunder = [];
  const colIn = new THREE.Color(0x0a0705), colOut = new THREE.Color(0x1d242b), colNv = new THREE.Color(0x000000), colL = new THREE.Color(0x8d9cac), col = new THREE.Color(0x0a0705), tmp = new THREE.Color();
  G.weather = { L: 0, out: 0 };
  // En isométrica la niebla se mide desde el jugador, no desde la cámara
  const FOG = {
    in: { p: [2.5, 26], iso: [8, 26] },
    out: { p: [0.5, 12.5], iso: [3, 15] },   // patios y área de ejercicio: espesa
    nv: { p: [2, 10.8], iso: [2, 10.8] },    // visión nocturna: 6 personajes (6 × 1.8 m)
    title: { p: [4, 42], iso: [4, 42] },
  };
  G.openSky = (x, z) => { const k = G.cell(x, z); return k < 0 || G.sky[k] === 1; };

  // Qué tan abierto está el lugar: 1 al aire libre, 0 en medio del edificio. Baja poco a poco al alejarse de un hueco o de la salida.
  let open = 1, openT = 0;
  G.openness = function (x, z) {
    const room = G.roomAt(x, z); if (!room || room.out) return 1; if (G.openSky(x, z)) return 0.85;
    let near = 13, hits = 0; for (let a = 0; a < 16; a++) for (let d = 1.5; d <= 12; d += 1.5) if (G.openSky(x + Math.cos(a * 0.3927) * d, z + Math.sin(a * 0.3927) * d)) { hits++; near = Math.min(near, d); }
    return Math.min(0.75, 0.55 * Math.max(0, 1 - near / 13) + 0.9 * (hits / 128));
  };
  G.weather.show = (b) => { drops.visible = b; if (!b) for (const m of mist) m.s.visible = false; };
  G.initWeather = function () {
    pos = new Float32Array(N * 6); st = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { st[i * 4] = Math.random() * 2 * R; st[i * 4 + 1] = Math.random() * TOP; st[i * 4 + 2] = Math.random() * 2 * R; st[i * 4 + 3] = 13 + Math.random() * 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    drops = new THREE.LineSegments(g, G.fogMat(new THREE.LineBasicMaterial({ color: 0x9fb2c4, transparent: true, opacity: 0.42, depthWrite: false, fog: true })));
    drops.frustumCulled = false; G.scene.add(drops);
    // Bruma: jirones que flotan a ras del suelo en los exteriores
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = G.rng(77);
    for (let i = 0; i < 26; i++) { const a = 10 + r() * 44, b = 22 + r() * 22, s = 6 + r() * 14, q = x.createRadialGradient(a, b, 0, a, b, s); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }
    x.globalCompositeOperation = 'destination-in'; const e = x.createRadialGradient(32, 32, 8, 32, 32, 32); e.addColorStop(0, '#fff'); e.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = e; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(G.fogMat(new THREE.SpriteMaterial({ map: t, color: 0x55616c, transparent: true, opacity: 0, depthWrite: false, fog: true })));
      s.scale.set(6 + Math.random() * 5, 2.2 + Math.random() * 1.4, 1); G.scene.add(s);
      mist.push({ s, x: Math.random() * 28, z: Math.random() * 28, v: 0.25 + Math.random() * 0.4, o: 0.16 + Math.random() * 0.14 });
    }
  };
  const mod = (a, n) => ((a % n) + n) % n;
  G.updateWeather = function (dt, cx, cz, mode) {
    const P = G.P, iso = mode === 'play' && G.view === 'iso', nv = mode === 'play' && P.nv, title = mode === 'title';
    const room = G.roomAt(cx, cz), out = !room || room.out;
    G.weather.out += ((out ? 1 : 0) - G.weather.out) * Math.min(1, dt * 2.2);
    // Lluvia: cada gota vive en una rejilla fija al mundo que da la vuelta alrededor del jugador
    const bx = cx - R, bz = cz - R;
    for (let i = 0; i < N; i++) {
      const k = i * 4, o = i * 6; st[k + 1] -= st[k + 3] * dt; if (st[k + 1] < 0) { st[k + 1] += TOP; st[k] = Math.random() * 2 * R; st[k + 2] = Math.random() * 2 * R; }
      const x = bx + mod(st[k] - bx, 2 * R), z = bz + mod(st[k + 2] - bz, 2 * R), y = G.openSky(x, z) ? st[k + 1] : -60;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = x + 0.03; pos[o + 4] = y + 0.42; pos[o + 5] = z + 0.015;
    }
    drops.geometry.attributes.position.needsUpdate = true;
    for (const m of mist) {
      m.x += m.v * dt; const x = cx - 14 + mod(m.x - cx + 14, 28), z = cz - 14 + mod(m.z - cz + 14, 28), d = Math.hypot(x - cx, z - cz);
      const on = !nv && G.openSky(x, z) ? m.o * G.clamp((14 - d) / 4, 0, 1) * G.clamp((d - 2) / 3, 0, 1) : 0;
      m.s.material.opacity += (on - m.s.material.opacity) * Math.min(1, dt * 2); m.s.visible = m.s.material.opacity > 0.01; m.s.position.set(x, 0.9, z);
    }
    // Relámpagos: dos o tres destellos y el trueno después, según la distancia
    flashT -= dt;
    if (flashT <= 0) { flashT = 14 + Math.random() * 26; const p = 0.35 + Math.random() * 0.65; seq = [[0, p], [0.13, p * 0.5], [0.24 + Math.random() * 0.2, p]]; thunder.push({ t: 0.3 + (1 - p) * 4, p }); G.weather.next = 0; }
    for (const q of seq) { q[0] -= dt; if (q[0] <= 0 && q[1]) { L = Math.max(L, q[1]); q[1] = 0; } }
    for (const q of thunder) { q.t -= dt; if (q.t <= 0) G.A.play('thunder', q.p * (out ? 1 : 0.6)); } thunder = thunder.filter((q) => q.t > 0);
    L = Math.max(0, L - dt * 3.2 * (0.4 + L)); G.weather.L = L; G.setLightning(L);
    // Niebla
    const f = nv ? FOG.nv : title ? FOG.title : out ? FOG.out : FOG.in, [n0, f0] = iso ? f.iso : f.p, s = nv ? 1 : G.S.fog, k = nv || G.weather.snap ? 1 : Math.min(1, dt * 2.2);
    near += (n0 * s - near) * k; far += (f0 * s - far) * k; G.weather.snap = nv;
    G.scene.fog.near = near; G.scene.fog.far = far;
    col.lerp(nv ? colNv : out ? colOut : colIn, k); tmp.copy(col).lerp(colL, L * (out ? 0.55 : 0.1)); if (nv) tmp.copy(colNv);
    G.scene.fog.color.copy(tmp); G.scene.background.copy(tmp);
    G.fogU.value.set(cx, cz, 0, iso ? 1 : 0);
    if ((openT -= dt) <= 0) { openT = 0.25; open = G.openness(cx, cz); } G.A.rain(open, dt);
  };
  G.strike = () => { flashT = 0; };
})();
