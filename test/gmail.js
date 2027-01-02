const { open,dir,out,run,size }=require('./comun');
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
run('Gmail · bienvenida, permisos, varias cuentas y reconexión',async()=>{
  const d=dir(), scopes=[], calls=[], pistas=[];
  let who='uno', mode='ok', lastScope='', cortada='', cortes=[];
  const server=http.createServer(async(req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1');
    const json=data=>{res.setHeader('content-type','application/json'); res.end(JSON.stringify(data));};
    let body=''; for await(const part of req) body+=part;
    const ruta=u.pathname.split('/').pop(),corte=cortes.findIndex(x=>x===ruta||x===req.method+' '+ruta);if(corte>=0){cortes.splice(corte,1);return req.socket.destroy();} // la red se corta a mitad de una petición
    if(u.pathname==='/auth'){
      lastScope=u.searchParams.get('scope'); scopes.push(lastScope); pistas.push([u.searchParams.get('client_id'),u.searchParams.get('login_hint')]);
      if(mode==='wait')return json({});
      const dest=new URL(u.searchParams.get('redirect_uri'));
      dest.searchParams.set('state',u.searchParams.get('state'));
      if(mode==='deny')dest.searchParams.set('error','access_denied');
      else dest.searchParams.set('code',who);
      res.writeHead(302,{location:dest.href});return res.end();
    }
    if(u.pathname==='/token'){
      const data=new URLSearchParams(body);
      const id=data.get('code')||data.get('refresh_token').slice(6);
      // Como el modo personal de Google: cada archivo solo sirve para la cuenta que lo creó. «otro» hace de archivo que admite varias
      if(id===cortada||(id!=='otro'&&(data.get('client_id')!=='id-'+id||data.get('client_secret')!=='secreto-'+id))){res.statusCode=400;return json({error:'invalid_grant'});}
      return json({scope:mode==='partial'?lastScope.split(' ')[0]:lastScope,access_token:id,refresh_token:'clave-'+id,expires_in:0}); // caduca al momento: cada lectura vuelve a pedir permiso con el archivo de su cuenta
    }
    if(u.pathname==='/revoke')return json({});
    const account=req.headers.authorization?.slice(7);
    calls.push([account,u.pathname]);
    if(u.pathname.endsWith('/profile'))return json({emailAddress:account+'@example.com'});
    if(u.pathname.endsWith('/events'))return json({items:[]});
    if(u.pathname.endsWith('/messages'))return json({messages:[{id:'mismo'}]});
    if(u.pathname.endsWith('/messages/mismo'))return json({id:'mismo',internalDate:Date.now(),payload:{headers:[{name:'Subject',value:'Factura de '+account}]}});
    res.writeHead(404);res.end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const env={PRUEBA_GOOGLE:'http://127.0.0.1:'+server.address().port,HOME:d,PRUEBA_DNS:JSON.stringify({'example.com':{mx:['aspmx.l.google.com']}})};
  const exe=process.argv[2] && path.resolve(process.argv[2]);
  let a,p;
  try {
    [a,p]=await open(d,env,exe);
    const file=path.join(d,'local.json'),archivo=id=>fs.writeFileSync(file,JSON.stringify({installed:{client_id:'id-'+id,client_secret:'secreto-'+id}}));
    const mira=async x=>{await p.fill('#cEmail',x);await p.press('#cEmail','Enter');await p.waitForFunction(()=>!googleBusy);};
    const estado=x=>p.evaluate(x=>[...document.querySelectorAll('#pane .gmailRow')].filter(r=>r.querySelector('strong').textContent===x).map(r=>r.querySelector('.estado')?.textContent||''),x);
    // El resultado sale en la ficha en la que se ha pulsado y dentro de lo que se ve, aunque el panel esté desplazado
    const aviso=x=>p.evaluate(x=>{const l=[...$('pane').querySelectorAll('.cAviso')],s=$('set').getBoundingClientRect(),r=l[0]?.getBoundingClientRect();return [l.length,l[0]?.closest('[data-ficha]')?.dataset.ficha===x,!!r&&r.top>=s.top&&r.bottom<=s.bottom];},x),bien=[1,true,true];
    await a.evaluate(({dialog,shell},f)=>{dialog.showOpenDialog=async(_w,o)=>{global.abierto=o;return {canceled:false,filePaths:[f]};};shell.openExternal=async u=>{global.web=u;};},file);
    await p.fill('#o-name','Ana');
    await p.locator('#of').screenshot({path:path.join(out,'gmail-inicio.png'),scale:'css'});
    await p.click('#startGmail');
    assert.match(await p.innerText('#pane'),/Aún no hay correo conectado/);
    assert.doesNotMatch(await p.innerText('#pane'),/la IA/); // sin cuentas no se habla del permiso de la IA: parecía que ya había alguna
    // Escribir la dirección no es conectarla, y se tiene que notar
    await mira('uno@example.com');
    assert.deepEqual(await estado('uno@example.com'),['Falta conectar']);
    assert.match(await p.innerText('#pane'),/AV todavía no puede leer este correo[^]*Aún no hay|Aún no hay[^]*AV todavía no puede leer este correo/);
    assert.equal(await p.locator('#gadd').count(),0);
    assert.match(await p.innerText('#gmailCount'),/Opcional/);
    await p.click('[data-open="gPersonal"]');
    const web=new URL(await a.evaluate(()=>global.web)),destino=new URL(web.searchParams.get('continue'));
    assert.equal(web.origin+web.pathname,'https://accounts.google.com/AccountChooser');
    assert.equal(destino.origin+destino.pathname,'https://console.cloud.google.com/auth/overview/personal');
    assert.deepEqual([...destino.searchParams],[['apis','ws'],['clientType','desktop']]);
    fs.writeFileSync(file,JSON.stringify({web:{}}));
    await p.click('#gfile'); await p.waitForSelector('#pane .err');assert.deepEqual(await aviso('nuevo'),bien);
    assert.equal(await a.evaluate(({app})=>global.abierto.defaultPath===app.getPath('downloads')),true);
    archivo('uno');
    await p.click('#gfile');await p.waitForSelector('#gadd');await p.waitForFunction(()=>document.activeElement?.id==='gadd');
    assert.equal(await p.isChecked('#gCalendar'),false);
    mode='wait'; await p.click('#gadd'); await p.waitForSelector('#gCancel');
    await p.click('#gCancel');await p.waitForSelector('#pane .err');
    mode='deny';await p.click('#gadd');await p.waitForFunction(()=>$('pane').innerText.includes('No has dado permiso'));
    assert.deepEqual(await estado('uno@example.com'),['Falta conectar']); // un fallo no borra lo que se estaba haciendo
    // Si la red se corta al terminar de conectar, AV lo intenta otra vez. Si sigue cortada, lo dice en el idioma de la persona y el correo no parece conectado
    mode='ok';cortes=['profile','profile'];await p.click('#gadd');await p.waitForFunction(()=>$('pane').innerText.includes('No consigo conectar con Google'));
    assert.deepEqual([await estado('uno@example.com'),await aviso('nuevo'),cortes],[['Falta conectar'],bien,[]]);
    cortes=['token','profile'];await p.click('#gadd');await p.waitForSelector('[data-gcheck="uno@example.com"]');assert.deepEqual(cortes,[]);
    assert.match(await p.innerText('.cAviso'),/Conexión confirmada/);assert.deepEqual(await aviso('uno@example.com'),bien);
    assert.deepEqual(await estado('uno@example.com'),['Conectado']);
    assert.deepEqual(pistas.at(-1),['id-uno','uno@example.com']);
    assert.equal(scopes.at(-1),'https://www.googleapis.com/auth/gmail.readonly');
    await p.click('[data-gcheck]');await p.waitForFunction(()=>$('pane').innerText.includes('Gmail responde'));
    const blocked=await p.evaluate(()=>api.writeEvent('uno@example.com','',{summary:'Prueba'}).then(()=>false,e=>/solo tiene Gmail/.test(e.message)));
    assert.equal(blocked,true);
    await p.click('#setclose');
    assert.equal(await p.inputValue('#o-name'),'Ana');
    assert.match(await p.innerText('#gmailCount'),/1 cuenta/);
    await p.click('#o-skip');await p.evaluate(()=>{openBot(false);S.noai=true;S.me.mom={};save();});
    await p.waitForFunction(()=>!reading && S.sec.sug.length===1);
    await p.click('#settings');await p.click('[data-tab="google"]');
    // Otra cuenta pide su propio archivo. Con el de antes, Google no la deja entrar y no aparece como conectada
    await size(p,1424,560);who='dos';mode='ok';await mira('dos@example.com');assert.equal(await p.locator('#gadd').count(),0);
    await p.click('#gmismo');await p.click('#gadd');await p.waitForFunction(()=>$('pane').innerText.includes('Google no ha aceptado el permiso'));
    assert.deepEqual([await estado('uno@example.com'),await estado('dos@example.com')],[['Conectado'],['Falta conectar']]);
    assert.deepEqual(await aviso('nuevo'),bien);assert(await p.evaluate(()=>$('set').scrollTop)>0);await p.locator('#set').screenshot({path:path.join(out,'gmail-aviso.png'),scale:'css'});await size(p,1424,861);
    archivo('dos');await p.click('#pane .cpaso summary');await p.click('#gfile');await p.waitForFunction(()=>!googleBusy&&conf.google.nuevo);
    mode='partial';
    await p.check('#gCalendar');await p.click('#gadd');
    await p.waitForFunction(()=>$('pane').innerText.includes('Faltan permisos'));
    assert.equal(await p.locator('[data-gcheck]').count(),1);
    mode='ok';await p.click('#gadd');await p.waitForSelector('[data-gcheck="dos@example.com"]');
    assert.match(scopes.at(-1),/calendar.events/);
    await a.evaluate(()=>{const g=process.mainModule.require('./lib/google');return Promise.all(['uno','dos'].map(x=>g.check(x+'@example.com')));});
    await p.waitForFunction(()=>!reading && S.sec.sug.length===2);
    assert.deepEqual(await p.evaluate(()=>accounts),['dos@example.com']);
    assert.equal(calls.some(([id,u])=>id==='uno' && u.includes('/calendar/')),false);
    await p.click('[data-gcheck="dos@example.com"]');await p.waitForFunction(()=>$('pane').innerText.includes('Calendar responden'));assert.deepEqual(await aviso('dos@example.com'),bien);
    await p.locator('#set').screenshot({path:path.join(out,'gmail-cuentas.png'),scale:'css'});
    // Al escribir en Calendar no se repite la petición: la cita podría crearse dos veces
    cortes=['POST events'];assert.match(await p.evaluate(()=>api.writeEvent('dos@example.com','',{summary:'Prueba'}).then(()=>'',e=>e.message)),/No consigo conectar con Google/);assert.deepEqual(cortes,[]);
    who='otro';await p.click('[data-grenew="uno@example.com"]');
    await p.waitForFunction(()=>$('pane').innerText.includes('Has elegido otra cuenta'));
    who='uno';await p.click('[data-gupgrade="uno@example.com"]');await p.waitForFunction(()=>accounts.length===2&&!reading);
    assert.deepEqual(pistas.at(-1),['id-uno','uno@example.com']); // reconectar usa el archivo de esa cuenta, no el último
    // Si Google corta el permiso, se ve en cuanto AV lo nota al leer, sin abrir Ajustes ni pulsar «Probar»
    cortada='uno';await p.click('#setclose');await p.waitForFunction(()=>!reading);await p.evaluate(()=>secretary(true));await p.waitForFunction(()=>!reading&&perdida('uno@example.com'));
    assert.equal(await p.evaluate(()=>perdida('dos@example.com')),false);
    await p.click('#settings');await p.click('[data-tab="google"]');
    assert.deepEqual([await estado('uno@example.com'),await estado('dos@example.com')],[['Sin acceso'],['Conectado']]);
    assert.match(await p.innerText('#pane'),/Pulsa «Reconectar»/);
    await p.locator('#set').screenshot({path:path.join(out,'gmail-sin-acceso.png'),scale:'css'});
    await p.click('[data-gcheck="uno@example.com"]');await p.waitForFunction(()=>$('pane').innerText.includes('ha caducado'));
    cortada='';await p.click('[data-grenew="uno@example.com"]');await p.waitForFunction(()=>!googleBusy&&!perdida('uno@example.com'));
    assert.deepEqual(await estado('uno@example.com'),['Conectado']);await p.waitForFunction(()=>!reading);
    await p.click('[data-tab="ia"]');await p.click('[data-mas=api] summary');await p.waitForSelector('#k-openai');
    await p.click('[data-tab="google"]');
    cortes=['GET profile'];await p.click('[data-gcheck="uno@example.com"]');await p.waitForFunction(()=>$('pane').innerText.includes('Calendar responden'));assert.deepEqual([await aviso('uno@example.com'),cortes],[bien,[]]);
    await p.click('[data-gdel="dos@example.com"]');assert.equal(await p.locator('.cAviso').count(),0);await p.click('#gKeep'); // un resultado viejo no salta a otra ficha
    assert.equal(await p.locator('[data-gcheck]').count(),2);
    await p.click('[data-gdel="dos@example.com"]');await p.click('[data-gremove]');
    await p.waitForFunction(()=>conf.google.accounts.length===1 && !reading);
    await p.click('#setclose');
    assert.equal(await p.evaluate(()=>S.sec.read),false);
    const raw=fs.readFileSync(path.join(d,'conexiones.bin')).toString('latin1')+fs.readFileSync(path.join(d,'agenda.json'),'utf8');
    assert(!/clave-uno|secreto-uno|secreto-dos/.test(raw));assert(!/secreto|clave-/.test(JSON.stringify(await p.evaluate(()=>api.cfg()))));
    await a.close();a=null;
    [a,p]=await open(d,env,exe);
    await p.waitForFunction(()=>conf.google.accounts.length===1);
    assert.deepEqual(await p.evaluate(()=>conf.google.accounts),['uno@example.com']);
    assert.equal(await p.isVisible('#startGmail'),false);
    await p.evaluate(()=>api.gCheck('uno@example.com')); // al reabrir, cada cuenta sigue con su archivo
    // Datos de la 8.0.0: un solo archivo para todas. Al elegir otro, las que ya estaban conservan el suyo
    const viejo=await a.evaluate(async()=>{const v=process.mainModule.require('./lib/vault').get().google,g=process.mainModule.require('./lib/google'),de=x=>v.accounts[x].client?.id;
      v.client={id:'id-uno',secret:'secreto-uno'};delete v.accounts['uno@example.com'].client;const r=[g.status().nuevo];
      g.setClient(JSON.stringify({installed:{client_id:'id-tres',client_secret:'secreto-tres'}}));r.push(g.status().nuevo,v.client.id,de('uno@example.com'),await g.check('uno@example.com'));
      g.setClient(JSON.stringify({installed:{client_id:'id-uno',client_secret:'renovado'}}));r.push(v.accounts['uno@example.com'].client.secret,g.status().nuevo);return r;});
    assert.deepEqual(viejo,[false,true,'id-tres','id-uno','Gmail y Calendar responden correctamente.','renovado',false]);
  } finally { if(a) await a.close(); server.close(); }
});
