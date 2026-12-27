'use strict';
// Preguntas de inicio: con las respuestas se crea el vision board de cada persona.
const AREAS = [
  ['viajes', 'Viajes', 'playa', '¿Qué viaje quieres hacer?', 'Una semana en la costa', null, ['Elegir las fechas', 'Calcular el presupuesto', 'Reservar el transporte', 'Reservar el alojamiento']],
  ['salud', 'Deporte y salud', 'gym', '¿Qué quieres conseguir con tu cuerpo o tu salud?', 'Estar más fuerte y con más energía', ['¿Cuántos días a la semana?', 3], n => ({ k: 'meses', t: n * 4, u: 'sesiones' })],
  ['negocio', 'Negocio y trabajo', 'ventas', '¿Qué quieres lograr en tu trabajo o negocio?', 'Ventas estables todos los meses', ['Si vendes, ¿cuántos euros al mes como mínimo?', ''], n => n ? { k: 'meses', t: n, u: '€' } : ['Escribir cómo sabré que lo he logrado', 'Elegir la primera acción', 'Reservar tiempo cada semana']],
  ['ahorro', 'Ahorro', 'ahorro', '¿Para qué quieres ahorrar?', 'Un colchón para estar tranquilo', ['¿Cuánto quieres reunir, en euros?', 1000], n => ({ k: 'euros', t: n, u: '€' })],
  ['crecer', 'Expandirme', 'europa', '¿Qué proyecto quieres hacer crecer?', 'Llegar a más países', null, ['Investigar las opciones', 'Hacer cuentas', 'Dar el primer paso', 'Revisar los resultados']],
  ['familia', 'Familia y amigos', 'amigos', '¿Qué quieres vivir con tu gente?', 'Vernos una vez al mes', ['¿Cuántas veces al mes?', 1], n => ({ k: 'meses', t: n, u: 'veces' })],
  ['celebrar', 'Celebraciones', 'boda', '¿Qué celebración te hace ilusión este año?', 'La boda de alguien especial', null, ['Apuntar la fecha en la agenda', 'Organizar el viaje', 'Preparar la ropa y el regalo']],
  ['aprender', 'Aprender', 'aprender', '¿Qué quieres aprender?', 'Terminar un curso', null, ['Elegir el curso o el libro', 'Reservar dos ratos a la semana', 'Llegar a la mitad', 'Terminarlo']],
  ['casa', 'Mi casa', 'casa', '¿Qué quieres cambiar en tu casa?', 'Un rincón para trabajar a gusto', null, ['Medir el espacio', 'Buscar ideas', 'Fijar el presupuesto', 'Hacerlo realidad']]
];
let A, step;
const area = id => AREAS.find(a => a[0] === id);
function startOnb() { A = { name: S.me.name, pick: [], ans: {}, top: '', from: S.me.from, to: S.me.to, hour: S.sec.hour, auto: S.me.auto, yo: { ...S.me.yo }, fotos: S.fotos }; birth = structuredClone(S.me.nac || {}); step = 0; openBot(false); $('bot').hidden = true; $('onb').hidden = false; drawOnb(); }
const pages = () => ['name', 'signo', 'yo', 'pick', ...A.pick, ...(A.pick.length > 1 ? ['top'] : []), 'ritmo', 'look'];
function drawOnb() {
  const p = pages(), id = p[step], a = area(id), v = A.ans[id] || {}, chip = (l, k, f) => `<div class="chips">${l.map(a => `<button type="button" data-${k}="${a[0]}" aria-pressed="${f(a[0])}">${ART[a[2]][1]}${k === 'top' ? esc(A.ans[a[0]].q) : a[1]}</button>`).join('')}</div>`;
  const [t, s, h] = a ? [a[3], 'Escríbelo como si ya fuera a pasar. Lo podrás cambiar siempre.', `<label>Mi meta<input type="text" id="o-q" maxlength="120" placeholder="${a[4]}" value="${esc(v.q || '')}"></label><label>¿Por qué es importante para ti?<input type="text" id="o-w" maxlength="160" placeholder="Opcional" value="${esc(v.w || '')}"></label>${a[5] ? `<label>${a[5][0]}<input type="number" id="o-n" min="1" step="any" value="${esc(v.n ?? a[5][1])}"></label>` : ''}<div class="row" style="margin:0"><button type="button" class="soft" id="o-photo">${v.p ? 'Foto elegida. Cambiar' : 'Añadir una foto mía'}</button></div>`]
    : { name: ['Hola, soy Volta', 'Seré tu secretario. Te hago unas preguntas y preparo tu vision board. Son unos minutos.', `<label>¿Cómo te llamas?<input type="text" id="o-name" maxlength="30" value="${esc(A.name)}"></label>`],
      signo: ['¿Cuándo naciste?', 'Con tu signo y tu carta natal te hablo a tu medida. Es opcional: puedes seguir sin rellenarlo.', birthHtml()],
      yo: ['¿Cómo eres?', 'Así sé cuándo empujarte y cuándo dejarte respirar.', `<label>¿Cuándo rindes mejor?<select id="o-rinde"><option value="">Depende del día</option><option value="mañana">Por la mañana</option><option value="tarde">Por la tarde</option><option value="noche">Por la noche</option></select></label><label>¿Qué te da fuerzas?<select id="o-fuerza"><option value="los retos">Los retos</option><option value="el orden y la calma">El orden y la calma</option><option value="la gente">La gente</option><option value="la libertad">La libertad</option></select></label><label>¿Qué te suele frenar?<input type="text" id="o-freno" maxlength="120" placeholder="Opcional. Por ejemplo: dejarlo todo para el final" value="${esc(A.yo.freno || '')}"></label>`],
      pick: ['¿Qué quieres que cambie este año?', 'Elige entre 1 y 8 áreas. Cada una será una viñeta.', chip(AREAS, 'pick', x => A.pick.includes(x))],
      top: ['Si solo cumplieras una, ¿cuál sería?', 'Esa será la viñeta más grande.', chip(A.pick.map(area), 'top', x => A.top === x)],
      ritmo: ['¿Cómo es tu día?', 'Con esto organizo tu tiempo.', `<div class="two"><label>Empieza a las<input type="time" id="o-from" value="${A.from}"></label><label>Termina a las<input type="time" id="o-to" value="${A.to}"></label></div><label>¿Desde qué hora quieres el resumen de la mañana?<input type="time" id="o-hour" value="${A.hour}"></label><label>¿Cuánta autonomía me das?<select id="o-auto"><option value="poco">Pregúntame antes de cada cambio</option><option value="medio">Cambia mi agenda y pregunta antes de tocar Google</option><option value="todo">Hazlo todo y avísame</option></select></label>`],
      look: ['Elige tu ambiente', 'Podrás cambiarlo cuando quieras.', skinsHtml() + colorsHtml() + `<label class="chk"><input type="checkbox" id="o-fotos" ${A.fotos ? 'checked' : ''}><span>Busca fotos reales en internet para mis metas. Se envían solo las palabras de búsqueda.</span></label>`] }[id];
  $('onb').innerHTML = `<form class="card" id="of"><div class="dots" role="img" aria-label="Paso ${step + 1} de ${p.length}">${p.map((_, i) => `<i class="${i <= step ? 'f' : ''}"></i>`).join('')}</div><div class="who">${ROBOT}<div><h2>${t}</h2><p>${s}</p></div></div>${h}<p class="err" id="o-err" role="alert"></p><div class="row" style="margin:0"><button class="go">${step === p.length - 1 ? 'Crear mi vision board' : 'Seguir'}</button>${step ? '<button type="button" class="soft" id="o-back">Atrás</button>' : ''}<button type="button" class="soft" id="o-skip">${S.onb ? 'Cancelar' : 'Saltar preguntas'}</button></div></form>`;
  if (id === 'ritmo') $('o-auto').value = A.auto; if (id === 'yo') { $('o-rinde').value = A.yo.rinde || ''; $('o-fuerza').value = A.yo.fuerza || 'los retos'; } $('onb').querySelector('input')?.focus();
}
function keep() { const id = pages()[step]; if (id === 'name') A.name = $('o-name').value.trim(); else if (id === 'signo') keepBirth(); else if (id === 'yo') A.yo = { rinde: $('o-rinde').value, fuerza: $('o-fuerza').value, freno: $('o-freno').value.trim() }; else if (id === 'look') A.fotos = $('o-fotos').checked; else if (id === 'ritmo') { A.from = $('o-from').value || A.from; A.to = $('o-to').value || A.to; A.hour = $('o-hour').value || A.hour; A.auto = $('o-auto').value; } else if (area(id)) A.ans[id] = { ...A.ans[id], q: $('o-q').value.trim(), w: $('o-w').value.trim(), n: $('o-n') ? $('o-n').value : undefined }; }
function check() {
  const id = pages()[step], a = area(id), v = A.ans[id];
  if (id === 'pick' && !A.pick.length) return 'Elige al menos una.'; if (id === 'top' && !A.top) return 'Elige una.';
  if (a && !v.q) return 'Escribe tu meta para seguir.'; if (a?.[5] && id !== 'negocio' && !(+v.n > 0)) return 'Escribe un número mayor que cero.'; if (id === 'ritmo' && A.to <= A.from) return 'La hora de terminar tiene que ser posterior a la de empezar.'; return '';
}
const short = q => { if (q.length <= 30) return q; const s = q.slice(0, 29), i = s.lastIndexOf(' '); return (i > 12 ? s.slice(0, i) : s) + '…'; };
function build() {
  const before = JSON.stringify(S), had = S.goals.length, order = [...A.pick].sort((a, b) => (b === A.top) - (a === A.top));
  S.goals = order.map(id => { const a = area(id), v = A.ans[id], m = typeof a[6] === 'function' ? a[6](+v.n || 0) : a[6], o = Array.isArray(m) ? { k: 'pasos', s: steps(m) } : { ...m, s: [] }; return { id: uid(), n: short(v.q), x: [short(v.q) === v.q ? '' : v.q, v.w].filter(Boolean).join('. '), a: a[2], c: 0, m: Array(12).fill(''), ...o, ...(v.p && { p: v.p }) }; });
  sizeTiles(S.goals); S.sel = 0; const g = S.goals[0], w = perKey('week'), x = g.k === 'pasos' ? g.s[0][0] : 'Dar el primer paso: ' + g.n; if (!(S.week[w] ||= []).some(o => o[0] === x)) S.week[w].push([x, 0]);
  Object.assign(S.me, { name: A.name, from: A.from, to: A.to, auto: A.auto, yo: A.yo }); S.fotos = A.fotos; if (birth.carta) useBirth(); S.sec.hour = A.hour; const first = !S.onb; S.onb = true; finish(); if (had) removed('Vision board nuevo', before); else save(); return first;
}
function finish() { $('onb').hidden = true; $('onb').innerHTML = ''; $('bot').hidden = false; draw(); }
document.addEventListener('click', e => {
  const b = e.target.closest('#onb button'); if (!b) return; const d = b.dataset;
  if (d.pick) { const i = A.pick.indexOf(d.pick); if (i >= 0) A.pick.splice(i, 1); else if (A.pick.length < 8) A.pick.push(d.pick); if (!A.pick.includes(A.top)) A.top = ''; b.setAttribute('aria-pressed', A.pick.includes(d.pick)); $('o-err').textContent = ''; }
  else if (d.top) { A.top = d.top; drawOnb(); } else if (b.id === 'o-back') { keep(); step--; drawOnb(); }
  else if (b.id === 'o-photo') { keep(); const v = A.ans[pages()[step]]; pick(v); }
  else if (b.id === 'o-skip') { const first = !S.onb; S.onb = true; save(); finish(); if (first) { openBot(); say('Sin problema. Cuando quieras tu vision board, pulsa el botón y te hago las preguntas.', [['Hacer las preguntas', startOnb]]); offerAccount(); } else place(); }
});
document.addEventListener('submit', async e => { if (e.target.id !== 'of') return; keep(); const m = pages()[step] === 'signo' ? $('b-date').value ? await computeBirth() : (birth = {}, $('b-place').value.trim() || $('b-time').value ? 'Escribe también la fecha, o deja todo vacío.' : '') : check(); if (!$('o-err')) return; if (m) { $('o-err').textContent = m; return; } if (++step < pages().length) return drawOnb(); greet(build()); if (S.fotos) await fillPhotos(); offerAccount(); });
(async () => { await boot(); $('bot').style.transform = `translate(${innerWidth / 2 - 50}px,-160px)`; if (S.onb) setTimeout(() => greet(false), 350); else startOnb(); live(); })();
