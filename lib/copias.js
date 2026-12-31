// Copias de seguridad: una al día, una antes de cada cambio grande y un archivo único para llevar todo a otro ordenador.
const { tr } = require('./idioma');
const fs = require('fs'), path = require('path');
const DIAS = 14, ESPECIALES = 10, okPhoto = id => /^[a-z0-9]{1,40}$/.test(id);
const folder = base => { const d = path.join(base, 'copias'); fs.mkdirSync(d, { recursive: true }); return d; };
const NAME = /^agenda-(\d{4}-\d\d-\d\d)(?:_(\d{6})_([a-z-]{1,30}))?\.json$/;
const local = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString();

function valid(s) { // no deja entrar un archivo que la aplicación no pueda abrir
  const list = Array.isArray, obj = o => o && typeof o === 'object' && !list(o), id = x => /^[\w-]{1,60}$/.test(x), day = d => /^\d{4}-\d\d-\d\d$/.test(d);
  const ok = obj(s) && Number.isInteger(s.v) && s.v >= 1 && s.v <= 5 && list(s.goals) && list(s.tasks) && obj(s.day) && (s.v < 2 || obj(s.week) && obj(s.month) && obj(s.me) && obj(s.sec))
    && s.goals.every(g => obj(g) && id(g.id) && typeof g.n === 'string' && ['pasos', 'euros', 'meses'].includes(g.k) && (!g.p || okPhoto(g.p)) && (g.k !== 'pasos' || list(g.s) && g.s.every(p => list(p) && typeof p[0] === 'string')) && (g.k !== 'meses' || list(g.m)))
    && s.tasks.every(t => obj(t) && id(t.id) && typeof t.x === 'string' && day(t.d) && /^(\d\d:\d\d)?$/.test(t.h) && [0, 1, 2, 3].includes(t.c) && ['', 'd', 's', 'm'].includes(t.r) && list(t.done) && list(t.skip))
    && [s.day, s.week, s.month].filter(Boolean).every(o => Object.values(o).every(l => list(l) && l.every(g => list(g) && typeof g[0] === 'string'))) && (!s.bg || okPhoto(s.bg)) && (!s.mural || obj(s.mural) && list(s.mural.p) && s.mural.p.every(p => obj(p) && id(p.id) && (!p.p || okPhoto(p.p)))) && /^#[0-9a-f]{6}$/i.test(s.ac);
  if (!ok) throw new Error(tr('Ese archivo no es una copia válida de AV o Agenda 2027.')); return s;
}
function put(f, text) { fs.writeFileSync(f + '.tmp', text); fs.renameSync(f + '.tmp', f); }
function lista(base) { return fs.readdirSync(folder(base)).map(n => [n, NAME.exec(n)]).filter(x => x[1]).map(([n, m]) => ({ n, dia: m[1], hora: m[2] ? m[2].slice(0, 2) + ':' + m[2].slice(2, 4) : '', motivo: m[3] || '' })).sort((a, b) => (a.dia + a.hora < b.dia + b.hora ? 1 : -1)); }
function hacer(base, file, motivo = '') { // devuelve el nombre, o null si aún no hay datos
  if (!fs.existsSync(file)) return null; const text = fs.readFileSync(file, 'utf8'); try { JSON.parse(text); } catch { return null; }
  const t = local(), n = `agenda-${t.slice(0, 10)}${motivo ? `_${t.slice(11, 19).replace(/:/g, '')}_${motivo}` : ''}.json`, f = path.join(folder(base), n);
  if (!motivo && fs.existsSync(f)) return n;
  // Mantener también la foto que estaba asociada a cada meta en esa fecha.
  put(f, empaquetar(file, path.join(base, 'fotos')));
  const l = lista(base); for (const x of [...l.filter(c => !c.motivo).slice(DIAS), ...l.filter(c => c.motivo).slice(ESPECIALES)]) fs.unlinkSync(path.join(folder(base), x.n)); return n;
}
function restaurar(base, file, n) {
  if (!NAME.test(n)) throw new Error(tr('Esa copia no existe.'));
  const raw = fs.readFileSync(path.join(folder(base), n), 'utf8');
  const data = JSON.parse(raw);
  if (data.tipo === 'agenda-2027') return abrir(base, file, path.join(base, 'fotos'), raw);
  const s = valid(data); // copias automáticas v4 sin fotos
  hacer(base, file, 'antes-de-restaurar');
  put(file, JSON.stringify(s));
}
const usadas = s => [...new Set([s.bg, ...s.goals.map(g => g.p), ...(s.mural?.p || []).map(p => p.p)].filter(Boolean))];
const jpeg = b => b[0] === 0xff && b[1] === 0xd8;
function reunir(file, photos) { // una foto perdida o dañada no impide guardar todo lo demás: se anota en faltan
  const s = JSON.parse(fs.readFileSync(file, 'utf8')), fotos = {}, faltan = [];
  for (const id of usadas(s)) {
    const f = path.join(photos, id + '.jpg'), b = okPhoto(id) && fs.existsSync(f) ? fs.readFileSync(f) : null;
    if (b && jpeg(b)) fotos[id] = b.toString('base64'); else faltan.push(id);
  }
  return { s, fotos, faltan };
}
const faltan = (file, photos) => fs.existsSync(file) ? reunir(file, photos).faltan : [];
function empaquetar(file, photos) { // datos y fotos, sin claves ni permisos
  const { s, fotos, faltan } = reunir(file, photos);
  return JSON.stringify({ tipo: 'agenda-2027', datos: s, fotos, ...(faltan.length && { faltan }) });
}
function abrir(base, file, photos, text) {
  let o; try { o = JSON.parse(text); } catch { } if (o?.tipo !== 'agenda-2027' || !o.fotos || typeof o.fotos !== 'object') throw new Error(tr('Ese archivo no es una copia válida de AV o Agenda 2027.'));
  const s = valid(o.datos), l = Object.entries(o.fotos).map(([id, b]) => [id, Buffer.from(String(b), 'base64')]); if (!l.every(([id, b]) => okPhoto(id) && jpeg(b))) throw new Error(tr('Las fotos de esa copia están dañadas.'));
  const avisadas = Array.isArray(o.faltan) ? o.faltan : []; // las que ya faltaban al hacer la copia
  const vieja = s.v === 5 || s.name === 'Agenda 2027'; // Agenda 2027 no anotaba las fotos perdidas: se abre igual y AV avisa después
  if (!vieja && usadas(s).some(id => !Object.hasOwn(o.fotos, id) && !avisadas.includes(id))) throw new Error(tr('Falta una foto de la copia.'));
  hacer(base, file, 'antes-de-restaurar'); fs.mkdirSync(photos, { recursive: true }); for (const [id, b] of l) fs.writeFileSync(path.join(photos, id + '.jpg'), b); put(file, JSON.stringify(s));
}
module.exports = { lista, hacer, restaurar, empaquetar, abrir, valid, faltan };
