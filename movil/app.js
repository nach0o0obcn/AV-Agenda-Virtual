'use strict';
// Todo texto se pone con textContent: nada de lo que llega se interpreta como código.
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
let v = '', s = null, voz = false, leido = 0, timer, fallos = 0, aviso;
const avisa = t => { clearTimeout(aviso); $('aviso').textContent = t; $('aviso').hidden = !t; };
async function manda(op, m = {}) {
  try { const r = await fetch('api/' + op, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m), signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status === 404 ? 'Este teléfono ya no está emparejado. Hazlo otra vez en el ordenador.' : 'No he podido hacerlo.'); const o = await r.json(); if (o.error) throw new Error(o.error); avisa(''); mira(); return true; }
  catch (e) { avisa(e.name === 'TypeError' || e.name === 'TimeoutError' ? LEJOS : e.message); aviso = setTimeout(() => avisa(''), 6000); v = ''; mira(); return false; }
}
const LEJOS = 'No llego a tu ordenador. Comprueba que está encendido, con Agenda 2027 abierta, y que Tailscale está conectado en los dos.';
async function mira() {
  clearTimeout(timer); if (document.hidden) return;
  try {
    const r = await fetch('api/estado?v=' + v, { signal: AbortSignal.timeout(8000) }); if (r.status === 404) return avisa('Este teléfono ya no está emparejado. Hazlo otra vez en el ordenador, en Ajustes, iPhone.'); const o = await r.json(); if (o.error) throw new Error(o.error);
    if (fallos > 1) avisa(''); fallos = 0; if (o.s) { v = o.v; s = o.s; pinta(); }
  } catch { if (++fallos > 1) avisa(LEJOS); }
  clearTimeout(timer); timer = setTimeout(mira, fallos ? 4000 : s?.ocupado ? 1000 : 2500);
}
function pinta() {
  for (const [k, x] of Object.entries(s.tema)) if (x) document.documentElement.style.setProperty(k, x); document.documentElement.style.colorScheme = s.oscuro ? 'dark' : 'light';
  document.documentElement.toggleAttribute('data-fut', !!s.fut);
  $('titulo').textContent = s.nombre ? 'Hola, ' + s.nombre : 'Agenda 2027'; if (!$('nd').value || $('nd').value < s.hoy) $('nd').value = s.hoy;
  const c = $('chat'), abajo = c.scrollHeight - c.scrollTop - c.clientHeight < 80;
  c.replaceChildren(...s.chat.map(m => { const d = el('div', 'm' + (m.yo ? ' yo' : '')); if (m.de) d.append(el('small', '', m.de)); d.append(m.t); if (m.b.length) { const r = el('div'); for (const b of m.b) { const x = el('button', '', b); x.onclick = () => { r.querySelectorAll('button').forEach(y => { y.disabled = true; }); manda('boton', { m: m.id, b }); }; r.append(x); } d.append(r); } return d; }));
  if (!s.chat.length) c.append(el('div', 'm', s.listo ? 'Hola, soy Volta. ¿En qué te ayudo?' : 'Termina las preguntas de inicio en el ordenador y hablamos.')); if (abajo) c.scrollTop = 1e6;
  const nuevos = s.chat.filter(m => m.id > leido && !m.yo && m.t !== 'Pensando…'); if (voz) nuevos.forEach(m => lee(m.t)); leido = Math.max(leido, ...s.chat.filter(m => m.t !== 'Pensando…').map(m => m.id));
  const fila = (o, fn) => { if (o.cita) { const d = el('div', 'cita'); d.append(el('time', '', o.h || 'Todo el día'), el('span', '', o.x)); return d; } const l = el('label', o.ok ? 'hecho' : ''), i = el('input'), t = el('span', '', o.x); i.type = 'checkbox'; i.checked = o.ok; i.onchange = () => manda(...fn(i.checked)); if (o.m) t.append(el('small', '', o.m)); l.append(i, t); if (o.h) { t.style.flex = '1'; l.append(el('time', '', o.h)); } return l; };
  const caja = (t, l, vacio) => { const d = el('div', 'c'); d.append(el('h2', '', t), ...(l.length ? l : [el('p', 'no', vacio)])); return d; }, tarea = o => fila(o, ok => ['tarea', { id: o.id, k: o.k, ok }]);
  $('hoy').replaceChildren(...(s.tarde.length ? [caja('Pendiente de otros días', s.tarde.map(tarea))] : []), ...s.dias.filter((d, i) => !i || d.l.length).map(d => caja(d.t, d.l.map(tarea), 'Nada para hoy.')), ...s.obj.map(p => caja({ day: 'Objetivos del día', week: 'Objetivos de la semana', month: 'Objetivos del mes' }[p.p], p.l.map(o => fila(o, ok => ['objetivo', { p: p.p, i: o.i, x: o.x, ok }])), 'Sin objetivos.')));
  const pastilla = m => { const e = s.estados.find(e => e.id === m.id); return e ? el('span', 'est ' + e.k, e.t) : ''; };
  $('mando').replaceChildren(el('p', 'lead', s.pide.length ? `Tu equipo necesita ${s.pide.length === 1 ? 'una decisión tuya' : s.pide.length + ' decisiones tuyas'}.` : 'Todo en marcha. Ahora no necesitan nada de ti.'), ...s.pide.map(n => { const d = el('article', 'c'), r = el('div', 'bs'); n.b.forEach((b, i) => { const x = el('button', i || b === 'Ahora no' ? '' : 'go', b); x.onclick = async () => { x.disabled = true; if (await manda('mando', { id: n.id, b }) && b === 'Contar cómo voy') document.querySelector('[data-p=volta]').click(); x.disabled = false; }; r.append(x); }); d.append(el('small', '', n.ag), el('h2', '', n.x), el('p', '', n.sub), n.b.length < 2 && n.id === 'semana' || !n.b.length ? el('p', 'no', 'Se hace en el ordenador.') : '', r); return d; }), ...s.equipo.map(([t, x]) => { const d = el('article', 'c'); d.append(el('h2', '', t), el('p', '', x)); return d; }));
  $('metas').replaceChildren(...s.metas.map(m => { const f = el('article', 'f'), d = el('div'); if (m.foto) { const i = el('img'); i.src = 'foto/' + m.foto; i.alt = ''; i.loading = 'lazy'; f.append(i); } const b = el('span', 'b'), i = el('i'); i.style.width = m.p * 100 + '%'; b.append(i); d.append(pastilla(m), el('h2', '', m.n)); if (m.x) d.append(el('p', '', m.x)); d.append(b, el('small', '', m.t)); if (m.mes) d.append(el('p', '', 'Este mes: ' + m.mes)); if (m.paso) d.append(el('p', '', 'Próximo paso: ' + m.paso)); f.append(d); return f; }), ...(s.metas.length ? [] : [caja('Tu vision board', [], 'Créalo en el ordenador y aparecerá aquí.')]));
}
function lee(t) { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; speechSynthesis.speak(u); }
$('voz').hidden = !('speechSynthesis' in window); $('voz').onclick = () => { voz = !voz; $('voz').setAttribute('aria-pressed', voz); speechSynthesis.cancel(); if (voz) lee('Te leeré mis respuestas.'); };
const crece = () => { const t = $('texto'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
$('texto').oninput = crece; $('texto').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('hablar').requestSubmit(); } };
$('hablar').onsubmit = async e => { e.preventDefault(); const t = $('texto').value.trim(); if (!t) return; const b = e.target.querySelector('button'); b.disabled = true; if (await manda('hablar', { t })) { $('texto').value = ''; crece(); $('chat').scrollTop = 1e6; } b.disabled = false; };
$('rapido').onclick = e => { const b = e.target.closest('button'); if (b) { $('chat').scrollTop = 1e6; manda('hablar', { t: b.textContent }); } };
$('nueva').onsubmit = async e => { e.preventDefault(); const x = $('nx').value.trim(); if (x && await manda('nueva', { x, d: $('nd').value, h: $('nh').value })) $('nx').value = $('nh').value = ''; };
document.querySelector('nav').onclick = e => { const p = e.target.dataset.p; if (!p) return; for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.p === p); for (const x of ['volta', 'mando', 'hoy', 'metas']) $('p-' + x).hidden = x !== p; if (p === 'volta') $('chat').scrollTop = 1e6; };
document.addEventListener('visibilitychange', () => { if (!document.hidden) mira(); }); mira();
