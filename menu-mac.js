// En Mac, copiar, pegar, deshacer, ocultar y salir dependen del menú superior.
module.exports = [
  { label: 'AV - Agenda Virtual', submenu: [
    { role: 'about', label: 'Acerca de AV - Agenda Virtual' }, { type: 'separator' },
    { role: 'hide', label: 'Ocultar AV - Agenda Virtual' }, { role: 'hideOthers', label: 'Ocultar otros' }, { role: 'unhide', label: 'Mostrar todo' },
    { type: 'separator' }, { role: 'quit', label: 'Salir de AV - Agenda Virtual' }] },
  { label: 'Edición', submenu: [
    { role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' },
    { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }] },
  { label: 'Ventana', submenu: [
    { role: 'minimize', label: 'Minimizar' }, { role: 'togglefullscreen', label: 'Pantalla completa' }, { role: 'close', label: 'Cerrar' }] }
];
