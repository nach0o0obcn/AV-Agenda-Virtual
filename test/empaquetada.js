// Abre el programa ya construido y comprueba que arranca. Uso: node test/empaquetada.js <ruta del ejecutable>
const { _electron } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const env = { ...process.env, AGENDA_DATOS: fs.mkdtempSync(path.join(os.tmpdir(), 'agenda-')) }; delete env.NODE_OPTIONS;
  const a = await _electron.launch({ executablePath: path.resolve(process.argv[2]), args: process.platform === 'linux' ? ['--no-sandbox'] : [], env }), p = await a.firstWindow();
  await p.waitForSelector('#o-name', { timeout: 30000 }); await p.click('#o-skip'); await p.waitForSelector('text=Sin problema');
  console.log('La aplicación construida se abre bien en ' + process.platform + ' ' + process.arch); await a.close(); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
