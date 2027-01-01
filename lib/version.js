// Avisa si hay una versión más nueva de AV en GitHub. Solo pregunta la lista de versiones; no envía ningún dato de la persona.
const { tr } = require('./idioma');
const REPO = 'nach0o0obcn/AV-Agenda-Virtual', TIPOS = ['alpha', 'beta', 'rc'];
const actual = require('../package.json').version;
const partes = v => { const m = /^v?(\d{1,5})\.(\d{1,5})\.(\d{1,5})(?:-(alpha|beta|rc)\.(\d{1,5}))?$/.exec(v); return m && [+m[1], +m[2], +m[3], m[4] ? TIPOS.indexOf(m[4]) : TIPOS.length, +(m[5] || 0)]; };
const newer = (a, b) => { const x = partes(a), y = partes(b); for (let i = 0; i < 5; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
// En el mismo sitio se publicó Agenda 2027, con números mayores. Solo cuenta lo que trae un instalador de AV para este ordenador.
const mio = process.platform === 'darwin' ? /^AV-Mac-/ : /^AV-Instalador\.exe$/;
function elegir(lista, instalada = actual, archivo = mio) {
  const prueba = partes(instalada)[3] < TIPOS.length; // las versiones de prueba solo se ofrecen a quien ya usa una
  return lista.filter(r => !r.draft && partes(r.tag_name) && r.assets?.some(a => archivo.test(a.name)) && (prueba || !r.prerelease && partes(r.tag_name)[3] === TIPOS.length))
    .map(r => r.tag_name.replace(/^v/, '')).filter(v => newer(v, instalada)).reduce((a, v) => !a || newer(v, a) ? v : a, '');
}
async function mirar() {
  const u = process.env.AGENDA_DATOS ? process.env.PRUEBA_VERSION : `https://api.github.com/repos/${REPO}/releases?per_page=30`; if (!u) return { actual, nueva: '' };
  const r = await fetch(u, { headers: { 'User-Agent': 'AV-Agenda-Virtual', accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) }).catch(() => null), l = r?.ok && await r.json().catch(() => null);
  if (!Array.isArray(l)) throw new Error(tr('No he podido comprobar si hay una versión nueva. Prueba más tarde.'));
  return { actual, nueva: elegir(l) };
}
const pagina = v => { if (!partes(v)) throw new Error(tr('Esa versión no existe.')); return `https://github.com/${REPO}/releases/tag/v${v}`; };
module.exports = { mirar, elegir, newer, pagina };
