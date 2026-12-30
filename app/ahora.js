'use strict';
// Las recomendaciones se calculan aquí. No se envía la agenda a un proveedor.
(() => {
  let limit = 30, selected = null, selectedDay, timer;
  const dlg = $('focusDlg');
  function showCapacity(from, end, gaps, tasks) {
    const free = gaps.reduce((sum,[a,b]) => sum + b - a, 0);
    const longest = gaps.reduce((max,[a,b]) => Math.max(max, b - a), 0);
    const work = tasks.reduce((sum,t) => sum + taskMinutes(t), 0);
    $('freeTime').textContent = tr`${free} min libres`;
    $('workTime').textContent = tr`${work} min sin asignar`;
    $('dayTrack').replaceChildren(...gaps.map(([a,b]) => {
      const bar = document.createElement('i');
      bar.style.left = (a - from) * 100 / (end - from) + '%';
      bar.style.width = (b - a) * 100 / (end - from) + '%';
      bar.title = hm(a) + ' – ' + hm(b);
      return bar;
    }));
    const missing = work > free ? tr`Te faltan al menos ${work - free} min.` :
      tasks.some(t => taskMinutes(t) > longest) ? tr('Hay tareas que necesitan más tiempo seguido.') : '';
    $('balance').textContent = [missing, longest ? tr`Mayor hueco de hoy · ${longest} min` :
      tr('Sin huecos dentro de tu horario.')].filter(Boolean).join(' ');
    const notes = [tr`Cálculo local hasta las ${S.me.to} con los datos de AV.`];
    if (tasks.some(t => !t.duration && !t.g?.min)) notes.push(tr('Sin duración se estiman 45 min.'));
    if (events.some(e => e.all && e.d <= now && now <= e.e)) notes.push(tr('Los eventos de todo el día no reservan horas.'));
    if (accounts.length && (syncing || secErr)) notes.push(tr('Las citas podrían estar incompletas.'));
    $('focusNote').textContent = notes.join(' ');
  }

  function drawChoice(rotate = false, keep = false) {
    const at = mins(clock()), from = Math.max(at, mins(S.me.from)), end = mins(S.me.to);
    const low = $('lowEnergy').checked;
    for (const b of $('focusMinutes').children) b.setAttribute('aria-pressed', Number(b.dataset.limit) === limit);
    const gaps = dayGaps(from, end, busyIntervals(now, from, end));
    const open = on(now).filter(t => !t.done.includes(now));
    const flexible = open.filter(t => !t.h);
    showCapacity(from, end, gaps, flexible);
    const priority = t => (t.h ? 8 : 0) + (goal(t.m) ? 2 : 0) + (goal(t.m)?.f && goal(t.m).f <= now ? 4 : 0);
    const choices = [];
    for (const t of open) {
      if (low && t.energy !== 'low') continue;
      const len = taskMinutes(t);
      if (t.h) {
        const start = mins(t.h), finish = start + len;
        if (start <= at && finish > at && at >= from && finish <= end && finish - at <= limit &&
            !busyIntervals(now, at, finish, t).length) choices.push({ t, start: at });
      } else if (len <= limit) {
        const gap = gaps.find(([a,b]) => b - a >= len);
        if (gap) choices.push({ t, start: gap[0] });
      }
    }
    choices.sort((a,b) => a.start - b.start || priority(b.t) - priority(a.t) || taskMinutes(a.t) - taskMinutes(b.t));
    const options = choices.filter(c => c.start === at).map(c => c.t);
    const index = options.findIndex(t => t.id === selected?.id);
    selected = options[rotate && options.length ? (index + 1) % options.length : keep && index >= 0 ? index : 0] || null;
    selectedDay = now;
    $('focusOther').hidden = options.length < 2;
    $('focusDone').hidden = !selected && !!open.length;
    $('focusDone').textContent = selected ? tr('Marcar como hecha') : tr('Añadir tarea');
    const title = document.createElement('h3'), why = document.createElement('p');
    if (selected) {
      const g = goal(selected.m);
      title.textContent = selected.x;
      why.textContent = [taskMinutes(selected) + ' min', selected.h ? tr`En curso desde las ${selected.h}` : tr('Cabe en tu hueco actual'),
        g && tr`Avanza en «${g.n}»`, g?.f && g.f <= now && tr('Plazo alcanzado')].filter(Boolean).join(' · ');
    } else {
      title.textContent = !open.length ? tr('Sin tareas pendientes para hoy') : tr('Ahora no hay una tarea que encaje');
      if (choices.length) {
        const { t, start } = choices[0];
        why.textContent = tr`Próximo hueco · ${hm(start)} – ${hm(start + taskMinutes(t))} · ${t.x}`;
      } else {
        why.textContent = !open.length ? tr('Añade un paso pequeño para una de tus metas.') :
          at >= end ? tr('Tu horario de hoy ha terminado.') : !gaps.length ? tr('Tu agenda está ocupada.') :
          !flexible.length ? tr('Revisa las tareas con hora en la agenda.') :
          low && !flexible.some(t => t.energy === 'low') ? tr('Prueba a quitar el filtro de energía.') :
          flexible.some(t => (!low || t.energy === 'low') && gaps.some(([a,b]) => b - a >= taskMinutes(t))) ?
            tr('Prueba con más minutos.') : tr('Divide una tarea en pasos más cortos o déjala para otro día.');
      }
    }
    $('focusChoice').replaceChildren(title, why);
  }
  $('focusNow').onclick = () => {
    tick(); drawChoice(); dlg.showModal();
    timer = setInterval(() => { tick(); drawChoice(false, true); }, 30000);
  };
  dlg.onclose = () => clearInterval(timer);
  $('focusClose').onclick = () => dlg.close();
  $('focusMinutes').onclick = e => { if (e.target.dataset.limit) { limit = +e.target.dataset.limit; drawChoice(); } };
  $('lowEnergy').onchange = () => drawChoice();
  $('focusOther').onclick = () => drawChoice(true);
  $('focusDone').onclick = () => {
    tick();
    if (now !== selectedDay) return drawChoice();
    dlg.close();
    if (!selected) { goTo(now); resetTask(); $('tt').focus(); return; }
    if (!on(now).includes(selected) || selected.done.includes(now)) return;
    const before = JSON.stringify(S);
    setDone(selected, now, true);
    paint();
    if (savedLocally) removed(tr('Tarea completada'), before);
  };
  api.onBackupError(() => message(tr('No se pudo guardar la copia del día. Revisa el espacio disponible.')));
})();
