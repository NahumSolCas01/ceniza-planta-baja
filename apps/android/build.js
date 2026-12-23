// Compila el APK solo con el SDK de Android y un JDK (sin Gradle). Uso: node apps/android/build.js
const { execFileSync } = require('child_process'); const fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..', '..'), out = path.join(root, 'dist', 'android'), tmp = path.join(out, 'tmp');
const sdk = process.env.ANDROID_HOME || path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk');
const bt = path.join(sdk, 'build-tools', fs.readdirSync(path.join(sdk, 'build-tools')).sort().pop()), jar = path.join(sdk, 'platforms', 'android-35', 'android.jar');
const java = (t) => (process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', t) : t), run = (c, a) => execFileSync(c, a, { stdio: 'inherit' });
const version = /versionName="([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, 'AndroidManifest.xml'), 'utf8'))[1];
// Firma: por omisión, la clave de depuración de este equipo. Para una clave propia: CENIZA_KEYSTORE, CENIZA_KEYALIAS y CENIZA_KEYPASS
const ks = process.env.CENIZA_KEYSTORE || path.join(os.homedir(), '.android', 'debug.keystore'), alias = process.env.CENIZA_KEYALIAS || 'androiddebugkey';
process.env.CENIZA_KEYPASS = process.env.CENIZA_KEYPASS || 'android';
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(path.join(tmp, 'classes'), { recursive: true });
for (const f of ['index.html', 'js', 'lib']) fs.cpSync(path.join(root, f), path.join(tmp, 'assets', 'game', f), { recursive: true });
const p = (f) => path.join(tmp, f);
run(path.join(bt, 'aapt2.exe'), ['compile', '--dir', path.join(__dirname, 'res'), '-o', p('res.zip')]);
run(path.join(bt, 'aapt2.exe'), ['link', '-o', p('base.apk'), '-I', jar, '--manifest', path.join(__dirname, 'AndroidManifest.xml'), p('res.zip')]);
run(java('javac'), ['-nowarn', '-Xlint:-options', '-source', '8', '-target', '8', '-encoding', 'UTF-8', '-classpath', jar, '-d', p('classes'), path.join(__dirname, 'src', 'com', 'nahumsolcas', 'ceniza', 'MainActivity.java')]);
const cls = path.join(tmp, 'classes', 'com', 'nahumsolcas', 'ceniza');
run(java('java'), ['-cp', path.join(bt, 'lib', 'd8.jar'), 'com.android.tools.r8.D8', '--release', '--min-api', '24', '--lib', jar, '--output', tmp, ...fs.readdirSync(cls).map((f) => path.join(cls, f))]);
// jar escribe las rutas con «/». aapt2 en Windows las guarda con «\\» y Android no encontraría el juego
run(java('jar'), ['uf0', p('base.apk'), '-C', tmp, 'classes.dex', '-C', tmp, 'assets/game']);
const apk = path.join(out, `Ceniza-v${version}-android.apk`);
run(path.join(bt, 'zipalign.exe'), ['-f', '4', p('base.apk'), p('aligned.apk')]);
run(java('java'), ['-jar', path.join(bt, 'lib', 'apksigner.jar'), 'sign', '--ks', ks, '--ks-key-alias', alias, '--ks-pass', 'env:CENIZA_KEYPASS', '--out', apk, p('aligned.apk')]);
run(java('java'), ['-jar', path.join(bt, 'lib', 'apksigner.jar'), 'verify', '--print-certs', apk]);
const names = execFileSync(java('jar'), ['tf', apk], { encoding: 'utf8' }).split(/\r?\n/);
if (names.some((n) => n.includes('\\')) || !names.includes('assets/game/index.html')) throw new Error('Rutas de assets incorrectas en el APK');
fs.rmSync(tmp, { recursive: true, force: true }); console.log(apk, (fs.statSync(apk).size / 1e6).toFixed(1) + ' MB');
