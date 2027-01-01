// El mural: pegar, soltar y buscar imágenes, colocarlas con libertad, la ruta de Don Sol y «Tu signo hoy».
const { open, dir, run, out } = require('./comun'), assert = require('assert'), fs = require('fs'), path = require('path'), http = require('http');
const copias = require('../lib/copias');
run('Mural', async () => {
  const jpg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const s = http.createServer((q, r) => { if (q.url.startsWith('/v1/images/?')) { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ results: [{ id: 'a1', url: web + '/foto.png', width: 900, title: 'Montaña libre', creator: 'Autora', license: 'by', license_version: '4.0', tags: [] }] })); } r.setHeader('content-type', 'image/png'); r.end(png); });
  let png = jpg, web; await new Promise(k => s.listen(0, '127.0.0.1', k)); web = `http://127.0.0.1:${s.address().port}`;
  const d = dir(), [a, p] = await open(d, { HOME: d, PRUEBA_OPENVERSE: web, PRUEBA_WIKIMEDIA: web }), ev = (f, x) => p.evaluate(f, x), P = () => ev(() => JSON.parse(JSON.stringify(S.mural.p)));
  const shot = n => p.screenshot({ path: path.join(out, `mural-${n}.png`) });
  await p.clock.setFixedTime(new Date('2026-05-10T09:00:00'));
  await p.click('#o-skip');
  await ev(() => { S.noai = true; S.me.name = 'Ana'; S.me.mom = {}; S.goals = [['Ver la aurora', 'playa'], ['Correr 10 km', 'gym']].map(([n, a], i) => ({ id: 'g' + i, n, x: 'Porque quiero', a, k: 'pasos', s: [['Primer paso de ' + n, 0, 'p' + i], ['Otro', 0, 'q' + i]], m: Array(12).fill(''), c: 0, f: '', w: 2, h: 1, mv: now })); sizeTiles(S.goals); tick(); paint(); openBot(false); });
  png = Buffer.from((await ev(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#37a'; x.fillRect(0, 0, 900, 600); return c.toDataURL('image/png'); })).split(',')[1], 'base64');
  await p.click('#sideAV [data-route=vision]'); await p.waitForSelector('#mTab'); assert.equal(await p.locator('#mTab .mVacio').count(), 1); assert(await ev(() => $('grid').hidden));

  // Qué es un vision board: la explicación completa, con sus siete apartados
  assert.match(await p.innerText('.mCab'), /Paso 1 de 14\s*Qué es un vision board/); await p.click('[data-mu=que]'); assert.equal(await p.locator('#queEs h3').count(), 6); assert.match(await p.innerText('#queEs'), /No atrae las cosas por sí solo/); await p.click('#queEs [data-mu=cierra]'); assert.equal(await p.locator('.mPuntos .ok').count(), 1);
  // Las metas que ya tenía llegan a su zona, una sola vez
  await p.click('.mNav [data-mpaso="1"]'); await p.click('.mGuia [data-mu=metas]'); let l = await P(); assert.deepEqual(l.map(x => [x.m, x.a]), [['g0', 'playa'], ['g1', 'gym']]); assert.deepEqual(await ev(() => S.mural.p.map(Mural.zonaDe)), [8, 4]); await p.click('.mMas [data-mu=metas]'); assert.equal((await P()).length, 2); assert.match(await p.innerText('#mAviso'), /ya en el mural/);

  // La ruta: cada zona dice qué imagen, dónde va y por qué; lo que se añade cae ahí
  await p.click('[data-mpaso="6"]'); assert.match(await p.innerText('.mGuia'), /Abundancia[\s\S]*Arriba a la izquierda va el viento/); assert.equal(await p.innerText('.mZonas .viva'), '✧ Abundancia');
  await p.setInputFiles('#mArchivo', { name: 'mi casa.png', mimeType: 'image/png', buffer: png }); await p.waitForFunction(() => S.mural.p.length === 3); l = await P(); assert.equal(await ev(() => Mural.zonaDe(S.mural.p[2])), 0); assert.equal(l[2].n, 'mi casa'); assert(fs.existsSync(path.join(d, 'fotos', l[2].p + '.jpg')));
  // De internet, con las palabras de la zona y el autor de la foto
  await p.click('[data-mpaso="7"]'); await p.click('[data-mu=buscaZona]'); assert.equal(await p.inputValue('#fq'), 'stage light speaker'); await p.click('#fgrid [data-f="0"]'); await p.waitForFunction(() => S.mural.p.length === 4 && !$('fotosd').open); l = await P(); assert.equal(await ev(() => Mural.zonaDe(S.mural.p[3])), 1); assert.equal(l[3].pc.a, 'Autora'); assert.match(await p.innerText('.mCred'), /Autora, CC BY 4.0/); assert.equal(await ev(() => S.goals.some(g => g.p)), false);
  await p.click('.mMas [data-mu=busca]'); assert.equal(await p.inputValue('#fq'), ''); await p.click('#fclose');
  // Copiada: con Ctrl+V y con el botón (sin tocar el portapapeles de verdad)
  const evento = (tipo, donde) => ev(async ([b, tipo, donde]) => { const t = new DataTransfer(); t.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'copiada.png', { type: 'image/png' })); const r = $('mTab').getBoundingClientRect(), o = { bubbles: true, cancelable: true }; (donde ? $('mTab') : document.body).dispatchEvent(tipo === 'paste' ? new ClipboardEvent('paste', { ...o, clipboardData: t }) : new DragEvent('drop', { ...o, dataTransfer: t, clientX: r.left + r.width * donde[0], clientY: r.top + r.height * donde[1] })); }, [png.toString('base64'), tipo, donde]);
  await evento('paste'); await p.waitForFunction(() => S.mural.p.length === 5);
  await a.evaluate(({ clipboard, nativeImage }, u) => { clipboard.readImage = () => u ? nativeImage.createFromDataURL(u) : nativeImage.createEmpty(); }, ''); await p.click('.mMas [data-mu=pega]'); await p.waitForFunction(() => /No hay ninguna imagen copiada/.test($('mAviso').textContent));
  await a.evaluate(({ clipboard, nativeImage }, u) => { clipboard.readImage = () => nativeImage.createFromDataURL(u); }, 'data:image/png;base64,' + png.toString('base64')); await p.click('.mMas [data-mu=pega]'); await p.waitForFunction(() => S.mural.p.length === 6);
  // Arrastrada desde una carpeta: cae donde se suelta
  await evento('drop', [.8, .55]); await p.waitForFunction(() => S.mural.p.length === 7); l = await P(); assert(Math.abs(l[6].l - 80) < 1 && Math.abs(l[6].t - 55) < 1);

  // Libertad: mover, agrandar y girar con el ratón, y deshacerlo
  const id = l[6].id, box = q => p.locator(q).boundingBox(), saca = async (q, dx, dy) => { const b = await box(q); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + dx / 2, b.y + b.height / 2 + dy / 2, { steps: 3 }); await p.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 3 }); await p.mouse.up(); }, una = async () => (await P()).find(x => x.id === id);
  await p.locator('#mTab').scrollIntoViewIfNeeded(); const t = await box('#mTab'), q = `[data-mp="${id}"]`, antes = await una(); await saca(q, -t.width * .3, t.height * .1); let x = await una(); assert(Math.abs(x.l - antes.l + 30) < 1 && Math.abs(x.t - antes.t - 10) < 1, JSON.stringify([antes, x]));
  await saca(q + ' .mTam', 50, 40); assert((await una()).w > antes.w * 1.2); const r0 = (await una()).r; await saca(q + ' .mGira', 40, 50); assert.notEqual((await una()).r, r0);
  await p.click('#mDeshace'); assert.equal((await una()).r, r0); await p.click('#mDeshace'); assert.equal((await una()).w, antes.w); await p.keyboard.press('Control+z'); assert.equal((await una()).l, antes.l);
  // Con el teclado: flechas, tamaño, capas y borrar con vuelta atrás
  await p.focus(q); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Shift+ArrowUp'); x = await una(); assert(Math.abs(x.l - antes.l + 1) < .02 && Math.abs(x.t - antes.t + 5) < .02); await p.keyboard.press('+'); assert((await una()).w > antes.w); assert(await ev(id => document.activeElement.dataset.mp === id, id));
  await p.click('[data-mu=fondo]'); assert.equal((await P())[0].id, id); await p.click('[data-mu=frente]'); assert.equal((await P()).at(-1).id, id); await p.selectOption('#mEstilo', 'polaroid'); assert.equal((await una()).e, 'polaroid');
  await p.focus(q); await p.keyboard.press('Delete'); assert.equal(await una(), undefined); await p.click('#mDeshace'); assert((await una()));

  // Palabras, sin que el texto se ejecute como HTML
  await p.click('.mMas [data-mu=palabras]'); await p.fill('#mTexto', 'Cuido <b>mi</b> cuerpo'); assert.equal(await p.innerText('#mTab .mx b'), 'Cuido <b>mi</b> cuerpo'); await p.click('[data-mpaso="0"]'); assert.equal(await p.innerText('#mTab .mx b'), 'Cuido <b>mi</b> cuerpo');
  // Planificación: la imagen se une a una meta y su paso va a la agenda; constancia: dos minutos cada mañana
  await p.focus(q); await p.selectOption('#mMeta', 'g1'); assert.equal((await una()).m, 'g1'); assert.match(await p.innerText('.mSig'), /Primer paso de Correr/);
  await p.click('[data-mpaso="12"]'); await p.click('[data-muhoy=g1]'); assert.deepEqual(await ev(() => S.tasks.map(t => [t.x, t.m, t.p, t.duration])), [['Primer paso de Correr 10 km', 'g1', 'p1', 15]]); assert.match(await p.innerText('.mGuia'), /Ya está en tu día/);
  await p.click('[data-mpaso="13"]'); await p.click('[data-mu=rutina]'); assert.deepEqual(await ev(() => S.tasks.filter(t => t.mu).map(t => [t.r, t.d])), [['d', '2026-05-10']]); assert.equal(await p.locator('[data-mu=rutina]').count(), 0); await shot('lleno');
  await p.click('.mPie [data-mu=grande]'); assert.equal(await p.locator('#mGrande .mp').count(), 8); assert.equal(await p.locator('#mGrande [data-mp]').count(), 0); await shot('grande'); await p.click('#mGrande [data-mu=cierra]');
  await p.selectOption('#mFondo', 'noche'); await p.click('[data-tablero=metas]'); await p.waitForSelector('#solHome'); assert(await p.isVisible('#board')); await p.click('[data-tablero=mural]'); assert.equal(await p.locator('#mTab.f-noche .mp').count(), 8);

  // Don Sol da ideas para la zona aunque no haya IA
  await ev(() => { S.sol = { signo: 'Leo' }; }); await p.click('[data-mpaso="10"]'); assert.match(await p.innerText('#mDice'), /Eres Leo, signo de fuego/); await p.click('[data-mu=ideas]'); await p.waitForFunction(() => $('maestro').open && S.sol.charla?.at(-1)?.q === 'sol' && S.sol.charla.at(-2)?.q === 'yo'); assert.match(await ev(() => S.sol.charla.at(-1).x), /Abajo a la derecha va el cielo/);
  await ev(async () => { await hablaConSol(tr('¿Cómo puedo sentirme hoy?')); }); assert.match(await ev(() => S.sol.charla.at(-1).x), /Puede que/); await p.click('[data-ms=cerrar]');

  // Tu signo hoy: qué, por qué, señal, y la persona dice si se parece
  await ev(() => { S.sol.acierta = { [NEXT(-1)]: 2, [NEXT(-2)]: 0, [NEXT(-50)]: 2 }; }); await p.click('.rTitle [data-si=abre]'); await p.waitForSelector('.siPar'); const texto = await p.innerText('#signoD'); for (const k of [/Cómo podrías sentirte/, /Por qué/, /La Luna está en/, /Una señal para hoy/, /Qué hacer con esa energía/, /sin base científica/]) assert.match(texto, k);
  await p.click('[data-sipar="2"]'); assert.equal(await ev(() => S.sol.acierta[now]), 2); assert.match(await p.innerText('.siPar'), /2 de 3 veces/); await shot('signo'); await p.click('[data-si=cierra]');
  const todas = await ev(async () => { const r = [], base = await cieloAhora(), antes = S.sol.signo; for (const s of SIGNOS) for (const luna of SIGNOS) { S.sol.signo = s; const c = JSON.parse(JSON.stringify(base)); pos(c, 'Luna').s = luna; const x = lecturaSigno(c); r.push([...x.siente, ...x.porque, x.signal, ...x.haz].every(t => typeof t === 'string' && t.length > 15 && !/undefined|null|NaN/.test(t))); } S.sol.signo = antes; return r; }); assert.equal(todas.length, 144); assert(todas.every(Boolean));

  // Las copias llevan las fotos del mural, y una copia manipulada no entra
  await ev(() => save(true)); const file = path.join(d, 'agenda.json'), copia = JSON.parse(copias.empaquetar(file, path.join(d, 'fotos'))), mias = (await P()).map(x => x.p).filter(Boolean); assert.equal(mias.length, 5); assert(mias.every(x => copia.fotos[x])); assert.throws(() => copias.valid({ ...copia.datos, mural: { p: [{ id: 'a"><img', p: 'x' }] } })); assert.throws(() => copias.valid({ ...copia.datos, mural: { p: [{ id: 'a', p: '../x' }] } }));
  // Al volver a abrir sigue igual, también en una ventana estrecha
  const todo = await P(); await p.reload(); await p.waitForFunction(() => typeof S === 'object' && S && S.mural); await ev(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); openBot(false); Ruta.visit('vision'); }); assert.deepEqual(await P(), todo); assert.equal(await p.locator('#mTab img').count(), 5); assert.equal(await p.locator('#mTab small').count(), 0);
  await p.setViewportSize({ width: 430, height: 800 }); await p.waitForTimeout(300); assert(await ev(() => document.documentElement.scrollWidth <= innerWidth + 1)); await shot('estrecho'); await a.close(); s.close();
});
