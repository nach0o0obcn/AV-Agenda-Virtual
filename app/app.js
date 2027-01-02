'use strict';
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const date = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = (d, o) => { const s = d.toLocaleDateString(IDIOMA.loc, o); return s[0].toLocaleUpperCase(IDIOMA.loc) + s.slice(1); };
const mesSolo = d => IDIOMA.cod === 'el' ? fmt(d, { month: 'long', year: 'numeric' }).replace(/\s*\d.*/, '') : fmt(d, { month: 'long' }); // en griego, el mes suelto sale declinado si no lleva año
const num = n => Number(n).toLocaleString(IDIOMA.loc, { useGrouping: 'always' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const LONG = { weekday: 'long', day: 'numeric', month: 'long' };
const MON = IDIOMA.cod === 'es' ? ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] : Array.from({ length: 12 }, (_x, i) => new Date(2026, i, 1).toLocaleDateString(IDIOMA.loc, { month: 'short' }));
const INICIAL = n => IDIOMA.cod === 'es' ? 'DLMXJVS'[n] : new Date(2026, 1, 1 + n).toLocaleDateString(IDIOMA.loc, { weekday: 'narrow' }); // 0 es domingo
const SKINS = [['calido', tr('Cálido'), '#f6dcc8', '#dfa888'], ['amanecer', tr('Amanecer'), '#ff9f7d', '#a83f45'], ['rosa', tr('Rosa'), '#ffb7c5', '#b94a6d'], ['oceano', tr('Océano'), '#4fb3cf', '#0d4f70'], ['bosque', tr('Bosque'), '#9cc27f', '#25543a'], ['noche', tr('Noche'), '#4a322b', '#211512']];
const COLORS = [['#a5563b', tr('Terracota')], ['#8a6212', tr('Miel')], ['#4c7257', tr('Salvia')], ['#3a6d86', tr('Azul suave')], ['#a44c66', tr('Rosa')], ['#6f5a4e', tr('Tierra')]];
const CATS = [[tr('Personal'), '#c9694c'], [tr('Empresa'), '#d39a2c'], [tr('Gym'), '#5c8a68'], [tr('Viajes'), '#4a8ba6']];
const steps = a => a.map(t => [t, 0, uid()]); // texto, hecho, identificador
const PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>';

const PER = [['day', tr('Día')], ['week', tr('Semana')], ['month', tr('Mes')]];
const fresh = () => ({ v: 4, reg: [], mando: { av: {}, seg: [], calla: {}, u: '' }, onb: false, name: 'Agenda Virtual', skin: 'calido', ac: '#a5563b', bg: '', sel: 0, tasks: [], day: {}, week: {}, month: {}, goals: [], lay: null, ai: 'no', fotos: false, me: { name: '', from: '09:00', to: '20:00', auto: 'poco', mom: { m: true, c: true, s: true, a: true, g: true, d: true }, av: { on: true, antes: 10, tarde: true }, yo: {}, sabe: [], nac: null, carta: null, cartaIA: false }, sec: { hour: '08:00', topics: '', read: false, sug: [], seen: [], brief: null } });
function upgrade(s) { // abre los datos de la versión anterior sin perder nada
  if (!s) return fresh();
  if (s.name === 'Agenda 2027') { s.name = 'Agenda Virtual'; if (s.v > 3) s.llegada ||= 1; }
  const f = fresh(); if (s.v < 2) { s = { ...f, ...s, v: 2, onb: true }; }
  if (!s.me.sabe) { s.me = { ...f.me, auto: 'medio', ...s.me }; s.fotos = true; s.nuevo = true; } // novedades de la versión 3
  if (s.v < 4) { s.v = 4; s.reg = []; s.me.mom = { m: s.me.ini !== 0, c: true, s: true }; delete s.me.ini; } // versión 4: pasos con identificador y registro
  if (s.v > 4) { // versión 5, de Agenda 2027: el plan anual se conserva dentro de los objetivos del mes
    s.v = 4; s.llegada = 1; delete s.ver; delete s.guion;
  }
  // Agenda 2027 venía con la autonomía total y la carta compartida ya marcadas. Aquí se vuelve a preguntar.
  if (s.llegada === 1) { s.llegada = 2; s.prudente = +(s.me.auto === 'todo'); if (s.prudente) s.me.auto = 'poco'; s.me.cartaIA = false; }
  s.me.mom.a ??= true; s.me.mom.g ??= true; s.me.mom.d ??= true; s.me.av = { ...f.me.av, ...s.me.av }; s.mando = { ...f.mando, ...s.mando }; for (const x of s.mando.seg) x.id ||= uid(); // en Agenda 2027 no lo llevaban
  if (!SKINS.some(k => k[0] === s.skin)) s.skin = f.skin;
  for (const g of s.goals) { g.s ||= []; for (const p of g.s) p[2] ||= uid(); g.mv ||= key(new Date()); }
  if (s.goals.some(g => !g.w)) sizeTiles(s.goals); return s;
}
// La primera meta, grande; las demás se reparten hasta completar filas de cuatro.
function sizeTiles(l) { const r = l.length - 1, wide = r % 4 ? 4 - r % 4 : 0; l.forEach((g, i) => { g.w = i === 0 ? 4 : r === 1 ? 4 : i <= wide ? 2 : 1; g.h = i === 0 ? 2 : 1; }); }

let S, now = key(new Date()), day, view, editing = null, undoState = null, toastTimer, series = null, photoFor = null, goalEdit = null, per = 'day', events = [], accounts = [], grid;
const pics = {};

let savedLocally = true;
let save = function (keepToast) {
  if (!keepToast) hideToast(); guardaAvance();
  savedLocally = api.save(JSON.stringify(S));
  if (!savedLocally) { $('toast').hidden = false; $('undo').hidden = true; $('tall').hidden = true; $('tmsg').textContent = tr('No se ha podido guardar. Comprueba el espacio libre del disco.'); return false; }
  pushSoon(); return true;
};
function hideToast() { clearTimeout(toastTimer); $('toast').hidden = true; undoState = null; series = null; }
function removed(msg, before, serie) {
  save(); undoState = before; series = serie || null;
  $('tmsg').textContent = msg; $('undo').hidden = false; $('tall').hidden = !serie; $('toast').hidden = false;
  toastTimer = setTimeout(hideToast, 9000);
}

const occurs = (t, k) => {
  if (k < t.d || t.skip.includes(k)) return false;
  if (!t.r) return k === t.d;
  const a = date(t.d), b = date(k);
  if (t.r === 'd') return true;
  if (t.r === 's') return a.getDay() === b.getDay();
  // mensual: si el mes es más corto, cae en su último día
  return b.getDate() === Math.min(a.getDate(), new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate());
};
const on = k => S.tasks.filter(t => occurs(t, k)).sort((a, b) => a.h < b.h ? -1 : a.h > b.h ? 1 : 0);
const progress = g => {
  if (g.k === 'pasos') { const d = g.s.filter(x => x[1]).length; return [g.s.length ? d / g.s.length : 0, tr`${d} de ${g.s.length} pasos`]; }
  if (g.k === 'euros') return [Math.min(1, g.c / g.t), tr`${num(g.c)} de ${num(g.t)} ${g.u}`];
  const d = monthsFor(g).filter(x => x !== '' && x >= g.t).length; return [d / 12, tr`${d} de 12 meses con ${num(g.t)} ${g.u} o más`];
};
const pic = g => g.p && pics[g.p] ? `<img src="${pics[g.p]}" alt="">` : (ART[g.a] || ART.playa)[1];
const box = (a, i, text, on, sub) => `<label><input type="checkbox" data-${a}="${esc(i)}" ${on ? 'checked' : ''}><span>${esc(text)}${sub ? `<small class="gtag">${esc(sub)}</small>` : ''}</span></label>`;

function drawProgress() { const g = S.goals[S.sel]; if (!g) return; const [p, t] = progress(g); $('sum').textContent = t; $('bar').style.width = p * 100 + '%'; const b = document.querySelector('.tile.on .pg'); if (b) b.style.width = p * 100 + '%'; }
function drawBoard() {
  if (S.sel >= S.goals.length) S.sel = 0;
  const g = S.goals[S.sel]; $('detail').hidden = !g;
  $('board').innerHTML = S.goals.map((x, i) => tr`<div class="tile ${pics[x.p] ? 'ft c' + i % 4 : ''} ${i === S.sel ? 'on' : ''} ${x.w > 2 && x.h > 1 ? 'big' : ''}" data-tile="${i}" style="--w:${x.w};--h:${x.h}"><button class="pick" data-v="${i}" title="${esc(x.n)}" aria-label="${esc(x.n)}" aria-pressed="${i === S.sel}">${pic(x)}${x.w > 1 ? `<b>${esc(x.n)}</b>` : ''}</button><i class="pg" style="width:${progress(x)[0] * 100}%"></i><span class="mv"><button data-mv="${i},-1" aria-label="Mover antes">‹</button><button data-mv="${i},1" aria-label="Mover después">›</button></span><button class="grip" data-grip="${i}" aria-label="Cambiar tamaño de ${esc(x.n)}: usa las flechas del teclado"></button></div>`).join('') || '<div class="tile big" style="--w:4;--h:2">' + ART.playa[1] + '</div>';
  drawSolMap(); drawSol(true); drawSign(); drawMetas(); $('realph').hidden = !S.goals.some(g => !g.p) || filling;
  if (!g) return;
  $('gname').textContent = g.n; $('gtext').textContent = g.x; $('rmphoto').hidden = !g.p; $('addphoto').textContent = g.p ? tr('Cambiar foto') : tr('Elegir foto'); $('credit').hidden = !(g.p && g.pc); $('credit').textContent = g.pc ? tr`Foto: ${g.pc.a}, ${g.pc.l}` : '';
  $('body').innerHTML = g.k === 'pasos'
    ? tr`<ul>${g.s.map((s, i) => tr`<li>${box('step', i, s[0], s[1])}<button class="x" data-stepx="${i}" aria-label="Borrar paso">×</button></li>`).join('')}</ul><form id="sf"><input type="text" id="st" placeholder="Nuevo paso" aria-label="Nuevo paso" maxlength="120" style="flex:1 1 150px;width:auto"><button class="go">Añadir</button></form>`
    : g.k === 'euros' ? tr`<label>Llevo (${esc(g.u)})<input type="number" id="cur" min="0" step="any" value="${esc(g.c)}"></label>`
    : tr`<p class="note">Seguimiento de ${now.slice(0,4)}</p><div class="months">${MON.map((m, i) => `<label class="${monthsFor(g)[i] !== '' && monthsFor(g)[i] >= g.t ? 'ok' : ''}">${m}<input type="number" min="0" step="any" data-mes="${i}" value="${esc(monthsFor(g)[i])}"></label>`).join('')}</div>`;
  drawNext(g); drawProgress();
}
function sizeBoard() { $('board').style.setProperty('--u', $('board').clientWidth * .19 + 'px'); }

const perKey = (p, k = now) => { if (p === 'day') return k; if (p === 'month') return k.slice(0, 7); const d = date(k); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return key(d); };
const goalsOf = p => S[p][perKey(p)] || [];
const rate = l => l?.length ? l.filter(g => g[1]).length / l.length : 0;
function back(p, n) { const d = date(now); if (p === 'month') { d.setDate(1); d.setMonth(d.getMonth() - n); } else d.setDate(d.getDate() - n * (p === 'week' ? 7 : 1)); return perKey(p, key(d)); }
function drawGoals() {
  const l = goalsOf(per);
  $('per').innerHTML = PER.map(([p, t]) => { const x = goalsOf(p); return `<button data-per="${p}" aria-pressed="${p === per}">${t}${x.length ? ` ${Math.round(rate(x) * 100)} %` : ''}</button>`; }).join('');
  $('goals').innerHTML = l.map((g, i) => tr`<li>${box('g', i, g[0], g[1], goal(g[3]?.m)?.n)}<button class="x" data-gx="${i}" aria-label="Borrar objetivo">×</button></li>`).join('') || `<li class="no">${{ day: tr('¿Qué tres cosas harían que hoy valiera la pena?'), week: tr('¿Qué quieres haber conseguido el domingo?'), month: tr('¿Qué tiene que pasar este mes para acercarte a tus metas?') }[per]}</li>`;
  $('gt').placeholder = { day: tr('Nuevo objetivo para hoy'), week: tr('Nuevo objetivo de la semana'), month: tr('Nuevo objetivo del mes') }[per];
  $('review').hidden = per !== 'week' || !S.goals.length; $('seeplan').hidden = per !== 'month' || !S.goals.length; const prev = pending(); $('carry').hidden = !prev; if (prev) $('carry').textContent = tr`Traer ${prev[1].length} sin terminar de antes`;
  $('hist').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(n => { const k = back(per, n), r = rate(S[per][k]); return tr`<div title="${Math.round(r * 100)} % cumplido"><span><i style="height:${r * 100}%"></i></span>${per === 'day' ? INICIAL(date(k).getDay()) : per === 'week' ? date(k).getDate() + '/' + (date(k).getMonth() + 1) : MON[+k.slice(5) - 1]}</div>`; }).join('');
}
function pending() { const o = S[per], c = perKey(per), k = Object.keys(o).filter(k => k < c && o[k].length).sort().pop(), l = k ? o[k].filter(g => !g[1] && !g[2] && !calculated(g)) : []; return l.length ? [k, l] : null; }
const evOn = k => { const mine = new Set(S.tasks.flatMap(t => t.g ? [eventKey(t.g)] : [])); return events.filter(e => e.d <= k && k <= e.e && !mine.has(eventKey(e))); };
const evColor = e => ['#4a8ba6', '#8a6bb0', '#c06a8a', '#5c8a68', '#b98a2c'][Math.max(0, accounts.indexOf(e.a)) % 5];
function drawCal() {
  const y = view.getFullYear(), m = view.getMonth(); $('mn').textContent = `${mesSolo(view)} ${y}`;
  let h = [1, 2, 3, 4, 5, 6, 0].map(d => `<i>${INICIAL(d)}</i>`).join('') + '<span></span>'.repeat((view.getDay() + 6) % 7);
  for (let d = 1, n = new Date(y, m + 1, 0).getDate(); d <= n; d++) {
    const k = key(new Date(y, m, d)), l = [...on(k).map(t => CATS[t.c][1]), ...evOn(k).map(evColor)];
    h += tr`<button data-d="${k}" class="${k === now ? 'now' : ''}" aria-label="${fmt(date(k), LONG)}, ${l.length} tareas" aria-pressed="${k === day}">${d}<s>${l.slice(0, 4).map(c => `<u style="--c:${c}"></u>`).join('')}</s></button>`;
  }
  $('cal').innerHTML = h;
}
function drawDay() {
  Ruta.refresh();
  $('dn').textContent = fmt(date(day), { ...LONG, year: 'numeric' });
  $('push').hidden = !accounts.length;
  const rows = [...on(day).map(t => [t.h, tr`<li>${t.h ? `<time>${t.h}</time>` : ''}${box('t', t.id, t.x, t.done.includes(day), [t.from ? tr('Del correo') : goal(t.m)?.n, t.duration && t.duration + ' min', t.energy === 'low' && tr('Poca energía')].filter(Boolean).join(' · '))}<span class="dot" style="--c:${CATS[t.c][1]}" title="${CATS[t.c][0]}"></span><button class="x" data-te="${t.id}" aria-label="Editar tarea" title="Editar">${PEN}</button><button class="x" data-tx="${t.id}" aria-label="Borrar tarea" title="Borrar">×</button></li>`]),
    ...evOn(day).map(e => [e.h, tr`<li>${e.h ? `<time>${e.h}</time>` : ''}<label>${esc(e.x)}<small class="gtag">${esc(e.a)}</small></label><span class="dot" style="--c:${evColor(e)}"></span><button class="x" data-ee="${esc(eventKey(e))}" aria-label="Editar cita" title="Editar">${PEN}</button><button class="x" data-ex="${esc(eventKey(e))}" aria-label="Borrar cita" title="Borrar">×</button></li>`])];
  $('tasks').innerHTML = rows.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(r => r[1]).join('') || tr('<li class="no">Día libre. Escribe abajo tu primera tarea.</li>');
  const n = [];
  for (let i = 0; i < 7; i++) { const d = date(now); d.setDate(d.getDate() + i); const k = key(d); for (const t of on(k)) if (!t.done.includes(k)) n.push([k, t.h, t.x, CATS[t.c][1], i]); for (const e of evOn(k)) n.push([k, e.h, e.x, evColor(e), i]); }
  n.sort((a, b) => a[4] - b[4] || (a[1] < b[1] ? -1 : 1));
  $('next').innerHTML = n.slice(0, 10).map(([k, h, x, c, i]) => `<li><button data-d="${k}"><span class="dot" style="--c:${c}"></span><span>${esc(x)}<small>${i === 0 ? tr('Hoy') : i === 1 ? tr('Mañana') : fmt(date(k), { weekday: 'long', day: 'numeric' })}</small></span><time>${h}</time></button></li>`).join('') || tr('<li class="no">Nada pendiente esta semana.</li>');
}
function drawLook() {
  document.documentElement.dataset.skin = S.skin; document.documentElement.style.setProperty('--ac', S.ac); Ruta.appearance(); // «Noche» oscurece en cuanto se elige
  const bg = S.bg && pics[S.bg]; document.body.classList.toggle('photo', !!bg); document.body.style.backgroundImage = bg ? `url("${bg}")` : '';
  $('hi').textContent = S.name || 'Agenda Virtual';
}
const skinsHtml = () => `<div class="skins">${SKINS.map(s => `<button type="button" data-s="${s[0]}" aria-pressed="${s[0] === S.skin}"><span style="background:linear-gradient(${s[2]} 60%,${s[3]} 60%)"></span>${s[1]}</button>`).join('')}</div>`;
const colorsHtml = () => `<div class="cols">${COLORS.map(c => `<button type="button" data-c="${c[0]}" style="--c:${c[0]}" aria-label="${c[1]}" title="${c[1]}" aria-pressed="${c[0] === S.ac}"></button>`).join('')}</div>`;

// Widgets: el vision board empieza arriba a la izquierda; todos cambian de tamaño.
const LAY = { vision: [0, 0, 4, 16], clock: [0, 16, 4, 2], goals: [0, 18, 4, 9], cal: [4, 0, 5, 9], day: [4, 9, 5, 9], sec: [9, 0, 3, 10], next: [9, 10, 3, 8] };
function initGrid() {
  for (const el of document.querySelectorAll('.grid-stack-item')) { const id = el.getAttribute('gs-id'), l = S.lay?.[id] || LAY[id]; ['x', 'y', 'w', 'h'].forEach((k, i) => el.setAttribute('gs-' + k, l[i])); el.setAttribute('gs-min-w', 2); el.setAttribute('gs-min-h', id === 'clock' ? 2 : 4); }
  grid = GridStack.init({ column: 12, cellHeight: 44, margin: 8, animate: false, staticGrid: true, handle: '.grid-stack-item-content', draggable: { cancel: 'input,textarea,button,select,label,summary' }, resizable: { handles: 'se', autoHide: false }, alwaysShowResizeHandle: true, columnOpts: { breakpointForWindow: true, breakpoints: [{ w: 760, c: 1 }, { w: 1120, c: 6 }], layout: 'moveScale' } }, '#grid');
  grid.on('change', () => { if (document.body.classList.contains('sizing') && grid.getColumn() === 12 && !grid.opts.staticGrid) saveLay(); });
  new ResizeObserver(sizeBoard).observe($('board')); sizeBoard();
}
function saveLay() { S.lay = Object.fromEntries(grid.engine.nodes.map(n => [n.id, [n.x, n.y, n.w, n.h]])); save(); }
function setLay(l) { grid.batchUpdate(); for (const [id, [x, y, w, h]] of Object.entries(l)) grid.update(document.querySelector(`[gs-id=${id}]`), { x, y, w, h }); grid.batchUpdate(false); }
function sizing(on) { document.body.classList.toggle('sizing', on); $('sizes').setAttribute('aria-pressed', on); $('sizes').textContent = on ? tr('Listo') : tr('Cambiar tamaños'); drawBoard(); panels(); }
// Los paneles se colocan en doce columnas. En una ventana estrecha hay menos y no se podría guardar, así que allí solo cambian las fotos.
const TIP = document.querySelector('.tip').textContent;
function panels() { const on = document.body.classList.contains('sizing'), wide = grid.getColumn() === 12; if (wide) fixLay(); grid.setStatic(!on || !wide); $('resetlay').hidden = !on || !wide; document.querySelector('.tip').textContent = wide ? TIP : tr`${TIP} Para mover también los paneles, amplía la ventana.`; }
// Al abrir en una ventana estrecha y ampliarla después, los paneles vuelven al sitio guardado.
function fixLay() { const l = { ...LAY, ...S.lay }; if (grid.engine.nodes.some(n => l[n.id] && String(l[n.id]) !== String([n.x, n.y, n.w, n.h]))) setLay(l); }
let fitting; addEventListener('resize', () => { clearTimeout(fitting); fitting = setTimeout(() => { if (grid) panels(); }, 300); });
function sizeTile(i, w, h) { const g = S.goals[i]; w = Math.min(4, Math.max(1, w)); h = Math.min(3, Math.max(1, h)); if (g.w === w && g.h === h) return false; S.solMap=false; g.w = w; g.h = h; return true; }
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-grip]'); if (!b) return; e.preventDefault(); e.stopPropagation();
  const i = +b.dataset.grip, r = b.parentNode.getBoundingClientRect(), cs = getComputedStyle($('board')), cw = ($('board').clientWidth - 24) / 4 + 8, ch = parseFloat(cs.gridAutoRows) + 8;
  const mv = e => { if (sizeTile(i, Math.round((e.clientX - r.left) / cw), Math.round((e.clientY - r.top) / ch))) drawBoard(); };
  const up = () => { removeEventListener('pointermove', mv); save(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up, { once: true });
}, true);
document.addEventListener('keydown', e => {
  const i = e.target.dataset?.grip, d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (i === undefined || !d) return;
  e.preventDefault(); const g = S.goals[i]; if (sizeTile(+i, g.w + d[0], g.h + d[1])) { save(); drawBoard(); document.querySelector(`[data-grip="${i}"]`).focus(); }
});
function draw() { drawBoard(); drawGoals(); drawCal(); drawDay(); drawLook(); drawSec(); }
function goTo(k) { day = k; const d = date(k); view = new Date(d.getFullYear(), d.getMonth(), 1); if (!editing) $('td').value = k; drawCal(); drawDay(); }
function resetTask() { $('duration').hidden = $('energy').hidden = false; $('duration').value = '45'; $('energy').value = 'normal'; editing = null; $('tc').hidden = $('tr').hidden = false; $('tt').value = ''; $('th').value = ''; $('tr').value = ''; $('tmeta').value = ''; $('tmeta').dataset.p = ''; $('tmeta').hidden = false; $('td').value = day; $('tgo').textContent = tr('Agendar'); $('tcancel').hidden = true; }

/* Volta y Don Sol se mueven mientras se usa AV. Moverlos siempre gastaba un 14 % del procesador con la ventana quieta, y parados, un 0,2 %: si nadie la toca en medio minuto, se pasa a otro programa o hay una ventana encima, descansan */
const REPOSO = 3e4; let uso = Date.now();
const enPie = () => { const f = [...document.querySelectorAll('.walkerSol')].flatMap(e => e.getAnimations())[0]?.effect.getComputedTiming().progress ?? 0; return f < .09 || f > .44 && f < .59 || f > .94; }; // Don Sol se para al llegar, no a medio paso
function reposa() { const c = document.documentElement.classList, tapada = !!document.querySelector('dialog:modal'), quieta = Date.now() - uso > REPOSO; c.toggle('tapada', tapada); c.toggle('reposo', quieta); c.toggle('solQuieto', tapada || quieta && (c.contains('solQuieto') || enPie())); }
for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { const d = Date.now() - uso > 900; uso = Date.now(); if (d) reposa(); }, { capture: true, passive: true });
addEventListener('blur', () => { uso = 0; reposa(); }); addEventListener('focus', () => { uso = Date.now(); reposa(); });
function tick() {
  reposa(); const n = new Date(), k = key(n); $('tm').textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
  if (k === now && $('dt').textContent) return;
  const was = now; now = k; $('dt').textContent = fmt(n, { ...LONG, year: 'numeric' });
  const y = n.getFullYear() + 1, q = Math.round((new Date(y, 0, 1) - date(k)) / 864e5); $('cd').textContent = q === 1 ? tr`Falta 1 día para ${y}` : tr`Faltan ${q} días para ${y}`;
  if (was !== k) { drawBoard(); drawGoals(); if (day === was && !editing) goTo(k); else { drawCal(); drawDay(); } }
}

const readFile = f => new Promise((r, j) => { const x = new FileReader(); x.onload = () => r(x.result); x.onerror = j; x.readAsDataURL(f); });
async function shrink(url, max) {
  const im = new Image(); im.src = url; await im.decode();
  const q = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.width * q)); c.height = Math.max(1, Math.round(im.height * q));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .86);
}
async function storePhoto(url, max) { const s = await shrink(url, max), id = uid(); if (!await api.setPhoto(id, s)) throw new Error(tr('No se ha podido guardar la foto.')); pics[id] = s; return id; }
function pick(target) { photoFor = target; $('file').value = ''; $('file').click(); }
function message(t) { hideToast(); $('tmsg').textContent = t; $('undo').hidden = true; $('tall').hidden = true; $('toast').hidden = false; toastTimer = setTimeout(hideToast, 6000); }

function openGoal(g) {
  goalEdit = g; $('dh').textContent = g ? tr('Editar meta') : tr('Nueva meta'); $('dd').hidden = !g;
  $('d1').value = g ? g.n : ''; $('d2').value = g ? g.x : ''; $('d3').value = g ? g.a : 'playa'; $('d4').value = g ? g.k : 'pasos'; $('d5').value = g && g.t || ''; $('d6').value = g && g.u || '€'; $('d7').value = g?.f || ''; $('d8').value = g?.si || ''; $('d9').value = g?.haz || ''; kind(); $('dlg').showModal();
}
function kind() { const p = $('d4').value === 'pasos'; $('dn2').hidden = p; $('d5').required = !p; }

const acts = {
  newgoal: () => openGoal(null), editgoal: () => openGoal(S.goals[S.sel]), dc: () => $('dlg').close(),
  dd: () => { const b = JSON.stringify(S); forget(goalEdit); S.goals.splice(S.goals.indexOf(goalEdit), 1); S.sel = Math.max(0, S.sel - 1); $('dlg').close(); drawBoard(); drawGoals(); drawPlan(); removed(tr('Meta borrada'), b); },
  addphoto: () => openPhotos(S.goals[S.sel]), realph: () => fillPhotos(), credit: () => api.photoWeb(S.goals[S.sel].pc.u), rmphoto: () => { S.goals[S.sel].p = ''; delete S.goals[S.sel].pc; save(); drawBoard(); },
  addbg: () => pick('bg'), rmbg: () => { S.bg = ''; save(); drawLook(); drawPane(); },
  sizes: () => sizing(!document.body.classList.contains('sizing')), resetlay: () => { setLay(LAY); S.lay = null; sizeTiles(S.goals); save(); drawBoard(); }, push: () => pushDay(),
  carry: () => { const p = pending(), k = perKey(per); if (per === 'month') bringMonth(p[0], k); else S[per][k] = [...(S[per][k] || []), ...p[1].map(g => [g[0], 0, 0, g[3]])]; p[1].forEach(g => { g[2] = 1; }); save(); drawGoals(); drawPlan(); },
  pr: () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal(); }, nx: () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal(); },
  today: () => goTo(now), tcancel: () => resetTask(),
  undo: () => { if (!undoState) return; S = JSON.parse(undoState); save(); draw(); },
  tall: () => { const b = undoState, id = series; S.tasks = S.tasks.filter(t => t.id !== id); if (editing === id) resetTask(); drawCal(); drawDay(); removed(tr('Serie borrada'), b); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (acts[b.id]) return acts[b.id]();
  if (d.open) return api.open(d.open);
  if (d.v) { S.sel = +d.v; save(); drawBoard(); document.querySelector(`[data-v="${d.v}"]`).focus(); }
  else if (d.per) { per = d.per; drawGoals(); document.querySelector(`[data-per=${per}]`).focus(); }
  else if (d.mv) { const [i, n] = d.mv.split(',').map(Number), j = i + n; if (S.goals[j]) { S.solMap=false; [S.goals[i], S.goals[j]] = [S.goals[j], S.goals[i]]; S.sel = j; save(); drawBoard(); document.querySelector(`[data-mv="${j},${n}"]`).focus(); } }
  else if (d.ee) { const v = events.find(x => eventKey(x) === d.ee); editing = v; $('duration').hidden = $('energy').hidden = true; $('tt').value = v.x; $('td').value = v.d; $('th').value = v.h; $('tc').hidden = $('tr').hidden = $('tmeta').hidden = true; $('tgo').textContent = tr('Guardar en Google'); $('tcancel').hidden = false; $('tt').focus(); }
  else if (d.ex) delEvent(events.find(x => eventKey(x) === d.ex));
  else if (d.d) { goTo(d.d); document.querySelector(`#cal [data-d="${d.d}"]`).focus(); }
  else if (d.s) { S.skin = d.s; save(); drawLook(); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (d.c) { S.ac = d.c; save(); drawLook(); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (d.gx) { const o = JSON.stringify(S); goalsOf(per).splice(+d.gx, 1); drawGoals(); tickPlan(); removed(tr('Objetivo borrado'), o); }
  else if (d.stepx) { const o = JSON.stringify(S); S.goals[S.sel].s.splice(+d.stepx, 1); drawBoard(); removed(tr('Paso borrado'), o); }
  else if (d.tx) {
    const o = JSON.stringify(S), t = S.tasks.find(t => t.id === d.tx); if (t.r) t.skip.push(day); else S.tasks.splice(S.tasks.indexOf(t), 1);
    if (editing === t.id) resetTask(); drawCal(); drawDay(); removed(t.r ? tr('Borrada solo este día') : tr('Tarea borrada'), o, t.r && t.id);
    if (t.g && !t.r) ask(tr`«${t.x}» también está en Google Calendar. ¿La borro allí?`).then(async y => { if (!y) return; try { await api.delEvent(t.g.a, t.g.id, t.g.tag); await sync(true); say(tr('Borrada también de Google.')); } catch (x) { say(x.message); } });
  } else if (d.te) {
    const t = S.tasks.find(t => t.id === d.te); editing = t.id; $('duration').querySelector('[data-custom]')?.remove();
    const length = t.duration || t.g?.min || 45;
    if (![15,30,45,60,90].includes(length)) {
      const opt = new Option(length + ' min', String(length)); opt.dataset.custom = '1'; $('duration').add(opt);
    }
    $('duration').value = String(length); $('energy').value = t.energy || 'normal'; $('tt').value = t.x; $('td').value = t.d; $('th').value = t.h; $('tc').value = t.c; $('tr').value = t.r; $('tmeta').value = t.m || ''; $('tmeta').dataset.p = t.p || ''; $('tgo').textContent = tr('Guardar cambios'); $('tcancel').hidden = false; $('tt').focus();
  }
});
document.addEventListener('change', async e => {
  const el = e.target, d = el.dataset;
  if (d.g) { setObj(goalsOf(per)[+d.g], el.checked); paint(); document.querySelector(`[data-g="${d.g}"]`).focus(); }
  else if (d.step) { const g = S.goals[S.sel]; setStep(g, g.s[+d.step], el.checked); drawNext(g); drawProgress(); save(); drawGoals(); drawDay(); }
  else if (d.t) { const t = S.tasks.find(t => t.id === d.t); setDone(t, day, el.checked); paint(); document.querySelector(`[data-t="${d.t}"]`).focus(); }
  else if (el.id === 'd4') kind(); else if (el.id === 'tmeta') el.dataset.p = '';
  else if (el.id === 'file' && el.files[0]) {
    const target = photoFor;
    try {
      const id = await storePhoto(await readFile(el.files[0]), target === 'bg' ? 2200 : 1400);
      if (target === 'bg') S.bg = id; else { target.p = id; delete target.pc; } if (!$('onb').hidden) return drawOnb(); save(); drawBoard(); drawLook(); if (target === 'bg') drawPane();
    } catch { message(tr('No he podido abrir esa imagen. Prueba con un JPG o PNG.')); }
  }
});
document.addEventListener('input', e => {
  const el = e.target, g = S.goals[S.sel];
  if (el.id === 'nm') { S.name = el.value.trim(); $('hi').textContent = S.name || 'Agenda Virtual'; save(); }
  else if (el.id === 'cur') { g.c = Math.max(0, +el.value || 0); g.mv = now; syncYear(g); save(); drawProgress(); drawGoals(); }
  else if (el.dataset.mes) { const v = el.value === '' ? '' : Math.max(0, +el.value); monthsFor(g)[+el.dataset.mes] = v; g.mv = now; el.parentNode.className = v !== '' && v >= g.t ? 'ok' : ''; syncYear(g); save(); drawProgress(); drawGoals(); }
});
document.addEventListener('submit', e => {
  e.preventDefault(); const id = e.target.id;
  if (id === 'gf') { const v = $('gt').value.trim(); if (v) { (S[per][perKey(per)] ||= []).push([v, 0]); $('gt').value = ''; save(); drawGoals(); } }
  else if (id === 'sf') { const v = $('st').value.trim(); if (v) { S.goals[S.sel].s.push([v, 0, uid()]); save(); drawBoard(); $('st').focus(); } }
  else if (id === 'tf') {
    const x = $('tt').value.trim(), d = $('td').value || day; if (!x) return $('tt').focus();
    if (editing?.a) { const v = editing, h = $('th').value; resetTask(); return moveEvent(v, x, d, h); }
    const n = { x, d, duration: +$('duration').value || 45, energy: $('energy').value, h: $('th').value, c: +$('tc').value, r: $('tr').value, m: $('tmeta').value, p: $('tmeta').value && $('tmeta').dataset.p || '' }, t = S.tasks.find(t => t.id === editing);
    if (t) { if (!t.r && !n.r && t.done.length) t.done = [d]; Object.assign(t, n); } else S.tasks.push({ id: uid(), done: [], skip: [], ...n });
    day = d; resetTask(); goTo(d); paint();
  } else if (id === 'df') {
    const n = { n: $('d1').value.trim(), x: $('d2').value.trim(), a: $('d3').value, k: $('d4').value, f: $('d7').value, si: $('d8').value.trim(), haz: $('d9').value.trim() }; if (!n.n) return;
    if (n.k !== 'pasos') { n.t = +$('d5').value; n.u = $('d6').value.trim(); }
    const g = goalEdit || { id: uid() }, was = { ...g }; Object.assign(g, n); g.mv ||= now; g.s ||= []; g.m ||= Array(12).fill(''); g.c ||= 0;
    g.w ||= 2; g.h ||= 1;
    const nueva = !goalEdit; if (!nueva && (g.n !== was.n || g.x !== was.x)) { delete g.q; delete g.e; } if (nueva) { S.goals.push(g); S.sel = S.goals.length - 1; } else replan(g, was); save(); $('dlg').close(); drawBoard(); drawGoals(); drawPlan(); if (nueva && S.fotos) fillPhotos([g]);
  }
});

async function boot() {
  S = upgrade(await api.load());
  await Promise.all([S.bg, ...S.goals.map(g => g.p), ...(S.mural?.p || []).map(p => p.p)].filter(Boolean).map(async p => { pics[p] = await api.photo(p); }));
  $('tc').innerHTML = CATS.map((c, i) => `<option value="${i}">${c[0]}</option>`).join('');
  $('d3').innerHTML = Object.entries(ART).map(([k, a]) => `<option value="${k}">${a[0]}</option>`).join('');
  day = now; view = new Date(date(day).getFullYear(), date(day).getMonth(), 1); $('td').value = day;
  initGrid(); draw(); tick(); setInterval(tick, 1000); save();
}
