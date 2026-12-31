const {open,dir,run,out,size}=require('./comun'),path=require('node:path'),assert=require('node:assert/strict');
run('Mi ruta · navegación, hábitos, salud, finanzas, año y cierre',async()=>{
 const folder=dir(), exe=process.argv[2]&&path.resolve(process.argv[2]);
 let a,p;
 try{
  [a,p]=await open(folder,{},exe);
  const shot=async n=>{
    await p.evaluate(()=>{if($('undo').hidden)hideToast(); if($('set').open)$('set').scrollTop=0;else window.scrollTo(0,0);});
    await p.waitForTimeout(100);
    return p.screenshot({path:path.join(out,'ruta-'+n+'.png'),scale:'css'});
  };
  const section=async id=>p.click('#nav-'+id);
  const fill=async(id,v)=>p.fill('#'+id,v);
  const send=async id=>p.click('#'+id+' button.go');
  await p.click('#o-skip');
  await p.clock.setFixedTime(new Date('2027-12-10T09:30:00'));
  await p.evaluate(()=>{
   tick();openBot(false);S.noai=true;S.me.name='Álex';S.me.mom={};
   addTask('Preparar el viaje',now,'12:00');
   S.goals=[{n:'Conocer Islandia',id:'islandia',a:'playa',k:'pasos',s:[['Elegir fechas',0,'p']],w:4,h:2}];
   paint();Ruta.visit('home');
  });
  assert.equal(await p.locator('#rLinks button').count(),8);
  await p.click('#lightMode');await p.click('#lightMode');
  await p.click('[data-habit="h0"]');await p.click('[data-habit="h2"]');
  await p.waitForTimeout(500);await shot('hoy');
  await p.click('#lightMode');await shot('noche');await p.click('#lightMode');
  await section('calendar');await p.click('[data-calmode="week"]');
  assert.equal(await p.locator('.rWeek button').count(),7);
  await p.check('#tasks input[type=checkbox]');await p.click('[data-calmode="month"]');
  await shot('calendario');
  await section('health');await fill('rWater','5');await fill('rSteps','4200');await fill('rSleep','7.5');await fill('rWorkout','Paseo por el parque');
  await p.selectOption('#rMood','En calma');await send('healthForm');await p.click('[data-act="drink"]');
  assert.equal(await p.inputValue('#rWater'),'6');await shot('salud');
  await section('goals');await fill('rWish','Viajar con tiempo para explorar');await fill('quarter0','Elegir tres destinos');await p.check('#hit0');await send('roadForm');
  assert(await p.isChecked('#hit0'));await shot('metas');
  await section('finance');
  for(const [type,amount,c] of [['in','110.75','Trabajo'],['out','20.40','Casa'],['save','10.00','Viaje']]){
   await p.selectOption('#rType',type);await fill('rAmount',amount);await fill('rCategory',c);await send('cashForm');
  }
  assert.match(await p.innerText('.rStats'),/80,35/);
  await fill('rSaving','50');await fill('rBudget','65');await p.click('#budgetForm button');await shot('finanzas');
  await p.click('[data-editentry]');await fill('rAmount','14.00');await send('cashForm');
  assert.match(await p.innerText('.rStats'),/76,35/);
  await p.click('[data-dropentry]');await p.click('#undo');
  assert.equal(await p.locator('[data-dropentry]').count(),3);
  await section('vision');await p.waitForSelector('#mTab');await p.click('[data-tablero=metas]');await p.waitForSelector('#solHome');await shot('vision');
  await section('dots');assert.equal(await p.locator('.dotsGrid button').count(),365);
  assert.equal(await p.locator('.dotsGrid .marked').count(),1);await shot('puntos');
  await p.click('[data-act="nextYear"]');assert.equal(await p.locator('.dotsGrid button').count(),366);
  await p.click('[data-rdate="2028-02-29"]');assert.equal(await p.evaluate(()=>day),'2028-02-29');
  await section('reset');await fill('reset-priority','Leer cada semana');await p.check('#toMonth');await send('rReset');
  await p.check('#toMonth');await send('rReset');assert.equal(await p.evaluate(()=>S.month['2028-01'].length),1);
  await shot('cierre');
  await p.click('#settings');await p.click('[data-tab="ruta"]');await fill('newHabit','Escribir');await p.selectOption('#rLang','en');await p.selectOption('#rStart','health');await shot('ajustes');await send('rPreferences');
  await section('home');assert.equal(await p.locator('[data-habit]').count(),5);
  assert.match(await p.innerText('#nav-health'),/Health/);
  await size(p,644,771);
  await p.waitForTimeout(650);await shot('compacto');
  for(const id of ['home','calendar','health','finance','goals','vision','dots','reset']){
   await p.evaluate(k=>Ruta.visit(k),id);
   await p.waitForTimeout(120);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'vista estrecha '+id);
  }
  await a.close();a=null;[a,p]=await open(folder,{},exe);
  assert.equal(await p.evaluate(()=>document.body.dataset.page),'health');
  assert.deepEqual(await p.evaluate(()=>[S.ruta.entries.length,S.ruta.habits.length,S.ruta.days['2027-12-10'].water]),[3,5,6]);
 }finally{if(a)await a.close();}
});
