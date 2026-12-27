'use strict';
// Las recomendaciones se calculan aquí. No se envía la agenda a un proveedor.
(() => {
  let limit = 30, selected = null;
  const dlg = $('focusDlg');
  const minutes = t => t.duration || t.g?.min || 45;
  function drawChoice(rotate = false) {
    const at = mins(clock());
    const low = $('lowEnergy').checked;
    for (const b of $('focusMinutes').children) b.setAttribute('aria-pressed', Number(b.dataset.limit) === limit);
    const blocks = freeSlots(now, at, 1440);
    const available = Math.max(0, Math.min(limit, mins(S.me.to) - at, (blocks[0]?.[0] ?? 1440) - at));
    const open = on(now).filter(t => !t.done.includes(now));
    const priority = t => (t.h ? 8 : 0) + (goal(t.m) ? 2 : 0) + (goal(t.m)?.f && goal(t.m).f <= now ? 4 : 0);
    const options = open.filter(t => {
      if (low && t.energy !== 'low') return false;
      if (!t.h) return available >= minutes(t) && at >= mins(S.me.from);
      return mins(t.h) <= at && at < mins(t.h) + minutes(t) && mins(t.h) + minutes(t) - at <= limit;
    }).sort((a,b) => priority(b) - priority(a) || minutes(a) - minutes(b));
    const index = options.findIndex(t => t.id === selected?.id);
    selected = options[rotate ? (index + 1) % options.length : 0] || null;
    $('focusOther').hidden = options.length < 2;
    $('focusDone').hidden = !selected && !!open.length;
    $('focusDone').textContent = selected ? 'Marcar como hecha' : 'Añadir tarea';
    const title = document.createElement('h3'), why = document.createElement('p');
    if (selected) {
      const g = goal(selected.m);
      title.textContent = selected.x;
      why.textContent = [minutes(selected) + ' min', selected.h ? 'En curso desde las ' + selected.h : 'Cabe en tu hueco actual',
        g && 'Avanza en «' + g.n + '»', g?.f && g.f <= now && 'Plazo alcanzado'].filter(Boolean).join(' · ');
    } else {
      title.textContent = !open.length ? 'Tienes el día despejado' : 'Ahora no hay una tarea que encaje';
      why.textContent = !open.length ? 'Añade un paso pequeño para una de tus metas.' :
        at < mins(S.me.from) || at >= mins(S.me.to) ? 'Estás fuera de tu horario. Puedes retomarlo mañana.' :
        !available ? 'Hay un bloque reservado en la agenda.' : 'Prueba con más tiempo o cambia el filtro de energía.';
    }
    $('focusChoice').replaceChildren(title, why);
    $('focusNote').textContent = 'Hoy quedan ' + open.length + ' tareas · ' + open.reduce((n,t) => n + minutes(t), 0) +
      ' min previstos. Cálculo local con los horarios disponibles en AV.';
  }
  $('focusNow').onclick = () => { drawChoice(); dlg.showModal(); };
  $('focusClose').onclick = () => dlg.close();
  $('focusMinutes').onclick = e => { if (e.target.dataset.limit) { limit = +e.target.dataset.limit; drawChoice(); } };
  $('lowEnergy').onchange = () => drawChoice();
  $('focusOther').onclick = () => drawChoice(true);
  $('focusDone').onclick = () => {
    dlg.close();
    if (!selected) { goTo(now); resetTask(); $('tt').focus(); return; }
    if (!on(now).includes(selected) || selected.done.includes(now)) return;
    const before = JSON.stringify(S);
    setDone(selected, now, true);
    paint();
    if (savedLocally) removed('Tarea completada', before);
  };
  api.onBackupError(() => message('No se pudo guardar la copia del día. Revisa el espacio disponible.'));
})();
