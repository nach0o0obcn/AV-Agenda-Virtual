// El relevo: cuando una IA no puede responder, sigue otra de las que la persona ha conectado y permitido. La lista llega de la ventana, en su orden.
// Solo cambia si la IA no está disponible. Nunca porque haya dicho que no, ni después de «Parar», ni si ya había empezado a cambiar la agenda.
const { tr } = require('./idioma');
const MINUTOS = { limite: 30, sesion: 30, clave: 30, modelo: 30, caida: 5, tarde: 5, raro: 5, red: 1 }; // lo que descansa cada una si no dice a qué hora vuelve
const descansan = {}; let di = () => { }, paradas = 0, cambios = 0;

const estado = () => { for (const p of Object.keys(descansan)) if (descansan[p].hasta <= Date.now()) delete descansan[p]; return { ...descansan }; };
const despierta = p => { if (descansan[p]) { delete descansan[p]; di({ descansan: estado() }); } };

async function con(lista, hacer) {
  const l = [].concat(lista), v = paradas, duermen = estado(), libres = l.filter(p => !duermen[p]), orden = libres.length ? libres : l, fallos = [];
  const sigue = () => { if (v !== paradas) throw new Error(tr('Lo he dejado a medias, como me has pedido.')); };
  for (const [i, p] of orden.entries()) {
    const c = cambios;
    try { const r = await hacer(p, sigue); despierta(p); return r; } catch (e) {
      if (!MINUTOS[e.por]) throw e;
      const ya = Date.now(); descansan[p] = { por: e.por, hasta: Math.min(Math.max(e.hasta || ya + MINUTOS[e.por] * 6e4, ya + 6e4), ya + 7 * 864e5) };
      fallos.push(e.message); const a = v === paradas && c === cambios ? orden[i + 1] : ''; di({ descansan: estado(), de: p, a });
      if (!a) throw new Error([...new Set(fallos)].join(' '));
    }
  }
}
// Cuenta los cambios hechos en la agenda: una petición que ya ha cambiado algo no se repite sola con otra IA.
const vigila = fn => async (name, input) => { const cambia = !/^(ver_|leer_)/.test(name); if (cambia) cambios++; try { return await fn(name, input); } catch (e) { if (cambia) cambios--; throw e; } };

// «resets 3:45pm», «resets Mon 12:00am», «try again at 3:45 PM», «try again at Jan 5th, 2027 3:36 PM»: la hora a la que vuelve, siempre en la hora del ordenador.
const DIAS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], MESES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const HORA = new RegExp(`(?:resets|try again)(?:\\s+(?:at|on))?\\s+(?:(${DIAS.join('|')})[a-z]*,?\\s+)?(?:(${MESES.join('|')})[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(?:(\\d{4}),?\\s+)?)?(?:at\\s+)?(\\d{1,2})(?::(\\d\\d))?\\s*([ap])\\.?m`, 'i');
function vuelta(t, ya = new Date()) {
  const m = HORA.exec(t); if (!m || +m[5] > 12 || +m[6] > 59) return 0;
  const d = new Date(ya); d.setHours(+m[5] % 12 + (/p/i.test(m[7]) ? 12 : 0), +m[6] || 0, 0, 0);
  if (m[2]) { d.setMonth(MESES.indexOf(m[2].toLowerCase()), +m[3]); if (m[4]) d.setFullYear(+m[4]); else if (d < ya - 864e5) d.setFullYear(d.getFullYear() + 1); }
  else if (m[1]) { d.setDate(d.getDate() + (DIAS.indexOf(m[1].toLowerCase()) - d.getDay() + 7) % 7); if (d <= ya) d.setDate(d.getDate() + 7); }
  else if (d <= ya) { d.setDate(d.getDate() + 1); if (d - ya > 6 * 36e5) return +ya + 3e5; } // sin día es hoy o esta madrugada; si no, acaba de pasar
  return +d + 6e4;
}
module.exports = { con, vigila, vuelta, estado, despierta, para: () => { paradas++; }, setup: fn => { di = fn; } };
