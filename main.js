const { app, BrowserWindow, ipcMain, shell, Menu, dialog, session, powerSaveBlocker, clipboard } = require('electron');
const fs = require('fs');
const path = require('path');
const ai = require('./lib/ai'), relevo = require('./lib/relevo');
const google = require('./lib/google');
const correo = require('./lib/correo');
const permiso = require('./lib/permiso');
const cuenta = require('./lib/cuenta');
const fotos = require('./lib/fotos');
const carta = require('./lib/carta');
const copias = require('./lib/copias'), caja = require('./lib/caja');
const anterior = require('./lib/anterior');
const version = require('./lib/version');
const movil = require('./lib/movil');
const atenta = require('./lib/atenta');
const idioma = require('./lib/idioma'), { tr } = idioma, { LISTA } = require('./app/idioma');

if (process.env.AGENDA_DATOS) app.setPath('userData', process.env.AGENDA_DATOS); // solo para pruebas

const WEBS = {
  chatgpt: 'https://chatgpt.com/', claude: 'https://claude.ai/', ollama: 'https://ollama.com/download', tailscale: 'https://tailscale.com/download',
  ayuda: 'https://findahelpline.com/', claudeCode: 'https://code.claude.com/docs/en/setup', claveClaude: 'https://platform.claude.com/settings/keys', claveOpenai: 'https://platform.openai.com/api-keys',
  gProyecto: 'https://console.cloud.google.com/projectcreate', gGmail: 'https://console.cloud.google.com/apis/library/gmail.googleapis.com', gCalendar: 'https://console.cloud.google.com/apis/library/calendar-json.googleapis.com',
  gPermiso: 'https://console.cloud.google.com/auth/overview', gPersonal: 'https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent('https://console.cloud.google.com/auth/overview/personal?apis=ws&clientType=desktop'), /* primero pregunta con qué cuenta; «ws» activa las API de Gmail y Calendar en el proyecto de la persona */ gPublicar: 'https://console.cloud.google.com/auth/audience', gCliente: 'https://console.cloud.google.com/auth/clients',
  claveApple: 'https://account.apple.com/account/manage', claveYahoo: 'https://login.yahoo.com/account/security', claveAol: 'https://login.aol.com/account/security',
  msAzure: 'https://azure.microsoft.com/free/', msRegistro: 'https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade', msPermisos: 'https://account.live.com/consent/Manage', msReenvio: 'https://outlook.live.com/mail/0/options/mail/forwarding', codex: 'https://developers.openai.com/codex/cli'
};
// El piloto mantiene su propio perfil, separado de Agenda 2027 y del repositorio.
if (!process.env.AGENDA_DATOS) {
  const profile = path.join(app.getPath('appData'), 'AV - Agenda Virtual');
  fs.mkdirSync(profile, { recursive: true });
  app.setPath('userData', profile);
}
app.commandLine.appendSwitch('lang', (c => c === 'es' ? c : LISTA.find(l => l[0] === c)[2].split('-u-')[0])(idioma.abre(app.getPath('userData')))); // también para los controles de fecha
const dir = () => app.getPath('userData');
const file = () => path.join(dir(), 'agenda.json');
const photos = () => path.join(dir(), 'fotos');
const okId = id => /^[a-z0-9]{1,40}$/.test(String(id));
let win;

const foto = id => okId(id) ? caja.lee(path.join(photos(), `${id}.jpg`)) : null;
function load() {
  for (const f of [file(), file() + '.copia']) {
    if (!caja.hay(f)) continue;
    try {
      const text = caja.lee(f).toString(), data = JSON.parse(text);
      if (f === file()) { try { caja.pon(file() + '.copia', text); } catch { win?.webContents.send('backup:error'); } }
      return data;
    } catch {
      fs.copyFileSync(caja.real(f), `${caja.real(f)}.danado-${Date.now()}`); // se conserva por si se puede recuperar
    }
  }
  return null;
}

ipcMain.handle('load', () => { if (caja.estado().modo === 'cerrada') return { cerrada: true }; const d = load(); try { copias.hacer(dir(), file()); } catch { win?.webContents.send('backup:error'); } return d; });
ipcMain.on('save', (e, text) => {
  try { JSON.parse(text); caja.pon(file(), text); e.returnValue = true; } catch { e.returnValue = false; }
});
ipcMain.handle('photo:get', (_e, id) => {
  try { const b = foto(id); return b && 'data:image/jpeg;base64,' + b.toString('base64'); } catch { return null; }
});
ipcMain.handle('photo:set', (_e, id, url) => {
  const head = 'data:image/jpeg;base64,';
  if (!okId(id) || !String(url).startsWith(head)) return false;
  fs.mkdirSync(photos(), { recursive: true });
  caja.pon(path.join(photos(), `${id}.jpg`), Buffer.from(url.slice(head.length), 'base64'));
  return true;
});
ipcMain.on('idioma', e => { e.returnValue = idioma.idioma(); });
ipcMain.on('pais', e => { e.returnValue = process.env.AGENDA_DATOS ? process.env.PRUEBA_PAIS || 'ES' : app.getLocaleCountryCode(); }); // para los teléfonos de ayuda; no sale del ordenador
ipcMain.on('mira', e => { e.returnValue = atenta.mira(); });
ipcMain.handle('open', (_e, name) => Object.hasOwn(WEBS, name) && shell.openExternal(WEBS[name]));

// Conexiones. Cada respuesta es { ok } o { error } con un texto que se puede enseñar tal cual.
const safe = (name, fn) => ipcMain.handle(name, async (_e, ...a) => { try { return { ok: await fn(...a) ?? null }; } catch (e) { return { error: e.message }; } });
let toolId = 0; const waiting = new Map();
ipcMain.on('tool:done', (_e, id, r) => { waiting.get(id)?.(r); waiting.delete(id); });
const pedir = (canal, tope) => (name, input) => new Promise((res, rej) => { // las acciones las valida y ejecuta la ventana
  if (!win || win.isDestroyed()) return rej(new Error(tr('La aplicación se está cerrando.')));
  const id = ++toolId; let t; if (tope) t = setTimeout(() => { waiting.delete(id); rej(new Error(tr('La agenda no responde. Mira el ordenador.'))); }, tope);
  waiting.set(id, r => { clearTimeout(t); if (r.error) rej(new Error(r.error)); else res(r.ok); }); win.webContents.send(canal, id, name, input);
}), runTool = relevo.vigila(pedir('tool:run')), pideMovil = pedir('movil:pide', 7000);
let despierto = null;
function ritmo() { // con el iPhone activado, la ventana sigue atenta aunque esté tapada o minimizada
  const m = movil.status(), quiere = m.on && m.despierto; win.webContents.setBackgroundThrottling(!m.on);
  if (quiere && despierto === null) despierto = powerSaveBlocker.start('prevent-app-suspension'); else if (!quiere && despierto !== null) { powerSaveBlocker.stop(despierto); despierto = null; }
}
safe('movil:poner', async (k, v) => { await movil.poner(k, v); ritmo(); });
safe('movil:emparejar', () => movil.emparejar());
safe('movil:quitar', id => movil.quitar(String(id)));
// AV siempre atenta: el arranque, el icono junto al reloj y los avisos del sistema.
safe('atenta:poner', (k, v) => atenta.poner(String(k), v));
safe('atenta:avisa', a => atenta.avisa(a));
safe('atenta:prueba', () => atenta.avisa({ id: 'prueba', t: tr('Así te avisaré'), x: tr('Pulsa el aviso para abrir AV.') }, true));
safe('ai:semana', (p, info) => ai.semana(p, info));
safe('ai:anual', (p, info) => ai.anual(p, info));
safe('ai:preguntas', (p, info) => ai.preguntas(p, info));
safe('ai:afinar', (p, info) => ai.afinar(p, info));
safe('ai:elegir', (p, metas) => ai.elegir(p, metas));
safe('ai:sol', (p, info) => ai.sol(p, info));
safe('ai:stop', () => ai.stop());
safe('ai:despierta', p => relevo.despierta(p));
safe('ai:nueva', () => ai.nueva());
// Copias de los datos personales. Viven en este ordenador, nunca en el repositorio.
safe('copias', () => copias.lista(dir()));
safe('copias:hacer', m => copias.hacer(dir(), file(), /^[a-z-]{1,30}$/.test(m) ? m : 'a-mano'));
safe('copias:faltan', () => copias.faltan(file(), photos()));
safe('copias:volver', n => copias.restaurar(dir(), file(), String(n)));
// El cifrado de los datos. La clave de recuperación solo sale hacia la ventana cuando la persona pide verla.
const CAJA = { estado: () => caja.estado(), crea: () => caja.crea(), ver: () => caja.ver(), cifra: () => caja.cifra(), descifra: () => caja.descifra(), entra: s => caja.entra(s), reintenta: () => { caja.setup(dir()); if (caja.estado().modo === 'cerrada') throw new Error(tr('Tus datos están cerrados')); }, aparta: () => caja.aparta() };
safe('caja', (op, v) => { if (!Object.hasOwn(CAJA, op)) return; const r = CAJA[op](v); return r ?? caja.estado(); });
safe('copiar', t => clipboard.writeText(String(t).slice(0, 200)));
safe('anterior', () => anterior.ver());
safe('anterior:traer', () => anterior.traer(dir(), file(), photos()));
safe('version', () => version.mirar());
safe('version:abrir', v => shell.openExternal(version.pagina(String(v))));
safe('idioma:elegir', cod => { idioma.elige(cod); menu(); atenta.bandeja(); setTimeout(() => win.reload(), 50); return true; });
safe('recargar', () => { setTimeout(() => win.reload(), 50); return true; });
safe('copias:guardar', async () => { const r = await dialog.showSaveDialog(win, { title: tr('Guardar mis datos'), defaultPath: tr`Mi AV - Agenda Virtual ${new Date().toLocaleDateString('sv')}.agenda`, filters: [{ name: tr('Copia de AV - Agenda Virtual'), extensions: ['agenda'] }] }); if (r.canceled) return false; fs.writeFileSync(r.filePath, copias.empaquetar(file(), photos())); return true; });
safe('copias:abrir', async () => { const r = await dialog.showOpenDialog(win, { title: tr('Abrir una copia'), filters: [{ name: tr('Copia de AV - Agenda Virtual'), extensions: ['agenda'] }], properties: ['openFile'] }); if (r.canceled) return false; copias.abrir(dir(), file(), photos(), fs.readFileSync(r.filePaths[0], 'utf8')); return true; });
safe('ai:check', () => cuenta.check());
safe('ai:login', async p => { const f = cuenta.login(p === 'codex' ? 'codex' : 'claude'); if (process.env.AGENDA_DATOS) return true; const e = await shell.openPath(f); if (e) throw new Error(tr('No he podido abrir la ventana para entrar en tu cuenta.')); return true; });
safe('ai:use', p => ai.use(p));
safe('ai:plan', (p, metas) => ai.plan(p, metas));
// Fotos: la ventana solo maneja identificadores; las direcciones se quedan aquí.
const found = new Map();
safe('fotos:buscar', async (q, ver) => { const l = await fotos.buscar(q); if (found.size > 3000) found.clear(); l.forEach(f => found.set(f.id, f)); return (ver ? await fotos.minis(l.slice(0, 12)) : l).map(({ url, mini, ...f }) => f); });
safe('fotos:bajar', id => { const f = found.get(id); if (!f) throw new Error(tr('Vuelve a buscar esa foto.')); return fotos.bajar(f.url, f.mini); });
safe('fotos:web', u => { if (fotos.webOk(u)) shell.openExternal(u); });
safe('portapapeles', () => { const i = clipboard.readImage(); return i.isEmpty() ? '' : i.toDataURL(); }); // solo cuando la persona pulsa «Pegar» en su mural
safe('fotos:google', q => googleImages(String(q)));
safe('carta', d => carta.calcular(d));
safe('carta:lugares', q => carta.lugares(q));
safe('cfg', () => ({ ai: ai.status(), google: google.status(), correo: correo.status(), cuentas: cuenta.status(), movil: movil.status(), atenta: atenta.estado(), descansan: relevo.estado(), caja: caja.estado() }));
safe('ai:connect', (p, key) => ai.connect(p, key));
safe('ai:model', (p, m) => ai.model(p, m));
safe('ai:remove', p => ai.remove(p));
safe('ai:chat', (p, text, tools) => ai.chat(p, text, tools, runTool));
safe('ai:brief', (p, info) => ai.brief(p, info));
safe('g:client', async () => {
  const r = await dialog.showOpenDialog(win, { title: tr('Elige el archivo JSON de Google'), defaultPath: app.getPath('downloads'), filters: [{ name: 'JSON', extensions: ['json'] }], properties: ['openFile'] });
  if (r.canceled) return false; google.setClient(fs.readFileSync(r.filePaths[0], 'utf8')); return true;
});
safe('g:cancel', () => permiso.cancel());
safe('g:check', a => google.check(a));
safe('g:add', async (calendar, expected, pista) => { const a = await google.add(u => process.env.PRUEBA_GOOGLE && process.env.AGENDA_DATOS ? fetch(u) : shell.openExternal(u), calendar === true, expected, String(pista || '')); win?.focus(); return a; });
safe('g:remove', a => google.remove(a));
// Los demás correos, siempre solo para leer. La contraseña entra por aquí una vez y no vuelve a salir hacia la ventana.
const navega = u => process.env.PRUEBA_MICROSOFT && process.env.AGENDA_DATOS ? fetch(u) : shell.openExternal(u);
safe('correo:mira', a => correo.mira(a));
safe('correo:pon', d => correo.add({ ...d }));
safe('correo:microsoft', id => correo.microsoft(id));
safe('correo:entra', async (pista, misma) => { const a = await correo.entra(navega, pista, misma === true); win?.focus(); return a; });
safe('correo:prueba', a => correo.check(String(a)));
safe('correo:quita', a => correo.remove(String(a)));
safe('g:mails', (q, n) => correo.mails(String(q), n));
safe('g:read', (a, id) => correo.read(String(a), String(id)));
safe('g:events', (a, b) => google.events(a, b));
safe('g:write', (a, id, ev, tag) => google.write(a, id, ev, tag));
safe('g:del', (a, id, tag) => google.del(a, String(id), tag));

// Google Imágenes en una ventana aparte: la persona elige la foto con el botón derecho.
let gwin = null;
function googleImages(q) {
  gwin?.close();
  return new Promise(done => {
    const ses = session.fromPartition('persist:google-imagenes'); ses.setPermissionRequestHandler((_w, _p, cb) => cb(false));
    const title = tr('Botón derecho sobre una foto → Poner en mi vision board'), w = gwin = new BrowserWindow({ parent: win, width: 1100, height: 780, title, icon: path.join(__dirname, 'app', 'icon.png'), webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false } });
    let out = null; w.on('page-title-updated', e => e.preventDefault());
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', (e, u) => { if (!/^https:\/\/([a-z]+\.)*google\.[a-z.]+\//.test(u)) e.preventDefault(); });
    w.webContents.on('context-menu', (_e, m) => { if (m.mediaType !== 'image') return; Menu.buildFromTemplate([{ label: tr('Poner en mi vision board'), click: async () => {
      try { out = /^data:image\/(jpeg|png|webp|gif);base64,/.test(m.srcURL) ? m.srcURL : await fotos.read(await ses.fetch(fotos.safe(m.srcURL))); w.close(); } catch { dialog.showMessageBox(w, { message: tr('Esa foto no se deja copiar. Prueba con otra.') }); }
    } }]).popup({ window: w }); });
    w.on('closed', () => { if (gwin === w) gwin = null; done(out); });
    w.loadURL('https://www.google.com/search?' + new URLSearchParams({ udm: '2', hl: idioma.idioma().cod, q })).catch(() => { });
  });
}

const menu = () => Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate(require('./menu-mac')()) : null);
function create() {
  cuenta.setup(dir(), require('./lib/tools'), runTool); relevo.setup(v => { if (win && !win.isDestroyed()) win.webContents.send('ia', v); });
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 420, minHeight: 560, title: 'AV - Agenda Virtual',
    backgroundColor: '#f8e6d6', show: false,
    icon: path.join(__dirname, 'app', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  win.once('ready-to-show', () => { if (!atenta.escondida()) win.show(); }); atenta.une(win);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(__dirname, 'app', 'index.html'), {hash: process.argv.includes('--av-gmail') ? 'gmail' : ''});
  movil.setup({ pide: pideMovil, foto: id => { try { return foto(id); } catch { return null; } }, cambia: () => pideMovil('emparejado').catch(() => { }) }); ritmo();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_event, argv) => { if (!win || argv.includes(atenta.ARG)) return; if (argv.includes('--av-gmail')) win.webContents.send('gmail:setup'); atenta.muestra(); });
  app.whenReady().then(() => {
    const daily = setInterval(() => {
      try { if (caja.estado().modo !== 'cerrada') copias.hacer(dir(), file()); }
      catch { win?.webContents.send('backup:error'); }
    }, 30 * 60 * 1000);
    daily.unref();
    menu(); atenta.abre(dir()); caja.setup(dir()); create(); });
  app.on('window-all-closed', () => app.quit()); app.on('will-quit', () => { movil.cierra(); cuenta.stop(); });
}
