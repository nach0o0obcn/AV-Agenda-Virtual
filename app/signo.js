'use strict';
// Tu signo hoy: cómo podría sentirse la persona, por qué lo dice la tradición y en qué fijarse. Sale del cielo real de este momento.
// La persona marca si se parece a cómo está: así ve por sí misma cuánto acierta. Nada de esto sale del ordenador.
const LUNA_EN = { // con la Luna en cada signo: cómo puede notarse el ánimo y una señal del día a día
  Aries: [tr('Puede que notes más impulso y menos paciencia: ganas de empezar ya y de que los demás sigan tu ritmo.'), tr('Fíjate si contestas antes de que la otra persona termine. Es la prisa la que habla.')],
  Tauro: [tr('Puede que te pida el cuerpo calma, buena comida y terreno conocido. Los cambios de última hora molestan más.'), tr('Fíjate en los hombros, la mandíbula y el hambre. Hoy el cuerpo avisa antes que la cabeza.')],
  Géminis: [tr('Puede que la cabeza vaya rápida y dispersa, con ganas de hablar y de mirar veinte cosas a la vez.'), tr('Fíjate en cuántas cosas tienes abiertas a la vez. Cada una se lleva un trozo de tu atención.')],
  Cáncer: [tr('Puede que sientas todo más a flor de piel y con ganas de casa. Un recuerdo o una frase tocan más hondo.'), tr('Fíjate en a quién te apetece llamar. Suele ser quien te hace sentir a salvo.')],
  Leo: [tr('Puede que te apetezca que te vean y te lo reconozcan, y también jugar un poco más.'), tr('Fíjate si esperas un aplauso que no llega. Pídelo, o dátelo tú.')],
  Virgo: [tr('Puede que lo veas todo más claro, también los fallos. Ordenar te calma; exigirte de más te agota.'), tr('Fíjate si corriges lo que ya estaba bien. Ahí toca parar.')],
  Libra: [tr('Puede que busques acuerdo y compañía, y que decidir a solas te cueste más.'), tr('Fíjate en cuándo dices «me da igual» sin que te dé igual.')],
  Escorpio: [tr('Puede que lo sientas todo más hondo: menos charla y más ganas de llegar al fondo de las cosas.'), tr('Fíjate en lo que te callas. Si vuelve tres veces, pide salir.')],
  Sagitario: [tr('Puede que tengas ganas de aire, de planes grandes y de decir las cosas sin filtro.'), tr('Fíjate si prometes más de lo que cabe en el día.')],
  Capricornio: [tr('Puede que te salga la parte seria y práctica, con la responsabilidad por delante del descanso.'), tr('Fíjate si te cuesta pedir ayuda. Repartir también es responsabilidad.')],
  Acuario: [tr('Puede que necesites espacio y distancia, y que veas las cosas desde un ángulo raro pero útil.'), tr('Fíjate en la idea que llega sin buscarla. Apúntala antes de juzgarla.')],
  Piscis: [tr('Puede que se te pegue el ánimo de los demás y que la imaginación vuele más de lo normal.'), tr('Fíjate si ese cansancio es tuyo o de la persona con la que acabas de hablar.')]
};
let sCielo = null;
async function cieloAhora() { // la hora de verdad, en UTC: así la Luna no queda entre dos signos
  const t = new Date().toISOString(), k = t.slice(0, 13); if (sCielo?.k !== k) try { sCielo = { k, c: await api.chart({ fecha: t.slice(0, 10), hora: t.slice(11, 16), lugar: { lat: 0, lon: 0, zona: 'UTC' } }) }; } catch { sCielo = { k, c: await cieloHoy() }; } return sCielo.c;
}
const lejos = (a, b) => { const d = Math.abs(SIGNOS.indexOf(a) - SIGNOS.indexOf(b)); return Math.min(d, 12 - d); };
function elementos(yo, luna) { // por qué se nota: cómo se llevan el elemento de tu signo y el de la Luna
  const a = ZOD[yo][1], b = ZOD[luna][1], v = [verSigno({ s: luna }), tr(b), tr(a)];
  if (a === b) return tr`La Luna está en ${v[0]}, signo de ${v[1]}, igual que el tuyo. Lo que ya eres suena más alto, para bien y para mal.`;
  if (['aire-fuego', 'agua-tierra'].includes([a, b].sort().join('-'))) return tr`La Luna está en ${v[0]}, signo de ${v[1]}, y el tuyo es de ${v[2]}. La tradición dice que se ayudan: uno aviva o alimenta al otro.`;
  return tr`La Luna está en ${v[0]}, signo de ${v[1]}, y el tuyo es de ${v[2]}. La tradición dice que les cuesta entenderse: por eso hoy puede costarte más encontrar el punto.`;
}
function planetasHoy(c, yo) { // los dos planetas que más se cruzan hoy con el signo de la persona
  const orden = { 0: 0, 3: 1, 6: 1, 4: 2, 2: 3 }, l = c.planetas.filter(p => !['Sol', 'Luna', 'Urano', 'Neptuno', 'Plutón'].includes(p.n)).map(p => ({ p, d: lejos(p.s, yo) })).filter(x => x.d in orden).sort((a, b) => orden[a.d] - orden[b.d]).slice(0, 2);
  return l.map(({ p, d }) => { const n = tr(p.n), que = tr`${n} habla de ${QUE_ES[p.n]}.`, s = verSigno(p); return que + ' ' + (d === 0 ? tr`Ahora pasa por tu propio signo: se nota más de lo normal.` : d === 3 || d === 6 ? tr`Ahora está en ${s} y roza con tu signo: si algo se atasca ahí, ve más despacio.` : tr`Ahora está en ${s} y se entiende bien con tu signo: puede salirte más fácil.`) + (p.r ? ' ' + tr('Además va retrógrado: buen momento para revisar.') : ''); });
}
const FASE_LECCION = [17, 18, 18, 18, 19, 20, 20, 20]; // las lecciones que explican cada fase de la Luna
function lecturaSigno(c) {
  const yo = miSigno(); if (!yo || !c) return null; const luna = pos(c, 'Luna'), f = Math.round(((luna.l - pos(c, 'Sol').l + 360) % 360) / 45) % 8, g = S.goals[S.sel], paso = g && solStep(g);
  return { yo, luna, fase: FASES[f], siente: [LUNA_EN[luna.s][0], lunaContigo(luna.s, yo)], porque: [elementos(yo, luna.s), tr`${FASES[f]}: ${baja1(LECCIONES[FASE_LECCION[f]][1])}`, ...planetasHoy(c, yo)], signal: LUNA_EN[luna.s][1], haz: [PARA_SIGNO[yo][solCycle() % 4], paso && tr`Para «${g.n}», no mires toda la montaña. El paso de hoy es este: ${paso}.`].filter(Boolean) };
}
const fraseSigno = () => { const r = sCielo && lecturaSigno(sCielo.c); return r ? `${ZOD[r.yo][0]}︎ ${r.siente[0]}` : ''; };
const lecturaTexto = () => { const r = sCielo && lecturaSigno(sCielo.c); return r ? [...r.siente, r.porque[0], r.signal, r.haz[0]].join(' ') : ''; };
const PARECE = [[2, tr('Se parece')], [1, tr('A medias')], [0, tr('No se parece')]];
function pintaSigno() {
  const d = $('signoD'), yo = miSigno(); if (!d.open) return; const r = sCielo && lecturaSigno(sCielo.c), dia = maestro().acierta ||= {}, l = Object.entries(dia).filter(([k]) => k > NEXT(-30)), si = l.filter(x => x[1] === 2).length;
  d.innerHTML = `<div class="mh"><h2 class="big">${tr('Tu signo hoy')}</h2><span class="row">${r ? '<button type="button" class="msVoz" data-voz="signo" aria-pressed=""></button>' : ''}<button class="txt" data-si="cierra">${tr('Cerrar')}</button></span></div>
  ${!yo ? `<p>${tr('Antes de enseñarte nada, dime: ¿cuál es tu signo?')}</p><div class="msGrid">${SIGNOS.map(x => `<button class="soft" data-sisig="${x}"><b>${ZOD[x][0]}︎</b>${tr(x)}</button>`).join('')}</div><button class="txt" data-si="carta">${tr('No lo sé, calcularlo con mi fecha de nacimiento')}</button>` : !r ? `<p>${tr('Mirando el cielo…')}</p>` : `<p class="siCab"><b>${ZOD[yo][0]}︎</b><span><strong>${tr(yo)}</strong><small>${esc(fmt(date(now), LONG))} · ${r.fase} · ☽ ${verSigno(r.luna)}</small></span></p>
  <section><h3>${tr('Cómo podrías sentirte')}</h3>${r.siente.map(x => `<p>${esc(x)}</p>`).join('')}</section>
  <section><h3>${tr('Por qué')}</h3>${r.porque.map(x => `<p>${esc(x)}</p>`).join('')}</section>
  <section><h3>${tr('Una señal para hoy')}</h3><p>${esc(r.signal)}</p></section>
  <section><h3>${tr('Qué hacer con esa energía')}</h3>${r.haz.map(x => `<p>${esc(x)}</p>`).join('')}</section>
  <section class="siPar"><h3>${tr('¿Se parece a cómo estás?')}</h3><div class="row">${PARECE.map(([k, t]) => `<button type="button" class="soft" data-sipar="${k}" aria-pressed="${dia[now] === k}">${t}</button>`).join('')}</div>${l.length > 2 ? `<p class="note">${tr`En los últimos 30 días se ha parecido ${si} de ${l.length} veces.`}</p>` : ''}<p>${tr('Si no se parece, manda lo que sientes tú y no el cielo.')}</p></section>
  <p class="note">${tr('La astrología es una tradición simbólica, sin base científica. Aquí sirve para pararte a pensar cómo estás.')}</p><button class="soft" data-si="sol">${tr('Hablar con Don Sol')}</button>`}`;
  pintaVoces();
}
async function abreSigno() { const d = $('signoD'); if (!d.open) d.showModal(); pintaSigno(); await cieloAhora(); pintaSigno(); }
$('signoD').addEventListener('close', () => { if (vozEn === 'signo') callaVoz(); $('signoD').replaceChildren(); });
document.addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b) return; const a = b.dataset;
  if (a.voz === 'signo') return leeEnAlto('signo', [...document.querySelectorAll('#signoD section:not(.siPar) :is(h3,p)')].map(x => x.textContent.replace(/([^.!?…。])$/, '$1.')).join('\n'));
  if (a.sisig) { maestro().signo = a.sisig; save(true); drawSol(true); return pintaSigno(); }
  if (a.sipar) { const s = maestro(); s.acierta = Object.fromEntries([...Object.entries(s.acierta || {}).filter(([k]) => k > NEXT(-60) && k !== now), [now, +a.sipar]]); save(true); pintaSigno(); return document.querySelector(`[data-sipar="${a.sipar}"]`)?.focus(); }
  if (a.si === 'abre') abreSigno(); else if (a.si === 'cierra') $('signoD').close(); else if (a.si === 'carta') { $('signoD').close(); openChart(true); } else if (a.si === 'sol') { $('signoD').close(); abreMaestro(); }
});
