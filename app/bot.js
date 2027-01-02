'use strict';
// Volta: el robot, el secretario (correo, citas, resumen) y los ajustes.
let conf = { ai: {}, google: { client: false, accounts: [], perdidas: [] }, correo: { microsoft: false, cuentas: [] } }, busy = false, tab = 'aspecto', paneMsg = '', syncing = null, secErr = '', told = new Set(), botAt = 'dock', free = null;
const AIS = { cuenta: 'Claude', codex: 'ChatGPT', claude: tr('Claude (clave)'), openai: tr('ChatGPT (clave)'), local: tr('IA local') };
const isC = () => conf.ai.cuenta ? 'cuenta' : 'claude', isG = () => conf.ai.codex ? 'codex' : 'openai'; let own = false, poll = null;
const WHO = () => [['no', tr('Sin IA')], ...Object.keys(AIS).filter(p => conf.ai[p]).map(p => [p, AIS[p]]), ...(conf.ai[isC()] && conf.ai[isG()] ? [['ambas', tr('Los dos')]] : [])];
const who = () => WHO().some(w => w[0] === S.ai) ? S.ai : S.relevo === 1 && S.ai && !/^(no|local)$/.test(S.ai) ? suplentes(S.ai)[0] || 'no' : 'no';
const main = () => who() === 'ambas' ? isC() : who();
/* El relevo: si la IA elegida no puede, sigue otra de las conectadas. Primero las que no cuestan; las claves de pago, solo con permiso. Quien elige la IA local no manda nada fuera, y eso se respeta. */
const suplentes = p => /^(no|local)$/.test(p) ? [] : ['cuenta', 'codex', 'local', 'claude', 'openai'].filter(q => q !== p && conf.ai[q] && (S.relevoPago || !/^(claude|openai)$/.test(q)));
const turno = () => S.relevo === 1 ? [main(), ...suplentes(main())] : [main()], descansa = p => { const r = conf.descansan?.[p]; return r && r.hasta > Date.now() ? r : null; };
const porque = (p, r) => r.por === 'limite' ? tr`${AIS[p]} ha llegado a su límite.` : r.por === 'sesion' ? tr`La sesión de ${AIS[p]} se ha cerrado.` : r.por === 'clave' ? tr`${AIS[p]} no acepta la clave. Revísala en Ajustes.` : r.por === 'modelo' ? tr`${AIS[p]} no encuentra el modelo elegido. Elige otro en Ajustes.` : tr`${AIS[p]} no responde ahora mismo.`;
const vuelve = r => { const d = new Date(r.hasta); return tr`Volveré a probar: ${(key(d) === key(new Date()) ? '' : fmt(d, { weekday: 'long' }) + ' ') + pad(d.getHours()) + ':' + pad(d.getMinutes())}`; };
const aAjustes = () => [tr('Abrir Ajustes'), () => { tab = 'ia'; openSettings(); }];
function ofreceRelevo(sigue, a = main()) { // se pregunta una vez, porque lo que se envía llega a otra empresa
  const b = suplentes(a)[0]; if (S.relevo === 0 || S.relevo === 1 || a === 'no' || !b) return false; S.relevo = null; save();
  say(tr`Tienes ${AIS[a]} y ${AIS[b]} conectados. Si una falla o llega a su límite, ¿sigo con la otra? Se le enviaría lo mismo que a la primera: lo que hablemos, tu agenda, tus metas y, si lo has permitido, tus correos.`, [[tr('Sí, cambia sola'), () => { S.relevo = 1; save(); sigue?.(); }], [tr('No'), () => { S.relevo = 0; save(); }]]); return true;
}
api.onAI(async ({ descansan, de, a }) => {
  conf.descansan = descansan;
  if (a) { const r = descansan[de], t = [porque(de, r), tr`Sigo con ${AIS[a]}.`, r.por === 'limite' ? vuelve(r) : ''].filter(Boolean).join(' '); if (busy && !own) say(t, r.por === 'sesion' ? [aAjustes()] : []); else if ($('toast').hidden) message(t); }
  conf = await api.cfg(); drawWho(); if ($('set').open && tab === 'ia' && !document.activeElement?.matches('#pane input')) drawPane();
});
const norm = s => { const x = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase(); return /^(fa|ur)$/.test(IDIOMA.cod) ? x.replace(/ي/g, 'ی').replace(/ك/g, 'ک') : x; }; // en persa y urdu, muchos teclados escriben la ye y la kaf árabes
const isDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && key(date(d)) === d, isHour = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
const mins = h => +h.slice(0, 2) * 60 + +h.slice(3), hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const nice = k => k === now ? tr('hoy') : bajaFecha(fmt(date(k), LONG));

/* Robot */
function place() {
  const b = $('bot'), open = b.classList.contains('open'), W = innerWidth, H = innerHeight, r = b.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight;
  const dock=$('sideAV').getBoundingClientRect();
  const [x, y] = open ? [(W - w) / 2, Math.max(8, (H - h) / 2)] : free ? [Math.min(W - w, Math.max(0, free[0])), Math.min(H - h, Math.max(0, free[1]))] : dock.width>160 ? [IDIOMA.rtl?dock.left+6:dock.right-w-6,dock.top+2] : [IDIOMA.rtl ? 22 : W - w - 22, H - h - 14];
  b.style.transform = `translate(${x}px,${y}px)`;
}
let asks = [];
function openBot(o = true) { if (!o) { asks.forEach(f => f(false)); asks = []; if (vozEn?.startsWith('volta')) callaVoz(); } $('bubble').hidden = !o; $('bot').classList.toggle('open', o); $('robot').setAttribute('aria-label', o ? tr('Cerrar a Volta') : tr('Abrir a Volta, tu asistente')); if (o) drawWho(); mideChat(); if (o) { $('robot').classList.add('hello'); setTimeout(() => $('robot').classList.remove('hello'), 2600); $('log').scrollTop = 1e6; } }
/* El tamaño del chat: se estira por cualquier borde o esquina, o con su botón, y se recuerda */
const CHAT = [720, 760], flechas = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`, AMPLIAR = flechas('M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7'), REDUCIR = flechas('M19 11h-6V5M13 11l7-7M5 13h6v6M11 13l-7 7');
const cabeChat = () => [Math.round(innerWidth * .94), innerHeight - 24], esGrande = () => { const b = $('bubble'), [w, h] = cabeChat(); return b.offsetWidth >= Math.min(w, 1100) - 4 && b.offsetHeight >= h - 4; };
function mideChat() {
  if ($('bubble').hidden) return place(); const [w, h] = S?.chat || CHAT, b = $('bubble').style; b.setProperty('--cw', w + 'px'); b.setProperty('--ch', h + 'px');
  const g = esGrande(), t = g ? tr('Reducir el chat') : tr('Ampliar el chat'); $('botsize').innerHTML = g ? REDUCIR : AMPLIAR; $('botsize').title = t; $('botsize').setAttribute('aria-label', t); const [mw, mh] = cabeChat(); $('botsize').hidden = g && CHAT[0] >= Math.min(mw, 1100) - 4 && CHAT[1] >= mh - 4; /* en una ventana pequeña ya sale tan grande como puede */ place();
}
const borde = e => { // por dónde se ha cogido: -1, 0 o 1 en cada sentido; en las esquinas, los dos
  const r = $('bubble').getBoundingClientRect(), lado = m => [[e.clientX - r.left, r.right - e.clientX], [e.clientY - r.top, r.bottom - e.clientY]].map(([a, b]) => a < m ? -1 : b < m ? 1 : 0), l = lado(28);
  return e.target.closest('button,input') ? [0, 0] : l[0] && l[1] ? l : lado(10);
};
let tira = null;
$('bubble').addEventListener('pointerdown', e => { const [x, y] = borde(e), b = $('bubble'); if (e.button || !x && !y) return; e.preventDefault(); tira = { x, y, a: e.clientX, b: e.clientY, w: b.offsetWidth, h: b.offsetHeight }; b.setPointerCapture(e.pointerId); $('bot').classList.add('drag'); });
$('bubble').addEventListener('pointermove', e => {
  if (!tira) { const [x, y] = borde(e); $('bubble').style.cursor = x && y ? x === y ? 'nwse-resize' : 'nesw-resize' : x ? 'ew-resize' : y ? 'ns-resize' : ''; return; }
  const [w, h] = cabeChat(), [cw, ch] = S.chat || CHAT, mide = (v, min, max) => Math.round(Math.min(max, Math.max(min, v))); // está centrado: crece igual por los dos lados, y así el borde sigue al ratón
  S.chat = [tira.x ? mide(tira.w + 2 * tira.x * (e.clientX - tira.a), 340, w) : cw, tira.y ? mide(tira.h + 2 * tira.y * (e.clientY - tira.b), 320, h) : ch]; mideChat();
});
for (const t of ['pointerup', 'pointercancel']) $('bubble').addEventListener(t, () => { if (!tira) return; tira = null; $('bot').classList.remove('drag'); save(true); });
$('botsize').onclick = () => { if (esGrande()) delete S.chat; else S.chat = [1100, 9999]; mideChat(); save(true); $('log').scrollTop = 1e6; };
let down = null;
$('robot').innerHTML = ROBOT;
$('robot').addEventListener('pointerdown', e => { const r = $('bot').getBoundingClientRect(); down = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, moved: false }; $('robot').setPointerCapture(e.pointerId); });
$('robot').addEventListener('pointermove', e => { if (!down || $('bot').classList.contains('open')) return; const x = e.clientX - down.x, y = e.clientY - down.y; if (!down.moved && Math.hypot(x, y) < 6) return; down.moved = true; $('bot').classList.add('drag'); free = [down.l + x, down.t + y]; place(); });
$('robot').addEventListener('pointerup', () => { $('bot').classList.remove('drag'); if (down?.moved) $('robot').dataset.skip = '1'; down = null; });
$('robot').addEventListener('click', () => { if ($('robot').dataset.skip) return delete $('robot').dataset.skip; const o = $('bubble').hidden; openBot(o); if (o) $('ct').focus(); });
addEventListener('resize', mideChat);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('bubble').hidden && !document.querySelector('dialog[open]')) openBot(false); });

let nVoz = 0;
function say(text, buttons = [], from = '', voz = true) { // «voz»: con el altavoz para escucharlo
  const d = document.createElement('div'); d.className = 'msg'; if (from) { const s = document.createElement('small'); s.textContent = from; d.append(s); } d.append(text);
  if (buttons.length) { const r = document.createElement('div'); r.className = 'row'; for (const [t, fn] of buttons) { const b = document.createElement('button'); b.className = 'soft'; b.textContent = t; b.onclick = async () => { r.remove(); await fn(); }; r.append(b); } d.append(r); }
  if (voz) { const s = document.createElement('span'), b = document.createElement('button'); s.className = 'msPie'; b.className = 'msVoz'; b.dataset.voz = 'volta' + ++nVoz; b.onclick = () => leeEnAlto(b.dataset.voz, text, true); s.append(b); d.append(s); }
  $('log').append(d); pintaVoces(); while ($('log').children.length > 120) $('log').firstChild.remove(); $('log').scrollTop = 1e6; return d;
}
const me = t => say(t, [], '', false).classList.add('me');
const ask = q => new Promise(r => { openBot(); const end = v => { asks = asks.filter(f => f !== end); r(v); if (d.isConnected) d.querySelector('.row')?.remove(); }, d = say(q, [[tr('Sí, hazlo'), () => end(true)], [tr('No'), () => end(false)]]); asks.push(end); }); // cerrar a Volta es decir que no
let cancelled = false;
const halt = () => { cancelled = true; asks.forEach(f => f(false)); asks = []; return api.aiStop(); };
const RAPIDAS = [tr('Resumen de hoy'), tr('Organiza mi día'), tr('¿Qué tengo pendiente?')];
function drawWho() {
  $('who').innerHTML = WHO().map(([k, t]) => `<button data-who="${k}" aria-pressed="${k === who()}">${t}</button>`).join('');
  $('who').hidden = WHO().length < 2;
  $('quick').innerHTML = RAPIDAS.map(t => `<button class="soft" data-say="${t}">${t}</button>`).join('');
}

/* Órdenes sin IA */
function parseWhen(text) { // saca fecha y hora de una frase y devuelve el resto
  let t = ' ' + text + ' ', d = null, h = ''; const base = date(now), add = n => { const x = new Date(base); x.setDate(x.getDate() + n); return key(x); };
  const cut = (re, fn) => { const m = re.exec(norm(t)); if (!m || norm(t).length !== t.length) return false; const r = fn(m); if (r === false) return false; t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return true; };
  t = t.normalize('NFC');
  t = cifras(t); const H = HABLA, dia = (n, mo, año) => { n = +n; mo = +mo; let y = +año || base.getFullYear(), x = new Date(y, mo, n); if (x.getMonth() !== mo) return false; if (!año && key(x) < now) x = new Date(y + 1, mo, n); d = key(x); };
  cut(H.hora[0], m => { let [a, b, suelta] = H.hora[1](m); if (suelta && a >= 1 && a <= 6) a += 12; /* «a las 2» suele ser por la tarde */ if (a > 23 || b > 59) return false; h = pad(a) + ':' + pad(b); });
  cut(H.pasado, () => { d = add(2); }) || cut(H.manana, () => { d = add(1); }) || cut(H.hoy, () => { d = now; })
  || H.fechas.some(([re, fn]) => cut(re, m => dia(...fn(m)))) || cut(/\b(?:el )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/, m => /^(zh|zh-TW|ja|ko)$/.test(IDIOMA.cod) ? dia(m[2], m[1] - 1, m[3]) : dia(m[1], m[2] - 1, m[3]))
  || cut(H.semana[0], m => { d = add((H.semana[1](m) - base.getDay() + 7) % 7 || 7); });
  const x = t.replace(/\s+/g, ' ').replace(/^[\s,.:;、,。،।۔]+|[\s,.:;、,。،।۔]+$/g, '').replace(H.quita, '');
  return { d, h, x: (H.limpia || []).reduce((x, [re, por]) => x.replace(re, por), x) }; // «aramayı» se apunta «aramak»
}
function addTask(x, d, h = '', c = 0, r = '', from, link) { const t = { id: uid(), x: x.slice(0, 160), d, h, c, r, done: [], skip: [], ...(from && { from }), ...link }; S.tasks.push(t); return t; }
const overdue = () => S.tasks.filter(t => !t.r && t.d < now && !t.done.length);
const paint = () => { save(); drawBoard(); drawGoals(); drawCal(); drawDay(); drawSec(); };
function summary() {
  const t = on(now).filter(t => !t.done.includes(now)), e = evOn(now), g = goalsOf('day').filter(g => !g[1]), o = overdue(), l = [];
  const all = [...t.map(t => [t.h, t.x]), ...e.map(e => [e.h, e.x])].sort((a, b) => (a[0] || '99') < (b[0] || '99') ? -1 : 1);
  l.push(all.length ? tr`Hoy tienes:\n${all.map(([h, x]) => `${h || tr('Sin hora')}: ${x}`).join('\n')}` : tr('Hoy no tienes nada en la agenda.'));
  if (all.length > 7) l.push(tr`Son ${all.length} cosas para un solo día. Elige tres y mueve el resto.`);
  if (g.length) l.push(tr`Objetivos por cumplir: ${g.map(g => g[0]).join(IDIOMA.coma)}.`);
  if (o.length) l.push(`${o.length === 1 ? tr('Se quedó atrasada 1 tarea') : tr`Se quedaron atrasadas ${o.length} tareas`}: ${o.slice(0, 5).map(t => t.x).join(IDIOMA.coma)}.`);
  if (S.sec.sug.length) l.push(tr`En el correo he visto ${S.sec.sug.length === 1 ? tr('1 cosa pendiente') : tr`${S.sec.sug.length} cosas pendientes`}.`);
  return l.join('\n\n');
}
const lateButtons = () => overdue().length ? [[tr('Pasar lo atrasado a hoy'), () => { aHoy(overdue()); paint(); say(tr('Hecho, ya está en el día de hoy.')); }]] : [];
function planDay() {
  const dayKey = now, end = mins(S.me.to), tasks = on(now);
  const items = [
    ...tasks.filter(t => !t.h && !t.done.includes(now)).map(t => ({ t, x: t.x, len: taskMinutes(t) })),
    ...goalsOf('day').filter(g => !g[1] && !tasks.some(t => t.x === g[0])).map(g => ({ g, x: g[0], len: 45 }))
  ];
  if (!items.length) return say(tr('No hay nada sin hora para colocar. Añade tareas u objetivos de hoy y los reparto.'));
  const from = Math.max(mins(S.me.from), Math.ceil(mins(clock()) / 15) * 15);
  const gaps = dayGaps(from, end, busyIntervals(now, from, end));
  const plan = [];
  for (const i of items) {
    const gap = gaps.find(([a,b]) => a + i.len <= b);
    if (!gap) continue;
    plan.push({ ...i, at: gap[0] });
    gap[0] += i.len + 15;
  }
  if (!plan.length) return say(tr`Ya no queda hueco suficiente para estas tareas antes de las ${S.me.to}. ¿Lo miramos mañana?`);
  plan.sort((a,b) => a.at - b.at);
  const left = items.length - plan.length;
  const proposal = tr`Te propongo este orden:\n${plan.map(i => hm(i.at) + ': ' + i.x).join('\n')}${left ? tr`\n\nSin colocar por falta de hueco · ${left}` : ''}`;
  say(proposal, [[tr('Ponerlo en la agenda'), () => {
    const current = on(now), used = busyIntervals(now, 0, 1440);
    if (dayKey !== now || plan.some(({ t, g, x, at, len }) =>
      at < Math.max(mins(clock()), mins(S.me.from)) || at + len > mins(S.me.to) ||
      used.some(([a,b]) => a < at + len && b > at) ||
      (t ? !current.includes(t) || t.h || t.done.includes(now) || t.x !== x || taskMinutes(t) !== len
         : !goalsOf('day').includes(g) || g[1] || g[0] !== x || current.some(t => t.x === x))
    )) return say(tr('La agenda o la hora han cambiado. Pídeme un nuevo plan para revisar los huecos.'));
    for (const { t, x, at, len } of plan) {
      if (!t) addTask(x, now, hm(at));
      else if (t.r) {
        t.skip.push(now);
        addTask(x, now, hm(at), t.c, '', '', { duration: len, energy: t.energy || 'normal', m: t.m, p: t.p });
      } else t.h = hm(at);
    }
    paint(); goTo(now);
    say(left ? tr`He colocado lo que cabía. Quedan sin colocar ${left}.` : tr('Listo, tu día ya está organizado.'));
  }], [tr('Dejarlo así'), () => {}]]);
}
function local(text) {
  const t = norm(text), H = HABLA, rapida = RAPIDAS.indexOf(text), o = H.objetivo.exec(t), m = H.orden.exec(t), fin = !m && H.fin?.exec(t);
  if (rapida < 0 && (m || fin || (o && (!H.objetivoPide || H.objetivoPide.test(o[0]))) || H.esObjetivo.test(t))) ; else if (H.semanal.test(t)) return openReview(); else if (H.cierre.test(t)) return closeDay(true);
  else if (rapida === 0 || H.resumen.test(t)) return say(summary(), lateButtons());
  else if (H.mando.test(t)) return abreMando();
  else if (H.anual.test(t)) { Ruta.visit('goals'); $('yearPlan').scrollIntoView(); return; }
  else if (rapida === 1 || H.organiza.test(t)) return enMovil ? planDay() : abreDia(); // el teléfono no puede abrir una pantalla del ordenador
  else if (rapida === 2 || H.pendiente.test(t)) { const o = overdue(), g = PER.flatMap(([p, n]) => goalsOf(p).filter(g => !g[1]).map(g => `${n}: ${g[0]}`)); return say([o.length ? tr`Atrasado:\n${o.map(t => t.x).join('\n')}` : tr('No tienes tareas atrasadas.'), g.length ? tr`Objetivos abiertos:\n${g.join('\n')}` : ''].filter(Boolean).join('\n\n'), lateButtons()); }
  if (o && (!H.objetivoPide || H.objetivoPide.test(o[0]))) { const p = H.periodo[o[1]], x = text.slice(o[0].length).trim(); (S[p][perKey(p)] ||= []).push([x, 0]); per = p; paint(); return say(tr`Objetivo añadido: ${x}.`); }
  if (m || fin) { const w = parseWhen(m ? text.normalize('NFC').slice(m[0].length) : text.normalize('NFC').slice(0, fin.index)); if (!w.x) return say(tr('¿Qué quieres que apunte?')); const k = w.d || now; const s = addTask(w.x[0].toLocaleUpperCase(IDIOMA.loc) + w.x.slice(1), k, w.h); paint(); goTo(k); return say(tr`Apuntado para ${nice(k)}${w.h ? tr` a las ${w.h}` : ''}: ${s.x}.`, [[tr('Quitar'), () => { S.tasks = S.tasks.filter(t => t.id !== s.id); paint(); say(tr('Quitado.')); }]]); }
  say(tr('Sin una IA conectada entiendo órdenes sencillas:\n«Recuérdame llamar al banco mañana a las 10»\n«Objetivo de la semana: entrenar tres veces»\n«Resumen de hoy» u «Organiza mi día»\n\nPara hablar con normalidad, conecta ChatGPT o Claude.'), [[tr('Conectar una IA'), () => { tab = 'ia'; openSettings(); }]]);
}

/* Conversación con IA */
function person() { // lo que Volta sabe de la persona, para hablarle a su medida
  const y = S.me.yo, l = [y.rinde && `Rinde mejor por la ${y.rinde}`, y.fuerza && `Le da fuerzas: ${y.fuerza}`, y.freno && `Le suele frenar: ${y.freno}`, S.me.carta && S.me.cartaIA && `Carta natal: ${chartText(S.me.carta)}`, S.me.sabe.length && `Lo que sabes de ella: ${S.me.sabe.join('; ')}`].filter(Boolean);
  return l.length ? ' ' + l.join('. ') + '.' : '';
}
const AUTON = { poco: 'pide permiso para cada cambio', medio: 'cambia la agenda sin preguntar, pero pide permiso para tocar Google', todo: 'decide y actúa por tu cuenta, y cuenta después lo que has hecho' };
let dirty = false; // en esta conversación se ha leído correo: desde ahí, cada cambio pide permiso, aunque la autonomía sea total
const cleanTalk = async () => { if (dirty) try { await api.aiNew(); dirty = false; } catch { } }; // si no se puede empezar de cero, se sigue preguntando
async function talk(text, alone, hecho) { // hecho: la misma petición otra vez, con lo que una IA ya cambió antes de quedarse a medias
  text = text.trim(); if (!text || busy) return; const idleTalk = Date.now() - spoke > 18e5; if (!alone) { if (!hecho) me(text); spoke = Date.now(); } if (who() === 'no') return local(text);
  cancelled = false; busy = true; if (alone || idleTalk) await cleanTalk(); $('robot').classList.add('think'); const wait = alone ? document.createElement('i') : say(tr('Pensando…'), [[tr('Parar'), halt]], '', false); turn = []; count = 0; let good = false;
  const ctx = `<contexto>Ahora es ${fmt(new Date(), { ...LONG, year: 'numeric' })}, ${hm(new Date().getHours() * 60 + new Date().getMinutes())} (${now}). Persona: ${S.me.name || 'sin nombre'}. Horario: ${S.me.from} a ${S.me.to}. Cuentas con Calendar: ${accounts.join(', ') || 'ninguna'}. Leer correo: ${S.sec.read ? 'permitido' : 'no permitido'}. Autonomía: ${AUTON[S.me.auto]}.${person()}${planText()}${hecho?.length ? ` Otra IA empezó esta petición y se quedó a medias. Esto ya está hecho, no lo repitas; haz solo lo que falte: ${hecho.join('; ')}.` : ''}</contexto>\n${text}`;
  const run = async (p, tools, from) => { try { const { texto: r, con } = await api.chat(p, ctx, tools); if (con !== p[0]) from = AIS[con]; good = true; wait.remove(); if (alone && /^\W*nada\W*$/i.test(r)) return; if (alone) openBot(); say(r, [], from); } catch (e) { wait.remove(); if (alone) return; conf = await api.cfg().catch(() => conf); const ya = [...turn], b = turno().find(q => q !== p[0] && !descansa(q)); say(e.message, [...(tools && ya.length && b ? [[tr`Seguir con ${AIS[b]}`, () => talk(text, false, ya.filter(e => S.reg.some(r => r.id === e.id)).map(e => e.x))]] : []), aAjustes()], from); if (tools && !ya.length && descansa(p[0])) ofreceRelevo(() => talk(text, false, []), p[0]); } };
  own = !!alone;
  if (who() === 'ambas' && !alone && !(S.relevo === 1 && descansa(isC()))) await Promise.all([run(turno(), true, 'Claude'), run([isG()], false, tr('ChatGPT, segunda opinión'))]); else await run(turno(), true);
  busy = own = false; $('robot').classList.remove('think'); const l = turn; turn = [];
  if (l.length) { draw(); say(tr`He cambiado esto:\n${l.map(e => e.x).join('\n')}`, [[tr('Deshacer'), () => undoTurn(l)], [tr('Está bien'), () => { }]]); }
  return good;
}
let spoke = 0;

// Tres momentos: mañana (con IA), cierre del día (sin IA) y revisión semanal. Entre medias solo hay reglas sencillas, sin gasto.
const quiet = () => !busy && !reading && S.onb && $('onb').hidden && !document.querySelector(mirando ? 'dialog[open]' : 'dialog[open]:not(#dia)') && !editing && !$('ct').value && Date.now() - spoke > 3e5;
const clock = () => { const n = new Date(); return hm(n.getHours() * 60 + n.getMinutes()); };
function moments() {
  if (!quiet()) return; const t = clock(); if (tocaDia()) return abreDia(); if (tocaRecolocar()) return;
  if (S.me.mom.s && weekDue()) { S.sec.revn = now; save(true); return speak(tr('Toca mirar tu semana: qué ha avanzado y qué tres cosas haremos en la próxima. Son dos minutos.'), [[tr('Hacer la revisión'), openReview], [tr('Ahora no'), () => { }]]); }
  if (S.me.mom.a && S.sec.mes !== thisMonth() && openMonth()) return;
  if (S.me.mom.c && S.sec.cie !== now && t >= hm(Math.max(0, mins(S.me.to) - 30))) { S.sec.cie = now; save(true); return closeDay(); }
  if (S.me.mom.g && t >= hm(Math.min(1439, mins(S.me.from) + 120)) && t < hm(Math.max(0, mins(S.me.to) - 30))) { const g = tocaSeguir(); if (g) { S.mando.u = now; save(true); return seguir(g); } }
}
async function initiative() { // la revisión de la mañana: una al día, con un máximo real de tres cambios; no lee correos ni borra nada
  if (who() === 'no' || !S.me.mom.m || !quiet()) return;
  const t = clock(), i = S.sec.ini?.d === now ? S.sec.ini : { d: now, n: 0, t: 0 }; if (t < S.me.from || t > S.me.to || i.ok || i.n >= 2 || Date.now() - i.t < 36e5) return;
  S.sec.ini = { d: now, n: i.n + 1, t: Date.now() }; save(true);
  const ok = await talk('Revisión por iniciativa tuya; la persona no te ha escrito. Mira su agenda de hoy y de los próximos tres días, lo atrasado, sus objetivos y sus metas. Fíjate sobre todo en las metas sin próximo paso con fecha, en las que llevan días paradas y en las que tienen la fecha límite cerca. Haz lo que de verdad la ayude, con un máximo de tres cambios y sin borrar nada. Después cuéntale en pocas frases qué has hecho y por qué, y propón un solo paso siguiente. Si no hay nada útil que hacer o decir, responde solo: NADA', true);
  if (ok) { S.sec.ini.ok = true; save(true); }
}
const need = (c, m) => { if (!c) throw new Error(m); };
const str = (v, n, max = 300) => { need(typeof v === 'string' && v.trim(), `Falta ${n}.`); return v.trim().slice(0, max); };
const okDate = d => { need(typeof d === 'string' && isDate(d), 'La fecha debe ser AAAA-MM-DD y existir.'); return d; };
const okHour = h => { need(typeof h === 'string' && isHour(h), 'La hora debe ser HH:MM.'); return h; };
const task = id => { const t = S.tasks.find(t => t.id === id); need(t, 'No hay ninguna tarea con ese id.'); return t; };
const PM = { dia: 'day', semana: 'week', mes: 'month' }, okPer = p => { need(Object.hasOwn(PM, p), 'El periodo debe ser dia, semana o mes.'); return PM[p]; };
const permit = async (text, google) => { if (dirty || !(S.me.auto === 'todo' || (S.me.auto === 'medio' && !google))) need(await ask((dirty ? tr('He leído correo en esta conversación, así que te pregunto antes de cambiar nada.\n') : '') + text), tr('La persona ha dicho que no.')); snap0 = snapshot(); };
const linkOf = (m, paso) => { if (!m) return {}; const g = goal(m); need(g, 'No hay una meta con ese id.'); const s = paso ? g.s.find(s => s[0] === paso) : null; need(!paso || s, 'Esa meta no tiene ese paso.'); return { m: g.id, p: s?.[2] || '' }; };
const dead = g => g.f ? { fecha_limite: g.f } : {};
const RUN = {
  ver_agenda: i => { const a = date(okDate(i.desde)), b = okDate(i.hasta), out = {}; for (let n = 0; n < 62 && key(a) <= b; n++, a.setDate(a.getDate() + 1)) { const k = key(a), l = [...on(k).map(t => ({ id: t.id, tipo: 'tarea', titulo: t.x, hora: t.h, categoria: CATS[t.c][0], repite: t.r || 'no', hecha: t.done.includes(k) })), ...evOn(k).map(e => ({ id: e.id, tipo: 'cita de Google', cuenta: e.a, titulo: e.x, hora: e.h, minutos: e.min }))]; if (l.length) out[k] = l; } return { dias: out, atrasadas: overdue().map(t => ({ id: t.id, titulo: t.x, fecha: t.d })) }; },
  crear_tarea: async i => { const x = str(i.titulo, 'el título', 160), d = okDate(i.fecha), h = i.hora ? okHour(i.hora) : '', c = Math.max(0, CATS.findIndex(c => c[0] === i.categoria)), r = { dia: 'd', semana: 's', mes: 'm' }[i.repetir] || '', l = linkOf(i.meta, i.paso); await permit(tr`¿Añado «${x}» ${nice(d)}${h ? tr` a las ${h}` : ''}?`); return { creada: addTask(x, d, h, i.categoria || !l.m ? c : catOf(goal(l.m)), r, '', l).id }; },
  cambiar_tarea: async i => { const t = task(i.id), n = {}; if (i.titulo) n.x = str(i.titulo, 'el título', 160); if (i.fecha) n.d = okDate(i.fecha); if (i.hora) n.h = okHour(i.hora); await permit(tr`¿Cambio «${t.x}»${n.x ? tr` por «${n.x}»` : ''}${n.d ? tr` a ${nice(n.d)}` : ''}${n.h ? tr` a las ${n.h}` : ''}?`, !!t.g); if (n.d && !t.r && t.done.length) n.done = [n.d]; Object.assign(t, n); return { cambiada: true }; },
  completar_tarea: async i => { const t = task(i.id), d = okDate(i.fecha); need(occurs(t, d), 'Esa tarea no cae ese día.'); await permit(tr`¿Marco como hecha «${t.x}»?`); setDone(t, d, true); return { hecha: true }; },
  borrar_tarea: async i => { const t = task(i.id), d = okDate(i.fecha); need(occurs(t, d), 'Esa tarea no cae ese día.'); await permit(tr`¿Borro «${t.x}»?`); if (t.r) t.skip.push(d); else S.tasks.splice(S.tasks.indexOf(t), 1); return { borrada: true, ...(t.g && { nota: tr('La cita sigue en Google Calendar.') }) }; },
  ver_objetivos: () => ({ ...Object.fromEntries(Object.entries(PM).map(([n, p]) => [n, goalsOf(p).map(g => ({ texto: g[0], cumplido: !!g[1], ...(goal(g[3]?.m) && { meta: g[3].m }) }))])), semanas_anteriores: [1, 2, 3, 4].map(n => [back('week', n), S.week[back('week', n)]]).filter(x => x[1]?.length).map(([k, l]) => ({ semana: k, cumplidos: l.filter(g => g[1]).map(g => g[0]), sin_cumplir: l.filter(g => !g[1]).map(g => g[0]) })) }),
  crear_objetivo: async i => { const p = okPer(i.periodo), x = str(i.texto, 'el texto', 120), l = linkOf(i.meta); await permit(tr`¿Añado el objetivo «${x}»?`); (S[p][perKey(p)] ||= []).push(l.m ? [x, 0, 0, l] : [x, 0]); return { creado: true }; },
  completar_objetivo: async i => { const g = goalsOf(okPer(i.periodo)).find(g => g[0] === i.texto); need(g, 'No hay un objetivo con ese texto.'); await permit(tr`¿Marco como cumplido «${g[0]}»?`); setObj(g, true); return { cumplido: true }; },
  ver_metas: () => S.goals.map(g => ({ id: g.id, nombre: g.n, descripcion: g.x, progreso: progress(g)[1], estado: [estado(g).t, estado(g).y].filter(Boolean).join('. '), ...(ultimo(g) && { ultimo_seguimiento: { fecha: ultimo(g).d, como: ultimo(g).r, nota: ultimo(g).n } }), ...dead(g), dias_sin_avanzar: idle(g), ...(g.si && { plan: tr`Si ${g.si}, hará: ${g.haz}` }), ...(upcoming(g) && { proxima_fecha: upcoming(g).k }), ...(g.k === 'pasos' ? { pasos: g.s.map(s => ({ paso: s[0], hecho: !!s[1] })) } : g.k === 'meses' ? { por_mes: monthsFor(g) } : { lleva: g.c, objetivo: g.t }) })),
  crear_meta: async i => { need(Object.hasOwn(ART, i.ilustracion), 'Esa ilustración no existe.'); need(Array.isArray(i.pasos) && i.pasos.every(p => typeof p === 'string'), 'Los pasos deben ser textos.'); const n = str(i.nombre, 'el nombre', 30); await permit(tr`¿Añado la meta «${n}» a tu vision board?`); S.goals.push({ id: uid(), n, x: str(i.descripcion, 'la descripción'), a: i.ilustracion, k: 'pasos', s: steps(i.pasos.slice(0, 12).map(p => p.slice(0, 120))), m: Array(12).fill(''), c: 0, w: 2, h: 1, mv: now }); return { creada: true }; },
  completar_paso: async i => { const g = goal(i.id); need(g, 'No hay una meta con ese id.'); const s = g.s.find(s => s[0] === i.paso); need(s, 'Esa meta no tiene ese paso.'); await permit(tr`¿Marco como hecho «${s[0]}»?`); setStep(g, s, true); return { hecho: true, progreso: progress(g)[1] }; },
  ver_plan_anual: () => { S.goals.forEach(syncYear); return { hitos: Object.fromEntries(Object.entries(S.ruta?.years || {}).filter(([y]) => y >= now.slice(0, 4)).map(([y, r]) => [y, { intencion: r.focus || '', trimestres: (r.steps || []).map((s, i) => ({ hito: s.text, cumplido: hitDone(s, y, i) })) }])), metas: S.goals.map(g => ({ id: g.id, meta: g.n, progreso: progress(g)[1], meses: Object.fromEntries(plannedIn(g).map(k => [k, { objetivo: ofGoal(g, k)[0], cumplido: !!ofGoal(g, k)[1] }])) })) }; },
  planificar_mes: async i => { const g = goal(i.id), next = now.slice(0, 4) - -1 + '-12'; need(g, 'No hay una meta con ese id.'); need(/^\d{4}-(0[1-9]|1[0-2])$/.test(i.mes) && i.mes >= thisMonth() && i.mes <= next, 'El mes debe ser AAAA-MM, entre este mes y diciembre del año que viene.'); const o = ofGoal(g, i.mes), x = str(i.objetivo, 'el objetivo', 120); need(!o?.[1], 'Ese objetivo ya está cumplido.'); need(!calculated(o), 'El reparto de esa meta se calcula con su cantidad.'); await permit(tr`¿Pongo «${x}» como objetivo de ${monthName(i.mes)} de ${i.mes.slice(0, 4)} para ${g.n}?`); setPlan(g, i.mes, x); return { guardado: true }; },
  registrar_avance: async i => { const g = goal(i.id); need(g && g.k !== 'pasos', 'Esa meta no se mide con cantidades.'); need(Number.isFinite(i.cantidad) && Math.abs(i.cantidad) < 1e9 && i.cantidad, 'Falta la cantidad.'); await permit(tr`¿Sumo ${num(i.cantidad)} ${g.u} a «${g.n}»?`); if (g.k === 'euros') g.c = Math.max(0, g.c + i.cantidad); else { const m = +now.slice(5, 7) - 1; const months = monthsFor(g); months[m] = Math.max(0, (+months[m] || 0) + i.cantidad); } g.mv = now; syncYear(g); return { progreso: progress(g)[1] }; },
  planificar_meta: async i => { const g = goal(i.id), n = {}; need(g, 'No hay una meta con ese id.'); if (i.fecha_limite) n.f = okDate(i.fecha_limite); if (i.si || i.hare) { n.si = str(i.si, 'el obstáculo', 120); n.haz = str(i.hare, 'qué hará', 120); } need(Object.keys(n).length, 'Falta la fecha o el plan.'); await permit(tr`¿Guardo el plan de «${g.n}»?`); const was = { ...g }; Object.assign(g, n); replan(g, was); return { guardado: true }; },
  anadir_paso: async i => { const g = S.goals.find(g => g.id === i.id); need(g, 'No hay una meta con ese id.'); need(g.k === 'pasos', 'Esa meta no se mide con pasos.'); const x = str(i.paso, 'el paso', 120), antes = i.antes_de && g.s.find(s => s[0] === i.antes_de); need(!i.antes_de || antes, 'Esa meta no tiene el paso de «antes_de».'); await permit(tr`¿Añado «${x}» a ${g.n}${antes ? tr`, antes de «${antes[0]}»` : ''}?`); g.s.splice(antes ? g.s.indexOf(antes) : g.s.length, 0, [x, 0, uid()]); return { anadido: true }; },
  anotar_seguimiento: async i => { const g = goal(i.id); need(g, 'No hay una meta con ese id.'); need(Object.hasOwn(COMO, i.como), 'El valor de «como» no es válido.'); const n = i.nota ? str(i.nota, 'la nota', 200) : ''; await permit(tr`¿Anoto cómo va «${g.n}»: ${baja(COMO[i.como])}${n ? `. ${n}` : ''}?`); anota(g, i.como, n); if (i.como === 'avanza') g.mv = now; return { guardado: true }; },
  ver_correos: async i => { need(buzones().length, 'No hay cuentas de correo conectadas.'); need(S.sec.read, 'La persona no ha permitido que la IA lea su correo. Se activa en Ajustes, Secretario.'); dirty = true; const r = await api.mails(str(i.buscar, 'la búsqueda'), 15); return { correos: r.mails.map(({ texto, ...m }) => m), avisos: r.errors }; },
  leer_correo: async i => { need(S.sec.read, 'La persona no ha permitido que la IA lea su correo. Se activa en Ajustes, Secretario.'); dirty = true; return api.readMail(str(i.cuenta, 'la cuenta'), str(i.id, 'el id')); },
  crear_cita: async i => { const a = i.cuenta || accounts[0]; need(accounts.includes(a), 'Esa cuenta no está conectada.'); const x = str(i.titulo, 'el título', 160), d = okDate(i.fecha), h = okHour(i.hora), m = Number.isInteger(i.minutos) && i.minutos > 0 && i.minutos <= 1440 ? i.minutos : 60; await permit(tr`¿Creo la cita «${x}» ${nice(d)} a las ${h} en ${a}?`, true); const r = await api.writeEvent(a, '', times(x, d, h, m)); gop = { a, id: r.id, tag: r.tag, old: null }; await sync(true); return { creada: r.id }; },
  buscar_foto: async i => { const g = S.goals.find(g => g.id === i.id); need(g, 'No hay una meta con ese id.'); const q = str(i.busqueda, 'la búsqueda', 100); need(!own || !g.p, 'En una revisión propia no cambies fotos que ya están puestas.'); await permit(tr`¿Busco una foto nueva para «${g.n}»?`); need(await putPhoto(g, q, new Set(S.goals.map(g => g.pc?.id).filter(Boolean))), 'No he encontrado ninguna foto con esa búsqueda.'); return { puesta: true }; },
  recordar: async i => { const x = str(i.dato, 'el dato', 160);
    if (!S.me.sabe.includes(x)) need(await ask(tr`¿Quieres que recuerde «${x}»?`), tr('Recuerdo descartado.')); if (!S.me.sabe.includes(x)) S.me.sabe = [...S.me.sabe, x].slice(-40); return { guardado: true }; },
  cambiar_cita: async i => { const hits = events.filter(e => e.id === i.id && (!i.cuenta || i.cuenta === e.a));
    need(hits.length <= 1, tr('Hay varias citas con ese identificador. Indica la cuenta.')); const e = hits[0]; need(e, tr('No hay una cita con ese id.')); const x = i.titulo ? str(i.titulo, 'el título', 160) : e.x, d = i.fecha ? okDate(i.fecha) : e.d, h = i.hora ? okHour(i.hora) : e.h; await permit(tr`¿Cambio en ${e.a} la cita «${e.x}» a «${x}», ${nice(d)}${h ? tr` a las ${h}` : ''}?`, true); gop = { a: e.a, id: e.id, beforeTag: e.tag, old: { x: e.x, d: e.d, h: e.h, min: e.h ? e.min || 60 : span(e) } }; try { gop.tag = (await saveEvent(e, x, d, h)).tag; } catch (er) { gop = null; throw er; } return { cambiada: true }; }
};
const OWN_NO = /^(borrar_|ver_correos$|leer_correo$)/, MAX = { own: 3, chat: 20 };
const LABEL = { crear_tarea: i => tr`Tarea nueva: ${i.titulo}, ${nice(i.fecha)}${i.hora ? tr` a las ${i.hora}` : ''}`, cambiar_tarea: () => tr('Tarea cambiada'), completar_tarea: () => tr('Tarea marcada como hecha'), borrar_tarea: () => tr('Tarea borrada'), crear_objetivo: i => tr`Objetivo nuevo: ${i.texto}`, completar_objetivo: i => tr`Objetivo cumplido: ${i.texto}`, crear_meta: i => tr`Meta nueva: ${i.nombre}`, anadir_paso: i => tr`Paso nuevo: ${i.paso}`, anotar_seguimiento: i => tr`Seguimiento de ${goal(i.id).n}: ${baja(COMO[i.como])}`, completar_paso: i => tr`Paso hecho: ${i.paso}`, registrar_avance: i => tr`Avance anotado: ${num(i.cantidad)} en ${goal(i.id).n}`, planificar_meta: i => tr`Plan de ${goal(i.id).n}`, planificar_mes: i => tr`Objetivo de ${monthName(i.mes)} para ${goal(i.id).n}: ${i.objetivo}`, buscar_foto: i => tr`Foto nueva en ${goal(i.id).n}`, recordar: i => tr`Recordaré: ${i.dato}`, crear_cita: i => tr`Cita nueva: ${i.titulo}, ${nice(i.fecha)} a las ${i.hora}`, cambiar_cita: () => tr('Cita cambiada') };
const nameOf = (name, i) => { const t = /_tarea$/.test(name) && S.tasks.find(t => t.id === i.id), e = name === 'cambiar_cita' && events.find(e => e.id === i.id && (!i.cuenta || e.a === i.cuenta)); return t ? ': ' + t.x : e ? ': ' + e.x : ''; };
api.onTool((name, input) => { const r = chain.then(() => act(name, input)); chain = r.catch(() => { }); return r; }); // de una en una
async function act(name, input) { need(!cancelled, 'Operación detenida.'); need(savedLocally, 'Revisa el guardado local.'); need(!own || !OWN_NO.test(name), 'En una revisión por iniciativa propia no se lee el correo ni se borra nada.'); need(Object.hasOwn(RUN, name), 'Esa herramienta no existe.'); need(input && typeof input === 'object', 'Faltan datos.'); if (/^(ver_|leer_)/.test(name)) return RUN[name](input);
  const max = own ? MAX.own : MAX.chat; need(count < max, `Ya has hecho ${max} cambios seguidos, que es el máximo. Para y cuéntale a la persona lo que has hecho.`);
  gop = null; snap0 = snapshot(); const old = nameOf(name, input), r = await RUN[name](input), e = record((LABEL[name](input) + old).slice(0, 200), snap0, gop); count++; if (e) { e.q = DE_METAS.test(name) ? 'metas' : 'sec'; turn.push(e); } paint(); return r; }

/* Google Calendar */
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
function times(x, d, h, m) { if (!h) { const n = date(d); n.setDate(n.getDate() + Math.max(1, m || 1)); return { summary: x, start: { date: d, dateTime: null }, end: { date: key(n), dateTime: null } }; } const e = date(d); e.setMinutes(mins(h) + m); return { summary: x, start: { dateTime: `${d}T${h}:00`, timeZone: TZ, date: null }, end: { dateTime: `${key(e)}T${hm(e.getHours() * 60 + e.getMinutes())}:00`, timeZone: TZ, date: null } }; }
const span = e => Math.round((date(e.e) - date(e.d)) / 864e5) + 1; // días de una cita de día completo
async function saveEvent(e, x, d, h) { const result = await api.writeEvent(e.a, e.id, times(x, d, h, h ? e.min || 60 : span(e)), e.tag); await sync(true); return result; }
async function moveEvent(e, x, d, h) { try { await saveEvent(e, x, d, h); goTo(d); message(tr('Cita guardada en Google Calendar.')); } catch (er) { message(er.message); } }
async function delEvent(e) { if (!e || !await ask(tr`¿Borro la cita «${e.x}» de Google Calendar? Esto no se puede deshacer desde aquí.`)) return; try { await api.delEvent(e.a, e.id, e.tag); await sync(true); say(tr('Cita borrada.')); } catch (er) { say(er.message); } }
async function pushDay() {
  const l = on(day).filter(t => t.h && !t.g && !t.r); if (!l.length) return message(tr('No hay tareas nuevas con hora en este día. Pon hora a las que quieras enviar.'));
  const a = accounts.length === 1 ? accounts[0] : await new Promise(r => { openBot(); say(tr('¿A qué calendario lo envío?'), [...accounts.map(a => [a, () => r(a)]), [tr('A ninguno'), () => r(null)]]); }); if (!a) return;
  let n = 0; try { for (const t of l) { await pushTask(t, a); n++; } message(tr`${n === 1 ? tr('1 tarea enviada') : tr`${n} tareas enviadas`} a Google Calendar.`); } catch (e) { message(tr`Enviadas ${n} de ${l.length}. ${e.message}`); } sync(true);
}
function sync(force) { // citas de todas las cuentas
  if (!accounts.length) { events = []; return Promise.resolve(); } if (syncing) return force ? syncing.then(() => sync()) : syncing;
  const a = date(now), b = date(now); a.setDate(a.getDate() - 62); b.setDate(b.getDate() + 400);
  let start; return syncing = pushLinks().then(() => { start = Date.now(); return api.events(a.toISOString(), b.toISOString()); }).then(async r => {
    events = r.events.filter(e=>accounts.includes(e.a)).map(e => { if (e.all) { const f = date(e.f); f.setDate(f.getDate() - 1); return { ...e, d: e.s, e: key(f) < e.s ? e.s : key(f), h: '' }; } const s = new Date(e.s), f = new Date(e.f), l = new Date(Math.max(s, f - 1)); return { ...e, d: key(s), e: key(l), h: hm(s.getHours() * 60 + s.getMinutes()), min: Math.round((f - s) / 6e4) }; });
    if (r.errors.length) { secErr = r.errors.join(' '); conf = await api.cfg(); } /* puede que una cuenta haya perdido el acceso */ pullLinks(start, !r.errors.length); drawCal(); drawDay(); drawSec();
  }).catch(e => { secErr = e.message; drawSec(); }).finally(() => { syncing = null; });
}

/* Secretario: correo y resumen de la mañana */
const URGE = HABLA.urge, ADS = HABLA.anuncio;
let lastMail = 0, reading = false;
async function secretary(force) {
  if (!S.onb || reading) return; reading = true; secErr = ''; $('refresh').disabled = true;
  try {
    await sync(true);
    const h = new Date(), morning = S.me.mom.m && hm(h.getHours() * 60 + h.getMinutes()) >= S.sec.hour && S.sec.brief?.d !== now, topics = S.sec.topics.split('\n').map(t => t.trim()).filter(Boolean);
    let mails = [];
    if (buzones().length && (force || morning || Date.now() - lastMail > 18e5)) { lastMail = Date.now(); const r = await api.mails('in:inbox newer_than:3d -category:promotions -category:social', Math.min(20, Math.max(8, Math.ceil(60 / buzones().length)))); mails = r.mails.filter(m => buzones().includes(m.cuenta)); if (r.errors.length || buzones().some(perdida)) conf = await api.cfg(); if (r.errors.length) secErr = r.errors.join(' '); }
    const mailKey = m => JSON.stringify([m.cuenta,m.id]);
    const seen = new Set(S.sec.seen), news = mails.filter(m => !seen.has(mailKey(m)) && !seen.has(m.id)), ai = main() !== 'no' && (morning || force), can = S.sec.read;
    const byRule = () => { const old = new Set(S.sec.vis || []); for (const m of mails) if (!old.has(mailKey(m)) && !old.has(m.id) && URGE.test(norm(m.asunto)) && !ADS.test(norm(m.asunto))) suggest({ x: m.asunto.slice(0, 160), d: '', h: '', why: m.de.replace(/<.*/, '').trim(), c: mailKey(m) }); S.sec.vis = [...old, ...mails.map(mailKey)].slice(-600); };
    let r = null; if (ai) try {
      r = await api.brief(turno(), { hoy: now, persona: S.me.name, temas_pedidos: topics, correos: can ? mails : [], ya_apuntado: S.tasks.filter(t => t.d >= now).slice(0, 80).map(t => t.x), agenda_hoy: [...on(now).map(t => [t.h, t.x]), ...evOn(now).map(e => [e.h, e.x])], objetivos_hoy: goalsOf('day').map(g => g[0]), metas: S.goals.filter(g => !finished(g)).map(g => ({ nombre: g.n, proximo_paso: nextOf(g)?.x || '', fecha_limite: g.f || '' })) });
    } catch (e) { secErr = tr`${e.message} Te dejo un resumen sencillo.`; }
    if (r) {
      for (const t of can ? r.tareas : []) { const m = news.find(m => m.id === t.correo); if (m && typeof t.titulo === 'string' && t.titulo.trim()) suggest({ x: t.titulo.trim().slice(0, 160), d: isDate(t.fecha || '') ? t.fecha : '', h: isHour(t.hora || '') ? t.hora : '', why: String(t.motivo || m.de).slice(0, 160), c: mailKey(m) }, true); }
      if (can) S.sec.seen = [...S.sec.seen, ...news.map(mailKey)].slice(-600); else byRule();
      { const t = r.resumen.trim() || summary(); S.sec.brief = { d: now, t }; if (morning) speak(t, [], S.me.mom.d ? '' : 'volta'); }
    } else {
      byRule();
      if (morning || force) { const hit = topics.map(t => [t, mails.filter(m => norm(m.de + m.asunto + m.texto).includes(norm(t)))]); S.sec.brief = { d: now, t: summary() + (buzones().length && topics.length ? '\n\n' + hit.map(([t, l]) => `${t}: ${l.length ? l.slice(0, 4).map(m => m.asunto).join('; ') : tr('nada nuevo')}`).join('\n') : '') }; }
    }
  } catch (e) { secErr = e.message; } finally { reading = false; $('refresh').disabled = false; save(true); drawSec(); drawDay(); drawCal(); }
}
function suggest(s, sure) { if (S.sec.sug.some(o => o.x === s.x || (s.c && o.c === s.c && !sure)) || S.tasks.some(t => s.c && t.cor === s.c) || S.tasks.some(t => t.x === s.x && t.d >= now)) return; if (sure) S.sec.sug = S.sec.sug.filter(o => o.c !== s.c || o.ia);
  if (sure) s.ia = true; S.sec.sug = [...S.sec.sug, { id: uid(), ...s }].slice(-30); }
function drawSec() {
  drawReg();
  $('brief').textContent = S.sec.brief ? (S.sec.brief.d === now ? '' : tr`Resumen del ${fmt(date(S.sec.brief.d), { day: 'numeric', month: 'long' })}\n`) + S.sec.brief.t : tr('Cada mañana te dejo aquí un resumen de tu día.');
  $('sug').innerHTML = S.sec.sug.map(s => tr`<li><p>${esc(s.x)}<small>${esc([s.d && nice(s.d), s.h, s.why].filter(Boolean).join(' · '))}</small></p><button class="soft" data-sy="${s.id}">Añadir</button><button class="x" data-sn="${s.id}" aria-label="Descartar">×</button></li>`).join('');
  drawMando(); drawDia();
  $('secnote').innerHTML = secErr ? `<span class="err">${esc(secErr)}</span>` : !buzones().length ? tr('Conecta tus correos en Ajustes → Conexiones.') : main() !== 'no' && !S.sec.read ? tr('La IA no lee tu correo. Puedes permitirlo en Ajustes, Secretario.') : '';
}
const speak = (t, b, id = 'volta') => { openBot(); say(t, b); if (id) avisa(id, 'Volta', t.replace(/\n+/g, ' ')); }; // si no la están mirando, también en el ordenador
/* Ajustes */
function openSettings() { drawPane(); if (!$('set').open) $('set').showModal(); }
const abierto = {}; $('pane').addEventListener('toggle', e => { if (e.target.dataset.mas) abierto[e.target.dataset.mas] = e.target.open; }, true); // lo que la persona ha desplegado sigue así al volver a pintar
const mas = (k, t, h) => `<details class="more" data-mas="${k}" ${abierto[k] ? 'open' : ''}><summary>${t}</summary>${h}</details>`;
// Cinco pestañas. Cada una tiene una o varias secciones y solo se ve la que está abierta, que es la que dice «tab».
const GRUPOS = [[tr('Mi perfil'), [['yo', tr('Sobre mí')], ['ruta', tr('Hábitos') + ' · ' + tr('Salud')]]], [tr('Aspecto'), [['aspecto', tr('Colores') + ' · ' + tr('Fondo')], ['idioma', tr('Idiomas')]]], ['Volta', [['ia', tr('IA')], ['sec', tr('Secretario')], ['avisos', tr('Avisos')]]], [tr('Conexiones'), [['google', tr('Tus correos') + ' · ' + tr('Calendario')], ['movil', 'iPhone']]], [tr('Mis datos'), [['datos', tr('Cifrado y archivo')], ['copias', tr('Copias automáticas')]]]];
const RESUMEN = { ia: () => Object.keys(AIS).filter(p => conf.ai[p]).map(p => AIS[p]).join(' · ') || tr('Sin IA'), idioma: () => IDIOMA.lista.find(l => l[0] === IDIOMA.cod)[1], google: () => buzones().map(a => perdida(a) ? `${a} (${tr('Sin acceso')})` : a).join(' · '), movil: () => (conf.movil?.dev || []).map(d => d.n).join(' · ') };
const link = (k, t) => `<button type="button" class="txt" data-open="${k}">${t}</button>`;
function drawPane() {
  const suyas = GRUPOS.find(([, l]) => l.some(([k]) => k === tab))[1]; $('tabs').innerHTML = GRUPOS.map(([t, l]) => `<button data-tab="${l[0][0]}" aria-pressed="${l === suyas}">${t}</button>`).join('');
  const cab = l => l.map(([k, t]) => `<button class="sc" data-tab="${k}" aria-expanded="${k === tab}"><b>${t}</b><small>${esc(RESUMEN[k]?.() || '')}</small></button>`).join(''), aqui = suyas.findIndex(([k]) => k === tab) + 1;
  const err = paneMsg && tab !== 'google' ? `<p class="err" role="alert">${esc(paneMsg)}</p>` : ''; // Conexiones lo enseña junto a lo que se ha pulsado
  const pausa = p => { const r = conf.ai[p] && descansa(p); return r ? `<p class="note" role="status">${esc(porque(p, r))} ${esc(vuelve(r))} <button type="button" class="txt" data-aiwake="${p}">${tr('Probar otra vez')}</button></p>` : ''; };
  const ai = (p, t, how) => { const c = conf.ai[p]; return `<h3>${t}</h3>` + pausa(p) + (c ? tr`<div class="two"><label>Modelo<select data-model="${p}">${c.models.map(m => `<option ${m === c.model ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label><button class="soft" data-aidel="${p}" style="align-self:end">Desconectar</button></div>` : how); };
  const keyf = (p, k) => tr`<form data-key="${p}"><input type="password" id="k-${p}" aria-label="Clave API" placeholder="Pega aquí tu clave API" autocomplete="off" style="flex:1 1 200px;width:auto"><button class="go">Conectar</button></form><p class="note">${link(k, tr('Crear mi clave'))}</p>`;
  const acc = (p, t, how, note) => { const c = conf.ai[p], f = conf.cuentas?.[p] || {}; const pago = f.pago ? `<p class="note">${tr('Claude Code está usando una clave API: Anthropic cobra por cada uso.')}</p>` : ''; return `<h3>${t}</h3>` + pausa(p) + pago + (c ? tr`<p class="okk">Conectado con tu cuenta.</p><div class="two">${p === 'cuenta' ? tr`<label>Modelo<select data-model="cuenta">${[['', tr('El de mi plan')], ['opus', tr('Opus, el que más piensa')], ['sonnet', tr('Sonnet, equilibrado')], ['haiku', tr('Haiku, el más rápido')]].map(([k, n]) => `<option value="${k}" ${k === c.model ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}<button class="soft" data-aidel="${p}" style="align-self:end">Dejar de usarla</button></div>` : f.on ? tr`<p>He encontrado tu cuenta en este ordenador.</p><button class="go" data-ause="${p}">Usar mi cuenta</button>` : how) + `<p class="note">${note}</p>`; };
  const relevoHtml = () => {
    const p = main(), pago = conf.ai.claude || conf.ai.openai, hay = Object.keys(AIS).filter(q => conf.ai[q]).length; if (p === 'no' || p === 'local') return '';
    if (hay < 2) return tr('<p class="note">Conecta también la otra cuenta: si la primera falla o se queda sin uso, podré seguir con ella.</p>');
    return tr`<label class="chk"><input type="checkbox" id="ia-relevo" ${S.relevo === 1 ? 'checked' : ''}><span>Si una IA falla o llega a su límite, seguir con la otra. Se le envía lo mismo que a la primera, también los correos si lo has permitido.</span></label>` + (pago ? tr`<label class="chk"><input type="checkbox" id="ia-pago" ${S.relevoPago ? 'checked' : ''}><span>Usar para eso también mis claves API, que se pagan aparte.</span></label>` : '');
  };
  $('pane').innerHTML = cab(suyas.slice(0, aqui)) + err + ({
    yo: () => tr`<label>Cómo te llamas<input type="text" id="s-name" maxlength="30" value="${esc(S.me.name)}"></label><div class="two"><label>Mi día empieza<input type="time" id="s-from" value="${S.me.from}"></label><label>Mi día termina<input type="time" id="s-to" value="${S.me.to}"></label></div>${Ruta.perfil()}`,
    ruta: Ruta.preferences,
    aspecto: () => tr`${skinsHtml()}${colorsHtml()}<div class="two">${Ruta.luz()}<label>Nombre del panel<input type="text" id="nm" maxlength="30" value="${esc(S.name)}"></label></div><div class="row" style="margin:0"><button class="soft" id="addbg">Poner mi foto de fondo</button>${S.bg ? tr('<button class="soft" id="rmbg">Quitar foto</button>') : ''}<button class="soft" id="again">Rehacer las preguntas de inicio</button></div>`,
    ia: () => tr`<p>Puedes usar tu cuenta según la disponibilidad y los límites de tu plan. Las claves API son opcionales y pueden tener coste.</p>${relevoHtml()}${acc('cuenta', 'Claude Code', conf.cuentas?.cuenta.found ? tr('<p>Abre Claude Code y entra como prefieras: con tu plan, con una clave o con tu empresa.</p><button class="go" data-alogin="cuenta">Abrir Claude Code</button>') : tr`<p>Primero instala Claude Code, el programa oficial de Anthropic. ${link('claudeCode', tr('Ver cómo'))}</p><button class="soft" data-acheck>Ya lo tengo</button>`, tr('Con Claude, Volta hace cambios y toma la iniciativa. AV usa el programa original de Anthropic, con tu cuenta o tu clave, y no ve tu contraseña. AV no es un producto de Anthropic.'))}${acc('codex', 'ChatGPT', conf.cuentas?.codex.found ? tr('<button class="go" data-alogin="codex">Entrar con mi cuenta de ChatGPT</button>') : tr`<p>Primero instala Codex, el programa oficial de ChatGPT. ${link('codex', tr('Ver cómo'))}</p><button class="soft" data-acheck>Ya lo tengo</button>`, tr('ChatGPT puede hacer lo mismo que Claude: mirar tu agenda, cambiarla y tomar la iniciativa. Hace falta un plan que incluya Codex. Si eliges «Los dos», actúa Claude y ChatGPT da una segunda opinión.'))}${mas('api', tr('Otras formas de conectar'), tr`<p>Con clave API, que se paga aparte según el uso:</p>${ai('claude', tr('Claude con clave'), keyf('claude', 'claveClaude'))}${ai('openai', tr('ChatGPT con clave'), keyf('openai', 'claveOpenai'))}${ai('local', tr('IA local gratis (Ollama)'), tr`<p class="note">Instala Ollama, descarga un modelo que admita herramientas y pulsa Conectar. Necesita un ordenador potente. ${link('ollama', tr('Descargar Ollama'))}</p><button class="soft" data-ailocal>Conectar</button>`)}`)}`,
    google: connectionsPane,
    sec: () => tr`<label>Resumen de la mañana a partir de las<input type="time" id="s-hour" value="${S.sec.hour}"></label><label>Temas que quiero en el resumen, uno por línea<textarea id="s-topics" rows="3" placeholder="Pagos de Amazon&#10;Facturas">${esc(S.sec.topics)}</textarea></label><label>Autonomía de Volta<select id="s-auto">${[['poco', tr('Me pregunta antes de cada cambio')], ['medio', tr('Cambia mi agenda y pregunta antes de tocar Google')], ['todo', tr('Lo hace todo y me avisa')]].map(([k, t]) => `<option value="${k}" ${k === S.me.auto ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${mas('inic', tr('Cuándo toma la iniciativa'), [['d', tr('Cada mañana, al abrir AV, enseñarme «Mi día» con citas, correos, tareas y metas repartidos por horas.')], ['m', tr('Por la mañana, preparar el resumen y revisar el día con IA. Las propuestas de correo se aceptan una a una.')], ['c', tr('Al acabar el día: qué has hecho y qué pasa a mañana.')], ['s', tr('El domingo por la tarde: revisión de la semana y tres objetivos nuevos.')], ['a', tr('Al empezar un mes: qué cumpliste en el anterior y qué toca ahora.')], ['g', tr('Si una meta se para: una pregunta al día como mucho, sin IA.')]].map(([k, t]) => `<label class="chk"><input type="checkbox" id="s-mom-${k}" ${S.me.mom[k] ? 'checked' : ''}><span>${t}</span></label>`).join(''))}<label class="chk"><input type="checkbox" id="s-read" ${S.sec.read ? 'checked' : ''}><span>Permitir que la IA lea mis correos. El texto de los correos se envía a la IA que hayas elegido. Volta no puede enviar ni borrar correos.</span></label>${mas('sabe', tr('Lo que Volta sabe de mí'), `<ul>${S.me.sabe.map((x, i) => tr`<li><label>${esc(x)}</label><button class="x" data-sabe="${i}" aria-label="Olvidar">×</button></li>`).join('') || tr('<li class="no">Todavía nada. Irá aprendiendo de lo que le cuentes.</li>')}</ul>`)}<p class="note">El secretario trabaja mientras AV está abierta o atenta junto al reloj.</p>`,
    idioma: () => tr`<p>Elige el idioma de toda la aplicación. Al cambiarlo, AV se vuelve a abrir en un momento.</p><div class="idiomas">${IDIOMA.lista.map(([k, n, l]) => `<button class="soft" data-idioma="${k}" lang="${l}" aria-pressed="${k === IDIOMA.cod}">${n}</button>`).join('')}</div><p class="note">Lo que tú has escrito se queda como está. La IA y Don Sol te hablarán en el idioma que elijas; su voz depende de las que tenga instaladas tu ordenador.</p>`,
    avisos: atentaPane, movil: movilPane, datos: dataPane, copias: copiasPane
  })[tab]() + cab(suyas.slice(aqui));
}
async function useAccount(p) { await api.aiUse(p); if (who() === 'no') S.ai = p; save(); await refreshConf(); if (S.relevo === undefined) ofreceRelevo(); }
function waitLogin(p) { // espera a que la persona termine en el navegador
  clearInterval(poll); let n = 0; poll = setInterval(async () => { if (++n > 100) return clearInterval(poll); const c = await api.aiCheck().catch(() => null); if (!c?.[p].on || !poll) return; clearInterval(poll); poll = null; paneMsg = ''; if (c[p].pago) { await refreshConf(); if ($('set').open) drawPane(); return; } /* se paga por uso: antes, el aviso y el botón */ await useAccount(p); if ($('set').open) drawPane(); say(tr`Tu cuenta de ${AIS[p]} ya está conectada.`); }, 4000);
}
async function refreshConf() { conf = await api.cfg(); accounts = conf.google.calendars ?? conf.google.accounts; drawWho(); if ($('set').open) drawPane(); drawDay(); drawSec(); }
async function doing(b, fn) { const t = b.textContent; b.disabled = true; b.textContent = tr('Un momento…'); paneMsg = ''; try { await fn(); } catch (e) { paneMsg = e.message; } b.disabled = false; b.textContent = t; await refreshConf(); drawPane(); }
async function ponIdioma(k) { if (k === IDIOMA.cod) return; if (busy) await halt(); if (!S.onb || save(true) !== false) try { await api.language(k); } catch (e) { paneMsg = e.message; if ($('set').open) drawPane(); } }
const useAI = p => { if (who() === 'no') { S.ai = p; save(); } };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.id === 'settings') { tab = 'yo'; paneMsg = ''; openSettings(); } else if (b.id === 'setclose') $('set').close(); else if (b.id === 'botclose') openBot(false); else if (b.id === 'refresh') secretary(true);
  else if (d.idioma) ponIdioma(d.idioma);
  else if (d.tab) { tab = d.tab; paneMsg = ''; if (/^(datos|copias)$/.test(tab)) loadCopies(); drawPane(); (b.closest('#tabs') ? $('tabs') : $('pane')).querySelector(`[data-tab=${tab}]`).focus(); }
  else if (d.who) { S.ai = d.who; save(); drawWho(); } else if (d.say) talk(d.say);
  else if (d.sy || d.sn) { const k = acepta(d.sy || d.sn, !!d.sy); if (k) goTo(k); }
  else if (d.alogin) doing(b, async () => { await api.aiLogin(d.alogin); waitLogin(d.alogin); throw new Error(tr('Se ha abierto una ventana. Entra en tu cuenta y vuelve aquí: se conecta sola.')); });
  else if (d.ause) doing(b, () => useAccount(d.ause)); else if (d.acheck !== undefined) doing(b, () => api.aiCheck());
  else if (d.sabe) { S.me.sabe.splice(+d.sabe, 1); save(); drawPane(); }
  else if (d.ailocal !== undefined) doing(b, async () => { await api.aiConnect('local', ''); useAI('local'); });
  else if (d.aidel) doing(b, () => api.aiRemove(d.aidel)); else if (d.aiwake) doing(b, () => api.aiWake(d.aiwake));
  else if (b.id === 'again') { $('set').close(); if (!S.goals.length) return startOnb(); openBot(); say(tr`Ya tienes ${S.goals.length} ${S.goals.length === 1 ? tr('meta') : 'metas'}, con su progreso. ¿Qué hago con ellas?`, [[tr('Conservarlas y añadir nuevas'), () => startOnb('mas')], [tr('Empezar de cero'), async () => { try { await api.copy('antes-de-rehacer'); startOnb(); } catch (x) { say(tr`No he podido hacer la copia de seguridad, así que no toco nada. ${x.message}`); } }], [tr('Cancelar'), () => { }]]); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'cf') { const t = $('ct').value; if (busy) return void (t.trim() && say(tr('Sigo con lo anterior. ¿Lo dejo?'), [[tr('Parar'), halt], [tr('Esperar'), () => { }]])); $('ct').value = ''; talk(t); }
  else if (e.target.dataset.key) { const p = e.target.dataset.key, k = $('k-' + p).value; if (k.trim()) doing(e.target.querySelector('button'), async () => { await api.aiConnect(p, k); useAI(p); }); }
});
document.addEventListener('change', e => {
  const el = e.target, v = el.value;
  if (el.dataset.model) api.aiModel(el.dataset.model, v).then(refreshConf); else if (el.id === 'ia-relevo' || el.id === 'ia-pago') { S[el.id === 'ia-pago' ? 'relevoPago' : 'relevo'] = +el.checked; save(); }
  else if (el.id === 's-from' && v) S.me.from = v; else if (el.id === 's-to' && v) S.me.to = v; else if (el.id === 's-hour' && v) S.sec.hour = v; else if (el.id === 's-auto') S.me.auto = v; else if (el.id.startsWith('s-mom-')) S.me.mom[el.id.slice(-1)] = el.checked; else if (el.id === 's-read') { S.sec.read = el.checked; if (!el.checked) cleanTalk(); }
  if (el.id.startsWith('s-')) { save(); drawSec(); }
});
document.addEventListener('input', e => { if (e.target.id === 's-name') S.me.name = e.target.value.trim(); else if (e.target.id === 's-topics') S.sec.topics = e.target.value; else return; save(); });

function greet(first) {
  const h = new Date().getHours(), hi = `${h < 6 || h > 20 ? tr('Buenas noches') : h < 14 ? tr('Buenos días') : tr('Buenas tardes')}${S.me.name ? IDIOMA.coma + S.me.name : ''}.`;
  const aviso = !$('bubble').hidden; /* un aviso a la vista no se tapa: «Mi día» sale después, en un rato de calma (moments) */ if (!first && !aviso && tocaDia()) abreDia(); else openBot(first || !!overdue().length || aviso); if (first) say(tr`${hi} Soy Volta. Don Sol cuida tu tablero y yo te ayudo con la agenda. Ya tienes un primer objetivo para esta semana.\n\nPuedes escribirme cosas como «recuérdame llamar mañana a las 10». Si me cierras, me quedo volando en la esquina.`, [[tr('Conectar Google'), () => { tab = 'google'; openSettings(); }]]);
  else say(hi + '\n\n' + summary(), lateButtons());
}
async function live() {
  await refreshConf(); checkPhotos().then(t => t && message(t)); newsOnce(); checkVersion(); setInterval(checkVersion, 864e5); setInterval(remind, 3e4); setTimeout(() => { if (S.onb) moments(); }, 2e4);
  await api.aiCheck().catch(() => { }); await refreshConf(); if (S.onb) { offerAccount(); if (S.relevo === undefined) ofreceRelevo(); } // primero la cuenta: sin ella, el resumen de la mañana saldría sin IA
  secretary().then(() => setTimeout(initiative, 6e4)); setInterval(() => secretary().then(initiative), 6e5);
}
let offered = false;
function offerAccount() { // si ya usa Claude en este ordenador, basta con decir que sí
  if (offered || who() !== 'no' || S.noai) return; offered = true; const c = conf.cuentas.cuenta.on ? 'cuenta' : conf.cuentas.codex.on ? 'codex' : '', n = AIS[c];
  if (c) say(tr`He encontrado tu cuenta de ${n} en este ordenador. ¿La uso para pensar por mi cuenta? A ${n} se le envía lo que hablemos, tu agenda, tus metas, lo que recuerdo de ti y las posiciones de tu carta natal.` + (c === 'cuenta' && conf.cuentas.cuenta.pago ? ' ' + tr('Claude Code está usando una clave API: Anthropic cobra por cada uso.') : ''), [[tr('Sí, úsala'), async () => { try { await useAccount(c); say(tr('Perfecto. Ya puedes hablarme con normalidad.')); } catch (e) { say(e.message); } }], [tr('No'), () => { S.noai = true; save(); }]]);
  else say(tr('Para pensar por mi cuenta necesito una IA. Puedes usar Claude Code o Codex con tu propio plan, una clave API o una IA local gratis.'), [[tr('Conectar una IA'), () => { tab = 'ia'; openSettings(); }], [tr('Más tarde'), () => { S.noai = true; save(); }]]);
}
function newsOnce() { if (S.llegada) return arrived(); if (!S.nuevo) return; delete S.nuevo; save(true); openBot(); say(tr('Tengo novedades: puedo cambiar los dibujos de tu vision board por fotos reales y calcular tu carta natal.'), [...(S.goals.some(g => !g.p) ? [[tr('Buscar fotos reales'), () => fillPhotos()]] : []), [tr('Mi carta natal'), () => openChart()]]); }
