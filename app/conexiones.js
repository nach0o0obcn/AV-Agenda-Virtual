'use strict';
// Mismo panel en la bienvenida y en Ajustes. Los secretos se gestionan en el proceso principal.
let googleBusy = '', googleNote = '', removeAccount = '', addCalendar = false;
function gmailWelcome() {
  return tr`<div class="gmailWelcome">
    <strong>¿Quieres conectar tus cuentas de Gmail?</strong>
    <p id="gmailCount">Opcional · Solo lectura. Puedes hacerlo más tarde en Ajustes → Conexiones.</p>
    <button id="startGmail" type="button" class="soft">Conectar Gmail</button>
  </div>`;
}
function updateGmailWelcome() {
  if (!$('gmailCount')) return;
  const n = conf.google.accounts.length;
  $('gmailCount').textContent = n ? tr`${n === 1 ? tr('1 cuenta conectada') : tr`${n} cuentas conectadas`} · Puedes añadir más.` :
    tr('Opcional · Solo lectura. Puedes hacerlo más tarde en Ajustes → Conexiones.');
  $('startGmail').textContent = n ? tr('Gestionar cuentas') : tr('Conectar Gmail');
}
function openConnections() {
  if (!S || ($('set').open && tab !== 'google')) return;
  tab = 'google'; paneMsg = ''; openSettings();
}
api.onGmailSetup(openConnections);
function connectionsPane() {
  const {client, accounts: mail} = conf.google;
  const disabled = googleBusy ? 'disabled' : '';
  const row = a => {
    const cal = accounts.includes(a);
    return tr`<div class="gmailRow">
      <strong>${esc(a)}</strong><small>Gmail · Solo lectura${cal?tr('　+ Calendar · Edición'):''}</small>
      <div class="gmailActions">
        <button class="soft" data-gcheck="${esc(a)}" ${disabled}>Probar</button>
        <button class="soft" data-grenew="${esc(a)}" ${disabled}>Reconectar</button>
        ${cal?'':tr`<button class="soft" data-gupgrade="${esc(a)}" ${disabled}>Añadir Calendar</button>`}
        <button class="txt" data-gdel="${esc(a)}" ${disabled}>Desconectar</button>
      </div>
      ${removeAccount===a?tr`<p>Se quitará esta conexión en AV y se solicitará a Google que revoque el permiso. Se mantienen tus tareas y resúmenes guardados.</p>
      <div class="gmailActions"><button class="soft" data-gremove="${esc(a)}">Confirmar desconexión</button><button class="txt" id="gKeep">Cancelar</button></div>`:''}
    </div>`;
  };
  return tr`<div class="gmailPanel">
    <h3>Cuentas de Gmail</h3>
    <p>AV busca tareas en tus mensajes recientes. Puede leer el correo, sin enviar ni borrar mensajes.</p>
    <p class="note">${S.sec.read?tr('Has permitido a la IA consultar el correo de todas las cuentas.'):tr('El acceso de la IA al correo está desactivado.')} <button class="txt" data-tab="sec">Revisar permiso</button></p>
    ${googleNote ? '<p class="gmailNote" role="status">'+esc(googleNote)+'</p>':''}
    ${googleBusy==='auth'?tr('<button class="soft" id="gCancel">Cancelar conexión</button>'):''}
    ${mail.map(row).join('')}
    ${client?tr`<label class="gmailOption"><input type="checkbox" id="gCalendar" ${addCalendar?'checked':''} ${disabled}>Incluir Google Calendar para esta cuenta</label>
      <p class="note">Calendar permite consultar, crear, editar y borrar citas. Puedes añadirlo después.</p>
      <button class="go" id="gadd" ${disabled}>${mail.length?tr('Añadir otra cuenta de Gmail'):tr('Conectar Gmail')}</button>
      <p class="note">Elige tu cuenta en el navegador de Google. Vuelve aquí para comprobar el resultado.</p>`:''}
    <details ${client?'':'open'}><summary>${client?tr('Configuración de Google'):tr('Preparar el acceso a Google · Una sola vez')}</summary>
      <p>AV necesita un archivo de cliente OAuth de escritorio. Sirve para todas tus cuentas.</p>
      <button class="soft" id="gfile" ${disabled}>${client?tr('Cambiar JSON de Google'):tr('Elegir JSON de Google')}</button>
      <details><summary>¿Cómo consigo el archivo?</summary>
        <ol><li>${link('gProyecto',tr('Crea un proyecto'))} en Google Cloud o selecciona uno tuyo.</li>
        <li>Activa ${link('gGmail','Gmail API')} y, si usas el calendario, ${link('gCalendar','Google Calendar API')}.</li>
        <li>Configura ${link('gPermiso','Google Auth Platform')}. Si está en pruebas, incluye tus direcciones en ${link('gPublicar',tr('Usuarios de prueba'))}.</li>
        <li>${link('gCliente',tr('Crea un cliente OAuth'))} de tipo «Aplicación de escritorio» y descarga el JSON. No compartas el archivo.</li></ol>
      </details>
    </details>
    <h3>Otros conectores y API</h3>
    <p class="note">Puedes usar cuentas compatibles, claves API de OpenAI y Anthropic o un modelo local con Ollama. Las API de pago son opcionales.</p>
    <button id="gProviders" class="soft" data-tab="ia">Gestionar IA y claves API</button>
  </div>`;
}

async function googleAction(kind, action) {
  if (googleBusy) return;
  googleBusy=kind; paneMsg=''; removeAccount='';
  googleNote=kind==='auth'?tr('Esperando tu autorización en Google…'):tr('Un momento…');
  drawPane();
  let changed=false;
  try {
    googleNote=await action();
    changed=kind==='auth' || kind==='remove';
    if (kind==='auth') addCalendar=false;
  } catch(e) { paneMsg=e.message; googleNote=''; }
  finally {
    googleBusy='';
    await refreshConf(); updateGmailWelcome();
  }
  if (changed) {
    events=events.filter(e=>accounts.includes(e.a)); drawCal(); drawDay();
    lastMail=0;
    if (S.onb) secretary(true);
  }
}
function connectGmail(calendar,expected='') {
  return googleAction('auth',async()=>{
    const email=await api.gAdd(calendar,expected);
    return tr`${email} · Conexión confirmada con Google.`;
  });
}
document.addEventListener('change',e=>{
  if(e.target.id==='gCalendar') addCalendar=e.target.checked;
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b) return;
  const d=b.dataset;
  if (b.id==='startGmail') openConnections();
  else if (b.id==='gProviders') { const more=$('pane').querySelector('details.more'); if(more) more.open=true; }
  else if (b.id==='gfile') googleAction('file',async()=>await api.gClient()?tr('Archivo configurado. Ya puedes iniciar sesión.'):'');
  else if (b.id==='gadd') connectGmail(addCalendar);
  else if (b.id==='gCancel') api.gCancel();
  else if (d.grenew) connectGmail(accounts.includes(d.grenew),d.grenew);
  else if (d.gupgrade) connectGmail(true,d.gupgrade);
  else if (d.gcheck) googleAction('check',async()=>d.gcheck+' · '+await api.gCheck(d.gcheck));
  else if (d.gdel || b.id==='gKeep') {removeAccount=d.gdel||'';drawPane();}
  else if (d.gremove) googleAction('remove',async()=>await api.gRemove(d.gremove) ?
    tr('Cuenta desconectada.') : tr('Cuenta quitada de AV. No pudimos confirmar la revocación en Google. Revisa los permisos en tu cuenta de Google.'));
});
$('set').addEventListener('close',()=>{
  if(googleBusy==='auth') api.gCancel();
  removeAccount=''; addCalendar=false; googleNote=''; paneMsg='';
  updateGmailWelcome();
});
