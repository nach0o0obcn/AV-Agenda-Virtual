// Los datos de la persona, cifrados en el disco. El archivo «x» se guarda como «x.av» (AES-256-GCM).
// La llave sale de una clave de recuperación: la guarda cifrada el sistema (Windows o el Llavero de Mac) y la persona tiene una copia, que sirve en cualquier otro ordenador.
const { tr } = require('./idioma');
const { safeStorage } = require('electron'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const MARCA = Buffer.from('AVC1'), ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', AV = '.av'; // sin 0, 1, I ni O, que se confunden al copiarlos
let base = '', llave = null, clave = '', nueva = '', modo = 'no'; // no: sin cifrar · si: cifrado · cerrada: cifrado y sin llave

const en = (...a) => path.join(base, ...a), agenda = () => en('agenda.json'), caja = () => en('llave.bin');
const resumen = s => [...crypto.createHash('sha256').update('AV' + s).digest().subarray(0, 2)].map(n => ABC[n % 32]).join('');
const limpia = s => String(s).toUpperCase().replace(/[^0-9A-Z]/g, ''), bonita = s => s.match(/.{4}/g).join('-');
const buena = s => s.length === 28 && [...s].every(c => ABC.includes(c)) && resumen(s.slice(0, 26)) === s.slice(26);
const deClave = s => Buffer.from(crypto.hkdfSync('sha256', s.slice(0, 26), '', 'datos de AV', 32));

function sella(b, k = llave) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv), x = Buffer.concat([c.update(b), c.final()]); return Buffer.concat([MARCA, iv, c.getAuthTag(), x]); }
function abre(b, k = llave) {
  if (!k) throw new Error(tr('Tus datos están cerrados'));
  if (b.length < 32 || !b.subarray(0, 4).equals(MARCA)) throw new Error('formato');
  const d = crypto.createDecipheriv('aes-256-gcm', k, b.subarray(4, 16)); d.setAuthTag(b.subarray(16, 32)); return Buffer.concat([d.update(b.subarray(32)), d.final()]);
}
function guarda(f, b, seguro) { // nunca deja el archivo a medias; «seguro» espera a que esté de verdad en el disco
  const t = f + '.tmp', n = fs.openSync(t, 'w'); try { fs.writeFileSync(n, b); if (seguro) fs.fsyncSync(n); } finally { fs.closeSync(n); } fs.renameSync(t, f);
}
const quita = f => fs.rmSync(f, { force: true });

// Lo que usa el resto de AV: se pide el archivo por su nombre de siempre y aquí se decide cómo está guardado.
const real = f => modo !== 'no' && fs.existsSync(f + AV) ? f + AV : fs.existsSync(f) ? f : fs.existsSync(f + AV) ? f + AV : '';
const hay = f => !!real(f);
function lee(f) { const r = real(f); if (!r) return null; const b = fs.readFileSync(r); return r === f ? b : abre(b); }
function pon(f, b, seguro) {
  if (modo === 'cerrada') throw new Error(tr('Tus datos están cerrados'));
  b = Buffer.from(b); if (modo === 'si') { guarda(f + AV, sella(b), seguro); quita(f); } else { guarda(f, b, seguro); quita(f + AV); }
}
const borra = f => { quita(f); quita(f + AV); };
const nombres = d => fs.existsSync(d) ? [...new Set(fs.readdirSync(d).map(n => n.endsWith(AV) ? n.slice(0, -3) : n))] : [];

const lista = (d, re) => nombres(d).filter(n => re.test(n)).map(n => path.join(d, n));
const personales = () => [...lista(en('fotos'), /^[a-z0-9]{1,40}\.jpg$/), ...lista(en('copias'), /^agenda-[\w-]+\.json$/), ...lista(base, /^agenda\.json(\.copia|(\.copia)?\.danado-\d+)$/)];
const restos = () => { for (const d of [base, en('fotos'), en('copias')]) if (fs.existsSync(d)) for (const n of fs.readdirSync(d)) if (/^(agenda[\w.-]*|[a-z0-9]{1,40}\.jpg(\.av)?)\.tmp$/.test(n)) quita(path.join(d, n)); }; // trozos de un guardado que se cortó

const puede = () => { try { if (process.platform === 'linux' && process.env.AGENDA_DATOS) safeStorage.setUsePlainTextEncryption(true); /* solo pruebas */ return safeStorage.isEncryptionAvailable(); } catch { return false; } };
const deSistema = () => { try { const s = puede() && fs.existsSync(caja()) ? safeStorage.decryptString(fs.readFileSync(caja())) : ''; return buena(s) ? s : ''; } catch { return ''; } };
const alSistema = s => { guarda(caja(), safeStorage.encryptString(s), true); if (deSistema() !== s) throw new Error(tr('Este ordenador no permite guardar claves de forma segura.')); };
const usa = s => { clave = s; llave = s ? deClave(s) : null; };

function setup(dir) {
  base = dir; usa(''); nueva = ''; modo = fs.existsSync(agenda() + AV) || (fs.existsSync(agenda() + '.copia' + AV) && !fs.existsSync(agenda())) ? 'cerrada' : 'no'; if (modo === 'no') return;
  const s = deSistema(); if (s && prueba(s)) { usa(s); modo = 'si'; ordena(); } // si la llave es de otros datos se pide la clave, en vez de darlos por dañados
}
const prueba = s => [agenda(), agenda() + '.copia', ...lista(en('copias'), /^agenda-[\w-]+\.json$/)].some(f => { try { abre(fs.readFileSync(f + AV), deClave(s)); return true; } catch { return false; } });
function ordena() { // con los datos ya cifrados no queda nada suelto: ni lo de un cifrado que se cortó ni lo que escriba una versión anterior de AV
  try {
    restos(); const f = agenda();
    if (fs.existsSync(f)) {
      const b = fs.readFileSync(f); let s = null; try { s = JSON.parse(b); } catch { }
      if (s && (s.goals?.length || s.tasks?.length) && !(hay(f) && b.equals(lee(f)))) { const t = new Date(), d = new Date(t - t.getTimezoneOffset() * 6e4).toISOString(); fs.mkdirSync(en('copias'), { recursive: true }); pon(en('copias', `agenda-${d.slice(0, 10)}_${d.slice(11, 19).replace(/:/g, '')}_otra-version.json`), b, true); }
      else if (!s && b.length) pon(f + '.danado-' + Date.now(), b, true); // se conserva por si se puede recuperar
      quita(f);
    }
    for (const x of personales()) if (fs.existsSync(x)) { if (fs.existsSync(x + AV)) quita(x); else pon(x, fs.readFileSync(x), true); }
  } catch { } // se vuelve a intentar al abrir
}
function cifra() { // todo o nada: la agenda va la última, y hasta entonces manda lo que hay sin cifrar
  if (modo !== 'no') return; if (!puede()) throw new Error(tr('Este ordenador no permite guardar claves de forma segura.'));
  if (!nueva) throw new Error(tr('No he podido hacerlo.')); if (!fs.existsSync(agenda())) throw new Error(tr('No he podido hacerlo.'));
  const hechos = [], k = deClave(nueva);
  try {
    alSistema(nueva);
    for (const f of [...personales(), agenda()]) { if (!fs.existsSync(f)) continue; const b = fs.readFileSync(f); hechos.push(f + AV); guarda(f + AV, sella(b, k), true); if (!abre(fs.readFileSync(f + AV), k).equals(b)) throw new Error(tr('No he podido hacerlo.')); }
  } catch (e) { for (const f of hechos) try { quita(f); } catch { } try { quita(caja()); } catch { } throw e; }
  usa(nueva); nueva = ''; modo = 'si'; ordena();
}
function descifra() { // el camino de vuelta, igual de prudente
  if (modo !== 'si') return; const todo = [...personales(), agenda()].filter(f => fs.existsSync(f + AV));
  for (const f of todo) { let b; try { b = abre(fs.readFileSync(f + AV)); } catch (e) { if (f === agenda()) throw e; continue; } guarda(f, b, true); if (!fs.readFileSync(f).equals(b)) throw new Error(tr('No he podido hacerlo.')); }
  modo = 'no'; quita(agenda() + AV); for (const f of todo) if (fs.existsSync(f)) quita(f + AV); if (!personales().some(f => fs.existsSync(f + AV))) { quita(caja()); usa(''); }
}
function entra(s) { // en otro ordenador, o si el sistema ha perdido la llave
  s = limpia(s); if (!buena(s)) throw new Error(tr('Esa clave no está bien escrita. Tiene siete grupos de cuatro letras o números.'));
  if (!prueba(s)) throw new Error(tr('Esa clave no abre estos datos.'));
  usa(s); modo = 'si'; if (puede()) try { alSistema(s); } catch { } ordena();
}
function aparta() { // empezar sin esos datos: no se borran, se guardan juntos en otra carpeta
  if (modo !== 'cerrada') return; const d = en('cerrado-' + Date.now()); fs.mkdirSync(path.join(d, 'fotos'), { recursive: true }); fs.mkdirSync(path.join(d, 'copias'));
  for (const f of [...personales(), agenda()]) if (fs.existsSync(f + AV)) fs.renameSync(f + AV, path.join(d, path.relative(base, f + AV))); if (fs.existsSync(caja())) fs.renameSync(caja(), path.join(d, 'llave.bin')); modo = 'no';
}
module.exports = {
  setup, hay, lee, pon, borra, nombres, real, cifra, descifra, entra, aparta, estado: () => ({ modo, puede: puede() }),
  crea: () => { let s = ''; while (s.length < 26) s += ABC[crypto.randomInt(32)]; nueva = s + resumen(s); return bonita(nueva); }, ver: () => clave ? bonita(clave) : ''
};
