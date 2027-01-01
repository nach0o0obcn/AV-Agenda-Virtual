'use strict';
// Mi día: junta citas, tareas, atrasos, correo y metas, y propone una hora para cada cosa. Se calcula aquí, sin IA, y nada cambia hasta que la persona lo aprueba.
const TIPO = { tarea: tr('Tarea de hoy'), objetivo: tr('Objetivo de hoy'), atraso: tr('Atrasada'), correo: tr('Del correo') };
const DIA = { sel: new Map(), len: new Map(), hora: new Map(), baja: false, k: '', msg: '', firma: '' }; // lo que la persona ha cambiado en la propuesta de hoy
const tiempo = m => { const [h, r] = [Math.floor(m / 60), m % 60], d = { ...(h && { hours: h }), ...((r || !h) && { minutes: r }) }; try { return new Intl.DurationFormat(IDIOMA.loc, { style: 'narrow', minutesDisplay: h ? 'auto' : 'always' }).format(d).replace(/(\d)(h|min)\b/g, IDIOMA.cod === 'es' ? '$1 $2' : '$&'); } catch { return `${m} min`; } };

function candidatas() { // de más a menos importante
  const hoy = on(now), l = [], pon = (id, k, x, len, o) => l.push({ id, k, x, len: DIA.len.get(id) || len, ...o });
  for (const t of hoy) if (pasada(t)) pon('t-' + t.id, 'atraso', t.x, taskMinutes(t), { t, sub: [TIPO.atraso, t.h] }); else if (!t.h && !t.done.includes(now)) pon('t-' + t.id, 'tarea', t.x, taskMinutes(t), { t, sub: [goal(t.m) ? tr`Meta: ${goal(t.m).n}` : TIPO.tarea] });
  for (const g of goalsOf('day')) if (!g[1] && !hoy.some(t => t.x === g[0] || t.id === g[3]?.task)) pon('o-' + g[0], 'objetivo', g[0], 45, { g, sub: [TIPO.objetivo] });
  for (const t of overdue()) pon('t-' + t.id, 'atraso', t.x, taskMinutes(t), { t, sub: [TIPO.atraso, fmt(date(t.d), { weekday: 'short', day: 'numeric', month: 'short' })] });
  for (const s of S.sec.sug) if (!s.d || s.d <= now) pon('s-' + s.id, 'correo', s.x, 30, { s, quiere: s.d === now ? s.h : '', sub: [TIPO.correo, s.why] });
  const peso = { mal: 0, ojo: 1, ok: 2 }, metas = S.goals.map(g => ({ g, e: estado(g), n: nextOf(g) })).filter(({ g, e, n }) => n && e.k in peso && !(S.mando.calla['g-' + g.id] > now) && !upcoming(g, n.p) && !l.some(i => i.t?.m === g.id));
  metas.sort((a, b) => peso[a.e.k] - peso[b.e.k] || (a.g.f || '9').localeCompare(b.g.f || '9') || idle(b.g) - idle(a.g));
  for (const { g, e, n } of metas.slice(0, DIA.baja ? 1 : 2)) pon('g-' + g.id, 'meta', n.x, 45, { m: g, p: n.p, sub: [tr`Meta: ${g.n}`, e.k !== 'ok' && !e.fecha && e.y] });
  return l;
}
function propuesta() {
  if (DIA.k !== now) Object.assign(DIA, { sel: new Map(), len: new Map(), hora: new Map(), baja: false, k: now, msg: '' });
  const fin = mins(S.me.to), ini = Math.max(mins(S.me.from), Math.ceil(mins(clock()) / 15) * 15), citas = busyIntervals(now, ini, fin), libre = dayGaps(ini, fin, citas).reduce((n, [a, b]) => n + b - a, 0);
  const todas = candidatas(), mejor = { tarde: 900, noche: 1140 }[S.me.yo.rinde] || 0, fija = i => DIA.hora.get(i.id) || i.quiere, cabe = i => fija(i) && mins(fija(i)) >= Math.floor(mins(clock()) / 5) * 5 && mins(fija(i)) + i.len <= 1440;
  const coloca = l => { // cada cosa en su hueco, con un cuarto de hora de respiro después
    const usado = [...citas], r = new Map(), pon = (i, at) => { r.set(i.id, at); usado.push([at, at + i.len + 15]); };
    for (const i of l) if (cabe(i)) pon(i, mins(fija(i)));
    for (const i of l) if (!r.has(i.id)) { const h = dayGaps(ini, fin, usado), busca = d => h.map(([a, b]) => [Math.max(a, d), b]).find(([a, b]) => a + i.len <= b)?.[0], at = (i.k === 'meta' && mejor > ini ? busca(mejor) : undefined) ?? busca(ini); if (at !== undefined) pon(i, at); }
    return r;
  };
  const dentro = [], fuera = []; let suma = 0; // lo de hoy entra siempre que quepa; lo demás solo hasta dejar libre una parte del día
  for (const i of todas) {
    const quiere = DIA.sel.get(i.id), propio = i.k === 'tarea' || i.k === 'objetivo', margen = suma + i.len <= libre * (DIA.baja ? .5 : .75);
    if (quiere === false || (quiere === undefined && !propio && !margen)) { fuera.push(i); continue; }
    if (!coloca([...dentro, i]).has(i.id)) { fuera.push({ ...i, no: true }); continue; }
    dentro.push(i); suma += i.len;
  }
  const orden = S.me.yo.rinde === 'mañana' ? [...dentro].sort((a, b) => (b.k === 'meta') - (a.k === 'meta')) : dentro; let sitio = coloca(orden); if (sitio.size < dentro.length) sitio = coloca(dentro); // las metas, en su mejor hora si todo sigue cabiendo
  for (const i of dentro) if (!sitio.has(i.id)) { fuera.push({ ...i, no: true }); suma -= i.len; } // al fijar una hora a mano, otra cosa puede quedarse sin sitio
  const fijas = [...on(now).filter(t => t.h && !t.done.includes(now)).map(t => ({ at: mins(t.h), len: taskMinutes(t), x: t.x, sub: [goal(t.m) ? tr`Meta: ${goal(t.m).n}` : tr('Ya tenía hora')], k: 'fija' })), ...evOn(now).filter(e => e.h && !e.all).map(e => { const at = e.d < now ? 0 : mins(e.h); return { at, len: Math.min(e.min || 60, 1440 - at), x: e.x, sub: [tr('Cita')], k: 'cita' }; })].filter(f => f.at + f.len > mins(clock()));
  const filas = [...fijas, ...dentro.filter(i => sitio.has(i.id)).map(i => ({ ...i, at: sitio.get(i.id), pon: true }))].sort((a, b) => a.at - b.at || b.len - a.len); let tope = null;
  for (const f of filas) { if (tope && f.at < tope.at + tope.len) f.choca = tope.x; if (!tope || f.at + f.len > tope.at + tope.len) tope = f; }
  return { filas, fuera, dia: evOn(now).filter(e => e.all || !e.h), queda: Math.max(0, libre - suma), ini, fin, firma: JSON.stringify(filas.filter(f => f.pon).map(f => [f.id, f.at, f.len, f.x])) };
}
const tocaDia = () => S.onb && $('onb').hidden && S.me.mom.d && S.sec.dia !== now && mins(clock()) >= Math.max(mins(S.me.from) - 180, mirando ? 0 : mins(S.sec.hour)) && mins(clock()) < mins(S.me.to) - 60 && (() => { const p = propuesta(); return p.filas.length + p.fuera.length + p.dia.length > 0; })();
function abreDia() { S.sec.dia = now; save(true); DIA.msg = ''; openBot(false); if (!$('dia').open) $('dia').showModal(); drawDia(true); $('dia').scrollTop = 0; { const p = propuesta(); avisa('dia', tr('Tu día está preparado'), [tr`Citas: ${p.filas.filter(f => f.k === 'cita').length + p.dia.length}`, tr`Por hacer: ${p.filas.filter(f => f.k !== 'cita').length}`].join(' · ')); } if (miSigno()) cieloAhora().then(() => drawDia()); }
function drawDia(forzar) {
  if (!$('dia').open) return; const foco = document.activeElement, en = $('diab').contains(foco); if (!forzar && en && foco.type === 'time') return; // no se mueve la hora mientras se escribe
  const p = propuesta(); DIA.firma = p.firma; const h = new Date().getHours(), n = p.filas.filter(f => f.pon).length, cambiado = DIA.sel.size + DIA.len.size + DIA.hora.size > 0;
  const largos = l => [...new Set([15, 30, 45, 60, 90, 120, l])].sort((a, b) => a - b).map(m => `<option value="${m}" ${m === l ? 'selected' : ''}>${tiempo(m)}</option>`).join(''), sub = i => esc(i.sub.filter(Boolean).join(' · '));
  const fila = f => f.pon ? tr`<li class="df ${f.k}"><input type="checkbox" data-dc="${esc(f.id)}" checked aria-label="Hacerlo hoy: ${esc(f.x)}"><input type="time" data-dh="${esc(f.id)}" value="${hm(f.at)}" aria-label="Hora de ${esc(f.x)}"><p><b>${esc(f.x)}</b><small>${sub(f)}</small>${f.choca ? tr`<small class="err">Coincide con «${esc(f.choca)}»</small>` : ''}</p><select data-dl="${esc(f.id)}" aria-label="Duración de ${esc(f.x)}">${largos(f.len)}</select></li>`
    : `<li class="df ${f.k}"><i></i><time>${hm(f.at)}</time><p><b>${esc(f.x)}</b><small>${sub(f)}</small>${f.choca ? tr`<small class="err">Coincide con «${esc(f.choca)}»</small>` : ''}</p><span>${tiempo(f.len)}</span></li>`;
  let at = p.ini; const lista = p.filas.map(f => { const libre = f.at - at; at = Math.max(at, f.at + f.len); return (libre >= 45 ? tr`<li class="dg">Libre · ${tiempo(libre)}</li>` : '') + fila(f); }).join('') + (p.filas.length && p.fin - at >= 45 ? tr`<li class="dg">Libre · ${tiempo(p.fin - at)}</li>` : '');
  const html = tr`<p class="lead">${h < 6 || h > 20 ? tr('Buenas noches') : h < 14 ? tr('Buenos días') : tr('Buenas tardes')}${S.me.name ? esc(IDIOMA.coma + S.me.name) : ''}. ${esc(fmt(date(now), LONG))}.</p>
  <p class="dn"><span>Citas: ${p.filas.filter(f => f.k === 'cita').length + p.dia.length}</span><span>Por hacer: ${p.filas.filter(f => f.k !== 'cita').length}</span><span>Tiempo libre: ${tiempo(p.queda)}</span></p>
  <p id="diamsg" role="status" class="okk">${esc(DIA.msg)}</p>${reading || syncing ? tr('<p class="note">Estoy mirando tu correo y tus citas. Si aparece algo, lo añado aquí.</p>') : ''}
  ${p.dia.length ? tr`<p class="dt"><b>Todo el día</b> ${esc(p.dia.map(e => e.x).join(IDIOMA.coma))}</p>` : ''}
  ${p.filas.length ? tr`<p class="note">${n ? tr('Te propongo este orden. Cambia la hora, la duración o quita lo que no quieras, y apruébalo.') : tr('Esto es lo que ya tienes con hora.')}</p><ul class="dl">${lista}</ul>` : `<p>${p.fuera.length ? tr('Hoy no queda hueco para lo que tienes pendiente.') : tr('No hay nada sin hora para colocar. Añade tareas u objetivos de hoy y los reparto.')}</p>`}
  ${p.fuera.length ? tr`<h3>Se queda para otro día</h3><p class="note">Guardo algo de margen por si surge un imprevisto. Marca lo que quieras hacer hoy de todas formas.</p><ul class="dl">${p.fuera.map(i => tr`<li class="df ${i.k}"><input type="checkbox" data-dc="${esc(i.id)}" aria-label="Hacerlo hoy: ${esc(i.x)}"><p><b>${esc(i.x)}</b><small>${sub(i)}</small>${i.no ? tr('<small class="err">Hoy no queda un hueco tan largo.</small>') : ''}</p><select data-dl="${esc(i.id)}" aria-label="Duración de ${esc(i.x)}">${largos(i.len)}</select></li>`).join('')}</ul>` : ''}
  <label class="chk"><input type="checkbox" data-db ${DIA.baja ? 'checked' : ''}><span>Hoy tengo poca energía</span></label>
  ${fraseSigno() ? `<button type="button" class="siDia" data-si="abre"><small>${tr('Tu signo hoy')}</small>${esc(fraseSigno())}</button>` : ''}
  ${ofreceAtenta() || ofreceCifrar()}
  <div class="row dp">${n ? tr('<button class="go" id="diaok">Aprobar mi día</button>') : ''}<button class="soft" id="dianow">${n ? tr('Ahora no') : tr('Cerrar')}</button>${cambiado ? tr('<button class="txt" id="diare">Volver a la propuesta</button>') : ''}</div>`;
  if (!forzar && $('diab').dataset.h === html) return; const vuelve = en && [...foco.attributes].map(a => a.name).find(a => /^data-d[chlb]$|^id$/.test(a)), valor = vuelve && foco.getAttribute(vuelve);
  $('diab').innerHTML = html; $('diab').dataset.h = html; if (vuelve) ([...$('diab').querySelectorAll(`[${vuelve}]`)].find(x => x.getAttribute(vuelve) === valor) || $('diaclose')).focus();
}
function apruebaDia() {
  tick(); const antes = DIA.firma, p = propuesta(), l = p.filas.filter(f => f.pon); if (!l.length || p.firma !== antes) { DIA.msg = tr('Ha cambiado algo mientras lo mirabas y lo he vuelto a colocar. Revísalo y apruébalo.'); return drawDia(true); }
  const todo = JSON.stringify(S), a = snapshot(), correos = [];
  for (const f of l) { const h = hm(f.at), t = f.t;
    if (t?.r) { t.skip.push(now); addTask(f.x, now, h, t.c, '', '', { duration: f.len, energy: t.energy || 'normal', m: t.m, p: t.p }); }
    else if (t) { t.d = now; t.h = h; if (taskMinutes(t) !== f.len) t.duration = f.len; }
    else if (f.g) { const n = addTask(f.x, now, h, catOf(goal(f.g[3]?.m)), '', '', { duration: f.len, ...(goal(f.g[3]?.m) && { m: f.g[3].m, p: f.g[3].p || '' }) }); f.g[2] ||= 0; f.g[3] = { ...f.g[3], task: n.id }; }
    else if (f.s) { correos.push(f.s); S.sec.sug = S.sec.sug.filter(s => s !== f.s); addTask(f.x, now, h, 0, '', 'correo', { cor: f.s.c, duration: f.len }); }
    else addTask(f.x, now, h, catOf(f.m), '', '', { m: f.m.id, p: f.p, duration: f.len });
  }
  const e = record(tr`Mi día, aprobado: ${l.map(f => hm(f.at) + ' ' + f.x).join(IDIOMA.coma)}`.slice(0, 200), a); if (e) { e.q = 'sec'; for (const s of correos) e.u.push(['sug', s.id, JSON.stringify(s), null]); }
  DIA.k = ''; paint(); goTo(now); $('dia').close(); if (savedLocally) removed(tr('Tu día está listo'), todo);
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'diago') abreDia(); else if (b.id === 'diaclose' || b.id === 'dianow') $('dia').close(); else if (b.id === 'diaok') apruebaDia(); else if (b.id === 'diare') { DIA.k = ''; drawDia(true); $('diaok')?.focus(); } });
document.addEventListener('change', e => { const el = e.target, d = el.dataset; if (!el.closest?.('#diab')) return; DIA.msg = '';
  if (d.dc) DIA.sel.set(d.dc, el.checked); else if (d.dl) DIA.len.set(d.dl, +el.value); else if (d.db !== undefined) DIA.baja = el.checked; else if (d.dh) { if (el.value && mins(el.value) < mins(clock())) DIA.msg = tr('Esa hora ya ha pasado.'); else if (el.value) DIA.hora.set(d.dh, el.value); else DIA.hora.delete(d.dh); }
  drawDia(true); });
setInterval(() => { if ($('dia').open) drawDia(); }, 30000);
