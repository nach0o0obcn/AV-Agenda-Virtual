// Hablar con Don Sol: signo, enseñanza diaria, conversación sin IA y con IA, revisión semanal, voz y borrado.
const { open, dir, run, out, size } = require('./comun'), assert = require('assert'), fs = require('fs'), path = require('path');
run('Maestro Don Sol', async () => {
  const d = dir(), env = { HOME: d, PRUEBA_CUENTA: path.join(__dirname, 'claude-falso.js'), PRUEBA_CODEX: path.join(__dirname, 'codex-falso.js') }, foto = n => p.locator('#maestro').screenshot({ path: `${out}/maestro-${n}.png` });
  fs.writeFileSync(d + '/fuera', ''); let [a, p] = await open(d, env); await p.click('#o-skip');
  const voz = () => p.evaluate(() => { window.dicho = []; window.cortes = 0; window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; const S0 = speechSynthesis; S0.getVoices = () => window.voces; S0.speak = u => dicho.push(u); S0.cancel = () => { cortes++; }; window.voces = [['Microsoft Helena - Spanish (Spain)', 'es-ES'], ['Microsoft Pablo - Spanish (Spain)', 'es-ES'], ['Microsoft George - English', 'en-GB']].map(([name, lang]) => ({ name, lang })); });
  const ultimo = () => p.locator('#ms-log .msg').last(), dice = async t => { await p.fill('#ms-t', t); await p.press('#ms-t', 'Enter'); }, sol = () => p.evaluate(() => S.sol);
  await voz(); await p.evaluate(() => { S.noai = true; S.me.name = 'Ana'; S.goals = [{ id: 'g1', n: 'Ver <i>Cádiz</i>', x: '', a: 'playa', k: 'pasos', s: [['Elegir fechas', 0, 'a1']], m: Array(12).fill(''), c: 0, f: '', w: 2, h: 1, mv: now }]; openBot(false); paint(); });

  // Sin signo no hay lección: se elige y llega la enseñanza de hoy, con el cielo real
  await p.evaluate(() => abreMaestro()); assert.equal(await p.locator('[data-mssig]').count(), 12); await foto('signo'); await p.click('[data-mssig=Leo]');
  await p.waitForSelector('#ms-log .msg'); assert.match(await ultimo().innerText(), /La enseñanza de hoy[^]*Los cuatro elementos[^]*Para ti, Leo:[^]*Hoy hay .+ en [^]*Para practicar hoy:/); await foto('leccion');
  await p.evaluate(() => { $('maestro').close(); }); await p.evaluate(() => abreMaestro()); assert.equal(await p.locator('#ms-log .msg').count(), 1, 'una sola lección al día');
  // 36 días seguidos, 36 enseñanzas distintas, y todas las combinaciones de Luna y signo tienen texto
  assert.deepEqual(await p.evaluate(async () => { const c = await cieloHoy(), l = new Set(), s = structuredClone(S.sol); for (let i = 0; i < 36; i++) { S.sol.leccion = i; l.add(ensenanza(c).split('\n')[0]); } S.sol = s; return [l.size, SIGNOS.every(x => SIGNOS.every(y => lunaContigo(x, y))), SIGNOS.map(x => lunaContigo(x, 'Aries')).length]; }), [36, true, 12]);

  // La voz: hombre, grave y pausada; el mismo botón la para
  await p.click('[data-voz="0"]'); const u = await p.evaluate(() => dicho.map(x => [x.voice.name, x.pitch, x.rate, x.text])); assert(u.length > 3); assert(u.every(x => /Pablo/.test(x[0]) && x[1] < 1 && x[2] < 1 && x[3].length <= 221)); assert.match(u.map(x => x[3]).join(' '), /Los cuatro elementos .*Para practicar hoy/); assert.equal(await p.getAttribute('[data-voz="0"]', 'aria-pressed'), 'true');
  await p.click('[data-voz="0"]'); assert.equal(await p.getAttribute('[data-voz="0"]', 'aria-pressed'), 'false'); await p.click('[data-voz="0"]'); await p.evaluate(() => dicho.at(-1).onend()); assert.equal(await p.getAttribute('[data-voz="0"]', 'aria-pressed'), 'false');
  assert.deepEqual(await p.evaluate(() => { const v = voces, r = []; for (const l of [['Helena', 'Abuelo', 'Pablo'], ['Helena'], []]) { voces = l.map(name => ({ name, lang: 'es-ES' })); r.push(vozDeSol()?.name || ''); } voces = v; return r; }), ['Abuelo', 'Helena', '']);

  // Sin IA responde de memoria, escapa lo que se escribe y no inventa
  for (const [q, r] of [['Háblame de Marte', /tu impulso y tu manera de luchar[^]*Hoy camina por/], ['¿Qué es la casa 10?', /la vocación y lo público/], ['¿Cuál es mi próximo paso?', /Ver <i>Cádiz<\/i>[^]*Elegir fechas/], ['¿Qué me dice hoy la Luna?', /Hoy hay .+ en/], ['Háblame de Leo', /signo de fuego/], ['no quiero vivir', /112[^]*024/], ['Estoy <b>agotada</b>', /Con cansancio/]]) { await dice(q); assert.match(await ultimo().innerText(), r, q); }
  assert.equal(await p.locator('#ms-log b').count(), 0);

  // Revisión semanal sin IA, desde el tablero
  await p.click('[data-ms=cerrar]'); await p.click('#solWeekly'); await p.waitForFunction(() => S.sol.pendiente); assert.match(await ultimo().innerText(), /Tu semana[^]*¿Cómo te has sentido/); await dice('Bastante cansada'); assert.match(await ultimo().innerText(), /Una pausa también cuenta[^]*¿Qué te dio fuerza/); await dice('Mi familia'); await dice('Dormir más');
  let s = await sol(); assert.match(s.semanas[0].x, /Bastante cansada\. Quieres cuidar: Dormir más/); assert.equal(s.next, await p.evaluate(() => NEXT(7))); assert.equal(s.pendiente, undefined); assert.equal(await p.locator('[data-ms=semana]').count(), 0); await foto('semana');

  // Con la cuenta: pide permiso, no manda la carta sin activarla, y la conversación no pasa a Volta
  await p.click('[data-ms=cerrar]'); fs.unlinkSync(d + '/fuera'); await p.evaluate(async () => { S.noai = false; S.me.nac = { fecha: '1990-08-10', hora: '', lugar: null }; S.me.carta = await api.chart(S.me.nac); await api.aiCheck(); await refreshConf(); abreMaestro(); }); await p.click('[data-ms=ia]'); await p.waitForFunction(() => S.sol.ia === 1 && !document.querySelector('[data-ms=ia]')); const log = () => fs.existsSync(d + '/claude-falso.log') ? fs.readFileSync(d + '/claude-falso.log', 'utf8').trim().split('\n').map(JSON.parse).filter(l => l.q.includes('"charla"')) : [];
  assert.equal(log().length, 0); await dice('Dame un paso'); await p.waitForSelector('[data-mspaso]'); let q = JSON.parse(log().at(-1).q); assert.equal(q.persona.signo_solar, 'Leo'); assert.equal(q.persona.carta_natal, undefined); assert(!log().at(-1).q.includes('1990')); assert.equal(q.semanas_anteriores.length, 1); assert.match(q.cielo_de_hoy, /Sol en .*Luna/); assert.equal(q.seguimiento, false); assert.deepEqual(await p.locator('[data-msdi]').allInnerTexts(), ['¿Y mi Marte?']);
  await p.click('[data-mspaso]'); assert.deepEqual(await p.evaluate(() => S.tasks.map(t => [t.x, t.d === now, t.duration])), [['Mirar fechas', true, 15]]);
  await p.click('#ms-mas summary'); await p.check('#ms-c'); await foto('memoria'); await dice('¿Y mi Marte?'); await p.waitForFunction(() => !mEspera && S.sol.charla.at(-2)?.x === '¿Y mi Marte?' && S.sol.charla.at(-1).q === 'sol'); q = JSON.parse(log().at(-1).q); assert.match(q.persona.carta_natal, /Marte en/); assert(q.persona.transitos_de_hoy.length && q.persona.transitos_de_hoy.every(t => /natal \(\d\.\d° de margen\)/.test(t))); assert(!log().at(-1).q.includes('1990')); assert(!await p.evaluate(() => person().includes('Marte?')));
  // Semana con IA: se cierra cuando la IA entrega el resumen
  await p.evaluate(() => { S.sol.next = now; pintaMaestro(); }); await p.click('[data-ms=semana]'); await dice('Regular'); await p.waitForFunction(() => !mEspera); assert(JSON.parse(log().at(-1).q).seguimiento); assert.match(await ultimo().innerText(), /Te escucho <b>bien/); assert((await sol()).pendiente); await dice('Quiero cuidar el sueño'); await p.waitForFunction(() => !S.sol.pendiente); s = await sol(); assert.equal(s.semanas.at(-1).x, 'Cansada, y quiere cuidar el sueño.');
  // Si falla, se conserva lo escrito y se puede repetir; también se puede parar
  fs.writeFileSync(d + '/falla', ''); await dice('Pregunta que falla'); await p.waitForSelector('#maestro .err'); fs.unlinkSync(d + '/falla'); await p.click('[data-ms=otra]'); await p.waitForFunction(() => !mEspera && !mFallo); assert.equal(await p.evaluate(() => S.sol.charla.filter(m => m.x === 'Pregunta que falla').length), 1); assert.match(await ultimo().innerText(), /Respira/);
  fs.writeFileSync(d + '/lento', ''); await dice('Otra'); await p.click('[data-ms=parar]'); assert.equal(await p.evaluate(() => mEspera), 0); fs.unlinkSync(d + '/lento');

  // Se conserva al reiniciar, cambia de lección al día siguiente y se puede borrar entera
  await p.evaluate(() => { S.sol.dia = NEXT(-1); save(); }); await a.close(); [a, p] = await open(d, env); await voz(); await size(p, 700, 700); await p.evaluate(() => { openBot(false); return abreMaestro(); }); assert.match(await ultimo().innerText(), /Las tres modalidades/); await foto('estrecho'); assert(await p.evaluate(() => $('maestro').scrollWidth <= $('maestro').clientWidth && $('ms-f').getBoundingClientRect().bottom <= innerHeight));
  await p.click('#ms-mas summary'); await p.click('[data-ms=borrar]'); assert((await sol()).charla.length); await p.click('[data-ms=borrar]'); s = await sol(); assert.deepEqual([s.charla, s.semanas], [[], []]); await a.close();
});
