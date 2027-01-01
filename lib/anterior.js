// Agenda 2027, la aplicación anterior, guarda sus datos en otra carpeta de este ordenador. Aquí solo se leen: esa carpeta no se toca.
const { tr } = require('./idioma');
const { app } = require('electron'), fs = require('fs'), path = require('path'), copias = require('./copias');
const base = () => process.env.AGENDA_DATOS ? process.env.PRUEBA_ANTERIOR : path.join(app.getPath('appData'), 'Agenda 2027');
function abrir() { // el archivo principal o, si está dañado, su copia; null si no hay nada que traer
  const b = base(); if (!b) return null; let mal = false;
  for (const f of ['agenda.json', 'agenda.json.copia'].map(n => path.join(b, n))) {
    if (!fs.existsSync(f)) continue;
    try { const s = copias.valid(JSON.parse(fs.readFileSync(f, 'utf8'))); return s.goals.length || s.tasks.length ? { f, s, fotos: path.join(b, 'fotos') } : null; } catch { mal = true; }
  }
  return mal ? { mal } : null;
}
exports.ver = () => { const a = abrir(); return !a || a.mal ? a : { metas: a.s.goals.length, tareas: a.s.tasks.length, dia: new Date(fs.statSync(a.f).mtime).toLocaleDateString('sv') }; };
exports.traer = (dir, file, photos) => { // sustituye la agenda de AV; copias.abrir guarda antes una copia de lo que hubiera
  const a = abrir(); if (!a || a.mal) throw new Error(tr('No encuentro datos de Agenda 2027 que se puedan leer.'));
  const o = JSON.parse(copias.empaquetar(a.f, a.fotos)); o.datos.llegada = 1; o.datos.traida = new Date().toLocaleDateString('sv');
  copias.abrir(dir, file, photos, JSON.stringify(o)); return true;
};
