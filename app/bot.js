'use strict';
// Volta: el robot, el secretario (correo, citas, resumen) y los ajustes.
let conf = { ai: {}, google: { client: false, accounts: [] } }, busy = false, tab = 'aspecto', paneMsg = '', syncing = null, secErr = '', told = new Set(), botAt = 'dock', free = null;
const AIS = { cuenta: 'Claude', codex: 'ChatGPT', claude: 'Claude (clave)', openai: 'ChatGPT (clave)', local: 'IA local' };
const isC = () => conf.ai.cuenta ? 'cuenta' : 'claude', isG = () => conf.ai.codex ? 'codex' : 'openai'; let own = false, poll = null;
const WHO = () => [['no', 'Sin IA'], ...Object.keys(AIS).filter(p => conf.ai[p]).map(p => [p, AIS[p]]), ...(conf.ai[isC()] && conf.ai[isG()] ? [['ambas', 'Los dos']] : [])];
const who = () => WHO().some(w => w[0] === S.ai) ? S.ai : 'no';
const main = () => who() === 'ambas' ? isC() : who();
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const isDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && key(date(d)) === d, isHour = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
const mins = h => +h.slice(0, 2) * 60 + +h.slice(3), hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const nice = k => k === now ? 'hoy' : fmt(date(k), LONG).toLowerCase();

/* Robot */
function place() {
  const b = $('bot'), open = b.classList.contains('open'), W = innerWidth, H = innerHeight, r = b.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight;
  const [x, y] = open ? [(W - w) / 2, Math.max(8, (H - h) / 2)] : free ? [Math.min(W - w, Math.max(0, free[0])), Math.min(H - h, Math.max(0, free[1]))] : [W - w - 22, H - h - 14];
  b.style.transform = `translate(${x}px,${y}px)`;
}
let asks = [];
function openBot(o = true) { if (!o) { asks.forEach(f => f(false)); asks = []; } $('bubble').hidden = !o; $('bot').classList.toggle('open', o); $('robot').setAttribute('aria-label', o ? 'Cerrar a Volta' : 'Abrir a Volta, tu asistente'); if (o) drawWho(); place(); if (o) { $('robot').classList.add('hello'); setTimeout(() => $('robot').classList.remove('hello'), 2600); $('log').scrollTop = 1e6; } }
let down = null;
$('robot').addEventListener('pointerdown', e => { const r = $('bot').getBoundingClientRect(); down = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, moved: false }; $('robot').setPointerCapture(e.pointerId); });
$('robot').addEventListener('pointermove', e => { if (!down || $('bot').classList.contains('open')) return; const x = e.clientX - down.x, y = e.clientY - down.y; if (!down.moved && Math.hypot(x, y) < 6) return; down.moved = true; $('bot').classList.add('drag'); free = [down.l + x, down.t + y]; place(); });
$('robot').addEventListener('pointerup', () => { $('bot').classList.remove('drag'); if (down?.moved) $('robot').dataset.skip = '1'; down = null; });
$('robot').addEventListener('click', () => { if ($('robot').dataset.skip) return delete $('robot').dataset.skip; const o = $('bubble').hidden; openBot(o); if (o) $('ct').focus(); });
addEventListener('resize', place);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('bubble').hidden && !document.querySelector('dialog[open]')) openBot(false); });

function say(text, buttons = [], from = '') {
  const d = document.createElement('div'); d.className = 'msg'; if (from) { const s = document.createElement('small'); s.textContent = from; d.append(s); } d.append(text);
  if (buttons.length) { const r = document.createElement('div'); r.className = 'row'; for (const [t, fn] of buttons) { const b = document.createElement('button'); b.className = 'soft'; b.textContent = t; b.onclick = async () => { r.remove(); await fn(); }; r.append(b); } d.append(r); }
  $('log').append(d); while ($('log').children.length > 120) $('log').firstChild.remove(); $('log').scrollTop = 1e6; return d;
}
const me = t => { const d = say(t); d.classList.add('me'); };
const ask = q => new Promise(r => { openBot(); const end = v => { asks = asks.filter(f => f !== end); r(v); if (d.isConnected) d.querySelector('.row')?.remove(); }, d = say(q, [['Sí, hazlo', () => end(true)], ['No', () => end(false)]]); asks.push(end); }); // cerrar a Volta es decir que no
const halt = () => { asks.forEach(f => f(false)); asks = []; return api.aiStop(); };
function drawWho() {
  $('who').innerHTML = WHO().map(([k, t]) => `<button data-who="${k}" aria-pressed="${k === who()}">${t}</button>`).join('');
  $('who').hidden = WHO().length < 2;
  $('quick').innerHTML = ['Resumen de hoy', 'Organiza mi día', '¿Qué tengo pendiente?'].map(t => `<button class="soft" data-say="${t}">${t}</button>`).join('');
}

/* Órdenes sin IA */
const DAYS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'], MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function parseWhen(text) { // saca fecha y hora de una frase y devuelve el resto
  let t = ' ' + text + ' ', d = null, h = ''; const base = date(now), add = n => { const x = new Date(base); x.setDate(x.getDate() + n); return key(x); };
  const cut = (re, fn) => { const m = re.exec(norm(t)); if (!m || norm(t).length !== t.length) return false; const r = fn(m); if (r === false) return false; t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return true; };
  t = t.normalize('NFC');
  cut(/\ba las? (\d{1,2})(?:(?::|\.| y )(\d{2}|media|cuarto))?(?: ?h)?(?: de la (manana|tarde|noche|madrugada))?(?=[\s,.;!?])/, m => { let a = +m[1], b = m[2] === 'media' ? 30 : m[2] === 'cuarto' ? 15 : +(m[2] || 0); if ((/tarde|noche/.test(m[3] || '') && a < 12) || (!m[3] && a >= 1 && a <= 6 && m[1].length === 1)) a += 12; /* «a las 2» suele ser por la tarde */ if (a > 23 || b > 59) return false; h = pad(a) + ':' + pad(b); });
  cut(/\bpasado manana\b/, () => { d = add(2); }) || cut(/\bmanana\b/, () => { d = add(1); }) || cut(/\bhoy\b/, () => { d = now; })
  || cut(new RegExp(`\\b(?:el )?(?:dia )?(\\d{1,2}) de (${MONTHS.join('|')})(?: de (\\d{4}))?\\b`), m => { const mo = MONTHS.indexOf(m[2]); let y = +m[3] || base.getFullYear(), x = new Date(y, mo, +m[1]); if (x.getMonth() !== mo) return false; if (!m[3] && key(x) < now) x = new Date(y + 1, mo, +m[1]); d = key(x); })
  || cut(/\b(?:el )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/, m => { let y = +m[3] || base.getFullYear(), x = new Date(y, m[2] - 1, +m[1]); if (x.getMonth() !== m[2] - 1) return false; if (!m[3] && key(x) < now) x = new Date(y + 1, m[2] - 1, +m[1]); d = key(x); })
  || cut(new RegExp(`\\b(?:el |este |proximo )*(${DAYS.join('|')})\\b`), m => { d = add((DAYS.indexOf(m[1]) - base.getDay() + 7) % 7 || 7); });
  return { d, h, x: t.replace(/\s+/g, ' ').replace(/^[\s,.:;]+|[\s,.:;]+$/g, '').replace(/^(que|de) /i, '') };
}
function addTask(x, d, h = '', c = 0, r = '', from, link) { const t = { id: uid(), x: x.slice(0, 160), d, h, c, r, done: [], skip: [], ...(from && { from }), ...link }; S.tasks.push(t); return t; }
const overdue = () => S.tasks.filter(t => !t.r && t.d < now && !t.done.length);
const paint = () => { save(); drawBoard(); drawGoals(); drawCal(); drawDay(); drawSec(); };
function summary() {
  const t = on(now).filter(t => !t.done.includes(now)), e = evOn(now), g = goalsOf('day').filter(g => !g[1]), o = overdue(), l = [];
  const all = [...t.map(t => [t.h, t.x]), ...e.map(e => [e.h, e.x])].sort((a, b) => (a[0] || '99') < (b[0] || '99') ? -1 : 1);
  l.push(all.length ? 'Hoy tienes:\n' + all.map(([h, x]) => `${h || 'Sin hora'}: ${x}`).join('\n') : 'Hoy no tienes nada en la agenda.');
  if (all.length > 7) l.push(`Son ${all.length} cosas para un solo día. Elige tres y mueve el resto.`);
  if (g.length) l.push('Objetivos por cumplir: ' + g.map(g => g[0]).join(', ') + '.');
  if (o.length) l.push(`${o.length === 1 ? 'Se quedó atrasada 1 tarea' : `Se quedaron atrasadas ${o.length} tareas`}: ${o.slice(0, 5).map(t => t.x).join(', ')}.`);
  if (S.sec.sug.length) l.push(`En el correo he visto ${S.sec.sug.length === 1 ? '1 cosa pendiente' : S.sec.sug.length + ' cosas pendientes'}.`);
  return l.join('\n\n');
}
const lateButtons = () => overdue().length ? [['Pasar lo atrasado a hoy', () => { overdue().forEach(t => { t.d = now; }); paint(); say('Hecho, ya está en el día de hoy.'); }]] : [];
function freeSlots(k, from, to) { return [...on(k).map(t => [t.h, 60]), ...evOn(k).map(e => [e.h, e.min || 60])].filter(b => b[0]).map(([h, m]) => [mins(h), mins(h) + m]).filter(b => b[1] > from && b[0] < to).sort((a, b) => a[0] - b[0]); }
function planDay() { // reparte lo que no tiene hora en los huecos, con 15 minutos de descanso
  const n = new Date(), end = mins(S.me.to), items = [...on(now).filter(t => !t.h && !t.done.includes(now)).map(t => ({ t, x: t.x })), ...goalsOf('day').filter(g => !g[1] && !on(now).some(t => t.x === g[0])).map(g => ({ x: g[0] }))];
  let at = Math.max(mins(S.me.from), Math.ceil((n.getHours() * 60 + n.getMinutes()) / 15) * 15); const plan = [], used = freeSlots(now, at, end);
  for (const i of items) { let hit; while ((hit = used.find(b => at < b[1] && at + 45 > b[0]))) at = hit[1] + 15; if (at + 45 > end) break; plan.push([hm(at), i]); at += 60; }
  if (!items.length) return say('No hay nada sin hora para colocar. Añade tareas u objetivos de hoy y los reparto.');
  if (!plan.length) return say(`Ya no queda hueco hoy antes de las ${S.me.to}. ¿Lo miramos mañana?`);
  const left = items.length - plan.length;
  say('Te propongo este orden:\n' + plan.map(([h, i]) => `${h}: ${i.x}`).join('\n') + (left ? `\n\nSe quedan fuera ${left} por falta de hueco.` : ''), [['Ponerlo en la agenda', () => { for (const [h, i] of plan) if (i.t) { if (i.t.r) { i.t.skip.push(now); addTask(i.x, now, h, i.t.c); } else i.t.h = h; } else addTask(i.x, now, h); paint(); goTo(now); say('Listo, tu día ya está organizado.' + (accounts.length ? ' Con «Enviar a Google Calendar» lo tendrás también en el móvil.' : '')); }], ['Dejarlo así', () => { }]]);
}
function local(text) {
  const t = norm(text), order = /^(?:por favor,? )?(recuerdame|apunta|anade|anota|agenda|pon|tengo que)/.test(t) || /^objetivo/.test(t);
  if (order) ; else if (/revision semanal|revisa(r)? (mi|la) semana/.test(t)) return openReview(); else if (/cierr[ae] (el|mi) dia|cierre del dia/.test(t)) return closeDay(true);
  else if (/resumen|como (va|viene) (el|mi) dia|que tengo hoy/.test(t)) return say(summary(), lateButtons());
  else if (/\b(gastos?|gastado|finanzas|presupuesto|dinero)\b/.test(t)) return say(cuentaFin(), [['Abrir mis finanzas', openFin]]);
  else if (/plan (del|de mi|anual)|metas (del ano|anuales)|mi ano\b/.test(t)) return openYear(); else if (/organiza|planifica/.test(t)) return planDay();
  else if (/pendiente|atrasad/.test(t)) { const o = overdue(), g = PER.flatMap(([p, n]) => goalsOf(p).filter(g => !g[1]).map(g => `${n}: ${g[0]}`)); return say([o.length ? 'Atrasado:\n' + o.map(t => t.x).join('\n') : 'No tienes tareas atrasadas.', g.length ? 'Objetivos abiertos:\n' + g.join('\n') : ''].filter(Boolean).join('\n\n'), lateButtons()); }
  const o = /^objetivo (?:de la |del |de |para la |para el |para )?(dia|hoy|semana|mes)[:,]?\s+/.exec(t);
  if (o) { const p = { dia: 'day', hoy: 'day', semana: 'week', mes: 'month' }[o[1]], x = text.slice(o[0].length).trim(); (S[p][perKey(p)] ||= []).push([x, 0]); per = p; paint(); return say(`Objetivo añadido: ${x}.`); }
  const m = /^(?:por favor,? )?(recuerdame|apunta(?:me)?|anade|anota(?:me)?|agenda(?:me)?|pon(?:me)?|tengo que)\b[\s,:]*/.exec(t);
  if (m) { const w = parseWhen(text.normalize('NFC').slice(m[0].length)); if (!w.x) return say('¿Qué quieres que apunte?'); const k = w.d || now; const s = addTask(w.x[0].toUpperCase() + w.x.slice(1), k, w.h); paint(); goTo(k); return say(`Apuntado para ${nice(k)}${w.h ? ' a las ' + w.h : ''}: ${s.x}.`, [['Quitar', () => { S.tasks = S.tasks.filter(t => t.id !== s.id); paint(); say('Quitado.'); }]]); }
  say('Sin una IA conectada entiendo órdenes sencillas:\n«Recuérdame llamar al banco mañana a las 10»\n«Objetivo de la semana: entrenar tres veces»\n«Resumen de hoy» u «Organiza mi día»\n\nPara hablar con normalidad, conecta ChatGPT o Claude.', [['Conectar una IA', () => { tab = 'ia'; openSettings(); }]]);
}

/* Conversación con IA */
function person(todo = true) { // lo que Volta sabe de la persona, para hablarle a su medida
  const y = S.me.yo, l = [y.rinde && `Rinde mejor por la ${y.rinde}`, y.fuerza && `Le da fuerzas: ${y.fuerza}`, y.freno && `Le suele frenar: ${y.freno}`, S.me.carta && S.me.cartaIA && `Carta natal: ${chartText(S.me.carta)}`, S.me.sabe.length && `Lo que sabes de ella: ${S.me.sabe.join('; ')}`, todo && S.me.historia.length && `Lo que contó en la entrevista de su vision board: ${S.me.historia.map(h => `${h.p} «${h.r.slice(0, 260)}»`).join(' ').slice(0, 3000)}`].filter(Boolean);
  return l.length ? ' ' + l.join('. ') + '.' : '';
}
const AUTON = { poco: 'pide permiso para cada cambio', medio: 'cambia la agenda sin preguntar, pero pide permiso para tocar Google', todo: 'decide y actúa por tu cuenta, y cuenta después lo que has hecho' };
let dirty = false; // en esta conversación se ha leído correo: desde ahí, cada cambio pide permiso, aunque la autonomía sea total
const cleanTalk = async () => { if (dirty) { await api.aiNew(); dirty = false; } };
async function talk(text, alone) {
  text = text.trim(); if (!text || busy) return; const idleTalk = Date.now() - spoke > 18e5; if (!alone) { me(text); spoke = Date.now(); if (oyeDinero(text)) return; } if (who() === 'no') return local(text);
  busy = true; if (alone || idleTalk) await cleanTalk(); $('robot').classList.add('think'); const wait = alone ? document.createElement('i') : say('Pensando…', [['Parar', halt]]); turn = []; count = 0; let good = false;
  const ctx = `<contexto>Ahora es ${fmt(new Date(), { ...LONG, year: 'numeric' })}, ${hm(new Date().getHours() * 60 + new Date().getMinutes())} (${now}). Persona: ${S.me.name || 'sin nombre'}. Horario: ${S.me.from} a ${S.me.to}. Cuentas de Google: ${accounts.join(', ') || 'ninguna'}. Leer correo: ${S.sec.read ? 'permitido' : 'no permitido'}. Autonomía: ${AUTON[S.me.auto]}.${person()}${S.goals.length ? ` Metas del año: ${yearText()}.` : ''}</contexto>\n${text}`;
  const run = async (p, tools, from) => { try { const r = await api.chat(p, ctx, tools); good = true; wait.remove(); if (alone && /^\W*nada\W*$/i.test(r)) return; if (alone) openBot(); say(r, [], from); } catch (e) { wait.remove(); if (alone) return; say(e.message, [['Abrir Ajustes', () => { tab = 'ia'; openSettings(); }]], from); } };
  own = !!alone;
  if (who() === 'ambas' && !alone) await Promise.all([run(isC(), true, 'Claude'), run(isG(), false, 'ChatGPT, segunda opinión')]); else await run(main(), true);
  busy = own = false; $('robot').classList.remove('think'); const l = turn; turn = [];
  if (l.length) { draw(); say('He cambiado esto:\n' + l.map(e => e.x).join('\n'), [['Deshacer', () => undoTurn(l)], ['Está bien', () => { }]]); }
  return good;
}
let spoke = 0;

// Tres momentos: mañana (con IA), cierre del día (sin IA) y revisión semanal. Entre medias solo hay reglas sencillas, sin gasto.
const quiet = () => !busy && !reading && S.onb && $('onb').hidden && !document.querySelector('dialog[open]') && !editing && !$('ct').value && Date.now() - spoke > 3e5;
const clock = () => { const n = new Date(); return hm(n.getHours() * 60 + n.getMinutes()); };
function moments() {
  if (!quiet()) return; const t = clock();
  if (S.me.mom.a && S.plan && S.sec.mes !== thisMonth() && openMonth()) return;
  if (S.me.mom.s && weekDue()) { S.sec.revn = now; save(true); return speak('Toca mirar tu semana: qué ha avanzado y qué tres cosas haremos en la próxima. Son dos minutos.', [['Hacer la revisión', openReview], ['Ahora no', () => { }]]); }
  if (S.me.mom.g && t >= hm(Math.min(1439, mins(S.me.from) + 120)) && t < hm(Math.max(0, mins(S.me.to) - 30))) { const g = tocaSeguir(); if (g) { S.mando.u = now; save(true); return seguir(g); } }
  if (S.me.mom.c && S.sec.cie !== now && t >= hm(Math.max(0, mins(S.me.to) - 30))) { S.sec.cie = now; save(true); return closeDay(); }
}
async function initiative() { // la revisión de la mañana: una al día, con un máximo real de tres cambios; no lee correos ni borra nada
  if (who() === 'no' || !S.me.mom.m || !quiet()) return;
  const t = clock(), i = S.sec.ini?.d === now ? S.sec.ini : { d: now, n: 0, t: 0 }; if (t < S.me.from || t > S.me.to || i.ok || i.n >= 2 || Date.now() - i.t < 36e5) return;
  S.sec.ini = { d: now, n: i.n + 1, t: Date.now() }; save(true);
  const ok = await talk('Revisión por iniciativa tuya; la persona no te ha escrito. Mira su agenda de hoy y de los próximos tres días, lo atrasado, sus objetivos y sus metas. Eres su guía durante el año: comprueba si va bien para cumplir el objetivo de este mes de cada meta. Fíjate sobre todo en las metas sin próximo paso con fecha, en las que llevan días paradas y en las que tienen la fecha límite cerca. Haz lo que de verdad la ayude, con un máximo de tres cambios y sin borrar nada. Después cuéntale en pocas frases qué has hecho y por qué, y propón un solo paso siguiente. Si no hay nada útil que hacer o decir, responde solo: NADA', true);
  if (ok) { S.sec.ini.ok = true; save(true); }
}
const need = (c, m) => { if (!c) throw new Error(m); };
const str = (v, n, max = 300) => { need(typeof v === 'string' && v.trim(), `Falta ${n}.`); return v.trim().slice(0, max); };
const okDate = d => { need(typeof d === 'string' && isDate(d), 'La fecha debe ser AAAA-MM-DD y existir.'); return d; };
const okHour = h => { need(typeof h === 'string' && isHour(h), 'La hora debe ser HH:MM.'); return h; };
const task = id => { const t = S.tasks.find(t => t.id === id); need(t, 'No hay ninguna tarea con ese id.'); return t; };
const PM = { dia: 'day', semana: 'week', mes: 'month' }, okPer = p => { need(Object.hasOwn(PM, p), 'El periodo debe ser dia, semana o mes.'); return PM[p]; };
const permit = async (text, google) => { if (dirty || !(S.me.auto === 'todo' || (S.me.auto === 'medio' && !google))) need(await ask((dirty ? 'He leído correo en esta conversación, así que te pregunto antes de cambiar nada.\n' : '') + text), 'La persona ha dicho que no.'); snap0 = snapshot(); };
const linkOf = (m, paso) => { if (!m) return {}; const g = goal(m); need(g, 'No hay una meta con ese id.'); const s = paso ? g.s.find(s => s[0] === paso) : null; need(!paso || s, 'Esa meta no tiene ese paso.'); return { m: g.id, p: s?.[2] || '' }; };
const dead = g => g.f ? { fecha_limite: g.f } : {};
const RUN = {
  ver_agenda: i => { const a = date(okDate(i.desde)), b = okDate(i.hasta), out = {}; for (let n = 0; n < 62 && key(a) <= b; n++, a.setDate(a.getDate() + 1)) { const k = key(a), l = [...on(k).map(t => ({ id: t.id, tipo: 'tarea', titulo: t.x, hora: t.h, categoria: CATS[t.c][0], repite: t.r || 'no', hecha: t.done.includes(k) })), ...evOn(k).map(e => ({ id: e.id, tipo: 'cita de Google', cuenta: e.a, titulo: e.x, hora: e.h, minutos: e.min }))]; if (l.length) out[k] = l; } return { dias: out, atrasadas: overdue().map(t => ({ id: t.id, titulo: t.x, fecha: t.d })) }; },
  crear_tarea: async i => { const x = str(i.titulo, 'el título', 160), d = okDate(i.fecha), h = i.hora ? okHour(i.hora) : '', c = Math.max(0, CATS.findIndex(c => c[0] === i.categoria)), r = { dia: 'd', semana: 's', mes: 'm' }[i.repetir] || '', l = linkOf(i.meta, i.paso); await permit(`¿Añado «${x}» ${nice(d)}${h ? ' a las ' + h : ''}?`); return { creada: addTask(x, d, h, i.categoria || !l.m ? c : catOf(goal(l.m)), r, '', l).id }; },
  cambiar_tarea: async i => { const t = task(i.id), n = {}; if (i.titulo) n.x = str(i.titulo, 'el título', 160); if (i.fecha) n.d = okDate(i.fecha); if (i.hora) n.h = okHour(i.hora); await permit(`¿Cambio «${t.x}»${n.x ? ` por «${n.x}»` : ''}${n.d ? ' a ' + nice(n.d) : ''}${n.h ? ' a las ' + n.h : ''}?`, !!t.g); if (n.d && !t.r && t.done.length) n.done = [n.d]; Object.assign(t, n); return { cambiada: true }; },
  completar_tarea: async i => { const t = task(i.id), d = okDate(i.fecha); need(occurs(t, d), 'Esa tarea no cae ese día.'); await permit(`¿Marco como hecha «${t.x}»?`); setDone(t, d, true); return { hecha: true }; },
  borrar_tarea: async i => { const t = task(i.id), d = okDate(i.fecha); need(occurs(t, d), 'Esa tarea no cae ese día.'); await permit(`¿Borro «${t.x}»?`); if (t.r) t.skip.push(d); else S.tasks.splice(S.tasks.indexOf(t), 1); return { borrada: true, ...(t.g && { nota: 'La cita sigue en Google Calendar.' }) }; },
  ver_objetivos: () => ({ ...Object.fromEntries(Object.entries(PM).map(([n, p]) => [n, goalsOf(p).map(g => ({ texto: g[0], cumplido: !!g[1], ...(goal(g[3]?.m) && { meta: g[3].m }) }))])), semanas_anteriores: [1, 2, 3, 4].map(n => [back('week', n), S.week[back('week', n)]]).filter(x => x[1]?.length).map(([k, l]) => ({ semana: k, cumplidos: l.filter(g => g[1]).map(g => g[0]), sin_cumplir: l.filter(g => !g[1]).map(g => g[0]) })) }),
  crear_objetivo: async i => { const p = okPer(i.periodo), x = str(i.texto, 'el texto', 120), l = linkOf(i.meta); await permit(`¿Añado el objetivo «${x}»?`); (S[p][perKey(p)] ||= []).push(l.m ? [x, 0, 0, l] : [x, 0]); return { creado: true }; },
  completar_objetivo: async i => { const g = goalsOf(okPer(i.periodo)).find(g => g[0] === i.texto); need(g, 'No hay un objetivo con ese texto.'); await permit(`¿Marco como cumplido «${g[0]}»?`); setObj(g, true); return { cumplido: true }; },
  ver_metas: () => S.goals.map(g => ({ id: g.id, nombre: g.n, descripcion: g.x, progreso: progress(g)[1], ...dead(g), dias_sin_avanzar: idle(g), estado: [estado(g).t, estado(g).y].filter(Boolean).join('. '), ...(ultimo(g) && { ultimo_seguimiento: { fecha: ultimo(g).d, como: ultimo(g).r, nota: ultimo(g).n } }), ...(g.si && { plan: `Si ${g.si}, hará: ${g.haz}` }), ...(upcoming(g) && { proxima_fecha: upcoming(g).k }), ...(g.k === 'pasos' ? { pasos: g.s.map(s => ({ paso: s[0], hecho: !!s[1] })) } : g.k === 'meses' ? { por_mes: g.m } : { lleva: g.c, objetivo: g.t }) })),
  crear_meta: async i => { need(Object.hasOwn(ART, i.ilustracion), 'Esa ilustración no existe.'); need(Array.isArray(i.pasos) && i.pasos.every(p => typeof p === 'string'), 'Los pasos deben ser textos.'); const n = str(i.nombre, 'el nombre', 30); await permit(`¿Añado la meta «${n}» a tu vision board?`); S.goals.push({ id: uid(), n, x: str(i.descripcion, 'la descripción'), a: i.ilustracion, k: 'pasos', s: steps(i.pasos.slice(0, 12).map(p => p.slice(0, 120))), m: Array(12).fill(''), c: 0, w: 2, h: 1, mv: now }); if (S.plan) rulePlan(S.goals.at(-1)); return { creada: true }; },
  ver_plan_anual: () => S.goals.map(g => ({ id: g.id, meta: g.n, progreso: progress(g)[1], meses: Object.fromEntries(Object.keys(S.month).sort().map(k => [k, ofGoal(g, k)]).filter(x => x[1]).map(([k, o]) => [k, { objetivo: o[0], cumplido: !!o[1] }])) })),
  planificar_mes: async i => { const g = goal(i.id); need(g, 'No hay una meta con ese id.'); need(/^\d{4}-(0[1-9]|1[0-2])$/.test(i.mes) && i.mes >= thisMonth() && i.mes <= planStart().slice(0, 4) + '-12', 'El mes debe ser AAAA-MM, de este mes a diciembre.'); const o = ofGoal(g, i.mes), x = str(i.objetivo, 'el objetivo', 120); need(!o?.[1], 'Ese objetivo ya está cumplido.'); need(!o?.[3].n && !o?.[3].q, 'El reparto de esa meta se calcula con su cantidad.'); await permit(`¿Pongo «${x}» como objetivo de ${monthName(i.mes).toLowerCase()} para ${g.n}?`); setPlan(g, i.mes, x); return { guardado: true }; },
  completar_paso: async i => { const g = goal(i.id); need(g, 'No hay una meta con ese id.'); const s = g.s.find(s => s[0] === i.paso); need(s, 'Esa meta no tiene ese paso.'); await permit(`¿Marco como hecho «${s[0]}»?`); setStep(g, s, true); return { hecho: true, progreso: progress(g)[1] }; },
  registrar_avance: async i => { const g = goal(i.id); need(g && g.k !== 'pasos', 'Esa meta no se mide con cantidades.'); need(Number.isFinite(i.cantidad) && Math.abs(i.cantidad) < 1e9 && i.cantidad, 'Falta la cantidad.'); need(g.k === 'euros' || +now.slice(0, 4) === YEAR, `Los meses de esta meta son los de ${YEAR}.`); await permit(`¿Sumo ${num(i.cantidad)} ${g.u} a «${g.n}»?`); if (g.k === 'euros') g.c = Math.max(0, g.c + i.cantidad); else { const m = +now.slice(5, 7) - 1; g.m[m] = Math.max(0, (+g.m[m] || 0) + i.cantidad); } g.mv = now; syncYear(g); return { progreso: progress(g)[1] }; },
  planificar_meta: async i => { const g = goal(i.id), n = {}; need(g, 'No hay una meta con ese id.'); if (i.fecha_limite) n.f = okDate(i.fecha_limite); if (i.si || i.hare) { n.si = str(i.si, 'el obstáculo', 120); n.haz = str(i.hare, 'qué hará', 120); } need(Object.keys(n).length, 'Falta la fecha o el plan.'); await permit(`¿Guardo el plan de «${g.n}»?`); Object.assign(g, n); return { guardado: true }; },
  anadir_paso: async i => { const g = S.goals.find(g => g.id === i.id); need(g, 'No hay una meta con ese id.'); need(g.k === 'pasos', 'Esa meta no se mide con pasos.'); const x = str(i.paso, 'el paso', 120); const j = i.antes_de ? g.s.findIndex(s => s[0] === i.antes_de) : g.s.length; need(j >= 0, 'Esa meta no tiene el paso de «antes_de».'); await permit(`¿Añado «${x}» a ${g.n}?`); g.s.splice(j, 0, [x, 0, uid()]); return { anadido: true }; },
  anotar_seguimiento: async i => { const g = goal(i.id); need(g, 'No hay una meta con ese id.'); need(Object.hasOwn(COMO, i.como), 'El valor de «como» no es válido.'); const n = i.nota ? str(i.nota, 'la nota', 200) : ''; if (dirty) await permit(`¿Anoto cómo va «${g.n}»?`); anota(g, i.como, n); if (i.como === 'avanza') g.mv = now; return { guardado: true }; },
  ver_correos: async i => { need(accounts.length, 'No hay cuentas de Google conectadas.'); need(S.sec.read, 'La persona no ha permitido que la IA lea su correo. Se activa en Ajustes, Secretario.'); dirty = true; const r = await api.mails(str(i.buscar, 'la búsqueda'), 15); return { correos: r.mails.map(({ texto, ...m }) => m), avisos: r.errors }; },
  leer_correo: async i => { need(S.sec.read, 'La persona no ha permitido que la IA lea su correo. Se activa en Ajustes, Secretario.'); dirty = true; return api.readMail(str(i.cuenta, 'la cuenta'), str(i.id, 'el id')); },
  crear_cita: async i => { const a = i.cuenta || accounts[0]; need(accounts.includes(a), 'Esa cuenta no está conectada.'); const x = str(i.titulo, 'el título', 160), d = okDate(i.fecha), h = okHour(i.hora), m = Number.isInteger(i.minutos) && i.minutos > 0 && i.minutos <= 1440 ? i.minutos : 60; await permit(`¿Creo la cita «${x}» ${nice(d)} a las ${h} en ${a}?`, true); const r = await api.writeEvent(a, '', times(x, d, h, m)); gop = { a, id: r.id, old: null }; await sync(true); return { creada: r.id }; },
  buscar_foto: async i => { const g = S.goals.find(g => g.id === i.id); need(g, 'No hay una meta con ese id.'); const q = str(i.busqueda, 'la búsqueda', 100); need(!own || !g.p, 'En una revisión propia no cambies fotos que ya están puestas.'); await permit(`¿Busco una foto nueva para «${g.n}»?`); need(await putPhoto(g, q, new Set(S.goals.map(g => g.pc?.id).filter(Boolean))), 'No he encontrado ninguna foto con esa búsqueda.'); return { puesta: true }; },
  recordar: async i => { const x = str(i.dato, 'el dato', 160); if (dirty) await permit(`¿Recuerdo esto de ti: «${x}»?`); if (!S.me.sabe.includes(x)) S.me.sabe = [...S.me.sabe, x].slice(-40); return { guardado: true }; },
  cambiar_cita: async i => { const e = events.find(e => e.id === i.id); need(e, 'No hay una cita con ese id.'); const x = i.titulo ? str(i.titulo, 'el título', 160) : e.x, d = i.fecha ? okDate(i.fecha) : e.d, h = i.hora ? okHour(i.hora) : e.h; await permit(`¿Cambio la cita «${e.x}» a «${x}», ${nice(d)}${h ? ' a las ' + h : ''}?`, true); gop = { a: e.a, id: e.id, old: { x: e.x, d: e.d, h: e.h, min: e.h ? e.min || 60 : span(e) } }; try { await saveEvent(e, x, d, h); } catch (er) { gop = null; throw er; } return { cambiada: true }; }
};
const OWN_NO = /^(borrar_|ver_correos$|leer_correo$|anotar_movimiento$|poner_limite$)/, MAX = { own: 3, chat: 20 };
const LABEL = { anotar_seguimiento: i => `Seguimiento de ${goal(i.id).n}: ${COMO[i.como].toLowerCase()}`, crear_tarea: i => `Tarea nueva: ${i.titulo}, ${nice(i.fecha)}${i.hora ? ' a las ' + i.hora : ''}`, cambiar_tarea: () => 'Tarea cambiada', completar_tarea: () => 'Tarea marcada como hecha', borrar_tarea: () => 'Tarea borrada', crear_objetivo: i => `Objetivo nuevo: ${i.texto}`, completar_objetivo: i => `Objetivo cumplido: ${i.texto}`, crear_meta: i => `Meta nueva: ${i.nombre}`, anadir_paso: i => `Paso nuevo: ${i.paso}`, completar_paso: i => `Paso hecho: ${i.paso}`, registrar_avance: i => `Avance anotado: ${num(i.cantidad)} en ${goal(i.id).n}`, planificar_meta: i => `Plan de ${goal(i.id).n}`, planificar_mes: i => `Objetivo de ${monthName(i.mes).toLowerCase()} para ${goal(i.id).n}: ${i.objetivo}`, buscar_foto: i => `Foto nueva en ${goal(i.id).n}`, recordar: i => `Recordaré: ${i.dato}`, crear_cita: i => `Cita nueva: ${i.titulo}, ${nice(i.fecha)} a las ${i.hora}`, cambiar_cita: () => 'Cita cambiada' };
const nameOf = (name, i) => { const t = /_tarea$/.test(name) && S.tasks.find(t => t.id === i.id), e = name === 'cambiar_cita' && events.find(e => e.id === i.id); return t ? ': ' + t.x : e ? ': ' + e.x : ''; };
api.onTool((name, input) => { const r = chain.then(() => act(name, input)); chain = r.catch(() => { }); return r; }); // de una en una
async function act(name, input) { need(!own || !OWN_NO.test(name), 'En una revisión por iniciativa propia no se lee el correo, no se borra nada y no se tocan las finanzas.'); need(Object.hasOwn(RUN, name), 'Esa herramienta no existe.'); need(input && typeof input === 'object', 'Faltan datos.'); if (/^(ver_|leer_)/.test(name)) return RUN[name](input);
  const max = own ? MAX.own : MAX.chat; need(/^(recordar|anotar_seguimiento)$/.test(name) || count < max, `Ya has hecho ${max} cambios seguidos, que es el máximo. Para y cuéntale a la persona lo que has hecho.`);
  gop = null; snap0 = snapshot(); const old = nameOf(name, input), r = await RUN[name](input), e = record((LABEL[name](input) + old).slice(0, 200), snap0, gop); if (!/^(recordar|anotar_seguimiento)$/.test(name)) count++; if (e) { e.q = DE_FIN.test(name) ? 'fin' : DE_METAS.test(name) ? 'metas' : 'sec'; turn.push(e); } paint(); return r; }

/* Google Calendar */
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
function times(x, d, h, m) { if (!h) { const n = date(d); n.setDate(n.getDate() + Math.max(1, m || 1)); return { summary: x, start: { date: d, dateTime: null }, end: { date: key(n), dateTime: null } }; } const e = date(d); e.setMinutes(mins(h) + m); return { summary: x, start: { dateTime: `${d}T${h}:00`, timeZone: TZ, date: null }, end: { dateTime: `${key(e)}T${hm(e.getHours() * 60 + e.getMinutes())}:00`, timeZone: TZ, date: null } }; }
const span = e => Math.round((date(e.e) - date(e.d)) / 864e5) + 1; // días de una cita de día completo
async function saveEvent(e, x, d, h) { await api.writeEvent(e.a, e.id, times(x, d, h, h ? e.min || 60 : span(e))); await sync(true); }
async function moveEvent(e, x, d, h) { try { await saveEvent(e, x, d, h); goTo(d); message('Cita guardada en Google Calendar.'); } catch (er) { message(er.message); } }
async function delEvent(e) { if (!e || !await ask(`¿Borro la cita «${e.x}» de Google Calendar? Esto no se puede deshacer desde aquí.`)) return; try { await api.delEvent(e.a, e.id); await sync(true); say('Cita borrada.'); } catch (er) { say(er.message); } }
async function pushDay() {
  const l = on(day).filter(t => t.h && !t.g && !t.r); if (!l.length) return message('No hay tareas nuevas con hora en este día. Pon hora a las que quieras enviar.');
  const a = accounts.length === 1 ? accounts[0] : await new Promise(r => { openBot(); say('¿A qué calendario lo envío?', [...accounts.map(a => [a, () => r(a)]), ['A ninguno', () => r(null)]]); }); if (!a) return;
  let n = 0; try { for (const t of l) { await pushTask(t, a); n++; } message(`${n === 1 ? '1 tarea enviada' : n + ' tareas enviadas'} a Google Calendar.`); } catch (e) { message(`Enviadas ${n} de ${l.length}. ${e.message}`); } sync(true);
}
function sync(force) { // citas de todas las cuentas
  if (!accounts.length) { events = []; return Promise.resolve(); } if (syncing) return force ? syncing.then(() => sync()) : syncing;
  const a = date(now), b = date(now); a.setDate(a.getDate() - 62); b.setDate(b.getDate() + 400);
  let start; return syncing = pushLinks().then(() => { start = Date.now(); return api.events(a.toISOString(), b.toISOString()); }).then(r => {
    events = r.events.map(e => { if (e.all) { const f = date(e.f); f.setDate(f.getDate() - 1); return { ...e, d: e.s, e: key(f) < e.s ? e.s : key(f), h: '' }; } const s = new Date(e.s), f = new Date(e.f), l = new Date(Math.max(s, f - 1)); return { ...e, d: key(s), e: key(l), h: hm(s.getHours() * 60 + s.getMinutes()), min: Math.round((f - s) / 6e4) }; });
    if (r.errors.length) secErr = r.errors.join(' '); pullLinks(start, !r.errors.length); drawCal(); drawDay(); drawSec();
  }).catch(e => { secErr = e.message; drawSec(); }).finally(() => { syncing = null; });
}

/* Secretario: correo y resumen de la mañana */
const URGE = /\b(facturas?|vence|vencimiento|pagos?|pagar|recordatorio|confirma|respuesta|responde|responder|urgente|plazo|fecha limite|citas?|reserva|renovar|renovacion|firmar?|pendientes?|accion necesaria|action required|due|invoice|reminder)\b/;
const ADS = /\b(felicidades|felicitaciones|enhorabuena|ganaste|has ganado|premio|sorteo|ofertas?|descuentos?|rebajas|gratis|promocion|newsletter|boletin|suscri\w*|confirma tu (cuenta|correo|email|suscripcion)|verifica tu)\b/;
let lastMail = 0, reading = false;
async function secretary(force) {
  if (reading) return; reading = true; secErr = ''; $('refresh').disabled = true;
  try {
    await sync(true);
    const h = new Date(), morning = hm(h.getHours() * 60 + h.getMinutes()) >= S.sec.hour && S.sec.brief?.d !== now, topics = S.sec.topics.split('\n').map(t => t.trim()).filter(Boolean);
    let mails = [];
    if (accounts.length && (force || morning || Date.now() - lastMail > 18e5)) { lastMail = Date.now(); const r = await api.mails('in:inbox newer_than:3d -category:promotions -category:social', 20); mails = r.mails; if (r.errors.length) secErr = r.errors.join(' '); }
    const seen = new Set(S.sec.seen), news = mails.filter(m => !seen.has(m.id)), ai = main() !== 'no' && (morning || force), can = S.sec.read;
    const byRule = () => { const old = new Set(S.sec.vis || []); for (const m of mails) if (!old.has(m.id) && URGE.test(norm(m.asunto)) && !ADS.test(norm(m.asunto))) suggest({ x: m.asunto.slice(0, 160), d: '', h: '', why: m.de.replace(/<.*/, '').trim(), c: m.id }); S.sec.vis = [...old, ...mails.map(m => m.id)].slice(-600); };
    let r = null; if (ai) try {
      r = await api.brief(main(), { hoy: now, persona: S.me.name, temas_pedidos: topics, correos: can ? mails : [], ya_apuntado: S.tasks.filter(t => t.d >= now).slice(0, 80).map(t => t.x), agenda_hoy: [...on(now).map(t => [t.h, t.x]), ...evOn(now).map(e => [e.h, e.x])], objetivos_hoy: goalsOf('day').map(g => g[0]), objetivos_mes: goalsOf('month').filter(g => !g[1]).map(g => g[0]), metas: S.goals.filter(g => !finished(g)).map(g => ({ nombre: g.n, proximo_paso: nextOf(g)?.x || '', fecha_limite: g.f || '' })) });
    } catch (e) { secErr = `${e.message} Te dejo un resumen sencillo.`; }
    if (r) {
      for (const t of can ? r.tareas : []) { const m = news.find(m => m.id === t.correo); if (m && typeof t.titulo === 'string' && t.titulo.trim()) suggest({ x: t.titulo.trim().slice(0, 160), d: isDate(t.fecha || '') ? t.fecha : '', h: isHour(t.hora || '') ? t.hora : '', why: String(t.motivo || m.de).slice(0, 160), c: m.id }, true); }
      if (can) S.sec.seen = [...S.sec.seen, ...news.map(m => m.id)].slice(-600); else byRule();
      { const t = r.resumen.trim() || summary(); S.sec.brief = { d: now, t }; if (morning) speak(t); }
    } else {
      byRule();
      if (morning || force) { const hit = topics.map(t => [t, mails.filter(m => norm(m.de + m.asunto + m.texto).includes(norm(t)))]); S.sec.brief = { d: now, t: summary() + (accounts.length && topics.length ? '\n\n' + hit.map(([t, l]) => `${t}: ${l.length ? l.slice(0, 4).map(m => m.asunto).join('; ') : 'nada nuevo'}`).join('\n') : '') }; }
    }
  } catch (e) { secErr = e.message; } finally { reading = false; $('refresh').disabled = false; save(true); drawSec(); drawDay(); drawCal(); }
}
function suggest(s, sure) { if (S.sec.sug.some(o => o.x === s.x || (s.c && o.c === s.c && !sure)) || S.tasks.some(t => s.c && t.cor === s.c) || S.tasks.some(t => t.x === s.x && t.d >= now)) return; if (sure) S.sec.sug = S.sec.sug.filter(o => o.c !== s.c || o.ia); if (sure && S.me.auto === 'todo') { const a = snapshot(); addTask(s.x, s.d && s.d >= now ? s.d : now, s.h, 0, '', 'correo', { cor: s.c }); record(`Del correo: ${s.x}`, a); return; } // solo lo que ha leído la IA; lo demás espera tu visto bueno
  if (sure) s.ia = true; S.sec.sug = [...S.sec.sug, { id: uid(), ...s }].slice(-30); }
function drawSec() {
  drawReg(); drawMando();
  $('brief').textContent = S.sec.brief ? (S.sec.brief.d === now ? '' : `Resumen del ${fmt(date(S.sec.brief.d), { day: 'numeric', month: 'long' })}\n`) + S.sec.brief.t : 'Cada mañana te dejo aquí un resumen de tu día.';
  $('sug').innerHTML = S.sec.sug.map(s => `<li><p>${esc(s.x)}<small>${esc([s.d && nice(s.d), s.h, s.why].filter(Boolean).join(' · '))}</small></p><button class="soft" data-sy="${s.id}">Añadir</button><button class="x" data-sn="${s.id}" aria-label="Descartar">×</button></li>`).join('');
  $('secnote').innerHTML = secErr ? `<span class="err">${esc(secErr)}</span>` : !accounts.length ? 'Conecta tus cuentas de Gmail en Ajustes y buscaré tareas en tus correos.' : main() !== 'no' && !S.sec.read ? 'La IA no lee tu correo. Puedes permitirlo en Ajustes, Secretario.' : '';
}
const speak = (t, b) => { openBot(); say(t, b); };
function remind() { // recordatorios dentro de la aplicación, no de Windows ni de Mac
  moments();
  const n = new Date(), m = n.getHours() * 60 + n.getMinutes();
  for (const [id, h, x] of [...on(now).filter(t => !t.done.includes(now)).map(t => [t.id, t.h, t.x]), ...evOn(now).map(e => [e.id, e.h, e.x])]) { const k = id + now + h, l = h ? mins(h) - m : -1; if (l >= 0 && l <= 10 && !told.has(k)) { told.add(k); speak(l ? `En ${l} min: ${x}.` : `Ahora toca: ${x}.`); } }
}

/* Ajustes */
function openSettings() { drawPane(); if (!$('set').open) $('set').showModal(); }
let more = false; $('pane').addEventListener('toggle', e => { if (e.target.classList.contains('more')) more = e.target.open; }, true);
const link = (k, t) => `<button type="button" class="txt" data-open="${k}">${t}</button>`;
function drawPane() {
  $('tabs').innerHTML = [['aspecto', 'Aspecto'], ['ia', 'IA'], ['google', 'Google'], ['sec', 'Secretario'], ['movil', 'iPhone'], ['datos', 'Mis datos']].map(([k, t]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${t}</button>`).join('');
  const err = paneMsg ? `<p class="err" role="alert">${esc(paneMsg)}</p>` : '';
  const ai = (p, t, how) => { const c = conf.ai[p]; return `<h3>${t}</h3>` + (c ? `<div class="two"><label>Modelo<select data-model="${p}">${c.models.map(m => `<option ${m === c.model ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label><button class="soft" data-aidel="${p}" style="align-self:end">Desconectar</button></div>` : how); };
  const keyf = (p, k) => `<form data-key="${p}"><input type="password" id="k-${p}" aria-label="Clave API" placeholder="Pega aquí tu clave API" autocomplete="off" style="flex:1 1 200px;width:auto"><button class="go">Conectar</button></form><p class="note">${link(k, 'Crear mi clave')}</p>`;
  const acc = (p, t, how, note) => { const c = conf.ai[p], f = conf.cuentas?.[p] || {}; return `<h3>${t}</h3>` + (c ? `<p class="okk">Conectado con tu cuenta.</p><div class="two">${p === 'cuenta' ? `<label>Modelo<select data-model="cuenta">${[['', 'El de mi plan'], ['opus', 'Opus, el que más piensa'], ['sonnet', 'Sonnet, equilibrado'], ['haiku', 'Haiku, el más rápido']].map(([k, n]) => `<option value="${k}" ${k === c.model ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}<button class="soft" data-aidel="${p}" style="align-self:end">Dejar de usarla</button></div>` : f.on ? `<p>He encontrado tu cuenta en este ordenador.</p><button class="go" data-ause="${p}">Usar mi cuenta</button>` : how) + `<p class="note">${note}</p>`; };
  $('pane').innerHTML = err + ({
    aspecto: () => `<label>Nombre del panel<input type="text" id="nm" maxlength="30" value="${esc(S.name)}"></label>${skinsHtml()}${colorsHtml()}<div class="row" style="margin:0"><button class="soft" id="addbg">Poner mi foto de fondo</button>${S.bg ? '<button class="soft" id="rmbg">Quitar foto</button>' : ''}<button class="soft" id="again">Rehacer las preguntas de inicio</button></div>`,
    ia: () => `<p>Volta piensa con tu propia cuenta, sin clave API y sin pagar aparte. Gasta del límite de tu plan.</p>${acc('cuenta', 'Claude', `<button class="go" data-alogin="cuenta">${conf.cuentas?.cuenta.found ? 'Entrar con mi cuenta de Claude' : 'Instalar Claude Code y entrar'}</button>`, 'Con Claude, Volta hace cambios y toma la iniciativa. Hace falta un plan de Claude que incluya Claude Code.')}${acc('codex', 'ChatGPT', conf.cuentas?.codex.found ? '<button class="go" data-alogin="codex">Entrar con mi cuenta de ChatGPT</button>' : `<p>Primero instala Codex, el programa oficial de ChatGPT. ${link('codex', 'Ver cómo')}</p><button class="soft" data-acheck>Ya lo tengo</button>`, 'ChatGPT puede hacer lo mismo que Claude: mirar tu agenda, cambiarla y tomar la iniciativa. Hace falta un plan que incluya Codex. Si eliges «Los dos», actúa Claude y ChatGPT da una segunda opinión.')}<details class="more" ${more ? 'open' : ''}><summary>Otras formas de conectar</summary><p>Con clave API, que se paga aparte según el uso:</p>${ai('claude', 'Claude con clave', keyf('claude', 'claveClaude'))}${ai('openai', 'ChatGPT con clave', keyf('openai', 'claveOpenai'))}${ai('local', 'IA local gratis (Ollama)', `<p class="note">Instala Ollama, descarga un modelo que admita herramientas y pulsa Conectar. Necesita un ordenador potente. ${link('ollama', 'Descargar Ollama')}</p><button class="soft" data-ailocal>Conectar</button>`)}</details>`,
    google: () => conf.google.client ? `<ul>${accounts.map(a => `<li><span class="dot" style="--c:${evColor({ a })}"></span><label>${esc(a)}</label><button class="soft" data-gdel="${esc(a)}">Desconectar</button></li>`).join('') || '<li class="no">Todavía no hay cuentas.</li>'}</ul><button class="go" id="gadd">Conectar una cuenta de Google</button><p class="note">Se abre tu navegador. Google avisará de que la app no está verificada: es la tuya. Pulsa «Configuración avanzada» y continúa. Marca las dos casillas.</p><button class="soft" id="gfile">Cambiar el archivo de permiso</button>` : `<p>Google pide que cada app tenga su permiso. Se hace una sola vez, es gratis y luego conectas todas las cuentas que quieras.</p><ol><li>${link('gProyecto', 'Crea un proyecto')} y llámalo Agenda 2027.</li><li>Activa ${link('gGmail', 'Gmail API')} y ${link('gCalendar', 'Google Calendar API')}.</li><li>Rellena la ${link('gPermiso', 'pantalla de permiso')} con tipo «Externo».</li><li>En ${link('gPublicar', 'Público')}, pulsa «Publicar aplicación». Si no, el permiso caduca cada 7 días.</li><li>${link('gCliente', 'Crea un cliente')} de tipo «App de escritorio» y descarga el JSON.</li></ol><button class="go" id="gfile">Elegir el archivo JSON</button>`,
    sec: () => `<label>Cómo te llamas<input type="text" id="s-name" maxlength="30" value="${esc(S.me.name)}"></label><div class="two"><label>Mi día empieza<input type="time" id="s-from" value="${S.me.from}"></label><label>Mi día termina<input type="time" id="s-to" value="${S.me.to}"></label></div><label>Resumen de la mañana a partir de las<input type="time" id="s-hour" value="${S.sec.hour}"></label><label>Temas que quiero en el resumen, uno por línea<textarea id="s-topics" rows="3" placeholder="Pagos de Amazon&#10;Facturas">${esc(S.sec.topics)}</textarea></label><label>Autonomía de Volta<select id="s-auto">${[['poco', 'Me pregunta antes de cada cambio'], ['medio', 'Cambia mi agenda y pregunta antes de tocar Google'], ['todo', 'Lo hace todo y me avisa']].map(([k, t]) => `<option value="${k}" ${k === S.me.auto ? 'selected' : ''}>${t}</option>`).join('')}</select></label><h3>Cuándo toma la iniciativa</h3>${[['m', 'Por la mañana: resumen, y hasta tres cambios para ordenar el día. Usa la IA.'], ['c', 'Al acabar el día: qué has hecho y qué pasa a mañana.'], ['s', 'El domingo por la tarde: revisión de la semana y tres objetivos nuevos.'], ['a', 'Al empezar cada mes: cómo fue el anterior y qué toca en tu plan del año.'], ['g', 'Seguimiento de metas: como mucho una pregunta al día, si una meta se para.']].map(([k, t]) => `<label class="chk"><input type="checkbox" id="s-mom-${k}" ${S.me.mom[k] ? 'checked' : ''}><span>${t}</span></label>`).join('')}<label class="chk"><input type="checkbox" id="s-read" ${S.sec.read ? 'checked' : ''}><span>Permitir que la IA lea mis correos. El texto de los correos se envía a la IA que hayas elegido. Volta no puede enviar ni borrar correos.</span></label><h3>Lo que Volta sabe de mí</h3><ul>${S.me.sabe.map((x, i) => `<li><label>${esc(x)}</label><button class="x" data-sabe="${i}" aria-label="Olvidar">×</button></li>`).join('') || '<li class="no">Todavía nada. Irá aprendiendo de lo que le cuentes.</li>'}</ul>${S.me.historia.length ? `<details><summary>Mis respuestas de la entrevista</summary><ul>${S.me.historia.map((h, i) => `<li><label><small>${esc(h.p)}</small><br>${esc(h.r)}</label><button class="x" data-hist="${i}" aria-label="Olvidar">×</button></li>`).join('')}</ul></details>` : ''}<p class="note">El secretario trabaja mientras la aplicación está abierta.</p>`,
    movil: movilPane, datos: dataPane
  })[tab]();
}
async function useAccount(p) { await api.aiUse(p); if (who() === 'no') S.ai = p; save(); await refreshConf(); }
function waitLogin(p) { // espera a que la persona termine en el navegador
  clearInterval(poll); let n = 0; poll = setInterval(async () => { if (++n > 100) return clearInterval(poll); const c = await api.aiCheck().catch(() => null); if (!c?.[p].on || !poll) return; clearInterval(poll); poll = null; await useAccount(p); paneMsg = ''; if ($('set').open) drawPane(); say(`Tu cuenta de ${AIS[p]} ya está conectada.`); }, 4000);
}
async function refreshConf() { conf = await api.cfg(); accounts = conf.google.accounts; drawWho(); if ($('set').open) drawPane(); if ($('o-ia')) drawOnb(); drawDay(); drawSec(); }
async function doing(b, fn) { const t = b.textContent; b.disabled = true; b.textContent = 'Un momento…'; paneMsg = ''; try { await fn(); } catch (e) { paneMsg = e.message; } b.disabled = false; b.textContent = t; await refreshConf(); drawPane(); }
const useAI = p => { if (who() === 'no') { S.ai = p; save(); } };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.id === 'settings') { paneMsg = ''; openSettings(); } else if (b.id === 'setclose') $('set').close(); else if (b.id === 'botclose') openBot(false); else if (b.id === 'refresh') secretary(true);
  else if (d.tab) { tab = d.tab; paneMsg = ''; if (tab === 'datos') loadCopies(); drawPane(); document.querySelector(`[data-tab=${tab}]`).focus(); }
  else if (d.who) { S.ai = d.who; save(); drawWho(); } else if (d.say) talk(d.say);
  else if (d.sy || d.sn) { const k = acepta(d.sy || d.sn, !!d.sy); if (k) goTo(k); }
  else if (d.alogin) doing(b, async () => { await api.aiLogin(d.alogin); waitLogin(d.alogin); throw new Error('Se ha abierto una ventana. Entra en tu cuenta y vuelve aquí: se conecta sola.'); });
  else if (d.ause) doing(b, () => useAccount(d.ause)); else if (d.acheck !== undefined) doing(b, () => api.aiCheck());
  else if (d.hist) { S.me.historia.splice(+d.hist, 1); save(); drawPane(); }
  else if (d.sabe) { S.me.sabe.splice(+d.sabe, 1); save(); drawPane(); }
  else if (d.ailocal !== undefined) doing(b, async () => { await api.aiConnect('local', ''); useAI('local'); });
  else if (d.aidel) doing(b, () => api.aiRemove(d.aidel)); else if (b.id === 'gfile') doing(b, () => api.gClient());
  else if (b.id === 'gadd') doing(b, async () => { await api.gAdd(); conf = await api.cfg(); accounts = conf.google.accounts; secretary(true); });
  else if (d.gdel) doing(b, async () => { await api.gRemove(d.gdel); events = events.filter(v => v.a !== d.gdel); drawCal(); });
  else if (b.id === 'again') { $('set').close(); if (!S.goals.length) return startOnb(); openBot(); say(`Ya tienes ${S.goals.length} ${S.goals.length === 1 ? 'meta' : 'metas'}, con su progreso. ¿Qué hago con ellas?`, [['Conservarlas y añadir nuevas', () => startOnb('mas')], ['Empezar de cero', async () => { try { await api.copy('antes-de-rehacer'); startOnb(); } catch (x) { say('No he podido hacer la copia de seguridad, así que no toco nada. ' + x.message); } }], ['Cancelar', () => { }]]); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'cf') { const t = $('ct').value; if (busy) return void (t.trim() && say('Sigo con lo anterior. ¿Lo dejo?', [['Parar', halt], ['Esperar', () => { }]])); $('ct').value = ''; talk(t); }
  else if (e.target.dataset.key) { const p = e.target.dataset.key, k = $('k-' + p).value; if (k.trim()) doing(e.target.querySelector('button'), async () => { await api.aiConnect(p, k); useAI(p); }); }
});
document.addEventListener('change', e => {
  const el = e.target, v = el.value;
  if (el.dataset.model) api.aiModel(el.dataset.model, v).then(refreshConf);
  else if (el.id === 's-from' && v) S.me.from = v; else if (el.id === 's-to' && v) S.me.to = v; else if (el.id === 's-hour' && v) S.sec.hour = v; else if (el.id === 's-auto') S.me.auto = v; else if (el.id.startsWith('s-mom-')) S.me.mom[el.id.slice(-1)] = el.checked; else if (el.id === 's-read') S.sec.read = el.checked;
  if (el.id.startsWith('s-')) { save(); drawSec(); }
});
document.addEventListener('input', e => { if (e.target.id === 's-name') S.me.name = e.target.value.trim(); else if (e.target.id === 's-topics') S.sec.topics = e.target.value; else return; save(); });

function greet(first) {
  const h = new Date().getHours(), hi = `${h < 6 || h > 20 ? 'Buenas noches' : h < 14 ? 'Buenos días' : 'Buenas tardes'}${S.me.name ? ', ' + S.me.name : ''}.`;
  openBot(); if (first) say(`${hi} Soy Volta. Tu vision board ya está arriba a la izquierda, y tu plan del año, listo: cada meta tiene un objetivo cada mes. Recuerdo todo lo que me has contado y seré tu guía para cumplirlo paso a paso.\n\nPara empezar, te he dejado un objetivo para esta semana. Puedes escribirme cosas como «recuérdame llamar mañana a las 10».`, [['Ver mi plan del año', openYear], ...(accounts.length ? [] : [['Conectar Google', () => { tab = 'google'; openSettings(); }]])]);
  else say(hi + '\n\n' + summary(), lateButtons());
}
async function live() {
  await refreshConf(); newsOnce(); setInterval(remind, 3e4); setTimeout(() => { if (S.onb) moments(); }, 2e4);
  await api.aiCheck().catch(() => { }); await refreshConf(); if (S.onb && $('onb').hidden) { offerAccount(); offerYear(); } // primero la cuenta: sin ella, el resumen de la mañana saldría sin IA
  secretary().then(() => setTimeout(initiative, 6e4)); setInterval(() => secretary().then(initiative), 6e5);
  checkVersion(); setInterval(checkVersion, 864e5);
}
function offerYear() { // quien ya tenía metas de una versión anterior
  if (S.plan || !S.goals.length) return; S.plan = true; S.sec.mes = thisMonth(); S.goals.forEach(rulePlan); paint(); openBot(); say('Novedad: ahora cada meta tiene un plan del año, con un objetivo cada mes. Te he preparado un primer reparto.', [['Ver mi plan del año', openYear]]);
}
let offered = false;
function offerAccount() { // si ya usa Claude en este ordenador, basta con decir que sí
  if (offered || who() !== 'no' || S.noai) return; offered = true; const c = conf.cuentas.cuenta.on ? 'cuenta' : conf.cuentas.codex.on ? 'codex' : '', n = AIS[c];
  if (c) say(`He encontrado tu cuenta de ${n} en este ordenador. ¿La uso para pensar por mi cuenta? A ${n} se le envía lo que hablemos, tu agenda, tus metas, lo que recuerdo de ti y las posiciones de tu carta natal.`, [['Sí, úsala', async () => { try { await useAccount(c); say('Perfecto. Ya puedes hablarme con normalidad.'); } catch (e) { say(e.message); } }], ['No', () => { S.noai = true; save(); }]]);
  else say('Para pensar por mi cuenta necesito una IA. Puedes usar tu cuenta de Claude o de ChatGPT, sin clave ni pago aparte.', [['Conectar una IA', () => { tab = 'ia'; openSettings(); }], ['Más tarde', () => { S.noai = true; save(); }]]);
}
function newsOnce() { if (!S.nuevo) return; delete S.nuevo; save(true); openBot(); say('Tengo novedades: puedo cambiar los dibujos de tu vision board por fotos reales y calcular tu carta natal.', [...(S.goals.some(g => !g.p) ? [['Buscar fotos reales', () => fillPhotos()]] : []), ['Mi carta natal', () => openChart()]]); }
