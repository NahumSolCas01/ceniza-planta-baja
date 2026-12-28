'use strict';
// Controles táctiles: palanca virtual a la izquierda, mirar arrastrando a la derecha y botones.
(function () {
  const T = (G.touch = { on: false, mx: 0, my: 0, rx: 0, ry: 0, dx: 0, dy: 0, run: false, aim: false, press: {} });
  const root = document.getElementById('touch');
  // [acción, texto, lado, x, y (en tamaños de botón desde la esquina inferior), clases]
  const BT = [
    ['attack', 'Atacar', 'r', 0.35, 1.5, 'big'], ['aim', 'Apuntar', 'r', 2.0, 1.75], ['jump', 'Saltar', 'r', 0.5, 0.3], ['crouch', 'Agachar', 'r', 1.65, 0.3], ['use', 'Usar', 'r', 3.1, 1.05, 'big'],
    ['reload', 'Recargar', 'r', 0.5, 3.2], ['wep', 'Arma', 'r', 1.65, 3.05], ['throw', 'Lanzar', 'r', 2.8, 2.75],
    ['flash', 'Luz', 'l', 0.2, 3.3], ['lighter', 'Fuego', 'l', 1.3, 3.55], ['heal', 'Curar', 'l', 2.4, 3.55],
  ];
  const TOP = [['inv', 'Maleta'], ['diary', 'Diario'], ['cam', 'Cámara'], ['nv', 'Noct.'], ['view', 'Vista']];
  root.innerHTML = '<div class="zone zl"></div><div class="zone zr"></div><div class="stick" hidden><i></i></div>' +
    BT.map(([a, t, s, x, y, c]) => `<button data-a="${a}" class="${c || ''}" style="${s === 'r' ? 'right' : 'left'}:calc(var(--tb)*${x} + 8px + env(safe-area-inset-${s === 'r' ? 'right' : 'left'}));bottom:calc(var(--tb)*${y} + 6px)">${t}</button>`).join('') +
    TOP.map(([a, t], i) => `<button data-a="${a}" style="top:6px;right:calc((var(--tb) + 6px)*${i} + 10px + env(safe-area-inset-right))">${t}</button>`).join('');
  const stick = root.querySelector('.stick'), knob = stick.firstChild;
  let mv = null, lk = null, crouchT = null;
  function enable() {
    if (T.on || !G.S.touch) return;
    T.on = true; document.body.classList.add('touch');
  }
  addEventListener('touchstart', () => { enable(); G.A && G.A.init(); }, { passive: true });
  // Un ratón o un mando devuelve los controles normales
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && T.on && (e.movementX || e.movementY)) disable(); });
  function disable() { T.on = false; document.body.classList.remove('touch'); reset(); }
  function reset() { mv = lk = null; T.mx = T.my = T.rx = T.ry = T.dx = T.dy = 0; T.run = T.aim = false; stick.hidden = true; clearTimeout(crouchT); }
  const [zl, zr] = root.querySelectorAll('.zone');
  const cap = (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault(); };
  zl.addEventListener('pointerdown', (e) => { if (mv) return; cap(e); mv = { id: e.pointerId, x: e.clientX, y: e.clientY }; stick.hidden = false; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; knob.style.transform = ''; });
  zl.addEventListener('pointermove', (e) => {
    if (!mv || e.pointerId !== mv.id) return;
    const R = stick.offsetWidth / 2, dx = (e.clientX - mv.x) / R, dy = (e.clientY - mv.y) / R, d = Math.hypot(dx, dy), k = d > 1 ? 1 / d : 1;
    T.mx = d < 0.15 ? 0 : dx * k; T.my = d < 0.15 ? 0 : dy * k; T.run = d > 1.25; stick.classList.toggle('run', T.run);
    knob.style.transform = `translate(${dx * k * R}px,${dy * k * R}px)`;
  });
  const endMv = (e) => { if (mv && e.pointerId === mv.id) { mv = null; T.mx = T.my = 0; T.run = false; stick.hidden = true; stick.classList.remove('run'); } };
  zl.addEventListener('pointerup', endMv); zl.addEventListener('pointercancel', endMv);
  zr.addEventListener('pointerdown', (e) => { if (lk) return; cap(e); lk = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY }; });
  zr.addEventListener('pointermove', (e) => {
    if (!lk || e.pointerId !== lk.id) return;
    if (G.view === 'iso') { const R = 60; T.rx = G.clamp((e.clientX - lk.ox) / R, -1, 1); T.ry = G.clamp((e.clientY - lk.oy) / R, -1, 1); }
    else { const k = (2.4 * G.S.tsens * 720) / Math.max(320, innerHeight); T.dx += (e.clientX - lk.x) * k; T.dy += (e.clientY - lk.y) * k; }
    lk.x = e.clientX; lk.y = e.clientY;
  });
  const endLk = (e) => { if (lk && e.pointerId === lk.id) { lk = null; T.rx = T.ry = 0; } };
  zr.addEventListener('pointerup', endLk); zr.addEventListener('pointercancel', endLk);
  for (const b of root.querySelectorAll('button')) {
    const a = b.dataset.a;
    b.addEventListener('pointerdown', (e) => {
      cap(e); b.classList.add('dn');
      if (a === 'aim') T.aim = !T.aim;
      else if (a === 'crouch') { b.held = false; crouchT = setTimeout(() => { b.held = true; T.press.prone = true; }, 380); }
      else T.press[a] = true;
    });
    const up = (e) => { if (!b.classList.contains('dn')) return; b.classList.remove('dn'); if (a === 'crouch') { clearTimeout(crouchT); if (!b.held && e.type === 'pointerup') T.press.crouch = true; } };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  const q = (a) => root.querySelector(`[data-a="${a}"]`), lit = { aim: q('aim'), flash: q('flash'), lighter: q('lighter'), cam: q('cam'), nv: q('nv') };
  let shown = false;
  G.updateTouch = function () {
    if (T.on && !G.S.touch) disable();
    const on = T.on && (G.state === 'play' || G.state === 'spec') && !G.ui; root.classList.toggle('spec', G.state === 'spec');
    if (on !== shown) { shown = on; root.classList.toggle('hide', !on); document.body.classList.toggle('playing', on); if (!on) reset(); else document.documentElement.style.setProperty('--tbh', q('inv').offsetHeight + 'px'); }
    if (!on) return;
    const P = G.P; lit.aim.classList.toggle('lit', T.aim); lit.flash.classList.toggle('lit', P.flash); lit.lighter.classList.toggle('lit', P.lighter); lit.cam.classList.toggle('lit', P.camOn); lit.nv.classList.toggle('lit', P.nv);
  };
})();
