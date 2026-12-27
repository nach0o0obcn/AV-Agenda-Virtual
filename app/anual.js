'use strict';
// El año: cada foto del vision board es una meta anual con un objetivo cada mes. Los objetivos viven en S.month, enlazados con su meta.
const thisMonth = () => now.slice(0, 7), planStart = () => { const y = YEAR + '-01'; return thisMonth() > y ? thisMonth() : y; };
const monthName = ym => fmt(new Date(+ym.slice(0, 4), ym.slice(5) - 1, 1), { month: 'long' });
function planMonths(g) { // desde ahora, o desde enero, hasta la fecha límite o diciembre
  const a = planStart(), y = a.slice(0, 4), e = g.f && g.f.slice(0, 7) < y + '-12' ? g.f.slice(0, 7) : y + '-12', out = [];
  for (let m = +a.slice(5); m <= 12; m++) { const k = `${y}-${pad(m)}`; if (k <= e) out.push(k); } return out.length ? out : [a];
}
const ofGoal = (g, ym) => (S.month[ym] || []).find(o => o[3]?.pl && o[3].m === g.id);
const hasPlan = g => Object.values(S.month).some(l => l.some(o => o[3]?.pl && o[3].m === g.id));
function setPlan(g, ym, x, extra = {}) {
  x = x.trim().slice(0, 120); const o = ofGoal(g, ym), l = S.month[ym] ||= [];
  if (!x) { if (o) l.splice(l.indexOf(o), 1); if (!l.length) delete S.month[ym]; return; }
  if (!o) l.push([x, 0, 0, { m: g.id, pl: 1, ...extra }]);
  else if (o[0] !== x) { const s = g.s.find(s => o[3].p && s[2] === o[3].p && s[0] === o[0]); if (s) { s[0] = x; o[0] = x; } else { o[0] = x; o[3] = { m: g.id, pl: 1, ...extra }; } }
}
function dropPlan(g) { for (const [k, l] of Object.entries(S.month)) { S.month[k] = l.filter(o => !(o[3]?.pl && o[3].m === g.id && !o[1])); if (!S.month[k].length) delete S.month[k]; } }
function rulePlan(g) { // reparto sin IA; las cantidades siempre se calculan aquí, nunca las inventa la IA
  dropPlan(g); const ms = planMonths(g), n = ms.length;
  if (g.k === 'euros') { const left = Math.max(0, g.t - g.c); if (left) ms.forEach((ym, j) => { const v = Math.round(g.c + left * (j + 1) / n); if (!ofGoal(g, ym)) setPlan(g, ym, `Llegar a ${num(v)} ${g.u}`, { n: v }); }); return; }
  if (g.k === 'meses') return ms.forEach(ym => { if (!ofGoal(g, ym)) setPlan(g, ym, `${g.u === '€' ? 'Llegar a ' : ''}${num(g.t)} ${g.u} este mes`, { q: 1 }); });
  const t = g.s.filter(s => !s[1]), L = t.length; if (!L) return;
  ms.forEach((ym, j) => { if (ofGoal(g, ym)) return; const a = Math.floor(j * L / n), b = Math.floor((j + 1) * L / n), l = t.slice(a, b);
    if (!l.length) setPlan(g, ym, 'Avanzar en: ' + t[a][0]); else setPlan(g, ym, l.map(s => s[0]).join('; '), l.length > 1 ? { ps: l.map(s => s[2]) } : { p: l[0][2] }); });
}
function syncYear(g) { for (const [ym, l] of Object.entries(S.month)) for (const o of l) if (o[3]?.pl && o[3].m === g.id) { if (o[3].n && g.k === 'euros') o[1] = +(g.c >= o[3].n); else if (o[3].q && g.k === 'meses' && +ym.slice(0, 4) === YEAR) { const v = g.m[ym.slice(5) - 1]; o[1] = +(v !== '' && v >= g.t); } } }
function yearDone(o, g) { // cumplir el objetivo del mes también mueve la meta
  if (!o[3].pl) return false; const ym = Object.keys(S.month).find(k => S.month[k].includes(o)); g.mv = now;
  if (o[3].n && g.k === 'euros') g.c = Math.max(g.c, o[3].n); else if (o[3].q && g.k === 'meses' && +ym.slice(0, 4) === YEAR) { const i = ym.slice(5) - 1; g.m[i] = Math.max(+g.m[i] || 0, g.t); } else return false;
  return true;
}
const yearText = () => S.goals.map(g => { const o = ofGoal(g, thisMonth()) || ofGoal(g, planStart()); return `${g.n}${g.x ? ` (${g.x.slice(0, 100)})` : ''}: ${progress(g)[1]}${o ? `, objetivo de ${monthName(ofGoal(g, thisMonth()) ? thisMonth() : planStart()).toLowerCase()}: ${o[0]}${o[1] ? ' (cumplido)' : ''}` : ''}`; }).join(' | ');

/* Propuesta de la IA para las metas que se hacen por pasos */
async function thinkYear(list, fresh) {
  const L = list.filter(g => g.k === 'pasos' && !finished(g)); if (!L.length || main() === 'no') return '';
  const r = await api.year(main(), { hoy: now, persona: person().trim(), metas: L.map(g => ({ id: g.id, nombre: g.n, por_que: g.x, meses: planMonths(g), fecha_limite: g.f || '', obstaculo: g.si || '', pasos_hechos: g.s.filter(s => s[1]).map(s => s[0]), pasos_pendientes: g.s.filter(s => !s[1]).map(s => s[0]) })) });
  return { msg: String(r.mensaje || '').slice(0, 600), apply: () => {
    for (const m of Array.isArray(r.metas) ? r.metas : []) { const g = goal(m.id); if (!g || !L.includes(g)) continue; const ok = planMonths(g), l = (Array.isArray(m.meses) ? m.meses : []).filter(x => ok.includes(x.mes) && typeof x.objetivo === 'string' && x.objetivo.trim()).sort((a, b) => a.mes < b.mes ? -1 : 1); if (!l.length) continue;
      dropPlan(g); if (fresh) g.s = g.s.filter(s => s[1]);
      for (const x of l) { if (ofGoal(g, x.mes)) continue; const t = x.objetivo.trim().slice(0, 120); let s = g.s.find(s => norm(s[0]) === norm(t)); if (!s) g.s.push(s = [t, 0, uid()]); setPlan(g, x.mes, t, { p: s[2] }); } }
  } };
}

/* Pantalla del año */
const planHtml = list => list.map((g, i) => `<details class="yr" ${i ? '' : 'open'}><summary><b>${esc(g.n)}</b><small>${esc(progress(g)[1])}</small></summary><div class="ms">${planMonths(g).map(ym => { const o = ofGoal(g, ym); return `<label class="${o?.[1] ? 'ok' : ''}"><span>${monthName(ym).slice(0, 3)}</span><input type="text" maxlength="120" data-ym="${ym}" data-yid="${esc(g.id)}" aria-label="${esc(g.n)}, ${monthName(ym)}" value="${esc(o?.[0] || '')}" placeholder="Sin objetivo"></label>`; }).join('')}</div></details>`).join('');
function drawYear() {
  const m = thisMonth(), ym = S.goals.some(g => ofGoal(g, m)) ? m : planStart(); $('goals').innerHTML = S.goals.map((g, i) => { const o = ofGoal(g, ym), p = progress(g); return `<li><button class="yg" data-v="${i}">${aro(p[0], Math.round(p[0] * 100) + ' %')}<b>${esc(g.n)}</b><span class="bar"><i style="width:${p[0] * 100}%"></i></span><small>${esc(p[1])}${o ? `. ${ym === m ? 'Este mes' : monthName(ym)}: ${esc(o[0])}${o[1] ? ' ✓' : ''}` : ''}</small></button></li>`; }).join('') || '<li class="no">Crea tu primera meta y prepararé el año contigo.</li>';
}
function openYear() { $('ymsg').textContent = ''; $('ythink').hidden = main() === 'no'; $('ybody').innerHTML = S.goals.length ? planHtml(S.goals) : '<p>Todavía no hay metas en tu vision board.</p>'; if (!$('yeard').open) $('yeard').showModal(); }
async function proposeYear() {
  const b = $('ythink'); b.disabled = true; $('ymsg').textContent = 'Volta está pensando tu año. Puede tardar un minuto…';
  try { const a = snapshot(), r = await thinkYear(S.goals, false); if (!r) $('ymsg').textContent = 'Tus metas se miden con cantidades, y su reparto ya está calculado.'; else { r.apply(); record('Plan del año', a); paint(); openYear(); $('ymsg').textContent = r.msg + ' Si no te convence, puedes deshacerlo en «Lo que ha hecho Volta».'; } } catch (e) { $('ymsg').textContent = e.message; }
  b.disabled = false;
}
document.addEventListener('change', e => { const d = e.target.dataset; if (!d.ym) return; const g = goal(d.yid); if (g) { setPlan(g, d.ym, e.target.value); save(); drawGoals(); drawBoard(); } });
document.addEventListener('click', e => { const id = e.target.closest('button')?.id; if (id === 'yearb') openYear(); else if (id === 'yclose') $('yeard').close(); else if (id === 'ythink') proposeYear(); });

function openMonth() { // al empezar un mes: qué pasó en el anterior y qué toca ahora
  const ym = thisMonth(), old = S.month[back('month', 1)] || [], l = S.month[ym] || [], left = old.filter(o => !o[1] && !o[2] && !o[3]?.n && !o[3]?.q); S.sec.mes = ym; save(true); if (!l.length && !old.length) return false;
  speak([`Empieza ${monthName(ym).toLowerCase()}.`, old.length && `El mes pasado cumpliste ${old.filter(o => o[1]).length} de ${old.length} objetivos.`, l.length && 'Este mes toca:\n' + l.map(o => (goal(o[3]?.m) ? goal(o[3].m).n + ': ' : '') + o[0]).join('\n')].filter(Boolean).join('\n\n'), [['Ver mi plan del año', openYear], ...(left.length ? [['Traer lo que quedó pendiente', () => { for (const o of left) { o[2] = 1; (S.month[ym] ||= []).push([o[0], 0, 0, ...(o[3] ? [{ ...o[3], pl: 0 }] : [])]); } per = 'month'; paint(); say('Hecho. Lo tienes en los objetivos del mes.'); }]] : [])]); return true;
}
