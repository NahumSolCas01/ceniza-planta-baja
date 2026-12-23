// Copia el juego (index.html, js, lib) dentro de la app antes de empaquetar
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..'), out = path.join(__dirname, 'game');
fs.rmSync(out, { recursive: true, force: true });
for (const f of ['index.html', 'js', 'lib']) fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true });
