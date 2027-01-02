const {open,dir,run,out}=require('./comun');
const path=require('node:path'), assert=require('node:assert/strict');

run('Don Sol · mapa, carta, pasos, tiempo y reflexión privada',async()=>{
  const [a,p]=await open(dir(),{},process.argv[2] && path.resolve(process.argv[2]));
  try {
    const next=()=>p.click('#of .go');
    await p.clock.setFixedTime(new Date('2026-01-11T09:05:00'));
    await p.evaluate(()=>tick());
    await p.fill('#o-name','Ana');
    await next();
    await p.fill('#b-date','1990-06-15');
    await next(); await next();
    const areas=['viajes','ahorro','salud','familia','aprender','negocio','crear','celebrar','crecer'];
    const goals=['Viajar a Oaxaca','Fondo de viaje','Caminar al amanecer','Domingos en casa','Aprender guitarra','Abrir mi taller','Pintar un mural','Tiempo en pareja','Mi exposición'];
    for(const id of areas) await p.click('[data-pick="'+id+'"]');
    await next();
    assert.match(await p.innerText('#of'),/Géminis/);
    for(const [i,title] of goals.entries()){
      await p.fill('#o-q',title);
      if(!i){
        await p.fill('#solIf','Me faltan fechas');
        await p.fill('#solTiny','Elegir dos fines de semana');
      }
      await next();
    }
    await p.click('[data-top=viajes]'); await next(); await next(); await next();
    await p.waitForSelector('#solHome'); await p.evaluate(()=>openBot(false));
    await p.waitForTimeout(500);
    assert.equal(await p.locator('#board .tile').count(),9);
    assert.equal(await p.locator('#board .zoneSol').count(),9);
    assert.deepEqual(await p.evaluate(()=>S.goals.map(g=>g.zone)),[8,0,4,3,6,7,5,2,1]);
    assert.match(await p.innerText('#solSay'),/natal/);
    assert.equal(await p.evaluate(()=>S.goals[0].s[0][0]),'Elegir dos fines de semana');
    const capture=async (id,name)=>p.locator(id).screenshot({path:path.join(out,name+'.png'),scale:'css'});
    await capture('[gs-id=vision] section','av-don-sol');
    await capture('#board','av-mapa');
    const position=()=>p.evaluate(()=>{
      const r=document.querySelector('.walkerSol').getBoundingClientRect(),b=document.querySelector('.skySol').getBoundingClientRect();
      return [r.left>=b.left-1 && r.right<=b.right+1 && r.top>=b.top-1 && r.bottom<=b.bottom+1,r.left-b.left];
    });
    const first=await position();
    assert(first[0]);
    await p.evaluate(()=>{for(const a of document.querySelector('.walkerSol').getAnimations()) a.currentTime=8000;});
    const second=await position(); assert(second[0]);assert(Math.abs(second[1]-first[1])>5);
    await p.click('#solHome');
    await p.waitForFunction(()=>$('solMoon').textContent.includes('UTC'));
    await capture('#solDialog','av-lectura');
    await p.click('#solTask');
    assert.deepEqual(await p.evaluate(()=>[S.tasks[0].duration,S.tasks[0].m===S.goals[0].id,S.tasks[0].p===S.goals[0].s[0][2]]),[15,true,true]);
    await p.click('#solHome'); await p.click('#solTask');
    assert.equal(await p.evaluate(()=>S.tasks.length),1);
    await p.click('#solClose');
    await p.clock.setFixedTime(new Date('2026-01-11T11:05:00'));
    await p.evaluate(()=>drawSol());
    assert.match(await p.innerText('#solSay'),/Elegir dos fines/);
    await p.clock.setFixedTime(new Date('2026-01-18T09:05:00'));
    await p.evaluate(()=>{ tick(); drawSol(); });
    assert.match(await p.innerText('#solWeekly'),/Cómo estás/);
    await p.click('#solHome'); await p.click('#solWeek summary');
    await p.fill('#solJournal','Estoy cansada y me preocupa el tiempo. PALABRAPRIVADA');
    await p.click('#solRead');
    assert.equal(await p.inputValue('#solMood'),'mixto');
    await p.selectOption('#solMood','calma');
    assert.match(await p.innerText('#solAdvice'),/Mantén el ritmo/);
    await p.click('#solKeep');
    assert.deepEqual(await p.evaluate(()=>[S.sol.history[0].mood,S.sol.next,JSON.stringify(S).includes('PALABRAPRIVADA')]),['calma','2026-01-25',false]);
    await p.click('#solHome');
    await p.locator('#solDialog details').last().locator('summary').click();
    await p.check('#solStill');
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.walkerSol')].map(e=>e.getAnimations({subtree:true}).length)),[0,0],'quieto en el panel y en el inicio');
    await p.check('#solPause');
    await p.selectOption('#solMove','3');
    assert.equal(await p.locator('[data-tile="0"] .zoneSol').innerText(),'Raíces');
    assert.equal(await p.locator('#board .tile').count(),9);
    assert.match(await p.innerText('#solSay'),/Toca/);
    await p.click('#solMap');assert.equal(await p.locator('.mapSol').count(),0);
    await p.click('#solMap');
    await p.evaluate(()=>{sizing(true);grid.update(document.querySelector('[gs-id=vision]'),{x:5,w:3});});
    await p.waitForTimeout(400);
    assert((await position())[0]);
    assert(await p.evaluate(()=>grid.engine.nodes.find(n=>n.id==='vision').x>0));
  } finally {await a.close();}
});
