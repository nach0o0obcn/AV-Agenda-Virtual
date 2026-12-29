'use strict';
// Asesor de finanzas: apunta gastos, lee el archivo del banco y vigila límites y ahorro. Todo se calcula aquí, sin IA. Los importes van en céntimos: negativo sale, positivo entra.
const CF = {
  casa: ['Casa y recibos', /\b(alquiler|hipoteca|comunidad|endesa|iberdrola|naturgy|holaluz|luz|agua|aigues|canal de isabel|gas|internet|fibra|movil|movistar|vodafone|orange|digi|masmovil|yoigo|pepephone|seguros?|mapfre|mutua|ikea|leroy|ibi|recibos?)\b/],
  super: ['Supermercado', /\b(mercadona|carrefour|lidl|aldi|consum|alcampo|eroski|bonpreu|bon preu|condis|caprabo|ahorramas|hipercor|supermercados?|super|compra semanal|fruteria|carniceria|pescaderia|panaderia|supeco|gadis|froiz|dia)\b/],
  comer: ['Comer fuera', /\b(restaurante?s?|cafe|cafes|cafeteria|bar|cerveceria|cervezas?|pizza|pizzeria|burger|hamburguesas?|mcdonalds?|kfc|telepizza|dominos|glovo|just eat|uber eats|starbucks|cenas?|comidas?|comer|desayunos?|almuerzos?|tapas|menu|copas)\b/],
  coche: ['Transporte', /\b(gasolina|gasolinera|gasoil|diesel|repsol|cepsa|moeve|bp|shell|galp|renfe|tren|metro|tmb|emt|taxi|uber|cabify|bolt|parking|aparcamiento|peaje|autobus|bus|alsa|itv|taller|coche)\b/],
  salud: ['Salud y cuidado', /\b(farmacia|dentista|medico|clinica|hospital|optica|fisio\w*|peluqueria|gimnasio|gym)\b/],
  subs: ['Suscripciones', /\b(netflix|spotify|hbo|max|disney|prime|icloud|apple com bill|google one|youtube|chatgpt|openai|anthropic|claude|suscripcion|adobe|dropbox|dazn|filmin|audible)\b/],
  compras: ['Compras', /\b(amazon|amzn|zara|ropa|zapatos|zapatillas|decathlon|mediamarkt|media markt|ebay|aliexpress|shein|primark|corte ingles|regalos?|mango|hm|fnac|wallapop|vinted|temu)\b/],
  ocio: ['Ocio', /\b(cine|teatro|conciertos?|museo|entradas?|ticketmaster|steam|playstation|nintendo|libros?|libreria|casa del libro)\b/],
  viajes: ['Viajes', /\b(hotel|hostal|booking|airbnb|vueling|ryanair|iberia|easyjet|vuelos?|viajes?|skyscanner)\b/],
  otros: ['Otros', null], ingresos: ['Ingresos', null], ahorro: ['Ahorro', /\b(ahorros?|hucha|aportacion|fondo|plan de pensiones)\b/], interno: ['Entre mis cuentas', /\b(traspasos?|entre cuentas|cuenta propia)\b/]
};
const GASTO = Object.keys(CF).slice(0, 10), ORDEN = ['interno', 'subs', 'comer', 'super', 'coche', 'casa', 'salud', 'viajes', 'compras', 'ocio', 'ahorro'], catF = m => Object.hasOwn(CF, m.c) ? m.c : 'otros', nomF = c => CF[c][0];
const eur = c => (c / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' }), eur0 = c => c % 100 ? eur(c) : (c / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const mesAntes = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5) - 1 - n, 1); return key(d).slice(0, 7); }, finDeMes = () => { const d = date(now); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate(); };
let finMes = '', finVer = 30, finCat = '', finMsg = '', finPrev = null, finBorra = false;

/* Categorías: reglas propias, y lo que la persona corrige se aprende */
const SOBRA = /^(compra|pago|pagado|tarjeta|tarj|recibo|bizum|transferencia|transf|adeudo|cargo|cuota|con|del|los|las|para|por|una|uno|the|movimiento|banco|gasto|ingreso)$/;
const clave = x => norm(x).replace(/[^a-z]+/g, ' ').trim().split(' ').filter(w => w.length > 2 && !SOBRA.test(w)).slice(0, 2).join(' ');
function clasifica(x, i) {
  const k = clave(x), r = k && Object.hasOwn(S.fin.reglas, k) ? S.fin.reglas[k] : '', t = norm(x).replace(/[^a-z0-9]+/g, ' ');
  if (r && Object.hasOwn(CF, r) && !(i < 0 && r === 'ingresos')) return r; if (i > 0 && !/\b(devolucion|reembolso|refund|traspasos?|entre cuentas|cuenta propia)\b/.test(t)) return 'ingresos';
  return ORDEN.find(c => CF[c][1].test(t)) || 'otros';
}
function ponCat(id, c) { // cambia la categoría de un movimiento y de los iguales que seguían sin ordenar
  const m = S.fin.mov.find(m => m.id === id); if (!m || m.m || !Object.hasOwn(CF, c)) return; const k = clave(m.x), l = k ? S.fin.mov.filter(o => o !== m && !o.m && o.c === 'otros' && (o.i < 0) === (m.i < 0) && clave(o.x) === k) : [];
  hazlo(`${m.x}: ${nomF(c)}`, 'fin', () => { for (const o of [m, ...l]) o.c = c; }); if (k) { S.fin.reglas[k] = c; save(true); } return l.length;
}

/* Cuentas */
const suma = l => l.reduce((a, m) => a + m.i, 0);
function delMes(ym) {
  const l = S.fin.mov.filter(m => m.d.startsWith(ym)), cats = {}; for (const c of GASTO) { const t = -suma(l.filter(m => catF(m) === c)); if (t) cats[c] = t; }
  const gasto = Object.values(cats).reduce((a, b) => a + b, 0), ingreso = suma(l.filter(m => m.c === 'ingresos')), ahorro = 0 - suma(l.filter(m => m.c === 'ahorro')); return { l, cats, gasto, ingreso, ahorro, queda: ingreso - gasto - ahorro };
}
function media() { // de los últimos tres meses completos que tengan datos
  const l = [1, 2, 3].map(n => delMes(mesAntes(thisMonth(), n))).filter(m => m.gasto > 0), o = {}; if (l.length) for (const c of GASTO) { const t = l.reduce((a, m) => a + (m.cats[c] || 0), 0) / l.length; if (t > 0) o[c] = Math.round(t); } return [o, l.length];
}
function fijos() { // lo que se repite cada mes por un importe parecido
  const g = {}, des = mesAntes(thisMonth(), 4); for (const m of S.fin.mov) if (m.i < 0 && m.d.slice(0, 7) >= des && ['casa', 'subs', 'salud', 'otros'].includes(catF(m))) { const k = clave(m.x); if (k) (g[k] ||= []).push(m); }
  return Object.values(g).map(l => { const ms = new Set(l.map(m => m.d.slice(0, 7))), v = l.map(m => -m.i).sort((a, b) => a - b), md = v[v.length >> 1]; return ms.size >= 3 && ms.size === l.length && v.every(x => Math.abs(x - md) <= md * .15) && [...ms].sort().at(-1) >= mesAntes(thisMonth(), 1) ? [l.sort((a, b) => a.d < b.d ? 1 : -1)[0].x, md] : null; }).filter(Boolean).sort((a, b) => b[1] - a[1]);
}
const conEuros = () => S.goals.filter(g => g.k === 'euros' && /^(€|eur|euros?)$/i.test(g.u.trim()) && g.c < g.t);
function cuota(g) { // cuánto hay que apartar al mes para llegar a tiempo
  const hoy = thisMonth(), ini = planStart() > hoy && !g.f ? planStart() : hoy, fin = g.f ? g.f.slice(0, 7) : planStart().slice(0, 4) + '-12', n = Math.max(1, (+fin.slice(0, 4) - +ini.slice(0, 4)) * 12 + +fin.slice(5) - +ini.slice(5) + 1), ya = -suma(S.fin.mov.filter(m => m.m === g.id && m.d.startsWith(hoy)));
  const al = Math.ceil((Math.round((g.t - g.c) * 100) + (ini === hoy ? ya : 0)) / n / 100) * 100; return { al, ya, falta: ini === hoy ? Math.max(0, Math.min(al - ya, Math.round((g.t - g.c) * 100))) : 0, ini, fin };
}
function nuevoMov(x, i, d = now, c = clasifica(x, i), extra) { const m = { id: uid(), d, x: x.slice(0, 120), i, c, ...extra }; S.fin.mov.push(m); return m; }
function apartar(g, c) { hazlo(`${eur0(c)} apartados para ${g.n}`, 'fin', () => { nuevoMov(`Apartado para ${g.n}`, -c, now, 'ahorro', { m: g.id }); g.c = Math.round(g.c * 100 + c) / 100; g.mv = now; syncYear(g); }); }
function quitaMov(id) { const m = S.fin.mov.find(m => m.id === id), g = m?.m && goal(m.m); if (m) hazlo(`Borrado: ${m.x}, ${eur(Math.abs(m.i))}`, 'fin', () => { S.fin.mov.splice(S.fin.mov.indexOf(m), 1); if (g) { g.c = Math.max(0, Math.round(g.c * 100 + m.i) / 100); syncYear(g); } }); }
function comoVa(c) { const t = delMes(thisMonth()).cats[c] || 0, p = S.fin.pres[c]; return `Este mes llevas ${eur0(t)} en ${nomF(c)}${p ? t > p ? `. Tu límite era ${eur0(p)}` : ` de ${eur0(p)}` : ''}.`; }
const resumenFin = () => { if (!S.fin.mov.length) return 'Cuéntame un gasto o carga el archivo de tu banco, y empiezo.'; const m = delMes(thisMonth()), p = Object.keys(S.fin.pres).filter(c => (m.cats[c] || 0) > S.fin.pres[c]).length; return `Este mes: ${eur0(m.gasto)} gastados${m.ingreso ? ` y ${eur0(m.ingreso)} de ingresos` : ''}. ${p ? `${p === 1 ? '1 límite superado' : p + ' límites superados'}.` : Object.keys(S.fin.pres).length ? 'Dentro de tus límites.' : 'Aún no has puesto límites.'}`; };
function cuentaFin() { const m = delMes(thisMonth()), t = Object.entries(m.cats).sort((a, b) => b[1] - a[1]).slice(0, 4), f = conEuros().map(g => [g, cuota(g).falta]).filter(x => x[1]); return [resumenFin(), t.length && 'Donde más:\n' + t.map(([c, v]) => `${nomF(c)}: ${eur0(v)}${S.fin.pres[c] ? ` de ${eur0(S.fin.pres[c])}` : ''}`).join('\n'), f.length && 'Por apartar este mes:\n' + f.map(([g, v]) => `${g.n}: ${eur0(v)}`).join('\n')].filter(Boolean).join('\n\n'); }

/* Gastos hablados: «he gastado 12,50 en café» se entiende aquí, sin enviarlo a la IA */
const CANT = /(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d{1,2}))?(?![\d.,]*\d)\s*(€|euros?\b|eur\b)?(?:\s*(?:con|y)\s*(\d{1,2})\s*centimos\b)?/;
const SEM = 'lunes|martes|miercoles|jueves|viernes|sabado|domingo';
function fechaDicha(n) { // el día del que habla, siempre hacia atrás
  let m; const atras = q => { const d = date(now); d.setDate(d.getDate() - q); return key(d); };
  if ((m = /\b(anteayer|antes de ayer|ayer|hoy|esta manana|esta tarde|esta noche|anoche)\b/.exec(n))) return [atras(/^ante/.test(m[1]) ? 2 : /^(ayer|anoche)/.test(m[1]) ? 1 : 0), m];
  if ((m = new RegExp(`\\b(?:el )?(${SEM})(?: pasado)?\\b`).exec(n))) return [atras((date(now).getDay() - DAYS.indexOf(m[1]) + 6) % 7 + 1), m];
  if ((m = new RegExp(`\\bel (?:dia )?(\\d{1,2})(?: de (${MONTHS.join('|')})(?: de \\d{4})?)?\\b(?!\\s*(?:€|eur))`).exec(n)) && +m[1] > 0 && +m[1] < 32) for (let q = 0; q < 366; q++) { const k = atras(q); if (+k.slice(8) === +m[1] && (!m[2] || MONTHS[+k.slice(5, 7) - 1] === m[2])) return [k, m]; }
  return [now, null];
}
function oyeGasto(frase) {
  let t = frase.normalize('NFC').trim(), n = norm(t); if (/\?/.test(t)) return null; if (n.length !== t.length) t = n;
  const [d, f] = fechaDicha(n), quita = (s, a, b) => s.slice(0, a) + ' '.repeat(b - a) + s.slice(b); if (f) { t = quita(t, f.index, f.index + f[0].length); n = quita(n, f.index, f.index + f[0].length); }
  const v = /^[\s,.:]*(?:(?:hola|volta|vale|oye|(?:apunta|anota)(?:me)? que)[\s,:]+)*(?:me )?(?:(?:he |han |ha )?(gastado|gaste|pagado|pague|costado|cobrado|cobre|ingresado)|(?:apunta|anota|anade)(?:me)? (?:un |una )?(gasto|ingreso))\b/.exec(n); if (!v) return null;
  const w = v[1] || v[2], entra = /^(cobr|ingres)/.test(w), marca = !/^(gast|cobr)/.test(w) || w === 'gasto', out = []; let t2 = t.slice(v[0].length), n2 = n.slice(v[0].length), at = 0; const cortes = [...n2.matchAll(/\s*(?:,|\by\b)\s+(?!\d+\s*centimos)(?=\d)/g)].map(m => [m.index, m.index + m[0].length]);
  for (const [a, b] of [...cortes, [n2.length, n2.length]]) {
    const x = n2.slice(at, a), y = t2.slice(at, a), m = CANT.exec(x); if (a < n2.length && !/\d/.test(x)) continue; at = b; if (!m || /[-−%]/.test(x[m.index - 1] || '')) return null; const tras = x.slice(m.index + m[0].length); if (!m[3] && (marca || !/^\s*($|(en|de|por|para|al|con)\b)/.test(tras))) return null;
    const i = +m[1].replace(/\./g, '') * 100 + (m[2] ? +m[2].padEnd(2, '0') : +m[4] || 0); if (!i || i > 1e9) return null;
    let c = `${y.slice(0, m.index)} ${y.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').trim(); for (let q = 0; q < 3; q++) c = c.replace(/^(en|de|por|para|al|con|el|la|los|las|un|una|unos|unas)\s+/i, '').replace(/[\s.,;:]+$/, '').replace(/\s(en|de|por|para|el|la|y)$/i, '');
    if (/^(en|de|por|para|al|con)$/i.test(c)) c = ''; c = c ? c[0].toUpperCase() + c.slice(1) : entra ? 'Ingreso' : 'Gasto'; out.push([c.slice(0, 120), entra ? i : -i, d]);
  }
  return out;
}
function oyeDinero(frase) {
  if (/^\W*(cuanto (he gastado|llevo gastado|llevo)|como van mis (gastos|finanzas|cuentas)|resumen de (mis )?(gastos|finanzas))( este mes)?\W*$/.test(norm(frase.normalize('NFC')))) { say(cuentaFin()); return true; }
  const l = oyeGasto(frase); if (!l) return false; let ms = []; const e = hazlo(l.length === 1 ? `${l[0][1] < 0 ? 'Gasto' : 'Ingreso'}: ${l[0][0]}, ${eur(Math.abs(l[0][1]))}` : `${l.length} movimientos anotados`, 'fin', () => { ms = l.map(([x, i, d]) => nuevoMov(x, i, d)); });
  dichoGasto(ms, e); return true;
}
function dichoGasto(ms, e) {
  const uno = ms.length === 1 && ms[0], cs = [...new Set(ms.filter(m => m.i < 0 && m.d.startsWith(thisMonth())).map(m => m.c))].filter(c => GASTO.includes(c));
  say(`Anotado${uno && uno.d !== now ? ' para el ' + nice(uno.d) : ''}: ${ms.map(m => `${m.x}, ${eur(Math.abs(m.i))}${m.i < 0 ? ` (${nomF(m.c)})` : ' de ingreso'}`).join('; ')}.${cs.length ? ' ' + cs.map(comoVa).join(' ') : ''}`, [...(uno && uno.i < 0 ? [['Cambiar categoría', () => say(`¿Dónde pongo «${uno.x}»?`, GASTO.filter(c => c !== uno.c).map(c => [nomF(c), () => { ponCat(uno.id, c); say(`Listo. Lo recordaré la próxima vez. ${comoVa(c)}`); }]))]] : []), ['Quitar', () => undoEntry(e).then(() => say('Quitado.')).catch(x => say(x.message))]]);
}

/* Archivo del banco: primero se enseña, y solo se guarda si la persona lo confirma */
const separa = (a, b) => Math.abs(date(a) - date(b)) / 864e5;
function cruza(l) { // quita lo que ya estaba: cargado antes, o apuntado a mano esos mismos días
  const k = m => `${m.d}|${m.i}|${norm(m.x)}`, hay = {}, mano = []; for (const m of S.fin.mov) if (m.l) hay[k(m)] = (hay[k(m)] || 0) + 1; else mano.push(m);
  return l.filter(m => { if (hay[k(m)] > 0) { hay[k(m)]--; return false; } const j = mano.findIndex(o => o.i === m.i && separa(o.d, m.d) <= 4); if (j >= 0) { mano.splice(j, 1); return false; } return true; });
}
async function abreExtracto() { finMsg = ''; try { const r = await api.bankFile(); if (!r) return; const max = NEXT(1), l = r.mov.filter(m => m.d <= max); finPrev = { mov: l, fuera: r.fuera, inv: l.length > 1 && l.every(m => m.i > 0) }; } catch (e) { finPrev = null; finMsg = e.message; } drawFin(true); }
const previos = () => { const l = finPrev.inv ? finPrev.mov.map(m => ({ ...m, i: -m.i })) : finPrev.mov; return [cruza(l), l]; };
function guardaExtracto() {
  const [l] = previos(), id = uid(); if (S.fin.mov.length + l.length > 40000) { finMsg = 'Hay demasiados movimientos guardados. Borra antes los más antiguos.'; return drawFin(true); }
  for (const m of l) nuevoMov(m.x, m.i, m.d, clasifica(m.x, m.i), { l: id }); S.fin.car = [...S.fin.car, { id, t: Date.now(), n: l.length }].slice(-24); finPrev = null; const o = l.filter(m => clasifica(m.x, m.i) === 'otros').length;
  finMes = l.length ? l.map(m => m.d).sort().at(-1).slice(0, 7) : thisMonth(); finMsg = `${l.length === 1 ? '1 movimiento cargado' : l.length + ' movimientos cargados'}.${o ? ` ${o === 1 ? 'Queda 1' : `Quedan ${o}`} sin categoría: elígela en la lista y la recordaré.` : ''}`; paint(); drawFin(true);
}
function limites() { // propone un límite algo por debajo de lo habitual
  const [m, n] = media(); if (!n) { finMsg = 'Necesito al menos un mes completo de gastos para proponerte límites.'; return drawFin(true); } let q = 0;
  hazlo('Límites propuestos', 'fin', () => { for (const c of GASTO) if (m[c] && c !== 'otros' && !S.fin.pres[c]) { S.fin.pres[c] = Math.max(500, Math.round(m[c] * .95 / 500) * 500); q++; } }); finMsg = q ? `He puesto ${q === 1 ? '1 límite' : q + ' límites'}, un poco por debajo de tu media. Cámbialos si quieres.` : 'Ya tenías límite en todas las categorías con gastos.'; drawFin(true);
}

/* Lo que el asesor necesita, para el centro de mando */
function pideFin(add) {
  const ym = thisMonth(), m = delMes(ym), q = finDeMes(), ver = ['Ver mis finanzas', () => { cierraMando(); openFin(); }, PC];
  for (const [c, p] of Object.entries(S.fin.pres)) { const t = m.cats[c] || 0, id = `lim-${c}-${ym}${t > p ? '-x' : ''}`; if (t > p) { const n = Math.ceil(t * 1.1 / 1000) * 1000; add(id, 'fin', `${nomF(c)}: límite superado`, `Llevas ${eur0(t)} de ${eur0(p)}. ${q === 0 ? 'Hoy acaba el mes.' : q === 1 ? 'Queda 1 día de mes.' : `Quedan ${q} días de mes.`}`, [['Entendido', () => calla(id, q + 1)], [`Subirlo a ${eur0(n)}`, () => { hazlo(`Límite de ${nomF(c)}: ${eur0(n)}`, 'fin', () => { S.fin.pres[c] = n; }); }], ver]); } else if (t >= p * .85 && q > 3) add(id, 'fin', `${nomF(c)}: cerca del límite`, `Llevas ${eur0(t)} de ${eur0(p)} y quedan ${q} días de mes.`, [['Entendido', () => calla(id, q + 1)], ver]); }
  if (S.fin.mov.length && date(now).getDate() >= 20) for (const g of conEuros().slice(0, 2)) { const { falta } = cuota(g); if (falta) add('ah-' + g.id, 'fin', `Ahorro para ${g.n}`, `Este mes faltan ${eur0(falta)} por apartar para llegar a tiempo.`, [['Ya lo he apartado', () => { apartar(g, falta); }], ['Ahora no', () => calla('ah-' + g.id, 5)]]); }
  const o = S.fin.mov.filter(m => m.l && m.c === 'otros' && m.d >= mesAntes(ym, 2)).length; if (o >= 5) add('otros', 'fin', `${o} gastos sin categoría`, 'Si me dices qué son, lo recordaré para la próxima vez.', [['Ordenarlos', () => { cierraMando(); finCat = 'otros'; openFin(); }, PC], ['Ahora no', () => calla('otros', 7)]]);
  const u = S.fin.car.at(-1); if (u && Date.now() - u.t > 35 * 864e5) add('carga', 'fin', 'Toca cargar los movimientos del banco', 'Hace más de un mes de la última vez.', [['Cargar archivo', () => { cierraMando(); openFin(); abreExtracto(); }, PC], ['Ahora no', () => calla('carga', 14)]]);
}

/* Lo que puede ver la IA: solo totales, nunca movimientos ni comercios */
function finIA() {
  need(S.fin.ia, 'La persona no permite que la IA vea sus finanzas. Puede activarlo en Mis finanzas, dentro del centro de mando.'); need(S.fin.mov.length, 'Todavía no hay gastos anotados.'); const m = delMes(thisMonth()), [a, n] = media(), e = c => c / 100;
  return { mes: thisMonth(), dias_que_quedan: finDeMes(), gastado: e(m.gasto), ingresos: e(m.ingreso), ahorrado: e(m.ahorro), por_categoria: GASTO.filter(c => m.cats[c] || a[c] || S.fin.pres[c]).map(c => ({ categoria: nomF(c), gastado: e(m.cats[c] || 0), ...(S.fin.pres[c] && { limite: e(S.fin.pres[c]) }), ...(a[c] && { media_mensual: e(a[c]) }) })), meses_en_la_media: n, gastos_fijos_al_mes: e(fijos().reduce((s, x) => s + x[1], 0)), ahorro_para_metas: conEuros().map(g => { const q = cuota(g); return { meta: g.n, lleva: g.c, objetivo: g.t, al_mes: e(q.al), falta_este_mes: e(q.falta) }; }) };
}
const catDe = n => { const c = GASTO.find(c => nomF(c) === n); need(c, 'Esa categoría no existe.'); return c; };
Object.assign(RUN, {
  ver_finanzas: finIA,
  anotar_movimiento: async i => { need(Number.isFinite(i.euros) && i.euros > 0 && i.euros < 1e7, 'Falta el importe, en euros y positivo.'); const x = str(i.concepto, 'el concepto', 120), d = i.fecha ? okDate(i.fecha) : now, c = Math.round(i.euros * 100) * (i.tipo === 'ingreso' ? 1 : -1); need(d <= now, 'La fecha no puede ser futura.'); const k = c < 0 && i.categoria ? catDe(i.categoria) : clasifica(x, c); await permit(`¿Anoto ${eur(Math.abs(c))} de «${x}»?`); nuevoMov(x, c, d, k); return { anotado: true, categoria: nomF(k) }; },
  poner_limite: async i => { const c = catDe(i.categoria); need(Number.isFinite(i.euros) && i.euros >= 0 && i.euros < 1e7, 'Falta el límite, en euros.'); await permit(i.euros ? `¿Pongo un límite de ${eur0(Math.round(i.euros * 100))} al mes en ${nomF(c)}?` : `¿Quito el límite de ${nomF(c)}?`); if (i.euros) S.fin.pres[c] = Math.round(i.euros * 100); else delete S.fin.pres[c]; return { guardado: true }; }
});
Object.assign(LABEL, { anotar_movimiento: i => `${i.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'}: ${i.concepto}, ${eur(Math.round(i.euros * 100))}`, poner_limite: i => i.euros ? `Límite de ${i.categoria}: ${eur0(Math.round(i.euros * 100))}` : `Sin límite en ${i.categoria}` });

/* Pantalla */
function openFin() { finMes = thisMonth(); finMsg = ''; finPrev = null; finBorra = false; finVer = 30; if ($('fzd')) $('fzd').value = now; if (!$('finz').open) $('finz').showModal(); drawFin(true); }
function drawFin(forzar) {
  if (!$('finz').open) return; const act = document.activeElement; if (!forzar && $('fzbody').contains(act) && /^(INPUT|SELECT)$/.test(act.tagName)) return;
  const m = delMes(finMes), hoy = finMes === thisMonth(), max = Math.max(1, ...GASTO.map(c => Math.max(m.cats[c] || 0, S.fin.pres[c] || 0))), cs = GASTO.filter(c => m.cats[c] || S.fin.pres[c]).sort((a, b) => (m.cats[b] || 0) - (m.cats[a] || 0)), nm = monthName(finMes), hist = [5, 4, 3, 2, 1, 0].map(n => { const k = mesAntes(finMes, n); return [k, Math.max(0, delMes(k).gasto)]; }), hm6 = Math.max(1, ...hist.map(h => h[1])), fj = fijos(), mt = conEuros();
  const lista = m.l.filter(x => !finCat || catF(x) === finCat).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0), op = x => [...(x.i > 0 ? ['ingresos'] : []), ...GASTO, ...(x.i < 0 ? ['ahorro'] : []), 'interno'].map(c => `<option value="${c}" ${c === catF(x) ? 'selected' : ''}>${nomF(c)}</option>`).join('');
  let prev = ''; if (finPrev) { const [l, todo] = previos(), g = -suma(l.filter(x => x.i < 0)), i = suma(l.filter(x => x.i > 0)), ya = todo.length - l.length; prev = `<div class="fz-prev"><h3>¿Cargo estos movimientos?</h3><p>${l.length === 1 ? '1 nuevo' : l.length + ' nuevos'}: ${eur0(g)} de gastos y ${eur0(i)} de ingresos.${ya ? ` ${ya === 1 ? '1 ya estaba y no se repite' : ya + ' ya estaban y no se repiten'}.` : ''}${finPrev.fuera ? ` ${finPrev.fuera === 1 ? '1 línea queda' : finPrev.fuera + ' líneas quedan'} fuera por no tener importe en euros.` : ''}</p><ul>${l.slice(0, 5).map(x => `<li><time>${x.d.slice(8)}/${x.d.slice(5, 7)}</time><p>${esc(x.x)}</p><b class="${x.i > 0 ? 'mas' : ''}">${eur(x.i)}</b></li>`).join('')}</ul><label class="chk"><input type="checkbox" id="fzinv" ${finPrev.inv ? 'checked' : ''}><span>Los importes están al revés: lo positivo son gastos (pasa con algunas tarjetas).</span></label><div class="row">${l.length ? '<button class="go" id="fzok">Cargarlos</button>' : ''}<button class="soft" id="fzno">${l.length ? 'Cancelar' : 'Cerrar'}</button></div></div>`; }
  $('fzbody').innerHTML = `<p id="fzmsg" role="status">${esc(finMsg)}</p>${prev}
  <div class="mh fz-m"><button class="ar" data-fzm="1" aria-label="Mes anterior">‹</button><h3>${nm} ${finMes.slice(0, 4)}</h3><button class="ar" data-fzm="-1" aria-label="Mes siguiente" ${hoy ? 'disabled' : ''}>›</button></div>
  <div class="fz-n"><div><small>Gastado</small><b>${eur0(m.gasto)}</b></div><div><small>Ingresos</small><b>${eur0(m.ingreso)}</b></div><div><small>Apartado</small><b>${eur0(m.ahorro)}</b></div><div><small>${m.queda < 0 && m.ingreso ? 'Te has pasado' : 'Queda'}</small><b>${m.ingreso ? eur0(Math.abs(m.queda)) : '—'}</b></div></div>
  <div class="mg"><div><div class="mh"><h3>En qué se va</h3><button class="txt" id="fzlim">Proponer límites</button></div>${cs.map(c => { const t = m.cats[c] || 0, p = S.fin.pres[c]; return `<div class="fz-c"><p><b>${nomF(c)}</b><span>${eur0(t)}${p && t > p ? ` <em>${eur0(t - p)} de más</em>` : ''}</span></p><span class="fz-b ${p && t > p ? 'mal' : ''}"><i style="width:${Math.max(0, t) / max * 100}%"></i>${p ? `<u style="left:${p / max * 100}%"></u>` : ''}</span><label>Límite al mes<input type="text" inputmode="decimal" data-fzl="${c}" value="${p ? String(p / 100).replace('.', ',') : ''}" placeholder="Sin límite"></label></div>`; }).join('') || '<p class="no">Aún no hay gastos este mes.</p>'}</div>
  <div><h3>Gasto de los últimos seis meses</h3><div class="fz-h">${hist.map(([k, v]) => `<button data-fzk="${k}" ${k === finMes ? 'aria-current="true"' : ''} aria-label="${monthName(k)}: ${eur0(v)}"><small>${v ? eur0(Math.round(v / 100) * 100) : ''}</small><span><i style="height:${v / hm6 * 100}%"></i></span>${MON[+k.slice(5) - 1]}</button>`).join('')}</div>
  ${mt.length ? `<h3>Ahorro para tus metas</h3>${mt.map(g => { const q = cuota(g); return `<div class="fz-g"><p><b>${esc(g.n)}</b> ${eur0(Math.round(g.c * 100))} de ${eur0(Math.round(g.t * 100))}<small>${eur0(q.al)} al mes hasta ${monthName(q.fin).toLowerCase()} de ${q.fin.slice(0, 4)}. ${q.ini > thisMonth() ? `Empieza en ${monthName(q.ini).toLowerCase()}.` : q.falta ? `Este mes faltan ${eur0(q.falta)}.` : 'Este mes ya está.'}</small></p><form data-fza="${esc(g.id)}"><input type="text" inputmode="decimal" aria-label="Euros que apartas para ${esc(g.n)}" placeholder="${q.falta ? String(q.falta / 100).replace('.', ',') : 'Euros'}"><button class="soft">Apartar</button></form></div>`; }).join('')}` : '<h3>Ahorro para tus metas</h3><p class="no">Crea una meta de «Una cantidad que alcanzar» en euros y te diré cuánto apartar cada mes.</p>'}
  ${fj.length ? `<h3>Se repiten cada mes</h3><ul class="fz-f">${fj.slice(0, 8).map(([x, v]) => `<li><p>${esc(x)}</p><b>${eur(v)}</b></li>`).join('')}</ul><p class="no">En total, ${eur0(fj.reduce((a, x) => a + x[1], 0))} al mes. ¿Sigues usándolo todo?</p>` : ''}</div></div>
  <div class="mh fz-l"><h3>Movimientos</h3><select id="fzcat" aria-label="Filtrar por categoría"><option value="">Todos</option>${Object.keys(CF).map(c => `<option value="${c}" ${c === finCat ? 'selected' : ''}>${c === 'otros' ? 'Otros o sin categoría' : nomF(c)}</option>`).join('')}</select></div>
  <ul class="fz-mv">${lista.slice(0, finVer).map(x => `<li><time>${x.d.slice(8)}/${x.d.slice(5, 7)}</time><p>${esc(x.x)}</p>${x.m ? '<small>Para una meta</small>' : `<select data-fzc="${esc(x.id)}" aria-label="Categoría de ${esc(x.x)}">${op(x)}</select>`}<b class="${x.i > 0 ? 'mas' : ''}">${eur(x.i)}</b><button class="x" data-fzx="${esc(x.id)}" aria-label="Borrar ${esc(x.x)}">×</button></li>`).join('') || '<li class="no">Nada por aquí este mes.</li>'}</ul>${lista.length > finVer ? `<button class="soft" id="fzmas">Ver más (${lista.length - finVer})</button>` : ''}
  <h3>Privacidad</h3><label class="chk"><input type="checkbox" id="fzia" ${S.fin.ia ? 'checked' : ''}><span>Volta puede ver los totales por categoría, los límites y el ahorro de tus metas para aconsejarte. Los movimientos y los comercios nunca se envían.</span></label>
  <p class="note">Todo está solo en este ordenador y en tus copias. No hay conexión con tu banco. Los consejos son orientativos: no sustituyen a un profesional, y aquí no se mueve dinero ni se recomiendan inversiones.</p>
  <div class="row">${S.fin.car.length ? '<button class="soft" id="fzdes">Quitar la última carga del banco</button>' : ''}${S.fin.mov.length ? `<button class="soft" id="fzdel">${finBorra ? 'Sí, borrar todas mis finanzas' : 'Borrar todas mis finanzas'}</button>` : ''}</div>`;
}
const leeEuros = v => { const s = String(v).replace(/[\s€]/g, ''), m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d{1,2}))?$/.exec(s); return m ? +m[1].replace(/\./g, '') * 100 + (m[2] ? +m[2].padEnd(2, '0') : 0) : null; };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, r = (x = '') => { finMsg = x; drawFin(true); }; if (b.id !== 'fzdel') finBorra = false;
  if (b.id === 'finb') { cierraMando(); finCat = ''; openFin(); } else if (b.id === 'fzclose') $('finz').close(); else if (b.id === 'fzfile') abreExtracto(); else if (b.id === 'fzok') guardaExtracto(); else if (b.id === 'fzno') { finPrev = null; r(); }
  else if (d.fzm) { finMes = mesAntes(finMes, +d.fzm); finVer = 30; r(); } else if (d.fzk) { finMes = d.fzk; finVer = 30; r(); } else if (b.id === 'fzmas') { finVer += 100; r(); } else if (b.id === 'fzlim') limites();
  else if (d.fzx) { quitaMov(d.fzx); r('Borrado. Puedes deshacerlo en el centro de mando.'); }
  else if (b.id === 'fzdes') { const c = S.fin.car.pop(), n = S.fin.mov.length; S.fin.mov = S.fin.mov.filter(m => m.l !== c.id); paint(); r(`He quitado ${n - S.fin.mov.length} movimientos de esa carga.`); }
  else if (b.id === 'fzdel') { if (!finBorra) { finBorra = true; return r('Se borran los movimientos, los límites y lo aprendido. Tus metas no cambian. Pulsa otra vez para confirmarlo.'); } finBorra = false; S.fin = { ...fresh().fin, ia: S.fin.ia }; S.reg = S.reg.filter(e => e.q !== 'fin'); paint(); r('Borrado. Las copias de seguridad de los últimos días todavía lo tienen, hasta que se renueven.'); }
});
document.addEventListener('change', e => {
  const el = e.target, d = el.dataset;
  if (d.fzc) { const n = ponCat(d.fzc, el.value); finMsg = `Lo recordaré la próxima vez.${n ? ` También he cambiado ${n === 1 ? 'otro igual' : `otros ${n} iguales`}.` : ''}`; drawFin(true); }
  else if (d.fzl) { const v = el.value.trim() ? leeEuros(el.value) : 0; if (v === null) finMsg = 'Escribe el límite como 150 o 150,50.'; else { finMsg = ''; hazlo(v ? `Límite de ${nomF(d.fzl)}: ${eur0(v)}` : `Sin límite en ${nomF(d.fzl)}`, 'fin', () => { if (v) S.fin.pres[d.fzl] = v; else delete S.fin.pres[d.fzl]; }); } drawFin(true); }
  else if (el.id === 'fzcat') { finCat = el.value; finVer = 30; drawFin(true); } else if (el.id === 'fzia') { S.fin.ia = el.checked; save(true); if (!el.checked) api.aiNew().catch(() => { }); } else if (el.id === 'fzinv') { finPrev.inv = el.checked; drawFin(true); }
});
document.addEventListener('submit', e => {
  const f = e.target; if (f.id === 'fzf') {
    const v = leeEuros($('fzi').value), x = $('fzx').value.trim(), k = $('fzd').value || now, t = $('fzt').value; if (!v) finMsg = 'Escribe el importe como 12 o 12,50.'; else if (k > now) finMsg = 'Esa fecha todavía no ha llegado.';
    else { const i = t === 'i' ? v : -v; let m; hazlo(`${i < 0 ? 'Gasto' : 'Ingreso'}: ${x || 'Sin concepto'}, ${eur(v)}`, 'fin', () => { m = nuevoMov(x || (i < 0 ? 'Gasto' : 'Ingreso'), i, k); }); finMes = k.slice(0, 7); finMsg = `Anotado en ${nomF(m.c)}.${i < 0 && finMes === thisMonth() ? ' ' + comoVa(m.c) : ''}`; $('fzi').value = $('fzx').value = ''; $('fzi').focus(); } drawFin(true);
  } else if (f.dataset.fza) { const g = goal(f.dataset.fza), i = f.querySelector('input'), v = leeEuros(i.value || (i.placeholder === 'Euros' ? '' : i.placeholder)); if (!g || !v) finMsg = 'Escribe cuánto apartas, como 100 o 99,50.'; else { apartar(g, v); finMsg = `${eur0(v)} apuntados para ${g.n}. El dinero lo mueves tú en tu banco.`; } drawFin(true); }
});
