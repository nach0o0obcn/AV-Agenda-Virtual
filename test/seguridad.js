// Resumen de la mañana con IA desde el primer arranque y permiso para cada cambio después de leer correo.
const { open, dir, run } = require('./comun'), assert = require('assert'), fs = require('fs'), path = require('path');
run('Mañana y permiso tras leer correo', async () => {
  const d = dir(), env = { HOME: d, PRUEBA_CUENTA: path.join(__dirname, 'claude-falso.js') }, log = () => fs.existsSync(d + '/claude-falso.log') ? fs.readFileSync(d + '/claude-falso.log', 'utf8').trim().split('\n').map(JSON.parse) : [];
  let [a, p] = await open(d, env); await p.waitForFunction(() => conf.cuentas?.cuenta.on);
  await p.evaluate(async () => { await useAccount('cuenta'); S.onb = true; S.noai = true; S.sec.hour = '00:00'; S.sec.brief = { d: '2020-01-01', t: 'viejo' }; S.me.mom = { m: true }; S.sec.ini = { d: now, n: 2, t: 0, ok: true }; save(); }); await a.close();

  // Arranque en frío: el resumen espera a saber si la cuenta está conectada
  const n = log().length; [a, p] = await open(d, env); await p.waitForFunction(() => S.sec.brief.d === now); assert.equal(await p.evaluate(() => S.sec.brief.t), 'Buen día.'); assert.equal(log().length, n + 1);

  // Con autonomía total cambia sin preguntar, hasta que lee correo
  await p.evaluate(() => { S.me.auto = 'todo'; S.sec.read = true; conf.google.accounts = ['yo@ejemplo.com']; return act('crear_tarea', { titulo: 'Libre', fecha: now }); }); assert.equal(await p.evaluate(() => S.tasks.length), 1);
  await p.evaluate(() => act('ver_correos', { buscar: 'x' })); assert.equal(await p.evaluate(() => dirty), true);
  const crear = (titulo, boton) => { const r = p.evaluate(x => act('crear_tarea', { titulo: x, fecha: now }).then(() => 'hecho', e => e.message), titulo); return p.locator('.msg', { hasText: 'He leído correo en esta conversación' }).last().getByRole('button', { name: boton, exact: true }).click().then(() => r); };
  assert.equal(await crear('Pagar a un desconocido', 'No'), 'La persona ha dicho que no.'); assert.equal(await p.evaluate(() => S.tasks.length), 1);
  assert.equal(await crear('Llamar a Ana', 'Sí, hazlo'), 'hecho'); assert.equal(await p.evaluate(() => S.tasks.length), 2);
  // leer un correo también cuenta, aunque la lectura falle
  assert.equal(await p.evaluate(async () => { dirty = false; await act('leer_correo', { cuenta: 'yo@ejemplo.com', id: 'm1' }).catch(() => { }); return dirty; }), true);

  // Seguir hablando conserva el aviso; la revisión propia o media hora de pausa empiezan una conversación limpia
  await p.evaluate(() => { spoke = Date.now(); return talk('Hola'); }); assert.equal(await p.evaluate(() => dirty), true);
  await p.evaluate(() => { spoke = Date.now(); return talk('Sigo'); }); assert(log().at(-1).a.includes('--resume')); assert.equal(await p.evaluate(() => dirty), true);
  await p.evaluate(() => talk('Hola otra vez', true)); assert(!log().at(-1).a.includes('--resume'), 'la IA olvida el correo'); assert.equal(await p.evaluate(() => dirty), false);
  await p.evaluate(() => { dirty = true; spoke = Date.now() - 19e5; return talk('Tras la pausa'); }); assert(!log().at(-1).a.includes('--resume')); assert.equal(await p.evaluate(() => dirty), false); await a.close();
});
