// AV siempre atenta: icono junto al reloj, arranque con el ordenador, avisos del sistema y otro hueco para lo que se queda atrás. El arranque y los avisos son de mentira: no se toca el ordenador.
const { open, dir, run, out, size } = require('./comun'), assert = require('assert/strict'), { _electron } = require('playwright'), path = require('path'), fs = require('fs');
run('Siempre atenta', async () => {
  const d = dir(); let [a, p] = await open(d); const ev = (f, x) => p.evaluate(f, x), shot = n => p.screenshot({ path: `${out}/atenta-${n}.png` });
  const avisos = () => a.evaluate(() => globalThis.ATENTA.falso.avisos.splice(0).map(({ pulsa, ...o }) => { (globalThis.PULSA ||= {})[o.id] = pulsa; return { id: o.id, t: o.title, x: o.body, b: o.actions.map(b => b.text) }; }));
  const pulsa = async (id, n) => { await a.evaluate((_e, [id, n]) => globalThis.PULSA[id](n), [id, n]); await p.waitForTimeout(150); }, visible = () => a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible());
  const hora = async h => { await p.clock.setFixedTime(new Date(`2028-03-15T${h}:00`)); await ev(() => { spoke = 0; tick(); }); }, ultimo = () => ev(() => $('log').lastChild.innerText);
  const limpia = o => ev(o => { S.tasks = []; S.goals = []; S.day = {}; S.sec.sug = []; S.sec.tarde = null; S.sec.dia = now; S.reg = []; events = []; accounts = []; S.me.mom = {}; S.me.auto = 'poco'; S.me.from = '09:00'; S.me.to = '20:00'; S.me.av = { on: true, antes: 10, tarde: true }; told.clear(); mirando = false; $('log').replaceChildren(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); openBot(false); Object.assign(S.me, o); paint(); }, o || {});
  const lista = () => ev(() => S.tasks.map(t => `${t.x} ${t.d.slice(8)} ${t.h}${t.done.length ? ' ✓' : ''}`));
  await p.click('#o-skip'); await hora('10:30'); await limpia();

  // Una cosa con hora avisa una vez, solo si AV no está delante
  await ev(() => { addTask('Llamar <b>', now, '10:40'); addTask('Luego', now, '11:30'); events = [{ a: 'x', id: 'e1', x: 'Dentista', d: now, e: now, h: '10:35', min: 60 }]; remind(); remind(); });
  let l = await avisos(); assert.deepEqual(l.map(x => [x.t, x.x, x.b]), [['En 10 min: Llamar <b>.', '10:40', ['Marcar como hecha', 'Retrasar 15 min']], ['En 5 min: Dentista.', '10:35', []]]); assert.match(await ev(() => $('log').innerText), /En 10 min: Llamar <b>/);
  const id = l[0].id; await pulsa(id, 1); assert.deepEqual(await lista(), ['Llamar <b> 15 10:55', 'Luego 15 11:30']); await pulsa(id, 0); assert.deepEqual((await lista())[0], 'Llamar <b> 15 10:55'); // un aviso ya usado no hace nada más
  await hora('10:55'); await ev(() => remind()); l = await avisos(); assert.equal(l[0].t, 'Ahora toca: Llamar <b>.'); await pulsa(l[0].id, 0); assert.deepEqual((await lista())[0], 'Llamar <b> 15 10:55 ✓'); await ev(() => undoEntry(S.reg.at(-1))); assert.deepEqual((await lista())[0], 'Llamar <b> 15 10:55');
  await limpia(); await ev(() => { addTask('Aquí', now, '11:00'); mirando = true; remind(); }); assert.deepEqual(await avisos(), []); assert.match(await ultimo(), /En 5 min: Aquí/); assert.equal(await ev(() => $('bubble').hidden), false);
  await limpia({ av: { on: false, antes: 10, tarde: true } }); await ev(() => { addTask('Callada', now, '11:00'); remind(); }); assert.deepEqual(await avisos(), []); assert.match(await ultimo(), /Callada/);
  await limpia({ av: { on: true, antes: 0, tarde: true } }); await ev(() => { addTask('A su hora', now, '11:00'); addTask('Hace un minuto', now, '10:54'); addTask('Hace rato', now, '10:40'); remind(); }); assert.deepEqual((await avisos()).map(x => x.t), ['Ahora toca: Hace un minuto.']);
  // El reloj lo lleva el proceso principal: con la ventana escondida los de la página se frenan
  await limpia(); await ev(() => { addTask('Con el tic', now, '11:00'); }); await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send('tic')); await p.waitForTimeout(400); assert.deepEqual((await avisos()).map(x => x.t), ['En 5 min: Con el tic.']);
  // Lo que se repite solo cambia hoy al retrasarlo
  await limpia(); await ev(() => { addTask('Regar', now, '11:00', 0, 'd'); remind(); }); await pulsa((await avisos())[0].id, 1); assert.deepEqual(await ev(() => [on(now).map(t => [t.x, t.h, t.r]), on(NEXT(1)).map(t => [t.x, t.h])]), [[['Regar', '11:15', '']], [['Regar', '11:00']]]);

  // Lo que se queda atrás: se propone un hueco y nada se mueve hasta decir que sí
  await hora('12:00'); await limpia(); await ev(() => { addTask('Informe', now, '10:00').duration = 60; addTask('Cartas', now, '11:00').duration = 30; addTask('En curso', now, '11:30').duration = 60; addTask('Comida', now, '13:00').duration = 60; addTask('Hecha ya', now, '09:00').done = [now]; remind(); });
  l = (await avisos()).filter(x => x.id === 'tarde'); assert.deepEqual(l.map(x => [x.t, x.x, x.b]), [['Se ha quedado sin hacer', 'Informe: hoy a las 14:15\nCartas: hoy a las 15:30', ['Recolocar así', 'Ya está hecho']]]); assert.equal(await ev(() => S.tasks[0].h), '10:00'); await shot('atras');
  await ev(() => { spoke = 0; remind(); }); assert.deepEqual(await avisos(), []); // no insiste
  assert.match(await ev(() => pide().find(n => n.id === 'tarde').x), /2$/); await p.locator('.msg', { hasText: 'Te propongo otro hueco' }).getByRole('button', { name: 'Recolocar así' }).click(); assert.match(await ultimo(), /Hecho, ya tiene otro hueco/); assert.deepEqual((await lista()).slice(0, 2), ['Informe 15 14:15', 'Cartas 15 15:30']); assert.equal(await ev(() => pide().some(n => n.id === 'tarde')), false);
  await pulsa('tarde', 0); assert.match(await ultimo(), /ya no está pendiente/); assert.deepEqual((await lista()).slice(0, 2), ['Informe 15 14:15', 'Cartas 15 15:30']);
  await ev(() => undoEntry(S.reg.at(-1))); assert.deepEqual((await lista()).slice(0, 2), ['Informe 15 10:00', 'Cartas 15 11:00']);
  // Si al decir que sí el hueco ya no vale, propone otro en vez de pisar algo
  await limpia(); await ev(() => { addTask('Informe', now, '10:00').duration = 60; remind(); }); await avisos(); await hora('15:00'); await ev(() => { addTask('Reunión', now, '15:15').duration = 60; paint(); }); await pulsa('tarde', 0); assert.deepEqual(await lista(), ['Informe 15 10:00', 'Reunión 15 15:15']); l = await avisos(); assert.match(l.at(-1).x, /Informe: hoy a las 16:30/); await pulsa('tarde', 0); assert.deepEqual((await lista())[0], 'Informe 15 16:30');
  await limpia(); await ev(() => { addTask('Ya', now, '10:00'); remind(); }); await avisos(); await pulsa('tarde', 1); assert.deepEqual(await lista(), ['Ya 15 10:00 ✓']);
  // Sin sitio hoy pasa a mañana; lo que se repite, no, porque ya vuelve a tocar
  await limpia({ to: '16:30' }); await ev(() => { addTask('Larga', now, '10:00').duration = 120; addTask('Diaria', now, '09:00', 0, 'd').duration = 120; remind(); }); l = await avisos(); assert.equal(l[0].x, 'Larga: jueves, 16 de marzo a las 11:15'); await pulsa('tarde', 0); assert.deepEqual(await ev(() => [S.tasks[0].d, S.tasks[0].h, S.tasks[0].apl, S.tasks[1].skip]), ['2028-03-16', '11:15', 1, []]);
  // Con autonomía lo mueve y lo cuenta; la segunda vez, y lo que está en Google, lo pregunta
  await limpia({ auto: 'medio' }); await ev(() => { addTask('Sola', now, '10:00'); remind(); }); l = await avisos(); assert.deepEqual([l[0].t, l[0].b], ['Le he buscado otro hueco', ['Deshacer', 'Ya está hecho']]); assert.deepEqual(await lista(), ['Sola 15 15:15']); await pulsa('tarde', 0); assert.deepEqual(await lista(), ['Sola 15 10:00']);
  await limpia({ auto: 'medio' }); await ev(() => { addTask('Sola', now, '10:00', 0, 'd'); remind(); }); await avisos(); await pulsa('tarde', 1); assert.deepEqual(await ev(() => on(now).map(t => [t.x, t.h, t.done])), [['Sola', '15:15', ['2028-03-15']]]);
  await limpia({ auto: 'medio' }); await ev(() => { addTask('Sola', now, '10:00'); remind(); S.tasks[0].h = '11:00'; remind(); }); assert.deepEqual((await avisos()).map(x => x.b[0]), ['Deshacer', 'Recolocar así']); assert.deepEqual(await lista(), ['Sola 15 11:00']);
  await limpia({ auto: 'medio' }); await ev(() => { addTask('De Google', now, '10:00').g = { a: 'x', id: 'g1' }; remind(); }); assert.equal((await avisos())[0].b[0], 'Recolocar así'); assert.deepEqual(await lista(), ['De Google 15 10:00']);
  await limpia({ av: { on: true, antes: 10, tarde: false } }); await ev(() => { addTask('Quieta', now, '10:00'); remind(); }); assert.deepEqual([await avisos(), await ev(() => pide().some(n => n.id === 'tarde'))], [[], false]);
  await limpia({ mom: { c: true } }); await hora('19:35'); await ev(() => { S.sec.cie = ''; addTask('Tarde', now, '10:00'); remind(); }); l = await avisos(); assert.deepEqual(l.map(x => [x.id, x.t]), [['volta', 'Volta']]); assert.match(l[0].x, /^Cierre del día/); // al final del día, solo el cierre

  // Pasar a hoy lo de otros días no deja una hora que ya pasó, y «Mi día» también recoge lo que se quedó atrás esta mañana
  await hora('12:00'); await limpia(); await ev(() => { addTask('Ayer', NEXT(-1), '09:00'); addTask('Mañanera', now, '09:30'); }); assert.deepEqual(await ev(() => propuesta().filas.filter(f => f.pon).map(f => f.x)), ['Mañanera', 'Ayer']); await ev(() => pulsa('atraso', 'Pasar a hoy')); assert.deepEqual(await ev(() => [S.tasks[0].d === now, S.tasks[0].h > clock()]), [true, true]);

  // «Mi día» en segundo plano: espera a la hora del resumen, avisa una vez y no se queda atascado de un día para otro
  await limpia({ mom: { d: true } }); await hora('07:10'); await ev(() => { S.sec.dia = ''; addTask('Cartas', now, '', 0, 'd'); remind(); }); assert.deepEqual(await avisos(), []); await hora('08:01'); await ev(() => remind()); l = await avisos(); assert.deepEqual(l.map(x => [x.id, x.t, x.x]), [['dia', 'Tu día está preparado', 'Citas: 0 · Por hacer: 1']]); await ev(() => remind()); assert.deepEqual(await avisos(), []);
  await p.clock.setFixedTime(new Date('2028-03-16T08:02:00')); await ev(() => { spoke = 0; tick(); remind(); }); assert.deepEqual((await avisos()).map(x => x.id), ['dia']); assert(await ev(() => $('dia').open)); await shot('dia');
  // La pregunta de «Mi día» activa las dos cosas, y no vuelve a salir
  assert.deepEqual(await ev(() => [conf.atenta.inicio, conf.atenta.cerrar]), [false, false]); await p.click('#at-si'); await p.waitForFunction(() => conf.atenta.inicio && conf.atenta.cerrar); assert.match(await p.innerText('#diamsg'), /sigo junto al reloj/); assert.equal(await p.locator('.aten').count(), 0); assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, 'atenta.json'))), { inicio: true, cerrar: true }); await p.click('#dianow');

  // Ajustes: cada casilla hace lo suyo
  await ev(() => { mirando = true; tab = 'avisos'; openSettings(); }); await shot('ajustes'); await p.selectOption('#av-antes', '30'); await p.uncheck('#av-tarde'); assert.deepEqual(await ev(() => [S.me.av.antes, S.me.av.tarde]), [30, false]); await p.click('#at-inicio'); await p.waitForFunction(() => !conf.atenta.inicio); await p.click('#at-prueba'); await p.waitForFunction(() => $('at-prueba')?.textContent === 'Probar un aviso'); assert.equal((await avisos())[0].t, 'Así te avisaré');
  await a.evaluate(() => globalThis.ATENTA.opciones().find(o => o.type === 'checkbox').click()); await p.waitForSelector('#at-voz'); await ev(() => { mirando = false; avisa('x', 'No sale', ''); }); await p.waitForTimeout(100); assert.deepEqual(await avisos(), []); await p.click('#at-voz'); await p.waitForFunction(() => !conf.atenta.silencio); await ev(() => avisa('x', 'Sí sale', '')); await p.waitForTimeout(100); assert.deepEqual((await avisos()).map(x => x.t), ['Sí sale']);
  await size(p, 420, 760); assert(await ev(() => $('set').scrollWidth <= $('set').clientWidth + 1)); await size(p, 1424, 861);

  // Cerrar la ventana la esconde y deja el icono; se explica una vez, y un aviso o el icono la traen de vuelta
  const cierra = async () => { await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()); await p.waitForTimeout(250); };
  assert(await a.evaluate(() => !!globalThis.ATENTA.tray())); await cierra(); assert.deepEqual([await visible(), await ev(() => [mirando, $('set').open, $('bubble').hidden])], [false, [false, false, true]]); l = await avisos(); assert.match(l[0].x, /Salir de AV - Agenda Virtual/); await pulsa('reloj', -1); assert.deepEqual([await visible(), await ev(() => mirando)], [true, true]); await cierra(); assert.deepEqual(await avisos(), []);
  await ev(() => { $('dia').open && $('dia').close(); }); await a.evaluate(() => globalThis.ATENTA.opciones()[1].click()); await p.waitForFunction(() => $('dia').open); assert.equal(await visible(), true);
  await ev(() => save()); await cierra(); const env = { ...process.env, AGENDA_DATOS: d }; delete env.NODE_OPTIONS; const otra = arg => new Promise(r => require('child_process').spawn(require('electron'), ['--no-sandbox', '.', ...arg], { cwd: path.join(__dirname, '..'), env, stdio: 'ignore' }).on('exit', r));
  await otra(['--av-inicio']); await p.waitForTimeout(300); assert.equal(await visible(), false); await otra([]); await p.waitForTimeout(300); assert.equal(await visible(), true); // abrir AV otra vez enseña la que ya estaba
  await a.evaluate(() => globalThis.ATENTA.opciones().at(-1).click()).catch(() => { }); await a.waitForEvent('close').catch(() => { });

  // Con el ordenador arranca escondida, con su icono, y sin él si no se pidió quedarse
  a = await _electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', '--password-store=basic', '.', '--av-inicio'], cwd: path.join(__dirname, '..'), env }); p = await a.firstWindow(); p.setDefaultTimeout(60000); await p.waitForFunction(() => typeof S === 'object' && S); await p.waitForTimeout(900);
  assert.deepEqual([await visible(), await ev(() => mirando), await a.evaluate(() => !!globalThis.ATENTA.tray())], [false, false, true]); await a.evaluate(() => globalThis.ATENTA.opciones()[0].click()); await p.waitForFunction(() => mirando); assert.equal(await visible(), true);
  await ev(() => api.attentive('cerrar', false)); assert.equal(await a.evaluate(() => !!globalThis.ATENTA.tray()), false); const fin = a.waitForEvent('close'); await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()).catch(() => { }); await fin; // sin pedirlo, cerrar es cerrar

  // El registro y los avisos de verdad, solo en el Windows de GitHub, nunca en el ordenador de una persona
  if (process.env.CI && process.platform === 'win32') {
    [a, p] = await open(dir(), { PRUEBA_REAL: '1' }); const reg = () => { try { return require('child_process').execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', '/v', 'local.av.agendavirtual'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
    assert.equal(reg(), ''); await ev(() => api.attentive('inicio', true)); console.log(reg().trim()); assert.match(reg(), /electron\.exe"? "?--av-inicio/); assert.equal((await ev(() => api.cfg())).atenta.inicio, true); await ev(() => api.attentive('inicio', false)); assert.equal(reg(), ''); assert.equal((await ev(() => api.cfg())).atenta.inicio, false);
    console.log('aviso de verdad:', await ev(() => api.testNotice().catch(e => e.message))); await a.close();
  }
});
