'use strict';
// El plan del año: un objetivo al mes por meta. Vive en S.month, junto a los demás objetivos del mes, con la marca «pl» y enlazado con su meta.
// n: cantidad acumulada · q: cuota del mes · p, ps: pasos de la meta · np: paso creado por el plan · de: mes del que se trajo
const thisMonth = () => now.slice(0, 7);
const monthName = ym => bajaFecha(fmt(new Date(+ym.slice(0, 4), ym.slice(5) - 1, 1), { month: 'long' }));
const ofGoal = (g, ym) => (S.month[ym] || []).find(o => o[3]?.pl && o[3].m === g.id);
const monthOf = o => Object.keys(S.month).find(k => S.month[k].includes(o));
const calculated = o => !!(o?.[3]?.pl && (o[3].n || o[3].q));
const plannedIn = (g, y = '') => Object.keys(S.month).filter(k => k.startsWith(y) && ofGoal(g, k)).sort();
function planMonths(g, y) { // desde enero, o desde este mes, hasta la fecha límite o diciembre
  y = String(y); const a = [thisMonth(), y + '-01'].sort().pop(), e = [y + '-12', g.f ? g.f.slice(0, 7) : '9999-12'].sort()[0];
  return Array.from({ length: 12 }, (_, i) => `${y}-${pad(i + 1)}`).filter(k => k >= a && k <= e);
}
const shownMonths = (g, y) => [...new Set([...(finished(g) && g.k !== 'meses' ? [] : planMonths(g, y)), ...plannedIn(g, String(y))])].sort();
function setPlan(g, ym, x, extra) {
  x = x.trim().slice(0, 120); const o = ofGoal(g, ym), l = S.month[ym] ||= [];
  if (!x) { if (o) l.splice(l.indexOf(o), 1); if (!l.length) delete S.month[ym]; return; }
  if (o?.[0] === x) return; const s = o && g.s.find(s => o[3].p && s[2] === o[3].p && norm(s[0]) === norm(o[0])); if (s) { s[0] = o[0] = x; return; } // es el mismo paso con otro texto
  const same = !extra && g.k === 'pasos' && g.s.find(s => !s[1] && norm(s[0]) === norm(x)), link = { m: g.id, pl: 1, ...(same ? { p: same[2] } : extra) };
  if (o) { if (calculated(o)) o[1] = 0; o[0] = x; o[3] = link; } else l.push([x, 0, 0, link]);
}
function dropPlan(g, y) { // lo cumplido se queda; con año, los meses ya pasados también
  const made = []; for (const [k, l] of Object.entries(S.month)) { if (y && (!k.startsWith(y) || k < thisMonth())) continue;
    S.month[k] = l.filter(o => { const out = o[3]?.pl && o[3].m === g.id && !o[1]; if (out && o[3].np) made.push(o[3].p); return !out; }); if (!S.month[k].length) delete S.month[k]; }
  const used = p => S.tasks.some(t => t.p === p) || PER.some(([q]) => Object.values(S[q]).some(l => l.some(o => o[3]?.p === p))); g.s = g.s.filter(s => s[1] || !made.includes(s[2]) || used(s[2]));
}
function rulePlan(g, y) { // reparto sin IA; las cantidades siempre se calculan aquí
  y = String(y); dropPlan(g, y); const ms = planMonths(g, y); if (!ms.length) return;
  const f = g.f && g.f.slice(0, 7) > y + '-12' ? g.f : '', n = f ? (f.slice(0, 4) - ms[0].slice(0, 4)) * 12 + +f.slice(5, 7) - ms[0].slice(5) + 1 : ms.length, put = (ym, x, e) => { if (!ofGoal(g, ym)) setPlan(g, ym, x, e); };
  const others = plannedIn(g).filter(k => !k.startsWith(y)).map(k => [k, ofGoal(g, k)]);
  if (g.k === 'euros') { const from = Math.max(g.c, ...others.filter(([k]) => k < ms[0]).map(([, o]) => o[3].n || 0)), left = g.t - from; if (left > 0) ms.forEach((ym, j) => { const v = Math.round(from + left * (j + 1) / n); put(ym, tr`Llegar a ${num(v)} ${g.u}`, { n: v }); }); }
  else if (g.k === 'meses') ms.forEach(ym => put(ym, g.u === '€' ? tr`Llegar a ${num(g.t)} ${g.u} este mes` : tr`${num(g.t)} ${g.u} este mes`, { q: 1 }));
  else { const busy = others.flatMap(([, o]) => o[3].ps || o[3].p || []), t = g.s.filter(s => !s[1] && !busy.includes(s[2])), L = t.length; if (L) ms.forEach((ym, j) => { const a = Math.floor(j * L / n), l = t.slice(a, Math.floor((j + 1) * L / n));
    put(ym, l.length ? l.map(s => s[0]).join('; ') : tr`Avanzar en: ${t[a][0]}`, l.length > 1 ? { ps: l.map(s => s[2]) } : l.length ? { p: l[0][2] } : {}); }); }
  syncYear(g);
}
function replan(g, was) { // si cambian la cifra, la unidad, la fecha o la forma de medir, el reparto calculado se rehace
  if (was.k === g.k && (g.k === 'pasos' || (was.t === g.t && was.u === g.u && was.f === g.f))) return;
  for (const y of new Set(plannedIn(g).filter(k => k >= thisMonth()).map(k => k.slice(0, 4)))) if (was.k !== g.k || plannedIn(g, y).some(k => calculated(ofGoal(g, k)))) rulePlan(g, y);
}
function syncYear(g) { // lo que se mide con cifras se marca solo
  for (const ym of plannedIn(g)) { const o = ofGoal(g, ym); if (o[3].n && g.k === 'euros') o[1] = +(g.c >= o[3].n); else if (o[3].q && g.k === 'meses') { const v = monthsFor(g, ym)[ym.slice(5) - 1]; o[1] = +(v !== '' && v >= g.t); } }
}
function yearDone(o, g, on) { // marcar el objetivo mueve la cifra de la meta; desmarcarlo la devuelve a como estaba
  if (!calculated(o)) return false; const ym = monthOf(o), l = o[3], [h, k, v] = l.n && g.k === 'euros' ? [g, 'c', l.n] : l.q && g.k === 'meses' && ym ? [monthsFor(g, ym), ym.slice(5) - 1, g.t] : []; if (!h) return false;
  if (on) { if (!(+h[k] >= v)) { l.a = h[k]; h[k] = v; } g.mv = now; } else { if ('a' in l && +h[k] === +v) h[k] = l.a; delete l.a; }
  syncYear(g); if (!on && o[1]) setTimeout(() => message(tr('Se calcula con lo que llevas. Cambia la cifra en Vision board.'))); return true;
}
function sameGoal(o, on) { // un objetivo que se trajo de otro mes es el mismo objetivo
  const de = o[3].de || monthOf(o); if (!de) return; for (const [k, l] of Object.entries(S.month)) for (const x of l) if (x !== o && x[0] === o[0] && x[3]?.m === o[3].m && (k === de || x[3].de === de)) x[1] = +on;
}
const leftOf = ym => (S.month[ym] || []).filter(o => !o[1] && !o[2] && !calculated(o)); // lo calculado no se arrastra: ya cuenta en los meses siguientes
function bringMonth(from, to, g) {
  for (const o of leftOf(from)) { if (g && !(o[3]?.pl && o[3].m === g.id)) continue; o[2] = 1; const l = S.month[to] ||= []; if (l.some(x => (x[0] === o[0] && x[3]?.m === o[3]?.m) || (o[3]?.p && x[3]?.p === o[3].p))) continue; l.push(o[3] ? [o[0], 0, 0, { ...o[3], pl: 0, de: o[3].de || from }] : [o[0], 0]); }
}

/* Trimestres de «Mi ruta»: un hito puede cumplirse con los objetivos de una meta, o de todas */
const quarterGoals = (id, y, i) => [1, 2, 3].flatMap(n => (S.month[`${y}-${pad(i * 3 + n)}`] || []).filter(o => o[3]?.pl && goal(o[3].m) && (id === '*' || o[3].m === id)));
const linkedHit = s => !!s?.m && (s.m === '*' || !!goal(s.m));
const hitDone = (s, y, i) => { if (!linkedHit(s)) return !!s?.done; const l = quarterGoals(s.m, y, i); return l.length > 0 && l.every(o => o[1]); };
function forget(g) { // al borrar una meta, sus hitos conservan el resultado
  for (const [y, r] of Object.entries(S.ruta?.years || {})) (r.steps || []).forEach((s, i) => { if (s.m === g.id) { s.done = hitDone(s, y, i); delete s.m; } }); dropPlan(g);
}
const monthPlan = ym => S.goals.map(g => [g, ofGoal(g, ym)]).filter(x => x[1]);
const planText = () => { const l = monthPlan(thisMonth()); return l.length ? ` Objetivos de ${monthName(thisMonth())}: ${l.map(([g, o]) => `${g.n}: ${o[0]}${o[1] ? ' (cumplido)' : ''}`).join(' | ')}.` : ''; };

/* Propuesta de la IA para las metas que se hacen por pasos */
async function thinkYear(y) {
  y = String(y); const L = S.goals.filter(g => g.k === 'pasos' && !finished(g) && planMonths(g, y).length); if (!L.length || main() === 'no') return null;
  const hitos = (S.ruta?.years?.[y]?.steps || []).map((s, i) => ({ trimestre: i + 1, hito: s.text, ...(goal(s.m) && { meta: s.m }) })).filter(h => h.hito);
  const r = await api.year(main(), { anio: y, hoy: now, persona: person().trim(), intencion: S.ruta?.years?.[y]?.focus || '', hitos, metas: L.map(g => ({ id: g.id, nombre: g.n, por_que: g.x, meses: planMonths(g, y), fecha_limite: g.f || '', obstaculo: g.si || '', pasos_hechos: g.s.filter(s => s[1]).map(s => s[0]), pasos_pendientes: g.s.filter(s => !s[1]).map(s => s[0]) })) });
  return { msg: String(r.mensaje || '').slice(0, 600), apply: () => { let n = 0;
    for (const m of Array.isArray(r.metas) ? r.metas : []) { const g = L.find(g => g.id === m.id && goal(g.id) === g); if (!g) continue; const ok = planMonths(g, y), l = (Array.isArray(m.meses) ? m.meses : []).filter(x => ok.includes(x.mes) && typeof x.objetivo === 'string' && x.objetivo.trim()).sort((a, b) => a.mes < b.mes ? -1 : 1); if (!l.length) continue; dropPlan(g, y);
      for (const x of l) { if (ofGoal(g, x.mes)) continue; const t = x.objetivo.trim().slice(0, 120); let s = g.s.find(s => norm(s[0]) === norm(t)), np; if (s?.[1]) continue; if (!s) { g.s.push(s = [t, 0, uid()]); np = 1; } setPlan(g, x.mes, t, { p: s[2], ...(np && { np }) }); n++; } }
    return n; } };
}

/* Pantalla: dentro de Metas, debajo de los cuatro hitos */
let planMsg = '', planning = false;
const QUART = [tr('Ene – Mar'), tr('Abr – Jun'), tr('Jul – Sep'), tr('Oct – Dic')];
function planRow(g, ym) {
  const o = ofGoal(g, ym), who = `${g.n}, ${monthName(ym)}`; return tr`<div class="yRow"><input type="checkbox" data-yk="${ym}" data-yid="${esc(g.id)}" aria-label="Cumplido: ${esc(who)}"><span>${IDIOMA.cod === 'es' ? monthName(ym).slice(0, 3) : MON[ym.slice(5) - 1]}</span><input type="text" maxlength="120" data-ym="${ym}" data-yid="${esc(g.id)}" aria-label="${esc(who)}" title="${esc(o?.[0] || '')}" value="${esc(o?.[0] || '')}" placeholder="Sin objetivo"></div>`;
}
function planHtml(y, open) {
  const past = String(y) < now.slice(0, 4), free = S.goals.filter(g => shownMonths(g, y).length && !plannedIn(g, String(y)).length);
  return tr`<div class="rTitle"><h2>Plan de ${y}</h2><div class="row">${past || !S.goals.length ? '' : `${main() === 'no' ? '' : tr`<button type="button" class="go" id="ythink" ${planning ? 'disabled' : ''}>Que Volta me proponga un plan</button>`}${free.length ? `<button type="button" class="soft" id="yall">${free.length === S.goals.length ? tr('Repartir mis metas') : tr('Repartir las que faltan')}</button>` : ''}`}${now.slice(5, 7) === '12' && y === +now.slice(0, 4) ? tr`<button type="button" class="soft" data-act="nextYear">Preparar ${y + 1}</button>` : ''}</div></div>
  <p class="note">Un objetivo al mes por meta. Lo que marques aquí también avanza en la meta, en «Mis objetivos» y en el trimestre enlazado.</p><p id="ymsg" role="status">${esc(planMsg)}</p>
  ${S.goals.map((g, i) => { const l = shownMonths(g, y); return `<details class="yr" data-yg="${esc(g.id)}" ${open ? (open.includes(g.id) ? 'open' : '') : i ? '' : 'open'}><summary><b>${esc(g.n)}</b><small></small></summary>${l.length ? `<div class="yQ">${QUART.map((q, i) => { const m = l.filter(k => Math.ceil(k.slice(5) / 3) === i + 1); return m.length ? `<div class="hue${i}"><b>${q}</b>${m.map(k => planRow(g, k)).join('')}</div>` : ''; }).join('')}</div>${planMonths(g, y).length && !(finished(g) && g.k !== 'meses') ? `<button type="button" class="txt" data-split="${esc(g.id)}">${plannedIn(g, String(y)).length ? tr('Volver a repartir sin IA') : tr('Repartir sin IA')}</button>` : ''}` : `<p>${finished(g) ? tr('Esta meta ya está cumplida.') : past ? tr('Sin objetivos en este año.') : tr('Su fecha límite es anterior a este año.')}</p>`}</details>`; }).join('') || tr('<p>Crea tu primera meta y prepararé el año contigo.</p>')}`;
}
function drawPlan() { const a = $('yearPlan'); if (!a) return; const open = a.querySelector('.yr') && [...a.querySelectorAll('.yr[open]')].map(d => d.dataset.yg); a.innerHTML = planHtml(+a.dataset.y, open); tickPlan(); }
function tickPlan() { // pone al día marcas y textos sin tocar lo que se está escribiendo
  const a = $('yearPlan'); if (!a) return; S.goals.forEach(syncYear);
  for (const c of a.querySelectorAll('[data-yk]')) { const g = goal(c.dataset.yid), o = g && ofGoal(g, c.dataset.yk), t = c.parentNode.querySelector('[data-ym]'); c.checked = !!o?.[1]; c.disabled = !o || (!!o[3].q && c.dataset.yk > thisMonth()); if (t !== document.activeElement) t.value = t.title = o?.[0] || ''; }
  for (const d of a.querySelectorAll('.yr')) { const g = goal(d.dataset.yg); if (!g) continue; const l = plannedIn(g, a.dataset.y); d.querySelector('summary small').textContent = [l.length && tr`${l.filter(k => ofGoal(g, k)[1]).length} de ${l.length} objetivos`, progress(g)[1]].filter(Boolean).join(' · '); }
  Ruta.hits();
}
async function proposeYear() {
  if (planning) return; const y = $('yearPlan').dataset.y; planning = true; planMsg = tr('Volta está pensando tu año. Puede tardar un minuto…'); drawPlan();
  try { const r = await thinkYear(y), a = snapshot(), n = r ? r.apply() : 0; for (const g of S.goals) if (g.k !== 'pasos' && !plannedIn(g, y).length) rulePlan(g, y);
    const e = record(tr`Plan de ${y}`, a); paint(); planMsg = r && !n ? tr('La IA no ha dado una propuesta que pueda usar. Prueba otra vez o reparte sin IA.') : r ? tr`${r.msg} Si no te convence, deshazlo en Hoy, en «Lo que ha hecho Volta».`.trim() : e ? tr('Tus metas se miden con cifras, así que he calculado el reparto.') : tr('No hay metas por pasos pendientes en este año.');
  } catch (e) { planMsg = e.message; }
  planning = false; drawPlan();
}
function split(list, y) { const b = JSON.stringify(S); list.forEach(g => rulePlan(g, y)); const ok = list.some(g => plannedIn(g, y).length); drawGoals(); drawBoard(); planMsg = ok ? '' : tr('Añade antes algún paso a esa meta en Vision board.'); drawPlan(); if (ok) removed(tr('Plan repartido'), b); }
document.addEventListener('change', e => { const el = e.target, d = el.dataset, g = goal(d.yid); if (!g) return;
  if (d.ym) { setPlan(g, d.ym, el.value); save(); drawGoals(); drawBoard(); tickPlan(); }
  else if (d.yk) { setObj(ofGoal(g, d.yk), el.checked); paint(); tickPlan(); } });
document.addEventListener('click', e => { const b = e.target.closest('button'), y = $('yearPlan')?.dataset.y; if (!b || !y) return;
  if (b.id === 'ythink') proposeYear(); else if (b.id === 'yall') split(S.goals.filter(g => !plannedIn(g, y).length), y); else if (b.dataset.split) split([goal(b.dataset.split)], y); });

function openMonth() { // al empezar un mes: qué pasó en el anterior y qué toca ahora
  const ym = thisMonth(), before = back('month', 1), old = S.month[before] || [], l = S.month[ym] || [], first = !S.sec.mes && +now.slice(8) > 7; S.sec.mes = ym; save(true);
  if (first || !(l.length + old.length)) return false; S.goals.forEach(syncYear);
  speak([tr`Empieza ${monthName(ym)}.`, old.length && tr`El mes pasado cumpliste ${old.filter(o => o[1]).length} de ${old.length} objetivos.`, l.length && tr`Este mes toca:\n${l.map(o => (goal(o[3]?.m) ? goal(o[3].m).n + ': ' : '') + o[0]).join('\n')}`].filter(Boolean).join('\n\n'),
    [[tr('Ver mi plan'), () => Ruta.visit('goals')], [tr`Cierre de ${monthName(before)}`, () => Ruta.visit('reset', before)], ...(leftOf(before).length ? [[tr('Traer lo que quedó pendiente'), () => { bringMonth(before, ym); per = 'month'; paint(); say(tr('Hecho. Lo tienes en los objetivos del mes.')); }]] : [])]); return true;
}
