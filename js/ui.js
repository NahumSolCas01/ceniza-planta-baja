'use strict';
// Interfaz: HUD, inventario estilo maletín, diario (6 secciones), lector de documentos y pantallas.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const UI = (G.UI = {});
  const I = G.ITEMS, Inv = G.Inv;

  // ---------- HUD ----------
  const VEST = '<svg viewBox="0 0 12 14"><path d="M2 1h2l2 2 2-2h2l1 3v9H1V4z"/></svg>';
  $('arm').innerHTML = Array.from({ length: 10 }, () => VEST).join('');
  let logs = [];
  UI.log = function (t) {
    logs.push({ t, life: 4.5 }); if (logs.length > 5) logs.shift();
    $('log').innerHTML = logs.map((l) => '<div>' + esc(l.t) + '</div>').join('');
  };
  let objT = 0;
  UI.objective = function (t) { $('obj').textContent = t; $('obj').classList.add('on'); objT = 6; };
  UI.prompt = function (t) { const p = $('prompt'); if (t) { p.textContent = t; p.classList.add('on'); } else p.classList.remove('on'); };
  const WN = { puno: 'Puño', cuchillo: 'Cuchillo', pistola: 'Pistola', escopeta: 'Escopeta' };
  UI.hud = function (dt) {
    const P = G.P;
    $('hud').style.display = G.S.hud && G.state === 'play' ? '' : 'none';
    $('hpb').style.width = P.hp + '%'; $('hpt').textContent = Math.ceil(P.hp);
    $('hpb').className = P.hp < 30 ? 'low' : '';
    $('adb').style.width = (P.boost > 0 ? (P.boost / 12) * 100 : P.adr) + '%';
    $('adbar').classList.toggle('boost', P.boost > 0);
    $('nob').style.width = P.noise + '%'; $('nobar').className = 'bar' + (P.noise > 50 ? ' loud' : P.noise > 25 ? ' mid' : '');
    const at = G.armorTotal();
    [...$('arm').children].forEach((s, i) => s.classList.toggle('on', i < at));
    $('armt').textContent = at + '/10';
    $('wep').textContent = WN[P.wep];
    const gun = P.wep === 'pistola' ? 'bala9' : P.wep === 'escopeta' ? 'cartucho' : null;
    $('ammo').textContent = gun ? P.mag[P.wep] + ' / ' + Inv.count(gun) : '';
    const hasL = Inv.has('linterna'), bars = Math.ceil(P.fbat - 1e-6);
    $('tFl').innerHTML = hasL ? 'LINTERNA <em>' + '▮'.repeat(bars) + '<s>' + '▮'.repeat(4 - bars) + '</s></em>' : '<s>SIN LINTERNA</s>';
    $('tFl').classList.toggle('on', P.flash); $('tFl').classList.toggle('low', hasL && P.fbat < 0.5); $('tLi').classList.toggle('on', P.lighter);
    $('cross').style.display = G.view !== 'iso' && G.S.cross && !P.hidden ? '' : 'none';
    $('camov').style.display = P.camOn && !P.hidden ? '' : 'none';
    if (P.camOn) {
      const s = Math.floor(G.time), hh = String(Math.floor(s / 3600)).padStart(2, '0'), mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
      $('camTime').textContent = hh + ':' + mm + ':' + ss;
      $('camBat').style.width = P.bat + '%';
      $('camNv').style.visibility = P.nv ? 'visible' : 'hidden';
      $('rec').style.visibility = Math.floor(G.time * 2) % 2 ? 'visible' : 'hidden';
    }
    $('lockov').style.display = P.hidden ? '' : 'none';
    G.lockHint = !G.touch.on && G.state === 'play' && !G.ui && G.view !== 'iso' && !document.pointerLockElement && !G.noLock;
    $('hint').style.display = G.lockHint ? '' : 'none';
    for (const l of logs) l.life -= dt;
    if (logs.length && logs[0].life <= 0) { logs = logs.filter((l) => l.life > 0); $('log').innerHTML = logs.map((l) => '<div>' + esc(l.t) + '</div>').join(''); }
    if (objT > 0) { objT -= dt; if (objT <= 0) $('obj').classList.remove('on'); }
  };

  // ---------- Paneles ----------
  UI.open = function (name) {
    G.ui = name;
    for (const id of ['inv', 'diary', 'doc', 'screen']) $(id).classList.toggle('hide', id !== name);
    UI.edit = null; UI.navEl = null;
    if (name && document.pointerLockElement) document.exitPointerLock();
  };
  UI.close = function () {
    if (G.ui === 'screen') return;
    if (UI.hold) { cancelHold(); }
    UI.edit = null; G.ui = null; for (const id of ['inv', 'diary', 'doc']) $(id).classList.add('hide');
    G.A.play('page');
  };

  // ---------- Inventario ----------
  let cs = 40, sel = null, drag = null;
  UI.invCur = { x: 0, y: 0 }; UI.hold = null;
  function cellSize() { cs = Math.max(24, Math.min(50, Math.floor(Math.min(innerWidth * 0.052, innerHeight * 0.075)))); document.documentElement.style.setProperty('--cs', cs + 'px'); }
  UI.openInv = function () { cellSize(); UI.open('inv'); sel = null; renderInv(); G.A.play('page'); };
  function itemEl(it, rot) {
    const d = I[it.id], r = rot != null ? rot : it.rot, w = r ? d.h : d.w, h = r ? d.w : d.h;
    return `<div class="it${sel === it ? ' sel' : ''}" data-uid="${it.uid}" style="left:${it.x * cs}px;top:${it.y * cs}px;width:${w * cs}px;height:${h * cs}px;background-image:url(${r ? G.icons[it.id].urlR : G.icons[it.id].url})">${it.q > 1 ? '<b>' + it.q + '</b>' : ''}</div>`;
  }
  function renderInv() {
    const g = $('grid');
    let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h += `<i style="left:${x * cs}px;top:${y * cs}px"></i>`;
    h += Inv.items.filter((it) => !(UI.hold && UI.hold.it === it)).map((it) => itemEl(it)).join('');
    const c = UI.invCur;
    if (UI.hold) {
      const it = UI.hold.it, d = I[it.id], w = UI.hold.rot ? d.h : d.w, hh = UI.hold.rot ? d.w : d.h;
      const ok = Inv.fits(it.id, c.x, c.y, UI.hold.rot, it);
      h += `<div class="ghost ${ok ? 'ok' : 'bad'}" style="left:${c.x * cs}px;top:${c.y * cs}px;width:${w * cs}px;height:${hh * cs}px;background-image:url(${UI.hold.rot ? G.icons[it.id].urlR : G.icons[it.id].url})"></div>`;
    }
    h += `<div class="cur" style="left:${c.x * cs}px;top:${c.y * cs}px"></div>`;
    g.innerHTML = h;
    g.style.width = g.style.height = 8 * cs + 'px';
    renderEquip(); renderDesc();
  }
  UI.renderInv = renderInv;
  function renderEquip() {
    const P = G.P, a = P.armor;
    const tier = (v, max) => (v >= max ? '#a8743a' : v > 1 ? '#8a5a2a' : '#4a3a2a');
    $('equip').innerHTML = `
      <svg viewBox="0 0 120 200" class="sil">
        <rect x="44" y="8" width="32" height="30" rx="12" fill="${tier(a.casco, 2)}"/><rect x="48" y="24" width="24" height="12" fill="#1b120b"/><circle cx="54" cy="29" r="3.5" fill="#d29a3a"/><circle cx="66" cy="29" r="3.5" fill="#d29a3a"/>
        <rect x="34" y="44" width="52" height="56" fill="${tier(a.peto, 4)}"/><rect x="20" y="46" width="12" height="52" fill="#3a2a1c"/><rect x="88" y="46" width="12" height="52" fill="#3a2a1c"/>
        <rect x="38" y="104" width="20" height="58" fill="${tier(a.pantalon, 2)}"/><rect x="62" y="104" width="20" height="58" fill="${tier(a.pantalon, 2)}"/>
        <rect x="35" y="166" width="24" height="18" fill="${tier(a.botas, 2)}"/><rect x="61" y="166" width="24" height="18" fill="${tier(a.botas, 2)}"/>
      </svg>
      <ul class="slots">
        <li><span>Casco</span><b>${a.casco}/2</b></li><li><span>Peto</span><b>${a.peto}/4</b></li>
        <li><span>Pantalón</span><b>${a.pantalon}/2</b></li><li><span>Botas</span><b>${a.botas}/2</b></li>
        <li class="tot"><span>Armadura</span><b>${G.armorTotal()}/10</b></li>
        <li><span>Arma</span><b>${WN[P.wep]}</b></li><li><span>Vida</span><b>${Math.ceil(P.hp)}</b></li><li><span>Linterna</span><b>${Inv.has('linterna') ? Math.ceil(P.fbat - 1e-6) + '/4' : '—'}</b></li><li><span>Pilas</span><b>${Inv.count('pila')}</b></li><li><span>Batería cámara</span><b>${Math.round(P.bat)}%</b></li>
      </ul>`;
  }
  function renderDesc() {
    const it = sel && Inv.items.includes(sel) ? sel : null;
    if (!it) { $('idesc').innerHTML = '<p class="dim">Selecciona un objeto. Arrástralo para moverlo; [R] o el botón Girar lo giran.</p>'; return; }
    const d = I[it.id];
    const acts = [];
    if (d.heal || d.use) acts.push(['use', it.id === 'pila' ? 'Recargar linterna' : it.id === 'linterna' ? (G.P.flash ? 'Apagar' : 'Encender') : 'Usar']);
    if (d.wep) acts.push(['use', G.P.wep === d.wep ? 'Equipado' : 'Equipar']);
    if (d.w !== d.h) acts.push(['rot', 'Girar']);
    acts.push(['drop', 'Tirar']);
    const extra = it.id === 'linterna' ? ` Batería: ${Math.ceil(G.P.fbat - 1e-6)}/4.` : it.id === 'pila' ? ` Tienes ${Inv.count('pila')}.` : G.F.diff && (d.wep || d.heal) ? ` En dificultad ${G.diff().n} rinde ${Math.round((d.heal ? G.diff().h : G.diff().w) * 100)}% de eso.` : '';
    $('idesc').innerHTML = `<h3>${esc(d.n)}${it.q > 1 ? ' ×' + it.q : ''}</h3><p>${esc(d.d + extra)}</p><div class="acts">${acts.map(([a, t]) => `<button data-a="${a}">${t}</button>`).join('')}</div>`;
  }
  $('idesc').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !sel) return;
    if (b.dataset.a === 'use') G.useItem(sel); else if (b.dataset.a === 'rot') { if (Inv.fits(sel.id, sel.x, sel.y, !sel.rot, sel)) { sel.rot = !sel.rot; G.A.play('click'); } else { UI.log('No cabe girado en ese lugar.'); G.A.play('locked'); } } else { G.dropItem(sel); sel = null; }
    renderInv();
  });
  $('invx').addEventListener('click', () => UI.close());
  function gridPos(e) { const r = $('grid').getBoundingClientRect(); return { x: (e.clientX - r.left) / cs, y: (e.clientY - r.top) / cs }; }
  $('grid').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.it'); if (!el) { const p = gridPos(e); UI.invCur = { x: Math.floor(p.x), y: Math.floor(p.y) }; renderInv(); return; }
    const it = Inv.items.find((o) => o.uid == el.dataset.uid); if (!it) return;
    const p = gridPos(e);
    drag = { it, sx: e.clientX, sy: e.clientY, on: false, ox: p.x - it.x, oy: p.y - it.y, rot: it.rot, el };
    e.preventDefault();
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.on && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) { drag.on = true; drag.el.classList.add('drag'); }
    if (drag.on) {
      const p = gridPos(e), cx = Math.round(p.x - drag.ox), cy = Math.round(p.y - drag.oy);
      drag.el.style.left = (p.x - drag.ox) * cs + 'px'; drag.el.style.top = (p.y - drag.oy) * cs + 'px';
      drag.el.classList.toggle('bad', !Inv.fits(drag.it.id, cx, cy, drag.rot, drag.it));
    }
  });
  addEventListener('pointerup', (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.on) {
      const p = gridPos(e), cx = Math.round(p.x - d.ox), cy = Math.round(p.y - d.oy);
      if (Inv.fits(d.it.id, cx, cy, d.rot, d.it)) { d.it.x = cx; d.it.y = cy; d.it.rot = d.rot; G.A.play('click'); }
      else if (p.x < -0.5 || p.y < -0.5 || p.x > 8.5 || p.y > 8.5) { sel = d.it; }
    }
    sel = d.it; renderInv();
  });
  UI.rotateDrag = function () {
    if (drag && drag.on) {
      drag.rot = !drag.rot; const dd = I[drag.it.id], w = drag.rot ? dd.h : dd.w, h = drag.rot ? dd.w : dd.h;
      [drag.ox, drag.oy] = [drag.oy, drag.ox];
      drag.el.style.width = w * cs + 'px'; drag.el.style.height = h * cs + 'px';
      drag.el.style.backgroundImage = 'url(' + (drag.rot ? G.icons[drag.it.id].urlR : G.icons[drag.it.id].url) + ')';
      return true;
    }
    if (UI.hold) { UI.hold.rot = !UI.hold.rot; renderInv(); return true; }
    return false;
  };
  function cancelHold() { UI.hold = null; }
  // Navegación con teclado o mando
  UI.invNav = function (a) {
    const c = UI.invCur;
    if (a === 'up') c.y = Math.max(0, c.y - 1); else if (a === 'down') c.y = Math.min(7, c.y + 1);
    else if (a === 'left') c.x = Math.max(0, c.x - 1); else if (a === 'right') c.x = Math.min(7, c.x + 1);
    else if (a === 'ok') {
      if (UI.hold) { const it = UI.hold.it; if (Inv.fits(it.id, c.x, c.y, UI.hold.rot, it)) { it.x = c.x; it.y = c.y; it.rot = UI.hold.rot; UI.hold = null; sel = it; G.A.play('click'); } else G.A.play('locked'); }
      else { const it = Inv.at(c.x, c.y); if (it) { UI.hold = { it, rot: it.rot }; sel = it; } }
    } else if (a === 'rot') UI.rotateDrag();
    else if (a === 'use') { const it = sel || Inv.at(c.x, c.y); if (it) { G.useItem(it); } }
    else if (a === 'drop') { const it = UI.hold ? UI.hold.it : sel || Inv.at(c.x, c.y); if (it) { UI.hold = null; G.dropItem(it); sel = null; } }
    if (!UI.hold) { const it = Inv.at(c.x, c.y); if (it) sel = it; }
    renderInv();
  };

  // ---------- Diario ----------
  const TABS = ['Mapa', 'Historia', 'Artículos', 'Guardar y cargar', 'Configuración', 'Taller'];
  UI.tab = 0;
  UI.openDiary = function (tab) {
    if (tab != null) UI.tab = tab;
    UI.open('diary'); G.A.play('page'); renderDiary(true);
  };
  function renderDiary(fresh) {
    const keep = !fresh && UI.navEl ? focusables().indexOf(UI.navEl) : -1, top = $('page').scrollTop; UI.edit = null; UI.navEl = null;
    $('tabs').innerHTML = '<p class="lbrb">LB ◀ ▶ RB</p>' + TABS.map((t, i) => `<button class="${i === UI.tab ? 'on' : ''}" data-t="${i}"><small>${i + 1}</small>${t}</button>`).join('') + '<button class="x" data-x="1">Cerrar <small>(B)</small></button>';
    const pg = $('page');
    pg.innerHTML = '<h2>' + TABS[UI.tab] + '</h2>' + [pMap, pStory, pDocs, pSave, pCfg, pCraft][UI.tab]();
    if (UI.tab === 0) drawMap();
    if (UI.tab === 4) bindCfg();
    pg.scrollTop = fresh ? 0 : top;
    const els = focusables(); if (keep >= 0) padFocus(els[Math.min(keep, els.length - 1)], true); else if (G.padActive && els.length) padFocus(els[0], true);
  }
  UI.renderDiary = renderDiary;
  UI.shiftTab = (d) => { UI.tab = (UI.tab + d + TABS.length) % TABS.length; G.A.play('page'); renderDiary(true); };
  $('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) { UI.close(); return; }
    UI.tab = +b.dataset.t; G.A.play('page'); renderDiary(true);
  });

  function pMap() {
    const o = G.OBJ[G.F.obj];
    return `<div class="mapwrap"><canvas id="map" width="640" height="1072"></canvas><div class="mapleg"><p><b>Planta baja</b></p><p>▲ tú</p><p>◯ objetivo</p><p>✕ cerrado (del color de su llave)</p><p>T mesa de trabajo</p><p class="dim">Los cuartos sin visitar aparecen rayados. El norte está arriba: patio de reclusos; al sur, la entrada.</p>${o ? '<p class="warn">Objetivo: ' + esc(o.t) + '</p>' : ''}</div></div>`;
  }
  function drawMap() {
    const cv = $('map'), x = cv.getContext('2d'), W = cv.width, H = cv.height;
    const [bx1, by1, bx2, by2] = G.BOUNDS.px, bw = bx2 - bx1 + 10, bh = by2 - by1 + 10;
    const s = Math.min(W / bw, H / bh), ox = (W - bw * s) / 2 - (bx1 - 5) * s, oy = (H - bh * s) / 2 - (by1 - 5) * s;
    const P = (px, py) => [ox + px * s, oy + py * s];
    x.fillStyle = '#c9b48a'; x.fillRect(0, 0, W, H);
    x.save();
    for (const r of G.ROOMS) {
      const [a, b, c, d] = r.px, [x1, y1] = P(a, b), [x2, y2] = P(c, d);
      if (G.F.visited.has(r.id)) {
        x.fillStyle = r.out ? 'rgba(95,107,58,.22)' : 'rgba(122,59,28,.16)'; x.fillRect(x1, y1, x2 - x1, y2 - y1);
        x.fillStyle = '#2a1a10'; x.font = '15px "Special Elite", monospace'; x.textAlign = 'center';
        if (!r.id.startsWith('pas')) wrap(x, r.name, (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1 - 4);
      } else {
        x.save(); x.beginPath(); x.rect(x1, y1, x2 - x1, y2 - y1); x.clip(); x.strokeStyle = 'rgba(42,26,16,.18)'; x.lineWidth = 1;
        for (let k = -H; k < W + H; k += 9) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + H, H); x.stroke(); }
        x.restore(); if (!r.id.startsWith('pas')) { x.fillStyle = 'rgba(42,26,16,.35)'; x.font = '16px "Special Elite", monospace'; x.textAlign = 'center'; x.fillText('?', (x1 + x2) / 2, (y1 + y2) / 2 + 5); }
      }
    }
    x.strokeStyle = '#1b120b'; x.lineCap = 'square';
    for (const w of G.WALLS) {
      x.lineWidth = w[5] ? 4 : 2.5;
      const gaps = w[4].map(([c, g]) => [c - g / 2, c + g / 2]).sort((p, q) => p[0] - q[0]);
      let cur = w[0] === 'h' ? w[1] : w[2]; const end = w[0] === 'h' ? w[2] : w[3];
      const seg = (a, b) => { x.beginPath(); if (w[0] === 'h') { x.moveTo(...P(a, w[3])); x.lineTo(...P(b, w[3])); } else { x.moveTo(...P(w[1], a)); x.lineTo(...P(w[1], b)); } x.stroke(); };
      for (const [g0, g1] of gaps) { if (g0 > cur) seg(cur, g0); cur = Math.max(cur, g1); }
      if (cur < end) seg(cur, end);
    }
    // La ✕ lleva el color de la llave que abre
    const X2 = (d, c, w) => { const [cx, cy] = P(d.px, d.py); x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(cx - 7, cy - 7); x.lineTo(cx + 7, cy + 7); x.moveTo(cx + 7, cy - 7); x.lineTo(cx - 7, cy + 7); x.stroke(); };
    for (const d of G.inter) if (d.type === 'door' && d.px && !G.F.unlocked.has(d.id)) { X2(d, '#1b120b', 7); X2(d, (d.need && I[d.need].tag) || '#8a8a80', 4); }
    for (const b of G.inter) if (b.type === 'bench' && G.F.visited.has((G.roomAt(b.x, b.z) || {}).id)) { const [cx, cy] = P(b.px, b.py); x.fillStyle = '#1b120b'; x.fillRect(cx - 8, cy - 8, 16, 16); x.fillStyle = '#d29a3a'; x.font = '14px "Special Elite", monospace'; x.textAlign = 'center'; x.fillText('T', cx, cy + 5); }
    const o = G.OBJ[G.F.obj];
    if (o && o.room) { const r = G.ROOMS.find((q) => q.id === o.room), [cx, cy] = P((r.px[0] + r.px[2]) / 2, (r.px[1] + r.px[3]) / 2); x.strokeStyle = '#7a1810'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, Math.max(26, (r.px[2] - r.px[0]) * s * 0.42), Math.max(18, (r.px[3] - r.px[1]) * s * 0.42), 0, 0, 6.29); x.stroke(); }
    const p = G.P, [px, py] = P(G.toPX(p.x), G.toPY(p.z)), f = p.face;
    x.translate(px, py); x.rotate(-f); x.fillStyle = '#7a1810'; x.beginPath(); x.moveTo(0, -11); x.lineTo(7, 8); x.lineTo(-7, 8); x.closePath(); x.fill();
    x.restore();
  }
  function wrap(x, t, cx, cy, w) {
    const words = t.split(' '), lines = []; let l = '';
    for (const wd of words) { const tt = l ? l + ' ' + wd : wd; if (x.measureText(tt).width > w && l) { lines.push(l); l = wd; } else l = tt; }
    lines.push(l); const lh = parseInt(x.font) * 1.1;
    lines.forEach((ln, i) => x.fillText(ln, cx, cy + (i - (lines.length - 1) / 2) * lh + 4));
  }
  UI.drawMap = () => { if (G.ui === 'diary' && UI.tab === 0) drawMap(); };
  function pStory() {
    return `<p>${esc(G.INTRO)}</p><ol class="objs">${G.OBJ.map((o, i) => `<li class="${i < G.F.obj ? 'done' : i === G.F.obj ? 'now' : 'todo'}">${i <= G.F.obj ? esc(o.t) : '…'}</li>`).join('')}</ol>
      <p class="dim">Documentos encontrados: ${G.F.docs.size} de ${Object.keys(G.DOCS).length}. Prisioneros abatidos: ${G.F.kills}. Dificultad: ${G.diff().n}. Por cada uno que cae ${G.waveN() === 1 ? 'llega 1' : 'llegan ' + G.waveN()}.</p>`;
  }
  let reading = null;
  function pDocs() {
    const ids = Object.keys(G.DOCS).filter((k) => G.F.docs.has(k));
    if (!ids.length) return '<p class="dim">Aún no encuentras documentos. Busca papeles en mesas y escritorios.</p>';
    if (!reading || !G.F.docs.has(reading)) reading = ids[0];
    const d = G.DOCS[reading];
    return `<div class="docs"><div class="dlist">${ids.map((k) => `<button class="${k === reading ? 'on' : ''}" data-doc="${k}">${esc(G.DOCS[k].t)}</button>`).join('')}</div>
      <article class="dread"><h3>${esc(d.t)}</h3>${d.b.split('\n').map((l) => '<p>' + esc(l) + '</p>').join('')}</article></div>`;
  }
  $('page').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.doc) { reading = b.dataset.doc; G.A.play('page'); renderDiary(); }
    if (b.dataset.save) { const err = G.saveGame(+b.dataset.save); UI.log(err || 'Partida guardada en la página ' + b.dataset.save + '.'); renderDiary(); }
    if (b.dataset.load) { G.loadGame(+b.dataset.load); }
    if (b.dataset.craft) { if (b.classList.contains('off')) { G.A.play('locked'); UI.log(b.dataset.why); } else { G.craft(+b.dataset.craft); renderDiary(); } }
    if (b.dataset.view) { G.setView(b.dataset.view); renderDiary(); }
  });
  function slotInfo(i) { const s = G.readSlot(i); if (!s) return '<span class="dim">Página en blanco</span>'; return `${esc(new Date(s.when).toLocaleString())}<br><span class="dim">${esc(s.room || '')} · vida ${Math.ceil(s.p.hp)} · tinta ${s.ink}</span>`; }
  function pSave() {
    const ink = Inv.count('tinta'), pen = Inv.has('pluma'), ch = G.anyChasing();
    const why = !pen ? 'Necesitas la pluma para escribir.' : !ink ? 'No te quedan cargas de tinta.' : ch ? 'No puedes escribir mientras te persiguen.' : '';
    return `<p>Cargas de tinta: <b>${ink}</b> · Pluma: <b>${pen ? 'sí' : 'no'}</b>. Cada guardado gasta una carga de tinta.</p>${why ? '<p class="warn">' + why + '</p>' : ''}
      <div class="slots3">${[1, 2, 3].map((i) => `<div class="slot"><b>Página ${i}</b><div>${slotInfo(i)}</div><div class="acts"><button data-save="${i}" ${why ? 'disabled' : ''}>Guardar</button><button data-load="${i}" ${G.readSlot(i) ? '' : 'disabled'}>Cargar</button></div></div>`).join('')}</div>`;
  }
  // Configuración
  const CFG = [
    ['Audio', [['master', 'Volumen general', 0, 1, 0.05], ['music', 'Ambiente y música', 0, 1, 0.05], ['sfx', 'Efectos', 0, 1, 0.05]]],
    ['Gráficos', [['res', 'Resolución interna', [180, 240, 360, 480]], ['jitter', 'Temblor de vértices (32 bits)'], ['dither', 'Tramado de color'], ['fog', 'Distancia de niebla', 0.6, 1.6, 0.05]]],
    ['Visibilidad', [['bright', 'Brillo', 0.6, 2, 0.05], ['gamma', 'Gamma', 0.7, 1.8, 0.05], ['fov', 'Campo de visión', 55, 100, 1], ['hud', 'Mostrar HUD'], ['cross', 'Mostrar mira'], ['tips', 'Consejos durante la partida']]],
    ['Controles', [['sens', 'Sensibilidad del ratón', 0.2, 3, 0.05], ['pad', 'Sensibilidad del mando', 0.2, 3, 0.05], ['tsens', 'Sensibilidad táctil', 0.2, 3, 0.05], ['touch', 'Botones táctiles en pantalla'], ['invY', 'Invertir eje vertical']]],
  ];
  function pCfg() {
    let h = '<p class="dim">Con mando o teclado: muévete libremente; A o Enter sobre una barra para editarla (◀ ▶ ajusta) y A, B o Enter para terminar. Con ratón: clic y arrastra.</p><div class="cfg">';
    for (const [sec, rows] of CFG) {
      h += `<section${sec === 'Controles' ? ' class="wide"' : ''}><h3>${sec}</h3>`;
      for (const [k, label, a, b, st] of rows) {
        const v = G.S[k];
        if (Array.isArray(a)) h += `<label>${label}<select id="c-${k}">${a.map((o) => `<option value="${o}" ${o == v ? 'selected' : ''}>${o}p</option>`).join('')}</select></label>`;
        else if (a == null) h += `<label class="chk">${label}<input type="checkbox" id="c-${k}" ${v ? 'checked' : ''}></label>`;
        else h += `<label>${label} <output id="o-${k}">${(+v).toFixed(st < 1 ? 2 : 0)}</output><input type="range" id="c-${k}" min="${a}" max="${b}" step="${st}" value="${v}"></label>`;
      }
      if (sec === 'Controles') h += `<h3>Mando</h3>${PADSVG}<h3>Lista completa</h3><p>Cámara: <button data-view="fp" class="${G.view === 'fp' ? 'on' : ''}">1.ª persona</button> <button data-view="tp" class="${G.view === 'tp' ? 'on' : ''}">3.ª persona</button> <button data-view="iso" class="${G.view === 'iso' ? 'on' : ''}">Isométrica</button></p>` + CONTROLS;
      h += '</section>';
    }
    return h + '</div>';
  }
  const PADSVG = padDiagram();
  const CONTROLS = `<table class="ctl"><thead><tr><th>Acción</th><th>Teclado y ratón</th><th>Mando</th><th>Táctil</th></tr></thead><tbody>${[
    ['Moverse / mirar', 'WASD / ratón (o flechas)', 'Stick izq. / stick der.', 'Lado izquierdo / arrastrar lado derecho'], ['Saltar', 'Espacio', 'A', 'Saltar'], ['Correr', 'Shift', 'L3 (clic stick izq.)', 'Empujar la palanca hasta el borde'],
    ['Agacharse / caminar en cuclillas', 'C', 'B (toque)', 'Agachar (toque)'], ['Tirarse al piso / arrastrarse', 'Z', 'B (mantener)', 'Agachar (mantener)'], ['Atacar (cuchillo, puño, disparo)', 'Clic izquierdo', 'RT', 'Atacar'],
    ['Apuntar (a la cabeza en isométrica)', 'Clic derecho, o el cursor sobre la cabeza', 'LT', 'Apuntar (se queda puesto)'], ['Linterna', 'F', 'LB', 'Luz'], ['Encendedor', 'G', 'RB', 'Fuego'], ['Equipar cámara', 'Q', 'Cruceta ↑', 'Cámara'], ['Visión nocturna', 'N', 'Cruceta ↓', 'Nocturna'],
    ['Lanzar objeto', 'T', 'Cruceta ←', 'Lanzar'], ['Cambiar arma', '1 2 3 4 / rueda', 'Cruceta →', 'Arma'], ['Interactuar / recargar arma', 'E / R', 'X', 'Usar / Recargar'], ['Recargar linterna y cámara (2 pilas)', 'F con la linterna vacía, o desde el inventario', 'LB con la linterna vacía', 'Luz, o desde el inventario'], ['Curación rápida', 'H', '—', 'Curar'],
    ['Inventario', 'Tab o I', 'Y', 'Maleta'], ['Mapa', 'M', 'Back / View', 'Diario'], ['Diario', 'J o Esc', 'Start / Menu', 'Diario'], ['Cambiar cámara', 'V', 'R3 (clic stick der.)', 'Vista'],
  ].map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('')}</tbody></table>`;
  function bindCfg() {
    for (const [, rows] of CFG) for (const [k, , a, , st] of rows) {
      const el = $('c-' + k); if (!el) continue;
      el.addEventListener('input', () => {
        if (el.type === 'checkbox') G.S[k] = el.checked;
        else if (Array.isArray(a)) G.S[k] = +el.value;
        else { G.S[k] = +el.value; const o = $('o-' + k); if (o) o.textContent = (+el.value).toFixed(st < 1 ? 2 : 0); }
        G.applySettings();
      });
    }
  }
  function pCraft() {
    const P = G.P;
    return `<p class="dim">Combina materiales para fabricar armas, munición y piezas de armadura. La armadura se arma solo en una mesa de trabajo (T en el mapa)${G.nearBench() ? ': <b>estás en una</b>' : ''}. Va de 0 a 10. Los materiales escasean: no alcanza para fabricarlo todo.</p><div class="craft">` + G.RECIPES.map((r, i) => {
      let ok = true; const miss = [];
      const chips = Object.entries(r.req).map(([id, q]) => { const have = Inv.count(id), en = have >= q; if (!en) { ok = false; miss.push(I[id].n + ' (' + (q - have) + ')'); } return `<li class="${en ? 'ok' : 'no'}"><img src="${G.icons[id].url}" alt=""><span>${esc(I[id].n)}</span><b>${have}/${q}</b></li>`; }).join('');
      let note = '';
      if (r.armor) { const cur = P.armor[r.armor[0]]; if (cur >= r.armor[1]) { ok = false; note = 'Ya lo tienes'; } else if (r.needs && P.armor[r.needs[0]] < r.needs[1]) { ok = false; note = 'Primero: Peto reforzado'; } else if (ok && !G.nearBench()) { ok = false; note = 'Ve a una mesa de trabajo'; } }
      if (r.give && I[r.give[0]].wep && Inv.has(r.give[0])) { ok = false; note = 'Ya la tienes'; }
      const eff = r.armor ? `${r.armor[0] === 'pantalon' ? 'pantalón' : r.armor[0]} → ${r.armor[1]} pts` : r.give ? I[r.give[0]].d : '';
      return `<div class="rc${ok ? ' can' : ''}"><div class="art"><img src="${G.recipeArt(r)}" alt=""></div><div class="rn"><b>${esc(r.n)}</b><small>${r.kind}</small></div><p class="eff">${esc(eff)}</p><p class="mt">Materiales</p><ul class="mats">${chips}</ul><button data-craft="${i}" class="${ok ? '' : 'off'}" data-why="${esc(note || 'Te falta: ' + miss.join(', '))}">${note || (ok ? 'Fabricar' : 'Faltan materiales')}</button></div>`;
    }).join('') + '</div>';
  }

  // ---------- Esquema del mando ----------
  function padDiagram() {
    const o = 250; // desplazamiento horizontal del cuerpo del mando
    const P = (x, y) => `${x + o},${y}`;
    const body = `M${P(250, 110)} Q${P(380, 95)} ${P(510, 110)} Q${P(575, 118)} ${P(590, 180)} Q${P(605, 260)} ${P(585, 305)} Q${P(570, 330)} ${P(540, 320)} Q${P(505, 300)} ${P(480, 255)} L${P(280, 255)} Q${P(255, 300)} ${P(220, 320)} Q${P(190, 330)} ${P(175, 305)} Q${P(155, 260)} ${P(170, 180)} Q${P(185, 118)} ${P(250, 110)} Z`;
    const btn = (x, y, r, t, fill) => `<circle cx="${x + o}" cy="${y}" r="${r}" fill="${fill || '#2a1a10'}" stroke="#1b120b" stroke-width="2"/>${t ? `<text x="${x + o}" y="${y + 5}" text-anchor="middle" class="bt">${t}</text>` : ''}`;
    const L = [ // [texto, y de la etiqueta, lado, x, y del control]
      ['LT · Apuntar (a la cabeza en isométrica)', 52, 'l', 255, 72], ['LB · Linterna (vacía: recarga con 2 pilas)', 84, 'l', 245, 100],
      ['Stick izq. · Moverse · L3: correr', 150, 'l', 265, 170], ['Cruceta ↑ Cámara · ↓ Visión nocturna', 206, 'l', 300, 225], ['Cruceta ← Lanzar · → Cambiar arma', 226, 'l', 300, 232],
      ['Back / View · Mapa', 282, 'l', 345, 152],
      ['RT · Atacar / disparar', 52, 'r', 505, 72], ['RB · Encendedor', 84, 'r', 515, 100], ['Y · Inventario', 124, 'r', 505, 145],
      ['X · Interactuar / recargar', 150, 'r', 480, 170], ['B · Agacharse · mantener: tirarse', 176, 'r', 530, 170], ['A · Saltar · levantarse', 202, 'r', 505, 195],
      ['Stick der. · Mirar · R3: cámara', 248, 'r', 445, 225], ['Start / Menu · Diario', 282, 'r', 415, 152],
    ];
    const lines = L.map(([t, y, side, cx, cy]) => {
      const tx = side === 'l' ? 8 : 1252, lx = side === 'l' ? 402 : 858;
      return `<polyline points="${side === 'l' ? 398 : 862},${y - 4} ${lx},${y - 4} ${cx + o},${cy}" fill="none" stroke="#7a1810" stroke-width="1.4"/><text x="${tx}" y="${y}" text-anchor="${side === 'l' ? 'start' : 'end'}" class="lt">${t}</text>`;
    }).join('');
    return `<svg class="padsvg" viewBox="0 0 1260 360" role="img" aria-label="Esquema del mando con la función de cada botón">
      <rect x="${225 + o}" y="62" width="60" height="22" rx="6" fill="#3a2416"/><text x="${255 + o}" y="78" text-anchor="middle" class="bt">LT</text>
      <rect x="${475 + o}" y="62" width="60" height="22" rx="6" fill="#3a2416"/><text x="${505 + o}" y="78" text-anchor="middle" class="bt">RT</text>
      <rect x="${210 + o}" y="92" width="80" height="16" rx="5" fill="#5a3a22"/><text x="${250 + o}" y="105" text-anchor="middle" class="bt">LB</text>
      <rect x="${470 + o}" y="92" width="80" height="16" rx="5" fill="#5a3a22"/><text x="${510 + o}" y="105" text-anchor="middle" class="bt">RB</text>
      <path d="${body}" fill="#5a4a32" stroke="#1b120b" stroke-width="3"/>
      ${btn(265, 170, 22, 'L')}${btn(445, 225, 22, 'R')}
      <path d="M${P(292, 218)} h16 v-16 h14 v16 h16 v14 h-16 v16 h-14 v-16 h-16z" fill="#2a1a10" transform="translate(-7,0)"/>
      ${btn(345, 152, 8, '', '#1b120b')}${btn(415, 152, 8, '', '#1b120b')}
      ${btn(505, 145, 12, 'Y', '#8a6a1a')}${btn(480, 170, 12, 'X', '#2a4a6a')}${btn(530, 170, 12, 'B', '#7a1810')}${btn(505, 195, 12, 'A', '#3a5a2a')}
      ${lines}
      <text x="630" y="345" text-anchor="middle" class="lt">En menús: stick izq. o cruceta para moverte · stick der. desplaza · A elige o edita · B cierra · LB / RB cambian de sección</text>
    </svg>`;
  }

  // ---------- Lector de documentos ----------
  UI.controls = CONTROLS;
  UI.readDoc = function (id) {
    const d = G.DOCS[id];
    $('doc').innerHTML = `<article><h3>${esc(d.t)}</h3>${d.b.split('\n').map((l) => '<p>' + esc(l) + '</p>').join('')}<button id="docx">Cerrar</button></article>`;
    UI.open('doc'); G.A.play('page');
    $('docx').onclick = () => UI.close();
  };

  // ---------- Pantallas (título, intro, muerte, final) ----------
  UI.screen = function (html) { $('screen').innerHTML = html; UI.open('screen'); $('hud').style.display = 'none'; $('camov').style.display = 'none'; $('lockov').style.display = 'none'; $('tip').classList.remove('on'); };
  UI.slotButtons = function () {
    return [1, 2, 3].map((i) => { const s = G.readSlot(i); return `<button data-l="${i}" ${s ? '' : 'disabled'}>Página ${i}${s ? ' · ' + esc(s.room || '') : ' · vacía'}</button>`; }).join('');
  };

  // ---------- Navegación de menús con mando o teclado ----------
  // El foco se mueve en el espacio (arriba, abajo, izquierda, derecha) por todos los elementos, también por los que aún no se pueden usar.
  UI.edit = null; UI.navEl = null;
  const navRoot = () => (G.ui === 'diary' ? $('page') : $(G.ui));
  const scroller = () => (G.ui === 'diary' ? $('page') : G.ui === 'inv' ? $('inv').firstElementChild : G.ui === 'doc' ? $('doc').firstElementChild : $('screen').querySelector('.ctlwrap') || $('screen'));
  function focusables() { const root = navRoot(); return root ? [...root.querySelectorAll('button,input,select')].filter((e) => e.offsetParent !== null) : []; }
  const boxOf = (el) => (el.closest('.rc') || el.closest('label') || el); // en el taller se recorre la tarjeta completa
  function padFocus(el, quiet) {
    for (const o of document.querySelectorAll('.padf')) o.classList.remove('padf');
    UI.navEl = el || null; if (!el) return;
    const bx = boxOf(el); el.classList.add('padf'); bx.classList.add('padf');
    if (!el.disabled) try { el.focus({ preventScroll: true }); } catch (e) {}
    if (!quiet || el !== focusables()[0]) bx.scrollIntoView({ block: 'nearest' });
  }
  UI.padFocus = padFocus;
  UI.scroll = function (dx, dy) { const s = scroller(); if (s) { s.scrollTop += dy; s.scrollLeft += dx; } };
  UI.endEdit = function () { if (!UI.edit) return; const l = UI.edit.closest('label'); if (l) l.classList.remove('editing'); UI.edit = null; G.A.play('click'); };
  function startEdit(el) { UI.edit = el; const l = el.closest('label'); if (l) l.classList.add('editing'); G.A.play('beep'); }
  UI.padNav = function (a) {
    if (G.ui === 'inv') return UI.invNav(a);
    const root = navRoot(); if (!root) return;
    if (UI.edit && !root.contains(UI.edit)) UI.edit = null;
    if (UI.edit) {
      const cur = UI.edit;
      if (a === 'ok') { UI.endEdit(); return; }
      const d = a === 'right' ? 1 : a === 'left' ? -1 : 0; if (!d) { if (a === 'lb' || a === 'rb') { UI.endEdit(); UI.shiftTab(a === 'lb' ? -1 : 1); } return; }
      if (cur.type === 'range') cur.value = +cur.value + d * (+cur.step || 1); else cur.selectedIndex = G.clamp(cur.selectedIndex + d, 0, cur.options.length - 1);
      cur.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    if (a === 'lb' || a === 'rb') { if (G.ui === 'diary') UI.shiftTab(a === 'lb' ? -1 : 1); return; }
    const els = focusables(); let cur = els.includes(UI.navEl) ? UI.navEl : null;
    if (a === 'ok') {
      if (!cur) { if (els.length) padFocus(els[0]); return; }
      if (cur.disabled) { G.A.play('locked'); return; }
      if (cur.type === 'range' || cur.tagName === 'SELECT') startEdit(cur);
      else if (cur.type === 'checkbox') { cur.checked = !cur.checked; cur.dispatchEvent(new Event('input', { bubbles: true })); G.A.play('click'); }
      else cur.click();
      return;
    }
    const sc = scroller(), vr = sc.getBoundingClientRect(), rect = (e) => boxOf(e).getBoundingClientRect();
    const step = () => { if (a === 'up' || a === 'down') sc.scrollTop += a === 'down' ? 140 : -140; };
    if (!els.length) { step(); return; }
    // Si la palanca derecha dejó la selección fuera de la vista, se retoma desde lo que se está viendo
    const vis = (e) => { const r = rect(e); return r.bottom > vr.top + 8 && r.top < vr.bottom - 8; };
    if (!cur || !vis(cur)) { const v = els.filter(vis); if (v.length) { padFocus(a === 'up' ? v[v.length - 1] : v[0]); G.A.play('click'); return; } if (!cur) { step(); return; } }
    const c = rect(cur), cx = (c.left + c.right) / 2, cy = (c.top + c.bottom) / 2, V = a === 'up' || a === 'down', sg = a === 'down' || a === 'right' ? 1 : -1;
    let best = null, bs = 1e9;
    for (const e of els) {
      if (e === cur || boxOf(e) === boxOf(cur)) continue; const r = rect(e);
      const ex = (r.left + r.right) / 2, ey = (r.top + r.bottom) / 2, main = (V ? ey - cy : ex - cx) * sg; if (main < 6) continue;
      if (!V && Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top) < 2) continue; // izquierda/derecha: solo en el mismo renglón
      const gap = V ? Math.max(0, r.left - c.right, c.left - r.right) : 0, off = Math.abs(V ? ex - cx : ey - cy);
      const s = main + gap * 2 + off * 0.35; if (s < bs) { bs = s; best = e; }
    }
    if (best) {
      const r = rect(best); // si lo siguiente está muy lejos, primero desplaza para no saltarse texto
      if (V && Math.abs(sg > 0 ? r.top - vr.bottom : r.bottom - vr.top) > vr.height * 0.6 && !vis(best)) { step(); return; }
      padFocus(best); G.A.play('click');
    } else step();
  };
  UI.padHint = function (on) { const h = $('padhint'); if (h) h.classList.toggle('hide', !on); };
})();
