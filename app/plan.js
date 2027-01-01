'use strict';
// El hilo de la aplicación: foto → próximo paso → objetivo → día y hora. Y el registro de lo que hace Volta.
// v4 tenía un solo vector mensual correspondiente a 2027.
function monthsFor(g, k = now) {
  const year = k.slice(0, 4);
  if (year === '2027') return g.m;
  g.years ||= {};
  return g.years[year] ||= Array(12).fill('');
}
const eventKey = e => JSON.stringify([e.a, e.id]);
const goal = id => S.goals.find(g => g.id === id), NEXT = n => { const d = date(now); d.setDate(d.getDate() + n); return key(d); };
const daysTo = d => Math.round((date(d) - date(now)) / 864e5), idle = g => g.mv ? -daysTo(g.mv) : 0, finished = g => progress(g)[0] >= 1;
const catOf = g => ({ gym: 2, playa: 3, ventas: 1, europa: 1 }[g?.a] ?? 0);

/* Al cumplir algo en un sitio, avanza en los demás */
function setStep(g, s, on) { s[1] = +on; if (on) g.mv = now; for (const t of S.tasks) if (t.p === s[2] && !t.r) t.done = on ? [t.d] : []; for (const [p] of PER) for (const o of goalsOf(p)) if (o[3]?.p && o[3].p === s[2]) o[1] = +on;
  for (const l of Object.values(S.month)) for (const o of l) if (o[3]?.pl || o[3]?.de) { if (o[3].p === s[2]) o[1] = +on; else if (o[3].ps?.includes(s[2])) o[1] = +g.s.filter(x => o[3].ps.includes(x[2])).every(x => x[1]); } }
function setDone(t, k, on) {
  if (t.done.includes(k) === on) return; t.done = t.done.filter(d => d !== k); if (on) t.done.push(k);
  for (const [p] of PER) for (const o of S[p][perKey(p, k)] || []) if (o[3]?.task === t.id || (t.p && o[3]?.p === t.p && o[3]?.m === t.m)) o[1] = +on;
  const g = goal(t.m), s = g?.s?.find(s => t.p && s[2] === t.p); if (!g) return; if (on) g.mv = now; if (s) return setStep(g, s, on);
  if (g.k === 'meses' && g.u !== '€') { const i = +k.slice(5, 7) - 1; const months = monthsFor(g,k); months[i] = Math.max(0, (+months[i] || 0) + (on ? 1 : -1)); syncYear(g); }
}
function setObj(o, on) {
  o[1] = +on; const g = goal(o[3]?.m); if (!g) return; const l = (g.s || []).filter(s => (o[3].p && s[2] === o[3].p) || o[3].ps?.includes(s[2])); if (l.length) return l.forEach(s => setStep(g, s, on));
  if (yearDone(o, g, on)) return; sameGoal(o, on);
  const t = S.tasks.find(t => !t.r && t.m === g.id && t.id === o[3]?.task); if (t) setDone(t, t.d, on); else if (on) g.mv = now;
}
const upcoming = (g, p) => { for (let n = 0; n < 45; n++) { const k = NEXT(n), t = on(k).find(t => t.m === g.id && (!p || t.p === p) && !t.done.includes(k)); if (t) return { t, k }; } return null; };
function nextOf(g) { // el siguiente paso real de una meta
  if (finished(g)) return null; if (g.k === 'pasos') { const s = g.s.find(s => !s[1]); return s ? { x: s[0], p: s[2] } : null; }
  return { x: g.k === 'euros' ? tr`Apartar dinero: ${g.n}` : g.u === '€' ? tr`Dedicar una hora a: ${g.n}` : g.n, p: '' };
}
function slot(k, len = 60, extra = []) { // primer hueco libre, a la hora en que la persona rinde mejor si se puede
  const from = mins(S.me.from), to = mins(S.me.to), n = new Date(), min = k === now ? Math.max(from, Math.ceil((n.getHours() * 60 + n.getMinutes() + 15) / 15) * 15) : from, used = [...busyIntervals(k, 0, 1440), ...extra];
  for (const s of [Math.max(min, { tarde: 900, noche: 1140 }[S.me.yo.rinde] || from), min]) { let at = s, hit; while ((hit = used.find(b => at < b[1] && at + len > b[0]))) at = hit[1] + 15; if (at + len <= to) return hm(at); } return '';
}
function drawNext(g) {
  const n = nextOf(g), u = n && upcoming(g, n.p), w = goalsOf('week').some(o => n && o[3]?.m === g.id && (o[3].p || '') === n.p), d = g.f ? daysTo(g.f) : null;
  $('gnext').innerHTML = (n ? tr`<p><small>Próximo paso</small><b>${esc(n.x)}</b>${u ? `<span class="okk">${esc(fmt(date(u.k), LONG))}${u.t.h ? ', ' + u.t.h : ''}</span>` : ''}</p><div class="row">${u ? '' : tr('<button class="go" id="gplan">Ponerle día y hora</button>')}${w ? '' : tr('<button class="soft" id="gweek">Objetivo de esta semana</button>')}</div>` : `<p><b>${finished(g) ? tr('¡Meta cumplida!') : tr('Añade el próximo paso en «Ver seguimiento».')}</b></p>`)
    + (g.f || g.si ? `<p class="note">${g.f ? tr`Fecha límite: ${bajaFecha(fmt(date(g.f), { day: 'numeric', month: 'long', year: 'numeric' }))}${finished(g) ? '' : d < 0 ? tr` (pasó hace ${-d} días)` : d === 0 ? tr(' (hoy)') : tr` (faltan ${d} días)`}. ` : ''}${g.si ? tr`Si ${esc(g.si)}, haré esto: ${esc(g.haz)}.` : ''}</p>` : tr('<button class="txt" id="gfull">Añadir fecha límite y plan</button>'));
}
function planGoal(g) {
  Ruta.escribe(false);
  const n = nextOf(g); if (!n) return; let k = now, h = ''; for (let i = 0; i < 7 && !h; i++) { k = NEXT(i); h = slot(k); }
  resetTask(); goTo(k); $('tt').value = n.x; $('td').value = k; $('th').value = h; $('tc').value = catOf(g); $('tmeta').value = g.id; $('tmeta').dataset.p = n.p; $('tt').scrollIntoView({ block: 'center' }); $('tgo').focus(); message(tr('Te propongo este hueco. Cámbialo si quieres y pulsa «Agendar».'));
}
const drawMetas = () => { const v = $('tmeta').value; $('tmeta').innerHTML = tr`<option value="">Sin meta</option>${S.goals.map(g => tr`<option value="${esc(g.id)}">Meta: ${esc(g.n)}</option>`).join('')}`; $('tmeta').value = goal(v) ? v : ''; };

/* Registro: cada cambio de Volta guarda cómo estaba antes, y se puede deshacer uno a uno */
let turn = [], count = 0, gop = null, snap0 = null, chain = Promise.resolve();
const pack = l => Object.fromEntries(l.map(x => [x.id, JSON.stringify(x)]));
const snapshot = () => ({ tasks: pack(S.tasks), goals: pack(S.goals), ...Object.fromEntries(PER.map(([p]) => [p, Object.fromEntries(Object.entries(S[p]).map(([k, l]) => [k, JSON.stringify(l)]))])), seg: pack(S.mando.seg), sabe: { x: JSON.stringify(S.me.sabe) } });
function record(x, a, g = null) {
  const b = snapshot(), u = []; for (const c of Object.keys(b)) for (const k of new Set([...Object.keys(a[c]), ...Object.keys(b[c])])) if (a[c][k] !== b[c][k]) u.push([c, k, a[c][k] ?? null, b[c][k] ?? null]);
  if (!u.length && !g) return null; const e = { id: uid(), t: Date.now(), x, u, ...(g && { g }) }; S.reg = [...S.reg, e].slice(-60); return e;
}
async function undoEntry(e) {
  const c = { ...snapshot(), sug: pack(S.sec.sug) };
  const linked = new Map();
  const changed = e.u.some(([k, id, , n]) => {
    const current = c[k][id] ?? null;
    if (k !== 'tasks' || !n || !current) return current !== n;
    const t = JSON.parse(current), expected = JSON.parse(n);
    if (!t.g || !expected.g || eventKey(t.g) !== eventKey(expected.g)) return current !== n;
    linked.set(id, t.g);
    delete t.g; delete expected.g;
    return JSON.stringify(t) !== JSON.stringify(expected);
  });
  if (changed) throw new Error(tr`«${e.x}» ha cambiado después, así que no lo toco.`);
  if (e.g) {
    if (e.g.old) {
      const result = await api.writeEvent(e.g.a, e.g.id, times(e.g.old.x, e.g.old.d, e.g.old.h, e.g.old.min), e.g.tag);
      const previous = S.reg.slice(0, S.reg.indexOf(e)).reverse().find(item => item.g && eventKey(item.g) === eventKey(e.g));
      if (previous && e.g.beforeTag && previous.g.tag === e.g.beforeTag) previous.g.tag = result.tag;
    } else await api.delEvent(e.g.a, e.g.id, e.g.tag);
  }
  for (const [k, id, o] of e.u) { const v = o && JSON.parse(o); if (k === 'tasks' && v && linked.has(id)) v.g = linked.get(id);
    if (k === 'tasks' || k === 'goals') { const i = S[k].findIndex(x => x.id === id); if (!v) S[k].splice(i, 1); else if (i < 0) S[k].push(v); else S[k][i] = v; }
    else if (k === 'seg') { S.mando.seg = S.mando.seg.filter(x => x.id !== id); if (v) S.mando.seg.unshift(v); }
    else if (k === 'sabe') S.me.sabe = v; else if (k === 'sug') { S.sec.sug = S.sec.sug.filter(x => x.id !== id); if (v) S.sec.sug.push(v); } else if (v) S[k][id] = v; else delete S[k][id]; }
  S.reg = S.reg.filter(r => r.id !== e.id); await loadPics(); paint(); if (e.g || linked.size) await sync(true);
}
async function undoTurn(l) { const bad = []; for (const e of [...l].reverse()) try { await undoEntry(e); } catch (x) { bad.push(x.message); } say(bad.length ? bad.join('\n') : tr('Deshecho.')); }
const loadPics = () => Promise.all([...S.goals.map(g => g.p), ...Mural.fotos()].filter(p => p && !pics[p]).map(async p => { pics[p] = await api.photo(p); }));
function drawReg() { const l = [...S.reg].reverse().slice(0, 20); $('reg').hidden = !l.length; $('regl').innerHTML = l.map(e => tr`<li><p>${esc(e.x)}<small>${new Date(e.t).toLocaleString(IDIOMA.loc, { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}${e.g ? tr(' · Google') : ''}</small></p><button class="soft" data-un="${e.id}">Deshacer</button></li>`).join(''); }

/* Tareas enlazadas con Google: el cambio viaja en los dos sentidos */
const linkDiff = t => t.g?.d && (t.x !== t.g.x || t.d !== t.g.d || t.h !== t.g.h || (t.h && t.duration && t.duration !== t.g.min));
let pushing = null, pushTimer, pushWait = 0;
function pushSoon() { if (Date.now() > pushWait && S.tasks.some(linkDiff)) { clearTimeout(pushTimer); pushTimer = setTimeout(pushLinks, 1200); } }
function pushLinks() {
  if (!savedLocally) return Promise.resolve();
  return pushing ||= (async () => {
    for (const t of S.tasks.filter(t => linkDiff(t) && accounts.includes(t.g.a))) { const w = { x: t.x, d: t.d, h: t.h, min: t.duration || t.g.min || 45 };
      try {
        if (!savedLocally) break;
        const r = await api.writeEvent(t.g.a, t.g.id, times(w.x, w.d, w.h, w.h ? w.min : 1), t.g.tag); const c = S.tasks.find(q => q.id === t.id); if (c?.g) Object.assign(c.g, w, { tag: r.tag, at: Date.now() }); pushWait = 0; }
      catch (e) { pushWait = Date.now() + 3e5; secErr = tr`«${t.x}» aún no está al día en Google. ${e.message}`; drawSec(); } }
    save(true);
  })().finally(() => { pushing = null; });
}
async function pushTask(t, a) { const w = { x: t.x, d: t.d, h: t.h }, r = await api.writeEvent(a, '', times(w.x, w.d, w.h, t.duration || 45)); t.g = { a, id: r.id, tag: r.tag, ...w, min: t.duration || 45, at: Date.now() }; save(true); }
function pullLinks(start, ok) { // cambios hechos en Google o en el móvil
  const moved = [], gone = [];
  for (const t of S.tasks) { const g = t.g; if (!g || !accounts.includes(g.a) || g.at >= start) continue; const e = events.find(e => e.a === g.a && e.id === g.id), x = e?.x.slice(0, 160);
    if (!e) { if (ok && daysTo(t.d) > -60 && daysTo(t.d) < 390 && !(g.at > start - 6e4)) { delete t.g; gone.push(t.x); } continue; }
    if (!g.d) { if (x === t.x && e.d === t.d && e.h === t.h) Object.assign(g, { x, d: e.d, h: e.h, min: e.min, tag: e.tag, at: 1 }); else delete t.g; continue; }
    if (linkDiff(t)) {
      if (!g.tag && x === g.x && e.d === g.d && e.h === g.h && e.min === g.min) g.tag = e.tag;
      if (g.tag && e.tag && g.tag !== e.tag) secErr = tr`Conflicto en «${t.x}». AV propone ${t.d} ${t.h}. Google conserva ${e.d} ${e.h}. No se ha sobrescrito la cita.`;
      continue;
    }
    if (e.min) { g.min = e.min; if (t.duration) t.duration = e.min; }
    if (e.tag) g.tag = e.tag;
    if (x === g.x && e.d === g.d && e.h === g.h) continue;
    if (!t.r && t.done.length) t.done = [e.d]; Object.assign(t, { x, d: e.d, h: e.h }); Object.assign(g, { x, d: e.d, h: e.h }); moved.push(`${x}: ${nice(e.d)}${e.h ? tr` a las ${e.h}` : ''}`); }
  if (moved.length || gone.length) { save(true); say([moved.length && tr`Has cambiado en Google, y ya está al día aquí:\n${moved.join('\n')}`, gone.length && tr`Ya no está en Google, pero la conservo aquí: ${gone.join(IDIOMA.coma)}.`].filter(Boolean).join('\n\n')); }
}

/* Cierre del día: se calcula sin IA */
function closeDay(force) {
  const t = on(now), e = t.filter(t => !t.done.includes(now)), o = goalsOf('day'), left = e.filter(t => !t.r); if (!force && !t.length && !o.length) return;
  const again = left.filter(t => t.apl >= 2), l = [tr`Cierre del día. ${t.length ? tr`Has hecho ${t.length - e.length} de ${t.length} tareas` : tr('Hoy no tenías tareas')}${o.length ? tr` y ${o.filter(g => g[1]).length} de ${o.length} objetivos` : ''}.`];
  if (e.length) l.push(tr`Queda: ${e.map(t => t.x).join(', ')}.`); else if (t.length) l.push(tr('Todo hecho. Descansa, te lo has ganado.'));
  if (again.length) l.push(tr`«${again[0].x}» ya se ha movido ${again[0].apl} veces. Quizá ayude hacerla más pequeña.`);
  speak(l.join('\n\n'), left.length ? [[tr`Pasar ${left.length === 1 ? tr('la pendiente') : tr('las pendientes')} a mañana`, () => { const k = NEXT(1), list = left.filter(t => S.tasks.includes(t) && t.d <= now && !t.done.length); for (const t of list) { (t.deferred ||= []).push(t.d); t.apl = (t.apl || 0) + 1; t.d = k; } paint(); say(tr('Hecho. Mañana las tienes ahí.')); }], [tr('Dejarlo así'), () => { }]] : []);
}

/* Revisión semanal: números sin IA, y una propuesta de tres objetivos */
const addDays = (k, n) => { const d = date(k); d.setDate(d.getDate() + n); return key(d); };
function weekToReview() { const c = perKey('week'), late = [0, 5, 6].includes(date(now).getDay()); return late ? [c, addDays(c, 7)] : [addDays(c, -7), c]; }
function weekStats(w) { let all = 0, ok = 0; const moved = []; for (let i = 0; i < 7; i++) { const k = addDays(w, i); if (k > now) break; for (const t of on(k)) { all++; if (t.done.includes(k)) ok++; } } for (const t of S.tasks) {
    const deferred = (t.deferred || []).filter(d => d >= w && d <= addDays(w, 6));
    all += new Set(deferred.filter(d => d !== t.d)).size;
    if (t.apl >= 2 && !t.done.length && (deferred.length || !t.deferred)) moved.push([t.x, t.apl]);
  } const o = S.week[w] || []; return { all, ok, o: o.length, oo: o.filter(g => g[1]).length, moved }; }
function weekDue() { const d = date(now).getDay(), n = new Date(), t = hm(n.getHours() * 60 + n.getMinutes()); if (!(d === 0 && t >= '17:00') && d !== 1 && d !== 2) return false; const [w] = weekToReview(), s = weekStats(w); return S.sec.rev !== w && S.sec.revn !== now && S.goals.length > 0 && (d === 0 || s.all + s.o > 0); }
let review = null;
function proposals(w) {
  const start = w > now ? w : now, busy = {}, l = S.goals.filter(nextOf).sort((a, b) => (a.f && daysTo(a.f) < 90 ? daysTo(a.f) : 999) - (b.f && daysTo(b.f) < 90 ? daysTo(b.f) : 999) || idle(b) - idle(a)).slice(0, 3), end = addDays(w, 6);
  return l.map((g, i) => { const n = nextOf(g), u = upcoming(g, n.p); if (u && u.k >= start && u.k <= end) return { m: g.id, ...n, d: u.k, h: u.t.h, ya: true };
    let k = '', h = ''; const span = Math.max(1, Math.round((date(end) - date(start)) / 864e5) + 1); for (let j = 0; j < span && !h; j++) { k = addDays(start, (i * 2 + j) % span); h = slot(k, 60, busy[k]); } if (h) (busy[k] ||= []).push([mins(h), mins(h) + 60]); return { m: g.id, ...n, d: k, h }; });
}
function openReview() { const [w, next] = weekToReview(); review = { w, next, l: proposals(next), msg: '', touched: false }; S.sec.revn = now; save(true); drawReview(); if (!$('revd').open) $('revd').showModal(); if (main() !== 'no') thinkWeek(review); }
async function thinkWeek(r) {
  const st = weekStats(r.w), start = r.next > now ? r.next : now, end = addDays(r.next, 6), free = {}; for (let k = start; k <= end; k = addDays(k, 1)) free[k] = busyIntervals(k, 0, 1440).map(b => b.map(m => hm(Math.min(m, 1439))).join('-'));
  $('revmsg').textContent = tr('Volta está pensando la propuesta…');
  try {
    const a = await api.week(turno(), { hoy: now, semana: { desde: start, hasta: end }, horario: [S.me.from, S.me.to], ocupado: free, persona: person().trim(), resultado: { tareas: tr`${st.ok} de ${st.all}`, objetivos: (S.week[r.w] || []).map(o => ({ texto: o[0], cumplido: !!o[1] })), aplazadas: st.moved }, metas: S.goals.filter(g => !finished(g)).map(g => ({ id: g.id, nombre: g.n, por_que: g.x, progreso: progress(g)[1], fecha_limite: g.f || '', dias_sin_avanzar: idle(g), ultimo_seguimiento: ultimo(g) ? `${COMO[ultimo(g).r]}. ${ultimo(g).n}` : '', obstaculo: g.si || '', objetivo_del_mes: ofGoal(g, r.next.slice(0, 7))?.[0] || '', pasos_pendientes: g.s.filter(s => !s[1]).map(s => s[0]) })) });
    if (review !== r) return; r.msg = String(a.mensaje || '').slice(0, 900);
    const busy = {}, l = (Array.isArray(a.objetivos) ? a.objetivos : []).filter(o => goal(o.meta) && typeof o.texto === 'string' && o.texto.trim()).slice(0, 3).map(o => { const g = goal(o.meta), x = o.texto.trim().slice(0, 120), d = isDate(o.dia || '') && o.dia >= start && o.dia <= end ? o.dia : start, m = isHour(o.hora || '') ? mins(o.hora) : -1, free = m >= mins(S.me.from) && m + 60 <= mins(S.me.to) && ![...busyIntervals(d, 0, 1440), ...(busy[d] || [])].some(b => m < b[1] && m + 60 > b[0]), h = free ? o.hora : slot(d, 60, busy[d]); if (h) (busy[d] ||= []).push([mins(h), mins(h) + 60]); return { m: g.id, x, p: g.s.find(s => !s[1] && norm(s[0]) === norm(x))?.[2] || '', d, h }; });
    if (l.length && !r.touched) r.l = l; drawReview();
  } catch (e) { if (review === r) $('revmsg').textContent = tr`${e.message} Te dejo una propuesta sencilla.`; }
}
function drawReview() {
  const r = review, s = weekStats(r.w), stop = S.goals.filter(g => !finished(g) && idle(g) >= 14), pct = (a, b) => b ? `${Math.round(a / b * 100)} %` : tr('sin datos');
  $('revbody').innerHTML = tr`<div class="nums"><div><b>${pct(s.oo, s.o)}</b>objetivos${s.o ? tr` (${s.oo} de ${s.o})` : ''}</div><div><b>${pct(s.ok, s.all)}</b>tareas${s.all ? tr` (${s.ok} de ${s.all})` : ''}</div></div>${stop.length ? tr`<p>Sin avanzar en dos semanas o más: ${stop.map(g => esc(g.n)).join(IDIOMA.coma)}.</p>` : ''}${s.moved.length ? tr`<p>Aplazadas varias veces: ${s.moved.map(m => esc(m[0])).join(', ')}.</p>` : ''}<p id="revmsg" role="status">${esc(r.msg)}</p><h3>Objetivos para la semana del ${date(r.next).getDate()} de ${bajaFecha(fmt(date(r.next), { month: 'long' }))}</h3>${r.l.map((o, i) => tr`<div class="obj"><input type="checkbox" data-rc="${i}" checked aria-label="Aceptar este objetivo"><div><small>${esc(goal(o.m)?.n || '')}</small><input type="text" data-rx="${i}" maxlength="120" aria-label="Objetivo" value="${esc(o.x)}"><div class="two"><input type="date" data-rd="${i}" aria-label="Día" min="${now}" value="${o.d}" ${o.ya ? 'disabled' : ''}><input type="time" data-rh="${i}" aria-label="Hora" value="${o.h}" ${o.ya ? 'disabled' : ''}></div></div></div>`).join('') || tr('<p>Añade metas a tu vision board y te propondré los siguientes pasos.</p>')}${r.l.length && accounts.length ? tr`<label>Enviar también a Google Calendar<select id="revg"><option value="">No</option>${accounts.map((a, i) => `<option ${i ? '' : 'selected'}>${esc(a)}</option>`).join('')}</select></label>` : ''}<div class="row">${r.l.length ? tr('<button class="go" id="revok">Aceptar y agendar</button>') : ''}<button class="soft" id="revno">Ahora no</button></div>`;
}
async function acceptReview() {
  const r = review, before = JSON.stringify(S), a = $('revg')?.value || '', made = [];
  r.l.forEach((o, i) => { if (!document.querySelector(`[data-rc="${i}"]`).checked || !goal(o.m)) return; const x = document.querySelector(`[data-rx="${i}"]`).value.trim(), d = document.querySelector(`[data-rd="${i}"]`).value || o.d, h = document.querySelector(`[data-rh="${i}"]`).value; if (!x) return;
    const p = o.p || '', w = S.week[r.next] ||= [];
    let t = S.tasks.find(t => t.m === o.m && (p ? t.p === p : t.x === x) && occurs(t, d));
    if (!t) { t = addTask(x, d, h, catOf(goal(o.m)), '', '', { m: o.m, p }); made.push(t); }
    const match = w.find(g => g[3]?.m === o.m && (p ? g[3].p === p : g[0] === x));
    if (match) match[3].task = t.id;
    else w.push([x, 0, 0, { m: o.m, p, task: t.id }]); });
  S.sec.rev = r.w; review = null; $('revd').close(); paint(); removed(tr('Semana preparada'), before);
  if (a) { let n = 0; try { for (const t of made) if (t.h && S.tasks.includes(t)) { await pushTask(t, a); n++; } } catch (e) { say(tr`Tu semana está guardada aquí, pero solo ${n} de ${made.length} han llegado a Google. ${e.message}`); } sync(true); }
}
document.addEventListener('input', e => { if (e.target.closest?.('#revbody') && review) review.touched = true; });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const g = S.goals[S.sel];
  if (b.id === 'gplan') planGoal(g); else if (b.id === 'gfull') openGoal(g); else if (b.id === 'gweek') { const n = nextOf(g); (S.week[perKey('week')] ||= []).push([n.x, 0, 0, { m: g.id, p: n.p }]); per = 'week'; paint(); }
  else if (b.id === 'review') openReview(); else if (b.id === 'revok') { b.disabled = true; acceptReview(); } else if (b.id === 'revno' || b.id === 'revclose') { review = null; $('revd').close(); }
  else if (b.dataset.un) { const r = S.reg.find(x => x.id === b.dataset.un); b.disabled = true; if (r) undoEntry(r).then(() => message(tr('Deshecho.'))).catch(x => { b.disabled = false; message(x.message); }); }
});

/* Mis datos: copias */
const WHY = { 'antes-de-rehacer': tr('antes de rehacer las preguntas'), 'antes-de-restaurar': tr('antes de volver a otra copia'), 'a-mano': tr('hecha por ti'), 'otra-version': tr('de una versión anterior de AV') };
let copies = [], missing = [];
const missingText = () => { const l = [...S.goals.filter(g => missing.includes(g.p)).map(g => `«${g.n}»`), ...(missing.includes(S.bg) ? [tr('el fondo')] : []), ...(S.mural?.p || []).filter(p => missing.includes(p.p) && !S.goals.some(g => g.p === p.p)).map(p => `«${p.n || tr('Mi mural')}»`)]; return l.length ? tr`No encuentro la foto de ${l.join(IDIOMA.coma)}. Las copias guardan todo lo demás. Elige otra foto o vuelve a una copia que la tenga.` : ''; };
async function checkPhotos() { missing = await api.copyMissing().catch(() => []); return missingText(); }
/* Traer los datos de Agenda 2027, la aplicación anterior, si está en este ordenador */
let old = null;
async function checkOld() { old = await api.oldData().catch(() => null); }
const plural = (n, a, b) => n !== 1 && /^(pl|ru|cs|ro|uk|fi|hr|sr|sk)$/.test(IDIOMA.cod) ? `${b}: ${n}` : `${n} ${n === 1 ? a : b}`, oldText = () => tr`${plural(old.metas, tr('meta'), tr('metas'))} y ${plural(old.tareas, tr('tarea'), tr('tareas'))}, con cambios hasta el ${bajaFecha(fmt(date(old.dia), { day: 'numeric', month: 'long' }))}`;
const oldWelcome = () => S.onb || !old || old.mal ? '' : tr`<div class="gmailWelcome"><strong>¿Ya usabas Agenda 2027?</strong><p>He encontrado tus datos en este ordenador: ${oldText()}. Los copio aquí y tu agenda anterior se queda como está.</p><button type="button" class="soft" data-old="1">Traer mis datos</button><p class="err" id="oldErr" role="alert"></p></div>`;
const oldPane = () => !old ? '' : `<h3>Agenda 2027</h3>${old.mal ? tr('<p>He encontrado Agenda 2027 en este ordenador, pero no puedo leer sus datos. Ábrela, guarda todo en un archivo desde Mis datos y ábrelo aquí.</p>') : tr`<p>${S.traida ? tr`Trajiste sus datos el ${bajaFecha(fmt(date(S.traida), { day: 'numeric', month: 'long' }))}. Allí hay ahora` : tr('Hay datos en este ordenador:')} ${oldText()}. Si los traes, <b>sustituyen</b> a lo que tienes en AV. Antes guardo una copia, y Agenda 2027 se queda como está.</p><button class="soft" data-old="2">Traer sus datos</button>`}`;
function arrived() { // una sola vez, después de traer o abrir datos de Agenda 2027
  const pide = S.prudente; delete S.llegada; delete S.prudente; save(true); openBot();
  say(tr`Ya tengo tus metas, tareas y fotos de Agenda 2027. ${pide ? tr('Allí yo podía hacer cambios sin preguntar; aquí te pregunto antes de cada uno. ') : ''}${S.me.carta ? tr('Tu carta natal no se comparte con la IA hasta que lo marques en ella. ') : ''}Las cuentas de Google y las claves de IA no se copian: conéctalas de nuevo. Usa solo una de las dos aplicaciones, porque no se sincronizan.`, [...(pide ? [[tr('Cambiar mi autonomía'), () => { tab = 'sec'; openSettings(); }]] : []), [tr('Conectar cuentas'), () => { tab = 'google'; openSettings(); }], [tr('Entendido'), () => { }]]);
}

/* Versión instalada y aviso de una nueva, una vez al día */
let version = null;
const versionPane = () => tr`<h3>Versión</h3><p>${version ? version.nueva ? tr`Tienes la ${esc(version.actual)} y ya está la ${esc(version.nueva)}. Se instala encima y tus datos se conservan.` : tr`Tienes la ${esc(version.actual)}. No hay ninguna más nueva.` : tr('No he podido comprobar si hay una versión nueva.')}</p>${version?.nueva ? tr('<button class="go" id="vget">Descargar la versión nueva</button>') : ''}`;
async function checkVersion() { // sin internet no molesta; cada versión se anuncia una sola vez
  version = await api.version().catch(() => null); if (tab === 'datos' && $('set').open) drawPane();
  if (!version?.nueva || !S.onb || S.ver === version.nueva) return; S.ver = version.nueva; save(true); openBot();
  say(tr`Hay una versión nueva de AV, la ${version.nueva}. Se instala encima y tus datos se conservan.`, [[tr('Descargarla'), () => api.openVersion(version.nueva)], [tr('Más tarde'), () => { }]]);
}
const faltaFoto = () => { const t = missingText(); return t ? `<p class="err" role="alert">${esc(t)}</p>` : ''; }; // en las dos secciones: se ve al entrar y se arregla en las copias
const dataPane = () => tr`${faltaFoto()}<p>Tus metas, fotos, tareas y ajustes viven solo en este ordenador.</p><div class="softBox caja">${cajaPane()}</div><div class="two"><button class="go" id="csave">Guardar todo en un archivo</button><button class="soft" id="copen">Abrir un archivo guardado</button></div><p class="note">Ese archivo sirve para llevar tu agenda a otro ordenador. No incluye claves ni cuentas: se conectan allí de nuevo. Guarda los archivos en privado porque no están cifrados.</p>${oldPane()}${versionPane()}`;
const copiasPane = () => tr`${faltaFoto()}<ul>${copies.slice(0, 20).map(c => tr`<li><label>${fmt(date(c.dia), LONG)}${c.hora ? ', ' + c.hora : ''}<small class="gtag">${WHY[c.motivo] || tr('copia del día')}</small></label><button class="soft" data-cb="${esc(c.n)}">Volver a esta</button></li>`).join('') || tr('<li class="no">La primera se hace al abrir la aplicación mañana.</li>')}</ul><button class="soft" id="cnow">Hacer una copia ahora</button>`;
async function loadCopies() { copies = await api.copies().catch(() => []); await checkPhotos(); await checkOld(); if (/^(datos|copias)$/.test(tab)) drawPane(); }
const restart = () => { save = () => { }; api.reload(); }; // para no pisar lo recién recuperado
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const go = async f => { b.disabled = true; try { await f(); } catch (x) { paneMsg = x.message; drawPane(); } b.disabled = false; };
  if (b.id === 'csave') go(async () => { if (await api.copySave()) { const t = await checkPhotos(); message(t ? tr`Guardado. ${t}` : tr('Guardado.')); } }); else if (b.id === 'copen') go(async () => { if (await api.copyOpen()) restart(); }); else if (b.id === 'cnow') go(async () => { await api.copy('a-mano'); await loadCopies(); });
  else if (b.id === 'vget') go(() => api.openVersion(version.nueva));
  else if (b.dataset.old === '1') { b.disabled = true; api.bringOld().then(restart, x => { b.disabled = false; $('oldErr').textContent = x.message; }); }
  else if (b.dataset.old) { if (b.dataset.sure) go(async () => { await api.bringOld(); restart(); }); else { b.dataset.sure = 1; b.className = 'go'; b.textContent = tr('Sí, sustituir lo que hay en AV'); } }
  else if (b.dataset.cb) { if (b.dataset.sure) go(async () => { await api.copyBack(b.dataset.cb); restart(); }); else { b.dataset.sure = 1; b.className = 'go'; b.textContent = tr('Sí, volver a este día'); } }
});
