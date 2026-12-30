// Carta natal: posiciones reales de los planetas, calculadas en el ordenador, y ascendente con casas de signo entero.
const { tr, idioma } = require('./idioma');
const A = require('astronomy-engine');
const SIGNOS = ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'];
const PLANETAS = [['Sol', 'Sun'], ['Luna', 'Moon'], ['Mercurio', 'Mercury'], ['Venus', 'Venus'], ['Marte', 'Mars'], ['Júpiter', 'Jupiter'], ['Saturno', 'Saturn'], ['Urano', 'Uranus'], ['Neptuno', 'Neptune'], ['Plutón', 'Pluto']];
const mod = x => (x % 360 + 360) % 360, rad = Math.PI / 180, sign = l => SIGNOS[Math.floor(mod(l) / 30)];
function lon(body, t) { return mod(body === 'Sun' ? A.SunPosition(t).elon : body === 'Moon' ? A.EclipticGeoMoon(t).lon : A.Ecliptic(A.GeoVector(body, t, true)).elon); }
function utc(fecha, hora, zona) { // hora local de entonces a hora universal, con los cambios de hora históricos
  const [y, m, d] = fecha.split('-').map(Number), [h, n] = hora.split(':').map(Number), want = Date.UTC(y, m - 1, d, h, n);
  const f = new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const off = x => { const p = Object.fromEntries(f.formatToParts(x).map(p => [p.type, +p.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - x; };
  let x = want - off(want); return new Date(want - off(x));
}
function angles(date, lat, lng) {
  const t = A.MakeTime(date), r = mod(A.SiderealTime(t) * 15 + lng) * rad, e = A.e_tilt(t).tobl * rad, p = lat * rad;
  return { asc: mod(Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(e) + Math.tan(p) * Math.sin(e))) / rad), mc: mod(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(e)) / rad) };
}
function calcular({ fecha, hora = '', lugar = null }) {
  if (!/^\d{4}-\d\d-\d\d$/.test(fecha) || isNaN(new Date(fecha + 'T00:00Z')) || new Date(fecha + 'T00:00Z').toISOString().slice(0, 10) !== fecha) throw new Error(tr('Escribe una fecha de nacimiento válida.'));
  if (fecha < '1900-01-01' || new Date(fecha) > new Date()) throw new Error(tr('La fecha de nacimiento tiene que estar entre 1900 y hoy.'));
  if (hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) throw new Error(tr('Escribe la hora como HH:MM.'));
  const zona = lugar?.zona || 'UTC', exact = !!(hora && lugar), at = h => A.MakeTime(utc(fecha, h, zona)), t = at(hora || '12:00');
  const planetas = PLANETAS.map(([n, b]) => {
    const l = lon(b, t), o = { n, l: +l.toFixed(3), s: sign(l), g: Math.floor(l % 30) };
    if (!exact) { const [x, y] = hora ? [t.AddDays(-14 / 24), t.AddDays(14 / 24)].map(q => sign(lon(b, q))) : [at('00:00'), at('23:59')].map(q => sign(lon(b, q))); if (x !== y) o.o = x === o.s ? y : x; } // pudo cambiar de signo ese día
    if (b !== 'Sun' && b !== 'Moon' && mod(lon(b, t.AddDays(.5)) - lon(b, t.AddDays(-.5)) + 180) < 180) o.r = true; return o;
  });
  const c = { planetas }; if (!exact) return c;
  if (Math.abs(lugar.lat) > 66) return c; // cerca de los polos el ascendente no está bien definido
  const { asc, mc } = angles(t.date, lugar.lat, lugar.lon), a0 = Math.floor(asc / 30);
  for (const p of planetas) p.c = (Math.floor(p.l / 30) - a0 + 12) % 12 + 1;
  return { ...c, asc: { l: +asc.toFixed(3), s: sign(asc), g: Math.floor(asc % 30) }, mc: { l: +mc.toFixed(3), s: sign(mc), g: Math.floor(mc % 30) } };
}
async function lugares(q) {
  const base = process.env.AGENDA_DATOS && process.env.PRUEBA_LUGARES || 'https://geocoding-api.open-meteo.com';
  let r; try { r = await fetch(`${base}/v1/search?${new URLSearchParams({ name: String(q).slice(0, 80), count: 6, language: idioma().cod, format: 'json' })}`, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw 0; r = await r.json(); } catch { throw new Error(tr('No consigo buscar ese lugar. Revisa tu internet, o sigue sin él.')); }
  return (r.results || []).filter(x => x.timezone).map(x => ({ n: [x.name, x.admin1, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude, zona: x.timezone }));
}
module.exports = { calcular, lugares, angles, utc, SIGNOS };
