'use strict';
// Mismo panel en la bienvenida y en Ajustes. Los secretos se gestionan en el proceso principal.
let googleBusy = '', googleNote = '', removeAccount = '', addCalendar = false, paso = null, escrito = '', donde = ''; // «paso»: el correo que se está añadiendo; «escrito»: la dirección, para no borrarla si hay un fallo; «donde»: la ficha en la que se ha pulsado
const buzones = () => [...conf.google.accounts, ...conf.correo.cuentas.map(x => x.a)]; // todas las direcciones conectadas
const perdida = a => !!conf.google.perdidas?.includes(a) || conf.correo.cuentas.some(x => x.a === a && x.perdida); // está guardada, pero AV ya no puede leerla
// Junto a cada dirección se ve si AV puede leerla. «si»: conectada · «falta»: a medias · «no»: ha perdido el acceso
const cabeza = (a, e, t) => `<div class="cCab"><strong>${esc(a)}</strong>${e ? `<span class="estado ${e}">${t}</span>` : ''}</div>`;
const puesta = a => perdida(a) ? cabeza(a, 'no', tr('Sin acceso')) : cabeza(a, 'si', tr('Conectado'));
const arregla = (a, boton) => perdida(a) ? tr`<p>AV ya no puede leer este correo. Pulsa «${boton}». Si no funciona, desconéctalo y vuelve a añadirlo.</p>` : '';
// El resultado sale en la ficha en la que se ha pulsado. Arriba del todo podía quedar fuera de la vista, y parecía que no pasaba nada
const aviso = ficha => ficha !== donde || !(paneMsg || googleNote) ? '' : `<div class="cAviso">${paneMsg ? `<p class="err" role="alert">${esc(paneMsg)}</p>` : `<p class="gmailNote" role="status">${esc(googleNote)}</p>`}${googleBusy === 'auth' ? tr('<button type="button" class="soft" id="gCancel">Cancelar conexión</button>') : ''}</div>`;
function gmailWelcome() {
  return tr`<div class="gmailWelcome">
    <strong>¿Quieres conectar tus correos?</strong>
    <p>Gmail, Outlook, iCloud, Yahoo o tu propio dominio.</p>
    <p id="gmailCount">Opcional · Solo lectura. Puedes hacerlo más tarde en Ajustes → Conexiones.</p>
    <button id="startGmail" type="button" class="soft">Conectar mis correos</button>
  </div>`;
}
function updateGmailWelcome() {
  if (!$('gmailCount')) return;
  const n = buzones().length;
  $('gmailCount').textContent = n ? tr`${n === 1 ? tr('1 cuenta conectada') : tr`${n} cuentas conectadas`} · Puedes añadir más.` :
    tr('Opcional · Solo lectura. Puedes hacerlo más tarde en Ajustes → Conexiones.');
  $('startGmail').textContent = n ? tr('Gestionar cuentas') : tr('Conectar mis correos');
}
function openConnections() {
  if (!S || ($('set').open && tab !== 'google')) return;
  tab = 'google'; paneMsg = ''; openSettings();
}
api.onGmailSetup(openConnections);
function connectionsPane() {
  const mail = conf.google.accounts;
  const disabled = googleBusy ? 'disabled' : '';
  if (donde!=='nuevo' && !buzones().includes(donde)) donde=''; // esa ficha ya no está
  const row = a => {
    const cal = accounts.includes(a);
    return tr`<div class="gmailRow" data-ficha="${esc(a)}">
      ${puesta(a)}<small>${'Gmail'} · Solo lectura${cal?tr('　+ Calendar · Edición'):''}</small>${arregla(a,tr('Reconectar'))}
      <div class="gmailActions">
        <button class="soft" data-gcheck="${esc(a)}" ${disabled}>Probar</button>
        <button class="${perdida(a)?'go':'soft'}" data-grenew="${esc(a)}" ${disabled}>Reconectar</button>
        ${cal||perdida(a)?'':tr`<button class="soft" data-gupgrade="${esc(a)}" ${disabled}>Añadir Calendar</button>`}
        <button class="txt" data-gdel="${esc(a)}" ${disabled}>Desconectar</button>
      </div>
      ${removeAccount===a?tr`<p>Se quitará esta conexión en AV y se solicitará a Google que revoque el permiso. Se mantienen tus tareas y resúmenes guardados.</p>
      <div class="gmailActions"><button class="soft" data-gremove="${esc(a)}">Confirmar desconexión</button><button class="txt" id="gKeep">Cancelar</button></div>`:''}${aviso(a)}
    </div>`;
  };
  const otra = x => tr`<div class="gmailRow" data-ficha="${esc(x.a)}">
      ${puesta(x.a)}<small>${esc(x.n || x.host)} · Solo lectura${''}</small>${arregla(x.a,x.t==='microsoft'?tr('Reconectar'):tr('Cambiar contraseña'))}
      <div class="gmailActions">
        <button class="soft" data-cprueba="${esc(x.a)}" ${disabled}>Probar</button>
        <button class="${x.perdida?'go':'soft'}" data-ccambia="${esc(x.a)}" ${disabled}>${x.t==='microsoft'?tr('Reconectar'):tr('Cambiar contraseña')}</button>
        <button class="txt" data-gdel="${esc(x.a)}" ${disabled}>Desconectar</button>
      </div>
      ${removeAccount===x.a?tr`<p>Se quitará de AV con su contraseña o su permiso. Se mantienen tus tareas y resúmenes guardados.</p>${x.t==='microsoft'||x.clave?tr`<p>Para cerrar del todo el acceso, anúlalo también en la web de tu proveedor.</p>${link(x.clave||'msPermisos',tr('Abre la página de seguridad de tu cuenta'))}`:''}
      <div class="gmailActions"><button class="soft" data-cquita="${esc(x.a)}">Confirmar desconexión</button><button class="txt" id="gKeep">Cancelar</button></div>`:''}${aviso(x.a)}
    </div>`;
  return tr`<div class="gmailPanel">
    <h3>Tus correos</h3>
    <p>AV busca tareas en tus mensajes recientes. Puede leer el correo, sin enviar ni borrar mensajes.</p>
    ${buzones().length?tr`<p class="note">${S.sec.read?tr('Has permitido a la IA consultar el correo de todas las cuentas.'):tr('El acceso de la IA al correo está desactivado.')} <button class="txt" data-tab="sec">Revisar permiso</button></p>`:tr('<p><b>Aún no hay correo conectado.</b></p>')}
    ${aviso('')}
    ${mail.map(row).join('')}${conf.correo.cuentas.map(otra).join('')}
    <h3>Añadir un correo</h3>
    <form id="cform" class="cform" data-ficha="nuevo" novalidate><input type="email" id="cEmail" aria-label="Tu dirección de correo" placeholder="${'ana@example.com'}" autocomplete="off" spellcheck="false" maxlength="200" value="${esc(escrito)}" ${disabled}><button class="go" ${disabled}>Continuar</button></form>
    ${paso?pasoHtml(disabled):aviso('nuevo')+tr('<p class="note">Gmail, Outlook, iCloud, Yahoo o tu propio dominio.</p><p class="note">Con Gmail puedes incluir también tu Google Calendar.</p>')}
  </div>`;
}

// Lo que hay que hacer y, aparte, lo que va después del resultado: notas y ayuda.
// Gmail: un archivo de permiso por cuenta, que la persona crea en Google en modo personal. «mismo»: usar en esta el que ya había
function googleHtml(p,disabled) {
  const {client,nuevo}=conf.google, listo=client&&(nuevo||p.mismo);
  const guia=tr`<ol class="cGuia"><li><button type="button" class="go" data-open="gPersonal">Abrir la página de Google</button><p>Elige ${'<b>'+esc(p.a)+'</b>'}, deja «App de escritorio», acepta las condiciones y pulsa «Continuar».</p><p class="note">Si es tu primera vez en Google Cloud, antes te pedirá tu país y aceptar sus condiciones. No necesitas la prueba gratis que ofrece arriba: pide una tarjeta.</p></li>
      <li><p>Pulsa «Descargar JSON» antes de cerrar esa ventana. Google no lo ofrece después.</p></li>
      <li><button type="button" class="soft" id="gfile" ${disabled}>Elegir el archivo</button><p>Estará en tus descargas. No lo compartas y bórralo cuando termines.</p></li></ol>
    ${client&&!listo?tr`<button type="button" class="txt" id="gmismo" ${disabled}>Usar el archivo que ya tengo</button>`:''}`, otra=tr`<details><summary>Otra forma, paso a paso</summary>
      <ol><li>${link('gProyecto',tr('Crea un proyecto'))} en Google Cloud o selecciona uno tuyo.</li>
      <li>Activa ${link('gGmail','Gmail API')} y, si usas el calendario, ${link('gCalendar','Google Calendar API')}.</li>
      <li>Configura ${link('gPermiso','Google Auth Platform')}. Si está en pruebas, incluye tus direcciones en ${link('gPublicar',tr('Usuarios de prueba'))}.</li>
      <li>${link('gCliente',tr('Crea un cliente OAuth'))} de tipo «App de escritorio» y descarga el JSON. No compartas el archivo.</li></ol>
      <p class="note">Así un mismo archivo sirve para varias cuentas, pero mientras la aplicación esté en pruebas Google corta el permiso cada 7 días. Cuando ocurra, pulsa «${tr('Reconectar')}».</p>
    </details>`;
  if (!listo) return [tr`<p>AV todavía no puede leer este correo. Necesita un archivo de permiso de Google para esta cuenta: es gratis y se prepara una sola vez.</p>${guia}`,otra];
  return [tr`<p class="okk">El archivo de Google ya está listo. Falta que entres y des permiso para leer.</p>
    <label class="gmailOption"><input type="checkbox" id="gCalendar" ${addCalendar?'checked':''} ${disabled}>Incluir Google Calendar para esta cuenta</label>
    <p class="note">Calendar permite consultar, crear, editar y borrar citas. Puedes añadirlo después.</p>
    <button type="button" class="go" id="gadd" ${disabled}>Conectar Gmail</button>
    <p class="note">Elige tu cuenta en el navegador de Google. Vuelve aquí para comprobar el resultado.</p>`,
    tr`<details><summary>¿Google no te deja entrar?</summary><p>Ese archivo puede ser de otra cuenta o ya no servir. Prepara uno para esta.</p>${guia}${otra}</details>`];
}

// Lo que hay que hacer con esa dirección, según de quién sea
function pasoHtml(disabled) {
  const p=paso, pasos=l=>'<ol>'+l.map(x=>'<li>'+x+'</li>').join('')+'</ol>', ms=conf.correo.microsoft, cuenta=p.clave&&link(p.clave,tr('Abre la página de seguridad de tu cuenta'));
  const clave=()=>tr`<form id="cpass" class="cform" novalidate>${p.t==='imap'&&!p.cambia?tr`<label>Servidor de correo<input type="text" id="cHost" value="${esc(p.host)}" placeholder="${'imap.example.com'}" autocomplete="off" spellcheck="false" maxlength="200" ${disabled}></label>`:''}${(p.t==='imap'||p.propio)&&!p.cambia?tr`<label>Usuario, si no es tu dirección<input type="text" id="cUser" value="${esc(p.user||'')}" autocomplete="off" spellcheck="false" maxlength="200" ${disabled}></label>`:''}<label>Contraseña<input type="password" id="cPass" autocomplete="off" maxlength="300" ${disabled}></label><button class="go" ${disabled}>Conectar</button></form>`, cifrada=tr`<p class="note">Se guarda cifrada en este ordenador y solo se envía al servidor de tu correo. AV únicamente da órdenes de lectura.</p>`;
  const registro=()=>tr`<p>Microsoft exige registrar AV una vez. Es gratis, pero la cuenta de Azure puede pedirte una tarjeta para comprobar quién eres.</p>`+pasos([tr`Crea una cuenta en ${link('msAzure','Azure')}, si no la tienes.`,tr`Registra en ${link('msRegistro','Microsoft Entra')} una aplicación llamada AV, para cuentas de empresa y personales.`,tr('En «URI de redirección» elige «Cliente público o nativo» y escribe http://localhost.'),tr('Copia su «Id. de aplicación (cliente)» y pégalo aquí.')])+
      tr`<form id="cms" class="cform" novalidate><input type="text" id="cMsId" aria-label="${'ID'}" placeholder="${'00000000-0000-0000-0000-000000000000'}" autocomplete="off" spellcheck="false" maxlength="60" ${disabled}><button class="go" ${disabled}>Guardar</button></form><p class="note">¿Prefieres no hacerlo? En ${link('msReenvio','Outlook.com')} puedes activar el reenvío a otro correo que ya tengas conectado.</p>`; // dar de alta AV en Microsoft; se puede corregir mientras no haya cuentas suyas
  const que={
    icloud:()=>[pasos([cuenta,tr('En «Inicio de sesión y seguridad», abre «Contraseñas específicas para apps», crea una para AV y pégala aquí.')])+clave(),cifrada],
    yahoo:()=>[pasos([cuenta,tr('En «Conexiones externas», crea una contraseña de aplicación para AV y pégala aquí. Si no aparece esa opción, tu cuenta no la permite.')])+clave(),cifrada],
    imap:()=>['<p>'+(p.cambia?'':p.seguro?tr('He encontrado este servidor. Compruébalo antes de seguir.'):tr('No he encontrado el servidor. Búscalo en la ayuda de tu proveedor como «servidor IMAP».'))+' '+tr('Usa la contraseña de este buzón o, mejor, una de aplicación solo para AV si tu proveedor las tiene.')+'</p>'+clave(),cifrada],
    microsoft:()=>!ms?[registro()]:[tr`<p>Se abre tu navegador. AV solo pide permiso para leer.</p><button class="go" id="cMs" ${disabled}>Entrar con Microsoft</button>`,conf.correo.cuentas.some(x=>x.t==='microsoft')?'':`<details><summary>Microsoft Entra · ID</summary>${registro()}</details>`],
    google:()=>googleHtml(p,disabled),
    cerrado:()=>[tr('<p>Proton y Tuta cifran los correos y AV no puede leerlos.</p>')]
  }, [haz='',mas='']=que[p.t==='aol'?'yahoo':p.t]?.()||[];
  return `<div class="gmailRow cpaso" data-ficha="nuevo">${cabeza(p.a,!p.t||p.t==='cerrado'||p.cambia?'':'falta',tr('Falta conectar'))}${p.n&&p.t!=='cerrado'?`<small>${p.n}</small>`:''}${haz}${aviso('nuevo')}${mas}</div>`;
}
async function miraCorreo() { // de quién es esa dirección
  const a=$('cEmail').value.trim(); escrito=a; if(!a) return $('cEmail').focus(); paso={a,t:'',n:''}; let r=null;
  await googleAction('mira',async()=>{ r=await api.mailLook(a); return ''; },()=>{ paso=r; });
  if(r) (r.t==='imap'&&!r.host?$('cHost'):$('cPass')||$('cMsId')||$('pane').querySelector('.cpaso .go'))?.focus();
}
function ponCorreo() {
  const p=paso, v=i=>$(i)?.value.trim()||'', pass=$('cPass').value; p.host=v('cHost')||p.host; p.user=v('cUser'); if(!pass) return $('cPass').focus();
  return googleAction('add',async()=>{ const a=await api.mailAdd({email:p.a,pass,host:p.host,user:p.user,t:p.t}); yaEsta(a); return tr`${a} · Conectado, solo para leer.`; });
}
const entraMicrosoft=(pista,misma)=>googleAction('auth',async()=>{ const a=await api.mailEnter(pista,misma); yaEsta(a); return tr`${a} · Conectado, solo para leer.`; },null,tr('Esperando tu autorización en Microsoft…'));

const yaEsta=a=>{ paso=null; escrito=''; donde=a; }; // conectada: el resultado, en su propia ficha
const seVe=()=>$('pane').querySelector('.cAviso')?.scrollIntoView({block:'nearest'});
async function googleAction(kind, action, antes, espera) {
  if (googleBusy) return;
  googleBusy=kind; paneMsg=''; removeAccount='';
  googleNote=espera||(kind==='auth'?tr('Esperando tu autorización en Google…'):tr('Un momento…'));
  drawPane(); seVe();
  let changed=false;
  try {
    googleNote=await action();
    changed=['auth','remove','add'].includes(kind);
    if (kind==='auth') addCalendar=false;
  } catch(e) { paneMsg=e.message; googleNote=''; }
  finally {
    googleBusy=''; antes?.();
    await refreshConf(); updateGmailWelcome(); seVe();
  }
  if (changed) {
    events=events.filter(e=>accounts.includes(e.a)); drawCal(); drawDay();
    lastMail=0;
    if (S.onb) secretary(true);
  }
}
function connectGmail(calendar,expected='',pista='') {
  return googleAction('auth',async()=>{
    const email=await api.gAdd(calendar,expected,pista);
    if (!expected) yaEsta(email);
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
  const suya=a=>conf.correo.cuentas.find(x=>x.a===a);
  if (!googleBusy && b.closest('.gmailPanel')) { donde=b.closest('[data-ficha]')?.dataset.ficha||''; googleNote=paneMsg=''; }
  if (b.id==='startGmail') openConnections();
  else if (b.id==='cMs') entraMicrosoft(paso.a,!!paso.cambia);
  else if (d.cprueba) googleAction('check',async()=>{ await api.mailCheck(d.cprueba); return tr`${d.cprueba} · Conectado, solo para leer.`; });
  else if (d.ccambia) { const x=suya(d.ccambia); if(x.t==='microsoft') return entraMicrosoft(x.a,true); paso={...x,cambia:true}; escrito=''; removeAccount=''; googleNote=''; drawPane(); $('cPass').focus(); }
  else if (d.cquita) googleAction('remove',async()=>{ await api.mailRemove(d.cquita); return tr('Cuenta desconectada.'); });
  else if (b.id==='gfile') googleAction('file',async()=>{ if(await api.gClient()&&paso) paso.mismo=true; return ''; }).then(()=>$('gadd')?.focus());
  else if (b.id==='gmismo') { paso.mismo=true; drawPane(); $('gadd').focus(); }
  else if (b.id==='gadd') connectGmail(addCalendar,'',paso?.a);
  else if (b.id==='gCancel') api.gCancel();
  else if (d.grenew) connectGmail(accounts.includes(d.grenew),d.grenew);
  else if (d.gupgrade) connectGmail(true,d.gupgrade);
  else if (d.gcheck) googleAction('check',async()=>d.gcheck+' · '+await api.gCheck(d.gcheck));
  else if (d.gdel || b.id==='gKeep') {removeAccount=d.gdel||'';drawPane();}
  else if (d.gremove) googleAction('remove',async()=>await api.gRemove(d.gremove) ?
    tr('Cuenta desconectada.') : tr('Cuenta quitada de AV. No pudimos confirmar la revocación en Google. Revisa los permisos en tu cuenta de Google.'));
});
document.addEventListener('submit',e=>{
  const f=e.target.id;
  if (f==='cform') miraCorreo();
  else if (f==='cpass') ponCorreo();
  else if (f==='cms') { const id=$('cMsId').value.trim(); if(!id) return $('cMsId').focus(); googleAction('app',async()=>{ await api.mailApp(id); return ''; }); }
});
$('set').addEventListener('close',()=>{
  if(googleBusy==='auth') api.gCancel();
  removeAccount=''; addCalendar=false; googleNote=''; paneMsg=''; paso=null; escrito=''; donde='';
  updateGmailWelcome();
});
