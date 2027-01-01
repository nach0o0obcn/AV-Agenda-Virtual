'use strict';
// Don Sol con IA, siempre opcional: unas preguntas a partir de lo que la persona ha escrito y una propuesta que revisa antes de crear nada.
// Las respuestas no se guardan. Los datos de nacimiento, la carta y el diario de Don Sol no se envían.
const iaLista = () => main() !== 'no' ? main() : S.noai ? '' : conf.cuentas?.cuenta.on && !conf.cuentas.cuenta.pago ? 'cuenta' : conf.cuentas?.codex.on ? 'codex' : '';
const afinarMetas = () => A.pick.map(id => { const a = area(id), v = A.ans[id] || {}, m = typeof a[6] === 'function' ? a[6](+v.n || 0) : a[6]; return { id, area: a[1], meta: v.q, por_que: v.w || '', que_la_frena: v.obstacle || '', primer_paso: v.tiny || '', fecha: v.f || '', medida: Array.isArray(m) ? 'pasos' : m.k, ...(!Array.isArray(m) && { cantidad: m.t, unidad: m.u }) }; });
const afinarInfo = tipo => ({ entrevista: tipo, hoy: now, persona: { le_da_fuerzas: A.yo.fuerza || '', la_suele_frenar: A.yo.freno || '', rinde_mejor: A.yo.rinde || '' }, ...(A.modo === 'mas' && { metas_que_ya_tiene: S.goals.map(g => g.n) }), metas: afinarMetas() });
function afinar() { // si cambia lo escrito antes, las preguntas ya no valen
  const k = JSON.stringify(afinarMetas()); if (A.af?.k !== k) A.af = { k, fase: '', preg: [], resp: {}, prop: null, kr: '', wait: '', fail: '', n: 0 }; return A.af;
}
const afinada = id => { const f = A.af; return A.ia && f?.k === JSON.stringify(afinarMetas()) && f.prop?.find(m => m.id === id && m.ok) || null; };

function afinarHtml() {
  const f = afinar(), n = AIS[A.ia], nueva = main() === 'no', fallo = f.fail ? tr`<p class="err" role="alert">${esc(f.fail)} Puedes probar otra vez o seguir sin IA.</p>` : '';
  if (f.wait) return [tr('Dame un momento'), esc(f.wait), tr('<div class="row" style="margin:0" role="status"><button type="button" class="soft" id="af-stop">Parar</button></div>')];
  if (f.fase === 'preg') return [tr('Cuéntame un poco más'), tr('Responde solo a lo que te apetezca, con tus palabras.'), f.preg.map((q, i) => `<label class="afq"><small>${esc(A.ans[q.id].q)}</small>${esc(q.p)}<textarea rows="3" maxlength="800" data-afr="${i}" placeholder="${esc(q.h || tr('Opcional'))}">${esc(f.resp[i] || '')}</textarea></label>`).join('') + fallo + (f.fail ? tr('<div class="row" style="margin:0"><button type="button" class="soft" id="af-retry">Probar otra vez</button></div>') : '')];
  if (f.fase === 'prop') return [tr('Así quedarían tus metas'), tr('Cambia lo que quieras. Si desmarcas una, se queda como la escribiste.'), `<div id="afp">${f.prop.map((m, i) => tr`<fieldset class="afp"><label class="chk"><input type="checkbox" data-afo="${i}" ${m.ok ? 'checked' : ''}><b>${esc(A.ans[m.id].q)}</b></label><label>Cómo será<textarea rows="2" maxlength="200" data-afx="${i}">${esc(m.x)}</textarea></label>${m.t || m.pt ? tr`<label>Primer paso, de 15 minutos<input type="text" maxlength="100" data-aft="${i}" value="${esc(m.t)}"></label>` : ''}${m.s.length ? tr`<label>Pasos, uno por línea<textarea rows="${Math.min(6, m.s.length + 1)}" maxlength="900" data-afs="${i}">${esc(m.s.join('\n'))}</textarea></label>` : ''}${m.e ? tr`<small>Foto que buscaré: ${esc(m.e)}</small>` : ''}</fieldset>`).join('')}</div>`];
  return [tr('¿Te hago unas preguntas más?'), tr('Con ayuda de la IA puedo preguntarte por lo que has contado, y proponerte pasos y fotos más tuyos. Es opcional.'), tr`<button type="button" class="soft" id="af-go">${nueva ? tr`Usar mi cuenta de ${n} y hacerme las preguntas` : tr('Sí, hazme las preguntas')}</button><p class="note">A ${n} se le envían las metas que acabas de escribir, por qué te importan, lo que te frena, cuándo rindes mejor, qué te da fuerzas y lo que respondas${A.modo === 'mas' ? tr(', con los nombres de las metas que ya tienes') : ''}. Tu fecha y tu lugar de nacimiento no.${nueva ? tr` Volta también usará esa cuenta para ayudarte: se le enviará lo que habléis, tu agenda, tus metas, lo que recuerde de ti y las posiciones de tu carta natal. Puedes dejar de usarla en Ajustes, IA.` : ''}</p>${fallo}`];
}
const afinarBoton = () => A.af?.fase === 'preg' && A.af.fail ? tr('Seguir sin IA') : ({ '': tr('Seguir sin preguntas'), preg: tr('Ver la propuesta'), prop: tr('Seguir') })[A.af?.fase || ''];
function afinarGuarda() {
  const f = A.af, l = k => $('onb').querySelectorAll(`[data-${k}]`); if (!f) return;
  l('afr').forEach(t => { f.resp[t.dataset.afr] = t.value.trim(); }); l('afo').forEach(c => { f.prop[c.dataset.afo].ok = c.checked; }); l('afx').forEach(t => { f.prop[t.dataset.afx].x = t.value.trim(); }); l('aft').forEach(t => { f.prop[t.dataset.aft].t = t.value.trim(); });
  l('afs').forEach(t => { f.prop[t.dataset.afs].s = t.value.split('\n').map(x => x.trim().slice(0, 120)).filter(Boolean).slice(0, 12); });
}
async function afinarPide(texto, fn) { // enseña la espera; si falla o se para, lo escrito sigue ahí
  const f = A.af, n = ++f.n; f.wait = texto; f.fail = ''; drawOnb(); const vale = () => A?.af === f && f.n === n;
  try { const r = await fn(); if (!vale()) return; f.wait = ''; r(f); } catch (e) { if (!vale()) return; f.wait = ''; f.fail = e.message; } if (!$('onb').hidden) drawOnb();
}
const corto = (x, n) => typeof x === 'string' ? x.trim().replace(/\s+/g, ' ').slice(0, n) : '';
const afinarPregunta = () => afinarPide(tr('Leo lo que has escrito y preparo unas preguntas para ti. Puede tardar un minuto.'), async () => {
  if (main() === 'no') await useAccount(A.ia); const r = await api.solAsk(turno(), afinarInfo('preguntas'));
  const l = (Array.isArray(r.preguntas) ? r.preguntas : []).filter(q => A.pick.includes(q?.meta) && corto(q.pregunta, 240)).slice(0, 4).map(q => ({ id: q.meta, p: corto(q.pregunta, 240), h: corto(q.ayuda, 160) })); if (!l.length) throw new Error(tr('Ahora no se me ocurre ninguna pregunta.'));
  return f => { f.preg = l; f.resp = {}; f.prop = null; f.kr = ''; f.fase = 'preg'; };
});
const afinarPropone = kr => afinarPide(tr('Uno tus respuestas con tus metas y pienso qué foto merece cada una.'), async () => {
  const f = A.af, r = await api.solRefine(turno(), { ...afinarInfo('afinar'), respuestas: f.preg.map((q, i) => ({ meta: q.id, pregunta: q.p, respuesta: f.resp[i] || '' })).filter(x => x.respuesta) });
  const l = afinarMetas().flatMap(g => { const m = (Array.isArray(r.metas) ? r.metas : []).find(m => m?.id === g.id), t = (x, n, max) => (Array.isArray(x) ? x : []).map(y => corto(y, n)).filter(Boolean).slice(0, max); return m && corto(m.descripcion, 200) ? [{ id: g.id, ok: true, x: corto(m.descripcion, 200), pt: !g.primer_paso, s: g.medida === 'pasos' ? t(m.pasos, 120, 8) : [], t: g.primer_paso ? '' : corto(m.primer_paso, 100), e: corto(m.escena, 200), q: t(m.busquedas, 80, 4) }] : []; }); if (!l.length) throw new Error(tr('No he sabido mejorar tus metas con esto.'));
  return f => { f.prop = l; f.kr = kr; f.fase = 'prop'; };
});
function afinarSigue() { // verdadero mientras quede algo que hacer en esta página
  const f = A.af; if (f.wait) return true; if (!f.fase) { f.prop = null; f.kr = ''; } if (f.fase !== 'preg') return false; const kr = JSON.stringify(f.resp);
  if (!Object.values(f.resp).some(Boolean)) { f.prop = null; return false; } if (f.fail) { f.fail = ''; f.prop = null; f.kr = ''; return false; }
  if (f.prop && f.kr === kr) { f.fase = 'prop'; drawOnb(); } else afinarPropone(kr); return true;
}
function afinarAtras() { const f = A.af; if (!f?.fase) return false; f.fail = ''; f.fase = f.fase === 'prop' ? 'preg' : ''; drawOnb(); return true; }
document.addEventListener('click', e => {
  const id = e.target.closest('#onb button')?.id; if (id === 'af-go') { if (A.af.preg.length && !A.af.fail) { A.af.fase = 'preg'; drawOnb(); } else afinarPregunta(); }
  else if (id === 'af-retry') { keep(); afinarPropone(JSON.stringify(A.af.resp)); } else if (id === 'af-stop') { A.af.n++; A.af.wait = ''; api.aiStop().catch(() => { }); drawOnb(); }
});
