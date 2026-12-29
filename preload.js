const { contextBridge, ipcRenderer: ipc } = require('electron');
const on = name => async (...a) => { const r = await ipc.invoke(name, ...a); if (r.error) throw new Error(r.error); return r.ok; };
const atiende = canal => fn => ipc.on(canal, async (_e, id, name, input) => { let r; try { r = { ok: await fn(name, input) }; } catch (e) { r = { error: e.message }; } ipc.send('tool:done', id, r); });
contextBridge.exposeInMainWorld('api', {
  load: () => ipc.invoke('load'), save: text => ipc.sendSync('save', text),
  photo: id => ipc.invoke('photo:get', id), setPhoto: (id, url) => ipc.invoke('photo:set', id, url), open: name => ipc.invoke('open', name),
  cfg: on('cfg'), aiConnect: on('ai:connect'), aiModel: on('ai:model'), aiRemove: on('ai:remove'), chat: on('ai:chat'), brief: on('ai:brief'), aiCheck: on('ai:check'), aiLogin: on('ai:login'), aiUse: on('ai:use'), plan: on('ai:plan'), week: on('ai:semana'), year: on('ai:anual'), interview: on('ai:entrevista'), vision: on('ai:tablero'), pickPhotos: on('ai:elegir'), aiStop: on('ai:stop'), aiNew: on('ai:nueva'), version: on('version'), update: on('version:instalar'), onUpdate: fn => ipc.on('version:va', (_e, p) => fn(p)),
  copies: on('copias'), copy: on('copias:hacer'), copyBack: on('copias:volver'), reload: on('recargar'), copySave: on('copias:guardar'), copyOpen: on('copias:abrir'),
  bankFile: on('fin:abrir'),
  findPhotos: on('fotos:buscar'), getPhoto: on('fotos:bajar'), photoWeb: on('fotos:web'), googlePhotos: on('fotos:google'), chart: on('carta'), places: on('carta:lugares'),
  gClient: on('g:client'), gAdd: on('g:add'), gRemove: on('g:remove'), mails: on('g:mails'), readMail: on('g:read'), events: on('g:events'), writeEvent: on('g:write'), delEvent: on('g:del'),
  phoneSet: on('movil:poner'), phonePair: on('movil:emparejar'), phoneRemove: on('movil:quitar'), onPhone: atiende('movil:pide'),
  onTool: atiende('tool:run')
});
