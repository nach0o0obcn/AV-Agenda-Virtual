const { open, dir, out, run } = require('./comun');
const { dayGaps } = require('../app/capacidad');
const assert = require('node:assert/strict');
const path = require('node:path');

// Oráculo independiente. Recorre cada minuto, sin ordenar ni combinar reservas.
let seed = 123456;
const rnd = max => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) % max);
for (let i=0; i<1000; i++) {
  const from = rnd(1440), to = from + rnd(1441 - from);
  const blocks = Array.from({ length:rnd(18) }, () => {
    const start = rnd(1600) - 100;
    return [start, start + rnd(360)];
  });
  const expected = [];
  for (let m=from; m<to; m++) {
    if (blocks.some(([a,b]) => a <= m && m < b)) continue;
    if (expected.at(-1)?.[1] === m) expected.at(-1)[1]++;
    else expected.push([m, m+1]);
  }
  assert.deepEqual(dayGaps(from,to,blocks),expected);
}
console.log('1.000 horarios verificados minuto a minuto');

run('AV · huecos, carga y cambios de agenda', async () => {
  const [a,p] = await open(dir(), {}, process.argv[2] && path.resolve(process.argv[2]));
  try {
    await p.click('#o-skip');
    await p.clock.setFixedTime(new Date('2027-01-11T10:00:00'));
    const proposal = await p.evaluate(() => {
      openBot(false); tick(); goTo(now); S.me.from='09:00'; S.me.to='11:00'; S.me.mom={};
      addTask('Preparar la presentación',now).duration=90;
      const t=addTask('Confirmar la reserva',now);
      t.duration=15; t.energy='low';
      planDay();
      return $('log').lastChild.innerText;
    });
    assert.match(proposal,/10:00: Confirmar la reserva/);
    const changed = await p.evaluate(() => {
      events=[{a:'Prueba',d:now,e:now,id:'A',h:'10:10',min:20},{a:'Prueba',d:now,e:now,id:'B',h:'10:20',min:15}];
      $('log').lastChild.querySelector('button').click();
      drawDay();
      return [on(now).map(t=>t.h),$('log').lastChild.innerText];
    });
    assert.deepEqual(changed[0],['','']);
    assert.match(changed[1],/han cambiado/);
    await p.click('#focusNow'); await p.click('[data-limit="15"]');
    assert.match(await p.innerText('#focusChoice'),/10:35 .*10:50 .*Confirmar/);
    assert.equal(await p.innerText('#freeTime'),'35 min libres');
    assert.match(await p.innerText('#balance'),/70 min.*25 min/);
    assert.match(await p.innerText('#workTime'),/105 min/);
    assert.equal(await p.isVisible('#focusDone'),false);
    assert.equal(await p.locator('#dayTrack i').count(),2);
    await p.locator('#focusDlg').screenshot({path:path.join(out,'av-capacidad.png'),scale:'css'});
    await p.click('#focusClose');
    await p.evaluate(() => {
      events=[{a:'Prueba',d:NEXT(-1),e:now,id:'C',h:'23:00',min:690,s:NEXT(-1)+'T23:00:00',f:now+'T10:30:00'}];
    });
    await p.click('#focusNow');
    assert.match(await p.innerText('#focusChoice'),/10:30 .*10:45/);
    assert.equal(await p.innerText('#freeTime'),'30 min libres');
    await p.click('#focusClose');
    const exact = await p.evaluate(() => {
      events=[{a:'Prueba',d:now,e:now,id:'A',h:'10:15',min:30},
        {a:'Prueba',d:now,e:now,id:'B',h:'10:00',min:60,transparent:true},
        {a:'Prueba',d:now,e:now,id:'C',h:'',all:true}];
      S.tasks[0].duration=30; S.tasks[1].done.push(now);
      return busyIntervals(now,600,660);
    });
    assert.deepEqual(exact,[[615,645]]);
    await p.click('#focusNow'); await p.click('[data-limit="30"]');
    assert.match(await p.innerText('#balance'),/tiempo seguido/);
    assert.match(await p.innerText('#focusNote'),/todo el día/);
    await p.click('#focusClose');
    await p.evaluate(() => {
      S.tasks[1].done=[]; planDay();
      $('log').lastChild.querySelector('button').click();
    });
    assert.deepEqual(await p.evaluate(()=>S.tasks.map(t=>t.h)),['','10:00']);
    await p.click('#focusNow');
    assert.match(await p.innerText('#focusChoice'),/En curso/);
    assert.equal(await p.innerText('#freeTime'),'15 min libres');
    assert.match(await p.innerText('#workTime'),/^30 min/);
    await p.click('#focusClose');
    await p.evaluate(() => {events.push({d:now,e:now,h:'10:00',min:60});});
    await p.click('#focusNow');
    assert.match(await p.innerText('#focusChoice'),/ocupada/);
    assert.equal(await p.innerText('#freeTime'),'0 min libres');
    await p.click('#focusClose');
    await p.evaluate(() => {
      events=[]; S.tasks=[]; S.me.from='10:15';
      addTask('Tarea anterior',NEXT(-1),'23:00').duration=690;
      addTask('Paso breve',now).duration=15;
    });
    await p.click('#focusNow');
    assert.match(await p.innerText('#focusChoice'),/10:30 .*10:45/);
    await p.check('#lowEnergy');
    assert.doesNotMatch(await p.innerText('#focusChoice'),/Paso breve/);
    await p.uncheck('#lowEnergy');
    await p.clock.setFixedTime(new Date('2027-01-11T11:00:00'));
    await p.click('[data-limit="15"]');
    assert.match(await p.innerText('#focusChoice'),/terminado/);
  } finally { await a.close(); }
});
