// Mi día: propuesta por horas con citas, tareas, atrasos, correo y metas; ajustes, aprobar, deshacer y apertura de la mañana.
const { open, dir, run, out, size } = require('./comun'), assert = require('assert/strict');
run('Mi día', async () => {
  const d = dir(); let [a, p] = await open(d); const ev = (f, x) => p.evaluate(f, x), shot = n => p.screenshot({ path: `${out}/dia-${n}.png` }); await p.click('#o-skip'); await p.clock.setFixedTime(new Date('2028-03-15T08:20:00')); // un miércoles
  await ev(() => { tick(); S.noai = true; S.me.name = 'Ana <b>'; S.me.mom = {}; S.me.from = '09:00'; S.me.to = '19:00'; const g = (id, n, s, o) => ({ id, n, x: '', a: 'gym', k: 'pasos', s, m: Array(12).fill(''), c: 0, f: '', w: 2, h: 1, mv: now, ...o });
    S.goals = [g('g1', 'Correr', [['Zapatillas', 0, 'a1']]), g('g2', 'Casa', [['Mirar pisos', 0, 'b1']], { mv: NEXT(-20) }), g('g3', 'Libro', [['Escribir', 0, 'c1']]), g('g4', 'Ya puesta', [['Llamar', 0, 'd1']])];
    events = [{ a: 'x', id: 'e1', x: 'Dentista', d: now, e: now, h: '10:00', min: 60 }, { a: 'x', id: 'e2', x: 'Festivo', d: now, e: now, h: '', all: true }]; accounts = [];
    addTask('Informe', now).duration = 90; addTask('Comida', now, '14:00').duration = 60; addTask('Vieja', NEXT(-3)); addTask('Llamar', NEXT(2), '10:00', 0, '', '', { m: 'g4', p: 'd1' }); S.day[now] = [['Leer', 0]];
    suggest({ x: 'Pagar <i>recibo</i>', d: '', h: '', why: 'Banco', c: 'm1' }); suggest({ x: 'Entrega', d: now, h: '17:30', why: 'Tienda', c: 'm2' }); suggest({ x: 'Otro día', d: NEXT(4), h: '', why: 'Tienda', c: 'm3' }); openBot(false); paint(); });
  const filas = () => ev(() => propuesta().filas.map(f => `${hm(f.at)} ${f.x}${f.pon ? '' : ' *'}`)), fuera = () => ev(() => propuesta().fuera.map(f => f.x));

  // Cada cosa en su hueco, sin pisar lo que ya tiene hora, y sin cambiar nada todavía
  const antes = await ev(() => JSON.stringify([S.tasks, S.sec.sug, S.goals])); await p.click('#diago');
  assert.deepEqual(await filas(), ['09:00 Leer', '10:00 Dentista *', '11:00 Informe', '12:45 Vieja', '14:00 Comida *', '15:00 Pagar <i>recibo</i>', '15:45 Mirar pisos', '16:45 Zapatillas', '17:30 Entrega']); assert.deepEqual(await fuera(), []);
  assert.match(await p.innerText('#diab'), /Ana <b>[^]*Todo el día Festivo[^]*Pagar <i>recibo<\/i>[^]*Lleva 20 días sin avanzar/); assert.doesNotMatch(await p.innerText('#diab'), /Escribir|Otro día/); assert.equal(await ev(() => JSON.stringify([S.tasks, S.sec.sug, S.goals])), antes); await shot('propuesta');
  assert(await ev(() => { const p = propuesta(); return p.filas.every(f => !f.choca); }));

  // La persona manda: quitar, alargar y fijar una hora recoloca el resto
  const fila = x => p.locator('.df', { hasText: x }); await fila('Zapatillas').locator('[data-dc]').click(); assert.deepEqual(await fuera(), ['Zapatillas']); await fila('Zapatillas').locator('[data-dc]').click(); assert.deepEqual(await fuera(), []);
  await fila('Leer').locator('select').selectOption('60'); assert.equal((await filas())[0], '09:00 Leer'); await fila('Informe').locator('[type=time]').fill('09:00'); assert.deepEqual((await filas()).slice(0, 3), ['09:00 Informe', '10:00 Dentista *', '11:00 Leer']); assert.match(await fila('Dentista').innerText(), /Coincide con «Informe»/);
  await fila('Informe').locator('[type=time]').fill('07:00'); assert.match(await p.innerText('#diamsg'), /ya ha pasado/); await p.click('#diare'); assert.equal((await filas())[2], '11:00 Informe');
  await p.locator('[data-db]').check(); assert.deepEqual(await ev(() => { const p = propuesta(); return [p.fuera.filter(f => f.k === 'meta').length, p.filas.filter(f => f.pon).length]; }), [1, 5]); await p.locator('[data-db]').uncheck();
  assert.deepEqual(await ev(() => { S.me.yo.rinde = 'tarde'; const t = propuesta().filas.filter(f => f.k === 'meta').map(f => f.at >= 900); S.me.yo.rinde = 'mañana'; const m = propuesta().filas.find(f => f.pon).k; S.me.yo.rinde = ''; return [t, m]; }), [[true, true], 'meta']);

  // Día lleno: lo de hoy primero, el resto espera con su motivo
  await ev(() => { S.me.to = '13:00'; paint(); }); assert.deepEqual([await filas(), await fuera()], [['09:00 Leer', '10:00 Dentista *', '11:00 Informe', '14:00 Comida *', '17:30 Entrega'].filter(x => !/Entrega/.test(x)), ['Vieja', 'Pagar <i>recibo</i>', 'Entrega', 'Mirar pisos', 'Zapatillas']]); await shot('lleno'); await ev(() => { S.me.to = '19:00'; paint(); });

  // Si algo cambia mientras se mira, no se aprueba a ciegas
  await ev(() => { events.push({ a: 'x', id: 'e3', x: 'Reunión', d: now, e: now, h: '09:00', min: 45 }); }); await p.click('#diaok'); assert.match(await p.innerText('#diamsg'), /Ha cambiado algo/); assert.equal(await ev(() => JSON.stringify([S.tasks, S.sec.sug, S.goals])), antes);
  assert.deepEqual(await fuera(), ['Zapatillas']); await fila('Zapatillas').locator('[data-dc]').click(); assert.deepEqual(await fuera(), []); // con menos tiempo libre, la segunda meta espera hasta que la persona la pide
  await p.click('#diaok'); assert.equal(await ev(() => $('dia').open), false); assert.match(await p.innerText('#toast'), /Tu día está listo/);
  const queda = await ev(() => on(now).map(t => [t.h, t.x, t.from || '', t.m || ''])); assert.deepEqual(queda.map(t => t[1]).sort(), ['Comida', 'Entrega', 'Informe', 'Leer', 'Mirar pisos', 'Pagar <i>recibo</i>', 'Vieja', 'Zapatillas']); assert(queda.every(t => t[0])); assert.deepEqual(queda.find(t => t[1] === 'Mirar pisos').slice(2), ['', 'g2']);
  assert.deepEqual(await ev(() => [S.sec.sug.map(s => s.x), overdue().length, S.tasks.length]), [['Otro día'], 0, 9]);
  // El objetivo del día queda unido a su tarea, y la tarea a su meta
  assert.deepEqual(await ev(() => { setDone(on(now).find(t => t.x === 'Leer'), now, true); setDone(on(now).find(t => t.x === 'Zapatillas'), now, true); const r = [goalsOf('day')[0][1], S.goals[0].s[0][1]]; setDone(on(now).find(t => t.x === 'Leer'), now, false); setDone(on(now).find(t => t.x === 'Zapatillas'), now, false); return r; }), [1, 1]);
  // Deshacer desde el registro devuelve también lo del correo
  await ev(() => { const g = S.goals.find(g => g.id === 'g1'); g.mv = now; return undoEntry(S.reg.at(-1)); }); assert.deepEqual(await ev(() => [S.sec.sug.map(s => s.x).sort(), overdue().map(t => t.x), S.tasks.length, goalsOf('day')[0].length]), [['Entrega', 'Otro día', 'Pagar <i>recibo</i>'], ['Vieja'], 4, 2]);
  await p.click('#diago'); await p.click('#diaok'); await p.click('#undo'); assert.deepEqual(await ev(() => [S.sec.sug.length, overdue().length, S.tasks.length]), [3, 1, 4]);

  // Una tarea que se repite solo cambia hoy
  assert.deepEqual(await ev(() => { S.tasks = []; S.sec.sug = []; S.goals = []; S.day = {}; const t = addTask('Regar', now, '', 0, 'd'); abreDia(); apruebaDia(); return [on(now).map(t => [t.x, !!t.h]), on(NEXT(1)).map(t => t.h), t.skip]; }), [[['Regar', true]], [''], ['2028-03-15']]);
  // Volta y el teléfono: en el ordenador se abre la pantalla; en el iPhone se contesta en la conversación
  await ev(() => { $('dia').close(); addTask('Cartas', now); local('organiza mi día'); }); assert(await ev(() => $('dia').open)); await ev(() => { $('dia').close(); MOVIL.hablar({ t: 'organiza mi día' }); }); assert.deepEqual(await ev(() => [$('dia').open, /Te propongo este orden/.test($('log').lastChild.innerText)]), [false, true]);

  // Noche y ventana estrecha
  await ev(() => { S.ruta.mode = 'night'; Ruta.render(); suggest({ x: 'Renovar el seguro del coche antes de que acabe el plazo', d: '', h: '', why: 'Seguros', c: 'm9' }); abreDia(); }); await shot('noche'); await size(p, 480, 760); await p.waitForTimeout(200); assert(await ev(() => $('dia').scrollWidth <= $('dia').clientWidth + 1)); await shot('estrecho'); await p.click('#dianow');

  // Por la mañana se abre solo, una vez al día, y se puede apagar
  const solo = async (mom, visto) => { await ev(([m, v]) => { S.me.mom = { d: m }; S.me.from = '00:00'; S.me.to = '23:59'; S.sec.dia = v; const k = key(new Date(Date.now())); S.tasks = [k, '2031-01-01'].map(d => ({ id: uid(), x: 'Cartas', d, h: '', c: 0, r: 'd', done: [], skip: [] })); save(true); }, [mom, visto]); await a.close(); [a, p] = await open(d, { VER_DIA: '1' }); return p.evaluate(() => [$('dia').open, S.sec.dia === now]); };
  await p.clock.setFixedTime(new Date()); const tarde = new Date().getHours() === 22 && new Date().getMinutes() > 50 || new Date().getHours() === 23; // a esas horas ya no se propone nada
  if (!tarde) { assert.deepEqual(await solo(true, ''), [true, true]); await p.click('#diaclose'); await ev(() => moments()); assert.equal(await ev(() => $('dia').open), false);
    // Un aviso de Volta que ya está a la vista no se tapa: el panel sigue abierto y «Mi día» no sale encima
    assert.deepEqual(await ev(() => { S.sec.dia = ''; openBot(true); say('Aviso importante'); greet(false); return [$('dia').open, $('bubble').hidden]; }), [false, false]); assert.deepEqual(await ev(() => { openBot(false); greet(false); return [$('dia').open, $('bubble').hidden]; }), [true, true]); } assert.equal((await solo(false, ''))[0], false);
  await a.close();
});
