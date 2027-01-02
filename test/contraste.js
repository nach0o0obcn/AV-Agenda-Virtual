const { open, dir, run, size } = require('./comun'), assert = require('node:assert/strict');
// Que todo se lea: cada pantalla y cada ventana con los seis temas y sus colores, de día y de noche. Los textos y las ayudas de los campos llegan a 4,5 de contraste (3 si son grandes) y, de noche, lo elegido y los botones se distinguen de su fondo.
const mide = () => {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), r = {}, noche = document.documentElement.dataset.light === 'night'; c.canvas.width = c.canvas.height = 1;
  const pinta = l => { c.fillStyle = noche ? '#1c1c30' : '#eef0f6'; c.fillRect(0, 0, 1, 1); for (const x of l) { c.fillStyle = x; c.fillRect(0, 0, 1, 1); } return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const luz = l => l.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0), con = (a, b) => { const [m, n] = [luz(pinta(a)), luz(pinta(b))].sort((x, y) => y - x); return +((m + .05) / (n + .05)).toFixed(2); };
  const capas = e => { const f = []; for (let y = e; y; y = y.parentElement) { const s = getComputedStyle(y); if (s.backgroundImage !== 'none' && y !== document.body && y !== document.documentElement) return null; f.unshift(s.backgroundColor); } return f; }; // sobre un dibujo o un degradado no se puede medir así
  const ve = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert],:disabled,svg,script,style,option'), raiz = document.querySelector('dialog:modal') || document.body, mal = (t, k, min) => { if (k < min) r[t] = k; };
  for (let w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), x; x = w.nextNode();) { const e = x.parentElement, f = x.data.trim() && ve(e) && capas(e); if (f) mal('texto · ' + x.data.trim().slice(0, 30), con([...f, getComputedStyle(e).color], f), parseFloat(getComputedStyle(e).fontSize) >= 24 ? 3 : 4.5); }
  for (const e of raiz.querySelectorAll('input,textarea')) { const f = e.placeholder && ve(e) && capas(e); if (f) mal('ayuda · ' + e.placeholder.slice(0, 30), con([...f, getComputedStyle(e, '::placeholder').color], f), 4.5); }
  if (noche) for (const e of /* las muestras de color y las fotos se marcan con un borde */ raiz.querySelectorAll('[aria-pressed=true]:not(.tile *,.skins *,.cols *),[aria-current=page],.go')) { const f = ve(e) && capas(e); if (f) mal('elegido · ' + e.textContent.trim().slice(0, 30), con(f, f.slice(0, -1)), 1.3); }
  return r;
};
run('Contraste', async () => {
  const [a, p] = await open(dir(), { VER_INICIO: '1' }), ev = (f, x) => p.evaluate(f, x), malos = {}; let n = 0; await size(p, 1432, 628);
  const mira = async donde => { n++; for (const [k, v] of Object.entries(await ev(mide))) malos[`${donde}: ${k}`] = v; };
  await ev(() => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.append(s); }); // los colores de llegada, no los de a mitad de camino
  for (const luz of ['day', 'night']) { const pasos = await ev(l => { S.ruta.mode = l; Ruta.appearance(); A.pick = ['viajes', 'salud']; A.ans = { viajes: { q: 'Ir a Ibiza' }, salud: { q: 'Correr' } }; return pages().length; }, luz); for (let i = 0; i < pasos; i++) { await ev(i => { step = i; drawOnb(); }, i); await mira(`bienvenida ${i} ${luz}`); } } await p.click('#o-skip');
  await ev(() => { const g = (id, n, a, s) => ({ id, n, x: '', a, k: 'pasos', s: s.map((x, i) => [x, i ? 0 : 1, id + i]), m: Array(12).fill(''), c: 0, w: 2, h: 1, mv: now }); S.noai = true; S.me.name = 'Ana'; S.me.mom = {}; S.paneles = true; S.sol = { signo: 'Leo' }; S.goals = [g('a', 'Una semana en Ibiza', 'playa', ['Elegir fechas', 'Reservar el vuelo']), g('b', 'Correr 10 km', 'salud', ['Comprar zapatillas', 'Correr 3 km'])];
    addTask('Llamar al banco', now, '10:00'); addTask('Comprar pan', now); addTask('De anteayer', NEXT(-2)); draw(); drawSol(true); openBot(false); });
  const ventanas = { mando: () => abreMando(), donsol: () => solOpen(), maestro: () => abreMaestro(), meta: () => openGoal(S.goals[0]), revision: () => openReview(), carta: () => openChart(true), signo: () => abreSigno(), fotos: () => $('fotosd').showModal(), ahora: () => $('focusNow').click(), dia: () => abreDia(), chat: () => openBot(true) }, cierra = () => ev(() => { openBot(false); document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
  for (const luz of ['day', 'night']) for (const [i, [tema]] of (await ev(() => SKINS)).entries()) { const q = `${tema} ${luz}`;
    await ev(([i, l]) => { S.skin = SKINS[i][0]; S.ac = COLORS[i][0]; S.ruta.mode = l; drawLook(); }, [i, luz]);
    for (const s of ['home', 'calendar', 'health', 'goals', 'finance', 'vision', 'dots', 'reset']) { await ev(s => Ruta.visit(s), s); await mira(`${q} · ${s}`); }
    await ev(() => { Ruta.visit('vision'); document.querySelector('[data-tablero=metas]').click(); }); await mira(`${q} · metas del mural`); await ev(() => { document.querySelector('[data-tablero=mural]').click(); Ruta.visit('home'); });
    for (const [v, f] of Object.entries(ventanas)) { await ev(`(${f})()`); await mira(`${q} · ${v}`); await cierra(); }
    await ev(() => openSettings()); const partes = await ev(() => GRUPOS.flatMap(([, l]) => l.map(([k]) => k))); assert(partes.length > 8); for (const k of partes) { await ev(k => { tab = k; drawPane(); }, k); await mira(`${q} · ajustes ${k}`); } await cierra(); }
  assert(n > 350, 'se han mirado todas: ' + n); assert.deepEqual(malos, {});

  // El tema «Noche» con la luz automática oscurece en cuanto se elige, también a mediodía
  await ev(() => { S.ruta.mode = 'auto'; openSettings(); tab = 'aspecto'; drawPane(); }); await p.click('.skins [data-s=noche]'); assert.equal(await ev(() => document.documentElement.dataset.light), 'night');
  await a.close();
});
