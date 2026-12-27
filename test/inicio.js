const { open, dir, out, run } = require('./comun'), assert = require('assert'), path = require('path');
run('Preguntas y tamaños', async () => {
  const d = dir(); let [a, p] = await open(d); const next = () => p.click('#of .go:not([type])');
  assert.match(await p.innerText('.fase .on'), /estilo/); await p.click('[data-s=oceano]'); assert.equal(await p.evaluate(() => document.documentElement.dataset.skin), 'oceano'); await p.screenshot({ path: out + '/o1.png' }); await next(); await p.fill('#o-name', 'Ana'); await next(); await next(); await next(); await p.waitForSelector('#o-ia'); await next(); assert.equal(await p.locator('#o-r').count(), 0);
  await next(); assert.match(await p.innerText('#o-err'), /Elige/);
  for (const x of ['viajes', 'salud', 'negocio', 'ahorro', 'casa', 'aprender']) await p.click(`[data-pick=${x}]`); await p.screenshot({ path: out + '/o2.png' }); await next();
  await next(); assert.match(await p.innerText('#o-err'), /Escribe/); await p.fill('#o-q', 'Ver las auroras boreales en Islandia con mi hermana'); const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#o-photo')]); await fc.setFiles(path.join(__dirname, '../build/icon.png')); await p.waitForSelector('text=Foto elegida'); assert.match(await p.inputValue('#o-q'), /auroras/); await next();
  await p.fill('#o-q', 'Correr 10 km'); await p.fill('#o-n', '3'); await next();
  await p.fill('#o-q', 'Vender <b>más</b>'); await p.fill('#o-n', '3000'); await next();
  await p.fill('#o-q', 'Viajar tranquila'); await p.fill('#o-n', '2000'); await next();
  await p.fill('#o-q', 'Un rincón'); await next(); await p.fill('#o-q', 'Francés'); await next();
  await p.click('[data-top=salud]'); await next(); await p.uncheck('#o-fotos'); await next(); assert.equal(await p.locator('[data-ob]').count(), 6); await next(); await p.waitForSelector('#o-google'); await p.fill('#o-topics', 'facturas, viajes'); await next(); assert.equal(await p.evaluate(() => S.sec.topics), 'facturas\nviajes'); await next(); assert.equal(await p.locator('.yr').count(), 6); await p.screenshot({ path: out + '/oplan.png' }); await next();
  assert.equal(await p.locator('.tile').count(), 6); assert.match(await p.innerText('.tile >> nth=0'), /Correr 10 km/); assert.equal(await p.locator('.tile img').count(), 1);
  assert.match(await p.innerText('#log'), /Ana/); await p.waitForTimeout(1100); await p.screenshot({ path: out + '/o3.png' }); await p.click('#botclose'); await p.waitForTimeout(1100); await p.screenshot({ path: out + '/o4.png' });
  await p.click('#sizes'); const box = s => p.locator(s).boundingBox(), drag = async (s, x, y) => { const b = await box(s); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + x / 2, b.y + y / 2, { steps: 4 }); await p.mouse.move(b.x + b.width / 2 + x, b.y + b.height / 2 + y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400); };
  const w0 = (await box('[data-tile="1"]')).width; await drag('[data-grip="1"]', 160, 90); assert((await box('[data-tile="1"]')).width > w0 * 1.5, 'viñeta');
  await p.focus('[data-grip="0"]'); await p.keyboard.press('ArrowLeft'); assert.equal(await p.evaluate(() => S.goals[0].w), 3);
  await p.mouse.wheel(0, 200); await p.waitForTimeout(300); const s0 = await p.evaluate(() => grid.engine.nodes.find(n => n.id === 'cal').h); await drag('[gs-id=cal] .ui-resizable-se', 0, 150); assert(await p.evaluate(() => S.lay.cal[3]) > s0, 'widget');
  await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: out + '/o5.png' });
  await p.click('#sizes'); assert.deepEqual(await p.evaluate(() => S.lay.vision.slice(0, 2)), [0, 0]); const lay = await p.evaluate(() => JSON.stringify(S.lay)); await a.close();
  [a, p] = await open(d); assert.equal(await p.evaluate(() => JSON.stringify(Object.fromEntries(grid.engine.nodes.map(n => [n.id, [n.x, n.y, n.w, n.h]]).sort())) === JSON.stringify(Object.fromEntries(Object.entries(S.lay).sort()))), true); assert.equal(await p.evaluate(() => JSON.stringify(S.lay)), lay);
  for (const [w, h] of [[1000, 800], [600, 800]]) { await a.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setSize(...s), [w, h]); await p.waitForTimeout(900); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'ancho ' + w); assert.equal(await p.evaluate(() => JSON.stringify(S.lay)), lay); await p.screenshot({ path: `${out}/w${w}.png` }); }
  await a.close();
});
