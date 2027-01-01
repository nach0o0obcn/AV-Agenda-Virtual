'use strict';
// Centro de mando: qué necesita de la persona el secretario y el agente de metas, qué se ha hecho y cómo va cada meta. Todo se calcula sin IA.
const EQUIPO = { sec: tr('Secretario'), metas: tr('Agente de metas') }, DE_METAS = /meta|paso|objetivo|avance|planificar|seguimiento|foto/;
const COMO = { avanza: tr('Avanzando'), atasco: tr('Con un atasco'), pausa: tr('En pausa esta semana') };
let mandoMsg = '';

/* Historia de cada meta: un punto por día en que cambia su progreso */
function guardaAvance() { for (const g of S.goals) { const p = Math.round(progress(g)[0] * 1000) / 1000, l = S.mando.av[g.id] ||= [], u = l.at(-1); if (u?.[1] === p) continue; if (u?.[0] === now) u[1] = p; else l.push([now, p]); if (l.length > 150) l.shift(); } }
const ultimo = g => S.mando.seg.findLast(s => s.m === g.id);
function anota(g, r, n = '') { S.mando.seg = [...S.mando.seg, { id: uid(), d: now, m: g.id, r, n: n.slice(0, 200) }].slice(-300); }
const nota = (g, r, n) => hazlo(tr`Seguimiento de ${g.n}: ${baja(COMO[r])}`, 'metas', () => anota(g, r, n));
function semanas(g) { // días con avance en cada una de las últimas ocho semanas
  const dias = new Set(S.tasks.filter(t => t.m === g.id).flatMap(t => t.done)); (S.mando.av[g.id] || []).forEach(([d, p], i, l) => { if (i && p > l[i - 1][1]) dias.add(d); }); for (const s of S.mando.seg) if (s.m === g.id && s.r === 'avanza') dias.add(s.d);
  return [7, 6, 5, 4, 3, 2, 1, 0].map(n => { const a = addDays(perKey('week'), -7 * n), b = addDays(a, 6); return [...dias].filter(d => d >= a && d <= b).length; });
}
function estado(g) { // siempre con su motivo, para que se entienda
  if (finished(g)) return { k: 'ok', t: tr('Cumplida'), y: '' }; const u = ultimo(g), n = nextOf(g), d = g.f ? daysTo(g.f) : null;
  if (d !== null && d < 0) return { k: 'mal', t: tr('Fuera de plazo'), y: d === -1 ? tr('La fecha límite pasó hace 1 día.') : tr`La fecha límite pasó hace ${-d} días.`, plazo: 1 };
  if (u?.r === 'pausa' && daysTo(u.d) > -7) return { k: 'no', t: tr('En pausa'), y: tr('Me dijiste que esta semana no podías.') };
  if (idle(g) >= 14) return { k: 'mal', t: tr('Parada'), y: tr`Lleva ${idle(g)} días sin avanzar.` };
  const mes = back('month', 1), o = ofGoal(g, mes); // solo el mes anterior: la cuota de un mes ya pasado no se puede recuperar
  if (o && !o[1] && !o[2] && !o[3].q) return { k: 'ojo', t: tr('Atención'), y: tr`Quedó sin cumplir el objetivo de ${monthName(mes)}: ${o[0]}.`, ...(!calculated(o) && { mes }) };
  if (d !== null && d <= 21 && progress(g)[0] < .7) return { k: 'ojo', t: tr('Atención'), y: tr`${d === 0 ? tr('La fecha límite es hoy') : d === 1 ? tr('Queda 1 día') : tr`Quedan ${d} días`} y llevas el ${Math.round(progress(g)[0] * 100)} %.` };
  if (u?.r === 'atasco' && daysTo(u.d) > -7 && !(g.mv > u.d) && !(n && upcoming(g, n.p))) return { k: 'ojo', t: tr('Atención'), y: tr('Me contaste un atasco.') };
  if (!n) return { k: 'ojo', t: tr('Sin próximo paso'), y: tr('Escribe el siguiente paso para poder avanzar.'), vacia: 1 };
  if (!upcoming(g, n.p)) return { k: 'ojo', t: tr('Sin fecha'), y: tr`«${n.x}» todavía no tiene día.`, fecha: 1 };
  return { k: 'ok', t: tr('En marcha'), y: '' };
}

/* Lo que se hace desde aquí queda en el registro, y se puede deshacer */
function hazlo(x, q, fn) { const a = snapshot(); fn(); const e = record(x, a); if (e) e.q = q; paint(); return e; }
function darDia(g, x = nextOf(g)?.x, p = nextOf(g)?.p || '') { // el primer hueco libre de los próximos siete días
  if (!x) throw new Error(tr('Esta meta no tiene un próximo paso.')); for (let i = 0; i < 7; i++) { const k = NEXT(i), h = slot(k); if (!h) continue; hazlo(tr`${g.n}: ${x}, ${nice(k)} a las ${h}`, 'metas', () => addTask(x, k, h, catOf(g), '', '', { m: g.id, p })); return tr`${nice(k)} a las ${h}`; }
  throw new Error(tr('No encuentro un hueco libre en los próximos siete días.'));
}
function acepta(id, si) { const s = S.sec.sug.find(x => x.id === id); if (!s) return ''; S.sec.sug = S.sec.sug.filter(x => x !== s); const k = s.d && s.d >= now ? s.d : now; if (si) hazlo(tr`Del correo: ${s.x}`, 'sec', () => addTask(s.x, k, s.h, 0, '', 'correo', { cor: s.c })); else paint(); return si ? k : ''; }
const calla = (id, n) => { S.mando.calla = Object.fromEntries([...Object.entries(S.mando.calla).filter(x => x[1] > now), [id, NEXT(n)]]); paint(); };
function pide() { // lo que cada agente necesita de la persona, de más a menos urgente
  const l = [], add = (id, ag, x, sub, a) => { if (!(S.mando.calla[id] > now)) l.push({ id, ag, x, sub, a }); }, voy = g => [tr('Contar cómo voy'), () => { cierraMando(); seguir(g); }];
  const peso = { mal: 0, ojo: 1 }, gs = S.goals.map(g => [g, estado(g)]).filter(([, e]) => e.k in peso).sort((a, b) => peso[a[1].k] - peso[b[1].k]);
  for (const [g, e] of gs) add('g-' + g.id, 'metas', g.n, e.y, e.plazo ? [[tr('Dar un mes más'), () => { hazlo(tr`${g.n}: un mes más de plazo`, 'metas', () => { const was = { ...g }; g.f = NEXT(30); replan(g, was); }); }], voy(g), [tr('Ahora no'), () => calla('g-' + g.id, 7)]] : e.vacia ? [[tr('Escribir el paso'), () => { cierraMando(); S.sel = S.goals.indexOf(g); paint(); Ruta.visit('vision'); $('track').open = true; $('st')?.focus(); }], [tr('Ahora no'), () => calla('g-' + g.id, 7)]] : e.mes ? [[tr`Pasarlo a ${monthName(thisMonth())}`, () => { hazlo(tr`${g.n}: objetivo pendiente, a ${monthName(thisMonth())}`, 'metas', () => bringMonth(e.mes, thisMonth(), g)); }], voy(g), [tr('Ahora no'), () => calla('g-' + g.id, 7)]] : e.fecha ? [[tr('Buscarle hueco'), () => { mandoMsg = tr`«${g.n}» ya tiene hueco: ${darDia(g)}.`; }], [tr('Ahora no'), () => calla('g-' + g.id, 7)]] : [voy(g), [tr('Ahora no'), () => calla('g-' + g.id, 3)]]);
  const o = overdue(); if (o.length) add('atraso', 'sec', o.length === 1 ? tr('1 tarea se quedó atrás') : tr`${o.length} tareas se quedaron atrás`, o.slice(0, 3).map(t => t.x).join(IDIOMA.coma), [[tr('Pasar a hoy'), () => { hazlo(o.length === 1 ? `A hoy: ${o[0].x}` : tr`${o.length} tareas atrasadas, a hoy`, 'sec', () => aHoy(o)); }], [tr('Ahora no'), () => calla('atraso', 1)]]);
  const p = S.me.av.tarde ? huecos(on(now).filter(pasada)) : []; if (p.length) add('tarde', 'sec', tr`Sin hacer a su hora: ${p.length}`, enLista(p).replaceAll('\n', '; '), [[tr('Recolocar así'), () => { cierraTarde(); recoloca(p); }], [tr('Ahora no'), () => calla('tarde', 1)]]);
  for (const s of S.sec.sug.slice(0, 4)) add('s-' + s.id, 'sec', s.x, [tr('Del correo'), s.d && nice(s.d), s.h, s.why].filter(Boolean).join(' · '), [[tr('Añadir'), () => { acepta(s.id, true); }], [tr('Descartar'), () => { acepta(s.id, false); }]]);
  if (S.goals.length && [0, 1, 2].includes(date(now).getDay()) && S.sec.rev !== weekToReview()[0]) add('semana', 'metas', tr('Toca revisar tu semana'), tr('Dos minutos para elegir los tres objetivos de la próxima.'), [[tr('Hacer la revisión'), () => { cierraMando(); openReview(); }], [tr('Ahora no'), () => calla('semana', 1)]]);
  return l;
}
function pulsa(id, t) { const n = pide().find(n => n.id === id), a = n?.a.find(a => a[0] === t); if (!a) throw new Error(tr('Eso ya no está pendiente.')); mandoMsg = ''; a[1](); drawMando(); if ($('mando').open) ($('mbody').querySelector('.pide button') || $('mclose')).focus(); }

/* El agente de metas pregunta cómo va una meta y actúa según la respuesta */
function seguir(g) {
  const n = nextOf(g); if (!n) return speak(finished(g) ? tr`«${g.n}» ya está cumplida. Enhorabuena.` : tr`A «${g.n}» le falta el próximo paso. ¿Cuál sería?`);
  const s = g.s?.find(s => n.p && s[2] === n.p), vivo = f => () => { if (!goal(g.id)) return say(tr('Esa meta ya no está.')); try { return f(); } catch (e) { say(e.message); } };
  const hueco = (x, p) => { try { return tr`Lo tienes ${darDia(g, x, p)}.`; } catch (e) { return e.message; } };
  speak(tr`Seguimiento de «${g.n}». El próximo paso es «${n.x}». ¿Cómo vas?`, [
    ...(s ? [[tr('Hecho'), vivo(() => { hazlo(tr`Paso hecho: ${n.x}`, 'metas', () => { setStep(g, s, true); anota(g, 'avanza'); }); const m = nextOf(g); say(m ? tr`Muy bien. Ahora toca «${m.x}».` : tr('¡Meta cumplida! Enhorabuena.'), m && !upcoming(g, m.p) ? [[tr('Sí, búscale hueco'), vivo(() => say(hueco(m.x, m.p)))], [tr('Ahora no'), () => { }]] : []); })]] : []),
    [tr('He avanzado algo'), vivo(() => { hazlo(tr`Avance en ${g.n}`, 'metas', () => { g.mv = now; anota(g, 'avanza'); }); say(tr('Apuntado. Seguir en movimiento es lo que cuenta.'), upcoming(g, n.p) ? [] : [[tr('Sí, búscale hueco'), vivo(() => say(hueco(n.x, n.p)))], [tr('Ahora no'), () => { }]]); })],
    [tr('Me he atascado'), vivo(() => { say(tr('¿Qué te frena?'), [
      [tr('Es demasiado grande'), vivo(() => { nota(g, 'atasco', tr('Es demasiado grande')); if (who() !== 'no' && !busy) return talk(tr`Me he atascado con «${n.x}», de mi meta «${g.n}»: es demasiado grande. Divídelo en pasos pequeños, que vayan antes, y ponle día y hora al primero.`);
        const x = tr`Primeros 15 minutos: ${n.x}`.slice(0, 120), id = uid(); if (s) hazlo(tr`Paso más pequeño: ${x}`, 'metas', () => g.s.splice(g.s.indexOf(s), 0, [x, 0, id])); say(tr`Lo hacemos más pequeño: «${x}». ${hueco(x, s ? id : '')}`); })],
      [tr('No tengo tiempo'), vivo(() => { nota(g, 'atasco', tr('No tiene tiempo')); const u = upcoming(g, n.p); say(u ? tr`Ya tienes un hueco ${nice(u.k)}${u.t.h ? tr` a las ${u.t.h}` : ''}. Protégelo: con media hora basta para moverlo.` : tr`Te guardo un hueco. ${hueco(n.x, n.p)} Con media hora basta para moverlo.`); })],
      [tr('No me apetece'), vivo(() => { nota(g, 'atasco', tr('No le apetece')); say(`${g.x ? tr`Tu porqué era: «${g.x}». ¿Sigue siendo importante para ti?` : tr('¿Sigue siendo importante para ti?')}`, [[tr('Sí, empiezo con 10 minutos'), vivo(() => say(hueco(tr`10 minutos de: ${n.x}`.slice(0, 120), '')))], [tr('Ahora no'), vivo(() => { nota(g, 'pausa'); say(tr('De acuerdo. No la muevo esta semana, y puedes cambiarla o quitarla cuando quieras.')); })]]); })],
      [tr('Depende de otra persona'), vivo(() => { nota(g, 'atasco', tr('Depende de otra persona')); say(tr`Entonces el paso de hoy es preguntar. ${hueco(tr`Preguntar cómo va: ${n.x}`.slice(0, 120), '')}`); })]]); })],
    [tr('Esta semana no puedo'), vivo(() => { nota(g, 'pausa'); say(tr('Sin problema. No te preguntaré por ella en siete días.')); })]
  ]);
}
function tocaSeguir() { // como mucho una pregunta al día, y una por meta cada siete días
  if (S.mando.u === now) return null; const l = S.goals.map(g => [g, estado(g)]).filter(([g, e]) => (e.k === 'mal' || e.k === 'ojo' && !e.fecha && !e.vacia) && !(S.mando.calla['g-' + g.id] > now) && !(ultimo(g) && daysTo(ultimo(g).d) > -7));
  return l.sort((a, b) => (a[1].k === 'mal' ? 0 : 1) - (b[1].k === 'mal' ? 0 : 1) || idle(b[0]) - idle(a[0]))[0]?.[0] || null;
}

/* Pantalla */
const ICO = { sec: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="4"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14.5h5"/></svg>', metas: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12l7-7"/></svg>' };
const anillo = p => tr`<svg class="anillo" viewBox="0 0 64 64" role="img" aria-label="${Math.round(p * 100)} % completado"><circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="${p * 100} 100" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">${Math.round(p * 100)} %</text></svg>`;
const cierraMando = () => { if ($('mando').open) $('mando').close(); };
const resumenSec = () => { const h = on(now).filter(t => !t.done.includes(now)).length + evOn(now).length; return `${h ? h === 1 ? tr('Hoy queda 1 cosa en tu agenda') : tr`Hoy quedan ${h} cosas en tu agenda` : tr('Tu agenda de hoy está libre')}. ${conf.google.accounts.length ? S.sec.sug.length ? S.sec.sug.length === 1 ? tr('Del correo, 1 pendiente por decidir.') : tr`Del correo, ${S.sec.sug.length} pendientes por decidir.` : tr('Correo al día.') : tr('Aún no hay correo conectado.')}`; };
const resumenMetas = () => { const l = S.goals.map(estado), n = k => l.filter(e => e.k === k).length, b = n('ojo') + n('mal'), v = n('ok'); return !l.length ? tr('Crea tu primera meta y empiezo a seguirla.') : [v && (v === 1 ? tr('1 meta va bien') : tr`${v} metas van bien`), b && (b === 1 ? tr('1 necesita atención') : tr`${b} necesitan atención`), n('no') && tr`${n('no')} en pausa`].filter(Boolean).join(', ') + '.'; };
function abreMando() { mandoMsg = ''; openBot(false); if (!$('mando').open) $('mando').showModal(); drawMando(); }
function drawMando() {
  const l = pide(); $('mandob').innerHTML = tr`<span>Centro de mando</span>${l.length ? tr` <b class="cta" aria-label="${l.length} pendientes">${l.length}</b>` : ''}`; if (!$('mando').open) return;
  const hecho = [...S.reg].reverse().slice(0, 5).map(e => tr`<li>${ICO[e.q || 'sec']}<p>${esc(e.x)}<small>${EQUIPO[e.q || 'sec']}, ${new Date(e.t).toLocaleString(IDIOMA.loc, { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></p><button class="soft" data-mun="${e.id}">Deshacer</button></li>`).join('');
  $('mbody').innerHTML = tr`<p class="lead">${l.length ? S.me.name ? l.length === 1 ? tr`${esc(S.me.name)}, tu equipo necesita una decisión tuya.` : tr`${esc(S.me.name)}, tu equipo necesita ${l.length} decisiones tuyas.` : l.length === 1 ? tr('Tu equipo necesita una decisión tuya.') : tr`Tu equipo necesita ${l.length} decisiones tuyas.` : tr('Todo en marcha. Ahora no necesitan nada de ti.')}</p><p id="mmsg" role="status" class="okk">${esc(mandoMsg)}</p>
  <div class="eq"><article class="ag"><h4>${ICO.sec}Secretario</h4><p>${esc(resumenSec())}</p></article><article class="ag"><h4>${ICO.metas}Agente de metas</h4><p>${esc(resumenMetas())}</p></article></div>
  <div class="mg"><div><h3>Te necesitan</h3><div class="pide">${l.slice(0, 8).map(n => `<article><small>${ICO[n.ag]}${EQUIPO[n.ag]}</small><b>${esc(n.x)}</b><p>${esc(n.sub)}</p><div class="row">${n.a.map((a, i) => `<button class="${i ? 'soft' : 'go'}" data-mp="${esc(n.id)}" data-mt="${esc(a[0])}">${a[0]}</button>`).join('')}</div></article>`).join('') || tr('<p class="no">Cuando haya algo que decidir, aparecerá aquí.</p>')}${l.length > 8 ? tr`<p class="no">Y ${l.length - 8} más, cuando resuelvas estas.</p>` : ''}</div>
  ${hecho ? tr`<h3>Lo último que han hecho</h3><ul class="uh">${hecho}</ul>` : ''}</div>
  <div><div class="mh"><h3>Seguimiento de tus metas</h3>${who() === 'no' ? '' : tr('<button class="txt" id="mrep">Repasarlas con Volta</button>')}</div>${S.goals.map((g, i) => { const e = estado(g), w = semanas(g), n = nextOf(g), u = ultimo(g), m = Math.max(3, ...w), t = w.reduce((a, b) => a + b, 0); return `<article class="sg"><div class="sra">${anillo(progress(g)[0])}</div><div><p class="st"><b>${esc(g.n)}</b><span class="est ${e.k}">${e.t}</span></p><p>${esc(e.y || (n ? tr`Próximo paso: ${n.x}${upcoming(g, n.p) ? ', ' + nice(upcoming(g, n.p).k) : ''}` : progress(g)[1]))}</p>${u ? tr`<small>Seguimiento del ${bajaFecha(fmt(date(u.d), { day: 'numeric', month: 'long' }))}: ${COMO[u.r]}${u.n ? `. ${esc(u.n)}` : ''}</small>` : ''}${finished(g) ? '' : tr`<button class="txt" data-mseg="${esc(g.id)}">Contar cómo voy</button>`}</div><div class="sem">${t ? tr`<span role="img" aria-label="Días con avance en las últimas ocho semanas: ${w.join(IDIOMA.coma)}">${w.map(x => `<i style="height:${x ? Math.max(12, x / m * 100) : 0}%"></i>`).join('')}</span><small>${t === 1 ? tr('1 día') : tr`${t} días`} con avance en 8 semanas</small>` : ''}</div></article>`; }).join('') || tr('<p class="no">Todavía no tienes metas. Crea la primera en tu vision board.</p>')}</div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.id === 'mandob') abreMando(); else if (b.id === 'mclose') cierraMando();
  else if (b.id === 'mrep') { cierraMando(); openBot(); talk(tr('Repasa conmigo todas mis metas: cuáles van bien, cuál es la que más me conviene mover ahora y qué haremos esta semana.')); }
  else if (d.mp) { try { pulsa(d.mp, d.mt); } catch (x) { mandoMsg = x.message; drawMando(); } } else if (d.mseg) { const g = goal(d.mseg); cierraMando(); if (g) seguir(g); }
  else if (d.mun) { const r = S.reg.find(x => x.id === d.mun); b.disabled = true; if (r) undoEntry(r).then(() => { mandoMsg = tr('Deshecho.'); }).catch(x => { mandoMsg = x.message; }).finally(drawMando); }
});
