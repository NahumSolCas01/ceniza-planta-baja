'use strict';
// Audio procedural con WebAudio: ambiente, persecución, latidos y efectos posicionales.
(function () {
  let ctx = null, master, music, sfx, chaseG, noiseB, rainG, rainF;
  const A = (G.A = { listener: { x: 0, z: 0, yaw: 0 } });
  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); music = ctx.createGain(); sfx = ctx.createGain();
    music.connect(master); sfx.connect(master); master.connect(ctx.destination);
    const len = ctx.sampleRate * 2; noiseB = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseB.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.vol(); ambient();
  };
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  A.vol = function () { if (!ctx) return; master.gain.value = G.S.master; music.gain.value = G.S.music; sfx.gain.value = G.S.sfx; };
  const now = () => ctx.currentTime;
  function osc(type, f) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }
  function noise() { const s = ctx.createBufferSource(); s.buffer = noiseB; s.loop = true; return s; }
  function filt(type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; }
  function env(g, t, a, d, p) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function out(pan) {
    const g = ctx.createGain();
    if (pan != null && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(sfx); } else g.connect(sfx);
    return g;
  }
  // volumen y paneo según posición
  function sp(x, z, range) {
    if (x == null) return { v: 1, p: null };
    const L = A.listener, dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz);
    const v = Math.max(0, 1 - d / (range || 25)) ** 1.6;
    const rx = Math.cos(L.yaw), rz = -Math.sin(L.yaw);
    const p = d > 0.1 ? G.clamp((dx * rx + dz * rz) / d, -1, 1) * 0.8 : 0;
    return { v, p };
  }
  function burst(o) { // ruido filtrado corto
    if (!ctx) return; const s = sp(o.x, o.z, o.range); if (s.v < 0.01) return;
    const t = now() + (o.delay || 0), n = noise(), f = filt(o.ft || 'lowpass', o.f || 800, o.q), g = out(s.p);
    if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t + o.d);
    n.connect(f); f.connect(g); env(g, t, o.a || 0.005, o.d || 0.1, (o.vol || 0.5) * s.v);
    n.start(t, Math.random()); n.stop(t + (o.a || 0.005) + (o.d || 0.1) + 0.05);
  }
  function tone(o) {
    if (!ctx) return; const s = sp(o.x, o.z, o.range); if (s.v < 0.01) return;
    const t = now() + (o.delay || 0), w = osc(o.type || 'sine', o.f), g = out(s.p);
    if (o.f2) w.frequency.exponentialRampToValueAtTime(o.f2, t + (o.a || 0.005) + o.d);
    let node = w;
    if (o.lp) { const f = filt('lowpass', o.lp); w.connect(f); node = f; }
    node.connect(g); env(g, t, o.a || 0.005, o.d || 0.2, (o.vol || 0.3) * s.v);
    w.start(t); w.stop(t + (o.a || 0.005) + o.d + 0.05);
  }
  A.play = function (name, x, z) {
    if (!ctx) return;
    switch (name) {
      case 'step': burst({ f: 520, d: 0.07, vol: 0.22, x, z, range: 12 }); break;
      case 'stepOut': burst({ f: 1400, d: 0.09, vol: 0.18, x, z, range: 12 }); break;
      case 'stepSoft': burst({ f: 380, d: 0.06, vol: 0.08, x, z, range: 6 }); break;
      case 'jump': burst({ f: 300, d: 0.12, vol: 0.25 }); break;
      case 'land': burst({ f: 260, d: 0.16, vol: 0.45 }); tone({ f: 70, f2: 40, d: 0.12, vol: 0.3 }); break;
      case 'swing': burst({ ft: 'bandpass', f: 1800, sweep: 500, q: 1.5, d: 0.16, vol: 0.3 }); break;
      case 'slash': burst({ ft: 'bandpass', f: 2600, sweep: 900, q: 2, d: 0.18, vol: 0.4 }); tone({ f: 140, f2: 70, d: 0.1, vol: 0.25 }); break;
      case 'punch': burst({ f: 400, d: 0.1, vol: 0.5 }); tone({ f: 90, f2: 45, d: 0.12, vol: 0.5 }); break;
      case 'shot': burst({ f: 3000, sweep: 300, d: 0.3, vol: 0.9 }); tone({ type: 'square', f: 120, f2: 30, d: 0.25, vol: 0.4, lp: 600 }); break;
      case 'shotgun': burst({ f: 2500, sweep: 200, d: 0.55, vol: 1 }); tone({ type: 'square', f: 90, f2: 25, d: 0.4, vol: 0.55, lp: 500 }); break;
      case 'click': tone({ type: 'square', f: 1800, d: 0.03, vol: 0.12 }); break;
      case 'reload': tone({ type: 'square', f: 900, d: 0.04, vol: 0.12 }); tone({ type: 'square', f: 600, d: 0.05, vol: 0.12, delay: 0.25 }); burst({ f: 2000, d: 0.05, vol: 0.2, delay: 0.5 }); break;
      case 'pickup': tone({ type: 'triangle', f: 440, d: 0.08, vol: 0.18 }); tone({ type: 'triangle', f: 660, d: 0.12, vol: 0.18, delay: 0.08 }); break;
      case 'hurt': burst({ f: 700, d: 0.18, vol: 0.6 }); tone({ type: 'sawtooth', f: 180, f2: 110, d: 0.25, vol: 0.25, lp: 800 }); break;
      case 'ehurt': burst({ f: 500, d: 0.16, vol: 0.5, x, z }); tone({ type: 'sawtooth', f: 130, f2: 70, d: 0.4, vol: 0.35, lp: 700, x, z }); break;
      case 'edie': tone({ type: 'sawtooth', f: 150, f2: 40, a: 0.05, d: 1.4, vol: 0.4, lp: 600, x, z }); break;
      case 'groan': {
        const s = sp(x, z, 28); if (s.v < 0.01) return;
        const t = now(), w = osc('sawtooth', 95 + Math.random() * 30), lfo = osc('sine', 5 + Math.random() * 3), lg = ctx.createGain(); lg.gain.value = 8;
        lfo.connect(lg); lg.connect(w.frequency);
        const f1 = filt('bandpass', 500, 4), f2 = filt('bandpass', 1100, 5), g = out(s.p);
        w.connect(f1); w.connect(f2); f1.connect(g); f2.connect(g);
        w.frequency.linearRampToValueAtTime(70, t + 1.3); env(g, t, 0.15, 1.2, 0.9 * s.v);
        w.start(t); lfo.start(t); w.stop(t + 1.5); lfo.stop(t + 1.5); break;
      }
      case 'bell': for (const [f, v] of [[1870, 0.14], [2890, 0.07], [4100, 0.04]]) tone({ f: f * (0.98 + Math.random() * 0.04), a: 0.002, d: 0.6, vol: v, x, z, range: 26 }); break;
      case 'thud': burst({ f: 300, d: 0.15, vol: 0.6, x, z, range: 30 }); tone({ f: 80, f2: 40, d: 0.12, vol: 0.4, x, z, range: 30 }); break;
      case 'glass': for (let i = 0; i < 5; i++) burst({ ft: 'highpass', f: 3000 + Math.random() * 3000, d: 0.08 + Math.random() * 0.1, vol: 0.5, delay: i * 0.03, x, z, range: 34 }); break;
      case 'lighter': burst({ ft: 'highpass', f: 3500, d: 0.04, vol: 0.35 }); burst({ f: 900, d: 0.25, vol: 0.12, delay: 0.05 }); break;
      case 'flash': tone({ type: 'square', f: 2400, d: 0.02, vol: 0.1 }); break;
      case 'beep': tone({ type: 'sine', f: 1320, d: 0.08, vol: 0.12 }); break;
      case 'nv': tone({ type: 'sine', f: 600, f2: 4200, d: 0.4, vol: 0.06 }); break;
      case 'save': for (let i = 0; i < 6; i++) burst({ ft: 'bandpass', f: 2500 + Math.random() * 1500, q: 3, d: 0.07, vol: 0.25, delay: i * 0.09 }); break;
      case 'locked': for (let i = 0; i < 3; i++) burst({ ft: 'bandpass', f: 1200, q: 4, d: 0.06, vol: 0.4, delay: i * 0.08 }); break;
      case 'unlock': tone({ type: 'square', f: 400, d: 0.05, vol: 0.15 }); burst({ f: 1500, d: 0.2, vol: 0.4, delay: 0.1 }); break;
      case 'page': burst({ ft: 'bandpass', f: 3000, q: 1, d: 0.12, vol: 0.18 }); break;
      case 'craft': for (let i = 0; i < 4; i++) tone({ type: 'square', f: 300 + i * 80, d: 0.05, vol: 0.12, delay: i * 0.12, lp: 1500 }); break;
      case 'locker': burst({ ft: 'bandpass', f: 900, q: 3, d: 0.25, vol: 0.45 }); tone({ type: 'square', f: 140, f2: 90, d: 0.2, vol: 0.15, lp: 500 }); break;
      case 'heal': burst({ ft: 'bandpass', f: 1800, q: 2, d: 0.3, vol: 0.2 }); break;
      case 'heart': tone({ f: 58, d: 0.12, vol: 0.55 }); tone({ f: 52, d: 0.14, vol: 0.45, delay: 0.18 }); break;
      case 'boost': tone({ type: 'sawtooth', f: 60, f2: 220, d: 0.7, vol: 0.25, lp: 900 }); break;
      case 'throw': burst({ ft: 'bandpass', f: 900, sweep: 300, q: 1, d: 0.2, vol: 0.25 }); break;
      case 'clank': burst({ ft: 'bandpass', f: 400 + Math.random() * 600, q: 12, d: 1.2, vol: 0.35, x, z, range: 60 }); break;
      case 'gate': for (let i = 0; i < 4; i++) tone({ type: 'sawtooth', f: 310 - i * 30 + Math.random() * 40, f2: 180, a: 0.04, d: 0.35, vol: 0.12, lp: 1400, delay: i * 0.14, x, z }); burst({ ft: 'bandpass', f: 500, q: 6, d: 0.6, vol: 0.5, delay: 0.5, x, z }); break;
      case 'thunder': { const v = 0.35 + 0.55 * (x || 0); burst({ f: 900, sweep: 90, a: 0.02, d: 0.5, vol: v }); burst({ f: 260, sweep: 45, a: 0.15, d: 3.4, vol: v }); burst({ f: 140, sweep: 40, a: 0.8, d: 4, vol: v * 0.8, delay: 0.7 }); break; }
      case 'drip': tone({ f: 1400, f2: 700, d: 0.08, vol: 0.06, x, z, range: 15 }); break;
    }
  };
  function ambient() {
    const t = now();
    // dron grave
    for (const f of [55, 55.6, 82.4]) { const w = osc('sawtooth', f), lp = filt('lowpass', 160), g = ctx.createGain(); g.gain.value = 0.06; w.connect(lp); lp.connect(g); g.connect(music); w.start(t); }
    // viento
    const n = noise(), bp = filt('bandpass', 300, 0.8), g = ctx.createGain(); g.gain.value = 0.05;
    const lfo = osc('sine', 0.07), lg = ctx.createGain(); lg.gain.value = 200; lfo.connect(lg); lg.connect(bp.frequency);
    n.connect(bp); bp.connect(g); g.connect(music); n.start(t); lfo.start(t);
    // lluvia: de cerca suena a siseo; bajo techo, apagada y lejana
    const rn = noise(); rainF = filt('lowpass', 900); rainG = ctx.createGain(); rainG.gain.value = 0; rn.connect(rainF); rainF.connect(rainG); rainG.connect(sfx); rn.start(t, 0.7);
    // capa de persecución
    chaseG = ctx.createGain(); chaseG.gain.value = 0; chaseG.connect(music);
    for (const f of [110, 116.5, 164.8]) {
      const w = osc('sawtooth', f), b = filt('bandpass', 700, 2), tg = ctx.createGain(), tr = osc('square', 7), tl = ctx.createGain();
      tl.gain.value = 0.5; tr.connect(tl); tl.connect(tg.gain); tg.gain.value = 0.5;
      w.connect(b); b.connect(tg); tg.connect(chaseG); w.start(t); tr.start(t);
    }
  }
  // o: 0 en medio del edificio … 1 al aire libre. Volumen y brillo cambian de forma continua, sin corte en la puerta
  A.rainMix = (o) => ({ g: 0.075 + 0.125 * o, f: 480 * Math.pow(5200 / 480, o) });
  A.rain = function (o, dt) {
    if (!ctx) return; const k = Math.min(1, dt * 1.6), m = A.rainMix(o);
    rainG.gain.value += (m.g - rainG.gain.value) * k; rainF.frequency.value += (m.f - rainF.frequency.value) * k;
  };
  let chaseLvl = 0, beatT = 0, ambT = 4;
  A.update = function (dt, chase, hp) {
    if (!ctx) return;
    chaseLvl += ((chase ? 1 : 0) - chaseLvl) * Math.min(1, dt * (chase ? 2 : 0.5));
    chaseG.gain.value = chaseLvl * 0.09;
    beatT -= dt;
    const danger = Math.max(chaseLvl, hp < 30 ? 0.7 : 0);
    if (danger > 0.2 && beatT <= 0) { A.play('heart'); beatT = 1.1 - danger * 0.55; }
    ambT -= dt;
    if (ambT <= 0) {
      ambT = 6 + Math.random() * 14;
      const L = A.listener, a = Math.random() * 6.28, d = 8 + Math.random() * 20;
      A.play(Math.random() < 0.5 ? 'clank' : 'drip', L.x + Math.cos(a) * d, L.z + Math.sin(a) * d);
    }
  };
})();
