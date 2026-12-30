// Claves y permisos: cifrados con el almacén del sistema (Windows DPAPI / Llavero de Mac). Nunca pasan a la ventana.
const { tr } = require('./idioma');
const { app, safeStorage } = require('electron');
const fs = require('fs'), path = require('path');
const file = () => path.join(app.getPath('userData'), 'conexiones.bin');
let data;
exports.get = () => {
  if (process.platform === 'linux' && process.env.AGENDA_DATOS) safeStorage.setUsePlainTextEncryption(true); // solo pruebas
  if (data) return data;
  if (!fs.existsSync(file())) return data = {};
  try { data = JSON.parse(safeStorage.decryptString(fs.readFileSync(file()))); }
  catch { data = {}; try { fs.copyFileSync(file(), `${file()}.danado-${Date.now()}`); } catch { } } // no se pisa: puede volver a abrirse más tarde
  return data;
};
exports.save = () => {
  if (!safeStorage.isEncryptionAvailable()) throw new Error(tr('Este ordenador no permite guardar claves de forma segura.'));
  const f = file(); fs.writeFileSync(f + '.tmp', safeStorage.encryptString(JSON.stringify(data))); fs.renameSync(f + '.tmp', f);
};
