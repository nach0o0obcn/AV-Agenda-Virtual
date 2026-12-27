// Inicio por fases con IA y Google, y el plan del año: reparto mensual, avance enlazado y cambio de mes.
const { open, dir, run, out } = require('./comun'), assert = require('assert'), fs = require('fs'), path = require('path');
run('Plan del año', async () => {
  const d = dir(), env = { HOME: d, PRUEBA_CUENTA: path.join(__dirname, 'claude-falso.js'), PRUEBA_CODEX: path.join(__dirname, 'codex-falso.js') }; let [a, p] = await open(d, env); const next = () => p.click('#of .go:not([type])');
  await p.waitForFunction(() => conf.cuentas?.cuenta.on); await next(); await p.fill('#o-name', 'Ana'); await next(); await next(); await next();
  await p.click('[data-oia=cuenta]'); await p.waitForSelector('text=Conectado con'); await next();
  await p.fill('#o-r', 'He visto Islandia, tengo un colchón y corro.'); for (let i = 0; i < 6; i++) await next(); await p.waitForSelector('text=Qué verías al llegar'); await next(); await next(); await p.waitForSelector('#o-prop'); await p.uncheck('#o-fotos'); await next(); await p.waitForSelector('[data-ob]'); await a.close();
  // Se cerró a medias: no se pierde nada y sigue donde estaba
  [a, p] = await open(d, env); assert.equal(await p.locator('[data-ob]').count(), 3); await next(); await next(); await next(); await p.waitForSelector('text=Un año a tu medida.');
  assert.equal(await p.inputValue('.yr >> nth=0 >> input >> nth=0'), 'Etapa 1 de Ver Islandia'); await p.screenshot({ path: out + '/y1.png' });
  const f = await p.evaluate(() => { const g = S.goals.find(g => g.k === 'euros'), m = planMonths(g); return [ofGoal(g, m[0])[0], ofGoal(g, m.at(-1))[3].n, m.length, S.month['1999-01']]; }); assert.equal(f[1], 1200); assert.equal(f[2], 12); assert(!f[3]);
  await p.fill('.yr >> nth=0 >> input >> nth=1', 'Reservar el vuelo'); await next(); await p.waitForSelector('text=Ver mi plan del año'); assert.equal(await p.evaluate(() => S.paso), undefined);
  // El mismo paso avanza en la meta y en el mes, en los dos sentidos
  let r = await p.evaluate(() => { const g = S.goals[0], m = planMonths(g), o = ofGoal(g, m[1]), s = g.s.find(s => s[2] === o[3].p); setStep(g, s, true); const x = [s[0], o[1]]; const q = ofGoal(g, m[0]); setObj(q, true); return [...x, g.s.filter(s => s[1]).length]; }); assert.deepEqual(r, ['Reservar el vuelo', 1, 2]);
  r = await p.evaluate(() => { const g = S.goals.find(g => g.k === 'euros'), m = planMonths(g); setObj(ofGoal(g, m[1]), true); syncYear(g); const x = [g.c, ofGoal(g, m[0])[1], ofGoal(g, m[2])[1]], h = S.goals.find(g => g.k === 'meses'); h.m[0] = h.t; syncYear(h); return [...x, ofGoal(h, '2027-01')[1], ofGoal(h, '2027-02')[1]]; }); assert.deepEqual(r, [200, 1, 0, 1, 0]);
  // Herramientas de Volta
  await p.evaluate(() => { S.me.auto = 'todo'; }); await p.evaluate(() => act('planificar_mes', { id: S.goals[0].id, mes: '2027-05', objetivo: 'Comprar botas' })); assert.equal(await p.evaluate(() => ofGoal(S.goals[0], '2027-05')[0]), 'Comprar botas');
  assert.match(await p.evaluate(() => act('planificar_mes', { id: S.goals.find(g => g.k === 'euros').id, mes: '2027-05', objetivo: 'x' }).catch(e => e.message)), /se calcula/); assert.match(await p.evaluate(() => act('planificar_mes', { id: S.goals[0].id, mes: '2020-05', objetivo: 'x' }).catch(e => e.message)), /mes debe/);
  assert.equal((await p.evaluate(() => act('ver_plan_anual', {}))).length, 3); await p.evaluate(() => undoEntry(S.reg.at(-1))); assert.notEqual(await p.evaluate(() => ofGoal(S.goals[0], '2027-05')[0]), 'Comprar botas');
  await p.evaluate(() => talk('Hola')); assert.match(fs.readFileSync(d + '/claude-falso.log', 'utf8').trim().split('\n').at(-1), /Metas del año: Ver Islandia/);
  // Pantallas
  await p.click('#botclose'); await p.click('[data-per=year]'); assert.equal(await p.locator('.yg').count(), 3); assert.equal(await p.locator('#gf').isVisible(), false); await p.waitForTimeout(1100); await p.screenshot({ path: out + '/y2.png' }); await p.click('#yearb'); await p.waitForSelector('#yeard .yr'); await p.screenshot({ path: out + '/y3.png' }); await p.click('#yclose');
  // Cambio de mes: resumen del anterior y arrastre de lo pendiente
  await p.evaluate(() => { const o = back('month', 1); S.month[o] = [['Pendiente viejo', 0, 0], ['Hecho viejo', 1, 0]]; S.sec.mes = o; openMonth(); }); await p.waitForSelector('text=cumpliste 1 de 2'); await p.click('text=Traer lo que quedó pendiente'); assert(await p.evaluate(() => S.month[thisMonth()].some(o => o[0] === 'Pendiente viejo')));
  // Borrar una meta quita su plan pendiente; quien venía de una versión anterior recibe un plan
  await p.evaluate(() => { const g = S.goals[0]; dropPlan(g); }); assert.equal(await p.evaluate(() => Object.values(S.month).flat().filter(o => o[3]?.pl && o[3].m === S.goals[0].id && !o[1]).length), 0);
  await p.evaluate(() => { S.month = {}; delete S.plan; offerYear(); }); assert.equal(await p.evaluate(() => S.goals.every(hasPlan) && S.plan), true)
  // Repetir las preguntas se puede deshacer
  await p.evaluate(() => { startOnb(); }); for (let i = 0; i < 4; i++) await next(); assert.match(await p.inputValue('#o-r'), /Islandia/); for (let i = 0; i < 6; i++) await next(); await p.waitForSelector('text=Qué verías al llegar'); await next(); await next(); await p.waitForSelector('#o-prop'); await p.click('[data-px="2"]'); await p.click('[data-px="1"]'); await p.uncheck('#o-fotos'); await next(); await p.waitForSelector('[data-ob]'); assert.equal(await p.evaluate(() => S.goals.length), 1); await p.click('#o-skip'); await p.click('#undo'); await p.waitForFunction(() => S.goals.length === 3); await a.close();
});
