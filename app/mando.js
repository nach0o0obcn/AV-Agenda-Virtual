'use strict';
// Centro de mando: qué necesita de la persona el secretario y el agente de metas, qué se ha hecho y cómo va cada meta. Todo se calcula sin IA.
const EQUIPO = { sec: 'Secretario', metas: 'Agente de metas' }, DE_METAS = /meta|paso|objetivo|avance|planificar|seguimiento|foto/;
const COMO = { avanza: 'Avanzando', atasco: 'Con un atasco', pausa: 'En pausa esta semana' };
let mandoMsg = '';

/* Historia de cada meta: un punto por día en que cambia su progreso */
function guardaAvance() { for (const g of S.goals) { const p = Math.round(progress(g)[0] * 1000) / 1000, l = S.mando.av[g.id] ||= [], u = l.at(-1); if (u?.[1] === p) continue; if (u?.[0] === now) u[1] = p; else l.push([now, p]); if (l.length > 150) l.shift(); } }
const ultimo = g => S.mando.seg.findLast(s => s.m === g.id);
function anota(g, r, n = '') { S.mando.seg = [...S.mando.seg, { id: uid(), d: now, m: g.id, r, n: n.slice(0, 200) }].slice(-300); }
const nota = (g, r, n) => hazlo(`Seguimiento de ${g.n}: ${COMO[r].toLowerCase()}`, 'metas', () => anota(g, r, n));
function semanas(g) { // días con avance en cada una de las últimas ocho semanas
  const dias = new Set(S.tasks.filter(t => t.m === g.id).flatMap(t => t.done)); (S.mando.av[g.id] || []).forEach(([d, p], i, l) => { if (i && p > l[i - 1][1]) dias.add(d); }); for (const s of S.mando.seg) if (s.m === g.id && s.r === 'avanza') dias.add(s.d);
  return [7, 6, 5, 4, 3, 2, 1, 0].map(n => { const a = addDays(perKey('week'), -7 * n), b = addDays(a, 6); return [...dias].filter(d => d >= a && d <= b).length; });
}
function estado(g) { // siempre con su motivo, para que se entienda
  if (finished(g)) return { k: 'ok', t: 'Cumplida', y: '' }; const u = ultimo(g), n = nextOf(g), d = g.f ? daysTo(g.f) : null;
  if (d !== null && d < 0) return { k: 'mal', t: 'Fuera de plazo', y: `La fecha límite pasó hace ${-d} ${d === -1 ? 'día' : 'días'}.`, plazo: 1 };
  if (u?.r === 'pausa' && daysTo(u.d) > -7) return { k: 'no', t: 'En pausa', y: 'Me dijiste que esta semana no podías.' };
  if (idle(g) >= 14) return { k: 'mal', t: 'Parada', y: `Lleva ${idle(g)} días sin avanzar.` };
  const mes = back('month', 1), o = ofGoal(g, mes); // solo el mes anterior: la cuota de un mes ya pasado no se puede recuperar
  if (o && !o[1] && !o[2] && !o[3].q) return { k: 'ojo', t: 'Atención', y: `Quedó sin cumplir el objetivo de ${monthName(mes)}: ${o[0]}.`, ...(!calculated(o) && { mes }) };
  if (d !== null && d <= 21 && progress(g)[0] < .7) return { k: 'ojo', t: 'Atención', y: `${d === 0 ? 'La fecha límite es hoy' : d === 1 ? 'Queda 1 día' : `Quedan ${d} días`} y llevas el ${Math.round(progress(g)[0] * 100)} %.` };
  if (u?.r === 'atasco' && daysTo(u.d) > -7 && !(g.mv > u.d) && !(n && upcoming(g, n.p))) return { k: 'ojo', t: 'Atención', y: 'Me contaste un atasco.' };
  if (!n) return { k: 'ojo', t: 'Sin próximo paso', y: 'Escribe el siguiente paso para poder avanzar.', vacia: 1 };
  if (!upcoming(g, n.p)) return { k: 'ojo', t: 'Sin fecha', y: `«${n.x}» todavía no tiene día.`, fecha: 1 };
  return { k: 'ok', t: 'En marcha', y: '' };
}

/* Lo que se hace desde aquí queda en el registro, y se puede deshacer */
function hazlo(x, q, fn) { const a = snapshot(); fn(); const e = record(x, a); if (e) e.q = q; paint(); return e; }
function darDia(g, x = nextOf(g)?.x, p = nextOf(g)?.p || '') { // el primer hueco libre de los próximos siete días
  if (!x) throw new Error('Esta meta no tiene un próximo paso.'); for (let i = 0; i < 7; i++) { const k = NEXT(i), h = slot(k); if (!h) continue; hazlo(`${g.n}: ${x}, ${nice(k)} a las ${h}`, 'metas', () => addTask(x, k, h, catOf(g), '', '', { m: g.id, p })); return `${nice(k)} a las ${h}`; }
  throw new Error('No encuentro un hueco libre en los próximos siete días.');
}
function acepta(id, si) { const s = S.sec.sug.find(x => x.id === id); if (!s) return ''; S.sec.sug = S.sec.sug.filter(x => x !== s); const k = s.d && s.d >= now ? s.d : now; if (si) hazlo(`Del correo: ${s.x}`, 'sec', () => addTask(s.x, k, s.h, 0, '', 'correo', { cor: s.c })); else paint(); return si ? k : ''; }
const calla = (id, n) => { S.mando.calla = Object.fromEntries([...Object.entries(S.mando.calla).filter(x => x[1] > now), [id, NEXT(n)]]); paint(); };
function pide() { // lo que cada agente necesita de la persona, de más a menos urgente
  const l = [], add = (id, ag, x, sub, a) => { if (!(S.mando.calla[id] > now)) l.push({ id, ag, x, sub, a }); }, voy = g => ['Contar cómo voy', () => { cierraMando(); seguir(g); }];
  const peso = { mal: 0, ojo: 1 }, gs = S.goals.map(g => [g, estado(g)]).filter(([, e]) => e.k in peso).sort((a, b) => peso[a[1].k] - peso[b[1].k]);
  for (const [g, e] of gs) add('g-' + g.id, 'metas', g.n, e.y, e.plazo ? [['Dar un mes más', () => { hazlo(`${g.n}: un mes más de plazo`, 'metas', () => { const was = { ...g }; g.f = NEXT(30); replan(g, was); }); }], voy(g), ['Ahora no', () => calla('g-' + g.id, 7)]] : e.vacia ? [['Escribir el paso', () => { cierraMando(); S.sel = S.goals.indexOf(g); paint(); Ruta.visit('vision'); $('track').open = true; $('st')?.focus(); }], ['Ahora no', () => calla('g-' + g.id, 7)]] : e.mes ? [[`Pasarlo a ${monthName(thisMonth())}`, () => { hazlo(`${g.n}: objetivo pendiente, a ${monthName(thisMonth())}`, 'metas', () => bringMonth(e.mes, thisMonth(), g)); }], voy(g), ['Ahora no', () => calla('g-' + g.id, 7)]] : e.fecha ? [['Buscarle hueco', () => { mandoMsg = `«${g.n}» ya tiene hueco: ${darDia(g)}.`; }], ['Ahora no', () => calla('g-' + g.id, 7)]] : [voy(g), ['Ahora no', () => calla('g-' + g.id, 3)]]);
  const o = overdue(); if (o.length) add('atraso', 'sec', o.length === 1 ? '1 tarea se quedó atrás' : `${o.length} tareas se quedaron atrás`, o.slice(0, 3).map(t => t.x).join(', '), [['Pasar a hoy', () => { hazlo(o.length === 1 ? `A hoy: ${o[0].x}` : `${o.length} tareas atrasadas, a hoy`, 'sec', () => { for (const t of o) t.d = now; }); }], ['Ahora no', () => calla('atraso', 1)]]);
  for (const s of S.sec.sug.slice(0, 4)) add('s-' + s.id, 'sec', s.x, ['Del correo', s.d && nice(s.d), s.h, s.why].filter(Boolean).join(' · '), [['Añadir', () => { acepta(s.id, true); }], ['Descartar', () => { acepta(s.id, false); }]]);
  if (S.goals.length && [0, 1, 2].includes(date(now).getDay()) && S.sec.rev !== weekToReview()[0]) add('semana', 'metas', 'Toca revisar tu semana', 'Dos minutos para elegir los tres objetivos de la próxima.', [['Hacer la revisión', () => { cierraMando(); openReview(); }], ['Ahora no', () => calla('semana', 1)]]);
  return l;
}
function pulsa(id, t) { const n = pide().find(n => n.id === id), a = n?.a.find(a => a[0] === t); if (!a) throw new Error('Eso ya no está pendiente.'); mandoMsg = ''; a[1](); drawMando(); if ($('mando').open) ($('mbody').querySelector('.pide button') || $('mclose')).focus(); }

/* El agente de metas pregunta cómo va una meta y actúa según la respuesta */
function seguir(g) {
  const n = nextOf(g); if (!n) return speak(finished(g) ? `«${g.n}» ya está cumplida. Enhorabuena.` : `A «${g.n}» le falta el próximo paso. ¿Cuál sería?`);
  const s = g.s?.find(s => n.p && s[2] === n.p), vivo = f => () => { if (!goal(g.id)) return say('Esa meta ya no está.'); try { return f(); } catch (e) { say(e.message); } };
  const hueco = (x, p) => { try { return `Lo tienes ${darDia(g, x, p)}.`; } catch (e) { return e.message; } };
  speak(`Seguimiento de «${g.n}». El próximo paso es «${n.x}». ¿Cómo vas?`, [
    ...(s ? [['Hecho', vivo(() => { hazlo(`Paso hecho: ${n.x}`, 'metas', () => { setStep(g, s, true); anota(g, 'avanza'); }); const m = nextOf(g); say(m ? `Muy bien. Ahora toca «${m.x}».` : '¡Meta cumplida! Enhorabuena.', m && !upcoming(g, m.p) ? [['Sí, búscale hueco', vivo(() => say(hueco(m.x, m.p)))], ['Ahora no', () => { }]] : []); })]] : []),
    ['He avanzado algo', vivo(() => { hazlo(`Avance en ${g.n}`, 'metas', () => { g.mv = now; anota(g, 'avanza'); }); say('Apuntado. Seguir en movimiento es lo que cuenta.', upcoming(g, n.p) ? [] : [['Sí, búscale hueco', vivo(() => say(hueco(n.x, n.p)))], ['Ahora no', () => { }]]); })],
    ['Me he atascado', vivo(() => { say('¿Qué te frena?', [
      ['Es demasiado grande', vivo(() => { nota(g, 'atasco', 'Es demasiado grande'); if (who() !== 'no' && !busy) return talk(`Me he atascado con «${n.x}», de mi meta «${g.n}»: es demasiado grande. Divídelo en pasos pequeños, que vayan antes, y ponle día y hora al primero.`);
        const x = `Primeros 15 minutos: ${n.x}`.slice(0, 120), id = uid(); if (s) hazlo(`Paso más pequeño: ${x}`, 'metas', () => g.s.splice(g.s.indexOf(s), 0, [x, 0, id])); say(`Lo hacemos más pequeño: «${x}». ${hueco(x, s ? id : '')}`); })],
      ['No tengo tiempo', vivo(() => { nota(g, 'atasco', 'No tiene tiempo'); const u = upcoming(g, n.p); say(u ? `Ya tienes un hueco ${nice(u.k)}${u.t.h ? ' a las ' + u.t.h : ''}. Protégelo: con media hora basta para moverlo.` : `Te guardo un hueco. ${hueco(n.x, n.p)} Con media hora basta para moverlo.`); })],
      ['No me apetece', vivo(() => { nota(g, 'atasco', 'No le apetece'); say(`${g.x ? `Tu porqué era: «${g.x}». ¿Sigue siendo importante para ti?` : '¿Sigue siendo importante para ti?'}`, [['Sí, empiezo con 10 minutos', vivo(() => say(hueco(`10 minutos de: ${n.x}`.slice(0, 120), '')))], ['Ahora no', vivo(() => { nota(g, 'pausa'); say('De acuerdo. No la muevo esta semana, y puedes cambiarla o quitarla cuando quieras.'); })]]); })],
      ['Depende de otra persona', vivo(() => { nota(g, 'atasco', 'Depende de otra persona'); say(`Entonces el paso de hoy es preguntar. ${hueco(`Preguntar cómo va: ${n.x}`.slice(0, 120), '')}`); })]]); })],
    ['Esta semana no puedo', vivo(() => { nota(g, 'pausa'); say('Sin problema. No te preguntaré por ella en siete días.'); })]
  ]);
}
function tocaSeguir() { // como mucho una pregunta al día, y una por meta cada siete días
  if (S.mando.u === now) return null; const l = S.goals.map(g => [g, estado(g)]).filter(([g, e]) => (e.k === 'mal' || e.k === 'ojo' && !e.fecha && !e.vacia) && !(S.mando.calla['g-' + g.id] > now) && !(ultimo(g) && daysTo(ultimo(g).d) > -7));
  return l.sort((a, b) => (a[1].k === 'mal' ? 0 : 1) - (b[1].k === 'mal' ? 0 : 1) || idle(b[0]) - idle(a[0]))[0]?.[0] || null;
}

/* Pantalla */
const ICO = { sec: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="4"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14.5h5"/></svg>', metas: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12l7-7"/></svg>' };
const anillo = p => `<svg class="anillo" viewBox="0 0 64 64" role="img" aria-label="${Math.round(p * 100)} % completado"><circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="${p * 100} 100" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">${Math.round(p * 100)} %</text></svg>`;
const cierraMando = () => { if ($('mando').open) $('mando').close(); };
const resumenSec = () => { const h = on(now).filter(t => !t.done.includes(now)).length + evOn(now).length; return `${h ? `Hoy ${h === 1 ? 'queda 1 cosa' : `quedan ${h} cosas`} en tu agenda` : 'Tu agenda de hoy está libre'}. ${conf.google.accounts.length ? S.sec.sug.length ? `Del correo, ${S.sec.sug.length === 1 ? '1 pendiente' : S.sec.sug.length + ' pendientes'} por decidir.` : 'Correo al día.' : 'Aún no hay correo conectado.'}`; };
const resumenMetas = () => { const l = S.goals.map(estado), n = k => l.filter(e => e.k === k).length, b = n('ojo') + n('mal'), v = n('ok'); return !l.length ? 'Crea tu primera meta y empiezo a seguirla.' : [v && `${v === 1 ? '1 meta va' : v + ' metas van'} bien`, b && `${b === 1 ? '1 necesita' : b + ' necesitan'} atención`, n('no') && `${n('no')} en pausa`].filter(Boolean).join(', ') + '.'; };
function abreMando() { mandoMsg = ''; openBot(false); if (!$('mando').open) $('mando').showModal(); drawMando(); }
function drawMando() {
  const l = pide(); $('mandob').innerHTML = `<span>Centro de mando</span>${l.length ? ` <b class="cta" aria-label="${l.length} pendientes">${l.length}</b>` : ''}`; if (!$('mando').open) return;
  const hecho = [...S.reg].reverse().slice(0, 5).map(e => `<li>${ICO[e.q || 'sec']}<p>${esc(e.x)}<small>${EQUIPO[e.q || 'sec']}, ${new Date(e.t).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></p><button class="soft" data-mun="${e.id}">Deshacer</button></li>`).join('');
  $('mbody').innerHTML = `<p class="lead">${l.length ? `${S.me.name ? esc(S.me.name) + ', tu' : 'Tu'} equipo necesita ${l.length === 1 ? 'una decisión tuya' : l.length + ' decisiones tuyas'}.` : 'Todo en marcha. Ahora no necesitan nada de ti.'}</p><p id="mmsg" role="status" class="okk">${esc(mandoMsg)}</p>
  <div class="eq"><article class="ag"><h4>${ICO.sec}Secretario</h4><p>${esc(resumenSec())}</p></article><article class="ag"><h4>${ICO.metas}Agente de metas</h4><p>${esc(resumenMetas())}</p></article></div>
  <div class="mg"><div><h3>Te necesitan</h3><div class="pide">${l.slice(0, 8).map(n => `<article><small>${ICO[n.ag]}${EQUIPO[n.ag]}</small><b>${esc(n.x)}</b><p>${esc(n.sub)}</p><div class="row">${n.a.map((a, i) => `<button class="${i ? 'soft' : 'go'}" data-mp="${esc(n.id)}" data-mt="${esc(a[0])}">${a[0]}</button>`).join('')}</div></article>`).join('') || '<p class="no">Cuando haya algo que decidir, aparecerá aquí.</p>'}${l.length > 8 ? `<p class="no">Y ${l.length - 8} más, cuando resuelvas estas.</p>` : ''}</div>
  ${hecho ? `<h3>Lo último que han hecho</h3><ul class="uh">${hecho}</ul>` : ''}</div>
  <div><div class="mh"><h3>Seguimiento de tus metas</h3>${who() === 'no' ? '' : '<button class="txt" id="mrep">Repasarlas con Volta</button>'}</div>${S.goals.map((g, i) => { const e = estado(g), w = semanas(g), n = nextOf(g), u = ultimo(g), m = Math.max(3, ...w), t = w.reduce((a, b) => a + b, 0); return `<article class="sg"><div class="sra">${anillo(progress(g)[0])}</div><div><p class="st"><b>${esc(g.n)}</b><span class="est ${e.k}">${e.t}</span></p><p>${esc(e.y || (n ? `Próximo paso: ${n.x}${upcoming(g, n.p) ? ', ' + nice(upcoming(g, n.p).k) : ''}` : progress(g)[1]))}</p>${u ? `<small>Seguimiento del ${fmt(date(u.d), { day: 'numeric', month: 'long' }).toLowerCase()}: ${COMO[u.r]}${u.n ? `. ${esc(u.n)}` : ''}</small>` : ''}${finished(g) ? '' : `<button class="txt" data-mseg="${esc(g.id)}">Contar cómo voy</button>`}</div><div class="sem">${t ? `<span role="img" aria-label="Días con avance en las últimas ocho semanas: ${w.join(', ')}">${w.map(x => `<i style="height:${x ? Math.max(12, x / m * 100) : 0}%"></i>`).join('')}</span><small>${t === 1 ? '1 día' : t + ' días'} con avance en 8 semanas</small>` : ''}</div></article>`; }).join('') || '<p class="no">Todavía no tienes metas. Crea la primera en tu vision board.</p>'}</div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.id === 'mandob') abreMando(); else if (b.id === 'mclose') cierraMando();
  else if (b.id === 'mrep') { cierraMando(); openBot(); talk('Repasa conmigo todas mis metas: cuáles van bien, cuál es la que más me conviene mover ahora y qué haremos esta semana.'); }
  else if (d.mp) { try { pulsa(d.mp, d.mt); } catch (x) { mandoMsg = x.message; drawMando(); } } else if (d.mseg) { const g = goal(d.mseg); cierraMando(); if (g) seguir(g); }
  else if (d.mun) { const r = S.reg.find(x => x.id === d.mun); b.disabled = true; if (r) undoEntry(r).then(() => { mandoMsg = 'Deshecho.'; }).catch(x => { mandoMsg = x.message; }).finally(drawMando); }
});
