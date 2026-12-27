const { open, dir, out, run } = require('./comun');
const assert = require('node:assert/strict');
const path = require('node:path');

run('AV · permisos, enfoque, años, historial y cuentas', async () => {
  const [a,p] = await open(dir());
  try {
    assert.deepEqual(await p.evaluate(() => [S.me.auto, S.sec.read, S.me.cartaIA, S.fotos]), ['poco', false, false, false]);
    await p.click('#o-skip');
    await p.clock.setFixedTime(new Date('2027-01-10T10:00:00'));
    await p.evaluate(() => {
      openBot(false); tick(); goTo(now); S.me.mom = {};
      S.goals = [{ id:'viaje', n:'Viaje a Islandia', a:'playa', k:'pasos', s:[['Elegir fechas',0,'p1']], w:4,h:2 }];
      draw();
    });
    await p.fill('#tt','Comparar fechas del viaje');
    await p.selectOption('#duration', '15');
    await p.selectOption('#energy','low');
    await p.selectOption('#tmeta','viaje');
    await p.click('#tgo');
    await p.fill('#tt','Ordenar el estudio'); await p.click('#tgo');
    await p.click('#focusNow'); await p.click('[data-limit="15"]'); await p.check('#lowEnergy');
    assert.match(await p.innerText('#focusChoice'),/Comparar fechas/);
    await p.screenshot({path:path.join(out,'av-ahora.png')});
    await p.click('#focusDone');
    assert.equal(await p.evaluate(() => on(now)[0].done.length),1);
    await p.click('#undo');
    assert.equal(await p.evaluate(() => on(now)[0].done.length),0);
    await p.evaluate(() => { addTask('Reunión',now,'10:10'); paint(); });
    await p.click('#focusNow');
    assert.match(await p.innerText('#focusChoice'), /no hay una tarea/);
    await p.click('#focusClose');
    const result = await p.evaluate(async () => {
      S.me.auto = 'todo';
      for (let i=0;i<5;i++) suggest({x:'Prueba '+i,c:'m'+i},true);
      count = MAX.chat;
      const blocked = await act('recordar',{dato:'prueba'}).then(()=>false,()=>true);
      count = 0;
      const monthly = {id:'m',k:'meses',m:Array(12).fill(''),u:'veces',t:1};
      S.goals.push(monthly);
      for (const y of [2026,2027,2028]) {
        const k=y+'-01-10';
        setDone(addTask('Leer', k, '', 0, '', '', {m:'m'}), k, true);
      }
      S.day[now] = [['Leer',0],['Leer',0]];
      setDone(addTask('Leer', now), now, true);
      const duplicate = S.day[now].map(o=>o[1]);
      const previous = weekStats(perKey('week')).all;
      const t = S.tasks[0]; t.deferred = [t.d]; t.d=NEXT(1);
      const after = weekStats(perKey('week')).all;
      events = ['A','B'].map(a=>({a,id:'x',x:'Prueba',d:now,e:now,h:'11:00'}));
      const ambiguous = await act('cambiar_cita',{id:'x',hora:'18:00'}).then(()=>false,e=>/varias citas/.test(e.message));
      return [S.sec.sug.length,S.tasks.filter(t=>t.from==='correo').length,blocked,S.me.sabe.length,
        monthly.years['2026'][0],monthly.m[0],monthly.years['2028'][0],duplicate,previous===after,ambiguous];
    });
    assert.deepEqual(result,[5,0,true,0,1,1,1,[0,0],true,true]);
  } finally { await a.close(); }
});
