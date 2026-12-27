'use strict';
// Entrevista del vision board: preguntas abiertas de especialistas. La IA las sigue con otras a medida, entiende las respuestas y propone las metas y sus fotos.
const GUIA = [
  ['e0', 'Coach de vida', 'Es 31 de diciembre de 2027 y ha sido un gran año. ¿Qué ha pasado en tu vida?', 'Cuéntalo como si ya lo hubieras vivido, con todo el detalle que quieras.', 'He viajado a Islandia con mi hermana, trabajo más tranquilo y…'],
  ['e1', 'Psicología positiva', 'Describe un día perfecto de esa vida, desde que te despiertas hasta que te acuestas.', 'Dónde estás, qué ves por la ventana, con quién hablas, qué haces. De aquí salen muy buenas imágenes.', 'Me despierto con luz, desayuno en la terraza y…'],
  ['e2', 'Trabajo y dinero', '¿Cómo te gustaría que fueran tu trabajo y tu dinero este año?', 'Si tienes una cifra o una fecha en mente, dila: servirá para medir la meta.', 'Quiero ahorrar 3.000 € y tener las tardes libres…'],
  ['e3', 'Bienestar', '¿Cómo quieres sentirte en tu cuerpo y con tu energía? ¿Qué te gustaría ser capaz de hacer?', 'Piensa en lo que te apetece, no en lo que crees que deberías.', 'Subir una montaña sin parar cada diez minutos…'],
  ['e4', 'Relaciones y disfrute', '¿Con quién quieres vivir más momentos? ¿Qué lugares o experiencias te hacen ilusión?', 'Los nombres de los sitios ayudan a encontrar la foto exacta.', 'Cenas largas con mis amigos, volver a Cádiz…'],
  ['e5', 'Dirección de arte', 'Cierra los ojos: tu vision board ya está hecho. ¿Qué imágenes, lugares y colores ves en él?', 'Describe las fotos como se las contarías a alguien que va a buscarlas por ti.', 'El mar al atardecer, una casa blanca con plantas…']
].map(([id, e, p, h, ej]) => ({ id, e, p, h, ej }));
const MAS = [{ id: 'e6', e: 'Coach de vida', p: '¿Qué más quieres conseguir o vivir este año?', h: 'Cuenta lo que imaginas y por qué te importa. Crearé las metas y buscaré sus fotos.', ej: 'Me gustaría aprender a cocinar para invitar a mi familia…' }];
const guia = () => A.modo === 'mas' ? MAS : GUIA, pregunta = id => [...guia(), ...A.sig].find(q => q.id === id);
const contado = l => l.map(q => ({ especialista: q.e, pregunta: q.p, respuesta: (A.resp[q.id] || '').trim() })).filter(x => x.respuesta), firma = l => JSON.stringify(contado(l));
const quien = () => ({ nombre: A.name, ...Object.fromEntries(Object.entries(A.yo).filter(x => x[1])), ...(!A.modo ? {} : { ya_conoces: person(false).trim(), metas_actuales: S.goals.map(g => g.n) }) });
function guion() { if (!A.modo) { S.guion = { r: A.resp, s: A.sig, k: A.kSig, name: A.name, yo: A.yo }; save(true); } } // borrador: si se cierra la aplicación, lo escrito no se pierde
const preguntaHtml = q => [q.p, q.h, `<p class="esp">${esc(q.e)}</p><label class="sr" for="o-r">Tu respuesta</label><textarea id="o-r" rows="6" maxlength="1500" placeholder="${esc(q.ej ? 'Por ejemplo: ' + q.ej : 'Escribe con libertad')}">${esc(A.resp[q.id] || '')}</textarea><p class="note">Responde con tus palabras; no hay respuestas malas. Si alguna no va contigo, déjala en blanco.</p>`];

async function pensar(msg, fn) { // enseña la espera y, si falla, deja reintentar o seguir sin IA
  const mine = A; A.wait = msg; A.fail = ''; drawOnb(); let ok = false;
  try { await fn(); ok = true; } catch (e) { mine.fail = e.message; }
  mine.wait = ''; if (A !== mine || $('onb').hidden) return false; if (!ok) drawOnb(); return ok;
}
const esperaHtml = () => `<div class="who">${robot()}<div role="status"><h2>Dame un momento</h2><p>${esc(A.wait)}</p></div></div><div class="row" style="margin:0"><button type="button" class="soft" id="o-stop">Parar</button></div>`;
const falloHtml = () => A.fail ? `<p class="err" role="alert">${esc(A.fail)}</p><div class="row" style="margin:0"><button type="button" class="soft" id="o-manual">Elegir las áreas yo, sin IA</button></div>` : '';
async function seguirEntrevista() { // tras las preguntas de base: las que haría un especialista al oír estas respuestas
  const k = firma(guia()); if (A.kSig === k) return true;
  return pensar('Leo tus respuestas con calma y preparo unas preguntas pensadas para ti. Puede tardar un minuto.', async () => {
    const mine = A, r = await api.interview(main(), { hoy: now, persona: quien(), entrevista: contado(guia()) }), l = (Array.isArray(r.preguntas) ? r.preguntas : []).filter(q => typeof q?.pregunta === 'string' && q.pregunta.trim()).slice(0, 4);
    for (const q of mine.sig) delete mine.resp[q.id]; mine.sig = l.map((q, i) => ({ id: 's' + i, e: String(q.especialista || 'Coach de vida').slice(0, 40), p: q.pregunta.trim().slice(0, 240), h: String(q.ayuda || '').slice(0, 240) })); mine.kSig = k; if (A === mine) guion();
  });
}
async function proponer(cambio = '') {
  const k = firma([...guia(), ...A.sig]); if (A.prop && A.kProp === k && !cambio) return true;
  return pensar(cambio ? 'Rehago la propuesta con lo que me has dicho.' : 'Convierto lo que me has contado en metas y pienso qué foto merece cada una.', async () => {
    const mine = A, r = await api.vision(main(), { hoy: now, tipo: A.modo === 'mas' ? 'añadir de 1 a 3 metas' : 'vision board completo', persona: quien(), entrevista: contado([...guia(), ...A.sig]), ...(cambio && { propuesta_anterior: A.prop, cambio_pedido: cambio }) }), l = metasDe(r); if (!l.length) throw new Error('Con esto aún no veo metas claras. Vuelve atrás y cuéntame un poco más.');
    mine.prop = l; mine.kProp = k;
  });
}
function metasDe(r) { // la propuesta de la IA se revisa antes de usarla
  const s = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '', max = A.modo === 'mas' ? 3 : 8;
  return (Array.isArray(r?.metas) ? r.metas : []).filter(m => s(m?.nombre, 60)).slice(0, max).map(m => {
    const n = +m.cantidad, k = ['euros', 'meses'].includes(m.medida) && n > 0 ? m.medida : 'pasos', st = (Array.isArray(m.pasos) ? m.pasos : []).map(x => s(x, 120)).filter(Boolean).slice(0, 8);
    return { n: s(m.nombre, 60), x: s(m.descripcion, 200), a: ART[m.dibujo] ? m.dibujo : 'aprender', k, t: k === 'pasos' ? 0 : n, u: s(m.unidad, 14) || (k === 'euros' ? '€' : 'veces'), s: st.length ? st : ['Dar el primer paso'], f: /^\d{4}-\d{2}-\d{2}$/.test(m.fecha) && !isNaN(date(m.fecha)) && m.fecha >= now ? m.fecha : '', si: s(m.obstaculo, 120), haz: s(m.plan, 120), e: s(m.escena, 200), q: (Array.isArray(m.busquedas) ? m.busquedas : []).map(x => s(x, 80)).filter(Boolean).slice(0, 4) };
  });
}
const propHtml = () => `<div id="o-prop">${A.prop.map((m, i) => `<div class="pm"><input type="text" maxlength="60" data-pn="${i}" aria-label="Nombre de la meta" value="${esc(m.n)}"><button type="button" class="x" data-px="${i}" aria-label="Quitar ${esc(m.n)}">×</button><p>${esc(m.x)}</p>${m.e ? `<small>Foto: ${esc(m.e)}</small>` : ''}</div>`).join('')}</div>
<label>¿Falta algo, o lo ves de otra manera?<textarea id="o-cambio" rows="2" maxlength="600" placeholder="Opcional. Por ejemplo: la casa es en el campo, no en la ciudad"></textarea></label><div class="row" style="margin:0"><button type="button" class="soft" id="o-rehacer">Rehacer con esto</button></div>
<label class="chk"><input type="checkbox" id="o-fotos" ${A.fotos ? 'checked' : ''}><span>Busca fotos reales en internet para mis metas. A los bancos de fotos solo van las palabras de búsqueda.</span></label>`;
const deProp = m => ({ id: uid(), n: short(m.n), x: [short(m.n) === m.n ? '' : m.n, m.x].filter(Boolean).join('. '), a: m.a, c: 0, m: Array(12).fill(''), f: m.f, mv: now, k: m.k, ...(m.k === 'pasos' ? { s: steps(m.s) } : { t: m.t, u: m.u, s: [] }), ...(m.si && m.haz ? { si: m.si, haz: m.haz } : {}), e: m.e, q: m.q });
const recordarEntrevista = () => { const l = contado([...guia(), ...A.sig]).map(x => ({ e: x.especialista, p: x.pregunta, r: x.respuesta })); S.me.historia = A.modo === 'mas' ? [...S.me.historia, ...l].slice(-30) : l; delete S.guion; };
document.addEventListener('click', async e => {
  const b = e.target.closest('#onb button'); if (!b) return;
  if (b.id === 'o-stop') api.aiStop(); else if (b.dataset.px) { keep(); A.prop.splice(+b.dataset.px, 1); drawOnb(); }
  else if (b.id === 'o-manual') { A.open = false; A.fail = ''; step = pages().indexOf('pick'); drawOnb(); }
  else if (b.id === 'o-rehacer') { const t = $('o-cambio').value.trim(); keep(); if (!t) return void ($('o-err').textContent = 'Escribe qué cambiarías.'); if (await proponer(t)) drawOnb(); }
});
