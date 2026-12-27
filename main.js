const { app, BrowserWindow, ipcMain, shell, Menu, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const ai = require('./lib/ai');
const google = require('./lib/google');

app.commandLine.appendSwitch('lang', 'es');
if (process.env.AGENDA_DATOS) app.setPath('userData', process.env.AGENDA_DATOS); // solo para pruebas

const WEBS = {
  chatgpt: 'https://chatgpt.com/', claude: 'https://claude.ai/', ollama: 'https://ollama.com/download',
  claveClaude: 'https://platform.claude.com/settings/keys', claveOpenai: 'https://platform.openai.com/api-keys',
  gProyecto: 'https://console.cloud.google.com/projectcreate', gGmail: 'https://console.cloud.google.com/apis/library/gmail.googleapis.com', gCalendar: 'https://console.cloud.google.com/apis/library/calendar-json.googleapis.com',
  gPermiso: 'https://console.cloud.google.com/auth/overview', gPublicar: 'https://console.cloud.google.com/auth/audience', gCliente: 'https://console.cloud.google.com/auth/clients', tiimo: 'https://www.tiimoapp.com/faq/calendar-import'
};
const dir = () => app.getPath('userData');
const file = () => path.join(dir(), 'agenda.json');
const photos = () => path.join(dir(), 'fotos');
const okId = id => /^[a-z0-9]{1,40}$/.test(String(id));
let win;

function write(target, text) { // escritura segura: nunca deja el archivo a medias
  fs.writeFileSync(target + '.tmp', text);
  fs.renameSync(target + '.tmp', target);
}
function load() {
  for (const f of [file(), file() + '.copia']) {
    if (!fs.existsSync(f)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (f === file()) fs.copyFileSync(f, file() + '.copia');
      return data;
    } catch {
      fs.copyFileSync(f, `${f}.danado-${Date.now()}`); // se conserva por si se puede recuperar
    }
  }
  return null;
}

ipcMain.handle('load', () => load());
ipcMain.on('save', (e, text) => {
  try { JSON.parse(text); write(file(), text); e.returnValue = true; } catch { e.returnValue = false; }
});
ipcMain.handle('photo:get', (_e, id) => {
  const f = path.join(photos(), `${id}.jpg`);
  return okId(id) && fs.existsSync(f) ? 'data:image/jpeg;base64,' + fs.readFileSync(f, 'base64') : null;
});
ipcMain.handle('photo:set', (_e, id, url) => {
  const head = 'data:image/jpeg;base64,';
  if (!okId(id) || !String(url).startsWith(head)) return false;
  fs.mkdirSync(photos(), { recursive: true });
  fs.writeFileSync(path.join(photos(), `${id}.jpg`), Buffer.from(url.slice(head.length), 'base64'));
  return true;
});
ipcMain.handle('open', (_e, name) => Object.hasOwn(WEBS, name) && shell.openExternal(WEBS[name]));

// Conexiones. Cada respuesta es { ok } o { error } con un texto que se puede enseñar tal cual.
const safe = (name, fn) => ipcMain.handle(name, async (_e, ...a) => { try { return { ok: await fn(...a) ?? null }; } catch (e) { return { error: e.message }; } });
let toolId = 0; const waiting = new Map();
ipcMain.on('tool:done', (_e, id, r) => { waiting.get(id)?.(r); waiting.delete(id); });
const runTool = (name, input) => new Promise((res, rej) => { // las acciones las valida y ejecuta la ventana
  const id = ++toolId; waiting.set(id, r => r.error ? rej(new Error(r.error)) : res(r.ok)); win.webContents.send('tool:run', id, name, input);
});
safe('cfg', () => ({ ai: ai.status(), google: google.status() }));
safe('ai:connect', (p, key) => ai.connect(p, key));
safe('ai:model', (p, m) => ai.model(p, m));
safe('ai:remove', p => ai.remove(p));
safe('ai:chat', (p, text, tools) => ai.chat(p, text, tools, runTool));
safe('ai:brief', (p, info) => ai.brief(p, info));
safe('g:client', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elige el archivo JSON de Google', filters: [{ name: 'JSON', extensions: ['json'] }], properties: ['openFile'] });
  if (r.canceled) return false; google.setClient(fs.readFileSync(r.filePaths[0], 'utf8')); return true;
});
safe('g:add', async () => { const a = await google.add(u => process.env.PRUEBA_GOOGLE && process.env.AGENDA_DATOS ? fetch(u) : shell.openExternal(u)); win.focus(); return a; });
safe('g:remove', a => google.remove(a));
safe('g:mails', (q, n) => google.mails(String(q), n));
safe('g:read', (a, id) => google.read(a, String(id)));
safe('g:events', (a, b) => google.events(a, b));
safe('g:write', (a, id, ev) => google.write(a, id, ev));
safe('g:del', (a, id) => google.del(a, String(id)));

function create() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 420, minHeight: 560, title: 'Agenda 2027',
    backgroundColor: '#f8e6d6', show: false,
    icon: path.join(__dirname, 'app', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate(require('./menu-mac')) : null); create(); });
  app.on('window-all-closed', () => app.quit());
}
