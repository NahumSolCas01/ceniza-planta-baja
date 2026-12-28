'use strict';
// Objetos, iconos en pixel art, inventario 8x8 con tamaños por objeto y recetas del taller.
(function () {
  const I = (G.ITEMS = {
    linterna: { n: 'Linterna', w: 1, h: 2, d: '4 barras de 3 minutos. [F] o LB: encender y apagar. Se recarga con 2 pilas.', key: 1, use: 'flash' },
    camara: { n: 'Cámara de video', w: 2, h: 2, d: '[Q] o cruceta ↑: equipar. [N] o cruceta ↓: visión nocturna (7 minutos de batería).', key: 1, use: 'cam' },
    diario: { n: 'Diario', w: 2, h: 2, d: 'Mapa, historia, artículos, guardado, ajustes y taller.', key: 1, use: 'diary' },
    pluma: { n: 'Pluma', w: 1, h: 2, d: 'Sin pluma no se puede escribir en el diario ni guardar.', key: 1 },
    cuchillo: { n: 'Cuchillo', w: 1, h: 2, d: 'Cuerpo 10 · cabeza 30.', wep: 'cuchillo' },
    encendedor: { n: 'Encendedor', w: 1, h: 1, d: 'Luz cálida y corta. [G] o RB: prender y apagar.', use: 'lighter' },
    tinta: { n: 'Carga de tinta', w: 1, h: 1, st: 10, d: 'Cada guardado en el diario gasta una carga.' },
    botiquin: { n: 'Botiquín', w: 2, h: 2, d: 'Restaura 50 de vida.', heal: 50 },
    vendas: { n: 'Vendas', w: 2, h: 1, d: 'Restauran 30 de vida.', heal: 30 },
    inyeccion: { n: 'Inyección', w: 1, h: 1, d: 'Restaura 15 de vida.', heal: 15 },
    pistola: { n: 'Pistola', w: 3, h: 2, d: 'Cuerpo 25 · cabeza 50. Cargador de 8.', wep: 'pistola' },
    escopeta: { n: 'Escopeta', w: 5, h: 2, d: 'Cuerpo 50 · cabeza 100. Carga 4 cartuchos.', wep: 'escopeta' },
    bala9: { n: 'Balas de pistola', w: 1, h: 1, st: 40, d: 'Munición para la pistola.' },
    cartucho: { n: 'Cartuchos', w: 2, h: 1, st: 16, d: 'Munición para la escopeta.' },
    bateria: { n: 'Batería de cámara', w: 1, h: 1, st: 6, d: 'Recarga la cámara de video al 100%.', use: 'battery' },
    pila: { n: 'Pila', w: 1, h: 1, st: 8, d: 'Dos pilas recargan la linterna y la cámara al máximo.', use: 'pila' },
    ladrillo: { n: 'Ladrillo', w: 1, h: 1, st: 4, d: '[T] o cruceta ←: lanzar. El ruido distrae a los prisioneros.', thr: 1 },
    botella: { n: 'Botella', w: 1, h: 2, st: 1, d: '[T] o cruceta ←: lanzar. Se rompe con estruendo.', thr: 1 },
    chatarra: { n: 'Chatarra', w: 1, h: 1, st: 10, d: 'Material del taller.' },
    tela: { n: 'Tela', w: 1, h: 1, st: 10, d: 'Material del taller.' },
    cinta: { n: 'Cinta adhesiva', w: 1, h: 1, st: 5, d: 'Material del taller.' },
    polvora: { n: 'Pólvora', w: 1, h: 1, st: 10, d: 'Material del taller para munición.' },
    placa: { n: 'Placa de acero', w: 2, h: 2, st: 2, d: 'Material del taller para armaduras y armas.' },
    pieza: { n: 'Piezas de arma', w: 2, h: 1, st: 5, d: 'Resortes, correderas y percutores.' },
    llave_bov: { n: 'Llave de la bóveda', w: 1, h: 1, d: 'Llave de seguridad con etiqueta: «BÓVEDA — ARMAMENTÍSTICA». Etiqueta turquesa.', key: 1, tag: '#2aa08e', cn: 'turquesa' },
    llave_sot: { n: 'Llave del sótano', w: 1, h: 1, d: 'Pesada, nueva. No es de aquí. Etiqueta negra.', key: 1, tag: '#3a3a44', cn: 'negra' },
    llave_izq: { n: 'Llave del pasillo izquierdo', w: 1, h: 1, d: 'Abre la reja entre el salón principal y el pasillo izquierdo. Etiqueta roja.', key: 1, tag: '#b8402a', cn: 'roja' },
    llave_der: { n: 'Llave del pasillo derecho', w: 1, h: 1, d: 'Abre la reja entre el salón principal y el pasillo derecho. Etiqueta azul.', key: 1, tag: '#3a6a9a', cn: 'azul' },
    llave_nso: { n: 'Llave norte–sur izquierda', w: 1, h: 1, d: 'Abre la reja del pasillo izquierdo, a la altura de las escaleras. Etiqueta ámbar.', key: 1, tag: '#d29a3a', cn: 'ámbar' },
    llave_nse: { n: 'Llave norte–sur derecha', w: 1, h: 1, d: 'Abre la reja del pasillo derecho, a la altura de las escaleras. Etiqueta verde.', key: 1, tag: '#6a8a3a', cn: 'verde' },
    llave_ctl: { n: 'Llave de Control y revisión', w: 1, h: 1, d: 'Abre la puerta entre Control y revisión y el pasillo. Etiqueta morada.', key: 1, tag: '#8a5a9a', cn: 'morada' },
    llave_vis: { n: 'Llave de la Sala de visitas', w: 1, h: 1, d: 'Abre la reja entre la Sala de visitas y el pasillo. Etiqueta rosa.', key: 1, tag: '#c87a9a', cn: 'rosa' },
    llave_dir: { n: 'Llave de la Dirección', w: 1, h: 1, d: 'Abre la oficina del director. Ahí está la linterna de servicio. Etiqueta blanca.', key: 1, tag: '#e8e0c8', cn: 'blanca' },
  });

  // ---------- Iconos ----------
  const C = { ink: '#1b120b', bone: '#c9b48a', rust: '#8a4020', ochre: '#a8743a', steel: '#6f6e66', dark: '#2a2620', red: '#7a1810', green: '#5f6b3a', white: '#d8d0bc', amber: '#d29a3a', pink: '#9c6266', brown: '#5a3a22' };
  function icon(id, w, h) {
    const c = document.createElement('canvas'); c.width = w * 16; c.height = h * 16;
    const x = c.getContext('2d'), W = c.width, H = c.height;
    const r = (a, b, cw, ch, col) => { x.fillStyle = col; x.fillRect(a, b, cw, ch); };
    switch (id) {
      case 'linterna': r(5, 2, 6, 6, C.steel); r(4, 1, 8, 3, C.dark); r(6, 8, 4, 22, C.dark); r(7, 12, 2, 3, C.amber); r(6, 2, 4, 2, C.white); break;
      case 'camara': r(3, 9, 20, 14, C.dark); r(22, 12, 8, 8, C.steel); r(24, 14, 4, 4, C.ink); r(5, 6, 8, 4, C.steel); r(6, 11, 4, 2, C.red); r(5, 18, 14, 2, C.steel); break;
      case 'diario': r(4, 3, 24, 26, C.brown); r(6, 5, 20, 22, C.rust); r(4, 3, 3, 26, C.ink); r(10, 10, 12, 2, C.bone); r(10, 14, 9, 1, C.bone); r(23, 12, 6, 3, C.red); break;
      case 'pluma': r(7, 2, 2, 22, C.dark); r(6, 4, 4, 14, C.ink); r(7, 24, 2, 4, C.amber); r(8, 28, 1, 2, C.ink); break;
      case 'cuchillo': r(7, 2, 3, 16, '#b8b6aa'); r(9, 3, 1, 14, C.white); r(5, 18, 7, 2, C.steel); r(6, 20, 5, 10, C.brown); break;
      case 'encendedor': r(4, 5, 8, 10, C.rust); r(4, 2, 8, 3, C.steel); r(7, 0, 2, 2, C.amber); break;
      case 'tinta': r(4, 4, 8, 10, C.dark); r(5, 5, 6, 6, '#1f2a3a'); r(6, 1, 4, 3, C.steel); break;
      case 'botiquin': r(3, 6, 26, 22, C.white); r(3, 6, 26, 4, C.bone); r(13, 11, 6, 14, C.red); r(9, 15, 14, 6, C.red); r(12, 2, 8, 4, C.dark); break;
      case 'vendas': r(2, 3, 12, 10, C.white); r(14, 5, 16, 6, C.bone); r(4, 5, 8, 6, C.bone); r(6, 7, 4, 2, C.white); break;
      case 'inyeccion': r(7, 1, 2, 3, C.steel); r(6, 4, 4, 8, C.white); r(7, 6, 2, 5, C.green); r(7.5, 12, 1, 4, C.steel); break;
      case 'pistola': r(4, 6, 40, 8, C.dark); r(6, 4, 36, 3, C.steel); r(30, 14, 10, 16, C.ink); r(22, 14, 8, 5, C.dark); r(44, 7, 2, 4, C.steel); break;
      case 'escopeta': r(4, 10, 24, 8, C.brown); r(2, 14, 10, 12, C.brown); r(28, 9, 48, 5, C.steel); r(30, 14, 26, 4, C.dark); r(76, 9, 2, 3, C.steel); break;
      case 'bala9': for (let i = 0; i < 3; i++) { r(3 + i * 4, 6, 3, 8, C.amber); r(3 + i * 4, 4, 3, 3, C.rust); } break;
      case 'cartucho': for (let i = 0; i < 4; i++) { r(3 + i * 7, 4, 6, 6, C.red); r(3 + i * 7, 10, 6, 3, C.amber); } break;
      case 'bateria': r(4, 3, 8, 12, C.dark); r(6, 1, 4, 2, C.steel); r(5, 6, 6, 3, C.amber); break;
      case 'ladrillo': r(1, 5, 14, 8, '#7a3c24'); r(1, 5, 14, 2, '#94502e'); r(3, 9, 3, 2, C.ink); break;
      case 'botella': r(6, 1, 4, 6, '#3d4a2a'); r(4, 7, 8, 22, '#4f5f34'); r(5, 12, 6, 7, C.bone); break;
      case 'chatarra': r(2, 8, 7, 5, C.rust); r(7, 4, 6, 5, C.steel); r(4, 3, 3, 3, C.dark); break;
      case 'tela': r(2, 4, 12, 9, C.pink); r(2, 4, 12, 2, '#b87a7e'); r(5, 9, 6, 1, C.ink); break;
      case 'cinta': r(3, 3, 10, 10, C.steel); r(6, 6, 4, 4, C.ink); r(12, 9, 3, 3, C.steel); break;
      case 'polvora': r(3, 5, 10, 9, C.brown); r(5, 3, 6, 3, C.bone); r(6, 8, 4, 3, C.ink); break;
      case 'placa': r(3, 3, 26, 26, C.steel); r(5, 5, 22, 22, '#5d5c55'); for (const [a, b] of [[6, 6], [24, 6], [6, 24], [24, 24]]) r(a, b, 2, 2, C.ink); break;
      case 'pieza': r(2, 5, 12, 6, C.steel); r(16, 4, 12, 3, C.dark); r(16, 9, 10, 3, C.rust); r(4, 7, 8, 2, C.dark); break;
      case 'pila': r(5, 3, 6, 11, C.dark); r(5, 3, 6, 4, C.amber); r(7, 1, 2, 2, C.steel); r(6, 9, 4, 1, C.bone); break;
      case 'llave_bov': case 'llave_sot': r(2, 4, 6, 6, id === 'llave_sot' ? C.steel : C.amber); r(4, 6, 2, 2, C.ink); r(8, 6, 7, 2, id === 'llave_sot' ? C.steel : C.amber); r(12, 8, 2, 3, id === 'llave_sot' ? C.steel : C.amber); r(2, 10, 7, 5, I[id].tag); r(4, 12, 3, 1, C.bone); break;
      case 'llave_izq': case 'llave_der': case 'llave_nso': case 'llave_nse': case 'llave_ctl': case 'llave_vis': case 'llave_dir': r(2, 2, 7, 7, C.amber); r(4, 4, 3, 3, C.ink); r(8, 5, 7, 2, C.amber); r(12, 7, 2, 3, C.amber); r(9, 7, 1, 2, C.amber); r(3, 9, 2, 2, C.steel); r(2, 10, 7, 5, I[id].tag); r(4, 12, 3, 1, C.ink); break;
      default: r(2, 2, W - 4, H - 4, C.bone);
    }
    return c;
  }
  G.icons = {};
  for (const id in I) {
    const d = I[id], c = icon(id, d.w, d.h);
    const rc = document.createElement('canvas'); rc.width = c.height; rc.height = c.width;
    const rx = rc.getContext('2d'); rx.translate(rc.width, 0); rx.rotate(Math.PI / 2); rx.drawImage(c, 0, 0);
    G.icons[id] = { c, url: c.toDataURL(), urlR: rc.toDataURL() };
  }

  // ---------- Inventario ----------
  const W = 8, H = 8;
  let uid = 1;
  const Inv = (G.Inv = {
    items: [],
    size(it) { const d = I[it.id]; return it.rot ? [d.h, d.w] : [d.w, d.h]; },
    fits(id, x, y, rot, ignore) {
      const d = I[id], w = rot ? d.h : d.w, h = rot ? d.w : d.h;
      if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
      for (const o of this.items) {
        if (o === ignore) continue; const [ow, oh] = this.size(o);
        if (x < o.x + ow && x + w > o.x && y < o.y + oh && y + h > o.y) return false;
      }
      return true;
    },
    at(x, y) { for (const o of this.items) { const [w, h] = this.size(o); if (x >= o.x && x < o.x + w && y >= o.y && y < o.y + h) return o; } return null; },
    count(id) { let n = 0; for (const o of this.items) if (o.id === id) n += o.q; return n; },
    has(id) { return this.count(id) > 0; },
    // Devuelve la cantidad que no cupo
    add(id, q) {
      q = q || 1; const d = I[id], st = d.st || 1;
      if (st > 1) for (const o of this.items) if (o.id === id && o.q < st) { const k = Math.min(q, st - o.q); o.q += k; q -= k; if (!q) return 0; }
      while (q > 0) {
        let placed = false;
        for (const rot of [false, true]) {
          if (placed) break; if (rot && d.w === d.h) continue;
          for (let y = 0; y < H && !placed; y++) for (let x = 0; x < W && !placed; x++)
            if (this.fits(id, x, y, rot)) { const k = Math.min(q, st); this.items.push({ uid: uid++, id, x, y, rot, q: k }); q -= k; placed = true; }
        }
        if (!placed) return q;
      }
      return 0;
    },
    canAdd(id, q) { const snap = JSON.stringify(this.items), left = this.add(id, q); this.items = JSON.parse(snap); return left === 0; },
    take(id, q) {
      q = q || 1; if (this.count(id) < q) return false;
      for (const o of [...this.items].sort((a, b) => a.q - b.q)) { if (o.id !== id) continue; const k = Math.min(q, o.q); o.q -= k; q -= k; if (!q) break; }
      this.items = this.items.filter((o) => o.q > 0);
      return true;
    },
    remove(it) { this.items = this.items.filter((o) => o !== it); },
    reset() {
      this.items = []; uid = 1;
      for (const [id, q] of [['diario', 1], ['camara', 1], ['pluma', 1], ['cuchillo', 1], ['encendedor', 1], ['tinta', 3]]) this.add(id, q);
    },
    dump() { return this.items.map((o) => [o.id, o.x, o.y, o.rot ? 1 : 0, o.q]); },
    restore(a) { this.items = a.map(([id, x, y, rot, q]) => ({ uid: uid++, id, x, y, rot: !!rot, q })); },
  });
  Inv.W = W; Inv.H = H;

  // ---------- Recetas del taller ----------
  G.RECIPES = [
    { n: 'Pistola', req: { pieza: 2, chatarra: 3, cinta: 1 }, give: ['pistola', 1], kind: 'Arma' },
    { n: 'Escopeta', req: { pieza: 3, placa: 1, cinta: 2 }, give: ['escopeta', 1], kind: 'Arma' },
    { n: 'Balas de pistola ×8', req: { chatarra: 1, polvora: 2 }, give: ['bala9', 8], kind: 'Munición' },
    { n: 'Cartuchos ×4', req: { chatarra: 2, polvora: 3 }, give: ['cartucho', 4], kind: 'Munición' },
    { n: 'Casco balístico', req: { placa: 1, cinta: 1 }, armor: ['casco', 2], kind: 'Armadura', art: 'casco' },
    { n: 'Peto reforzado', req: { placa: 1, tela: 2 }, armor: ['peto', 2], kind: 'Armadura', art: 'peto' },
    { n: 'Chaleco antibalas', req: { placa: 2, tela: 2, cinta: 1 }, armor: ['peto', 4], needs: ['peto', 2], kind: 'Armadura', art: 'chaleco' },
    { n: 'Pantalón con rodilleras', req: { tela: 3, chatarra: 1 }, armor: ['pantalon', 2], kind: 'Armadura', art: 'pantalon' },
    { n: 'Botas de casquillo', req: { chatarra: 3, tela: 1 }, armor: ['botas', 2], kind: 'Armadura', art: 'botas' },
    { n: 'Vendas improvisadas', req: { tela: 3 }, give: ['vendas', 1], kind: 'Curación' },
  ];

  // ---------- Ilustraciones del taller (pixel art grande) ----------
  function armorArt(id) {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    switch (id) {
      case 'casco': r(7, 8, 18, 4, C.green); r(5, 12, 22, 6, C.green); r(4, 17, 24, 3, '#4a5430'); r(9, 9, 6, 2, '#7a8650'); r(11, 20, 10, 5, C.ink); r(12, 21, 3, 3, C.amber); r(17, 21, 3, 3, C.amber); r(14, 25, 4, 4, C.steel); break;
      case 'peto': r(8, 5, 4, 5, C.brown); r(20, 5, 4, 5, C.brown); r(6, 9, 20, 19, '#5a4a32'); r(9, 12, 14, 12, C.steel); r(11, 14, 10, 8, '#5d5c55'); r(6, 26, 20, 2, C.ink); break;
      case 'chaleco': r(8, 4, 4, 6, C.dark); r(20, 4, 4, 6, C.dark); r(5, 9, 22, 20, '#3e3a2a'); r(7, 11, 8, 8, C.steel); r(17, 11, 8, 8, C.steel); for (const xx of [7, 13, 19]) r(xx, 21, 5, 6, C.green); r(5, 28, 22, 1, C.ink); break;
      case 'pantalon': r(9, 4, 14, 5, '#4a4436'); r(9, 9, 6, 20, '#4a4436'); r(17, 9, 6, 20, '#4a4436'); r(8, 16, 8, 5, C.steel); r(16, 16, 8, 5, C.steel); r(9, 4, 14, 2, C.brown); break;
      case 'botas': r(5, 8, 8, 16, C.dark); r(19, 8, 8, 16, C.dark); r(3, 22, 12, 6, C.ink); r(17, 22, 12, 6, C.ink); r(3, 22, 5, 4, C.steel); r(24, 22, 5, 4, C.steel); r(6, 12, 6, 1, C.brown); r(20, 12, 6, 1, C.brown); break;
    }
    return c.toDataURL();
  }
  G.recipeArt = function (rc) { return rc.art ? armorArt(rc.art) : G.icons[rc.give[0]].url; };
})();
