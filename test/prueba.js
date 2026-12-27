const { _electron } = require('playwright'), os = require('os'), fs = require('fs'), path = require('path'), assert = require('assert');
const out = process.env.SALIDA || os.tmpdir(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agenda-'));
const open = async () => { const env = { ...process.env, AGENDA_DATOS: dir }; delete env.NODE_OPTIONS;
  const a = await _electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', '.'], cwd: path.join(__dirname, '..'), env }); const p = await a.firstWindow(); p.on('pageerror', e => { console.log('ERROR', e); process.exitCode = 1; }); await p.waitForSelector('.th'); return [a, p]; };
(async () => {
  let [a, p] = await open();
  assert.equal(await p.locator('.th').count(), 6); await p.screenshot({ path: out + '/v1.png' });
  await p.fill('#gt', 'Cardio <b>30 min</b>'); await p.press('#gt', 'Enter'); assert.match(await p.innerText('#goals'), /<b>30/);
  await p.fill('#tt', 'Gym'); await p.fill('#th', '09:30'); await p.selectOption('#tc', '2'); await p.selectOption('#tr', 's'); await p.click('#tgo');
  assert.equal(await p.locator('#cal u').count(), 5); // viernes de enero de 2027: 1, 8, 15, 22 y 29
  await p.click('[data-tx]'); assert.equal(await p.locator('#cal u').count(), 4); await p.click('#undo'); assert.equal(await p.locator('#cal u').count(), 5);
  await p.click('[data-tx]'); await p.click('#tall'); assert.equal(await p.locator('#cal u').count(), 0); await p.click('#undo'); assert.equal(await p.locator('#cal u').count(), 5);
  await p.fill('#tt', 'Cierre'); await p.fill('#td', '2027-01-31'); await p.selectOption('#tr', 'm'); await p.click('#tgo'); await p.click('#nx'); assert.equal(await p.locator('[data-d="2027-02-28"] u').count(), 1);
  await p.click('#pr'); await p.click('[data-d="2027-01-01"]'); await p.click('[data-te]'); await p.fill('#tt', 'Gym y cardio'); await p.click('#tgo'); assert.match(await p.innerText('#tasks'), /Gym y cardio/);
  await p.click('[data-t]'); await p.click('[data-v="3"]'); await p.click('#track summary'); await p.fill('[data-mes="0"]', '3000'); await p.fill('[data-mes="1"]', '2999'); assert.match(await p.innerText('#sum'), /1 de 12 meses con 3\.000/);
  await p.screenshot({ path: out + '/v2.png' });
  await p.click('[data-v="0"]'); await p.setInputFiles('#file', []); await p.evaluate(() => { photoFor = S.goals[0]; }); await p.setInputFiles('#file', path.join(__dirname, '../build/icon.png')); await p.waitForSelector('.hero img');
  await p.click('#newgoal'); await p.fill('#d1', 'Leer'); await p.click('#df .go'); assert.equal(await p.locator('.th').count(), 7);
  await p.click('[data-s=noche]'); await p.screenshot({ path: out + '/v3.png' }); await a.close();
  [a, p] = await open(); // al volver a abrir, todo sigue ahí
  assert.equal(await p.locator('.th').count(), 7); assert.equal(await p.locator('.th img').count(), 1); assert.match(await p.innerText('#goals'), /30 min/); assert.equal(await p.locator('#cal u').count(), 6); assert(await p.isChecked('[data-t]')); await a.close();
  fs.writeFileSync(path.join(dir, 'agenda.json'), '{roto'); [a, p] = await open(); assert.equal(await p.locator('.th').count(), 7); assert(fs.readdirSync(dir).some(f => f.includes('danado'))); await a.close();
  fs.rmSync(dir, { recursive: true }); console.log('Todo correcto');
})().catch(e => { console.error(e); process.exit(1); });
