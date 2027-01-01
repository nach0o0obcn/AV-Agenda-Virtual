'use strict';
// AV siempre atenta: avisos del ordenador cuando la persona no está mirando AV, y otro hueco para lo que se queda atrás. Todo se calcula aquí, sin IA.
let mirando = api.looking, tardeMsg = null;
const alAviso = new Map(); // qué hace cada aviso al pulsarlo: primero el texto y después sus botones
function avisa(id, t, x, abre = () => openBot(), b = []) {
  if (mirando || !S.me.av.on) return false; id = id.slice(-60); alAviso.set(id, [abre, ...b.map(a => a[1])]); api.notify({ id, t, x, b: b.map(a => a[0]) }).catch(() => { }); return true;
}
api.onNotice((id, n) => { if (id === 'dia' && n < 0) { if (!$('dia').open && S.onb && $('onb').hidden) abreDia(); return; } if (id === 'prueba' || id === 'reloj') return; const f = alAviso.get(id)?.[n + 1]; alAviso.delete(id); tick(); if (f) f(); else if (n < 0) openBot(); });
api.onAttentive(() => refreshConf()); api.onTick(() => { if (S?.onb) { tick(); remind(); } });
api.onLook((v, guardada) => { mirando = v; if (guardada) { document.querySelectorAll('dialog[open]').forEach(d => d.close()); if (editing) resetTask(); openBot(false); } }); // cerrar la ventana deja AV como recién abierta

function remind() { // cada cosa con hora avisa una vez: dentro de AV y, si no la estás mirando, también en el ordenador
  if (!mirando && $('dia').open && S.sec.dia !== now) $('dia').close(); // la propuesta de ayer que nadie llegó a mirar
  moments(); const m = mins(clock());
  for (const [id, h, x, t] of [...on(now).filter(t => !t.done.includes(now)).map(t => [t.id, t.h, t.x, t]), ...evOn(now).map(e => [e.id, e.h, e.x])]) {
    const k = id + now + h, l = h ? mins(h) - m : -9; if (l < -2 || l > S.me.av.antes || told.has(k)) continue; told.add(k);
    const q = l > 0 ? tr`En ${l} min: ${x}.` : tr`Ahora toca: ${x}.`, si = f => () => { const v = laTarea(t.id); if (v && v.h === h && occurs(v, now) && !v.done.includes(now)) f(v); };
    speak(q, [], ''); avisa(k, q, [h, goal(t?.m) && tr`Meta: ${goal(t.m).n}`].filter(Boolean).join(' · '), () => { goTo(now); openBot(); }, t ? [[tr('Marcar como hecha'), si(t => hazlo(tr`Hecha: ${x}`, 'sec', () => setDone(t, now, true)))], [tr('Retrasar 15 min'), si(retrasa)]] : []);
  }
}
function mueve(t, k, h) { // si se repite, solo cambia hoy
  if (t.r) { t.skip.push(now); return addTask(t.x, k, h, t.c, '', '', { duration: taskMinutes(t), energy: t.energy || 'normal', m: t.m, p: t.p }); }
  if (k > t.d && t.d === now) { (t.deferred ||= []).push(t.d); t.apl = (t.apl || 0) + 1; } t.d = k; t.h = h; return t;
}
function retrasa(t) { const a = Math.max(mins(t.h), mins(clock())) + 15; if (a < 1440) hazlo(tr`Retrasada: ${t.x}, ${hm(a)}`, 'sec', () => mueve(t, now, hm(a))); }

/* Lo que se queda atrás durante el día */
const pasada = t => !!t && !!t.h && occurs(t, now) && !t.done.includes(now) && mins(t.h) + taskMinutes(t) <= mins(clock()), laTarea = id => S.tasks.find(t => t.id === id);
function huecos(l) { // hoy si cabe; si no, el primer día de la semana que pueda. Lo que se repite solo se mueve dentro de hoy
  const usado = {}, r = [];
  for (const t of l) for (let i = 0; i < (t.r ? 1 : 8); i++) { const k = NEXT(i), len = taskMinutes(t), h = slot(k, len, usado[k]); if (!h) continue; (usado[k] ||= []).push([mins(h), mins(h) + len]); r.push({ id: t.id, x: t.x, k, h, de: t.h }); break; }
  return r;
}
const enLista = r => r.map(({ x, k, h }) => `${x}: ${nice(k)}${tr` a las ${h}`}`).join('\n'), sigue = r => { const t = laTarea(r.id); return pasada(t) && t.h === r.de ? t : null; };
const cabe = r => { const t = sigue(r), a = mins(r.h); return (r.k > now || a >= mins(clock()) - 5) && !busyIntervals(r.k, a, Math.min(1440, a + taskMinutes(t)), t).length; };
const recoloca = r => hazlo(tr`A otro hueco: ${r.map(({ x, k, h }) => `${x}, ${nice(k)}${tr` a las ${h}`}`).join('; ')}`.slice(0, 200), 'sec', () => { for (const x of r) x.id = mueve(laTarea(x.id), x.k, x.h).id; });
const cierraTarde = () => { tardeMsg?.querySelector('.row')?.remove(); tardeMsg = null; };
function acepto(r) { // entre la propuesta y el sí pueden pasar horas: se comprueba y, si algo ya no encaja, se propone de nuevo
  tick(); cierraTarde(); r = r.filter(sigue); if (!r.length) return void say(tr('Eso ya no está pendiente.'));
  if (!r.every(cabe)) return propone(huecos(r.map(sigue))); recoloca(r); say(tr`Hecho, ya tiene otro hueco:\n${enLista(r)}`);
}
function yaHechas(r) { // también si ya se había movido: cuenta como hecha hoy
  tick(); cierraTarde(); const l = r.map(x => laTarea(x.id)).filter(t => t && !t.done.includes(now) && (t.d > now || occurs(t, now))); if (!l.length) return void say(tr('Eso ya no está pendiente.'));
  hazlo(tr`Hecha: ${l.map(t => t.x).join(IDIOMA.coma)}`.slice(0, 200), 'sec', () => l.forEach(t => { if (t.d > now) t.d = now; setDone(t, now, true); })); say(tr('Apuntado. Seguir en movimiento es lo que cuenta.'));
}
function propone(r) {
  if (!r.length) return; const x = enLista(r), si = [tr('Recolocar así'), () => acepto(r)], ya = [tr('Ya está hecho'), () => yaHechas(r)];
  cierraTarde(); openBot(); tardeMsg = say(tr`Esto se ha quedado sin marcar. Te propongo otro hueco:\n${x}`, [si, ya, [tr('Dejarlo así'), () => { }]]); avisa('tarde', tr('Se ha quedado sin hacer'), x, undefined, [si, ya]);
}
function tocaRecolocar() { // una vez por cosa y hora; al final del día se encarga el cierre
  if (!S.me.av.tarde || (S.me.mom.c && clock() >= hm(Math.max(0, mins(S.me.to) - 30)))) return false;
  const v = S.sec.tarde?.d === now ? S.sec.tarde : { d: now, v: [], s: [] }, l = on(now).filter(t => pasada(t) && mins(t.h) + taskMinutes(t) + 10 <= mins(clock()) && !v.v.includes(t.id + t.h)); if (!l.length) return false;
  v.v.push(...l.map(t => t.id + t.h)); S.sec.tarde = v; save(true); const r = huecos(l); if (!r.length) return false;
  // Con autonomía se mueve sola, una vez al día por cosa. Lo que está en Google se pregunta, salvo con la autonomía total.
  if (S.me.auto === 'poco' || r.some(({ id }) => v.s.includes(id) || (laTarea(id).g && S.me.auto !== 'todo'))) { propone(r); return true; }
  const e = recoloca(r), x = enLista(r), no = [tr('Deshacer'), () => { cierraTarde(); return undoTurn([e]); }], ya = [tr('Ya está hecho'), () => yaHechas(r)]; v.s.push(...r.map(x => x.id)); save(true);
  cierraTarde(); openBot(); tardeMsg = say(tr`Esto se ha quedado sin marcar y le he buscado otro hueco:\n${x}`, [no, ya, [tr('Está bien'), () => { }]]); avisa('tarde', tr('Le he buscado otro hueco'), x, undefined, [no, ya]); return true;
}
function aHoy(l) { for (const t of l) { t.d = now; if (t.h && mins(t.h) < mins(clock())) t.h = slot(now, taskMinutes(t)); } } // con la hora ya pasada, el siguiente hueco libre o sin hora

/* Ajustes → Avisos, y la pregunta en «Mi día» */
function atentaPane() {
  const a = conf.atenta || {}, v = S.me.av, c = (id, on, t, no) => `<label class="chk"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} ${no ? 'disabled' : ''}><span>${t}</span></label>`;
  return tr`<p>AV puede seguir atenta aunque cierres la ventana y avisarte a la hora de cada cosa, mientras el ordenador esté encendido.</p>
  <h3>Siempre atenta</h3>${c('at-inicio', a.inicio, tr('Arrancar AV con el ordenador, en segundo plano y sin abrir la ventana.'), !a.puede)}${a.puede ? '' : tr('<p class="note">Arrancar con el ordenador solo funciona con AV instalada.</p>')}${c('at-cerrar', a.cerrar, tr`Al cerrar la ventana, dejar AV junto al reloj. Para cerrarla del todo, pulsa su icono con el botón derecho y elige «${tr('Salir de AV - Agenda Virtual')}».`)}
  <h3>Avisos en el ordenador</h3>${a.silencio ? tr('<p class="okk">Los avisos están en silencio hasta mañana.</p><button class="soft" id="at-voz">Volver a avisar hoy</button>') : ''}${c('av-on', v.on, tr('Avisarme cuando no esté mirando AV: tareas, citas, «Mi día» y lo que Volta quiera contarme.'))}
  <label>Cuándo avisarme de cada cosa<select id="av-antes">${[0, 5, 10, 15, 30].map(n => `<option value="${n}" ${n === v.antes ? 'selected' : ''}>${n ? tr`${n} minutos antes` : tr('A su hora')}</option>`).join('')}</select></label>
  ${c('av-tarde', v.tarde, tr('Si algo de hoy se queda sin hacer, buscarle otro hueco. Volta lo mueve o pregunta antes, según la autonomía que le des en Secretario.'))}
  <button class="soft" id="at-prueba">Probar un aviso</button><p class="note">El ordenador puede guardar los avisos sin enseñarlos si tienes activado «No molestar». El nombre de tus tareas se ve en el aviso, también con la pantalla bloqueada si lo permites en el sistema.</p>`;
}
const ofreceAtenta = () => { const a = conf.atenta; return a?.puede && !a.inicio && !a.cerrar && !S.me.av.no ? tr('<div class="aten"><p><b>¿Te aviso a la hora de cada cosa?</b> Puedo arrancar con el ordenador y quedarme junto al reloj aunque cierres la ventana.</p><button class="soft" id="at-si">Sí, avísame</button><button class="txt" id="at-no">No, gracias</button></div>') : ''; };
const ponAtenta = (k, v) => api.attentive(k, v).then(() => { paneMsg = ''; }, e => { paneMsg = e.message; }).then(refreshConf);
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (/^at-(si|no)$/.test(b.id)) DIA.oferta = now; // una propuesta al día
  if (b.id === 'at-si') { b.disabled = true; try { await api.attentive('inicio', true); await api.attentive('cerrar', true); S.me.av.on = true; save(true); DIA.msg = tr('Hecho. Si cierras la ventana, sigo junto al reloj. Se cambia en Ajustes, Avisos.'); } catch (x) { DIA.msg = x.message; } await refreshConf(); drawDia(true); }
  else if (b.id === 'at-no') { S.me.av.no = true; save(true); drawDia(true); $('diaok')?.focus(); }
  else if (b.id === 'at-prueba') doing(b, () => api.testNotice()); else if (b.id === 'at-voz') ponAtenta('silencio', false);
});
document.addEventListener('change', e => {
  const el = e.target, k = { 'at-inicio': 'inicio', 'at-cerrar': 'cerrar' }[el.id]; if (k) return void ponAtenta(k, el.checked);
  if (el.id === 'av-on') S.me.av.on = el.checked; else if (el.id === 'av-tarde') S.me.av.tarde = el.checked; else if (el.id === 'av-antes') S.me.av.antes = +el.value; else return; save(true);
});
