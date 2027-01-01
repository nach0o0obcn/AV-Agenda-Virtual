'use strict';
// El mural: un vision board hecho a mano. Cada pieza guarda su sitio en tantos por ciento, así se ve igual en cualquier pantalla.
// Don Sol acompaña con una ruta de catorce pasos. Los sitios vienen del bagua, el mapa de nueve zonas del feng shui: es tradición, no una norma.
const Mural = (() => {
  const VUELTA = [4, 7, 6, 3, 0, 1, 2, 5, 8], MAX = 80; // el centro primero y luego en círculo, como el Sol
  const ZONA = [ // por zona: qué imagen buscar, por qué va ahí y con qué palabras buscarla
    [tr('Una imagen de lo que ese dinero te deja hacer: una casa, un viaje, una mesa llena. Dice más que un montón de billetes.'), tr('Arriba a la izquierda va el viento: lo que crece poco a poco y sin ruido. El ahorro se parece más a un árbol que a un golpe de suerte.'), 'growing plant coins'],
    [tr('Alguien que enseña su trabajo, una luz encendida, un escenario pequeño.'), tr('Arriba en el centro va el fuego: lo más alto del mural y lo primero que se ve de lejos. Ahí va cómo quieres que te reconozcan.'), 'stage light speaker'],
    [tr('Unas manos, una mesa para dos, dos sillas al sol. Busca cómo se siente, no una cara concreta.'), tr('Arriba a la derecha va la tierra que recibe. Querer también es hacer sitio, y por eso ahí las imágenes quedan bien de dos en dos.'), 'two chairs sunset'],
    [tr('Tu gente, tu casa o una costumbre que quieras conservar.'), tr('A la izquierda va el trueno que despierta la semilla: lo que te empujó a ser quien eres. De ahí toma fuerza todo lo demás.'), 'family table home'],
    [tr('Una foto tuya en la que te guste verte, o un paisaje que te dé calma.'), tr('Va en el centro porque toca a las otras ocho zonas. Si tú no estás bien, ninguna meta se sostiene mucho tiempo.'), 'calm lake morning'],
    [tr('Colores, materiales, algo hecho a mano o un juego que te divierta.'), tr('A la derecha va el lago, que en esta tradición es la alegría. Lo que se crea jugando es lo que más dura.'), 'paint brushes colors'],
    [tr('Un libro, una herramienta o alguien que ya sabe hacer lo que quieres aprender.'), tr('Abajo a la izquierda va la montaña: quietud y estudio. Se aprende desde abajo y paso a paso.'), 'open book desk'],
    [tr('El lugar, las herramientas o el momento del día en que haces bien tu trabajo.'), tr('Abajo en el centro va el agua que corre: el camino que recorres cada día. Por eso la vuelta empieza aquí.'), 'workshop tools craft'],
    [tr('El sitio al que quieres llegar y, si puedes, alguien que te acompañe.'), tr('Abajo a la derecha va el cielo: los viajes y quienes te ayudan a hacerlos. Casi nadie llega lejos sin compañía.'), 'travel road mountains']
  ];
  const QUE = [ // la explicación completa
    [tr('Qué es un vision board'), tr('Es un collage con imágenes y palabras de la vida que quieres construir. Lo haces tú, a tu manera, y lo dejas donde lo veas cada día.')],
    [tr('Para qué sirve'), tr('Te obliga a elegir. Poner una imagen es decidir qué importa, y verla a menudo te lo recuerda cuando el día se llena de otras cosas. Así reconoces antes las ocasiones y dices que no con menos culpa.')],
    [tr('Lo que no hace'), tr('No atrae las cosas por sí solo. Hay estudios que indican que imaginar solo el final feliz puede quitarte ganas de empezar. Ayuda más si imaginas también el camino, el obstáculo y lo que harás cuando aparezca.')],
    [tr('Cómo elegir las imágenes'), tr('Pocas, y que te muevan algo por dentro. Busca escenas en las que te veas haciendo, y no solo teniendo: el entrenamiento además de la medalla, el taller además del premio.')],
    [tr('Dónde va cada una'), tr('Yo uso el bagua, un mapa del feng shui con nueve zonas: cada sitio habla de una parte de la vida. Es una tradición, no una norma. Si tu instinto te pide otro lugar, ponla allí: el mural es tuyo.')],
    [tr('Cómo se usa cada día'), tr('Míralo dos minutos por la mañana, elige una imagen y da hoy un paso hacia ella. Una vez por semana, revisa qué ha avanzado. Cuando algo se cumpla o deje de importarte, cámbialo: un mural vivo se mueve contigo.')],
    [tr('Planificación, orden y constancia'), tr('La imagen señala el rumbo. La planificación la convierte en pasos, el orden les busca un hueco en tu agenda y la constancia los repite. Por eso aquí cada imagen puede ir unida a una meta con su próximo paso.')]
  ];
  const ELEMENTO = { fuego: s => tr`Eres ${s}, signo de fuego: te va bien una imagen con movimiento.`, tierra: s => tr`Eres ${s}, signo de tierra: te va bien una imagen de algo que puedas tocar.`, aire: s => tr`Eres ${s}, signo de aire: te va bien una imagen con personas o con palabras.`, agua: s => tr`Eres ${s}, signo de agua: te va bien una imagen que te emocione al primer vistazo.` };
  const FONDOS = [['corcho', tr('Corcho')], ['papel', tr('Papel')], ['lino', tr('Lino')], ['noche', tr('Cielo de noche')]];
  const MARCO = [['cinta', tr('Con cinta')], ['polaroid', tr('Polaroid')], ['chincheta', tr('Con chincheta')], ['corte', tr('Recortada')], ['redonda', tr('Redonda')]], LETRA = [['nota', tr('Nota de papel')], ['letras', tr('Solo letras')], ['etiqueta', tr('Etiqueta')]];
  const RUTINA = tr('Mirar mi mural y dar un paso');
  let sel = '', hist = [], mapa = false, tira = null, cola = 0, destino = null;
  const dat = () => { const m = S.mural ||= {}; m.p ||= []; m.f ||= 'corcho'; m.g ||= 0; return m; };
  const num = (v, d, a, b) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d, busca = id => dat().p.find(p => p.id === id), elegida = () => busca(sel);
  const visible = () => !!$('mTab') && !document.querySelector('dialog[open]'), avisa = x => { if ($('mAviso')) $('mAviso').textContent = x || ''; };
  const zonaDe = p => Math.min(2, Math.floor(num(p.t, 50, 0, 100) / 33.34)) * 3 + Math.min(2, Math.floor(num(p.l, 50, 0, 100) / 33.34)), en = z => dat().p.filter(p => zonaDe(p) === z);
  const giro = () => Math.round(Math.random() * 8 - 4), estilos = p => p.k === 'x' ? LETRA : MARCO, estilo = p => estilos(p).some(e => e[0] === p.e) ? p.e : estilos(p)[0][0];
  const nombre = p => p.k === 'x' ? p.x || tr('Palabras') : goal(p.m)?.n || p.n || tr('Imagen');

  /* La ruta de Don Sol: título, texto, y la zona si la tiene */
  const PASOS = [
    { t: QUE[0][0], x: () => [QUE[0][1]], ok: () => dat().leido },
    { t: tr('Haz sitio'), x: () => [tr('Busca diez minutos tranquilos. Respira hondo tres veces e imagina un día normal dentro de un año, si todo hubiera ido bien. ¿Dónde estás? ¿Con quién? Quédate con tres a cinco cosas, no más.')], ok: () => dat().p.length > 0 },
    ...VUELTA.map(z => ({ z, t: solZones[z][0], x: () => { const yo = miSigno(); return [solZones[z][3], ZONA[z][0], ZONA[z][1], yo && ELEMENTO[ZOD[yo][1]](tr(yo))].filter(Boolean); }, ok: () => en(z).length > 0 })),
    { t: tr('Tus palabras'), x: () => [tr('Añade una o dos frases que te den fuerza. Escríbelas en presente y que puedas creértelas: «Cuido mi cuerpo» ayuda más que «Nada puede conmigo».')], ok: () => dat().p.some(p => p.k === 'x') },
    { t: tr('Un paso por imagen'), x: () => [tr('Una imagen sin paso es solo un póster. Toca cada una y únela a una meta: así sabrás qué hacer después, y yo podré recordártelo.')], ok: () => dat().p.some(p => goal(p.m)) },
    { t: tr('Constancia'), x: () => [tr('Dos minutos cada mañana: mira el mural, elige una imagen y da un paso. Lo pequeño que se repite llega más lejos que lo grande que se hace una vez.')], ok: () => conRutina() }
  ];
  const conRutina = () => S.tasks.some(t => t.r === 'd' && t.mu), paso = () => PASOS[num(dat().g, 0, 0, PASOS.length - 1)], zonaViva = () => paso().z ?? null;

  /* Cambios, con su vuelta atrás */
  function cambia(f, deja) { const antes = JSON.stringify(dat().p); f(); const ahora = JSON.stringify(dat().p); if (antes === ahora) return; hist = [...hist, antes].slice(-40); save(true); if (!deja) pinta(); }
  function deshace() { if (!hist.length) return; dat().p = JSON.parse(hist.pop()); if (!elegida()) sel = ''; save(true); pinta(); avisa(tr('He deshecho el último cambio.')); }
  function hueco(z) { // sin zona elegida, la primera vacía: así no se amontonan
    z ??= zonaViva() ?? VUELTA.find(z => !en(z).length) ?? VUELTA[dat().p.length % 9]; const n = en(z).length % 5, d = [[0, 0], [5, 6], [-5, -5], [6, -6], [-6, 6]][n];
    return { l: z % 3 * 33.33 + 16.67 + d[0], t: num(Math.floor(z / 3) * 33.33 + 16.67 + d[1], 50, 17, 83) }; // sin salirse por arriba ni por abajo
  }
  const cabe = () => dat().p.length < MAX || (avisa(tr`El mural ya tiene ${MAX} piezas. Quita alguna antes de añadir otra.`), false);
  async function mete(url, o = {}, donde) {
    if (!cabe()) return false; avisa(tr('Poniendo la foto…')); const id = await storePhoto(url, 1400), im = new Image(); im.src = pics[id]; await im.decode(); const alta = im.height / im.width;
    const p = { id: uid(), k: 'f', p: id, ...(donde || hueco()), w: alta > 1.15 ? 16 : alta < .5 ? 30 : 23, r: giro(), e: MARCO[dat().p.length % 3][0], ...o }; sel = p.id; cambia(() => dat().p.push(p)); avisa(''); return true;
  }
  async function lee(files, donde) { // las fotos van una detrás de otra para no llenar la memoria
    const l = [...files].filter(f => /^image\//.test(f.type)).slice(0, 20); if (!l.length) return avisa(tr('Ahí no hay ninguna imagen.')); let mal = 0; cola++;
    for (const [i, f] of l.entries()) try { if (!await mete(await readFile(f), { n: f.name.replace(/\.\w+$/, '').slice(0, 80) }, donde && { l: num(donde.l + i * 4, 50, 4, 96), t: num(donde.t + i * 4, 50, 4, 96) })) break; } catch { mal++; }
    cola--; if (mal) avisa(tr('No he podido abrir esa imagen. Prueba con un JPG o PNG.'));
  }
  async function pega() { try { const u = await api.clipPhoto(); if (!u) return avisa(tr('No hay ninguna imagen copiada. Cópiala en la web o en tu ordenador y vuelve a pulsar aquí. Si es un archivo, usa Ctrl+V.')); await mete(u); } catch (e) { avisa(e.message); } }
  function buscaFoto(z) { destino = z ?? zonaViva(); openPhotos({ n: '', q: [z == null ? '' : ZONA[z][2]], libre: true, pon: (url, pc, titulo) => mete(url, { ...(pc && { pc }), ...(titulo && { n: titulo.slice(0, 80) }) }, hueco(destino ?? undefined)) }); }
  function traeMetas() {
    const l = S.goals.filter(g => !dat().p.some(p => p.m === g.id)); if (!l.length) return avisa(tr('Todas tus metas están ya en el mural.'));
    cambia(() => { for (const g of l) if (dat().p.length < MAX) dat().p.push({ id: uid(), k: 'f', ...(g.p ? { p: g.p, ...(g.pc && { pc: g.pc }) } : { a: g.a }), m: g.id, ...hueco(solZone(g)), w: 23, r: giro(), e: MARCO[dat().p.length % 3][0] }); });
  }
  function palabras() { if (!cabe()) return; const p = { id: uid(), k: 'x', x: '', ...hueco(), w: 24, r: giro(), e: 'nota' }; sel = p.id; cambia(() => dat().p.push(p)); $('mTexto')?.focus(); }
  const mueve = (p, dl, dt) => { p.l = +num(p.l + dl, 50, 2, 98).toFixed(2); p.t = +num(p.t + dt, 50, 2, 98).toFixed(2); }, crece = (p, k) => { p.w = +num(p.w * k, 20, 5, 90).toFixed(2); }, gira = (p, g) => { p.r = ((num(p.r, 0, -360, 360) + g + 540) % 360) - 180; };
  const capa = (p, alFrente) => { const l = dat().p.filter(x => x !== p); dat().p = alFrente ? [...l, p] : [p, ...l]; };
  const quita = p => { const i = dat().p.indexOf(p); cambia(() => dat().p.splice(i, 1)); sel = ''; pinta(); avisa(tr('Quitada. Si no querías, pulsa «Deshacer».')); $('mDeshace')?.focus(); };

  /* Lo que se ve */
  const dentro = p => p.k === 'x' ? `<b dir="auto">${esc(p.x || '…')}</b>` : p.p ? pics[p.p] ? `<img src="${pics[p.p]}" alt="" draggable="false">` : `<small>${tr('Falta esta foto')}</small>` : (ART[p.a] || ART.playa)[1];
  const caja = p => `style="left:${num(p.l, 50, 0, 100)}%;top:${num(p.t, 50, 0, 100)}%;--w:${num(p.w, 20, 4, 90)};--r:${num(p.r, 0, -180, 180)}deg"`;
  const piezas = fijo => dat().p.map(p => `<div class="mp ${p.k === 'x' ? 'mx' : 'mf'} e-${estilo(p)} ${!fijo && p.id === sel ? 'on' : ''}" ${caja(p)} ${fijo ? '' : `data-mp="${esc(p.id)}" role="button" tabindex="0" aria-pressed="${p.id === sel}" aria-label="${esc(nombre(p))}"`}><span>${dentro(p)}</span>${fijo ? '' : '<i class="mGira" data-asa="r"></i><i class="mTam" data-asa="w"></i>'}</div>`).join('');
  const zonas = () => mapa || zonaViva() !== null ? `<div class="mZonas" aria-hidden="true">${solZones.map(([n, , s], z) => `<span class="${z === zonaViva() ? 'viva' : ''}">${s} ${n}</span>`).join('')}</div>` : '';
  const boton = (a, t, c = 'soft') => `<button type="button" class="${c}" data-mu="${a}">${t}</button>`;
  function barra() {
    const p = elegida(); if (!p) return `<p class="note">${dat().p.length ? tr('Toca una pieza para moverla, girarla o cambiar su tamaño. También puedes usar las flechas del teclado.') : ''}</p>`; const g = goal(p.m), sig = g && nextOf(g)?.x;
    return `<div class="mFila">${p.k === 'x' ? `<input type="text" id="mTexto" maxlength="120" value="${esc(p.x)}" aria-label="${tr('Tus palabras')}" placeholder="${tr('Escribe tu frase')}">` : ''}${[['menos', '−', tr('Más pequeña')], ['mas', '+', tr('Más grande')], ['izq', '↺', tr('Girar a la izquierda')], ['der', '↻', tr('Girar a la derecha')]].map(([a, s, t]) => `<button type="button" class="soft mIco" data-mu="${a}" aria-label="${t}" title="${t}">${s}</button>`).join('')}${boton('frente', tr('Delante'))}${boton('fondo', tr('Detrás'))}${boton('quita', tr('Quitar'))}</div>
    <div class="mFila"><label>${tr('Acabado')}<select id="mEstilo">${estilos(p).map(([k, t]) => `<option value="${k}" ${k === estilo(p) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${S.goals.length ? `<label>${tr('Meta que hace avanzar')}<select id="mMeta"><option value="">—</option>${S.goals.map(x => `<option value="${esc(x.id)}" ${x.id === p.m ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label>` : ''}${g ? `<span class="mSig">${sig ? `<small>${tr('Próximo paso')}</small>${esc(sig)}` : ''}</span>${boton('meta', tr('Ver meta'), 'txt')}` : ''}${p.pc ? `<button type="button" class="txt mCred" data-mu="web">${tr`Foto: ${esc(p.pc.a)}, ${esc(p.pc.l)}`}</button>` : ''}</div>`;
  }
  function guia() {
    const i = PASOS.indexOf(paso()), s = paso(), z = zonaViva(), hechos = PASOS.filter(x => x.ok()).length, metas = [...new Set(dat().p.map(p => p.m))].map(goal).filter(g => g && nextOf(g)).slice(0, 4);
    const que = i === 0 ? boton('que', tr('Leer la explicación completa'), 'go') : i === 1 ? (S.goals.length ? boton('metas', tr('Traer mis metas'), 'go') : '') + boton('crear', tr('Crear con Don Sol')) : z !== null ? boton('buscaZona', tr('Buscar esta imagen'), 'go') + boton('pc', tr('De mi ordenador')) + boton('pega', tr('Pegar')) + boton('ideas', tr('Pedir ideas a Don Sol'), 'txt')
      : s === PASOS.at(-3) ? boton('palabras', tr('Añadir palabras'), 'go') : s === PASOS.at(-2) ? metas.map(g => { const x = nextOf(g).x, ya = on(now).some(t => t.m === g.id && t.x === x); return `<div class="mPaso"><b>${esc(g.n)}</b><span>${esc(x)}</span>${ya ? `<small>${tr('Ya está en tu día')}</small>` : `<button type="button" class="soft" data-muhoy="${esc(g.id)}">${tr('Añadir a hoy · 15 min')}</button>`}</div>`; }).join('') : (conRutina() ? `<p class="note">${tr('Ya lo tienes en tu agenda cada mañana.')}</p>` : boton('rutina', tr('Recordármelo cada mañana'), 'go')) + boton('grande', tr('Ver en grande'));
    return `<div class="mCab">${donSol}<div><small>${tr`Paso ${i + 1} de ${PASOS.length}`}</small><h3>${s.t}</h3></div><button type="button" class="msVoz" data-voz="mural" aria-pressed=""></button></div>
    <div id="mDice" aria-live="polite">${s.x().map(x => `<p>${esc(x)}</p>`).join('')}</div><div class="row">${que}</div>
    <div class="mPuntos" role="group" aria-label="${tr('La ruta de Don Sol')}">${PASOS.map((x, n) => `<button type="button" data-mpaso="${n}" class="${x.ok() ? 'ok' : ''}" ${n === i ? 'aria-current="step"' : ''} aria-label="${esc(x.t)}" title="${esc(x.t)}">${x.ok() ? '✓' : n + 1}</button>`).join('')}</div>
    <div class="mNav"><button type="button" class="soft" data-mpaso="${i - 1}" ${i ? '' : 'disabled'}>${tr('Anterior')}</button><span class="note">${tr`Hechos: ${hechos} de ${PASOS.length}`}</span><button type="button" class="soft" data-mpaso="${i + 1}" ${i < PASOS.length - 1 ? '' : 'disabled'}>${tr('Siguiente')}</button></div>`;
  }
  function pinta() {
    const c = $('mural'); if (!c) return; const f = document.activeElement, id = c.contains(f) && (f.id ? `#${f.id}` : ['data-mu', 'data-mpaso', 'data-mp', 'data-muhoy'].filter(a => f.hasAttribute(a)).map(a => `[${a}="${f.getAttribute(a)}"]`)[0]), d = dat(), aviso = $('mAviso')?.textContent || '';
    c.innerHTML = `<div class="mIzq"><div class="mFila mMas">${boton('pc', tr('De mi ordenador'), 'go')}${boton('busca', tr('Buscar en internet'))}${boton('pega', tr('Pegar'))}${boton('palabras', tr('Añadir palabras'))}${S.goals.length ? boton('metas', tr('Traer mis metas')) : ''}</div>
    <div id="mTab" class="mTab f-${FONDOS.some(x => x[0] === d.f) ? d.f : 'corcho'}" role="group" aria-label="${tr('Mi mural')}">${zonas()}${d.p.length ? piezas() : `<p class="mVacio">${tr('Arrastra aquí tus fotos, pégalas con Ctrl+V o búscalas en internet.')}</p>`}</div>
    <p id="mAviso" class="note" role="status">${esc(aviso)}</p><div id="mBarra">${barra()}</div>
    <div class="mFila mPie"><label>${tr('Fondo')}<select id="mFondo">${FONDOS.map(([k, t]) => `<option value="${k}" ${k === d.f ? 'selected' : ''}>${t}</option>`).join('')}</select></label><button type="button" class="soft" data-mu="mapa" aria-pressed="${mapa}">${tr('Ver nueve zonas')}</button>${boton('grande', tr('Ver en grande'))}<button type="button" class="soft" id="mDeshace" data-mu="deshace" ${hist.length ? '' : 'disabled'}>${tr('Deshacer')}</button></div></div>
    <aside class="mGuia" aria-label="${tr('La ruta de Don Sol')}">${guia()}</aside><input type="file" id="mArchivo" accept="image/*" multiple hidden>`;
    pintaVoces(); if (id) try { (c.querySelector(id) || (sel && c.querySelector(`[data-mp="${sel}"]`)))?.focus({ preventScroll: true }); } catch { }
  }
  function elige(id) { if (id === sel) return; sel = id; document.querySelectorAll('#mTab [data-mp]').forEach(x => { x.classList.toggle('on', x.dataset.mp === sel); x.setAttribute('aria-pressed', x.dataset.mp === sel); }); if ($('mBarra')) $('mBarra').innerHTML = barra(); }
  const coloca = p => { const el = document.querySelector(`#mTab [data-mp="${p.id}"]`); if (el) { el.style.left = p.l + '%'; el.style.top = p.t + '%'; el.style.setProperty('--w', p.w); el.style.setProperty('--r', p.r + 'deg'); } };
  function va(n) { const m = dat(); if (!PASOS[n]) return; if (vozEn === 'mural') callaVoz(); m.g = n; save(true); pinta(); }
  function queEs() { const d = $('queEs'); dat().leido = 1; save(true); d.innerHTML = `<div class="mh"><h2 class="big">${QUE[0][0]}</h2><span class="row"><button type="button" class="msVoz" data-voz="queEs" aria-pressed=""></button><button class="txt" data-mu="cierra">${tr('Cerrar')}</button></span></div>${QUE.map(([t, x], i) => `${i ? `<h3>${t}</h3>` : ''}<p>${esc(x)}</p>`).join('')}`; d.showModal(); pintaVoces(); pinta(); }
  function grande() { const d = $('mGrande'), m = dat(); d.innerHTML = `<div class="mTab f-${esc(m.f)}">${piezas(true)}</div><button class="soft" data-mu="cierra">${tr('Cerrar')}</button>`; d.showModal(); }
  const pideIdeas = z => tr`Quiero poner una imagen en la zona «${solZones[z][0]}» de mi mural. ¿Qué me propones y por qué?`;
  const respuesta = texto => { const z = ZONA.findIndex((_, z) => pideIdeas(z) === texto); return z < 0 ? '' : PASOS.find(p => p.z === z).x().join(' '); }; // lo que contesta Don Sol sin IA

  /* Ratón, dedo y teclado */
  document.addEventListener('pointerdown', e => {
    const t = e.target.closest?.('#mTab'); if (!t || e.button) return; const el = e.target.closest('[data-mp]'); if (!el) return elige(''); const p = busca(el.dataset.mp); if (!p) return; elige(p.id);
    const b = t.getBoundingClientRect(), cx = b.left + p.l / 100 * b.width, cy = b.top + p.t / 100 * b.height; tira = { p, b, cx, cy, asa: e.target.dataset.asa || 'm', x: e.clientX, y: e.clientY, o: { ...p }, antes: JSON.stringify(dat().p), movida: false, id: e.pointerId }; try { el.setPointerCapture(e.pointerId); } catch { }
  });
  document.addEventListener('pointermove', e => {
    if (!tira || e.pointerId !== tira.id) return; const { p, o, b, cx, cy, asa } = tira, dx = e.clientX - tira.x, dy = e.clientY - tira.y; if (!tira.movida && Math.hypot(dx, dy) < 3) return; tira.movida = true; Object.assign(p, o);
    if (asa === 'm') mueve(p, dx / b.width * 100, dy / b.height * 100);
    else if (asa === 'w') crece(p, Math.hypot(e.clientX - cx, e.clientY - cy) / Math.max(8, Math.hypot(tira.x - cx, tira.y - cy)));
    else { const a = q => Math.atan2(q[1] - cy, q[0] - cx) * 180 / Math.PI; gira(p, Math.round(a([e.clientX, e.clientY]) - a([tira.x, tira.y]))); if (Math.abs(p.r) < 3) p.r = 0; }
    coloca(p);
  });
  const suelta = e => { if (!tira || e.pointerId !== tira.id) return; const t = tira; tira = null; if (!t.movida) return; hist = [...hist, t.antes].slice(-40); save(true); pinta(); };
  document.addEventListener('pointerup', suelta); document.addEventListener('pointercancel', suelta);
  document.addEventListener('focusin', e => { const p = e.target.closest?.('#mTab [data-mp]'); if (p && !tira) elige(p.dataset.mp); });
  document.addEventListener('keydown', e => {
    if (!visible()) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest('input,textarea')) { e.preventDefault(); return deshace(); }
    const p = e.target.dataset?.mp && busca(e.target.dataset.mp); if (!p || e.ctrlKey || e.metaKey || e.altKey) return; const n = e.shiftKey ? 5 : 1, f = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key];
    if (f) { e.preventDefault(); cambia(() => mueve(p, ...f)); } else if (e.key === '+' || e.key === '-') { e.preventDefault(); cambia(() => crece(p, e.key === '+' ? 1.1 : 1 / 1.1)); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); quita(p); } else if (e.key === 'Escape') elige('');
  });
  document.addEventListener('paste', e => { if (!visible() || e.target.closest?.('input,textarea')) return; const l = [...(e.clipboardData?.files || [])]; if (!l.length) return; e.preventDefault(); lee(l); });
  document.addEventListener('dragover', e => { if (e.target.closest?.('#mTab')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  document.addEventListener('drop', e => { const t = e.target.closest?.('#mTab'); if (!t) return; e.preventDefault(); const b = t.getBoundingClientRect(); lee(e.dataTransfer.files, { l: (e.clientX - b.left) / b.width * 100, t: (e.clientY - b.top) / b.height * 100 }); });
  document.addEventListener('input', e => { if (e.target.id !== 'mTexto') return; const p = elegida(); if (!p) return; const v = e.target.value; cambia(() => { p.x = v; }, true); const b = document.querySelector(`#mTab [data-mp="${p.id}"] b`); if (b) b.textContent = v || '…'; $('mDeshace').disabled = false; });
  document.addEventListener('change', e => { const t = e.target, p = elegida(); if (t.id === 'mArchivo') { const l = [...t.files]; t.value = ''; return void lee(l); } if (t.id === 'mFondo') { dat().f = t.value; save(true); pinta(); } else if (t.id === 'mEstilo' && p) cambia(() => { p.e = t.value; }); else if (t.id === 'mMeta' && p) cambia(() => { if (t.value) p.m = t.value; else delete p.m; }); });
  document.addEventListener('click', e => {
    const b = e.target.closest?.('button'); if (!b) return; const a = b.dataset, p = elegida();
    if (a.voz === 'mural') return leeEnAlto('mural', paso().t + '.\n' + paso().x().join('\n')); if (a.voz === 'queEs') return leeEnAlto('queEs', QUE.map(q => q[0] + '.\n' + q[1]).join('\n'));
    if (a.mpaso !== undefined) return va(+a.mpaso);
    if (a.muhoy) { const g = goal(a.muhoy), n = g && nextOf(g); if (!n) return; const antes = JSON.stringify(S); addTask(n.x, now, '', catOf(g), '', '', { m: g.id, p: n.p || '', duration: 15, energy: 'low' }); paint(); pinta(); if (savedLocally) removed(tr('Paso añadido a hoy'), antes); return; }
    const f = { pc: () => $('mArchivo').click(), busca: () => buscaFoto(), buscaZona: () => buscaFoto(zonaViva()), pega, palabras, metas: traeMetas, deshace, grande, que: queEs, mapa: () => { mapa = !mapa; pinta(); }, crear: () => startOnb(S.goals.length ? 'mas' : ''), cierra: () => b.closest('dialog').close(),
      ideas: async () => { const x = pideIdeas(zonaViva()); await abreMaestro(); if (miSigno() && $('maestro').open) hablaConSol(x); },
      rutina: () => { if (conRutina()) return; const antes = JSON.stringify(S), h = S.me.from || '08:00'; addTask(RUTINA, now, h, 0, 'd', '', { duration: 15, energy: 'low', mu: 1 }); paint(); pinta(); if (savedLocally) removed(tr('Te lo recordaré cada mañana.'), antes); },
      ...(p && { menos: () => cambia(() => crece(p, 1 / 1.12)), mas: () => cambia(() => crece(p, 1.12)), izq: () => cambia(() => gira(p, -5)), der: () => cambia(() => gira(p, 5)), frente: () => cambia(() => capa(p, true)), fondo: () => cambia(() => capa(p, false)), quita: () => quita(p), web: () => api.photoWeb(p.pc?.u), meta: () => { S.sel = Math.max(0, S.goals.findIndex(g => g.id === p.m)); save(true); drawBoard(); Ruta.visit('vision', 'metas'); } }) }[a.mu]; if (f) f();
  });
  for (const id of ['queEs', 'mGrande']) $(id).addEventListener('close', () => { if (vozEn === 'queEs') callaVoz(); $(id).replaceChildren(); });
  return { pinta, dat, lee, respuesta, zonaDe, archivo: () => $('mArchivo').click(), fotos: () => (S.mural?.p || []).map(p => p.p).filter(Boolean) };
})();
