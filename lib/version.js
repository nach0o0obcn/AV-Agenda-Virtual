// Avisa si hay una versión más nueva en GitHub. Solo pregunta el número; no envía ningún dato de la persona.
const { app } = require('electron');
const URL = 'https://api.github.com/repos/nach0o0obcn/AV-Agenda-Virtual/releases/latest';
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
module.exports = async () => {
  const actual = process.env.AGENDA_DATOS ? require('../package.json').version : app.getVersion(), u = process.env.AGENDA_DATOS ? process.env.PRUEBA_VERSION : URL; if (!u) return { actual, nueva: '' };
  const r = await fetch(u, { headers: { 'User-Agent': 'Agenda2027', accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!r?.ok) throw new Error('No he podido comprobar si hay una versión nueva. Prueba más tarde.');
  const v = /^v(\d+\.\d+\.\d+)$/.exec((await r.json()).tag_name)?.[1]; return { actual, nueva: v && newer(v, actual) ? v : '' };
};
