// El chat de Volta: tamaño de partida, estirarlo por los bordes, ampliarlo con su botón, recordarlo, y el altavoz de cada mensaje.
const { open, dir, out, run, size } = require('./comun'), assert = require('node:assert/strict'), path = require('node:path');
run('Volta: tamaño del chat y altavoz', async () => {
  const d = dir(); let [a, p] = await open(d); p.setDefaultTimeout(15000); const ev = (f, x) => p.evaluate(f, x), foto = n => p.screenshot({ path: path.join(out, n + '.png') });
  const caja = () => ev(() => { const r = $('bubble').getBoundingClientRect(); return { x: r.left, y: r.top, w: Math.round(r.width), h: Math.round(r.height), der: r.right, aba: r.bottom }; }), quieto = () => p.waitForTimeout(1000); // el vuelo hasta el centro dura casi un segundo
  const tira = async (x, y, dx, dy) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(60); }, cerca = (a, b, n = 2) => assert(Math.abs(a - b) <= n, `${a} no es ${b}`);
  await p.click('#o-skip'); await ev(() => { S.noai = true; S.me.mom = {}; addTask('Llamar al banco', now, '10:00'); openBot(true); }); await quieto();

  // De partida es grande, cabe entero en la ventana y Volta va dentro, arriba
  let c = await caja(); assert.deepEqual([c.w, c.h], [720, 760]); cerca(c.x, (1424 - 720) / 2); cerca(c.y, (861 - 760) / 2);
  assert(await ev(() => { const r = $('robot').getBoundingClientRect(), b = $('bubble').getBoundingClientRect(); return r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= $('log').getBoundingClientRect().top; }));

  // Se estira por un borde y por una esquina, y el borde sigue al ratón
  await p.mouse.move(c.der - 4, c.y + 300); assert.equal(await ev(() => $('bubble').style.cursor), 'ew-resize');
  await tira(c.der - 4, c.y + 300, 60, 0); let n = await caja(); assert.deepEqual([n.w, n.h], [840, 760]); cerca(n.der, c.der + 60);
  c = n; await p.mouse.move(c.der - 16, c.aba - 16); assert.equal(await ev(() => $('bubble').style.cursor), 'nwse-resize'); await tira(c.der - 16, c.aba - 16, -50, -80); n = await caja(); assert.deepEqual([n.w, n.h], [740, 600]); cerca(n.der, c.der - 50); cerca(n.aba, c.aba - 80);
  c = n; await tira(c.x + 4, c.y + 300, -30, 0); n = await caja(); assert.equal(n.w, 800); cerca(n.x, c.x - 30);
  await p.mouse.move(n.x + 300, n.y + 200); assert.equal(await ev(() => $('bubble').style.cursor), ''); // por dentro no se estira: se puede seleccionar texto
  await tira(n.x + 300, n.y + 200, 90, 90); assert.equal((await caja()).w, 800);
  await tira(n.der - 14, n.aba - 14, -900, -900); n = await caja(); assert.deepEqual([n.w, n.h], [340, 320]); // nunca tan pequeño que no se pueda usar
  assert(await ev(() => ['botsize', 'botclose', 'ct'].every(x => { const r = $(x).getBoundingClientRect(), b = $('bubble').getBoundingClientRect(); return r.width > 30 && r.left >= b.left && r.right <= b.right && r.bottom <= b.bottom; })));
  await tira(n.der - 14, n.aba - 14, 130, 90); n = await caja(); assert.deepEqual([n.w, n.h], [600, 500]);

  // Lo recuerda al cerrar el chat y al volver a abrir AV
  await p.click('#botclose'); await p.click('#robot'); await quieto(); n = await caja(); assert.deepEqual([n.w, n.h], [600, 500]);
  await a.close(); [a, p] = await open(d); p.setDefaultTimeout(15000); await ev(() => openBot(true)); await quieto(); n = await caja(); assert.deepEqual([n.w, n.h], [600, 500]);

  // El botón lo amplía y lo devuelve al tamaño de partida. En una ventana pequeña se ajusta sin olvidar lo elegido
  assert.equal(await p.getAttribute('#botsize', 'aria-label'), 'Ampliar el chat'); await p.click('#botsize'); await quieto(); n = await caja(); assert.deepEqual([n.w, n.h], [1100, 837]); assert.equal(await p.getAttribute('#botsize', 'aria-label'), 'Reducir el chat'); await foto('volta-grande');
  await size(p, 420, 560); await quieto(); n = await caja(); assert(n.x >= 0 && n.der <= 420 && n.y >= 0 && n.aba <= 560, 'cabe en la ventana más pequeña'); assert.equal(Math.round(n.h), 536); assert.deepEqual(await ev(() => S.chat), [1100, 9999]); assert.equal(await p.isVisible('#botsize'), false); /* ahí ya sale todo lo grande que puede */ await foto('volta-pequena');
  await size(p, 1424, 861); await quieto(); assert.equal((await caja()).w, 1100); await p.click('#botsize'); await quieto(); n = await caja(); assert.deepEqual([n.w, n.h], [720, 760]); assert.equal(await ev(() => S.chat), undefined);

  // Cada mensaje de Volta acaba en un altavoz; los de la persona y «Pensando…», no
  await ev(() => { window.dicho = []; window.cortes = 0; window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; speechSynthesis.getVoices = () => window.voces; speechSynthesis.speak = u => dicho.push(u); speechSynthesis.cancel = () => { cortes++; }; window.voces = ['Helena', 'Pablo', 'Laura'].map(name => ({ name: 'Microsoft ' + name, lang: 'es-ES' })); });
  await ev(async () => { $('log').replaceChildren(); await talk('Resumen de hoy'); await talk('Recuérdame llamar mañana a las 10'); say('Una frase larga. '.repeat(30)); say('Espera…', [], '', false); });
  assert.deepEqual(await ev(() => [...$('log').children].map(x => [x.classList.contains('me'), x.querySelectorAll('.msVoz').length])), [[true, 0], [false, 1], [true, 0], [false, 1], [false, 1], [false, 0]]);
  assert(await ev(() => [...$('log').querySelectorAll('.msg')].every(x => { const m = x.getBoundingClientRect(), b = x.querySelector('.msVoz')?.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(x); const r = [...t.getClientRects()]; return x.scrollHeight <= x.clientHeight + 1 && r.every(y => y.bottom <= m.bottom + 1) && (!b || b.bottom <= m.bottom && b.right <= m.right && m.right - b.right < 12 && m.bottom - b.bottom < 12); })), 'ningún texto se sale de su globo y el altavoz va al final');
  await foto('volta-altavoz');

  // El altavoz y el botón de tamaño se distinguen del fondo en los seis ambientes, de día y de noche
  const contraste = s => ev(s => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), f = []; c.canvas.width = c.canvas.height = 1; for (let e = document.querySelector(s); e; e = e.parentElement) f.unshift(getComputedStyle(e).backgroundColor);
    const luz = l => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1, 1); for (const x of l) { c.fillStyle = x; c.fillRect(0, 0, 1, 1); } return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0); }, [x, y] = [luz([...f, getComputedStyle(document.querySelector(s)).color]), luz(f)].sort((a, b) => b - a); return (x + .05) / (y + .05); }, s);
  await ev(() => { const m = document.createElement('div'); m.id = 'ms-log'; m.innerHTML = '<div class="msg"><span class="msPie"><button class="msVoz" data-voz="x"></button></span></div>'; document.body.append(m); pintaVoces(); window.antesLuz = [S.skin, S.ac, S.ruta.mode]; });
  for (const luz of ['day', 'night']) for (const [skin, ac] of await ev(() => SKINS.map((s, i) => [s[0], COLORS[i][0]]))) { await ev(([l, s, a]) => { S.skin = s; S.ac = a; S.ruta.mode = l; drawLook(); Ruta.render(); document.getAnimations().filter(x => x instanceof CSSTransition).forEach(x => x.finish()); /* el color final, no el de a mitad de camino */ }, [luz, skin, ac]); for (const s of ['#log .msg:nth-child(2) .msVoz', '#ms-log .msVoz', '#botsize']) { const k = await contraste(s); assert(k >= 3, `${s} en ${skin}, ${luz}: ${k.toFixed(2)}`); } }
  await ev(() => { $('ms-log').remove(); [S.skin, S.ac, S.ruta.mode] = antesLuz; drawLook(); Ruta.render(); });

  // Lo lee otra voz que la de Don Sol, sin los botones, y se para al pulsar otra vez o al cerrar el chat
  const voz = '#log .msg:nth-child(2) .msVoz', en = () => p.getAttribute(voz, 'aria-pressed'); assert.equal(await p.getAttribute(voz, 'aria-label'), 'Escuchar este mensaje'); await p.click(voz);
  assert.deepEqual(await ev(() => [...new Set(dicho.map(u => u.voice.name))]), ['Microsoft Helena']); assert.equal(await ev(() => vozDeSol().name), 'Microsoft Pablo'); assert.match(await ev(() => dicho.map(u => u.text).join(' ')), /^Hoy tienes: 10:00: Llamar al banco$/); assert.equal(await en(), 'true');
  await p.click(voz); assert.equal(await en(), 'false'); await p.click(voz); await ev(() => dicho.at(-1).onend()); assert.equal(await en(), 'false');
  await p.click(voz); await p.click('#botclose'); assert.equal(await ev(() => vozEn), null); await ev(() => openBot(true)); assert.equal(await en(), 'false');
  await ev(() => { voces = []; }); await p.click(voz); assert.match(await p.innerText('#toast'), /no tiene ninguna voz en este idioma/); assert.equal(await en(), 'false');
  await ev(() => { voces = [{ name: 'Microsoft Pablo', lang: 'es-ES' }]; }); await p.click(voz); assert.equal(await ev(() => dicho.at(-1).voice.name), 'Microsoft Pablo'); // si solo hay una, sirve para los dos
  await a.close();
});
