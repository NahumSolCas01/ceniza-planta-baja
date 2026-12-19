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
    const at = G.armorTotal();
    [...$('arm').children].forEach((s, i) => s.classList.toggle('on', i < at));
    $('armt').textContent = at + '/10';
    $('wep').textContent = WN[P.wep];
    const gun = P.wep === 'pistola' ? 'bala9' : P.wep === 'escopeta' ? 'cartucho' : null;
    $('ammo').textContent = gun ? P.mag[P.wep] + ' / ' + Inv.count(gun) : '';
    $('tFl').classList.toggle('on', P.flash); $('tLi').classList.toggle('on', P.lighter);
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
    G.lockHint = G.state === 'play' && !G.ui && G.view !== 'iso' && !document.pointerLockElement;
    $('hint').style.display = G.lockHint ? '' : 'none';
    for (const l of logs) l.life -= dt;
    if (logs.length && logs[0].life <= 0) { logs = logs.filter((l) => l.life > 0); $('log').innerHTML = logs.map((l) => '<div>' + esc(l.t) + '</div>').join(''); }
    if (objT > 0) { objT -= dt; if (objT <= 0) $('obj').classList.remove('on'); }
  };

  // ---------- Paneles ----------
  UI.open = function (name) {
    G.ui = name;
    for (const id of ['inv', 'diary', 'doc', 'screen']) $(id).classList.toggle('hide', id !== name);
    if (name && document.pointerLockElement) document.exitPointerLock();
  };
  UI.close = function () {
    if (G.ui === 'screen') return;
    if (UI.hold) { cancelHold(); }
    G.ui = null; for (const id of ['inv', 'diary', 'doc']) $(id).classList.add('hide');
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
        <li><span>Arma</span><b>${WN[P.wep]}</b></li><li><span>Vida</span><b>${Math.ceil(P.hp)}</b></li><li><span>Batería cámara</span><b>${Math.round(P.bat)}%</b></li>
      </ul>`;
  }
  function renderDesc() {
    const it = sel && Inv.items.includes(sel) ? sel : null;
    if (!it) { $('idesc').innerHTML = '<p class="dim">Selecciona un objeto. Arrástralo para moverlo; [R] lo gira.</p>'; return; }
    const d = I[it.id];
    const acts = [];
    if (d.heal || d.use) acts.push(['use', 'Usar']);
    if (d.wep) acts.push(['use', G.P.wep === d.wep ? 'Equipado' : 'Equipar']);
    acts.push(['drop', 'Tirar']);
    $('idesc').innerHTML = `<h3>${esc(d.n)}${it.q > 1 ? ' ×' + it.q : ''}</h3><p>${esc(d.d)}</p><div class="acts">${acts.map(([a, t]) => `<button data-a="${a}">${t}</button>`).join('')}</div>`;
  }
  $('idesc').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !sel) return;
    if (b.dataset.a === 'use') G.useItem(sel); else { G.dropItem(sel); sel = null; }
    renderInv();
  });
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
    UI.open('diary'); G.A.play('page'); renderDiary();
  };
  function renderDiary() {
    $('tabs').innerHTML = TABS.map((t, i) => `<button class="${i === UI.tab ? 'on' : ''}" data-t="${i}"><small>${i + 1}</small>${t}</button>`).join('') + '<button class="x" data-x="1">Cerrar</button>';
    const pg = $('page');
    pg.innerHTML = '<h2>' + TABS[UI.tab] + '</h2>' + [pMap, pStory, pDocs, pSave, pCfg, pCraft][UI.tab]();
    if (UI.tab === 0) drawMap();
    if (UI.tab === 4) bindCfg();
  }
  UI.renderDiary = renderDiary;
  UI.shiftTab = (d) => { UI.tab = (UI.tab + d + TABS.length) % TABS.length; G.A.play('page'); renderDiary(); };
  $('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) { UI.close(); return; }
    UI.tab = +b.dataset.t; G.A.play('page'); renderDiary();
  });

  function pMap() {
    const o = G.OBJ[G.F.obj];
    return `<canvas id="map" width="900" height="790"></canvas><p class="dim">▲ tú · ◯ objetivo · ✕ cerrado · Cuartos sin visitar aparecen rayados.${o ? ' Objetivo: ' + esc(o.t) : ''}</p>`;
  }
  function drawMap() {
    const cv = $('map'), x = cv.getContext('2d'), W = cv.width, H = cv.height;
    const s = Math.min(W / 1520, H / 1340), ox = (W - 1520 * s) / 2 - 35 * s, oy = (H - 1340 * s) / 2 - 150 * s;
    const P = (px, py) => [ox + px * s, oy + py * s];
    x.fillStyle = '#c9b48a'; x.fillRect(0, 0, W, H);
    x.save();
    for (const r of G.ROOMS) {
      const [a, b, c, d] = r.px, [x1, y1] = P(a, b), [x2, y2] = P(c, d);
      if (G.F.visited.has(r.id)) {
        x.fillStyle = r.out ? 'rgba(95,107,58,.22)' : 'rgba(122,59,28,.16)'; x.fillRect(x1, y1, x2 - x1, y2 - y1);
        x.fillStyle = '#2a1a10'; x.font = `${Math.round(22 * s * 1.6)}px "Special Elite", monospace`; x.textAlign = 'center';
        wrap(x, r.name, (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1 - 6);
      } else {
        x.save(); x.beginPath(); x.rect(x1, y1, x2 - x1, y2 - y1); x.clip(); x.strokeStyle = 'rgba(42,26,16,.18)'; x.lineWidth = 1;
        for (let k = -H; k < W + H; k += 9) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + H, H); x.stroke(); }
        x.restore(); x.fillStyle = 'rgba(42,26,16,.35)'; x.font = '16px "Special Elite", monospace'; x.textAlign = 'center'; x.fillText('?', (x1 + x2) / 2, (y1 + y2) / 2 + 5);
      }
    }
    x.strokeStyle = '#1b120b'; x.lineCap = 'square';
    for (const w of G.WALLS) {
      x.lineWidth = w[0] === 'h' && (w[3] === 160 || w[3] === 1460) || w[0] === 'v' && (w[1] === 45 || w[1] === 1540) ? 4 : 3;
      const gaps = w[4].map(([c, g]) => [c - g / 2, c + g / 2]).sort((p, q) => p[0] - q[0]);
      let cur = w[0] === 'h' ? w[1] : w[2]; const end = w[0] === 'h' ? w[2] : w[3];
      const seg = (a, b) => { x.beginPath(); if (w[0] === 'h') { x.moveTo(...P(a, w[3])); x.lineTo(...P(b, w[3])); } else { x.moveTo(...P(w[1], a)); x.lineTo(...P(w[1], b)); } x.stroke(); };
      for (const [g0, g1] of gaps) { if (g0 > cur) seg(cur, g0); cur = Math.max(cur, g1); }
      if (cur < end) seg(cur, end);
    }
    x.strokeStyle = '#7a1810'; x.lineWidth = 3;
    for (const [id, px] of [['dir', 1462], ['sot', 1156]]) if (!G.F.unlocked.has(id)) { const [cx, cy] = P(px, 868); x.beginPath(); x.moveTo(cx - 7, cy - 7); x.lineTo(cx + 7, cy + 7); x.moveTo(cx + 7, cy - 7); x.lineTo(cx - 7, cy + 7); x.stroke(); }
    const o = G.OBJ[G.F.obj];
    if (o && o.room) { const r = G.ROOMS.find((q) => q.id === o.room), [cx, cy] = P((r.px[0] + r.px[2]) / 2, (r.px[1] + r.px[3]) / 2); x.strokeStyle = '#7a1810'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, 34 * s * 1.6, 22 * s * 1.6, 0, 0, 6.29); x.stroke(); }
    const p = G.P, [px, py] = P(p.x * 16 + 800, p.z * 16 + 830), f = p.face;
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
    return `<p>${esc(G.INTRO)}</p><ol class="objs">${G.OBJ.map((o, i) => `<li class="${i < G.F.obj ? 'done' : i === G.F.obj ? 'cur' : 'todo'}">${i <= G.F.obj ? esc(o.t) : '…'}</li>`).join('')}</ol>
      <p class="dim">Documentos encontrados: ${G.F.docs.size} de ${Object.keys(G.DOCS).length}. Prisioneros abatidos: ${G.F.kills}.</p>`;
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
    if (b.dataset.craft) { G.craft(+b.dataset.craft); renderDiary(); }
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
    ['Visibilidad', [['bright', 'Brillo', 0.6, 2, 0.05], ['gamma', 'Gamma', 0.7, 1.8, 0.05], ['fov', 'Campo de visión', 55, 100, 1], ['hud', 'Mostrar HUD'], ['cross', 'Mostrar mira']]],
    ['Controles', [['sens', 'Sensibilidad del ratón', 0.2, 3, 0.05], ['pad', 'Sensibilidad del mando', 0.2, 3, 0.05], ['invY', 'Invertir eje vertical']]],
  ];
  function pCfg() {
    let h = '<div class="cfg">';
    for (const [sec, rows] of CFG) {
      h += `<section><h3>${sec}</h3>`;
      for (const [k, label, a, b, st] of rows) {
        const v = G.S[k];
        if (Array.isArray(a)) h += `<label>${label}<select id="c-${k}">${a.map((o) => `<option value="${o}" ${o == v ? 'selected' : ''}>${o}p</option>`).join('')}</select></label>`;
        else if (a == null) h += `<label class="chk">${label}<input type="checkbox" id="c-${k}" ${v ? 'checked' : ''}></label>`;
        else h += `<label>${label} <output id="o-${k}">${(+v).toFixed(st < 1 ? 2 : 0)}</output><input type="range" id="c-${k}" min="${a}" max="${b}" step="${st}" value="${v}"></label>`;
      }
      if (sec === 'Controles') h += `<p>Cámara: <button data-view="fp" class="${G.view === 'fp' ? 'on' : ''}">1.ª persona</button> <button data-view="tp" class="${G.view === 'tp' ? 'on' : ''}">3.ª persona</button> <button data-view="iso" class="${G.view === 'iso' ? 'on' : ''}">Isométrica</button></p>` + CONTROLS;
      h += '</section>';
    }
    return h + '</div>';
  }
  const CONTROLS = `<table class="ctl"><thead><tr><th>Acción</th><th>Teclado y ratón</th><th>Mando</th></tr></thead><tbody>${[
    ['Moverse / mirar', 'WASD / ratón (o flechas)', 'Stick izq. / stick der.'], ['Saltar', 'Espacio', 'A'], ['Correr', 'Shift', 'L3 (clic stick izq.)'],
    ['Agacharse / caminar en cuclillas', 'C', 'B (toque)'], ['Tirarse al piso / arrastrarse', 'Z', 'B (mantener)'], ['Atacar (cuchillo, puño, disparo)', 'Clic izquierdo', 'RT'],
    ['Apuntar (a la cabeza en isométrica)', 'Clic derecho', 'LT'], ['Linterna', 'F', 'LB'], ['Encendedor', 'G', 'RB'], ['Equipar cámara', 'Q', 'Cruceta ↑'], ['Visión nocturna', 'N', 'Cruceta ↓'],
    ['Lanzar objeto', 'T', 'Cruceta ←'], ['Cambiar arma', '1 2 3 4 / rueda', 'Cruceta →'], ['Interactuar / recargar', 'E / R', 'X'], ['Curación rápida', 'H', '—'],
    ['Inventario', 'Tab o I', 'Y'], ['Mapa', 'M', 'Back / View'], ['Diario', 'J o Esc', 'Start / Menu'], ['Cambiar cámara', 'V', 'R3 (clic stick der.)'],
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
    return '<p class="dim">Combina materiales para fabricar armas, munición y piezas de armadura. La armadura total va de 0 a 10.</p><div class="craft">' + G.RECIPES.map((r, i) => {
      let ok = true;
      const chips = Object.entries(r.req).map(([id, q]) => { const have = Inv.count(id), en = have >= q; if (!en) ok = false; return `<span class="${en ? 'ok' : 'no'}">${esc(I[id].n)} ${have}/${q}</span>`; }).join('');
      let note = '';
      if (r.armor) { const cur = P.armor[r.armor[0]]; if (cur >= r.armor[1]) { ok = false; note = 'Ya lo tienes'; } else if (r.needs && P.armor[r.needs[0]] < r.needs[1]) { ok = false; note = 'Primero: Peto reforzado'; } }
      if (r.give && I[r.give[0]].wep && Inv.has(r.give[0])) { ok = false; note = 'Ya la tienes'; }
      const eff = r.armor ? `${r.armor[0] === 'pantalon' ? 'pantalón' : r.armor[0]} → ${r.armor[1]} pts` : r.give ? I[r.give[0]].d : '';
      return `<div class="rc"><div><b>${esc(r.n)}</b> <small>${r.kind}</small><br><small class="dim">${esc(eff)}</small></div><div class="chips">${chips}</div><button data-craft="${i}" ${ok ? '' : 'disabled'}>${note || 'Fabricar'}</button></div>`;
    }).join('') + '</div>';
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
  UI.screen = function (html) { $('screen').innerHTML = html; UI.open('screen'); $('hud').style.display = 'none'; $('camov').style.display = 'none'; $('lockov').style.display = 'none'; };
  UI.slotButtons = function () {
    return [1, 2, 3].map((i) => { const s = G.readSlot(i); return `<button data-l="${i}" ${s ? '' : 'disabled'}>Página ${i}${s ? ' · ' + esc(s.room || '') : ' · vacía'}</button>`; }).join('');
  };

  // ---------- Navegación de menús con mando ----------
  UI.padNav = function (a) {
    if (G.ui === 'inv') return UI.invNav(a);
    const root = $(G.ui); if (!root) return;
    if (G.ui === 'diary' && (a === 'lb' || a === 'rb')) return UI.shiftTab(a === 'lb' ? -1 : 1);
    const els = [...root.querySelectorAll('button:not([disabled]),input,select')].filter((e) => e.offsetParent !== null);
    if (!els.length) return;
    let i = els.indexOf(document.activeElement);
    const cur = els[i];
    if ((a === 'left' || a === 'right') && cur && (cur.type === 'range' || cur.tagName === 'SELECT')) {
      if (cur.type === 'range') { const st = +cur.step || 1; cur.value = +cur.value + (a === 'right' ? st : -st); }
      else cur.selectedIndex = G.clamp(cur.selectedIndex + (a === 'right' ? 1 : -1), 0, cur.options.length - 1);
      cur.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    if (a === 'up' || a === 'left') i = i <= 0 ? els.length - 1 : i - 1;
    else if (a === 'down' || a === 'right') i = i < 0 || i >= els.length - 1 ? 0 : i + 1;
    else if (a === 'ok') { if (cur) { if (cur.type === 'checkbox') { cur.checked = !cur.checked; cur.dispatchEvent(new Event('input', { bubbles: true })); } else cur.click(); } else els[0].focus(); return; }
    else return;
    els[i].focus(); els[i].scrollIntoView({ block: 'nearest' });
  };
})();
