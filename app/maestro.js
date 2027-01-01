'use strict';
// Hablar con Don Sol: una enseñanza al día según el signo y el cielo real, un seguimiento semanal y su voz.
// Con IA conversa con libertad; sin ella responde con lo que sabe de memoria. La conversación se guarda en este ordenador y nunca pasa a Volta.
const SIGNOS = Object.keys(ZOD), ASPECTOS = [[0, 'conjunción'], [60, 'sextil'], [90, 'cuadratura'], [120, 'trígono'], [180, 'oposición']];
const FASES = [tr('Luna nueva'), tr('Luna creciente'), tr('Cuarto creciente'), tr('Gibosa creciente'), tr('Luna llena'), tr('Gibosa menguante'), tr('Cuarto menguante'), tr('Luna menguante')];
let mCielo = null, mEspera = 0, mFallo = '', mChips = null, mPaso = null; // mPaso: en qué pregunta va la revisión semanal sin IA
const maestro = () => { const s = S.sol ||= {}; s.charla ||= []; s.semanas ||= []; return s; };
const miSigno = () => S.me.carta?.planetas?.[0]?.s || (SIGNOS.includes(S.sol?.signo) ? S.sol.signo : '');
const conIA = () => main() !== 'no' && S.sol?.ia === 1;
const faseDe = c => FASES[Math.round(((pos(c, 'Luna').l - pos(c, 'Sol').l + 360) % 360) / 45) % 8];
async function cieloHoy() { if (mCielo?.d !== now) { const d = now; try { mCielo = { d, c: await api.chart({ fecha: d, hora: '', lugar: null }) }; } catch { mCielo = { d, c: null }; } } return mCielo.c; }
function transitos(hoy, natal) { // aspectos reales entre el cielo de hoy y la carta, del más exacto al menos; la Luna se deja fuera porque cambia en horas
  const l = []; for (const t of hoy.planetas) if (t.n !== 'Luna') for (const n of [...natal.planetas.filter(p => p.n !== 'Luna' || !p.o), ...(natal.asc ? [{ n: 'Ascendente', l: natal.asc.l }] : [])]) {
    const d = Math.abs((t.l - n.l + 540) % 360 - 180); for (const [g, x] of ASPECTOS) if (Math.abs(d - g) <= 2.5) l.push([Math.abs(d - g), `${t.n} en ${signs(t)} hace ${x} con tu ${n.n} natal (${Math.abs(d - g).toFixed(1)}° de margen)`]);
  } return l.sort((a, b) => a[0] - b[0]).slice(0, 8).map(x => x[1]);
}
function anotaCharla(q, x, extra) { const s = maestro(), m = { d: now, q, x: String(x).trim().slice(0, 3000), ...extra }; s.charla = [...s.charla, m].slice(-80); save(true); return m; }

/* La enseñanza de cada día: avanza una lección por cada día en que se abre, sin saltarse ninguna */
function ensenanza(cielo) {
  const s = maestro(), n = s.leccion || 0, [t, x, p] = LECCIONES[n % LECCIONES.length], yo = miSigno(), luna = cielo && pos(cielo, 'Luna');
  const hoy = luna ? tr`Hoy hay ${baja(faseDe(cielo))} en ${verSigno(luna)}.` + (yo && !luna.o ? ' ' + lunaContigo(luna.s, yo) : '') : '';
  return [t, x, yo && tr`Para ti, ${tr(yo)}: ${PARA_SIGNO[yo][(n + Math.floor(n / LECCIONES.length)) % 4]}`, hoy, tr`Para practicar hoy: ${baja1(p)}`].filter(Boolean).join('\n\n');
}
async function leccionDeHoy() { const s = maestro(); if (s.dia === now || !miSigno()) return; const c = await cieloHoy(); if (s.dia === now) return; const x = ensenanza(c); s.dia = now; s.tema = LECCIONES[(s.leccion || 0) % LECCIONES.length][0]; s.leccion = (s.leccion || 0) + 1; anotaCharla('sol', x, { t: tr('La enseñanza de hoy') }); }

/* Sin IA */
const FLEXION = { pl: x => x.replace(/a$/, '') + '\\p{L}{0,3}', ru: x => x.replace(/[аяи]$/, '') + '\\p{L}{0,3}', uk: x => x.replace(/[аи]$/, '') + '\\p{L}{0,3}', cs: x => x.replace(/e$/, '') + '\\p{L}{0,3}', fi: x => `${x}(?:\\p{L}{2,4})?|${x.replace(/us$/, 'uks')}\\p{L}{1,5}`, el: x => x.replace(/ς$/, 'ς?'), hu: x => x + '\\p{L}{0,4}', hr: x => x.replace(/a$/, '') + '\\p{L}{0,3}', sr: x => `(?:${x.replace(/а$/, '')}|${EN_LAT(x).replace(/a$/, '')})\\p{L}{0,3}`, sk: x => x.replace(/a$/, '') + '\\p{L}{0,3}', bn: x => x + '(?:ের|র|কে|তে|ে|ই|ও)?', mr: x => x.replace(/[ुूिी]$/, '[ुूिी]') + '(?:ा?(?:चा|ची|चे|च्या|ला|ने|वर|बद्दल|विषयी|मध्ये|त|शी))?', ta: x => x.replace(/்$/, '') + '(?:்|[வய]?(?:ை|ின்|ில்|ுக்கு)(?:[கசபத]்)?|)(?!\\s?(?:க்)?கிழமை)', te: x => /డు$/.test(x) ? x.replace(/డు$/, '') + '(?:డు|డి[\\p{L}\\p{M}]{0,3}|డే)' : x + '(?:ని|కి|లో)?', he: x => '[ובלמהשכ]{0,2}' + x }; // los planetas se declinan
const enPeligro = texto => HABLA.peligro.test(cifras(norm(texto))) || !!HABLA.peligroExacto?.test(texto.normalize('NFC').toLowerCase());
function memoria(texto) {
  const H = HABLA, t = cifras(norm(texto)), c = mCielo?.c, g = S.goals[S.sel], casa = H.casa.exec(t), nombra = (n, planeta) => { const x = norm(tr(n)); if ((n === 'Cáncer' || H.dudoso?.includes(n)) && !H.signo.test(t) && !t.includes(norm(tr`Háblame de ${tr(n)}`))) return false; /* en muchos idiomas es también la enfermedad; otros signos son palabras corrientes, como «pez» */ if (n === 'Urano' && IDIOMA.cod === 'el') return /(?<!\p{L})Ουραν[όο]ς?(?!\p{L})/u.test(texto.normalize('NFC')); /* con minúscula, «cielo» */ return /^(zh|zh-TW|ja|ko|ar|th)$/.test(IDIOMA.cod) ? t.includes(x) : LIM(planeta && FLEXION[IDIOMA.cod]?.(x) || (IDIOMA.cod === 'sr' ? `${x}|${EN_LAT(x)}` : x)).test(t); }, sg = SIGNOS.find(s => nombra(s)), pl = Object.keys(QUE_ES).find(p => p !== 'Sol' && p !== 'Luna' && nombra(p, true));
  if (enPeligro(texto)) return pideAyuda();
  const mio = Mural.respuesta(texto) || texto === tr('¿Cómo puedo sentirme hoy?') && lecturaTexto(); if (mio) return mio;
  if (casa && +casa[1] >= 1 && +casa[1] <= 12) return tr`La casa ${casa[1]} habla de ${CASAS[casa[1] - 1]}.${S.me.carta?.asc ? tr` En tu carta ${(l => l.length ? tr`viven ahí ${l.join(IDIOMA.coma)}` : tr('no vive ahí ningún planeta, y eso solo quiere decir que el tema no hace ruido'))(S.me.carta.planetas.filter(p => p.c === +casa[1]).map(p => tr(p.n)))}.` : ''}`;
  if (pl) { const n = S.me.carta && pos(S.me.carta, pl), h = c && pos(c, pl); return tr`${tr(pl)} habla de ${QUE_ES[pl]}.${n ? tr` En tu carta está en ${verSigno(n)}.` : ''}${h ? tr` Hoy camina por ${verSigno(h)}${h.r ? tr(', retrógrado: tiempo de revisar') : ''}.` : ''}`; }
  if (H.luna.test(t)) return c ? tr`Hoy hay ${baja(faseDe(c))} en ${verSigno(pos(c, 'Luna'))}. ${miSigno() && !pos(c, 'Luna').o ? lunaContigo(pos(c, 'Luna').s, miSigno()) : tr('La Luna habla de lo que necesitas para sentirte a salvo.')}` : tr('La Luna habla de lo que necesitas para sentirte a salvo.');
  if (sg) return tr`${ZOD[sg][0]}︎ ${tr(sg)}, signo de ${tr(ZOD[sg][1])}. Con el Sol ahí: ${baja1(ZOD[sg][2])}`;
  if (H.signo.test(t) && miSigno()) return tr`Eres ${tr(miSigno())}, signo de ${tr(ZOD[miSigno()][1])}. ${ZOD[miSigno()][2]}`;
  if (H.meta.test(t) && g) { const p = solStep(g); return p ? tr`Para «${g.n}», no mires toda la montaña. El paso de hoy es este: ${p}.` : tr`Con «${g.n}» ya has llegado. Celébralo antes de buscar otra cima.`; }
  const r = solRead(texto); return r.mood === 'libre' ? tr`Te escucho. ${r.thought}` : tr`${solMood[r.mood][0]}, me parece oír. ${solMood[r.mood][1]} ${r.thought}`;
}
const SEMANAL = [tr('Siéntate un momento conmigo. ¿Cómo te has sentido esta semana?'), tr('¿Qué te dio fuerza, y qué te costó más?'), tr('¿Qué quieres cuidar la semana que viene? Dímelo en una frase.')];
function empiezaSemana() {
  const s = maestro(), u = s.semanas.at(-1), antes = u ? tr`La última vez, el ${nice(u.d)}, me quedé con esto: «${u.x}». ` : ''; s.pendiente = 1; mPaso = conIA() ? null : { n: 0, r: [] };
  anotaCharla('sol', antes + SEMANAL[0], { t: tr('Tu semana') }); pintaMaestro();
}
function cierraSemana(x) { const s = maestro(); s.semanas = [...s.semanas.filter(w => w.d !== now), { d: now, x: x.trim().slice(0, 400) }].slice(-12); s.next = NEXT(7); delete s.pendiente; mPaso = null; save(true); drawSol(true); }

/* La conversación */
async function hablaConSol(texto) {
  texto = texto.trim().slice(0, 1500); if (!texto || mEspera) return; const s = maestro(); mFallo = ''; mChips = null; const dicho = anotaCharla('yo', texto), grave = enPeligro(texto);
  if (grave) anotaCharla('sol', pideAyuda(), { w: 1 }); // los teléfonos salen siempre y al momento, también con IA: puede tardar, fallar o estar sin límite
  if (!conIA()) {
    if (grave) return pintaMaestro();
    if (s.pendiente) { mPaso ||= { n: 0, r: [] }; mPaso.r.push(texto); if (++mPaso.n < 3) anotaCharla('sol', (mPaso.n === 1 ? (r => r.mood === 'libre' ? '' : solMood[r.mood][1] + ' ')(solRead(texto)) : '') + SEMANAL[mPaso.n]); else { const r = mPaso.r; cierraSemana(tr`${corto(r[0], 120)}. Quieres cuidar: ${corto(r[2], 160)}`); anotaCharla('sol', tr`Gracias por contármelo. Me guardo tu intención: «${corto(r[2], 160)}». Dentro de siete días te preguntaré cómo ha ido.`); } }
    else anotaCharla('sol', memoria(texto)); return pintaMaestro();
  }
  const n = mEspera = Date.now(); pintaMaestro();
  try {
    const c = await cieloHoy(), natal = s.carta ? S.me.carta : null, r = await api.solTalk(turno(), { charla: 'don_sol', hoy: now, persona: { nombre: S.me.name || '', signo_solar: miSigno(), metas: S.goals.slice(0, 12).map(g => ({ meta: g.n, siguiente_paso: solStep(g) || '' })), ...(natal && { carta_natal: chartText(natal), transitos_de_hoy: c ? transitos(c, natal) : [] }) }, cielo_de_hoy: c ? `${chartText(c)}. ${faseDe(c)}.` : 'sin datos', ensenanza_de_hoy: s.tema || '', seguimiento: !!s.pendiente, semanas_anteriores: s.semanas.slice(-4), ...(grave && { telefonos_de_ayuda: telefonos().join(' ') }), conversacion: s.charla.slice(-25).filter(m => m !== dicho).map(m => ({ quien: m.q === 'yo' ? 'persona' : 'don_sol', texto: m.x })), mensaje: texto });
    if (mEspera !== n) return; const x = typeof r?.respuesta === 'string' ? r.respuesta.trim() : ''; if (!x) throw new Error(tr('Don Sol se ha quedado en silencio. Prueba otra vez.'));
    anotaCharla('sol', x, corto(r.paso, 100) ? { p: corto(r.paso, 100) } : null); if (s.pendiente && corto(r.resumen_semana, 400)) cierraSemana(corto(r.resumen_semana, 400));
    mChips = (Array.isArray(r.sugerencias) ? r.sugerencias : []).map(x => corto(x, 70)).filter(Boolean).slice(0, 3);
  } catch (e) { if (mEspera !== n) return; mFallo = e.message; }
  mEspera = 0; if ($('maestro').open) pintaMaestro();
}
function paraMaestro() { if (!mEspera) return; mEspera = 0; api.aiStop().catch(() => { }); pintaMaestro(); }

/* La voz: la pone el propio ordenador, sin enviar el texto a nadie */
const VOZ_MAYOR = /\b(grandpa|abuelo|großvater|grand-père|nonno|avô)\b/i, VOZ_HOMBRE = /\b(pablo|ra[uú]l|jorge|juan|diego|[aá]lvaro|carlos|enrique|george|david|mark|ryan|daniel|james|guy|stefan|conrad|markus|paul|claude|henri|thomas|cosimo|luca|frank|maarten|xander|bengt|mattias|tolga|cem|duarte|ant[oó]nio|adam|jakub|pavel|dmitry|yuri|ivan|andrei|stefanos|filip|szabolcs|jon|asaf|naayf|hemant|ravi|oskar|jeppe|magnus|finn|henrik|harri|onni|anton[ií]n|emil|ostap|nestoras|nikos|valluvar|ichiro|keita|kangkang|yunyang|zhiwei|danny|pattara|andika|rizwan|eddy|reed|rocko|guillaume|bernd|hamed|hattan|coen|krzysztof|marek|maxim|ahmet|injoon|hyunsu|madhur|prabhat|rishi|ardi|namminh|an|tam[aá]s|borislav|matej|sre[cć]ko|nicholas|luk[aá][sš]|enric|yunjhe|niwat|bashkar|pradeep|asad|salman|kumar|anbu|mohan|manohar|farid|avri|osman)\b/i;
let vozN = 0, vozEn = null;
const vocesDe = l => { // en chino tradicional, antes las voces de Taiwán
  const de = v => v.lang.toLowerCase().replace('_', '-'), todas = speechSynthesis.getVoices().filter(v => v.localService !== false && de(v).split('-')[0] === l.split('-')[0]), tw = l === 'zh-TW' ? todas.filter(v => /tw|hant/.test(de(v))) : []; return tw.length ? tw : todas;
};
function vozDeSol(l = IDIOMA.cod) { const v = vocesDe(l), n = S.sol?.voz; return v.find(x => x.name === n) || v.find(x => VOZ_MAYOR.test(x.name)) || v.find(x => VOZ_HOMBRE.test(x.name)) || v[0] || null; }
function callaVoz() { vozN++; vozEn = null; speechSynthesis.cancel(); pintaVoces(); }
function leeEnAlto(id, texto) { // frase a frase: así suena con pausas y se puede cortar
  if (vozEn === id) return callaVoz(); speechSynthesis.cancel(); const v = vozDeSol(), n = ++vozN; if (!v) { vozEn = null; const a = $('ms-voz') || $('mAviso'); if (a) a.textContent = AVISO_VOZ; return pintaVoces(); }
  const l = texto.replace(/[«»*_#]|\p{Extended_Pictographic}|\uFE0E/gu, '').split(/(?<=[.!?…:؟।])\s+|(?<=[。!?])|\n+/).map(x => x.trim()).filter(Boolean).flatMap(x => x.match(/.{1,220}(?:\s|$)|.{1,220}/g)); if (!l.length) return; vozEn = id; pintaVoces();
  l.forEach((x, i) => { const u = new SpeechSynthesisUtterance(x); u.voice = v; u.lang = v.lang; u.pitch = VOZ_MAYOR.test(v.name) ? 1 : VOZ_HOMBRE.test(v.name) ? .6 : .3; u.rate = S.sol?.vel || .85; const fin = () => { if (n === vozN && (i === l.length - 1)) { vozEn = null; pintaVoces(); } }; u.onend = fin; u.onerror = e => { if (n !== vozN || e.error === 'canceled' || e.error === 'interrupted') return; vozN++; vozEn = null; speechSynthesis.cancel(); pintaVoces(); $('ms-voz') && ($('ms-voz').textContent = tr('La voz del ordenador no ha respondido. Prueba otra vez.')); }; speechSynthesis.speak(u); });
}
const AVISO_VOZ = tr('Tu ordenador no tiene ninguna voz en este idioma. En Windows se añade en Configuración, Hora e idioma, Voz.');
const ALTAVOZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/><path d="M16 8.5q2.6 3.5 0 7M18.6 6q4.4 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', PARAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>';
function pintaVoces() { for (const b of document.querySelectorAll('[data-voz]')) { const s = vozEn === b.dataset.voz; if (b.getAttribute('aria-pressed') === String(s) && b.innerHTML) continue; b.setAttribute('aria-pressed', s); b.setAttribute('aria-label', s ? tr('Parar la voz') : tr('Escuchar este mensaje')); b.title = s ? tr('Parar') : tr('Escuchar'); b.innerHTML = s ? PARAR : ALTAVOZ; } }

/* La ventana */
const permisoSol = () => { const p = iaLista(), n = AIS[p], nueva = main() === 'no'; return tr`<div class="msg"><b>¿Hablamos con libertad?</b>\n\nCon ${n} puedo responder a lo que me cuentes. Se le envían esta conversación, tu nombre, tu signo, tus metas con su siguiente paso y lo que recuerde de tus semanas. Tu carta natal, solo si la activas abajo.${nueva ? tr` Volta también usará esa cuenta: se le enviará lo que habléis, tu agenda, tus metas, lo que recuerde de ti y las posiciones de tu carta natal si lo permitiste.` : ''}\n\nSin IA respondo con lo que sé de memoria.<div class="row"><button class="go" data-ms="ia">${nueva ? tr`Usar mi cuenta de ${n}` : tr`Hablar con ${n}`}</button><button class="soft" data-ms="sinia">Seguir sin IA</button></div></div>`; };
function pintaMaestro() {
  const s = maestro(), d = $('maestro'), yo = miSigno(), c = mCielo?.c, foco = d.contains(document.activeElement) ? document.activeElement.id : '', borrador = $('ms-t')?.value || '', abierto = $('ms-mas')?.open; if (!d.open) return;
  const chips = s.pendiente ? [] : mChips?.length ? mChips : [tr`¿Qué me dice hoy la Luna?`, yo && tr('¿Cómo puedo sentirme hoy?'), yo && tr`Háblame de ${tr(yo)}`, S.goals.length && tr('¿Cuál es mi próximo paso?')].filter(Boolean);
  d.innerHTML = tr`<div class="msTop"><span class="starsSol" aria-hidden="true">✦　 ·　 ✧　　 ·　 ✦　　 ·　 ✧　　 ✦</span>${donSol}<div><h2>Don Sol</h2><p>${yo ? `${ZOD[yo][0]}︎ ${tr(yo)}` : tr('Tu maestro de las estrellas')}${c ? tr` · ${faseDe(c)} en ${verSigno(pos(c, 'Luna'))}` : ''}</p></div><button class="txt" data-ms="cerrar">Cerrar</button></div>
  ${!yo ? tr`<div class="msSig"><p>Antes de enseñarte nada, dime: ¿cuál es tu signo?</p><div class="msGrid">${SIGNOS.map(x => `<button class="soft" data-mssig="${x}"><b>${ZOD[x][0]}︎</b>${tr(x)}</button>`).join('')}</div><button class="txt" data-ms="carta">No lo sé, calcularlo con mi fecha de nacimiento</button></div>` : tr`
  <div id="ms-log" aria-live="polite">${s.charla.map((m, i, l) => `${m.d !== l[i - 1]?.d ? `<p class="msDia">${esc(m.d === now ? tr('Hoy') : fmt(date(m.d), { weekday: 'long', day: 'numeric', month: 'long' }))}</p>` : ''}<div class="msg ${m.q === 'yo' ? 'me' : ''}">${m.t ? `<small>${esc(m.t)}</small>` : ''}${esc(m.x)}${m.q === 'yo' ? '' : `<span class="msPie">${m.w ? tr('<button class="soft" data-ms="pais">Estoy en otro país</button>') : ''}${m.p ? tr`<button class="soft" data-mspaso="${i}">Añadir a hoy: ${esc(m.p)}</button>` : ''}<button class="msVoz" data-voz="${i}" aria-pressed=""></button></span>`}</div>`).join('')}
  ${s.ia === undefined && iaLista() ? permisoSol() : ''}${mEspera ? tr('<div class="msg" role="status">Don Sol mira al cielo antes de contestar… <button class="soft" data-ms="parar">Parar</button></div>') : ''}${mFallo ? tr`<p class="err" role="alert">${esc(mFallo)} <button class="soft" data-ms="otra">Probar otra vez</button></p>` : ''}</div>
  <p id="ms-voz" class="note" role="status"></p>
  <div class="row msChips">${!s.pendiente && solWeekDue() ? tr('<button class="go" data-ms="semana">Contarle mi semana</button>') : ''}${chips.map(x => `<button class="soft" data-msdi="${esc(x)}">${esc(x)}</button>`).join('')}${s.pendiente ? tr('<button class="txt" data-ms="luego">Dejar la revisión para otro día</button>') : ''}</div>
  <form id="ms-f"><textarea id="ms-t" rows="1" maxlength="1500" aria-label="Escribe a Don Sol" placeholder="Cuéntale algo a Don Sol"></textarea><button class="go">Enviar</button></form>
  <details id="ms-mas" ${abierto ? 'open' : ''}><summary>Su voz y su memoria</summary>${(v => v.length ? tr`<div class="two"><label>Voz<select id="ms-v">${v.map(x => `<option value="${esc(x.name)}" ${x === vozDeSol() ? 'selected' : ''}>${esc(x.name.replace(/^Microsoft | - .*$/g, ''))}</option>`).join('')}</select></label><label>Ritmo<select id="ms-r">${[[.7, tr('Muy pausado')], [.85, tr('Pausado')], [1, tr('Normal')]].map(([k, t]) => `<option value="${k}" ${k === (s.vel || .85) ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>${v.some(x => VOZ_MAYOR.test(x.name) || VOZ_HOMBRE.test(x.name)) ? '' : tr('<p class="note">Este ordenador no tiene voz de hombre en este idioma. En Windows se añade en Configuración, Hora e idioma, Voz.</p>')}` : `<p class="note">${AVISO_VOZ}</p>`)(vocesDe(IDIOMA.cod))}
  ${iaLista() ? tr`<label class="chk"><input type="checkbox" id="ms-ia" ${conIA() ? 'checked' : ''} ${main() === 'no' ? 'disabled' : ''}>Conversar con IA</label><label class="chk"><input type="checkbox" id="ms-c" ${s.carta ? 'checked' : ''} ${S.me.carta ? '' : 'disabled'}>Que la IA use también las posiciones de mi carta natal</label>` : tr('<p class="note">Para conversar con libertad, conecta una IA. <button class="txt" data-ms="conectar">Abrir Ajustes</button></p>')}
  <p class="note">Las últimas 80 frases y 12 semanas se guardan en tu agenda y en sus copias, en este ordenador. Volta no las lee. Don Sol es un personaje de ficción y la astrología es un lenguaje simbólico, sin base científica: te ayuda a pensar, no adivina el futuro.</p><button class="soft" data-ms="borrar">Borrar toda la conversación</button></details>`}`;
  pintaVoces(); if ($('ms-t')) $('ms-t').value = borrador; const l = $('ms-log'); if (l) l.scrollTop = l.scrollHeight; if (foco && $(foco)) $(foco).focus();
}
async function abreMaestro(semana) {
  const d = $('maestro'); mFallo = ''; if (!d.open) d.showModal(); pintaMaestro(); await cieloHoy(); await cieloAhora(); await leccionDeHoy(); if (!d.open) return; const s = maestro();
  if (semana && miSigno() && !s.pendiente) return empiezaSemana(); pintaMaestro(); $('ms-t')?.focus();
}
$('maestro').addEventListener('close', () => { callaVoz(); if (mEspera) { mEspera = 0; api.aiStop().catch(() => { }); } if (!$('maestro').open) $('maestro').replaceChildren(); drawSol(true); }); // el aviso de cierre llega tarde: puede estar abierta otra vez
speechSynthesis.addEventListener?.('voiceschanged', () => { if ($('maestro').open && !vozEn) pintaMaestro(); });
$('maestro').addEventListener('submit', e => { e.preventDefault(); const t = $('ms-t'), x = t.value; if (mEspera) return; t.value = ''; hablaConSol(x); $('ms-t')?.focus(); });
$('maestro').addEventListener('keydown', e => { if (e.target.id === 'ms-t' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('ms-f').requestSubmit(); } });
$('maestro').addEventListener('change', e => { const s = maestro(), t = e.target; if (t.id === 'ms-v') s.voz = t.value; else if (t.id === 'ms-r') s.vel = +t.value; else if (t.id === 'ms-ia') s.ia = +t.checked; else if (t.id === 'ms-c') s.carta = +t.checked; else return; if (t.id !== 'ms-ia' && t.id !== 'ms-c') callaVoz(); save(true); if (t.id === 'ms-ia') { mPaso = null; mChips = null; pintaMaestro(); } });
$('maestro').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset, s = maestro();
  if (a.voz) return leeEnAlto(a.voz, s.charla[a.voz]?.x || ''); if (a.msdi) return hablaConSol(a.msdi);
  if (a.mssig) { s.signo = a.mssig; save(true); await leccionDeHoy(); return pintaMaestro(); }
  if (a.mspaso) { const m = s.charla[a.mspaso], x = m?.p; if (!x) return; if (!on(now).some(t => t.x === x)) addTask(x, now, '', 0, '', '', { duration: 15, energy: 'low' }); delete m.p; paint(); pintaMaestro(); $('ms-voz').textContent = tr('Añadido a tu día.'); return; }
  if (a.ms === 'cerrar') $('maestro').close(); else if (a.ms === 'parar') paraMaestro(); else if (a.ms === 'semana') empiezaSemana();
  else if (a.ms === 'luego') { delete s.pendiente; mPaso = null; s.next = NEXT(1); save(true); pintaMaestro(); }
  else if (a.ms === 'sinia') { s.ia = 0; save(true); pintaMaestro(); }
  else if (a.ms === 'ia') { b.disabled = true; try { if (main() === 'no') await useAccount(iaLista()); s.ia = 1; save(true); } catch (x) { mFallo = x.message; } pintaMaestro(); }
  else if (a.ms === 'pais') api.open('ayuda');
  else if (a.ms === 'otra') { if (s.charla.at(-1)?.w) s.charla.pop(); const u = s.charla.at(-1); mFallo = ''; if (u?.q === 'yo') { s.charla.pop(); hablaConSol(u.x); } else pintaMaestro(); }
  else if (a.ms === 'carta') { $('maestro').close(); openChart(true); } else if (a.ms === 'conectar') { $('maestro').close(); tab = 'ia'; openSettings(); }
  else if (a.ms === 'borrar') { if (b.dataset.seguro) { callaVoz(); s.charla = []; s.semanas = []; delete s.pendiente; mPaso = null; mChips = null; save(true); pintaMaestro(); } else { b.dataset.seguro = 1; b.textContent = tr('Pulsa otra vez para borrarla'); } }
});
$('solTalk').onclick = () => abreMaestro();
