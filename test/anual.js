// Plan del año: reparto por meses en cualquier año, trimestres de «Mi ruta», cierre mensual, plan traído de Agenda 2027 e IA.
const { open, dir, run, out, size } = require('./comun'), assert = require('assert/strict'), fs = require('fs'), path = require('path');
run('Plan del año', async () => {
  const d = dir(), env = { HOME: d, PRUEBA_CUENTA: path.join(__dirname, 'claude-falso.js'), PRUEBA_CODEX: path.join(__dirname, 'codex-falso.js') }; let [a, p] = await open(d, env);
  const ev = (f, x) => p.evaluate(f, x), shot = async n => { await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, `anual-${n}.png`), fullPage: true }); };
  const plan = (id, y) => ev(([id, y]) => Object.fromEntries(plannedIn(goal(id), y).map(k => [k, ofGoal(goal(id), k)[0]])), [id, y]), row = (id, ym) => `[data-yid="${id}"][data-ym="${ym}"]`, tick = (id, ym) => `[data-yid="${id}"][data-yk="${ym}"]`;
  await p.click('#o-skip'); await p.clock.setFixedTime(new Date('2028-02-10T09:30:00'));
  await ev(() => { tick(); openBot(false); S.noai = true; S.me.name = 'Ana'; S.me.mom = {}; const g = (id, n, k, x) => ({ id, n, x: '', a: 'playa', k, s: [], m: Array(12).fill(''), c: 0, mv: now, w: 2, h: 1, ...x });
    S.goals = [g('viaje', 'Viajar', 'pasos', { s: [['Elegir fechas', 0, 'p1'], ['Reservar vuelo', 0, 'p2'], ['Hacer la maleta', 0, 'p3']] }), g('ahorro', 'Colchón', 'euros', { t: 1200, u: '€', c: 100 }), g('correr', 'Correr', 'meses', { t: 12, u: 'sesiones' })]; paint(); Ruta.visit('goals'); });

  // Reparto sin IA en 2028, desde este mes y con cifras calculadas
  assert.equal(await p.locator('#ythink').count(), 0); await p.click('#yall'); let r = await plan('ahorro', '2028'); assert.deepEqual([Object.keys(r).length, r['2028-02'], r['2028-12']], [11, 'Llegar a 200 €', 'Llegar a 1.200 €']);
  assert.equal((await plan('viaje', '2028'))['2028-12'], 'Hacer la maleta'); assert.equal((await plan('correr', '2028'))['2028-02'], '12 sesiones este mes'); await p.click('#undo'); assert.deepEqual(await ev(() => S.month), {}); await p.click('#yall');
  // Año siguiente: continúa donde acaba este; fecha límite respetada
  r = await ev(() => { const g = goal('ahorro'); g.f = '2029-03-31'; rulePlan(g, 2028); rulePlan(g, 2029); return [ofGoal(g, '2028-12')[3].n, ofGoal(g, '2029-01')[3].n, ofGoal(g, '2029-03')[3].n, plannedIn(g, '2029').length, planMonths(g, 2030).length]; }); assert.deepEqual(r, [964, 1043, 1200, 3, 0]);
  await ev(() => { const g = goal('ahorro'); g.f = ''; dropPlan(g, '2029'); rulePlan(g, 2028); drawPlan(); });

  // Hito enlazado: se cumple con los tres meses, sin marcarlo aparte, y sigue lo que pasa en las demás pantallas
  await ev(() => { const g = goal('viaje'); dropPlan(g); setPlan(g, '2028-02', 'Elegir fechas'); setPlan(g, '2028-03', 'reservar vuelo'); setPlan(g, '2028-04', 'Mirar hoteles'); save(); drawPlan(); });
  assert.deepEqual(await ev(() => ['2028-02', '2028-03', '2028-04'].map(k => ofGoal(goal('viaje'), k)[3].p || null)), ['p1', 'p2', null]); // reconoce los pasos por su texto
  await p.selectOption('#link0', 'viaje'); assert.equal(await p.innerText('#hs0'), '0 de 2 objetivos'); assert(await p.isDisabled('#hit0')); await p.selectOption('#link1', '*'); await p.fill('#quarter3', 'Lo marco yo'); await p.check('#hit3'); await p.click('#roadForm .go');
  assert.equal(await p.inputValue('#quarter0'), 'reservar vuelo'); await p.check(tick('viaje', '2028-02')); assert.equal(await ev(() => goal('viaje').s[0][1]), 1); assert.equal(await p.innerText('#hs0'), '1 de 2 objetivos');
  await ev(() => { addTask('Comprar billetes', now, '10:00', 0, '', '', { m: 'viaje', p: 'p2' }); setDone(S.tasks[0], now, true); paint(); }); await p.waitForFunction(() => $('hs0').textContent === '2 de 2 objetivos'); assert(await p.isChecked('#hit0')); assert.equal(await p.innerText('#hitCount'), '2 de 4 hitos'); assert.match(await p.innerText('#goalCards'), /2 de 3 pasos/); assert.match(await p.innerText('#nowPlan'), /Elegir fechas ✓/); await shot('metas');
  await p.click('[data-per=month]'); assert.match(await p.innerText('#goals'), /Elegir fechas/); await p.click('#goals [data-g="' + await ev(() => goalsOf('month').findIndex(o => o[3].m === 'viaje')) + '"]'); await p.waitForFunction(() => $('hs0').textContent === '1 de 2 objetivos'); assert.equal(await p.isChecked(tick('viaje', '2028-02')), false);

  // Escribir un mes no pierde el foco ni el borrador de los hitos
  await p.fill('#quarter2', 'Borrador'); await p.fill(row('viaje', '2028-05'), 'Pedir vacaciones'); await p.press(row('viaje', '2028-05'), 'Tab'); await p.waitForTimeout(150); assert.equal(await ev(() => document.activeElement.dataset.yk || document.activeElement.dataset.ym), '2028-06'); assert.equal(await p.inputValue('#quarter2'), 'Borrador'); assert.equal((await plan('viaje', '2028'))['2028-05'], 'Pedir vacaciones');
  await p.fill(row('viaje', '2028-03'), 'Reservar vuelo y hotel'); await p.press(row('viaje', '2028-03'), 'Tab'); assert.equal(await ev(() => goal('viaje').s[1][0]), 'Reservar vuelo y hotel');

  // Cifras: marcar mueve la meta, desmarcar la devuelve, y la cifra marca el mes
  await p.click('[data-yg=ahorro] summary'); await p.check(tick('ahorro', '2028-04')); assert.deepEqual(await ev(() => [goal('ahorro').c, ofGoal(goal('ahorro'), '2028-02')[1], ofGoal(goal('ahorro'), '2028-05')[1]]), [400, 1, 0]); await p.uncheck(tick('ahorro', '2028-04')); assert.equal(await ev(() => goal('ahorro').c), 100);
  await p.click('[data-yg=correr] summary'); await p.check(tick('correr', '2028-02')); assert.deepEqual(await ev(() => [goal('correr').years['2028'][1], goal('correr').m[1]]), [12, '']); await p.uncheck(tick('correr', '2028-02')); assert.equal(await ev(() => goal('correr').years['2028'][1]), ''); assert(await p.isDisabled(tick('correr', '2028-03')));
  await ev(() => { S.sel = 1; drawBoard(); Ruta.visit('vision', 'metas'); $('cur').closest('details').open = true; }); await p.fill('#cur', '320'); assert.deepEqual(await ev(() => ['2028-03', '2028-04'].map(k => ofGoal(goal('ahorro'), k)[1])), [1, 0]);
  assert.equal(await ev(() => { openGoal(goal('ahorro')); $('d5').value = 2520; $('df').requestSubmit(); return ofGoal(goal('ahorro'), '2028-12')[3].n; }), 2520);

  // Cierre: lo pendiente pasa al mes siguiente, lo calculado no, y cumplirlo allí cuenta en su trimestre
  await ev(() => { S.me.mom.a = true; S.sec.mes = '2028-04'; }); await p.clock.setFixedTime(new Date('2028-05-02T09:30:00')); await ev(() => { tick(); openMonth(); }); await p.waitForSelector('text=Empieza mayo.'); await p.click('text=Cierre de abril'); assert.match(await p.innerText('.rNav strong'), /Abril/i); assert.match(await p.innerText('#monthGoals'), /Mirar hoteles/);
  await p.fill('#reset-wins', 'Sigo escribiendo'); await p.click('[data-act=bring]'); assert.equal(await p.inputValue('#reset-wins'), 'Sigo escribiendo'); assert.deepEqual(await ev(() => S.month['2028-05'].filter(o => o[3].de).map(o => [o[0], o[3].de, o[3].pl])), [['Mirar hoteles', '2028-04', 0]]); await shot('cierre');
  await ev(() => { setObj(S.month['2028-05'].find(o => o[3].de), true); paint(); }); assert.equal(await ev(() => ofGoal(goal('viaje'), '2028-04')[1]), 1); assert.equal(await ev(() => plannedIn(goal('viaje'), '2028').length), 4);
  assert.equal(await ev(() => { S.sec.mes = ''; const x = now; now = '2028-05-20'; const r = openMonth(); now = x; return r; }), false); // a mitad de mes no anuncia nada

  // Volta: ver y cambiar el plan, con permiso y deshacer
  await ev(() => { S.me.auto = 'todo'; cancelled = false; }); r = await ev(() => act('ver_plan_anual', {})); assert.equal(r.metas.length, 3); assert.equal(r.hitos['2028'].trimestres[3].cumplido, true);
  const bad = (id, mes) => ev(i => act('planificar_mes', { ...i, objetivo: 'x' }).catch(e => e.message), { id, mes }); assert.match(await bad('ahorro', '2028-08'), /se calcula/); assert.match(await bad('viaje', '2028-04'), /mes debe/); assert.match(await bad('viaje', '2030-01'), /mes debe/);
  await ev(() => act('planificar_mes', { id: 'viaje', mes: '2029-01', objetivo: 'Comprar botas' })); assert.equal((await plan('viaje', '2029'))['2029-01'], 'Comprar botas'); await ev(() => undoEntry(S.reg.at(-1))); assert.deepEqual(await plan('viaje', '2029'), {});
  await ev(() => { S.me.auto = 'poco'; act('planificar_mes', { id: 'viaje', mes: '2029-01', objetivo: 'Comprar botas' }).catch(() => { }); }); await p.waitForSelector('text=¿Pongo «Comprar botas» como objetivo de enero de 2029'); await ev(() => { [...document.querySelectorAll('#log button')].at(-1).click(); }); assert.deepEqual(await plan('viaje', '2029'), {});

  // Propuesta de la IA para el año que se está viendo
  await ev(async () => { await api.aiUse('cuenta'); S.noai = false; S.ai = 'cuenta'; await refreshConf(); openBot(false); Ruta.visit('goals'); }); await p.click('[data-act=nextYear] >> nth=0'); await p.click('#ythink'); await p.waitForSelector('text=Un año a tu medida.');
  r = await plan('viaje', '2029'); assert.equal(Object.keys(r).length, 12); assert.equal(r['2029-02'], 'Etapa 2 de Viajar'); assert(!(await ev(() => S.month['1999-01']))); assert.equal((await plan('correr', '2029'))['2029-12'], '12 sesiones este mes'); await shot('ia');
  const n = await ev(() => goal('viaje').s.length); await p.click('#ythink'); await p.waitForFunction(() => S.reg.filter(e => e.x === 'Plan de 2029').length === 2); assert.equal(await ev(() => goal('viaje').s.length), n, 'no acumula pasos al repetir'); await ev(async () => { const l = S.reg.slice(-2).reverse(); for (const e of l) await undoEntry(e); }); assert.deepEqual(await plan('viaje', '2029'), {});
  const pide = fs.readFileSync(d + '/claude-falso.log', 'utf8').trim().split('\n').map(l => JSON.parse(l).q).find(q => q.startsWith('{"anio"')); assert.equal(JSON.parse(pide).anio, '2029'); await ev(() => talk('Hola')); assert.match(JSON.parse(fs.readFileSync(d + '/claude-falso.log', 'utf8').trim().split('\n').at(-1)).q, /Objetivos de mayo: Viajar: Pedir vacaciones/);

  // Borrar una meta conserva el resultado de su hito, y se puede deshacer
  await ev(() => { openBot(false); const g = goal('viaje'); setStep(g, g.s[0], true); setStep(g, g.s[1], true); save(); openGoal(g); $('dd').click(); }); assert.deepEqual(await ev(() => [S.ruta.years['2028'].steps[0].done, S.ruta.years['2028'].steps[0].m || null]), [true, null]); await p.click('#undo'); assert.equal(await ev(() => S.ruta.years['2028'].steps[0].m), 'viaje');
  await ev(() => Ruta.visit('goals')); await size(p, 644, 771); await p.waitForTimeout(300); assert(await ev(() => document.documentElement.scrollWidth <= innerWidth + 2)); await shot('estrecho'); await size(p, 1424, 861); await ev(() => { S.ruta.mode = 'night'; Ruta.render(); }); await shot('noche');
  await ev(() => save()); await a.close(); [a, p] = await open(d, env); assert.equal(await p.evaluate(() => ofGoal(goal('viaje'), '2028-05')[0]), 'Pedir vacaciones'); await a.close();

  // El plan que viene de Agenda 2027 aparece tal cual, con lo ya anotado contado
  const o = JSON.parse(fs.readFileSync(path.join(__dirname, 'agenda-5.2.0.json'), 'utf8')).datos, e = dir(); fs.writeFileSync(path.join(e, 'agenda.json'), JSON.stringify(o)); [a, p] = await open(e); await p.clock.setFixedTime(new Date('2027-03-03T09:30:00')); await p.evaluate(() => { tick(); openBot(false); Ruta.visit('goals'); });
  assert.equal(await p.locator('#yearPlan .yRow').count(), 36); assert.equal(await p.inputValue('[data-yid=viaje][data-ym="2027-06"]'), 'Reservar vuelo'); assert(await p.isChecked('[data-yid=correr][data-yk="2027-01"]')); assert.equal(await p.isChecked('[data-yid=correr][data-yk="2027-02"]'), false);
  await p.selectOption('#link3', 'viaje'); await p.click('#roadForm .go'); assert.equal(await p.inputValue('#quarter3'), 'Hacer la maleta'); await a.close();
});
