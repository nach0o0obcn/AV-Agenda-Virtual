// Avisa si hay una versión más nueva en GitHub y la instala con un botón. Solo pregunta y descarga; no envía ningún dato de la persona.
const { app } = require('electron'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn, execFileSync } = require('child_process');
const REPO = 'nach0o0obcn/AV-Agenda-Virtual', URL = `https://api.github.com/repos/${REPO}/releases/latest`, prueba = () => !!process.env.AGENDA_DATOS;
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const actual = () => prueba() ? require('../package.json').version : app.getVersion();
async function ultima() {
  const u = prueba() ? process.env.PRUEBA_VERSION : URL; if (!u) return null;
  const r = await fetch(u, { headers: { 'User-Agent': 'Agenda2027', accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!r?.ok) throw new Error('No he podido comprobar si hay una versión nueva. Prueba más tarde.');
  const j = await r.json(), v = /^v(\d+\.\d+\.\d+)$/.exec(j.tag_name)?.[1]; return v && newer(v, actual()) ? { v, tag: j.tag_name, assets: Array.isArray(j.assets) ? j.assets : [] } : null;
}
const mira = async () => ({ actual: actual(), nueva: (await ultima())?.v || '', facil: ['win32', 'darwin'].includes(process.platform) || prueba() });

const A_MANO = ' Puedes descargarla a mano desde la página de versiones.';
async function baja(a, destino, avanza) { // descarga y comprueba que el archivo es exactamente el publicado
  const sha = /^sha256:([0-9a-f]{64})$/.exec(a.digest || '')?.[1]; if (!sha || !(a.size > 0 && a.size < 6e8)) throw new Error('No puedo comprobar que esa descarga sea la buena, así que no la instalo.' + A_MANO);
  const r = await fetch(a.browser_download_url, { headers: { 'User-Agent': 'Agenda2027' }, signal: AbortSignal.timeout(18e5) }).catch(() => null); if (!r?.ok) throw new Error('La descarga ha fallado. Comprueba tu internet y vuelve a intentarlo.');
  const h = crypto.createHash('sha256'), f = await fs.promises.open(destino, 'w'); let n = 0, visto = -1;
  try { for await (const t of r.body) { n += t.length; if (n > a.size) break; h.update(t); await f.write(t); const p = Math.floor(n / a.size * 100); if (p !== visto) avanza(visto = p); } } catch { throw new Error('La descarga se ha cortado. Vuelve a intentarlo.'); } finally { await f.close(); }
  if (n !== a.size || h.digest('hex') !== sha) { fs.rmSync(destino, { force: true }); throw new Error('La descarga ha llegado dañada, así que no la instalo. Vuelve a intentarlo.'); }
}
// En Mac: espera a que la aplicación se cierre, cambia una por otra y la abre. Si algo falla, vuelve la anterior.
const CAMBIO = 'n=0; while kill -0 "$1" 2>/dev/null && [ $n -lt 300 ]; do sleep 0.2; n=$((n+1)); done; rm -rf "$2.anterior"; if mv "$2" "$2.anterior"; then if mv "$3" "$2"; then rm -rf "$2.anterior"; else mv "$2.anterior" "$2"; fi; fi; "$4" "$2"';
let enMarcha = null;
async function instala(avanza) {
  const n = await ultima(); if (!n) throw new Error('Ya tienes la versión más reciente.'); const mac = process.platform === 'darwin', nombre = mac ? `Agenda-2027-Mac-${process.arch === 'arm64' ? 'arm64' : 'x64'}.zip` : 'Agenda-2027-Instalador.exe';
  const a = n.assets.find(a => a.name === nombre); if (!a || !(prueba() || String(a.browser_download_url).startsWith(`https://github.com/${REPO}/releases/download/${n.tag}/`))) throw new Error('Esa versión todavía no tiene instalador para este ordenador. Prueba más tarde.');
  const donde = mac ? path.resolve(process.execPath, '../../..') : ''; if (mac) { let ok = donde.endsWith('.app') && !/^\/Volumes\/|\/AppTranslocation\//.test(donde); try { fs.accessSync(path.dirname(donde), fs.constants.W_OK); } catch { ok = false; } if (!ok) throw new Error('Para actualizarse sola, la aplicación tiene que estar en la carpeta Aplicaciones. Arrástrala allí, ábrela y vuelve a intentarlo.'); }
  const base = path.join(app.getPath('userData'), 'actualizacion'); fs.rmSync(base, { recursive: true, force: true }); fs.mkdirSync(base, { recursive: true }); const f = path.join(base, nombre); await baja(a, f, avanza);
  let orden = [f, ['--updated', '/S', '--force-run']];
  if (mac) { const sale = path.join(base, 'nueva'); try { execFileSync('/usr/bin/ditto', ['-x', '-k', f, sale]); const x = path.join(sale, fs.readdirSync(sale).find(x => x.endsWith('.app'))); execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', x]); orden = ['/bin/sh', ['-c', CAMBIO, 'sh', String(process.pid), donde, x, '/usr/bin/open']]; } catch { throw new Error('No he podido preparar la versión nueva.' + A_MANO); } }
  if (prueba() && !process.env.PRUEBA_INSTALAR) { fs.writeFileSync(path.join(base, 'orden.json'), JSON.stringify(orden)); return n.v; }
  await new Promise((ok, mal) => { const h = spawn(orden[0], orden[1], { detached: true, stdio: 'ignore' }); h.once('error', () => mal(new Error('No he podido abrir el instalador.' + A_MANO))); h.once('spawn', () => { h.unref(); ok(); }); });
  setTimeout(() => app.quit(), 600); return n.v;
}
const limpia = () => { try { fs.rmSync(path.join(app.getPath('userData'), 'actualizacion'), { recursive: true, force: true }); } catch { } }; // la descarga de la vez anterior ya no hace falta
module.exports = { mira, limpia, CAMBIO, instala: avanza => enMarcha ||= instala(avanza).finally(() => { enMarcha = null; }) };
