// Copias cuando falta una foto: se guarda lo demás, se avisa y se puede volver a una copia que sí la tiene.
const { open, dir, run } = require('./comun'), assert = require('assert'), fs = require('fs'), path = require('path');
const copias = require('../lib/copias');
run('Copias sin una foto', async () => {
  const d = dir(), file = path.join(d, 'agenda.json'), fotos = path.join(d, 'fotos'), foto = id => path.join(fotos, id + '.jpg');
  const jpg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2Q==', 'base64'), read = f => JSON.parse(fs.readFileSync(f, 'utf8')), copia = n => path.join(d, 'copias', n);
  const [a0, p0] = await open(d); await p0.evaluate(() => { S.onb = true; S.noai = true; S.goals = ['uno', 'dos'].map((n, i) => ({ id: 'g' + i, n: 'Meta ' + n, x: '', a: 'playa', k: 'pasos', s: [['Paso', 0, 'p' + i]], m: Array(12).fill(''), c: 0, p: 'foto' + n, w: 2, h: 1, mv: now })); save(); }); await a0.close();
  fs.rmSync(path.join(d, 'copias'), { recursive: true, force: true }); fs.mkdirSync(fotos, { recursive: true }); for (const id of ['fotouno', 'fotodos']) fs.writeFileSync(foto(id), jpg);

  const buena = copias.hacer(d, file, 'completa'); assert.deepEqual(copias.faltan(file, fotos), []); assert(!('faltan' in read(copia(buena))));
  fs.unlinkSync(foto('fotouno')); assert.deepEqual(copias.faltan(file, fotos), ['fotouno']);
  const parcial = copias.hacer(d, file, 'parcial'), c = read(copia(parcial)); assert.deepEqual(c.faltan, ['fotouno']); assert.deepEqual(Object.keys(c.fotos), ['fotodos']); assert.equal(c.datos.goals.length, 2);

  // la copia parcial se puede abrir en otro ordenador
  const e = dir(), otro = path.join(e, 'agenda.json'); copias.abrir(e, otro, path.join(e, 'fotos'), fs.readFileSync(copia(parcial), 'utf8')); assert.equal(read(otro).goals.length, 2); assert(fs.existsSync(path.join(e, 'fotos', 'fotodos.jpg')));
  // una copia a la que le falta una foto sin haberlo anotado sigue siendo inválida, y no toca los datos
  const antes = fs.readFileSync(file, 'utf8'); assert.throws(() => copias.abrir(d, file, fotos, JSON.stringify({ ...c, faltan: undefined })), /Falta una foto/); assert.equal(fs.readFileSync(file, 'utf8'), antes);
  // un archivo de foto dañado cuenta como perdido: si no, la copia no se podría abrir
  fs.writeFileSync(foto('fotodos'), ''); assert.deepEqual(copias.faltan(file, fotos), ['fotouno', 'fotodos']); copias.abrir(e, otro, path.join(e, 'fotos'), copias.empaquetar(file, fotos)); fs.writeFileSync(foto('fotodos'), jpg);

  // en la aplicación: avisa al abrir y en Mis datos, copia igualmente y recupera la foto
  const [a, p] = await open(d); await p.waitForFunction(() => /No encuentro la foto de «Meta uno»/.test($('tmsg').textContent) && !$('toast').hidden);
  await p.evaluate(() => { openBot(false); tab = 'copias'; openSettings(); return loadCopies(); }); assert.match(await p.innerText('#pane [role=alert]'), /«Meta uno»/);
  const n = await p.locator('[data-cb]').count(); await p.click('#cnow'); await p.waitForFunction(n => document.querySelectorAll('[data-cb]').length > n, n);
  await p.click(`[data-cb="${buena}"]`); await p.click(`[data-cb="${buena}"]`); await p.waitForFunction(() => typeof S === 'object' && S && pics.fotouno); assert(fs.existsSync(foto('fotouno')));
  await p.evaluate(() => { openBot(false); tab = 'copias'; openSettings(); return loadCopies(); }); assert.equal(await p.locator('#pane [role=alert]').count(), 0); await a.close();
});
