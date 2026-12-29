'use strict';
// Lo que el iPhone ve y puede hacer. La conversación es la misma: el teléfono enseña los mensajes de Volta y pulsa sus botones.
const VARS = ['--ac', '--card', '--ink', '--sub', '--line', '--soft', '--top', '--wall'];
// Solo estos botones de Volta salen en el teléfono. Los que abren una pantalla, conectan cuentas o borran datos se quedan en el ordenador.
const EN_MOVIL = /^(Sí, (hazlo|búscale hueco|empiezo con 10 minutos)|Deshacer|Parar|Ponerlo en la agenda|Pasar (lo atrasado a hoy|las? pendientes? a mañana)|Traer lo que quedó pendiente|Hecho|He avanzado algo|Me he atascado|Esta semana no puedo|Es demasiado grande|No tengo tiempo|No me apetece|Depende de otra persona)$/, CIERRAN = /^(No|Ahora no|Dejarlo así|Está bien|Esperar)$/;
const botones = d => { const l = [...d.querySelectorAll('.row button')]; return l.some(b => EN_MOVIL.test(b.textContent)) ? l.filter(b => EN_MOVIL.test(b.textContent) || CIERRAN.test(b.textContent)) : []; };
const EN_PC = ['Escribir el paso', 'Hacer la revisión']; // decisiones que abren una pantalla del ordenador
let qrMovil = null, midN = 0;
const mensajes = () => [...$('log').children].slice(-40).map(d => { d.dataset.mid ||= ++midN; const c = d.cloneNode(true), f = c.querySelector(':scope > small'); c.querySelector('.row')?.remove(); f?.remove(); return { id: +d.dataset.mid, yo: d.classList.contains('me'), de: f?.textContent || '', t: c.textContent, b: botones(d).map(b => b.textContent) }; });
const MOVIL = {
  estado: () => {
    const cs = getComputedStyle(document.documentElement), dia = k => [...on(k).map(t => ({ id: t.id, k, x: t.x, h: t.h, ok: t.done.includes(k), m: goal(t.m)?.n || '' })), ...evOn(k).map(e => ({ x: e.x, h: e.h, cita: true }))].sort((a, b) => a.h < b.h ? -1 : a.h > b.h ? 1 : 0);
    const oscuro = document.documentElement.dataset.light === 'night', tema = Object.fromEntries(VARS.map(v => [v, cs.getPropertyValue(v).trim()])); tema['--ac2'] = oscuro ? '#e1d8ff' : tema['--ac'];
    return { tema, oscuro, nombre: S.me.name, listo: S.onb && $('onb').hidden, hoy: now, fecha: fmt(date(now), LONG), ocupado: busy,
      dias: [0, 1, 2, 3, 4, 5, 6].map(NEXT).map(k => ({ k, t: k === now ? 'Hoy' : fmt(date(k), LONG), l: dia(k) })), tarde: overdue().map(t => ({ id: t.id, k: t.d, x: t.x, h: '', ok: false, m: nice(t.d) })),
      obj: PER.map(([p, t]) => ({ p, t, l: goalsOf(p).map((o, i) => ({ i, x: o[0], ok: !!o[1], m: goal(o[3]?.m)?.n || '' })) })),
      metas: S.goals.map(g => ({ id: g.id, n: g.n, x: g.x || '', foto: g.p || '', p: progress(g)[0], t: progress(g)[1], paso: nextOf(g)?.x || '', mes: ofGoal(g, thisMonth())?.[0] || '' })), estados: S.goals.map(g => { const e = estado(g); return { id: g.id, k: e.k, t: e.t, y: e.y }; }), equipo: [[EQUIPO.sec, resumenSec()], [EQUIPO.metas, resumenMetas()]], pide: pide().slice(0, 8).map(n => ({ id: n.id, ag: EQUIPO[n.ag], x: n.x, sub: n.sub, b: n.a.map(a => a[0]).filter(t => !EN_PC.includes(t)), pc: n.a.some(a => EN_PC.includes(a[0])) })), chat: mensajes() };
  },
  hablar: m => { const t = str(m.t, 'el mensaje', 2000); if (busy) throw new Error('Sigo con lo anterior. Espera un momento o pulsa «Parar».'); if (!S.onb || !$('onb').hidden) throw new Error('Termina primero las preguntas de inicio en el ordenador.'); talk(t); },
  boton: m => { const d = $('log').querySelector(`[data-mid="${+m.m}"]`), b = d && botones(d).find(b => b.textContent === m.b); if (!b) throw new Error('Ese botón ya no está disponible.'); b.click(); },
  tarea: m => { const t = S.tasks.find(t => t.id === m.id); if (!t || !isDate(m.k) || !occurs(t, m.k)) throw new Error('Esa tarea ya no está.'); setDone(t, m.k, !!m.ok); paint(); },
  objetivo: m => { const o = PER.some(([p]) => p === m.p) && goalsOf(m.p)[m.i]; if (!o || o[0] !== m.x) throw new Error('Ese objetivo ha cambiado.'); setObj(o, !!m.ok); paint(); },
  nueva: m => { addTask(str(m.x, 'la tarea', 160), isDate(m.d) ? m.d : now, isHour(m.h) ? m.h : ''); paint(); },
  mando: m => { if (!$('onb').hidden) throw new Error('Termina primero las preguntas de inicio en el ordenador.'); if (EN_PC.includes(m.b)) throw new Error('Eso se hace en el ordenador.'); pulsa(String(m.id), String(m.b)); },
  parar: () => { halt(); },
  emparejado: async () => { qrMovil = null; await refreshConf(); say('Tu teléfono ya está conectado. Ábrelo desde allí cuando quieras; yo sigo aquí.'); }
};
api.onPhone((op, m) => { if (!Object.hasOwn(MOVIL, op)) throw new Error('Eso no se puede hacer desde el teléfono.'); return MOVIL[op](m || {}); });
function movilPane() {
  const m = conf.movil || {}, dev = (m.dev || []).map(d => `<li><label>${esc(d.n)}<br><small>Conectado el ${new Date(d.t).toLocaleDateString('es-ES')}${d.u ? '. Último uso: ' + new Date(d.u).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</small></label><button class="x" data-mdel="${d.id}" aria-label="Desconectar ${esc(d.n)}">×</button></li>`).join('');
  return `<p>Habla con Volta y mira tu agenda desde el iPhone. Todo sigue en este ordenador, que tiene que estar encendido, sin suspender y con AV abierta. El teléfono puede ver y cambiar tu agenda y tus metas, y leer lo que Volta te cuenta aquí, también del correo.</p>
  <h3>1. Une los dos aparatos</h3>${m.red ? '<p class="okk">Tailscale está encendido en este ordenador.</p>' : `<p>Instala Tailscale en este ordenador y en el iPhone, y entra con la misma cuenta en los dos. Crea una conexión privada y cifrada entre ellos, en casa y fuera.</p><div class="row" style="margin:0"><button class="soft" data-open="tailscale">Descargar Tailscale</button><button class="soft" id="mcheck">Ya está, comprobar</button></div>`}
  <h3>2. Permite la conexión</h3><label class="chk"><input type="checkbox" id="m-on" ${m.on ? 'checked' : ''}><span>Dejar que mis teléfonos emparejados entren en esta agenda.</span></label><label class="chk"><input type="checkbox" id="m-despierto" ${m.despierto ? 'checked' : ''}><span>Evitar que el ordenador se suspenda solo mientras la aplicación está abierta. Al cerrar la tapa de un portátil se suspende igual.</span></label>${m.err ? `<p class="err">${esc(m.err)}</p>` : ''}
  ${m.on && m.listo ? `<h3>3. Empareja el iPhone</h3>${qrMovil ? `<div class="qr">${qrMovil.svg}</div><ol><li>Con Tailscale encendido en el iPhone, abre la cámara y apunta al código.</li><li>Toca el enlace y pulsa «Conectar este iPhone».</li><li>En Safari, pulsa Compartir y «Añadir a pantalla de inicio».</li></ol><p class="note">El código sirve una vez y dura cinco minutos. No lo compartas.</p>` : '<button class="go" id="mqr">Enseñar el código</button>'}` : ''}
  ${dev ? `<h3>Teléfonos conectados</h3><ul>${dev}</ul><p class="note">Si pierdes un teléfono, quítalo aquí y dejará de tener acceso.</p>` : ''}`;
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'mcheck') doing(b, async () => { conf = await api.cfg(); if (!conf.movil.red) throw new Error('Todavía no veo Tailscale encendido en este ordenador.'); }); else if (b.id === 'mqr') doing(b, async () => { const q = qrMovil = await api.phonePair(); setTimeout(() => { if (qrMovil === q) { qrMovil = null; if (tab === 'movil' && $('set').open) drawPane(); } }, q.t - Date.now()); }); else if (b.dataset.mdel) doing(b, () => api.phoneRemove(b.dataset.mdel)); });
document.addEventListener('change', e => { const k = { 'm-on': 'on', 'm-despierto': 'despierto' }[e.target.id]; if (k) { if (k === 'on') qrMovil = null; api.phoneSet(k, e.target.checked).catch(x => { paneMsg = x.message; }).then(refreshConf); } });
