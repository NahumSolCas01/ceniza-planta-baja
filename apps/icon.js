// Dibuja el icono de la app: una reja con luz de linterna detrás. Uso: electron apps/icon.js
const { app, BrowserWindow } = require('electron'); const fs = require('fs'), path = require('path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('data:text/html,<body>');
  const make = (n) => w.webContents.executeJavaScript(`(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const g=x.createRadialGradient(16,13,1,16,13,19);g.addColorStop(0,'#f0c060');g.addColorStop(.35,'#a8502a');g.addColorStop(1,'#120c08');x.fillStyle=g;x.fillRect(0,0,32,32);
    x.fillStyle='#120c08';x.fillRect(12,7,8,3);x.fillRect(11,10,10,9);x.fillRect(8,19,16,13);x.fillStyle='#f0c060';x.fillRect(13,12,2,2);x.fillRect(17,12,2,2);
    x.fillStyle='#3a1c10';for(const i of [3,10,20,27])x.fillRect(i,0,2,32);x.fillRect(0,4,32,2);x.fillRect(0,26,32,2);x.fillStyle='#8a4020';for(const i of [3,10,20,27])x.fillRect(i,0,1,32);x.fillRect(0,4,32,1);x.fillRect(0,26,32,1);
    const d=document.createElement('canvas');d.width=d.height=${n};const y=d.getContext('2d');y.imageSmoothingEnabled=false;y.drawImage(c,0,0,${n},${n});return d.toDataURL().split(',')[1]})()`);
  fs.writeFileSync(path.join(__dirname, 'windows', 'icon.png'), Buffer.from(await make(512), 'base64'));
  for (const [d, n] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) { const p = path.join(__dirname, 'android', 'res', 'mipmap-' + d); fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(path.join(p, 'ic_launcher.png'), Buffer.from(await make(n), 'base64')); }
  // Imagen que se ve mientras el .exe se descomprime (BMP de 24 bits)
  const W = 480, H = 220, px = await w.webContents.executeJavaScript(`(()=>{const c=document.createElement('canvas');c.width=${W};c.height=${H};const x=c.getContext('2d');const g=x.createRadialGradient(240,90,10,240,90,260);g.addColorStop(0,'#4a2412');g.addColorStop(1,'#080504');x.fillStyle=g;x.fillRect(0,0,${W},${H});x.textAlign='center';x.fillStyle='#c9a46a';x.font='64px Georgia';x.fillText('CENIZA',240,112);x.font='18px Consolas';x.fillStyle='#a88a5a';x.fillText('Cargando la penitenciaría…',240,160);return Array.from(x.getImageData(0,0,${W},${H}).data)})()`);
  const b = Buffer.alloc(54 + W * H * 3); b.write('BM'); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(54, 10); b.writeUInt32LE(40, 14); b.writeInt32LE(W, 18); b.writeInt32LE(H, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(24, 28);
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const s = ((H - 1 - y) * W + i) * 4, d = 54 + (y * W + i) * 3; b[d] = px[s + 2]; b[d + 1] = px[s + 1]; b[d + 2] = px[s]; }
  fs.writeFileSync(path.join(__dirname, 'windows', 'splash.bmp'), b);
  app.exit(0);
});
