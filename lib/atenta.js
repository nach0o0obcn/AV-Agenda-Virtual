// AV siempre atenta: arrancar con el ordenador, seguir junto al reloj y dar avisos del sistema. Lo que toca el ordenador solo se activa cuando la persona lo pide.
const { app, Tray, Menu, Notification, nativeImage } = require('electron');
const fs = require('fs'), path = require('path'), { tr } = require('./idioma');
// En las pruebas no se toca nada del ordenador: ni el arranque de Windows ni los avisos de verdad.
const prueba = !!process.env.AGENDA_DATOS && !process.env.PRUEBA_REAL, win32 = process.platform === 'win32';
const ID = 'local.av.agendavirtual', CLSID = '{6D0E6C1B-3C0B-4B7A-9C52-7E1B5A2F84D3}', ARG = '--av-inicio', ICONO = path.join(__dirname, '..', 'app', 'icon.png'), VENTANA = { path: process.execPath, args: [ARG] };
let donde = '', d = {}, tray = null, ventana = () => null, saliendo = false, escondida = false, vista = true;
const vivos = new Map(), falso = { avisos: [] }; // sin guardar los avisos, el sistema los olvida y el botón deja de responder

const hoy = () => new Date().toLocaleDateString('sv'), guarda = () => { fs.writeFileSync(donde + '.tmp', JSON.stringify(d)); fs.renameSync(donde + '.tmp', donde); };
const puede = () => prueba || !!process.env.PRUEBA_REAL || (app.isPackaged && process.platform !== 'linux');
function inicio() { // lo que diga el ordenador: también se puede quitar desde el Administrador de tareas
  if (prueba) return !!d.inicio; if (!puede()) return false; const s = app.getLoginItemSettings(VENTANA); return s.openAtLogin && (!win32 || s.executableWillLaunchAtLogin);
}
const silencio = () => d.silencio === hoy(), viva = () => !!d.cerrar || escondida;

function muestra() { const w = ventana(); if (!w || w.isDestroyed()) return; escondida = false; if (w.isMinimized()) w.restore(); w.show(); w.focus(); bandeja(); }
function bandeja() { // el icono junto al reloj, solo mientras hace falta
  if (!viva()) { tray?.destroy(); tray = null; return; }
  if (!tray) try {
    const i = nativeImage.createFromPath(ICONO), n = i.resize({ width: 16, height: 16, quality: 'best' }); for (const e of [1.25, 1.5, 2]) n.addRepresentation({ scaleFactor: e, buffer: i.resize({ width: 16 * e, height: 16 * e, quality: 'best' }).toPNG() });
    tray = new Tray(n); tray.setToolTip('AV - Agenda Virtual'); if (win32) tray.on('click', muestra);
  } catch { tray = null; return; }
  tray.setContextMenu(Menu.buildFromTemplate(opciones()));
}
const opciones = () => [
  { label: tr('Abrir AV'), click: muestra }, { label: tr('Mi día'), click: () => { muestra(); ventana()?.webContents.send('aviso', 'dia', -1); } }, { type: 'separator' },
  { label: tr('Silenciar los avisos hasta mañana'), type: 'checkbox', checked: silencio(), click: () => poner('silencio', !silencio()) }, { type: 'separator' },
  { label: tr('Salir de AV - Agenda Virtual'), click: () => app.quit() }];

function poner(k, v) {
  if (k === 'inicio') {
    if (!puede()) throw new Error(tr('Arrancar con el ordenador solo funciona con AV instalada.'));
    if (prueba) d.inicio = !!v; else { app.setLoginItemSettings({ openAtLogin: !!v, ...VENTANA }); if (inicio() !== !!v) throw new Error(tr('El ordenador no me ha dejado cambiar el arranque. Revisa sus aplicaciones de inicio.')); }
  } else if (k === 'cerrar') d.cerrar = !!v; else if (k === 'silencio') d.silencio = v ? hoy() : ''; else return;
  guarda(); bandeja(); ventana()?.webContents.send('atenta');
}

// Un aviso del sistema. Pulsar el texto abre AV; pulsar un botón hace lo que dice sin abrirla.
function avisa({ id, t, x, b = [] }, siempre = false) {
  if (!siempre && silencio()) return Promise.resolve(false);
  id = String(id).slice(-60); const o = { id, title: String(t).slice(0, 80), body: String(x || '').slice(0, 240), icon: ICONO, actions: b.slice(0, 3).map(t => ({ type: 'button', text: String(t).slice(0, 40) })) };
  const pulsa = n => { vivos.delete(id); if (n < 0) muestra(); ventana()?.webContents.send('aviso', id, n); };
  if (prueba) { falso.avisos.push({ ...o, pulsa }); return Promise.resolve(true); }
  if (!Notification.isSupported()) return Promise.reject(new Error(tr('El ordenador no ha dejado enseñar el aviso. Revisa sus ajustes de notificaciones.')));
  return new Promise((res, rej) => {
    vivos.get(id)?.close(); const n = new Notification(o); vivos.set(id, n); if (vivos.size > 30) vivos.delete(vivos.keys().next().value);
    n.on('click', () => pulsa(-1)); n.on('action', (e, i) => pulsa(e.actionIndex ?? i)); n.on('show', () => res(true));
    n.on('failed', () => { vivos.delete(id); rej(new Error(tr('El ordenador no ha dejado enseñar el aviso. Revisa sus ajustes de notificaciones.'))); }); setTimeout(res, 6000, false).unref(); n.show();
  });
}

function mira(guardada) { // la ventana sabe si la persona la tiene delante, para avisar solo cuando no
  const w = ventana(); if (!w || w.isDestroyed()) return; const v = w.isVisible() && !w.isMinimized() && (prueba || w.isFocused()); if (v === vista && !guardada) return; vista = v; w.webContents.send('mira', v, !!guardada);
}
module.exports = {
  ARG, avisa, poner, muestra, bandeja, mira: () => vista, escondida: () => escondida,
  estado: () => ({ puede: puede(), inicio: inicio(), cerrar: !!d.cerrar, silencio: silencio() }),
  abre: carpeta => { // antes de crear la ventana
    donde = path.join(carpeta, 'atenta.json'); try { d = JSON.parse(fs.readFileSync(donde, 'utf8')) || {}; } catch { d = {}; }
    if (win32 && !prueba && puede()) { app.setAppUserModelId(ID); app.setToastActivatorCLSID(CLSID); }
    escondida = process.argv.includes(ARG) || (process.platform === 'darwin' && puede() && !prueba && app.getLoginItemSettings().wasOpenedAtLogin); vista = !escondida;
    app.on('before-quit', () => { saliendo = true; for (const n of vivos.values()) n.close(); vivos.clear(); }); app.on('activate', muestra);
    if (prueba) globalThis.ATENTA = { falso, opciones, tray: () => tray };
  },
  une: w => { // la ventana ya existe
    ventana = () => w; for (const e of ['focus', 'blur', 'show', 'hide', 'minimize', 'restore']) w.on(e, () => mira()); for (const e of ['query-session-end', 'session-end']) w.on(e, () => { saliendo = true; });
    // Chromium frena los relojes de una ventana escondida; este no. Al empezar cada minuto, AV mira qué toca aunque nadie la vea.
    const tic = () => setTimeout(() => { if (w.isDestroyed()) return; if (!vista) w.webContents.send('tic'); tic(); }, 60100 - Date.now() % 60000).unref(); tic();
    w.on('close', e => {
      if (saliendo || !d.cerrar || !tray) return; e.preventDefault(); w.hide(); mira(true); if (d.visto) return; d.visto = true; guarda();
      avisa({ id: 'reloj', t: tr('Sigo atenta, junto al reloj'), x: tr`Para cerrarme del todo, pulsa mi icono con el botón derecho y elige «${tr('Salir de AV - Agenda Virtual')}».` }, true).catch(() => { });
    }); bandeja();
  }
};
