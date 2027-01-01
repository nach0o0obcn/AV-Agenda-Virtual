const { contextBridge, ipcRenderer: ipc } = require('electron');
const on = name => async (...a) => { const r = await ipc.invoke(name, ...a); if (r.error) throw new Error(r.error); return r.ok; };
const atiende = canal => fn => ipc.on(canal, async (_e, id, name, input) => { let r; try { r = { ok: await fn(name, input) }; } catch (e) { r = { error: e.message }; } ipc.send('tool:done', id, r); });
contextBridge.exposeInMainWorld('api', {
  idioma: ipc.sendSync('idioma'), pais: ipc.sendSync('pais'), looking: ipc.sendSync('mira'), language: on('idioma:elegir'),
  load: () => ipc.invoke('load'), save: text => ipc.sendSync('save', text),
  photo: id => ipc.invoke('photo:get', id), setPhoto: (id, url) => ipc.invoke('photo:set', id, url), open: name => ipc.invoke('open', name),
  cfg: on('cfg'), aiConnect: on('ai:connect'), aiModel: on('ai:model'), aiRemove: on('ai:remove'), chat: on('ai:chat'), brief: on('ai:brief'), aiCheck: on('ai:check'), aiLogin: on('ai:login'), aiUse: on('ai:use'), plan: on('ai:plan'), week: on('ai:semana'), year: on('ai:anual'), solAsk: on('ai:preguntas'), solRefine: on('ai:afinar'), pickPhotos: on('ai:elegir'), solTalk: on('ai:sol'), aiStop: on('ai:stop'), aiNew: on('ai:nueva'), aiWake: on('ai:despierta'), onAI: fn => ipc.on('ia', (_e, v) => fn(v)),
  copies: on('copias'), copy: on('copias:hacer'), copyBack: on('copias:volver'), copyMissing: on('copias:faltan'), reload: on('recargar'), box: on('caja'), copyText: on('copiar'), oldData: on('anterior'), bringOld: on('anterior:traer'), version: on('version'), openVersion: on('version:abrir'), copySave: on('copias:guardar'), copyOpen: on('copias:abrir'),
  findPhotos: on('fotos:buscar'), getPhoto: on('fotos:bajar'), photoWeb: on('fotos:web'), clipPhoto: on('portapapeles'), googlePhotos: on('fotos:google'), chart: on('carta'), places: on('carta:lugares'),
  onGmailSetup: fn => ipc.on('gmail:setup', () => fn()), gCancel: on('g:cancel'), gCheck: on('g:check'), gClient: on('g:client'), gAdd: on('g:add'), gRemove: on('g:remove'), mails: on('g:mails'), readMail: on('g:read'), mailLook: on('correo:mira'), mailAdd: on('correo:pon'), mailApp: on('correo:microsoft'), mailEnter: on('correo:entra'), mailCheck: on('correo:prueba'), mailRemove: on('correo:quita'), events: on('g:events'), writeEvent: on('g:write'), delEvent: on('g:del'),
  attentive: on('atenta:poner'), notify: on('atenta:avisa'), testNotice: on('atenta:prueba'), onNotice: fn => ipc.on('aviso', (_e, id, n) => fn(id, n)), onLook: fn => ipc.on('mira', (_e, v, guardada) => fn(v, guardada)), onTick: fn => ipc.on('tic', () => fn()), onAttentive: fn => ipc.on('atenta', () => fn()),
  onBackupError: fn => ipc.on('backup:error', () => fn()),
  phoneSet: on('movil:poner'), phonePair: on('movil:emparejar'), phoneRemove: on('movil:quitar'), onPhone: atiende('movil:pide'),
  onTool: atiende('tool:run')
});
