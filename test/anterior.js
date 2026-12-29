// Datos de Agenda 2027 5.2.0 y 6.0.0: abrir sus copias, traer su carpeta y no confundir sus versiones con las de AV.
// Cada agenda-X.json lo generó la propia versión X con una agenda ficticia.
const { open, dir, run, out } = require('./comun'), assert = require('assert'), fs = require('fs'), path = require('path'), http = require('http');
const copias = require('../lib/copias'), { elegir, newer, pagina } = require('../lib/version');
const texto = fs.readFileSync(path.join(__dirname, 'agenda-5.2.0.json'), 'utf8'), v5 = () => JSON.parse(texto), read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const carpeta = (d, o = v5()) => { fs.mkdirSync(path.join(d, 'fotos'), { recursive: true }); fs.writeFileSync(path.join(d, 'agenda.json'), JSON.stringify(o.datos)); for (const [id, b] of Object.entries(o.fotos)) fs.writeFileSync(path.join(d, 'fotos', id + '.jpg'), Buffer.from(b, 'base64')); return d; };
const huella = d => JSON.stringify(fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => { const p = path.join(f.parentPath, f.name); return [p, fs.readFileSync(p, 'base64'), fs.statSync(p).mtimeMs]; }).sort());
run('Datos de Agenda 2027 y versión', async () => {
  // Versiones: las de Agenda 2027 no cuentan, aunque su número sea mayor
  const av = [{ name: 'AV-Instalador.exe' }, { name: 'AV-Mac-arm64.dmg' }], vieja = [{ name: 'Agenda-2027-Instalador.exe' }, { name: 'Agenda-2027-Mac-arm64.dmg' }], r = (tag_name, assets = av, x = {}) => ({ tag_name, assets, draft: false, prerelease: false, ...x });
  assert.equal(elegir([r('v5.2.0', vieja), r('v5.1.0', vieja)], '5.0.0-alpha.5'), ''); assert.equal(elegir([r('v5.2.0', vieja), r('v6.0.0')], '5.0.0-alpha.5'), '6.0.0');
  assert.equal(elegir([r('v6.0.0-alpha.2'), r('v6.0.0-alpha.10')], '6.0.0-alpha.2'), '6.0.0-alpha.10'); assert.equal(elegir([r('v6.1.0-alpha.1'), r('v6.1.0', av, { prerelease: true })], '6.0.0'), ''); assert.equal(elegir([r('v7.0.0', av, { draft: true }), r('v7.0.0', []), r('otra')], '6.0.0'), '');
  assert(newer('6.0.0', '6.0.0-rc.1') && newer('6.0.0-beta.1', '6.0.0-alpha.9') && !newer('6.0.0', '6.0.0')); assert.throws(() => pagina('6.0.0/../x'));

  // Copias: abre el formato 5, también si allí se había perdido una foto; no uno posterior
  const c = dir(), destino = path.join(c, 'agenda.json'), abre = o => copias.abrir(c, destino, path.join(c, 'fotos'), JSON.stringify(o));
  abre({ ...v5(), fotos: {} }); assert.equal(read(destino).goals.length, 3); const o6 = v5(); o6.datos.v = 6; assert.throws(() => abre(o6), /no es una copia válida/);

  // Bienvenida: encuentra Agenda 2027, trae todo y no toca su carpeta
  const origen = carpeta(dir()), antes = huella(origen), d = dir(), avisos = { lista: [r('v5.2.0', vieja)] };
  const web = http.createServer((q, a) => { a.writeHead(200, { 'content-type': 'application/json' }); a.end(JSON.stringify(avisos.lista)); }); await new Promise(ok => web.listen(0, '127.0.0.1', ok));
  const env = { PRUEBA_ANTERIOR: origen, PRUEBA_VERSION: 'http://127.0.0.1:' + web.address().port };
  let [a, p] = await open(d, env); assert.match(await p.innerText('#onb'), /3 metas y 2 tareas/); await p.screenshot({ path: out + '/bienvenida.png' }); await p.click('[data-old="1"]');
  const llega = () => p.waitForFunction(() => typeof S === 'object' && S?.onb && /Ya tengo tus metas/.test($('log').innerText)); await llega(); await p.waitForTimeout(900); assert(await p.isVisible('text=Ya tengo tus metas'), 'aviso a la vista'); await p.screenshot({ path: out + '/llegada.png' });
  const s = await p.evaluate(() => S), o = v5().datos; assert.equal(s.v, 4); assert.equal(s.name, 'Agenda Virtual'); assert.equal(s.skin, 'calido'); assert.equal(s.me.name, 'Ana');
  assert.deepEqual(s.tasks, o.tasks); assert.deepEqual(s.month, o.month); assert.deepEqual(s.goals.map(g => [g.n, g.k, g.s, g.m, g.c]), o.goals.map(g => [g.n, g.k, g.s, g.m, g.c])); assert.deepEqual(s.me.historia, o.me.historia);
  assert.equal(o.me.auto, 'todo'); assert.equal(s.me.auto, 'poco'); assert.equal(s.me.cartaIA, false); assert.match(await p.innerText('#log'), /te pregunto antes de cada uno/); assert(await p.evaluate(() => !!pics.fotoviaje)); assert.equal(huella(origen), antes);
  await p.waitForFunction(() => version); assert.equal(await p.evaluate(() => version.nueva), ''); assert.equal(await p.locator('text=Hay una versión nueva').count(), 0);

  // La elección posterior de la persona se respeta, y el aviso de llegada no se repite
  await p.evaluate(() => { S.me.auto = 'todo'; S.goals = S.goals.slice(0, 1); S.goals[0].n = 'Solo en AV'; S.tasks = []; save(); }); await a.close(); avisos.lista.push(r('v99.0.0'));
  [a, p] = await open(d, env); await p.waitForFunction(() => /Hay una versión nueva de AV, la 99\.0\.0/.test($('log').innerText)); assert.equal(await p.evaluate(() => S.me.auto), 'todo'); assert.equal(await p.locator('text=Ya tengo tus metas').count(), 0);
  await a.evaluate(({ shell }) => { shell.openExternal = async u => { globalThis.abierta = u; }; }); await p.getByRole('button', { name: 'Descargarla' }).click(); await p.waitForTimeout(300); assert.equal(await a.evaluate(() => globalThis.abierta), 'https://github.com/nach0o0obcn/AV-Agenda-Virtual/releases/tag/v99.0.0'); await p.evaluate(() => checkVersion()); assert.equal(await p.locator('text=Hay una versión nueva').count(), 1, 'se anuncia una sola vez');

  // Mis datos: avisa de que sustituye, pide confirmarlo y guarda antes una copia
  const datos = () => p.evaluate(() => { openBot(false); tab = 'datos'; openSettings(); return loadCopies(); }); await datos(); assert.match(await p.innerText('#pane'), /Trajiste sus datos el/); await p.locator('[data-old="2"]').scrollIntoViewIfNeeded(); await p.locator('#set').screenshot({ path: out + '/mis-datos.png' }); assert.match(await p.innerText('#pane'), /ya está la 99\.0\.0/);
  await p.click('[data-old="2"]'); assert.equal(await p.evaluate(() => S.goals[0].n), 'Solo en AV'); await p.click('[data-old="2"]'); await llega(); assert.equal(await p.evaluate(() => S.goals.length), 3);
  const copia = copias.lista(d).find(x => x.motivo === 'antes-de-restaurar'); assert.equal(read(path.join(d, 'copias', copia.n)).datos.goals[0].n, 'Solo en AV');

  // Un archivo .agenda de la 5.2.0 también se abre desde Mis datos
  await p.evaluate(() => { S.goals = []; save(); $('log').innerHTML = ''; }); const f = path.join(dir(), 'mia.agenda'); fs.writeFileSync(f, texto); await a.evaluate(({ dialog }, f) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] }); }, f);
  await datos(); await p.click('#copen'); await llega(); assert.equal(await p.evaluate(() => S.goals.length), 3); assert.equal(await p.evaluate(() => S.me.auto), 'poco'); await a.close();

  // La 6.0.0 trae además el centro de mando y el plan del año
  const seis = JSON.parse(fs.readFileSync(path.join(__dirname, 'agenda-6.0.0.json'), 'utf8')), o6b = seis.datos, de6 = carpeta(dir(), seis), h6 = huella(de6); [a, p] = await open(dir(), { PRUEBA_ANTERIOR: de6 }); await p.click('[data-old="1"]'); await llega();
  const t = await p.evaluate(() => S); for (const k of ['goals', 'tasks', 'month', 'plan', 'reg']) assert.deepEqual(t[k], o6b[k], k); assert.equal(o6b.mando.seg.length, 2); assert.deepEqual(t.mando.seg.map(({ id, ...x }) => x), o6b.mando.seg); assert.equal(new Set(t.mando.seg.map(x => x.id).filter(Boolean)).size, 2); assert.deepEqual([t.mando.av, t.mando.calla], [o6b.mando.av, o6b.mando.calla]);
  assert.equal(t.me.auto, 'poco'); assert(await p.evaluate(() => !!pics.fotoviaje)); assert.equal(huella(de6), h6); await a.close();

  // Datos ilegibles o carpeta vacía: sin oferta en la bienvenida, y con explicación en Mis datos
  fs.writeFileSync(path.join(origen, 'agenda.json'), '{roto'); [a, p] = await open(dir(), env); assert.equal(await p.locator('[data-old]').count(), 0); await p.click('#o-skip'); await datos(); assert.match(await p.innerText('#pane'), /no puedo leer sus datos/); await a.close(); web.close();
});
