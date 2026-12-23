// Empaqueta el .exe portátil. Trabaja en una carpeta temporal corta porque NSIS falla con rutas largas.
const { execFileSync } = require('child_process'); const fs = require('fs'), path = require('path'), os = require('os');
require('./prepare.js');
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cnz-')), out = path.join(__dirname, '..', '..', 'dist', 'windows');
for (const f of ['main.js', 'icon.png', 'splash.bmp', 'game']) fs.cpSync(path.join(__dirname, f), path.join(tmp, f), { recursive: true });
pkg.build.electronVersion = require('electron/package.json').version; pkg.build.directories = { output: 'out' }; pkg.build.portable.splashImage = path.join(tmp, 'splash.bmp');
delete pkg.devDependencies; delete pkg.scripts; fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify(pkg));
// Enlace corto a node_modules: las plantillas de NSIS también tienen que quedar en una ruta corta
const nm = fs.mkdtempSync(path.join(os.tmpdir(), 'cnm-')), link = path.join(nm, 'node_modules'); fs.symlinkSync(path.join(__dirname, 'node_modules'), link, 'junction');
execFileSync(process.execPath, ['--preserve-symlinks', '--preserve-symlinks-main', path.join(link, 'electron-builder', 'cli.js'), '--projectDir', tmp, '--win', 'portable', '--x64'], { stdio: 'inherit', env: { ...process.env, NODE_OPTIONS: '--preserve-symlinks' } });
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(path.join(tmp, 'out'))) if (f.endsWith('.exe')) { fs.copyFileSync(path.join(tmp, 'out', f), path.join(out, f)); console.log(path.join(out, f)); }
fs.rmdirSync(link); fs.rmdirSync(nm); // quita solo el enlace
fs.rmSync(tmp, { recursive: true, force: true });
