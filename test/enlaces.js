// Tareas y citas de Google: el cambio viaja en los dos sentidos y Volta puede deshacer en Google.
const { open, dir, run } = require('./comun'), assert = require('assert'), http = require('http'), fs = require('fs'), path = require('path');
run('Enlaces con Google', async () => {
  let cal = [], rev = 0, n = 0, down = false; const g = await new Promise(r => { const s = http.createServer((q, a) => { let b = ''; q.on('data', x => { b += x; }).on('end', () => { const u = new URL(q.url, 'http://x'), id = u.pathname.split('/').pop(); let o = {}, st = 200;
    if (u.pathname === '/auth') { a.writeHead(302, { location: `${u.searchParams.get('redirect_uri')}/?code=1&state=${u.searchParams.get('state')}` }); return a.end(); }
    if (u.pathname === '/token') o = { access_token: 't', refresh_token: 'r', expires_in: 3600, scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/calendar.events' };
    else if (id === 'profile') o = { emailAddress: 'yo@ejemplo.com' }; else if (id === 'messages') o = { messages: [] };
    else if (down && q.method !== 'GET') { st = 500; o = { error: { message: 'fallo' } }; }
    else if (q.method === 'POST' && id === 'events') { o = { id: 'e' + ++n, etag: '"v' + ++rev + '"', status: 'confirmed', ...JSON.parse(b) }; cal.push(o); } else if (id === 'events') o = { items: cal };
    else if (['PATCH','DELETE'].includes(q.method) && q.headers['if-match'] !== cal.find(e => e.id === id)?.etag) { st=412; o={error:{message:'conflict'}}; }
    else if (q.method === 'PATCH') o = Object.assign(cal.find(e => e.id === id), JSON.parse(b), {etag:'"v'+ ++rev +'"'}); else if (q.method === 'DELETE') { cal = cal.filter(e => e.id !== id); a.writeHead(204); return a.end(); }
    a.writeHead(st, { 'content-type': 'application/json' }); a.end(JSON.stringify(o)); }); }).listen(0, '127.0.0.1', () => r('http://127.0.0.1:' + s.address().port)); });
  const d = dir(); fs.writeFileSync(path.join(d, 'g.json'), JSON.stringify({ installed: { client_id: 'id', client_secret: 'sec' } })); let [a, p] = await open(d, { PRUEBA_GOOGLE: g, HOME: d }); await p.click('#o-skip'); await p.evaluate(() => { S.noai = true; S.me.auto = 'todo'; S.me.mom = {}; });
  await a.evaluate(({ dialog }, f) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] }); }, path.join(d, 'g.json')); await p.evaluate(() => { openBot(false); tab = 'google'; openSettings(); }); await p.fill('#cEmail', 'yo@gmail.com'); await p.press('#cEmail', 'Enter'); await p.click('#gfile'); await p.check('#gCalendar'); await p.click('#gadd'); await p.waitForSelector('[data-gdel]'); await p.click('#setclose'); await p.waitForFunction(() => !reading && !syncing);
  const T = () => p.evaluate(() => { const t = S.tasks[0]; return [t.x, t.d, t.h, !!t.g]; }), D = await p.evaluate(() => NEXT(2));
  await p.evaluate(async D => { goTo(D); addTask('Médico', D, '10:00'); await pushTask(S.tasks[0], 'yo@ejemplo.com'); await sync(true); paint(); }, D); assert.equal(await p.locator('#tasks li').count(), 1, 'no sale repetida');
  await p.evaluate(() => { S.tasks[0].h = '12:30'; paint(); }); await p.waitForFunction(() => S.tasks[0].g.h === '12:30'); assert.match(cal[0].start.dateTime, /T12:30/); assert.match(cal[0].end.dateTime, /T13:15/);
  cal[0].start.dateTime = D + 'T17:00:00'; cal[0].end.dateTime = D + 'T18:00:00'; await p.waitForTimeout(50); await p.evaluate(() => sync(true)); assert.deepEqual(await T(), ['Médico', D, '17:00', true]); assert.match(await p.innerText('#log'), /ya está al día aquí/);
  down = true; await p.evaluate(() => { S.tasks[0].h = '19:00'; paint(); }); await p.waitForSelector('text=aún no está al día en Google'); assert.deepEqual(await T(), ['Médico', D, '19:00', true]); down = false; await p.evaluate(() => sync(true)); assert.match(cal[0].start.dateTime, /T19:00/); assert.equal((await T())[2], '19:00', 'lo escrito aquí no se pierde');
  // Volta crea y cambia citas; se puede deshacer
  await p.evaluate(D => act('crear_cita', { titulo: 'Dentista', fecha: D, hora: '09:00' }), D); assert.equal(cal.length, 2); await p.evaluate(D => act('cambiar_cita', { id: events.find(e => e.x === 'Dentista').id, cuenta: 'yo@ejemplo.com', hora: '11:00' }), D); assert.match(cal[1].start.dateTime, /T11:00/);
  await p.evaluate(() => undoEntry(S.reg.at(-1))); assert.match(cal[1].start.dateTime, /T09:00/); await p.evaluate(() => undoEntry(S.reg.at(-1))); assert.equal(cal.length, 1); assert.equal(await p.evaluate(() => S.reg.length), 0);
  await p.evaluate(async () => { await act('cambiar_tarea', {id:S.tasks[0].id,hora:'20:00'}); await pushLinks(); await undoEntry(S.reg.at(-1)); });
  assert.match(cal[0].start.dateTime,/T19:00/);
  cal[0].etag='"externa"'; cal[0].start.dateTime = D+'T16:00:00';
  await p.evaluate(async () => { S.tasks[0].h='21:00'; await sync(true); });
  assert.match(cal[0].start.dateTime,/T16:00/, 'no sobrescribir la cita del móvil');
  assert.match(await p.innerText('#secnote'), /Conflicto.*21:00.*16:00/);
  await p.evaluate(() => { S.tasks[0].h='19:00'; });
  cal = []; await p.waitForTimeout(50); await p.evaluate(() => { S.tasks[0].g.at = 1; return sync(true); }); assert.deepEqual(await T(), ['Médico', D, '19:00', false], 'borrada en Google, se conserva aquí'); await a.close();
});
