'use strict';
// Bucle del juego: entrada (teclado, ratón y mando), jugador, cámaras, combate, objetos, guardado e historia.
(function () {
  const { X, Z } = G, I = G.ITEMS, Inv = G.Inv, UI = G.UI, A = G.A;
  const $ = (id) => document.getElementById(id);
  const ISO_YAW = Math.PI / 4;

  // ---------- Historia ----------
  G.INTRO = 'Te bajaron con cadenas por encima del muro, dentro de una jaula oxidada. La Penitenciaría Ceniza no responde desde hace once meses. Llevas una cámara, un cuchillo, un encendedor y tu diario. La linterna de servicio quedó en la Dirección. Hay rejas en cada pasillo y las llaves están regadas por todas partes. La orden es encontrar el acceso al sótano.';
  G.OBJ = [
    { t: 'Entra a la penitenciaría por el vestíbulo.', room: 'ves' },
    { t: 'Encuentra la llave de la reja del pasillo izquierdo: estacionamiento, patio frontal, vestíbulo o salón principal.', room: 'sal' },
    { t: 'Entra al pasillo izquierdo. Busca la llave de la Dirección: ahí está la linterna de servicio.', room: 'dir' },
    { t: 'Encuentra la llave de la bóveda. La enfermería guardaba las llaves.', room: 'enf' },
    { t: 'Abre la bóveda de la Armamentística y toma la llave del sótano.', room: 'arm' },
    { t: 'Baja por las escaleras al sótano (ala oeste).', room: 'bajL' },
  ];
  G.DOCS = {
    aviso: { t: 'Aviso clavado en un cajón', b: 'A quien llegue por la entrada:\nAdentro hay internos de bata rosa. Están enfermos y ya no hablan. Llevan un cascabel al cuello: si lo oyes, hay uno cerca.\nNo ven bien en lo oscuro, pero sí ven una linterna. Agáchate y apaga la luz.\nOyen los pasos. Si corres, te oyen de lejos.\nPega en la cabeza: el cuchillo hace el triple de daño.\nSi te siguen, rompe la distancia y métete en un casillero antes de que te vean entrar.\nCada llave tiene una etiqueta de color. La reja que abre tiene la chapa del mismo color.\n— R., turno nocturno' },
    traslado: { t: 'Orden de traslado n.º 0417', b: 'Al operativo asignado:\nLa Penitenciaría Ceniza dejó de reportar hace once meses. Su misión es descender, documentar y recuperar el acceso al sótano.\nNo interactúe con los internos de uniforme rosa. No están enfermos: están esperando.\nEl director Vidal guardó la llave del sótano en la bóveda de la Armamentística; la llave de la bóveda quedó en la enfermería. En la Dirección hay una linterna de servicio.\nCada pasillo tiene su reja y otra a la altura de las escaleras, que parte la prisión en norte y sur. Los guardias escondieron las llaves antes de irse.\n— Oficina de Traslados' },
    carta: { t: 'Carta sin enviar', b: 'Mijo:\nMe dicen que ya no te dejan recibir visitas, que el vidrio se rompió y nadie lo cambió. Me dicen que ahora todos visten de rosa y que sonríes mucho. Tú nunca sonreías.\nTe mando calcetines y una foto de la casa. Si puedes, contesta con tu letra, no con la de ellos.\n— Mamá' },
    guardia: { t: 'Nota pegada en un casillero', b: 'Turno nocturno: si escuchas una campanita, no corras. Corren más cuando corres.\nLos rosados no ven bien en lo oscuro, pero ven la linterna a medio pasillo. Agáchate y apágala.\nLas heridas les cierran solas si los dejas en paz. Acábalos rápido o no los toques.\nCaben en todos lados menos debajo de las vigas caídas. Los casilleros todavía sirven, si no te ven entrar.\nOyen cada paso. Si corres, te oyen los de tres cuartos más allá.\n— R.' },
    raciones: { t: 'Registro de raciones', b: 'Día 3: comen la mitad.\nDía 9: no comen.\nDía 14: se sientan frente a los platos vacíos y escuchan.\nAlguien les colgó cascabeles del cuello. Nadie sabe quién.\nDía 20: la cocina ya no tiene gas.\nDía 21: ya no hay cocineros.' },
    doctor: { t: 'Bitácora de la enfermería', b: 'El director me dejó su llave y una orden: «Nadie baja».\nLos pacientes regresan del sótano con la cabeza más larga, como si algo los hubiera estirado desde adentro. No tienen fiebre. No duermen.\nDejé la llave de la bóveda sobre la cama del fondo.\nSi alguien lee esto: no confíe en el silencio de la campana.' },
    cinta: { t: 'Etiqueta de cinta, cámara 7', b: '03:12 movimiento en la esclusa.\n03:40 un interno arrastra a otro hacia el elevador sin energía.\n04:05 todos los internos miran a la cámara al mismo tiempo.\n04:06 la cinta se acaba. Nadie la cambió.' },
    director: { t: 'Memorándum del director', b: 'A quien venga después:\nCerré el sótano con un candado que no compré yo. Lo que bajó no es lo que subió.\nDejo la llave en la bóveda porque ustedes la van a pedir de todos modos.\nBajen con luz. Bajen con tinta. Escriban todo, porque allá abajo uno olvida lo que es.' },
  };

  // ---------- Entrada ----------
  const K = {}, KP = {};
  let mdx = 0, mdy = 0, mouseIso = { x: 0, y: 0, t: -9 }, mbtn = {}, mbp = {}, wheel = 0;
  const canvas = $('view');
  // Si el navegador nunca deja capturar el ratón (p. ej. dentro de un marco), se mira moviéndolo y con los bordes
  let everLocked = false; G.noLock = false;
  const lockFail = () => { if (!everLocked) G.noLock = true; };
  document.addEventListener('pointerlockerror', lockFail);
  document.addEventListener('mouseleave', () => { mouseIso.x = 0; });
  // Shift se lee de cada evento: si la ventana pierde el foco un momento, al volver se sigue corriendo sin soltar la tecla
  const syncShift = (e) => { K.ShiftLeft = e.shiftKey; K.ShiftRight = false; };
  addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'password') return;
    if ((G.ui === 'diary' || G.ui === 'screen') && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); KP[e.code] = true; A.init(); return; }
    if (!e.repeat) KP[e.code] = true;
    K[e.code] = true; syncShift(e);
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && (G.state === 'play' || G.state === 'spec')) e.preventDefault();
    if (e.code === 'Tab') e.preventDefault();
    A.init();
  });
  addEventListener('keyup', (e) => { K[e.code] = false; syncShift(e); });
  addEventListener('blur', () => { for (const k in K) K[k] = false; mbtn = {}; });
  canvas.addEventListener('mousedown', (e) => {
    A.init(); if (G.touch.on) return;
    mbtn[e.button] = true; mbp[e.button] = true;
    if ((G.state === 'play' || G.state === 'spec') && !G.ui && G.view !== 'iso' && !document.pointerLockElement) {
      try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(lockFail); } catch (err) { lockFail(); }
    }
  });
  addEventListener('mouseup', (e) => { mbtn[e.button] = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => {
    syncShift(e);
    if (document.pointerLockElement === canvas || (G.noLock && (G.state === 'play' || G.state === 'spec') && !G.ui && G.view !== 'iso' && !G.touch.on)) { mdx += e.movementX; mdy += e.movementY; }
    mouseIso = { x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1, t: G.time };
  });
  canvas.addEventListener('wheel', (e) => { wheel += Math.sign(e.deltaY); }, { passive: true });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { everLocked = true; G.noLock = false; } G.lockHint = !document.pointerLockElement && G.state === 'play' && !G.ui && G.view !== 'iso'; });

  // Mando
  const pad = { b: [], prev: [], ax: [0, 0, 0, 0], on: false, bHeld: 0, bProne: false, runT: false, used: -9 };
  function pollPad() {
    // Dentro de un marco sin permiso de mando, getGamepads lanza un error: se juega sin mando
    let gp = null; try { gp = [...navigator.getGamepads()].find((g) => g && g.connected); } catch (err) {}
    pad.prev = pad.b; pad.b = [];
    if (!gp) { pad.on = false; pad.ax = [0, 0, 0, 0]; return; }
    pad.on = true;
    for (let i = 0; i < gp.buttons.length; i++) pad.b[i] = gp.buttons[i].pressed || gp.buttons[i].value > 0.5;
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
    pad.ax = [dz(gp.axes[0] || 0), dz(gp.axes[1] || 0), dz(gp.axes[2] || 0), dz(gp.axes[3] || 0)];
    if (pad.b.some((x) => x) || pad.ax.some((v) => v)) { pad.used = G.time; pad.usedMs = performance.now(); A.init(); }
    G.padActive = pad.on && performance.now() - (pad.usedMs || -1e9) < 30000;
  }
  // Al cerrar un menú, los botones que siguen apretados no cuentan para el juego: así B cierra el cuaderno sin agachar
  function eatInput() { for (const k in KP) KP[k] = false; mbp = {}; pad.prev = pad.b.slice(); pad.eatB = !!pad.b[1]; pad.bHeld = 0; pad.bProne = false; G.touch.press = {}; }
  const pp = (i) => pad.b[i] && !pad.prev[i];
  const T = G.touch;
  const KB = {
    jump: ['Space'], crouch: ['KeyC'], prone: ['KeyZ'], flash: ['KeyF'], lighter: ['KeyG'], cam: ['KeyQ'], nv: ['KeyN'], use: ['KeyE'],
    throw: ['KeyT'], heal: ['KeyH'], reload: ['KeyR'], map: ['KeyM'], inv: ['Tab', 'KeyI'], diary: ['KeyJ', 'Escape'], view: ['KeyV'],
  };
  const PB = { jump: 0, use: 2, inv: 3, flash: 4, lighter: 5, map: 8, diary: 9, view: 11, cam: 12, nv: 13, throw: 14 };
  function act(a) { if (G.touch.press[a] || (KB[a] && KB[a].some((k) => KP[k]))) return true; return PB[a] != null && pp(PB[a]); }
  // Gasta la pulsación para que la misma tecla no haga dos cosas en el mismo cuadro
  function used(a) { G.touch.press[a] = false; if (KB[a]) for (const k of KB[a]) KP[k] = false; if (PB[a] != null) pad.prev[PB[a]] = true; }

  // ---------- Estado ----------
  G.time = 0; G.state = 'title'; G.ui = null; G.view = 'fp'; G.enemies = []; G.projs = [];
  G.F = { obj: 0, docs: new Set(), visited: new Set(), unlocked: new Set(), taken: new Set(), drops: [], kills: 0, seed: 1, diff: 0 };
  // Dificultad: daño de tus armas (w), curación (h), daño del enemigo (e), segundos entre sus ataques (cd), multiplicador del daño que
  // recibes (k: daño del rival / armadura × k) y minutos para que llegue un enemigo más por muerte (wave). La vida del enemigo no cambia.
  G.DIFF = [{ n: 'Fácil', w: 1, h: 1, e: 1, cd: 3, k: 2, wave: 5 }, { n: 'Medio', w: 0.85, h: 0.85, e: 1.15, cd: 2, k: 4, wave: 3 }, { n: 'Difícil', w: 0.7, h: 0.7, e: 1.3, cd: 1, k: 6, wave: 3 }, { n: 'Insano', w: 0.55, h: 0.55, e: 1.45, cd: 0.5, k: 8, wave: 3 }];
  G.diff = () => G.DIFF[G.F.diff] || G.DIFF[0];
  G.waveN = () => 1 + Math.floor(G.time / (G.diff().wave * 60));
  const num = (v) => String(Math.round(v * 10) / 10);
  G.armorTotal = () => { const a = G.P.armor; return a.casco + a.peto + a.pantalon + a.botas; };
  function newPlayer() {
    return {
      x: X(537), y: 0, z: Z(1838), vy: 0, yaw: 0, pitch: 0, face: 0, stance: 'stand', h: 1.8, eye: 1.65,
      hp: 100, adr: 0, boost: 0, armor: { casco: 1, peto: 1, pantalon: 1, botas: 1 }, wep: 'cuchillo', mag: { pistola: 0, escopeta: 0 },
      bat: 100, fbat: 2, flash: false, lighter: false, camOn: false, nv: false, hidden: null, hiddenSeen: new Set(), dead: false,
      atkT: 0, atkAnim: 0, walkPh: 0, moveAmt: 0, stepD: 0, aiming: false, gunOut: false, ground: true, noise: 0, noiseHold: 0,
    };
  }
  G.P = newPlayer();

  // ---------- Luces ----------
  const pool = [], look = new THREE.Vector3(), colL = new THREE.Color();
  let flash, lighter, amb, nvLight, fill, pModel, vm;
  function initLights() {
    amb = new THREE.AmbientLight(0x4a3828, 0.5); G.scene.add(amb);
    fill = new THREE.PointLight(0xc89a68, 0, 8, 2); G.scene.add(fill);
    nvLight = new THREE.AmbientLight(0xffffff, 0); G.scene.add(nvLight);
    flash = new THREE.SpotLight(0xffe2b0, 2.4, 24, 0.48, 0.55, 1.4);
    flash.castShadow = true; flash.shadow.mapSize.set(512, 512); flash.shadow.camera.near = 0.2; flash.shadow.camera.far = 24; flash.shadow.bias = -0.002;
    G.scene.add(flash); G.scene.add(flash.target);
    lighter = new THREE.PointLight(0xff9a40, 0, 6.5, 2); G.scene.add(lighter);
    for (let i = 0; i < 6; i++) { const L = new THREE.PointLight(0xffffff, 0, 8, 2); G.scene.add(L); pool.push(L); }
  }

  // ---------- Objetos en el mundo ----------
  const texCache = {};
  function iconTex(id) {
    if (!texCache[id]) { const t = new THREE.CanvasTexture(G.icons[id].c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; texCache[id] = t; }
    return texCache[id];
  }
  function spawnItem(id, q, x, z, y, key) {
    const d = I[id];
    const s = new THREE.Sprite(G.fogMat(new THREE.SpriteMaterial({ map: iconTex(id), color: 0xb0a090, fog: !id.startsWith('llave') })));
    const k = id.startsWith('llave') ? 0.36 : 0.24; s.scale.set(d.w * k, d.h * k, 1);
    const baseY = (y || 0) + G.floorY(x, z) + 0.12 + d.h * k * 0.5;
    s.position.set(x, baseY, z); G.scene.add(s);
    const it = { type: 'item', id, q, x, z, y: baseY, mesh: s, key, ph: Math.random() * 6 };
    G.inter.push(it);
    return it;
  }
  const ANY = ['esc', 'aud', 'tal', 'lav', 'ofi', 'bh', 'dir', 'alm', 'gua', 'bm', 'cctv', 'com', 'coc', 'enf', 'bib', 'cas', 'arm', 'sal', 'ctl', 'vis', 'ves', 'pas1', 'pas2', 'pas3'];
  const ALL = ANY.concat(['pat', 'can', 'pes', 'pis', 'pfr', 'est']);
  const rep = (e, n) => Array.from({ length: n }, () => e);
  // Cantidades de la v0.2: materiales del taller −25 %, curaciones −50 %, munición −35 %; lanzables igual que antes.
  const TELA = ['enf', 'vis', 'cas', 'bh', 'bm', 'lav', 'gua'];
  const LOOT = [
    ['pieza', 1, ['arm']], ['pieza', 1, ['tal']], ['pieza', 1, ['cctv']], ['pieza', 1, ['ctl']],
    ['placa', 1, ['arm']], ['placa', 1, ['coc']], ['placa', 1, ['tal']], ['placa', 1, ['pes']],
    ...rep(['chatarra', 2, ALL], 5), ...rep(['tela', 2, TELA], 4), ['tela', 1, TELA],
    ...rep(['cinta', 1, ANY], 4), ...rep(['polvora', 2, ALL], 4),
    ['bala9', 4, ['arm', 'gua']], ['bala9', 3, ANY], ['cartucho', 1, ANY],
    ...rep(['bateria', 1, ANY], 3), ...rep(['pila', 1, ANY], 5), ...rep(['tinta', 1, ANY], 3),
    ...rep(['ladrillo', 2, ALL], 5), ...rep(['botella', 1, ALL], 4),
    ['botiquin', 1, ALL], ...rep(['vendas', 1, ALL], 2), ...rep(['inyeccion', 1, ALL], 2),
    // v0.4: +15 % de materiales (39 → 45) y de munición (balas 7 → 8; un cartucho extra en el 15 % de las partidas). Van al final para no mover las claves de las partidas guardadas.
    ['pieza', 1, ['gua', 'tal']], ['placa', 1, ['gua', 'alm']], ['chatarra', 1, ALL], ['tela', 1, TELA], ['cinta', 1, ANY], ['polvora', 1, ALL],
    ['bala9', 1, ANY], ['cartucho', 1, ANY, 0.15],
    // Armamentística: 10 % más de piezas de arma, pólvora y munición (en promedio)
    ['pieza', 1, ['arm'], 0.5], ['polvora', 1, ['arm'], 0.9], ['bala9', 1, ['arm'], 0.8], ['cartucho', 1, ['arm'], 0.12],
  ];
  // Celdas alcanzables a pie desde la entrada (con las puertas cerradas con llave abiertas), para no dejar objetos en huecos inaccesibles
  let reach = null;
  function buildReach() {
    const { NW, NH, blk } = G.nav, seen = new Uint8Array(NW * NH), s = G.cell(X(537), Z(1838)), q = [s]; seen[s] = 1;
    while (q.length) { const k = q.pop(), i = k % NW, j = (k / NW) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NW || b >= NH) continue; const n = b * NW + a; if (!seen[n] && !blk[n]) { seen[n] = 1; q.push(n); } } }
    return seen;
  }
  function freeSpot(r, R, placed) {
    for (let t = 0; t < 80; t++) {
      const x = r.x1 + 0.9 + R() * (r.x2 - r.x1 - 1.8), z = r.z1 + 0.9 + R() * (r.z2 - r.z1 - 1.8);
      if (!reach[G.cell(x, z)] || G.roomAt(x, z) !== r) continue;
      if (!G.walkable(x, z) || !G.walkable(x + 0.4, z) || !G.walkable(x - 0.4, z) || !G.walkable(x, z + 0.4) || !G.walkable(x, z - 0.4)) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < 1.2)) continue;
      return { x, z };
    }
    return null;
  }
  function withDoorsOpen(fn) {
    const cs = G.inter.filter((d) => d.type === 'door').map((d) => d.col), was = cs.map((c) => c.off);
    cs.forEach((c) => (c.off = true)); G.buildNav(); fn(); cs.forEach((c, i) => (c.off = was[i])); G.buildNav();
  }
  // Bóveda y habitación secreta: ahí no aparecen llaves, casilleros sueltos ni enemigos
  const inVault = (x, z) => (x > X(768) && x < X(856) && z > Z(1187) && z < Z(1268)) || (x > G.secret.x1 && x < G.secret.x2 && z > G.secret.z1 && z < G.secret.z2);

  // ---------- Casilleros sueltos: 15 por partida, pegados a un muro y lejos uno del otro ----------
  const N_LOCK = 15;
  function placeLockers(seed) {
    for (const l of G.inter) if (l.rnd) { G.scene.remove(l.mesh); l.mesh.children.forEach((m) => m.geometry.dispose()); G.removeCol(l.col); }
    G.inter = G.inter.filter((l) => !l.rnd);
    const R = G.rng(seed + 4242), done = [], cas = G.ROOMS.find((r) => r.id === 'cas');
    const rooms = G.ROOMS.filter((r) => !/^(cas|elv|sub|baj)/.test(r.id));
    const free = (x1, z1, x2, z2) => !G.near((x1 + x2) / 2, (z1 + z2) / 2, 1.2).some((c) => c.y1 > 0.1 && c.y0 < 1.9 && x1 < c.x2 && x2 > c.x1 && z1 < c.z2 && z2 > c.z1);
    withDoorsOpen(() => {
      reach = buildReach();
      for (let t = 0, D = 20; t < 9000 && done.length < N_LOCK; t++) {
        if (t % 700 === 699) D = Math.max(9, D - 1.5);
        const r = rooms[(R() * rooms.length) | 0], s = (R() * 4) | 0, fx = [1, -1, 0, 0][s], fz = [0, 0, 1, -1][s], u = R();
        const ex = fx ? (fx > 0 ? r.x1 : r.x2) : r.x1 + 1 + u * (r.x2 - r.x1 - 2), ez = fz ? (fz > 0 ? r.z1 : r.z2) : r.z1 + 1 + u * (r.z2 - r.z1 - 2);
        if (![-0.4, 0, 0.4].every((k) => G.pointBlocked(ex + (fx ? 0 : k), 1, ez + (fz ? 0 : k)))) continue; // detrás tiene que haber muro
        if (G.doorPts.some((d) => Math.hypot(d.x - ex, d.z - ez) < d.w / 2 + 1.1)) continue;
        let x = 0, z = 0, ok = false;
        for (let g = 0.36; g < 0.75 && !ok; g += 0.05) { x = ex + fx * g; z = ez + fz * g; const hx = fx ? 0.25 : 0.31, hz = fx ? 0.31 : 0.25; ok = free(x - hx, z - hz, x + hx, z + hz); }
        if (!ok || inVault(x, z)) continue;
        const px = x + fx * 0.95, pz = z + fz * 0.95;
        if (!free(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5) || !reach[G.cell(px, pz)]) continue;
        if (x > cas.x1 - 7 && x < cas.x2 + 7 && z > cas.z1 - 7 && z < cas.z2 + 7) continue;
        if (done.some((d) => Math.hypot(d.x - x, d.z - z) < D) || G.inter.some((o) => Math.hypot(o.x - x, o.z - z) < 1.3)) continue;
        G.addLocker(x, z, fx, fz); done.push({ x, z, id: r.id });
      }
    });
    G.lockerSpots = done;
  }

  // ---------- Llaves: lugar al azar, siempre con una ruta posible ----------
  const START = ['est', 'pfr', 'ves', 'sal'];
  const REGION = { est: 'S', pfr: 'S', ves: 'S', sal: 'S', ctl: 'S', vis: 'S', cas: 'I', bh: 'I', dir: 'D', bm: 'E', cctv: 'E', arm: 'E' };
  for (const id of ['esc', 'aud', 'tal', 'lav', 'ofi', 'alm', 'gua', 'com', 'coc', 'enf', 'bib', 'pat', 'can', 'pes', 'pis']) REGION[id] = 'N';
  const LINKS = [['S', 'I', 'llave_izq'], ['S', 'E', 'llave_der'], ['S', 'I', 'llave_ctl'], ['S', 'E', 'llave_vis'], ['I', 'D', 'llave_dir'], ['I', 'N', 'llave_nso'], ['E', 'N', 'llave_nse']];
  const REST = Object.keys(REGION).filter((r) => !START.includes(r)), NORTH = REST.filter((r) => REGION[r] === 'N'), SOUTH = REST.filter((r) => REGION[r] !== 'N');
  function solvable(at) {
    const open = new Set(['S']); let grew = true;
    while (grew) { grew = false; for (const [a, b, k] of LINKS) if (open.has(a) !== open.has(b) && open.has(REGION[at[k]])) { open.add(a); open.add(b); grew = true; } }
    return open.size === 5; // S, I, D, E y N: se llega a todo, así que también a todas las llaves
  }
  G.keyPlan = function (seed) {
    const R = G.rng(seed + 77), pick = (a) => a[(R() * a.length) | 0];
    for (let t = 0; t < 3000; t++) {
      const nw = R() < 0.5, at = { llave_izq: pick(START), llave_der: pick(REST), llave_ctl: pick(REST), llave_vis: pick(REST), llave_dir: pick(REST), llave_nso: pick(nw ? NORTH : SOUTH), llave_nse: pick(nw ? SOUTH : NORTH) };
      if (at.llave_dir !== 'dir' && solvable(at)) return at;
    }
    return { llave_izq: 'ves', llave_der: 'bh', llave_ctl: 'com', llave_vis: 'arm', llave_dir: 'cas', llave_nso: 'cas', llave_nse: 'bib' };
  };
  function spawnKeys(seed, placed) {
    const at = (G.keysAt = G.keyPlan(seed)), R = G.rng(seed + 99);
    for (const id in at) {
      const r = G.ROOMS.find((o) => o.id === at[id]); let s = null;
      for (let i = 0; i < 30 && !s; i++) { const c = freeSpot(r, R, placed); if (c && !inVault(c.x, c.z)) s = c; }
      if (!s) { s = { x: (r.x1 + r.x2) / 2, z: (r.z1 + r.z2) / 2 }; console.warn('Llave sin hueco libre', id, r.id); }
      placed.push(s); const key = 'K' + id; if (!G.F.taken.has(key)) spawnItem(id, 1, s.x, s.z, 0.35, key);
    }
  }
  function spawnLoot(seed) {
    const R = G.rng(seed), placed = [];
    withDoorsOpen(() => { reach = buildReach(); });
    let n = 0;
    const fixed = [['linterna', 1, X(140), Z(1295) + 9.55, 0.8], ['llave_bov', 1, X(252) + 12.2, Z(800) + 1.5, 0.66], ['llave_sot', 1, X(794), Z(1247), 0.8], ['tinta', 1, X(585) + 1, Z(1495) + 0.2, 1.1], ['vendas', 1, X(515), Z(1790), 0], ['pila', 1, X(62) + 0.95, Z(745) + 9.6, 0.78]];
    for (const [id, q, x, z, y] of fixed) { const key = 'F' + n++; if (!G.F.taken.has(key)) spawnItem(id, q, x, z, y, key); placed.push({ x, z }); }
    for (const l of G.inter) if (l.type === 'locker') placed.push({ x: l.x, z: l.z });
    spawnKeys(seed, placed);
    for (const [id, q, rooms, prob] of LOOT) {
      const key = 'L' + n++; if (prob && R() > prob) continue;
      const rid = rooms[(R() * rooms.length) | 0], r = G.ROOMS.find((o) => o.id === rid);
      if (!r) continue;
      let s = freeSpot(r, R, placed); if (s && rid === 'dir' && inVault(s.x, s.z)) s = null; if (!s) continue; placed.push(s);
      if (!G.F.taken.has(key)) spawnItem(id, q, s.x, s.z, 0, key);
    }
    for (const d of G.F.drops) spawnItem(d.id, d.q, d.x, d.z, 0, null).drop = d;
  }

  // ---------- Inicio / carga ----------
  // v0.4: 10 → 13 (+25 %, redondeado hacia arriba), todos dentro de la prisión. Hasta la primera muerte nadie aparece ni ronda en FREE.
  const FREE = new Set(['sal', 'ves', 'pfr', 'est']);
  G.calm = (x, z) => { if (G.F.kills) return false; const r = G.roomAt(x, z); return !r || FREE.has(r.id); };
  const ENEMY_SPAWN = [[580, 607], [420, 720], [330, 880], [830, 940], [583, 1060], [330, 1180], [800, 1100], [600, 540], [940, 1000], [300, 300], [960, 720], [150, 640], [950, 1300]].map(([a, b]) => [X(a), Z(b)]);
  function clearWorld() {
    G.cctv = null; for (const c of G.curtains) G.setCurtain(c, c.def);
    for (const it of G.inter) if (it.type === 'item') { G.scene.remove(it.mesh); it.mesh.material.dispose(); }
    G.inter = G.inter.filter((it) => it.type !== 'item');
    for (const e of G.enemies) G.scene.remove(e.m.root);
    G.enemies = [];
    for (const p of G.projs) G.scene.remove(p.mesh);
    G.projs = [];
    for (const it of G.inter) if (it.type === 'door') setDoor(it, false, true);
  }
  // Abre o cierra una reja; las que tienen bisagra giran en vez de desaparecer
  function setDoor(it, open, now) {
    it.col.off = open; it.gone = open;
    if (it.hinge) { it.ang = open ? it.hinge : 0; if (now) it.mesh.rotation.y = it.ang; } else if (it.slide) { it.goal = it.x0 + (open ? it.slide : 0); if (now) it.mesh.position.x = it.goal; } else it.mesh.visible = !open;
  }
  let nextId = 0;
  function startGame(save, diff) {
    clearWorld();
    const F = G.F;
    if (save) {
      F.obj = save.f.obj; F.docs = new Set(save.f.docs); F.visited = new Set(save.f.visited); F.unlocked = new Set(save.f.unlocked);
      F.taken = new Set(save.f.taken); F.drops = save.f.drops || []; F.kills = save.f.kills || 0; F.seed = save.f.seed; F.diff = save.f.diff || 0;
      G.P = Object.assign(newPlayer(), save.p, { hiddenSeen: new Set(), hidden: null, dead: false, vy: 0 });
      Inv.restore(save.inv); G.time = save.t || 0;
    } else {
      F.obj = 0; F.docs = new Set(); F.visited = new Set(); F.unlocked = new Set(); F.taken = new Set(); F.drops = []; F.kills = 0; F.seed = (Math.random() * 1e9) | 0; F.diff = diff || 0;
      G.P = newPlayer(); Inv.reset(); G.time = 0;
    }
    placeLockers(F.seed);
    for (const it of G.inter) if (it.type === 'door' && F.unlocked.has(it.id)) setDoor(it, true, true);
    G.buildNav();
    if (save && save.old) { const fix = (o) => { if (!G.walkable(o.x, o.z)) for (let d = 1; d < 9; d += 0.5) { const q = G.randomNear(o.x, o.z, d); if (q) { o.x = q.x; o.z = q.z; break; } } }; fix(G.P); G.P.y = G.floorY(G.P.x, G.P.z); save.en.forEach(fix); F.drops.forEach(fix); }
    spawnLoot(F.seed);
    nextId = 0;
    const list = save ? save.en : ENEMY_SPAWN.map(([x, z]) => G.walkable(x, z) ? { x, z } : G.randomNear(x, z, 3) || { x, z });
    tips.reset(save && save.f.tips);
    for (const s of list) { const e = new G.Prisoner(nextId++, s.x, s.z); if (s.hp) { e.hp = s.hp; e.face = s.face || 0; } G.enemies.push(e); }
    G.weather.snap = true; eatInput();
    G.state = 'play'; G.ui = null; UI.open(null);
    G.lockHint = G.view !== 'iso' && !document.pointerLockElement;
    G.post.uniforms.fade.value = 0;
    UI.objective(G.OBJ[F.obj].t);
  }
  G.startGame = startGame;
  function snapshot() {
    const P = G.P;
    return {
      v: 4, t: G.time, when: Date.now(), room: (G.roomAt(P.x, P.z) || { name: 'Exterior' }).name, ink: Inv.count('tinta'),
      p: { x: P.x, y: P.y, z: P.z, yaw: P.yaw, pitch: P.pitch, face: P.face, stance: P.stance, hp: P.hp, adr: P.adr, armor: Object.assign({}, P.armor), wep: P.wep, mag: Object.assign({}, P.mag), bat: P.bat, fbat: P.fbat, flash: P.flash, lighter: P.lighter },
      inv: Inv.dump(), en: G.enemies.filter((e) => !e.dead).map((e) => ({ x: e.x, z: e.z, hp: e.hp, face: e.face })),
      f: { obj: G.F.obj, docs: [...G.F.docs], visited: [...G.F.visited], unlocked: [...G.F.unlocked], taken: [...G.F.taken], drops: G.F.drops, kills: G.F.kills, seed: G.F.seed, diff: G.F.diff, tips: tips.dump() },
    };
  }
  const mem = {};
  G.readSlot = (i) => { let s = mem[i] || null; try { const t = localStorage.getItem('ceniza.slot' + i); if (t) s = JSON.parse(t); } catch (e) {} return s && s.v === 3 ? upgrade(s) : s && s.v === 4 ? s : null; };
  // Partidas de la Beta 3 y de la primera Beta 4: el ala norte creció, así que lo que estaba ahí se recorre con ella
  function upgrade(s) {
    const mv = (o) => { o.z = Z(o.z * 12 + 1015); }; mv(s.p); s.en.forEach(mv); (s.f.drops || []).forEach(mv); s.v = 4; s.old = true; return s;
  }
  G.anyChasing = () => G.enemies.some((e) => !e.dead && e.state === 'chase');
  G.saveGame = function (slot) {
    if (G.state !== 'play') return 'No hay partida en curso.';
    if (!Inv.has('pluma')) return 'Necesitas la pluma para escribir.';
    if (!Inv.has('tinta')) return 'No te quedan cargas de tinta.';
    if (G.anyChasing()) return 'No puedes escribir mientras te persiguen.';
    Inv.take('tinta', 1);
    const s = snapshot(); mem[slot] = s;
    try { localStorage.setItem('ceniza.slot' + slot, JSON.stringify(s)); } catch (e) {}
    A.play('save');
    return null;
  };
  G.loadGame = function (slot) { const s = G.readSlot(slot); if (!s) return; startGame(s); UI.log('Partida cargada.'); };

  // ---------- Ajustes ----------
  G.applySettings = function () {
    A.vol(); G.resize(); G.saveCfg();
  };
  const V3 = ['fp', 'tp', 'iso'];
  G.setView = function (v) {
    if (!V3.includes(v)) v = 'fp'; G.view = v; G.setClip(v === 'iso'); G.ceil.visible = v !== 'iso';
    if (v === 'iso' && document.pointerLockElement) document.exitPointerLock();
    if (v !== 'iso') G.P.yaw = G.P.face;
    UI.log(v === 'fp' ? 'Cámara: primera persona' : v === 'tp' ? 'Cámara: tercera persona' : 'Cámara: isométrica fija');
  };

  // ---------- Objetos: usar, tirar, curar ----------
  G.useItem = function (it) {
    const d = I[it.id], P = G.P;
    if (d.heal) return heal(it.id);
    if (d.wep) { P.wep = d.wep; UI.log('Equipas: ' + d.n); A.play('click'); return; }
    switch (d.use) {
      case 'flash': toggleFlash(); break;
      case 'lighter': toggleLighter(); break;
      case 'cam': toggleCam(); break;
      case 'diary': UI.openDiary(0); break;
      case 'battery': if (P.bat >= 99) UI.log('La batería de la cámara ya está llena.'); else { Inv.take('bateria', 1); P.bat = 100; UI.log('Cámara recargada al 100%.'); A.play('beep'); } break;
      case 'pila': rechargeFlash(); break;
      default: UI.log('Esto no se usa directamente. Sirve en el taller del diario.');
    }
  };
  function heal(id) {
    const P = G.P;
    if (P.hp >= 100) { UI.log('Tu vida ya está completa.'); return; }
    if (!Inv.take(id, 1)) return;
    const v = I[id].heal * G.diff().h; P.hp = Math.min(100, P.hp + v); A.play('heal'); UI.log(I[id].n + ': +' + num(v) + ' de vida.');
  }
  function quickHeal() {
    const P = G.P, miss = 100 - P.hp;
    if (miss <= 0) { UI.log('Tu vida ya está completa.'); return; }
    const opts = ['inyeccion', 'vendas', 'botiquin'].filter((id) => Inv.has(id));
    if (!opts.length) { UI.log('No tienes curaciones.'); return; }
    opts.sort((a, b) => Math.abs(I[a].heal - miss) - Math.abs(I[b].heal - miss));
    heal(opts[0]);
  }
  G.dropItem = function (it) {
    const P = G.P;
    Inv.remove(it);
    const fx = -Math.sin(P.face), fz = -Math.cos(P.face);
    const d = { id: it.id, q: it.q, x: P.x + fx * 0.7, z: P.z + fz * 0.7 };
    G.F.drops.push(d);
    spawnItem(d.id, d.q, d.x, d.z, P.y, null).drop = d;
    UI.log('Tiras: ' + I[it.id].n + (it.q > 1 ? ' ×' + it.q : ''));
    if (I[it.id].wep === P.wep && !Inv.has(it.id)) P.wep = 'puno';
    if (it.id === 'linterna') P.flash = false;
    if (it.id === 'encendedor') P.lighter = false;
    if (it.id === 'camara') { P.camOn = false; P.nv = false; }
  };
  G.nearBench = () => G.inter.some((b) => b.type === 'bench' && Math.hypot(b.x - G.P.x, b.z - G.P.z) < 2.4);
  G.craft = function (i) {
    const r = G.RECIPES[i], P = G.P;
    for (const [id, q] of Object.entries(r.req)) if (Inv.count(id) < q) return;
    if (r.armor && !G.nearBench()) { UI.log('La armadura se arma en una mesa de trabajo.'); return; }
    if (r.give && !Inv.canAdd(r.give[0], r.give[1])) { UI.log('No hay espacio en el inventario.'); return; }
    for (const [id, q] of Object.entries(r.req)) Inv.take(id, q);
    if (r.give) { Inv.add(r.give[0], r.give[1]); if (r.give[0] === 'pistola') P.mag.pistola = 4; if (r.give[0] === 'escopeta') P.mag.escopeta = 2; }
    if (r.armor) P.armor[r.armor[0]] = r.armor[1];
    A.play('craft'); UI.log('Fabricado: ' + r.n);
  };
  // Linterna: 4 barras, 3 minutos por barra. Se recarga solo con 2 pilas (cada pila = 2 barras) y la misma recarga llena la cámara.
  const BAR_SECS = 180, NV_SECS = 420; // visión nocturna: 7 minutos
  function rechargeFlash() {
    const P = G.P, n = Inv.count('pila');
    if (!Inv.has('linterna')) { UI.log('Aún no tienes linterna.'); return false; }
    if (P.fbat >= 3.99 && P.bat >= 99) { UI.log('La linterna (4/4) y la cámara (100%) ya están llenas.'); return false; }
    if (n < 2) { UI.log('Necesitas 2 pilas para recargar la linterna (tienes ' + n + ').'); return false; }
    Inv.take('pila', 2); P.fbat = 4; P.bat = 100; A.play('reload'); UI.log('Recargas la linterna (4/4) y la cámara (100%).'); return true;
  }
  G.rechargeFlash = rechargeFlash;
  function toggleFlash() {
    const P = G.P; if (!Inv.has('linterna')) { UI.log('Aún no tienes linterna. Hay una en la Dirección.'); return; }
    if (!P.flash && P.fbat <= 0 && !rechargeFlash()) { A.play('click'); return; }
    P.flash = !P.flash; A.play('flash');
  }
  function toggleLighter() { const P = G.P; if (!Inv.has('encendedor')) { UI.log('No tienes encendedor.'); return; } P.lighter = !P.lighter; if (P.lighter) A.play('lighter'); }
  function toggleCam() { const P = G.P; if (!Inv.has('camara')) { UI.log('No tienes cámara.'); return; } P.camOn = !P.camOn; if (!P.camOn) P.nv = false; A.play('beep'); }
  function toggleNv() {
    const P = G.P; if (!P.camOn) { UI.log('Equipa la cámara para usar la visión nocturna.'); return; }
    if (P.bat <= 0) { UI.log('Batería agotada.'); return; } P.nv = !P.nv; A.play('nv');
  }
  function weapons() { return ['puno', 'cuchillo', 'pistola', 'escopeta'].filter((w) => w === 'puno' || Inv.has(w)); }
  function setWep(w) { if (!weapons().includes(w)) { UI.log('No tienes ' + (w === 'pistola' ? 'pistola' : w === 'escopeta' ? 'escopeta' : 'cuchillo') + '.'); return; } G.P.wep = w; A.play('click'); }
  function cycleWep(d) { const ws = weapons(), i = ws.indexOf(G.P.wep); G.P.wep = ws[(i + d + ws.length) % ws.length]; A.play('click'); }

  // ---------- Combate ----------
  const WEP = {
    puno: { body: 5, head: 15, cd: 0.45, range: 1.6 },
    cuchillo: { body: 10, head: 30, cd: 0.55, range: 1.85 },
    pistola: { body: 25, head: 50, cd: 0.35, range: 32, gun: 'bala9', mag: 8 },
    escopeta: { body: 50, head: 100, cd: 1.0, range: 15, gun: 'cartucho', mag: 4 },
  };
  const ray = new THREE.Ray(), v3 = new THREE.Vector3(), box3 = new THREE.Box3(), sph = new THREE.Sphere();
  // En isométrica también cuenta como cabeza poner el cursor sobre ella
  const curRay = new THREE.Raycaster(), curV = new THREE.Vector2();
  function cursorOnHead(e) {
    if (T.on || G.time - mouseIso.t > 20 || G.time - pad.used < 1) return false;
    curRay.setFromCamera(curV.set(mouseIso.x, mouseIso.y), G.cam); sph.set(e.headPos(), 0.42); return curRay.ray.intersectsSphere(sph);
  }
  let headMark;
  function updateHeadMark() {
    if (!headMark) { headMark = G.halo(0xff3018, 0.9); headMark.material.depthTest = false; headMark.scale.set(0.9, 0.9, 1); G.scene.add(headMark); }
    const t = G.view === 'iso' && G.state === 'play' && !G.P.hidden ? pickTarget(G.P.wep, G.P.aiming) : null;
    headMark.visible = !!(t && t.head); if (headMark.visible) headMark.position.copy(t.e.headPos());
  }
  function pickTarget(w, aimHead) {
    const P = G.P, def = WEP[w], alive = G.enemies.filter((e) => !e.dead && (def.gun || !G.gateBetween(P.x, P.z, e.x, e.z)));
    let best = null;
    if (G.view === 'iso') {
      const fx = -Math.sin(P.face), fz = -Math.cos(P.face), cone = def.gun ? 0.97 : 0.7;
      for (const e of alive) {
        const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz);
        if (d > def.range + 0.4) continue; if ((dx * fx + dz * fz) / (d || 1) < cone && d > 0.6) continue;
        if (def.gun && !G.los(P.x, P.z, e.x, e.z)) continue;
        const head = aimHead || cursorOnHead(e);
        if (!best || d < best.d) best = { e, d, head, pt: new THREE.Vector3(e.x, e.y + (head ? 1.8 : 1), e.z) };
      }
      return best;
    }
    G.cam.getWorldPosition(v3); ray.origin.copy(v3); G.cam.getWorldDirection(ray.direction);
    for (const e of alive) {
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz);
      if (d > def.range + 0.4) continue;
      sph.set(e.headPos(), 0.27);
      let hit = ray.intersectSphere(sph, new THREE.Vector3()), head = true;
      if (!hit) { box3.min.set(e.x - 0.45, e.y, e.z - 0.45); box3.max.set(e.x + 0.45, e.y + 1.55, e.z + 0.45); hit = ray.intersectBox(box3, new THREE.Vector3()); head = false; }
      if (!hit) continue;
      if (def.gun && !G.los(P.x, P.z, e.x, e.z)) continue;
      if (!best || d < best.d) best = { e, d, head, pt: hit };
    }
    if (!best && !def.gun) { // golpe cuerpo a cuerpo indulgente
      const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
      for (const e of alive) { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d < def.range && (dx * fx + dz * fz) / (d || 1) > 0.75 && (!best || d < best.d)) best = { e, d, head: false }; }
    }
    return best;
  }
  function attack() {
    const P = G.P, w = P.wep, def = WEP[w];
    if (P.atkT > 0 || P.hidden) return;
    if (def.gun) {
      if (P.mag[w] <= 0) { A.play('click'); P.atkT = 0.3; if (Inv.has(def.gun)) reload(); else UI.log('Sin munición.'); return; }
      P.mag[w]--; A.play(w === 'pistola' ? 'shot' : 'shotgun'); noise(P.x, P.z, 32, true); G.muzzle = 0.06;
    } else A.play('swing');
    P.atkT = def.cd; P.atkAnim = 1;
    const t = pickTarget(w, G.view === 'iso' ? P.aiming : false);
    if (t) {
      let dmg = (t.head ? def.head : def.body) * G.diff().w;
      if (!def.gun && P.boost > 0) dmg *= 2;
      t.e.damage(dmg, t.head, P);
      if (!def.gun) A.play(w === 'cuchillo' ? 'slash' : 'punch', t.e.x, t.e.z);
      UI.log((t.head ? '¡A la cabeza! ' : '') + '−' + num(dmg));
      if (!def.gun) noise(P.x, P.z, 6, true);
    }
  }
  function reload() {
    const P = G.P, def = WEP[P.wep]; if (!def.gun) return;
    const need = def.mag - P.mag[P.wep], have = Inv.count(def.gun); if (need <= 0) return; if (!have) { UI.log('Sin munición.'); return; }
    const k = Math.min(need, have); Inv.take(def.gun, k); P.mag[P.wep] += k; P.atkT = 1.0; A.play('reload');
  }
  // Cada muerte trae reemplazos: 1 en el primer lapso, 2 en el siguiente, y así (lapso: 5 min en Fácil, 3 en las demás)
  const MAX_ALIVE = 40; // tope para que el juego no se trabe
  G.onKill = function (e) {
    G.F.kills++; e.deadT = 60; UI.log('El prisionero cae.');
    const n = G.waveN(), alive = G.enemies.filter((o) => !o.dead).length;
    for (let i = 0; i < Math.min(n, MAX_ALIVE - alive); i++) respawn(e);
  };
  const touching = (a, b) => a.px[0] <= b.px[2] + 6 && a.px[2] >= b.px[0] - 6 && a.px[1] <= b.px[3] + 6 && a.px[3] >= b.px[1] - 6;
  function respawn(e) {
    // Fuera del cuarto donde cayó, del cuarto del jugador y de los que colindan con ellos
    const P = G.P, near = [G.roomAt(e.x, e.z), G.roomAt(P.x, P.z)].filter(Boolean);
    const ok = G.ROOMS.filter((r) => !/^(elv|sub|baj)/.test(r.id) && !near.some((q) => touching(q, r)));
    let best = null;
    for (let t = 0; t < 60 && ok.length; t++) {
      const s = freeSpot(ok[(Math.random() * ok.length) | 0], Math.random, []); if (!s || inVault(s.x, s.z)) continue;
      const d = Math.hypot(s.x - P.x, s.z - P.z); if (d > 22) { best = s; break; } if (!best || d > best.d) best = { x: s.x, z: s.z, d };
    }
    if (!best) return;
    const m = new G.Prisoner(nextId++, best.x, best.z); G.enemies.push(m); return m;
  }
  G.respawn = respawn;
  G.hurtPlayer = function (base, src) {
    const P = G.P; if (P.dead) return;
    const d = Math.ceil((base / Math.max(1, G.armorTotal())) * G.diff().k - 1e-9);
    P.hp = Math.max(0, P.hp - d); P.adr = Math.min(100, P.adr + 12); G.dmgFlash = 1;
    A.play('hurt'); UI.log('Recibes ' + d + ' de daño.');
    if (P.hidden) exitLocker(true);
    if (P.hp <= 0) die();
  };
  // r: radio en el que se oye bien. Hasta 2.4 veces ese radio se oye a medias. own: lo hizo el jugador (mueve la barra)
  function noise(x, z, r, own) {
    if (own) { const P = G.P, v = Math.min(100, 100 * Math.pow(r / 32, 0.6)); if (v >= P.noise) { P.noise = v; P.noiseHold = 0.45; } }
    for (const e of G.enemies) if (!e.dead) { const d = Math.hypot(e.x - x, e.z - z); if (d < r) e.hear(x, z, true); else if (d < r * 2.4) e.hear(x, z, false); }
  }
  // ¿Hay una reja cerrada entre dos puntos? (se ve a través, pero no se golpea a través)
  G.gateBetween = function (ax, az, bx, bz) {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.08));
    for (const c of G.gateCols) if (!c.off) for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; if (x > c.x1 && x < c.x2 && z > c.z1 && z < c.z2) return true; }
    return false;
  };
  G.noise = noise;
  function die() {
    const P = G.P; P.dead = true; G.state = 'dead';
    if (document.pointerLockElement) document.exitPointerLock();
    setTimeout(() => {
      UI.screen(`<div class="scr"><h1>HAS MUERTO</h1><p>La campana sigue sonando en el pasillo.</p><div class="col">${UI.slotButtons()}<button data-new="1">Volver a empezar</button><button data-title="1">Menú principal</button></div></div>`);
    }, 1400);
  }

  // ---------- Lanzar ----------
  function throwItem() {
    const P = G.P, id = Inv.has('botella') ? 'botella' : Inv.has('ladrillo') ? 'ladrillo' : null;
    if (!id) { UI.log('No tienes nada para lanzar (ladrillos o botellas).'); return; }
    Inv.take(id, 1); A.play('throw');
    let dir;
    if (G.view === 'iso') dir = new THREE.Vector3(-Math.sin(P.face), 0.35, -Math.cos(P.face));
    else { dir = new THREE.Vector3(); G.cam.getWorldDirection(dir); dir.y += 0.25; }
    dir.normalize().multiplyScalar(11);
    const mesh = new THREE.Mesh(G.boxGeo(id === 'botella' ? 0.07 : 0.2, id === 'botella' ? 0.25 : 0.1, id === 'botella' ? 0.07 : 0.1, 0.5), id === 'botella' ? G.M.rock : G.M.brick);
    mesh.position.set(P.x - Math.sin(P.face) * 0.4, P.y + P.eye - 0.2, P.z - Math.cos(P.face) * 0.4);
    G.scene.add(mesh);
    G.projs.push({ id, mesh, v: dir, life: 4 });
  }
  function updateProjs(dt) {
    for (let i = G.projs.length - 1; i >= 0; i--) {
      const p = G.projs[i], m = p.mesh;
      p.v.y -= 14 * dt; p.life -= dt;
      const nx = m.position.x + p.v.x * dt, ny = m.position.y + p.v.y * dt, nz = m.position.z + p.v.z * dt;
      m.rotation.x += dt * 9; m.rotation.z += dt * 6;
      let hit = ny <= G.floorY(nx, nz) + 0.05 || G.pointBlocked(nx, ny, nz) || p.life <= 0;
      for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - nx, e.z - nz) < 0.5 && ny < e.y + 2) { hit = true; e.damage(5 * G.diff().w, ny > e.y + 1.6, G.P); }
      if (!hit) { m.position.set(nx, ny, nz); continue; }
      const x = m.position.x, z = m.position.z;
      G.scene.remove(m); G.projs.splice(i, 1);
      if (p.id === 'botella') { A.play('glass', x, z); noise(x, z, 18); }
      else { A.play('thud', x, z); noise(x, z, 14); const d = { id: 'ladrillo', q: 1, x, z }; G.F.drops.push(d); spawnItem('ladrillo', 1, x, z, 0, null).drop = d; }
    }
  }

  // ---------- Interacción ----------
  let focus = null;
  function findInteract() {
    const P = G.P, fx = -Math.sin(P.face), fz = -Math.cos(P.face);
    let best = null, bs = 1e9;
    for (const it of G.inter) {
      if (it.gone) continue;
      let dx = it.x - P.x, dz = it.z - P.z;
      if (it.type === 'door' && it.col) { dx = G.clamp(P.x, it.col.x1, it.col.x2) - P.x; dz = G.clamp(P.z, it.col.z1, it.col.z2) - P.z; } // al punto más cercano de la reja, no a su centro
      const d = Math.hypot(dx, dz);
      const r = it.type === 'msg' ? 2.4 : it.type === 'door' ? 2.0 : it.type === 'locker' || it.type === 'stash' ? 1.1 : 1.7;
      if (d > r) continue;
      const dot = (dx * fx + dz * fz) / (d || 1);
      if (d > (G.view === 'iso' ? 1.3 : 0.7) && dot < 0.35) continue; // en isométrica no hace falta apuntar con precisión
      const s = d - dot * 0.8 + (it.type === 'msg' ? 1 : it.type === 'door' && it.need && Inv.has(it.need) ? -0.6 : it.type === 'stash' && G.F.taken.has('S' + it.id) ? 0.7 : 0);
      if (s < bs) { bs = s; best = it; }
    }
    return best;
  }
  const doorSide = (it) => (it.from === 'n' ? G.P.z < it.z : true);
  function promptFor(it) {
    const key = T.on ? '[USAR]' : pad.on && G.time - pad.used < 5 ? '[X]' : '[E]';
    if (it.type === 'item') return key + ' Recoger ' + I[it.id].n + (it.q > 1 ? ' ×' + it.q : '');
    if (it.type === 'locker') return key + ' Esconderse en el casillero';
    if (it.type === 'doc') return key + ' Leer documento';
    if (it.type === 'stash') return key + (G.F.taken.has('S' + it.id) ? ' (Vacío) ' : ' Registrar ') + it.name;
    if (it.type === 'curtain') return key + (it.c.shut ? ' Abrir la cortina' : ' Cerrar la cortina');
    if (it.type === 'cctv') return key + ' Ver las cámaras de seguridad';
    if (it.secret) return key + ' Empujar el librero (hay rayones en el piso)';
    if (it.type === 'bench') return key + ' Usar la mesa de trabajo';
    if (it.type === 'door' && it.from) return key + (doorSide(it) ? ' Quitar el pasador' : ' Revisar la reja');
    if (it.type === 'door') return key + (Inv.has(it.need) ? ' Abrir con ' + I[it.need].n : ' Revisar la puerta (chapa ' + I[it.need].cn + ')');
    return key + ' Revisar';
  }
  function interact(it) {
    const P = G.P;
    if (it.type === 'item') {
      const left = Inv.add(it.id, it.q);
      if (left === it.q) { UI.log('Inventario lleno. Reacomoda o tira algo (Tab).'); A.play('locked'); return; }
      A.play('pickup');
      UI.log('Recoges: ' + I[it.id].n + (it.q - left > 1 ? ' ×' + (it.q - left) : ''));
      if (left > 0) { it.q = left; return; }
      it.gone = true; G.scene.remove(it.mesh);
      if (it.key) G.F.taken.add(it.key);
      if (it.drop) G.F.drops = G.F.drops.filter((d) => d !== it.drop);
      G.inter = G.inter.filter((o) => o !== it);
      if (it.id === 'llave_izq') advance(2);
      if (it.id === 'linterna') { advance(3); P.flash = true; UI.log('Linterna: ' + Math.ceil(P.fbat) + '/4 barras. [F] o LB para apagarla.'); }
      if (it.id === 'llave_bov') advance(4);
      if (it.id === 'llave_sot') advance(5);
      if (I[it.id].wep && P.wep === 'puno') P.wep = I[it.id].wep;
    } else if (it.type === 'locker') { used('use'); enterLocker(it); }
    else if (it.type === 'stash') openStash(it);
    else if (it.type === 'curtain') { G.setCurtain(it.c, !it.c.shut); G.buildNav(); A.play('page'); noise(P.x, P.z, 3, true); }
    else if (it.type === 'cctv') { used('use'); startCctv(); }
    else if (it.secret) { setDoor(it, true); G.F.unlocked.add(it.id); G.buildNav(); A.play('gate', it.x, it.z); noise(P.x, P.z, 8, true); UI.log('El librero se corre. Detrás hay una habitación.'); }
    else if (it.type === 'bench') UI.openDiary(5);
    else if (it.type === 'doc') { G.F.docs.add(it.id); UI.readDoc(it.id); }
    else if (it.type === 'door') {
      if (it.from ? doorSide(it) : Inv.has(it.need)) {
        if (it.need) Inv.take(it.need, 1); setDoor(it, true); G.F.unlocked.add(it.id); G.buildNav(); A.play('unlock');
        if (it.id === 'sot') { endGame(); return; }
        A.play('gate', it.x, it.z); noise(P.x, P.z, 9, true); UI.log((it.name || 'La puerta') + ': abierta.');
      } else { UI.log(it.text); A.play('locked'); }
    } else if (it.type === 'msg') UI.log(it.text);
  }
  // Muebles que se registran una vez: lo que traen depende de la semilla de la partida
  function openStash(it) {
    const key = 'S' + it.id; if (G.F.taken.has(key)) { UI.log('Ya no hay nada.'); A.play('click'); return; }
    let h = G.F.seed | 0; for (const c of it.id) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    const R = G.rng(h >>> 0), got = it.pool.filter((p) => R() < p[2]);
    const snap = Inv.dump(); if (!got.every(([id, q]) => Inv.add(id, q) === 0)) { Inv.restore(snap); UI.log('No te cabe lo que hay adentro (' + got.map(([id, q]) => I[id].n + (q > 1 ? ' ×' + q : '')).join(', ') + '). Haz espacio.'); A.play('locked'); return; }
    G.F.taken.add(key); A.play(got.length ? 'pickup' : 'locker'); noise(G.P.x, G.P.z, 4, true);
    UI.log(got.length ? 'Encuentras: ' + got.map(([id, q]) => I[id].n + (q > 1 ? ' ×' + q : '')).join(', ') : 'Está vacío.');
  }
  // ---------- Cámaras de seguridad ----------
  // Mientras miras los monitores el juego sigue: te pueden atrapar por la espalda.
  G.cctv = null; let camSw = 0, camHp = 0, camStick = 0;
  function startCctv() { const P = G.P; G.cctv = G.cctvLast || 0; camSw = 0.35; camHp = P.hp; P.flash = P.lighter = false; P.camOn = P.nv = false; P.aiming = false; G.setClip(false); G.ceil.visible = true; A.play('nv'); }
  function endCctv() { G.cctvLast = G.cctv; G.cctv = null; used('use'); used('jump'); used('crouch'); used('diary'); mbp = {}; G.setClip(G.view === 'iso'); G.ceil.visible = G.view !== 'iso'; A.play('beep'); }
  function cctvTick(dt) {
    const P = G.P, n = G.CAMS.length, st = Math.abs(pad.ax[0]) > 0.6 ? Math.sign(pad.ax[0]) : Math.abs(T.mx) > 0.6 ? Math.sign(T.mx) : 0;
    let d = (KP.KeyD || KP.ArrowRight || pp(5) || pp(15) ? 1 : 0) - (KP.KeyA || KP.ArrowLeft || pp(4) || pp(14) ? 1 : 0); if (!d && st && !camStick) d = st; camStick = st; if (!d && wheel) d = Math.sign(wheel); if (!d && mbp[0]) d = 1;
    if (d) { G.cctv = (G.cctv + d + n) % n; camSw = 0.3; A.play('beep'); }
    P.moveAmt = 0; P.stepD = 0; if (camSw > 0) camSw -= dt;
    if (P.hp < camHp || P.dead || (camSw < 0.05 && (act('use') || act('jump') || act('crouch') || act('diary') || pp(1)))) { endCctv(); return; }
    camHp = P.hp; UI.prompt(G.CAMS[G.cctv].n + (T.on ? ' · palanca ◄ ►: cambiar · [USAR]: salir' : G.padActive ? ' · LB / RB: cambiar · [X]: salir' : ' · [A] [D]: cambiar · [E]: salir'));
  }
  function cctvView() {
    const c = G.CAMS[G.cctv], cam = G.cam; cam.fov = 74; cam.position.set(c.x, c.y, c.z); cam.rotation.set(c.pitch, c.yaw + Math.sin(G.time * 0.35) * 0.22, 0, 'YXZ'); cam.updateProjectionMatrix();
    for (const e of G.enemies) e.m.root.visible = Math.hypot(e.x - c.x, e.z - c.z) < 45;
  }
  function advance(n) { if (n > G.F.obj && n < G.OBJ.length) { G.F.obj = n; UI.objective(G.OBJ[n].t); A.play('page'); } }

  // Casilleros
  function enterLocker(l) {
    const P = G.P;
    P.hidden = l; P.hidT = 0; P.hidArm = false; P.flash = false; P.lighter = false; P.stance = 'stand'; P.h = 1.8;
    // Quien te persigue de cerca y te ve entrar, te saca. A los demás les sacaste ventaja: revisan o se rinden
    const chasers = G.enemies.filter((e) => !e.dead && e.state === 'chase');
    P.hiddenSeen = new Set(chasers.filter((e) => Math.hypot(e.x - P.x, e.z - P.z) < 7.5 && G.los(e.x, e.z, P.x, P.z)).map((e) => e.id));
    for (const e of chasers) if (!P.hiddenSeen.has(e.id)) e.loseTo(l);
    P.lockYaw = l.yaw; P.yaw = P.lockYaw; P.pitch = 0;
    P.x = l.lx; P.z = l.lz; A.play('locker'); UI.log(P.hiddenSeen.size ? 'Te vieron entrar. ¡Sal de ahí!' : 'Te escondes.');
  }
  function exitLocker(forced) {
    const P = G.P, l = P.hidden; if (!l) return;
    // La misma pulsación no debe volver a esconderte: antes salías y entrabas en el mismo cuadro
    used('use'); used('jump'); P.hidden = null; P.x = l.x; P.z = l.z; P.face = P.yaw; A.play('locker');
    if (forced) UI.log('¡Te sacaron del casillero!');
  }

  // ---------- Consejos: cada control se explica la primera vez que sirve ----------
  const tips = (function () {
    let seen = new Set(), queue = [], cur = null, t = 0, clock = 0;
    const key = (kb, pd, tc) => (T.on ? tc : G.padActive ? pd : kb);
    const say = (id, f) => { if (seen.has(id)) return; seen.add(id); queue.push(f); };
    const el = $('tip');
    return {
      reset(a) { seen = new Set(a || []); queue = []; cur = null; t = 0; clock = 0; el.classList.remove('on'); },
      dump: () => [...seen],
      update(dt) {
        const P = G.P; clock += dt;
        if (!G.S.tips) { queue = []; cur = null; el.classList.remove('on'); return; }
        const room = G.roomAt(P.x, P.z), inside = room && !room.out;
        if (clock > 1) say('move', () => `Muévete con ${key('W A S D', 'el stick izquierdo', 'la palanca')}. Corre con ${key('Shift', 'el clic del stick izquierdo', 'la palanca al borde')}.`);
        if (clock > 7) say('doc', () => `Las notas brillan. Léelas con ${key('[E]', '[X]', 'Usar')}: hay una sobre un cajón, junto al camino de entrada.`);
        if (inside) say('lighter', () => `Está oscuro. Prende el encendedor con ${key('[G]', 'RB', 'Fuego')}.`);
        if (inside && clock > 40) say('cam', () => `Con la cámara ${key('[Q]', '(cruceta ↑)', '(botón Cámara)')} puedes usar visión nocturna: ${key('[N]', 'cruceta ↓', 'Noct.')}. Gasta batería.`);
        if (P.noise > 50) say('noise', () => 'La barra de ruido sube al correr, pelear o disparar. Los prisioneros van hacia el sonido.');
        if (G.enemies.some((e) => !e.dead && Math.hypot(e.x - P.x, e.z - P.z) < 13 && G.los(e.x, e.z, P.x, P.z))) { say('sneak', () => `Hay un prisionero cerca. Agáchate con ${key('[C]', 'B', 'Agachar')} y apaga la luz para que no te vea.`); say('head', () => (G.view === 'iso' ? `Mantén ${key('clic derecho, o pon el cursor en su cabeza,', 'LT', 'Apuntar')} para pegarle en la cabeza: triple daño con el cuchillo.` : 'Apunta a la cabeza: el cuchillo hace el triple de daño.')); }
        if (inside && G.inter.some((l) => l.type === 'locker' && Math.hypot(l.x - P.x, l.z - P.z) < 2)) say('locker', () => `Escóndete en el casillero con ${key('[E]', '[X]', 'Usar')}. Sales igual, o caminando.`);
        if (Inv.has('ladrillo') || Inv.has('botella')) say('throw', () => `Lanza ladrillos y botellas con ${key('[T]', 'cruceta ←', 'Lanzar')} para distraerlos.`);
        if (Inv.items.some((i) => I[i.id].tag)) say('key', () => 'La etiqueta de la llave tiene el mismo color que la chapa de su reja. En el mapa, la ✕ también.');
        if (Inv.items.some((i) => /^(chatarra|tela|cinta|polvora|placa|pieza)$/.test(i.id))) say('craft', () => `Con materiales fabricas armas y munición en el Taller del diario ${key('[J]', '(Start)', '')}. La armadura, en una mesa de trabajo.`);
        if (Inv.has('pistola') || Inv.has('escopeta')) say('gun', () => `Apunta con ${key('clic derecho', 'LT', 'Apuntar')} y recarga con ${key('[R]', '[X]', 'Recargar')}. Los disparos se oyen lejísimos.`);
        if (Inv.has('linterna')) say('flash', () => `Linterna: ${key('[F]', 'LB', 'Luz')}. Se recarga con 2 pilas. Los prisioneros la ven de lejos.`);
        if (P.hp < 60 && ['vendas', 'inyeccion', 'botiquin'].some((i) => Inv.has(i))) say('heal', () => (G.padActive && !T.on ? 'Cúrate desde el inventario (Y).' : `Cúrate rápido con ${key('[H]', '', 'Curar')}.`));
        if (P.boost > 0) say('boost', () => 'Adrenalina: unos segundos con más velocidad y golpes al doble.');
        if (cur) { t -= dt; if (t <= 0) { cur = null; t = 1.2; el.classList.remove('on'); } } else if (t > 0) t -= dt;
        else if (queue.length) { cur = queue.shift()(); el.textContent = cur; el.classList.add('on'); t = 7; }
      },
    };
  })();
  G.tips = tips;

  // ---------- Final ----------
  function endGame() {
    G.state = 'end'; if (document.pointerLockElement) document.exitPointerLock();
    let f = 0; const id = setInterval(() => { f += 0.05; G.post.uniforms.fade.value = Math.min(1, f); if (f >= 1) { clearInterval(id); showEnd(); } }, 50);
  }
  function showEnd() {
    const m = Math.floor(G.time / 60), s = Math.floor(G.time % 60);
    UI.screen(`<div class="scr"><h1>La reja cede</h1><p>Debajo, la escalera respira. Bajas.</p><p><b>Fin de la planta baja.</b> Sótano 1: próximamente.</p>
      <p class="dim">Tiempo ${m} min ${s} s · documentos ${G.F.docs.size}/${Object.keys(G.DOCS).length} · prisioneros abatidos ${G.F.kills} · dificultad ${G.diff().n} · armadura ${G.armorTotal()}/10</p>
      <div class="col"><button data-new="1">Jugar de nuevo</button><button data-title="1">Menú principal</button></div></div>`);
  }

  // ---------- Actualización del jugador ----------
  const tmp = { x: 0, z: 0 };
  function tryStance(s) {
    const P = G.P, H = { stand: 1.8, crouch: 1.15, prone: 0.5 }[s];
    if (H > P.h + 0.01 && G.headBlocked(P.x, P.z, 0.28, P.y + P.h, P.y + H)) { UI.log('No hay espacio para levantarte.'); return false; }
    P.stance = s; return true;
  }
  function updatePlayer(dt) {
    const P = G.P;
    const lookX = pad.ax[2] + T.rx, lookY = pad.ax[3] + T.ry;
    if (P.hidden) {
      const s = 0.0022 * G.S.sens;
      P.yaw = P.lockYaw + G.clamp(P.yaw - P.lockYaw - mdx * s - lookX * 1.5 * dt, -0.6, 0.6);
      P.pitch = G.clamp(P.pitch - mdy * s * (G.S.invY ? -1 : 1) - lookY * dt, -0.4, 0.4);
      // Sale con usar, saltar, clic o caminando (tras medio segundo, para no salirse con la tecla con la que se llegó)
      P.hidT = (P.hidT || 0) + dt; const walk = K.KeyW || K.KeyS || K.KeyA || K.KeyD || Math.hypot(pad.ax[0], pad.ax[1]) > 0.6 || Math.hypot(T.mx, T.my) > 0.6;
      if (!walk) P.hidArm = true;
      if (act('use') || act('jump') || (P.hidT > 0.5 && mbp[0]) || (P.hidT > 0.5 && P.hidArm && walk)) { mbp[0] = false; exitLocker(false); }
      P.face = P.yaw; P.moveAmt = 0;
      return;
    }
    // Mirar
    if (G.view !== 'iso') {
      const s = 0.0022 * G.S.sens * (P.aiming ? 0.6 : 1), inv = G.S.invY ? -1 : 1;
      P.yaw -= mdx * s + lookX * 2.6 * G.S.pad * dt;
      P.pitch -= (mdy * s + lookY * 2.0 * G.S.pad * dt) * inv;
      if (K.ArrowLeft) P.yaw += 2 * dt; if (K.ArrowRight) P.yaw -= 2 * dt;
      if (K.ArrowUp) P.pitch += 1.5 * dt; if (K.ArrowDown) P.pitch -= 1.5 * dt;
      P.pitch = G.clamp(P.pitch, -1.35, 1.35);
      P.face = P.yaw;
    }
    // Postura
    if (act('crouch')) tryStance(P.stance === 'crouch' ? 'stand' : 'crouch');
    if (act('prone')) tryStance(P.stance === 'prone' ? 'crouch' : 'prone');
    if (pad.eatB) { if (!pad.b[1]) pad.eatB = false; pad.bHeld = 0; }
    else if (pad.b[1]) { pad.bHeld += dt; if (pad.bHeld > 0.35 && !pad.bProne) { pad.bProne = true; tryStance(P.stance === 'prone' ? 'crouch' : 'prone'); } }
    else { if (pad.prev[1] && !pad.bProne) tryStance(P.stance === 'crouch' ? 'stand' : 'crouch'); pad.bHeld = 0; pad.bProne = false; }
    const onGround = P.y <= G.groundAt(P.x, P.z, P.y, 0.3) + 0.02 && P.vy <= 0;
    if (act('jump')) { if (P.stance !== 'stand') tryStance(P.stance === 'prone' ? 'crouch' : 'stand'); else if (onGround) { P.vy = 5.6; A.play('jump'); } }
    // Movimiento
    let mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + pad.ax[0] + T.mx, mz = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) - pad.ax[1] - T.my;
    const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    if (pp(10)) pad.runT = !pad.runT; pad.still = ml < 0.2 ? (pad.still || 0) + dt : 0; if (pad.still > 0.3) pad.runT = false;
    const run = (K.ShiftLeft || K.ShiftRight || pad.runT || T.run) && P.stance === 'stand' && (G.view === 'iso' ? ml > 0.2 : mz > 0.1); // en isométrica se corre hacia cualquier lado
    P.run = run;
    let spd = P.stance === 'prone' ? 0.75 : P.stance === 'crouch' ? 1.5 : run ? 4.6 : 2.6;
    if (P.boost > 0) spd *= 1.25; if (P.aiming) spd *= 0.6; if (P.y > 0.05 && P.vy !== 0) spd *= 0.9;
    const yawM = G.view === 'iso' ? ISO_YAW : P.yaw;
    const fx = -Math.sin(yawM), fz = -Math.cos(yawM), rx = Math.cos(yawM), rz = -Math.sin(yawM);
    const vx = (fx * mz + rx * mx) * spd, vz = (fz * mz + rz * mx) * spd;
    // Orientación en isométrica
    if (G.view === 'iso') {
      let tf = null;
      if (Math.hypot(lookX, lookY) > 0.3) { const dx = rx * lookX - fx * lookY, dz = rz * lookX - fz * lookY; tf = Math.atan2(-dx, -dz); }
      else if (G.time - mouseIso.t < 1.5 && G.time - pad.used > 1) {
        const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(mouseIso.x, mouseIso.y), G.cam);
        const t = (1 + P.y - rc.ray.origin.y) / rc.ray.direction.y;
        if (t > 0) { const gx = rc.ray.origin.x + rc.ray.direction.x * t, gz = rc.ray.origin.z + rc.ray.direction.z * t; tf = Math.atan2(-(gx - P.x), -(gz - P.z)); }
      } else if (ml > 0.2) tf = Math.atan2(-vx, -vz);
      if (tf != null) { let d = tf - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 14); }
    }
    tmp.x = P.x + vx * dt; tmp.z = P.z + vz * dt;
    G.collide(tmp, 0.3, P.y, P.y + P.h);
    const moved = Math.hypot(tmp.x - P.x, tmp.z - P.z);
    P.x = tmp.x; P.z = tmp.z;
    // Vertical
    const gr = G.groundAt(P.x, P.z, P.y, 0.3);
    if (P.y > gr + 0.01 || P.vy > 0) {
      P.vy -= 15 * dt; P.y += P.vy * dt;
      if (P.y <= gr) { if (P.vy < -4) { A.play('land'); noise(P.x, P.z, 7, true); } P.y = gr; P.vy = 0; }
    } else { P.y += (gr - P.y) * Math.min(1, dt * 15); P.vy = 0; }
    const th = { stand: 1.8, crouch: 1.15, prone: 0.5 }[P.stance];
    P.h += (th - P.h) * Math.min(1, dt * 10); P.eye = P.stance === 'prone' ? 0.38 : P.h * 0.91;
    // Pasos y ruido
    P.moveAmt += ((moved / dt > 0.2 ? 1 : 0) - P.moveAmt) * Math.min(1, dt * 8);
    P.walkPh += moved * (P.stance === 'prone' ? 4 : 2.6);
    P.stepD += moved;
    const stepLen = run ? 1.5 : P.stance === 'stand' ? 1.0 : 0.9;
    if (P.stepD > stepLen && onGround) {
      P.stepD = 0;
      const room = G.roomAt(P.x, P.z), out = room && room.out;
      if (P.stance === 'stand') { A.play(out ? 'stepOut' : 'step'); noise(P.x, P.z, run ? 11 : 4.5, true); }
      else { A.play('stepSoft'); noise(P.x, P.z, P.stance === 'crouch' ? 1.6 : 1, true); }
    }
    // Límites del mapa
    const Bd = G.BOUNDS; P.x = G.clamp(P.x, Bd.x1, Bd.x2); P.z = G.clamp(P.z, Bd.z1, Bd.z2);
  }

  // ---------- Cámara ----------
  const fwd = new THREE.Vector3(); let isoY = 0;
  function updateCamera(dt) {
    const P = G.P, cam = G.cam;
    const bob = G.view === 'fp' ? Math.sin(P.walkPh * 2) * 0.035 * P.moveAmt : 0;
    let fov = G.S.fov;
    if (P.aiming && G.view !== 'iso') fov *= 0.78;
    if (P.camOn && wheelZoom > 0) fov /= 1 + wheelZoom;
    if (G.view === 'iso') {
      cam.fov = 38; isoY += (P.y - isoY) * Math.min(1, dt * 6); cam.position.set(P.x + 12, 17 + isoY, P.z + 12); cam.lookAt(P.x, 0.6 + isoY, P.z);
    } else {
      cam.fov = fov;
      fwd.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
      const ey = P.y + P.eye + bob;
      if (G.view === 'fp' || P.hidden) {
        cam.position.set(P.x, ey, P.z);
        if (P.stance === 'prone' && !P.hidden) cam.position.add(new THREE.Vector3(-Math.sin(P.yaw) * 0.55, 0, -Math.cos(P.yaw) * 0.55));
      } else {
        const rx = Math.cos(P.yaw) * 0.5, rz = -Math.sin(P.yaw) * 0.5;
        const tx = P.x + rx, ty = ey + 0.15, tz = P.z + rz;
        let d = 2.9;
        for (let t = 0.2; t < 2.9; t += 0.1) { if (G.pointBlocked(tx - fwd.x * t, ty - fwd.y * t, tz - fwd.z * t)) { d = Math.max(0.3, t - 0.25); break; } }
        cam.position.set(tx - fwd.x * d, Math.max(G.floorY(tx, tz) + 0.2, ty - fwd.y * d), tz - fwd.z * d);
      }
      cam.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
    }
    cam.updateProjectionMatrix();
    A.listener.x = P.x; A.listener.z = P.z; A.listener.yaw = G.view === 'iso' ? ISO_YAW : P.yaw;
  }
  let wheelZoom = 0;

  // ---------- Luces del jugador ----------
  function updateLights(dt) {
    const P = G.P;
    if (P.flash && !Inv.has('linterna')) P.flash = false;
    if (P.flash && !P.hidden) {
      P.fbat = Math.max(0, P.fbat - dt / BAR_SECS);
      if (P.fbat <= 0) { P.flash = false; A.play('click'); UI.log(Inv.count('pila') >= 2 ? 'La linterna se apagó. Pulsa [F] para recargarla con 2 pilas.' : 'La linterna se quedó sin batería. Necesitas 2 pilas.'); }
    }
    const hasFl = P.flash && !P.hidden;
    const dim = P.fbat < 0.25 ? 0.55 + Math.sin(G.time * 17) * 0.25 : 1;
    flash.visible = hasFl; flash.intensity = hasFl ? (2.4 + Math.sin(G.time * 31) * 0.04) * dim : 0;
    let o, d;
    if (G.view === 'iso') { o = new THREE.Vector3(P.x - Math.sin(P.face) * 0.3, P.y + Math.max(0.4, P.h * 0.78), P.z - Math.cos(P.face) * 0.3); d = new THREE.Vector3(-Math.sin(P.face), -0.22, -Math.cos(P.face)); }
    else { o = G.cam.position.clone(); d = new THREE.Vector3(); G.cam.getWorldDirection(d); if (G.view === 'tp') o.set(P.x - Math.sin(P.yaw) * 0.3 + Math.cos(P.yaw) * 0.2, P.y + P.eye - 0.2, P.z - Math.cos(P.yaw) * 0.3 - Math.sin(P.yaw) * 0.2); else o.add(new THREE.Vector3(Math.cos(P.yaw) * 0.15, -0.12, -Math.sin(P.yaw) * 0.15)); }
    flash.position.copy(o); flash.target.position.copy(o).add(d.multiplyScalar(10));
    const li = P.lighter && Inv.has('encendedor') && !P.hidden;
    lighter.intensity = li ? 1.25 + Math.sin(G.time * 23) * 0.15 + Math.sin(G.time * 7.3) * 0.1 : 0;
    lighter.position.set(P.x - Math.sin(P.face) * 0.4 - Math.cos(P.face) * 0.2, P.y + Math.max(0.3, P.eye - 0.3), P.z - Math.cos(P.face) * 0.4 + Math.sin(P.face) * 0.2);
    // Cámara y visión nocturna
    if (P.camOn) { P.bat = Math.max(0, P.bat - (P.nv ? (dt * 100) / NV_SECS : 0)); if (P.bat <= 0 && P.nv) { P.nv = false; UI.log('Batería de la cámara agotada. Recarga la linterna con 2 pilas o usa una batería.'); } }
    nvLight.intensity = P.nv ? 0.5 : 0;
    amb.intensity = (G.view === 'iso' ? 0.85 : 0.5) + G.weather.L * (0.15 + G.weather.out * 0.9);
    if (G.view === 'iso') { fill.intensity = P.nv ? 0.35 : 1.1; fill.distance = 10; fill.position.set(P.x, P.y + 3, P.z); }
    else if (G.view === 'tp' && !P.hidden) { fill.intensity = 1.0; fill.distance = 5; fill.position.copy(G.cam.position); }
    else fill.intensity = 0;
    const tvw = G.cctv != null; if (tvw) { nvLight.intensity = 0.75; amb.intensity = 0.7; fill.intensity = 0; }
    G.post.uniforms.nv.value = P.nv || tvw ? 1 : 0; G.post.uniforms.camOn.value = P.camOn || tvw ? 1 : 0; G.post.uniforms.fade.value = tvw && camSw > 0.12 ? 0.9 : 0;
    lampTick(G.view === 'iso' && G.cctv == null ? P : G.cam.position);
  }
  // Las lámparas a menos de 24 m parpadean; las seis más cercanas alumbran de verdad
  function lampTick(at) {
    const near = [];
    for (const l of G.lights) {
      const d = Math.hypot(l.x - at.x, l.z - at.z); if (d > 24) continue;
      const f = Math.sin(G.time * 13 + l.ph) * Math.sin(G.time * 3.1 + l.ph * 2);
      const off = l.flick ? Math.sin(G.time * 1.7 + l.ph) + Math.sin(G.time * 23 + l.ph * 3) * 0.6 > 0.75 : !l.tv && !l.red && l.hex === 0xffb070 && Math.sin(G.time * 0.7 + l.ph) > 0.85 && f > 0;
      l.now = l.red ? l.base * (0.35 + 0.65 * Math.max(0, Math.sin(G.time * 5))) : off ? 0.04 : l.base * (0.88 + f * 0.12);
      if (l.b) l.b.material.color.setHex(off ? 0x302a20 : l.on || 0xffd9a0);
      l.d = d; near.push(l);
    }
    near.sort((a, b) => a.d - b.d);
    pool.forEach((L, i) => {
      const l = near[i]; if (!l) { L.intensity = 0; return; }
      const last = near[pool.length], edge = last ? G.clamp((last.d - l.d) / 1.5, 0, 1) : 1; // se apaga suave al ceder su lugar
      L.position.set(l.x, l.y, l.z); L.color.copy(colL.setHex(l.hex)); L.intensity = l.now * edge * 1.25;
    });
    const k = Math.sin(G.time * 5) > -0.2; for (const m of G.blink) m.color.setHex(k ? 0xff2a14 : 0x3a0a06);
  }

  // ---------- Modelo y arma en primera persona ----------
  function updateModels(dt) {
    const P = G.P;
    pModel.root.visible = (G.view !== 'fp' || G.cctv != null) && !P.hidden;
    pModel.root.position.set(P.x, P.y, P.z); pModel.root.rotation.y = P.face;
    P.gunOut = (P.wep === 'pistola' || P.wep === 'escopeta') && P.aiming;
    G.animPlayer(pModel, P, dt);
    const showVm = G.view === 'fp' && !P.hidden && !P.camOn && G.cctv == null;
    vm.vm.visible = showVm;
    if (showVm) {
      const sw = Math.sin(P.walkPh * 2) * 0.01 * P.moveAmt, k = P.atkAnim;
      const thrust = k > 0 ? Math.sin(k * Math.PI) * 0.18 : 0;
      vm.arm.visible = vm.glove.visible = P.wep === 'puno' || P.wep === 'cuchillo';
      vm.knife.visible = P.wep === 'cuchillo'; vm.pistol.visible = P.wep === 'pistola'; vm.shotgun.visible = P.wep === 'escopeta';
      vm.arm.position.set(0.22, -0.2 + sw, -0.3 - thrust); vm.glove.position.set(0.22, -0.19 + sw, -0.52 - thrust); vm.knife.position.set(0.22, -0.16 + sw, -0.66 - thrust);
      vm.pistol.position.set(P.aiming ? 0.0 : 0.2, P.aiming ? -0.1 : -0.14 + sw, -0.55 + (G.muzzle > 0 ? 0.04 : 0));
      vm.shotgun.position.set(P.aiming ? 0.02 : 0.18, P.aiming ? -0.12 : -0.17 + sw, -0.5 + (G.muzzle > 0 ? 0.06 : 0));
      const li = P.lighter && Inv.has('encendedor');
      vm.lArm.visible = vm.lighter.visible = vm.flame.visible = li;
      vm.flame.scale.y = 0.8 + Math.random() * 0.5;
      const lv = 0.25 + (P.flash ? 0.35 : 0) + (li ? 0.3 : 0) + (P.nv ? 0.5 : 0);
      for (const m of vm.mats) m.material.color.setScalar(0).lerp(new THREE.Color(m === vm.knife ? 0x9a988e : m === vm.lighter ? 0x7a3a1c : 0x2a2724), 1).multiplyScalar(lv * 1.1);
    }
  }

  // ---------- Goteras ----------
  const dropMat = G.fogMat(new THREE.MeshBasicMaterial({ color: 0x8fa0b0, fog: true }));
  function updateDrips(dt) {
    if (G.state !== 'play' && G.state !== 'title') return;
    const P = G.state === 'title' ? { x: G.cam.position.x, z: G.cam.position.z } : G.P;
    for (const d of G.drips) {
      const near = Math.abs(d.x - P.x) < 16 && Math.abs(d.z - P.z) < 16;
      if (!near) { if (d.m) d.m.visible = false; continue; }
      if (!d.m) { d.m = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.025), dropMat); d.m.position.set(d.x, 3.1, d.z); G.scene.add(d.m); d.v = 0; }
      d.m.visible = true; d.t -= dt;
      if (d.t > 0) { d.m.position.y = 3.1; continue; }
      d.v += 9.8 * dt; d.m.position.y -= d.v * dt;
      if (d.m.position.y <= 0.05) { d.m.position.y = 3.1; d.v = 0; d.t = 0.8 + Math.random() * 2.2; if (Math.hypot(d.x - P.x, d.z - P.z) < 11) A.play('drip', d.x, d.z); }
    }
  }

  // ---------- Bucle ----------
  let last = performance.now(), muzzleL;
  G.dmgFlash = 0; G.muzzle = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    pollPad();
    handleGlobalInput();
    if (G.state === 'play' && !G.ui) {
      G.time += dt;
      tick(dt);
    } else if (G.state === 'dead') {
      G.time += dt;  G.P.pitch = Math.min(0.9, G.P.pitch + dt);
      for (const e of G.enemies) e.update(dt);
    }
    if (G.state === 'title') { G.time += dt; titleCam(dt); }
    if (G.state === 'spec') { G.time += dt; specTick(dt); }
    G.updateParticles(dt);
    if (G.state === 'play' && !G.ui) G.updateWeather(dt, G.P.x, G.P.z, 'play'); else if (G.state !== 'play' && G.state !== 'spec') { const c = G.cam.position; if (G.state === 'dead') G.updateWeather(dt, G.P.x, G.P.z, 'play'); else G.updateWeather(dt, c.x, c.z, 'title'); }
    for (const it of G.inter) if (it.hinge && it.mesh.rotation.y !== it.ang) { const d = (it.ang || 0) - it.mesh.rotation.y; it.mesh.rotation.y += Math.sign(d) * Math.min(Math.abs(d), dt * 1.5); }
    for (const it of G.inter) if (it.slide && it.mesh.position.x !== it.goal && it.goal != null) { const d = it.goal - it.mesh.position.x; it.mesh.position.x += Math.sign(d) * Math.min(Math.abs(d), dt * 0.9); }
    updateDrips(dt);
    G.dmgFlash = Math.max(0, G.dmgFlash - dt * 1.6);
    G.post.uniforms.dmg.value = Math.max(G.dmgFlash, G.P.hp < 30 && G.state === 'play' ? 0.35 + Math.sin(G.time * 4) * 0.1 : 0);
    G.post.uniforms.boost.value = G.P.boost > 0 ? 0.6 + Math.sin(G.time * 8) * 0.2 : 0;
    G.post.uniforms.t.value = G.time;
    if (Math.floor(G.time * 12) !== Math.floor((G.time - dt) * 12)) G.updateScreens();
    const isoV = G.view === 'iso' && G.state === 'play'; // vistos desde arriba, los objetos se dibujan al doble
    for (const it of G.inter) if (it.halo) { const seen = G.F.docs.has(it.id); it.halo.material.opacity = seen ? 0.1 : 0.42 + Math.sin(G.time * 2.4) * 0.14; const z = isoV ? 1.8 : 1.1; it.halo.scale.set(z, z, 1); }
    for (const it of G.inter) if (it.type === 'item' && it.mesh) { it.mesh.position.y = it.y + Math.sin(G.time * 2 + it.ph) * 0.03 + (isoV ? 0.15 : 0); { const d = I[it.id], k = it.id.startsWith('llave') ? 0.36 : 0.24, z = isoV ? 2.1 : 1; it.mesh.scale.set(d.w * k * z, d.h * k * z, 1); } it.mesh.material.color.setScalar((isoV ? 0.85 : 0.55) + Math.max(0, Math.sin(G.time * 3 + it.ph)) * 0.35); if (it.id.startsWith('llave')) it.mesh.material.color.setScalar(1.05 + Math.sin(G.time * 5) * 0.35); }
    if (muzzleL) { G.muzzle -= dt; muzzleL.intensity = G.muzzle > 0 ? 3 : 0; muzzleL.position.copy(G.cam.position); }
    if (G.state === 'play') UI.hud(dt);
    UI.padHint(G.padActive && G.ui === 'diary');
    if (G.ui === 'diary' && UI.tab === 0 && Math.floor(G.time * 4) !== Math.floor((G.time - dt) * 4)) UI.drawMap();
    G.render();
    for (const k in KP) KP[k] = false; T.press = {};
    if (G.updateTouch) G.updateTouch();
    mdx = mdy = 0; mbp = {}; wheel = 0;
  }
  // Lo que sigue pasando aunque el jugador esté mirando las cámaras
  function worldTick(dt) {
    const P = G.P;
    // Enemigos
    for (const e of [...G.enemies]) e.update(dt);
    for (const e of G.enemies) if (e.dead && (e.deadT -= dt) <= 0) { G.scene.remove(e.m.root); e.m.root.traverse((o) => o.geometry && o.geometry.dispose()); e.out = true; }
    if (G.enemies.some((e) => e.out)) G.enemies = G.enemies.filter((e) => !e.out);
    if (P.noiseHold > 0) P.noiseHold -= dt; else P.noise = Math.max(0, P.noise - dt * 70);
    updateProjs(dt);
    // Adrenalina
    const chasers = G.enemies.filter((e) => !e.dead && e.state === 'chase' && Math.hypot(e.x - P.x, e.z - P.z) < 9).length;
    if (P.boost > 0) { P.boost -= dt; if (P.boost <= 0) { P.boost = 0; UI.log('La adrenalina se disipa.'); } }
    else {
      if (chasers) P.adr += dt * (3 + chasers * 1.5) * (P.run ? 1.5 : 1); else P.adr -= dt * 1.5;
      P.adr = G.clamp(P.adr, 0, 100);
      if (P.adr >= 100) { P.boost = 12; P.adr = 0; A.play('boost'); UI.log('¡ADRENALINA! Más fuerza y velocidad.'); }
    }
    return chasers;
  }
  function watchTick(dt) {
    const n = worldTick(dt); if (G.cctv == null || G.state !== 'play') return;
    G.P.atkT = 0; updateCamera(dt); cctvView(); updateLights(dt); updateModels(dt); if (headMark) headMark.visible = false; tips.update(dt); A.update(dt, n > 0, G.P.hp);
  }
  function tick(dt) {
    const P = G.P;
    P.aiming = !!(mbtn[2] || pad.b[6] || T.aim);
    if (G.noLock && !G.ui && G.view !== 'iso' && Math.abs(mouseIso.x) > 0.85) mdx += Math.sign(mouseIso.x) * 700 * dt;
    mdx += T.dx; mdy += T.dy; T.dx = T.dy = 0;
    if (G.cctv != null) { cctvTick(dt); if (G.cctv != null) { watchTick(dt); return; } }
    updatePlayer(dt);
    // Acciones
    if (act('flash')) toggleFlash();
    if (act('lighter')) toggleLighter();
    if (act('cam')) toggleCam();
    if (act('nv')) toggleNv();
    if (act('view')) G.setView(G.view === 'fp' ? 'tp' : G.view === 'tp' ? 'iso' : 'fp');
    if (act('throw') && !P.hidden) throwItem();
    if (KP.KeyH || T.press.heal) quickHeal();
    if (KP.KeyR || T.press.reload) reload();
    for (const [k, w] of [['Digit1', 'puno'], ['Digit2', 'cuchillo'], ['Digit3', 'pistola'], ['Digit4', 'escopeta']]) if (KP[k]) setWep(w);
    if (wheel && !P.camOn) cycleWep(wheel > 0 ? 1 : -1);
    if (P.camOn && wheel) wheelZoom = G.clamp(wheelZoom - wheel * 0.25, 0, 1.5);
    if (!P.camOn) wheelZoom = 0;
    if (pp(15) || T.press.wep) cycleWep(1);
    if (mbp[0] || pp(7) || T.press.attack) attack();
    P.atkT = Math.max(0, P.atkT - dt); P.atkAnim = Math.max(0, P.atkAnim - dt * 3);
    // Interacción
    focus = P.hidden ? null : findInteract();
    UI.prompt(P.hidden ? (T.on ? '[USAR]' : pad.on && G.time - pad.used < 5 ? '[X]' : '[E]') + ' o muévete para salir del casillero' : focus ? promptFor(focus) : '');
    if (!P.hidden && act('use')) { if (focus) interact(focus); else if (pad.b[2] && WEP[P.wep].gun) reload(); }
    const chasers = worldTick(dt);
    // Cuarto actual y objetivo
    const room = G.roomAt(P.x, P.z);
    if (room) { if (!G.F.visited.has(room.id)) G.F.visited.add(room.id); if (room.id === 'ves' && G.F.obj === 0) advance(1); }
    if (G.F.obj === 0 && room && !room.out) advance(1);
    updateCamera(dt); updateLights(dt); updateModels(dt); updateHeadMark(); tips.update(dt);
    A.update(dt, chasers > 0, P.hp);
  }
  function handleGlobalInput() {
    if (G.state === 'spec') { if (!G.ui && (KP.Escape || KP.KeyM || pp(9))) endSpec(); return; }
    if (G.state !== 'play') { if (G.ui === 'screen') { if (pad.on) padMenu(); keyMenu(); } return; }
    if (G.ui) {
      // Mientras se edita un ajuste, B o Esc solo terminan la edición
      if (UI.edit && (KP.Escape || pp(1))) { UI.endEdit(); eatInput(); return; }
      if (KP.Escape || pp(1) || (G.ui === 'inv' && (KP.Tab || KP.KeyI || pp(3))) || (G.ui === 'diary' && (KP.KeyJ || KP.KeyM || pp(9))) || (G.ui === 'doc' && (KP.KeyE || pp(2) || pp(0)))) { UI.close(); eatInput(); return; }
      if (G.ui === 'inv') {
        if (KP.KeyR) UI.rotateDrag();
        if (KP.ArrowUp || KP.KeyW) UI.invNav('up'); if (KP.ArrowDown || KP.KeyS) UI.invNav('down'); if (KP.ArrowLeft || KP.KeyA) UI.invNav('left'); if (KP.ArrowRight || KP.KeyD) UI.invNav('right');
        if (KP.Enter || KP.Space) UI.invNav('ok'); if (KP.KeyU) UI.invNav('use'); if (KP.KeyX || KP.Delete) UI.invNav('drop');
      }
      if (G.ui === 'diary') { for (let i = 1; i <= 6; i++) if (KP['Digit' + i]) { UI.tab = i - 1; UI.renderDiary(true); } if (KP.PageUp) UI.shiftTab(-1); if (KP.PageDown) UI.shiftTab(1); keyMenu(); }
      if (pad.on) padMenu();
      if (!G.ui) eatInput(); // se cargó una partida o se cerró desde el menú
      return;
    }
    if (G.cctv != null) return;
    if (G.P.hidden) { if (act('diary')) UI.openDiary(); return; }
    if (act('inv')) { UI.openInv(); return; }
    if (act('map')) { UI.openDiary(0); return; }
    if (act('diary')) { UI.openDiary(); return; }
  }
  function keyMenu() {
    for (const [k, a] of [['ArrowUp', 'up'], ['ArrowDown', 'down'], ['ArrowLeft', 'left'], ['ArrowRight', 'right'], ['Enter', 'ok'], ['Space', 'ok']]) if (KP[k]) { KP[k] = false; UI.padNav(a); }
  }
  // Mando en menús: cruceta o stick izquierdo mueven la selección en cualquier dirección; el derecho desplaza la página
  let navDir = null;
  function padMenu() {
    const ms = performance.now(), dt = Math.min(0.05, (ms - (pad.menuMs || ms)) / 1000); pad.menuMs = ms;
    const inv = G.ui === 'inv';
    if (pp(0)) UI.padNav('ok');
    if (pp(4)) UI.padNav(inv ? 'rot' : 'lb'); if (pp(5)) UI.padNav(inv ? 'drop' : 'rb');
    if (inv && pp(2)) UI.invNav('use');
    const ax = pad.ax[0], ay = pad.ax[1];
    let d = pad.b[12] ? 'up' : pad.b[13] ? 'down' : pad.b[14] ? 'left' : pad.b[15] ? 'right' : null;
    if (!d && Math.max(Math.abs(ax), Math.abs(ay)) > 0.45) d = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : ay > 0 ? 'down' : 'up';
    pad.navT = (pad.navT || 0) - dt;
    if (d !== navDir) { navDir = d; pad.navT = 0.34; if (d) UI.padNav(d); }
    else if (d && pad.navT <= 0) { pad.navT = UI.edit ? 0.05 : 0.13; UI.padNav(d); }
    if (pad.ax[3] || pad.ax[2]) UI.scroll(pad.ax[2] * 900 * dt, pad.ax[3] * 1100 * dt);
  }

  // ---------- Título ----------
  function titleCam(dt) {
    const t = G.time * 0.05, c = G.cam;
    c.fov = 60; c.position.set(X(583) + Math.sin(t) * 8, 2.0, Z(1820) + Math.cos(t) * 3); c.lookAt(X(583), 3.0, Z(1560)); c.updateProjectionMatrix();
    flash.visible = false;
  }
  function showTitle() {
    G.state = 'title';
    UI.screen(`<div class="scr title"><h1>CENIZA</h1><p class="sub">Penitenciaría en ruinas · Planta baja</p>
      <div class="col"><button data-new="1">Nueva partida</button>${UI.slotButtons()}<button data-help="1">Controles</button><button data-spec="1">Modo espectador</button></div>
      <p class="dim">Beta 4 · Teclado y ratón, mando o pantalla táctil.</p></div>`);
  }
  function showHelp() {
    UI.screen(`<div class="scr"><h2>Controles</h2><div class="ctlwrap">${UI.controls}</div><div class="col"><button data-title="1">Volver</button></div></div>`);
  }
  const DTXT = G.DIFF.map((d) => {
    const less = Math.round((1 - d.w) * 100), hit = Math.ceil(((10 * d.e) / 4) * d.k - 1e-9);
    return `${less ? `Tus armas y curaciones rinden ${less}% menos.` : 'Tus armas y curaciones rinden al 100%.'} Atacan cada ${d.cd} s y cada golpe te quita ${hit} con la armadura inicial. Cada ${d.wave} min llega uno más por cada caído.`;
  });
  let chosen = 0;
  function showDiff() {
    UI.screen(`<div class="scr"><h2>Dificultad</h2><div class="diffs">${G.DIFF.map((d, i) => `<button data-diff="${i}"><b>${d.n}</b><small>${DTXT[i]}</small></button>`).join('')}</div><div class="col"><button data-title="1">Volver</button></div></div>`);
  }
  function intro() {
    G.state = 'intro';
    UI.screen(`<div class="scr intro"><p>${G.INTRO}</p><div class="col"><button data-basics="1">Continuar</button></div></div>`);
  }
  // Lo básico antes de empezar; lo demás se explica durante la partida, cuando hace falta
  function showBasics() {
    const c = T.on ? 2 : G.padActive ? 1 : 0;
    const L = [['Moverte', ['W A S D', 'Stick izquierdo', 'Palanca izquierda']], ['Mirar', ['Ratón', 'Stick derecho', 'Arrastra a la derecha']], ['Atacar', ['Clic izquierdo', 'RT', 'Atacar']], ['Usar, recoger, leer', ['E', 'X', 'Usar']],
      ['Agacharte', ['C', 'B', 'Agachar']], ['Correr (hace ruido)', ['Shift', 'Clic del stick izq.', 'Palanca al borde']], ['Encendedor', ['G', 'RB', 'Fuego']], ['Inventario', ['Tab', 'Y', 'Maleta']], ['Diario, mapa y taller', ['J', 'Start', 'Diario']]];
    UI.screen(`<div class="scr"><h2>Lo básico</h2><dl class="basics">${L.map(([t, k]) => `<div><dt>${k[c]}</dt><dd>${t}</dd></div>`).join('')}</dl><p>Lo demás se explica durante la partida. La lista completa está en Diario → Configuración.</p><div class="col"><button data-go="1">Comenzar</button></div></div>`);
  }
  $('screen').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    A.init(); A.play('page');
    if (b.dataset.new) showDiff();
    else if (b.dataset.diff) { chosen = +b.dataset.diff; intro(); }
    else if (b.dataset.basics) showBasics();
    else if (b.dataset.spec) showSpec();
    else if (b.dataset.specgo) trySpec();
    else if (b.dataset.go) { startGame(null, chosen); }
    else if (b.dataset.l) G.loadGame(+b.dataset.l);
    else if (b.dataset.help) showHelp();
    else if (b.dataset.title) { clearWorld(); G.P = newPlayer(); G.post.uniforms.fade.value = 0; showTitle(); }
  });

  // ---------- Modo espectador (solo para el creador): el mapa iluminado y con vuelo libre ----------
  // En el código solo está la huella de la clave. No es seguridad real: el juego corre en el equipo de quien juega.
  const mark = (s) => { let h = 2166136261; for (let r = 0; r < 500; r++) for (const c of s + '·ceniza') h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  const SPECKEY = 2070209689;
  function showSpec(msg) {
    UI.screen(`<div class="scr"><h2>Modo espectador</h2><p>Solo para el creador. Escribe la clave.</p><div class="col"><input id="speckey" type="password" autocomplete="off" aria-label="Clave del modo espectador"><p class="warn2" role="alert">${msg || ''}</p><button data-specgo="1">Entrar</button><button data-title="1">Volver</button></div></div>`);
    const i = $('speckey'); i.focus(); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); trySpec(); } });
  }
  function trySpec() { const v = $('speckey').value.trim().toLowerCase(); if (mark(v) === SPECKEY) startSpec(); else { A.play('locked'); showSpec('Clave incorrecta.'); } }
  const SP = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, spd: 9, roof: true, view: 'fp' };
  G.specCam = SP;
  function startSpec() {
    clearWorld(); const F = G.F; F.docs = new Set(); F.taken = new Set(); F.unlocked = new Set(); F.visited = new Set(); F.drops = []; F.kills = 0; F.seed = (Math.random() * 1e9) | 0;
    placeLockers(F.seed); G.buildNav(); spawnLoot(F.seed);
    SP.view = G.view; G.view = 'fp'; G.setClip(false); G.ceil.visible = SP.roof = true;
    Object.assign(SP, { x: X(583), y: 2, z: Z(1870), yaw: 0, pitch: 0.03, spd: 9 });
    G.state = 'spec'; UI.open(null); eatInput(); G.weather.show(false); G.setLightning(0.12);
    pModel.root.visible = vm.vm.visible = false; flash.visible = false; flash.intensity = lighter.intensity = 0; if (headMark) headMark.visible = false;
    for (const d of G.drips) if (d.m) d.m.visible = false;
    $('spec').classList.remove('hide');
  }
  function endSpec() {
    if (document.pointerLockElement) document.exitPointerLock();
    $('spec').classList.add('hide'); G.view = SP.view; G.setClip(SP.view === 'iso'); G.ceil.visible = SP.view !== 'iso';
    nvLight.intensity = 0; amb.intensity = 0.5; fill.intensity = 0; G.weather.show(true); G.weather.snap = true; G.setLightning(0); eatInput(); clearWorld(); showTitle();
  }
  const toggleRoof = () => { SP.roof = !SP.roof; G.ceil.visible = SP.roof; };
  $('specx').addEventListener('click', endSpec); $('specr').addEventListener('click', toggleRoof);
  function specTick(dt) {
    const s = 0.0022 * G.S.sens, inv = G.S.invY ? -1 : 1, lx = pad.ax[2], ly = pad.ax[3];
    SP.yaw -= (mdx + T.dx) * s + lx * 2.6 * G.S.pad * dt; SP.pitch = G.clamp(SP.pitch - ((mdy + T.dy) * s + ly * 2 * G.S.pad * dt) * inv, -1.55, 1.55); T.dx = T.dy = 0;
    if (K.ArrowLeft) SP.yaw += 2 * dt; if (K.ArrowRight) SP.yaw -= 2 * dt; if (K.ArrowUp) SP.pitch = Math.min(1.55, SP.pitch + 1.5 * dt); if (K.ArrowDown) SP.pitch = Math.max(-1.55, SP.pitch - 1.5 * dt);
    if (wheel) SP.spd = G.clamp(SP.spd * (wheel > 0 ? 0.8 : 1.25), 1.5, 40);
    if (act('view') || act('flash')) toggleRoof();
    const mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + pad.ax[0] + T.mx, mz = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) - pad.ax[1] - T.my, my = (K.Space || K.KeyE || pad.b[0] ? 1 : 0) - (K.KeyC || K.KeyQ || pad.b[1] ? 1 : 0);
    const v = SP.spd * (K.ShiftLeft || pad.b[10] || T.run ? 3 : 1) * dt, cp = Math.cos(SP.pitch), sy = Math.sin(SP.yaw), cy = Math.cos(SP.yaw), B = G.BOUNDS;
    SP.x = G.clamp(SP.x + (-sy * cp * mz + cy * mx) * v, B.x1 - 25, B.x2 + 25); SP.z = G.clamp(SP.z + (-cy * cp * mz - sy * mx) * v, B.z1 - 25, B.z2 + 25); SP.y = G.clamp(SP.y + (Math.sin(SP.pitch) * mz + my) * v, G.floorY(SP.x, SP.z) + 0.3, 90);
    const c = G.cam; c.fov = G.S.fov; c.position.set(SP.x, SP.y, SP.z); c.rotation.set(SP.pitch, SP.yaw, 0, 'YXZ'); c.updateProjectionMatrix();
    amb.intensity = 0.9; nvLight.intensity = 0.75; fill.intensity = 0.7; fill.distance = 14; fill.position.copy(c.position);
    G.scene.fog.near = 200; G.scene.fog.far = 420; G.scene.fog.color.setHex(0x39434d); G.scene.background.setHex(0x39434d); G.fogU.value.w = 0;
    for (const k of ['nv', 'camOn', 'fade']) G.post.uniforms[k].value = 0;
    A.listener.x = SP.x; A.listener.z = SP.z; A.listener.yaw = SP.yaw; A.rain(0.4, dt);
    lampTick(c.position);
    const r = G.roomAt(SP.x, SP.z); $('spect').textContent = (r ? r.name : 'Exterior') + ' · altura ' + SP.y.toFixed(1) + ' m · velocidad ' + SP.spd.toFixed(0) + ' m/s';
    $('specr').textContent = SP.roof ? 'Quitar techo (V)' : 'Poner techo (V)';
  }

  // ---------- Arranque ----------
  function boot() {
    G.initRender(canvas);
    initLights();
    G.buildWorld(); G.initWeather();
    pModel = G.buildPlayer(); G.scene.add(pModel.root);
    vm = G.buildViewModel(); G.cam.add(vm.vm);
    muzzleL = new THREE.PointLight(0xffc070, 0, 8, 2); G.scene.add(muzzleL);
    G.applySettings();
    $('loading').remove();
    showTitle();
    requestAnimationFrame(frame);
  }
  try { boot(); } catch (err) { console.error(err); const l = $('loading'); if (l) l.textContent = 'No se pudo iniciar WebGL en este navegador: ' + err.message; }
})();
