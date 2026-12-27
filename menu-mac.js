// En Mac, copiar, pegar, deshacer, ocultar y salir dependen del menú superior.
module.exports = [
  { label: 'Agenda 2027', submenu: [
    { role: 'about', label: 'Acerca de Agenda 2027' }, { type: 'separator' },
    { role: 'hide', label: 'Ocultar Agenda 2027' }, { role: 'hideOthers', label: 'Ocultar otros' }, { role: 'unhide', label: 'Mostrar todo' },
    { type: 'separator' }, { role: 'quit', label: 'Salir de Agenda 2027' }] },
  { label: 'Edición', submenu: [
    { role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' },
    { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }] },
  { label: 'Ventana', submenu: [
    { role: 'minimize', label: 'Minimizar' }, { role: 'togglefullscreen', label: 'Pantalla completa' }, { role: 'close', label: 'Cerrar' }] }
];
