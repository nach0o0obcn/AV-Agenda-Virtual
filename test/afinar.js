// Don Sol con IA: opcional y con permiso, preguntas a medida, propuesta revisable, fallos, parar, y fotos elegidas por la IA.
const { open, dir, run, out, size } = require('./comun'), assert = require('assert/strict'), http = require('http'), fs = require('fs'), path = require('path');
run('Don Sol con IA y fotos', async () => {
  const d = dir(), asked = [], foto = fs.readFileSync(path.join(__dirname, '../build/icon.png'));
  const web = await new Promise(r => { const s = http.createServer((q, a) => { const u = new URL(q.url, 'http://x'), base = 'http://127.0.0.1:' + s.address().port;
    if (u.pathname === '/v1/images/') { const t = u.searchParams.get('q'), k = asked.push(t); a.writeHead(200, { 'content-type': 'application/json' }); return a.end(JSON.stringify({ results: Array.from({ length: 12 }, (_, i) => ({ id: `${k}-${i}`, url: `${base}/f/${i}`, title: `${t} ${i}`, tags: [{ name: 'etiqueta' }], creator: 'Autora', license: 'by', license_version: '4.0', width: 1600 })) })); }
    a.writeHead(200, { 'content-type': 'image/png' }); a.end(foto); }).listen(0, '127.0.0.1', () => r('http://127.0.0.1:' + s.address().port)); });
  const env = { HOME: d, PRUEBA_CUENTA: path.join(__dirname, 'claude-falso.js'), PRUEBA_CODEX: path.join(__dirname, 'codex-falso.js'), PRUEBA_OPENVERSE: web, PRUEBA_WIKIMEDIA: web }, log = () => fs.existsSync(d + '/claude-falso.log') ? fs.readFileSync(d + '/claude-falso.log', 'utf8').trim().split('\n').map(JSON.parse) : [];
  const [a, p] = await open(d, env), next = () => p.click('#of .go'), shot = n => p.screenshot({ path: `${out}/afinar-${n}.png` }), q = i => JSON.parse(log().at(i).q);
  await p.waitForFunction(() => conf.cuentas?.cuenta.on); await p.fill('#o-name', 'Ana'); await next(); await p.fill('#b-date', '1990-06-15'); await next(); await p.fill('#o-freno', 'el cansancio'); await next();
  for (const x of ['viajes', 'ahorro', 'aprender']) await p.click(`[data-pick=${x}]`); await next();
  await p.fill('#o-q', 'Una semana en Cádiz'); await p.fill('#o-w', 'Descansar con mi hermana'); await p.fill('#solTiny', 'Llamar a mi hermana'); await next(); await p.fill('#o-q', 'Un colchón'); await next(); await p.fill('#o-q', 'Hablar francés'); await p.fill('#o-w', 'Mi porqué'); await next();

  // Nada sale sin pulsar, y dice qué se envía. Un fallo no bloquea ni borra
  await p.waitForSelector('#af-go'); assert.match(await p.innerText('#of'), /Usar mi cuenta de Claude/); assert.match(await p.innerText('#of'), /nacimiento no/); await shot('1-permiso'); assert.equal(log().length, 0); assert.equal(await p.evaluate(() => who()), 'no');
  fs.writeFileSync(d + '/falla', ''); await p.click('#af-go'); await p.waitForSelector('#of .err:has-text("seguir sin IA")'); fs.unlinkSync(d + '/falla');
  fs.writeFileSync(d + '/lento', ''); await p.click('#af-go'); await p.click('#af-stop'); fs.unlinkSync(d + '/lento'); await p.waitForSelector('#af-go'); await p.waitForTimeout(400); assert.equal(await p.locator('#of .err:not(:empty)').count(), 0);
  await p.click('#af-go'); await p.waitForSelector('text=¿Qué verías al llegar, <b>nada más</b> abrir la puerta?'); assert.equal(await p.locator('[data-afr]').count(), 2); await shot('2-preguntas');
  assert.equal(q(-1).entrevista, 'preguntas'); assert(!/1990|Géminis|Ana"/.test(log().at(-1).q)); assert(!log().at(-1).a.includes('--mcp-config'), 'sin herramientas');
  // Volver atrás conserva lo escrito; cambiar una meta obliga a preguntar de nuevo
  await p.fill('[data-afr="0"]', 'Una casa blanca'); await p.click('#o-back'); await p.click('#af-go'); assert.equal(await p.inputValue('[data-afr="0"]'), 'Una casa blanca'); const n = log().length;
  await next(); await p.waitForSelector('#afp'); assert.equal(log().length, n + 1); assert.deepEqual(q(-1).respuestas.map(r => [r.meta, r.respuesta]), [['viajes', 'Una casa blanca']]); assert.equal(await p.locator('.afp').count(), 3); assert.equal(await p.locator('[data-afs]').count(), 2, 'el ahorro no lleva pasos');
  await p.click('#o-back'); await next(); await p.waitForSelector('#afp'); assert.equal(log().length, n + 1, 'no repite la llamada si nada cambia');
  await p.fill('[data-afx="0"]', 'Desayuno en una casa blanca'); await p.fill('[data-afs="0"]', 'Elegir fechas\n\n Reservar la casa '); assert.equal(await p.locator('[data-aft="0"]').count(), 0, 'no toca el primer paso escrito'); assert.equal(await p.inputValue('[data-aft="1"]'), 'Mirar 15 minutos ahorro'); await p.fill('[data-aft="1"]', 'Abrir una hucha'); assert.equal(await p.locator('#o-skip').count(), 0); await p.uncheck('[data-afo="2"]'); await shot('3-propuesta'); await size(p, 644, 771); await p.waitForTimeout(200); assert(await p.evaluate(() => $('onb').scrollWidth <= $('onb').clientWidth + 1)); await shot('4-estrecho'); await size(p, 1424, 861);
  await next(); await p.click('[data-top=viajes]'); await p.click('#o-back'); await p.waitForSelector('#afp'); assert.equal(await p.inputValue('[data-afx="0"]'), 'Desayuno en una casa blanca'); await next(); await next(); await next(); await p.check('#o-fotos'); await next();

  // Se crea lo revisado; lo desmarcado queda como se escribió. La IA elige entre las candidatas y el número inventado se ignora
  await p.waitForSelector('text=He puesto 3 fotos reales'); const g = await p.evaluate(() => S.goals.map(g => ({ n: g.n, x: g.x, s: g.s.map(s => s[0]), tiny: g.tiny, q: g.q, foto: g.pc.id })));
  assert.deepEqual([g[0].x, g[0].s, g[0].tiny], ['Desayuno en una casa blanca', ['Llamar a mi hermana', 'Elegir fechas', 'Reservar la casa'], 'Llamar a mi hermana']); assert.match(g[1].x, /<i>de verdad<\/i>/); assert.equal(g[1].tiny, 'Abrir una hucha'); assert.equal(g[2].x, 'Mi porqué'); assert.equal(g[2].s[0], 'Elegir el curso o el libro');
  assert.equal(asked[0], 'afinada viajes'); assert(g.every(x => /-9$/.test(x.foto)), JSON.stringify(g.map(x => x.foto))); assert(!log().some(l => l.q.includes('127.0.0.1'))); assert.equal(q(-1).metas.find(m => m.meta === 'Una semana en Cádiz').foto_ideal, 'Escena de viajes'); assert.equal(await p.evaluate(() => JSON.stringify(S).includes('Una casa blanca')), false, 'las respuestas no se guardan');

  // Si a la IA no le convence ninguna, se queda la ilustración. Buscar con palabras propias
  await p.evaluate(async () => { openBot(false); S.goals.push({ id: 'z', n: 'Ninguna sirve', x: '', a: 'casa', k: 'pasos', s: [], m: Array(12).fill(''), c: 0, f: '', w: 2, h: 1 }); await fillPhotos([S.goals.at(-1)]); }); assert.equal(await p.evaluate(() => S.goals.at(-1).p || ''), '');
  await p.evaluate(() => { openBot(false); openPhotos(S.goals[0]); }); await p.waitForSelector('[data-f]'); await p.fill('#fq', 'una cabaña'); await p.click('#ff .go'); await p.waitForFunction(() => $('fgrid').list?.[0]?.titulo.startsWith('plan una cabaña')); await p.click('#fclose');

  // Añadir una meta con la cuenta ya conectada, saltando las preguntas; y sin IA la página no sale
  const k = log().length; await p.evaluate(() => startOnb('mas')); await next(); await next(); await next(); await p.click('[data-pick=casa]'); await next(); await p.fill('#o-q', 'Un rincón'); await next(); assert.match(await p.innerText('#of'), /Sí, hazme las preguntas/); await next(); await p.waitForSelector('#o-from'); assert.equal(log().length, k); await p.click('#o-skip');
  await p.evaluate(() => { S.ai = 'no'; S.noai = true; startOnb('mas'); }); assert.equal(await p.evaluate(() => { A.pick = ['casa']; return pages().includes('afinar'); }), false); await a.close();
});
