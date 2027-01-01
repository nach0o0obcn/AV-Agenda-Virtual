// En Mac, copiar, pegar, deshacer, ocultar y salir dependen del menú superior.
const { tr } = require('./lib/idioma');
module.exports = () => [
  { label: 'AV - Agenda Virtual', submenu: [
    { role: 'about', label: tr('Acerca de AV - Agenda Virtual') }, { type: 'separator' },
    { role: 'hide', label: tr('Ocultar AV - Agenda Virtual') }, { role: 'hideOthers', label: tr('Ocultar otros') }, { role: 'unhide', label: tr('Mostrar todo') },
    { type: 'separator' }, { role: 'quit', label: tr('Salir de AV - Agenda Virtual') }] },
  { label: tr('Edición'), submenu: [
    { role: 'undo', label: tr('Deshacer') }, { role: 'redo', label: tr('Rehacer') }, { type: 'separator' },
    { role: 'cut', label: tr('Cortar') }, { role: 'copy', label: tr('Copiar') }, { role: 'paste', label: tr('Pegar') }, { role: 'selectAll', label: tr('Seleccionar todo') }] },
  { label: tr('Ventana'), submenu: [
    { role: 'minimize', label: tr('Minimizar') }, { role: 'togglefullscreen', label: tr('Pantalla completa') }, { role: 'close', label: tr('Cerrar') }] }
];
