// Centro de mando: estados con su motivo, decisiones, seguimiento sin IA, enlace con el plan del año y registro que se deshace.
const { open, dir, run, out, size } = require('./comun'), assert = require('assert/strict');
run('Centro de mando', async () => {
  const d = dir(); let [a, p] = await open(d); const ev = (f, x) => p.evaluate(f, x), shot = n => p.screenshot({ path: `${out}/mando-${n}.png` }); await p.click('#o-skip'); await p.clock.setFixedTime(new Date('2028-03-15T11:30:00')); // un miércoles
  await ev(() => { tick(); S.noai = true; S.me.name = 'Ana'; S.me.mom = {}; S.me.from = '00:00'; S.me.to = '23:59'; const g = (id, n, s, o) => ({ id, n, x: 'Porque sí <b>', a: 'playa', k: 'pasos', s, m: Array(12).fill(''), c: 0, f: '', w: 2, h: 1, mv: now, ...o });
    S.goals = [g('g1', 'Ver <i>Islandia</i>', [['Fechas', 1, 'a1'], ['Vuelos', 0, 'a2']], { mv: NEXT(-20) }), g('g2', 'Correr', [['Zapatillas', 0, 'b1']]), g('g3', 'Casa', [['Mirar pisos', 0, 'c1'], ['Banco', 0, 'c2']]), g('g4', 'Libro', [['Escribir', 0, 'd1']], { f: NEXT(-3) }), g('g5', 'Hecha', [['x', 1, 'e1']])];
    addTask('Mirar pisos', NEXT(1), '10:00', 0, '', '', { m: 'g3', p: 'c1' }); addTask('Vieja', NEXT(-2)); suggest({ x: 'Pagar recibo', d: '', h: '', why: 'Banco', c: 'm1' }); suggest({ x: 'Publicidad', d: '', h: '', why: 'Tienda', c: 'm2' }); openBot(false); paint(); });
  assert.deepEqual(await ev(() => S.goals.map(g => estado(g).t)), ['Parada', 'Sin fecha', 'En marcha', 'Fuera de plazo', 'Cumplida']); assert.match(await ev(() => estado(S.goals[0]).y), /20 días/);
  assert.equal(await p.innerText('#mandob .cta'), '6'); await p.click('#mandob'); assert.match(await p.innerText('#mbody'), /Ver <i>Islandia<\/i>/); assert.doesNotMatch(await p.innerText('#mbody'), /próxima versión/); await shot('decisiones');

  // Decidir desde aquí cambia la agenda, y se puede deshacer
  const b = (x, t) => p.locator('.pide article', { hasText: x }).getByRole('button', { name: t }).click();
  await b('Correr', 'Buscarle hueco'); assert.equal(await ev(() => estado(S.goals[1]).t), 'En marcha'); assert.match(await p.innerText('#mmsg'), /ya tiene hueco/); assert(await ev(() => $('mando').contains(document.activeElement)));
  await b('Pagar recibo', 'Añadir'); assert(await ev(() => S.tasks.some(t => t.x === 'Pagar recibo' && t.d === now))); await b('Publicidad', 'Descartar'); assert.equal(await ev(() => S.sec.sug.length), 0); assert.equal(await ev(() => S.tasks.some(t => t.x === 'Publicidad')), false);
  await b('atrás', 'Pasar a hoy'); assert.equal(await ev(() => overdue().length), 0); await b('Libro', 'Dar un mes más'); assert.equal(await ev(() => S.goals[3].f === NEXT(30)), true);
  assert.match(await p.innerText('.uh'), /Libro: un mes más[^]*A hoy: Vieja/); await p.locator('.uh li', { hasText: 'A hoy: Vieja' }).locator('[data-mun]').click(); await p.waitForFunction(() => mandoMsg === 'Deshecho.'); assert.equal(await ev(() => overdue().length), 1); await shot('hecho');
  await b('atrás', 'Ahora no'); assert.equal(await ev(() => pide().some(n => n.id === 'atraso')), false);

  // Seguimiento sin IA: un paso más pequeño, hecho, pausa, y todo deshacible
  const ultima = t => p.locator('.msg').last().getByRole('button', { name: t, exact: true }).click();
  await p.click('[data-mseg=g3]'); assert.equal(await ev(() => $('mando').open), false); await ultima('Me he atascado'); await ultima('Es demasiado grande'); assert.deepEqual(await ev(() => [S.goals[2].s.map(s => s[0]), S.mando.seg.at(-1).r, upcoming(S.goals[2], S.goals[2].s[0][2]).t.x]), [['Primeros 15 minutos: Mirar pisos', 'Mirar pisos', 'Banco'], 'atasco', 'Primeros 15 minutos: Mirar pisos']);
  await ev(() => seguir(S.goals[2])); await ultima('Hecho'); assert.deepEqual(await ev(() => [S.goals[2].s[0][1], S.mando.av.g3.at(-1)[1], semanas(S.goals[2]).at(-1), S.mando.seg.length]), [1, .333, 1, 2]);
  await ev(() => undoEntry(S.reg.at(-1))); assert.deepEqual(await ev(() => [S.goals[2].s[0][1], S.mando.seg.length, S.mando.seg.at(-1).r]), [0, 1, 'atasco']);
  await ev(() => seguir(S.goals[0])); await ultima('Esta semana no puedo'); assert.equal(await ev(() => estado(S.goals[0]).t), 'En pausa');

  // Plan del año: el objetivo del mes anterior se pasa a este, y el plazo nuevo rehace el reparto
  await ev(() => { const g = S.goals[2]; g.mv = now; setPlan(g, '2028-02', 'Ver tres barrios'); setPlan(g, '2028-03', 'Otra cosa'); S.goals.push({ id: 'g6', n: 'Colchón', x: '', a: 'ahorro', k: 'euros', s: [], m: Array(12).fill(''), c: 0, t: 300, u: '€', f: '', w: 2, h: 1, mv: now }); rulePlan(S.goals[5], 2028); paint(); });
  assert.match(await ev(() => estado(S.goals[2]).y), /objetivo de febrero: Ver tres barrios/); await p.click('#mandob'); await b('Casa', 'Pasarlo a marzo'); assert.deepEqual(await ev(() => S.month['2028-03'].filter(o => o[3].de).map(o => [o[0], o[3].de])), [['Ver tres barrios', '2028-02']]); assert.equal(await ev(() => estado(S.goals[2]).t), 'En marcha');
  await p.locator('.uh li', { hasText: 'Casa: objetivo pendiente' }).locator('[data-mun]').click(); await p.waitForFunction(() => mandoMsg === 'Deshecho.'); assert.match(await ev(() => estado(S.goals[2]).y), /febrero/);
  await ev(() => { S.goals[5].f = '2028-03-10'; paint(); }); await b('Colchón', 'Dar un mes más'); assert.deepEqual(await ev(() => plannedIn(S.goals[5], '2028').map(k => ofGoal(S.goals[5], k)[3].n)), [150, 300]); await p.click('#mclose');

  // Pregunta por iniciativa propia: una al día y solo si hace falta
  assert.deepEqual(await ev(() => { S.goals[3].f = NEXT(-3); const g = tocaSeguir(); S.mando.u = now; const h = tocaSeguir(); S.mando.u = ''; anota(S.goals[3], 'avanza'); anota(S.goals[2], 'avanza'); return [g?.id, h, tocaSeguir()]; }), ['g4', null, null]);

  // Volta: pide permiso también para anotar, y lo suyo queda en el registro
  await ev(() => { cancelled = false; S.me.auto = 'poco'; act('anotar_seguimiento', { id: 'g3', como: 'atasco', nota: 'Espera al banco' }).catch(() => { }); }); await p.waitForSelector('text=¿Anoto cómo va «Casa»: con un atasco. Espera al banco?'); assert.notEqual(await ev(() => ultimo(S.goals[2]).n), 'Espera al banco');
  await ev(() => { S.me.auto = 'todo'; }); await ev(() => act('anadir_paso', { id: 'g3', paso: 'Llamar', antes_de: 'Banco' })); assert.deepEqual(await ev(() => [S.goals[2].s.map(s => s[0]).slice(-2), S.reg.at(-1).q]), [['Llamar', 'Banco'], 'metas']); await ev(() => act('anotar_seguimiento', { id: 'g3', como: 'atasco', nota: 'Espera al banco' })); assert.equal((await ev(() => act('ver_metas', {})))[2].ultimo_seguimiento.nota, 'Espera al banco'); assert.match(await ev(() => S.reg.at(-1).x), /Seguimiento de Casa/);
  assert.match(await ev(() => act('anotar_seguimiento', { id: 'g3', como: 'toString' }).catch(e => e.message)), /no es válido/); assert.match(await ev(() => act('anadir_paso', { id: 'g3', paso: 'x', antes_de: 'nada' }).catch(e => e.message)), /antes_de/);

  // Pantallas estrecha y de noche, y se conserva al reiniciar
  await ev(() => { S.ruta.mode = 'night'; Ruta.render(); local('centro de mando'); }); assert(await ev(() => $('mando').open)); await shot('noche'); await size(p, 644, 771); await p.waitForTimeout(300); assert(await ev(() => $('mando').scrollWidth <= $('mando').clientWidth + 1)); await shot('estrecho'); await p.click('#mclose'); await p.waitForTimeout(200); assert(await ev(() => document.documentElement.scrollWidth <= innerWidth + 2)); await shot('cabecera');
  await ev(() => save()); await a.close(); [a, p] = await open(d); assert(await p.evaluate(() => S.mando.av.g3.length > 0 && S.mando.seg.at(-1).n === 'Espera al banco')); await a.close();
});
