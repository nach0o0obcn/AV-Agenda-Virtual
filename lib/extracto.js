// Lee el archivo de movimientos que descarga la persona de su banco. Todo ocurre en este ordenador: no hay conexión con ningún banco.
const zlib = require('zlib');
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const MAL = 'No reconozco ese archivo. Descarga de tu banco los movimientos en Excel (.xlsx), CSV o Norma 43.';

function centimos(v) { // «1.234,56», «-1,234.56», «(12,00)», «12,00-» o un número de Excel
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) : null;
  let s = String(v ?? '').replace(/[\s\u00a0€$"']|EUR/gi, '').replace(/[−–]/g, '-'); if (!/\d/.test(s)) return null;
  const neg = /^-|-$|^\(.*\)$/.test(s); s = s.replace(/^[+-]|-$|[()]/g, ''); if (!/^[\d.,]+$/.test(s)) return null;
  const m = /[.,](\d{1,2})$/.exec(s), ent = (m ? s.slice(0, m.index) : s).replace(/[.,]/g, ''), n = (+ent || 0) * 100 + (m ? +m[1].padEnd(2, '0') : 0); return neg ? -n : n;
}
const pad = n => String(n).padStart(2, '0'), real = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return y >= 2000 && y < 2100 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null; };
function fecha(v, mesPrimero) {
  if (typeof v === 'number') { if (v < 36526 || v > 73050) return null; const d = new Date(Math.round((Math.floor(v) - 25569) * 864e5)); return real(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  const s = String(v ?? '').trim(); let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s); if (m) return real(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(s); if (!m) return null; const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; return mesPrimero ? real(y, +m[1], +m[2]) : real(y, +m[2], +m[1]);
}
// Los números largos (tarjetas, cuentas) no hacen falta y no se guardan.
const limpia = s => String(s).replace(/\b[A-Z]{2}\d{2}(?:[ -]?\d){10,30}/g, ' ').replace(/[\dXx*]{8,}/g, ' ').replace(/(?:\d{4}[ -]){3}\d{1,4}/g, ' ').replace(/\s+/g, ' ').replace(/[\s:,;-]+$/, '').trim().slice(0, 120);

function texto(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}
function csv(t) {
  const cab = t.split(/\r?\n/).slice(0, 40).join('\n'), sep = [';', '\t', ',', '|'].map(s => [s, cab.split(s).length]).sort((a, b) => b[1] - a[1])[0][0], filas = [[]]; let c = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else if (x === '"' && !c.trim()) { q = true; c = ''; } else if (x === sep) { filas.at(-1).push(c); c = ''; } else if (x === '\n') { filas.at(-1).push(c.replace(/\r$/, '')); c = ''; filas.push([]); } else c += x; }
  filas.at(-1).push(c); return filas;
}
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const deco = s => s.replace(/&([a-z])(acute|tilde|uml|cedil);/gi, (m, c, k) => (c + { acute: '\u0301', tilde: '\u0303', uml: '\u0308', cedil: '\u0327' }[k.toLowerCase()]).normalize('NFC')).replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => { const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : e[0] === '#' ? +e.slice(1) : 0; return n ? n < 0x110000 ? String.fromCodePoint(n) : '' : ENT[e.toLowerCase()] ?? m; });
const html = t => [...t.matchAll(/<tr[\s>][\s\S]*?<\/tr>/gi)].map(r => [...r[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c => deco(c[1].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()));

function zip(b) { // lo justo para abrir un .xlsx, que es un zip con textos dentro
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error(MAL);
  const out = {}; let p = b.readUInt32LE(e + 16);
  for (let n = b.readUInt16LE(e + 10); n > 0 && b.readUInt32LE(p) === 0x02014b50; n--) {
    const met = b.readUInt16LE(p + 10), tam = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42); out[b.toString('utf8', p + 46, p + 46 + nl)] = () => { const ini = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), d = b.subarray(ini, ini + tam); return (met ? zlib.inflateRawSync(d, { maxOutputLength: 8e7 }) : d).toString('utf8').replace(/<(\/?)\w+:/g, '<$1'); };
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}
function xlsx(b) {
  const z = zip(b), txt = s => [...s.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => deco(m[1])).join(''), com = z['xl/sharedStrings.xml'] ? [...z['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => txt(m[1])) : [];
  const col = r => [...r.replace(/\d/g, '')].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
  return Object.keys(z).filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort().map(n => [...z[n]().matchAll(/<row[\s>][\s\S]*?<\/row>/g)].map(r => { const f = []; for (const c of r[0].matchAll(/<c((?:\s[^>]*?)?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const ref = /\sr="([A-Z]+)\d+"/.exec(c[1]), t = /\st="(\w+)"/.exec(c[1])?.[1], v = /<v>([\s\S]*?)<\/v>/.exec(c[2] || '')?.[1], i = ref ? col(ref[1]) : f.length; if (i < 200) f[i] = t === 's' ? com[+v] ?? '' : t === 'inlineStr' ? txt(c[2] || '') : v === undefined ? '' : t && t !== 'n' ? deco(v) : +v; } return Array.from(f, x => x ?? ''); }));
}

const FECHA = /\bfecha|\bdate\b|^f\.?\s?(oper|valor|cont)/, OTRO = /saldo|balance|disponible|original|comision|\bfee\b|divisa|moneda|currency|exchange|cambio/;
function tabla(filas) {
  for (let i = 0; i < Math.min(filas.length, 60); i++) {
    const h = filas[i].map(norm), busca = (r, no) => h.findIndex(x => r.test(x) && !no?.test(x)); let f = busca(FECHA, /valor|value/); if (f < 0) f = busca(FECHA); if (f < 0) continue;
    const imp = busca(/importe|amount|cantidad|^euros?$/, OTRO), car = busca(/cargo|\bdebe\b|debit|gasto|salida|retirada/, OTRO), abo = busca(/abono|\bhaber\b|credit|ingreso|entrada/, OTRO); if (imp < 0 && (car < 0 || abo < 0)) continue;
    const div = busca(/^(divisa|moneda|currency)/), est = busca(/^(state|estado)$/), con = h.map((x, j) => /concepto|descrip|detalle|movimiento|observa|comercio|beneficiario|ordenante|partner name|payee|merchant|referencia de pago|reference$|mas datos/.test(x) && ![f, imp, car, abo].includes(j) && !FECHA.test(x) ? j : -1).filter(j => j >= 0), datos = filas.slice(i + 1);
    const mes = datos.some(r => /^\d{1,2}[-/.](1[3-9]|2\d|3[01])[-/.]/.test(r[f])) && !datos.some(r => /^(1[3-9]|2\d|3[01])[-/.]/.test(r[f])); let fuera = 0; const mov = [];
    for (const r of datos) {
      const d = fecha(r[f], mes); if (!d) continue; const n = imp >= 0 ? centimos(r[imp]) : (Math.abs(centimos(r[abo]) || 0) - Math.abs(centimos(r[car]) || 0));
      if (!n || (div >= 0 && r[div] && !/eur|€/i.test(r[div])) || (est >= 0 && /revert|pend|declin|fail|cancel|rechaz/i.test(r[est]))) { fuera++; continue; }
      const x = [...new Set(con.map(j => String(r[j] ?? '').trim()).filter(Boolean))].join(' '); mov.push({ d, x: limpia(x) || 'Movimiento del banco', i: n });
    }
    if (mov.length) return { mov, fuera };
  }
  return null;
}
function n43(t) { // Norma 43, el formato común de los bancos españoles
  const mov = []; for (const l of t.split(/\r?\n/)) {
    if (l.startsWith('22')) { const d = real(2000 + +l.slice(10, 12), +l.slice(12, 14), +l.slice(14, 16)), n = +l.slice(28, 42); if (d && n) mov.push({ d, x: l.slice(52, 80).trim(), i: l[27] === '1' ? -n : n, c: '' }); }
    else if (l.startsWith('23') && mov.length) mov.at(-1).c += ' ' + l.slice(4).trim();
  }
  return mov.map(({ d, x, i, c }) => ({ d, i, x: limpia(c.trim() || x) || 'Movimiento del banco' }));
}
const ofx = t => [...t.matchAll(/<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi)].map(m => { const v = k => deco(new RegExp(`<${k}>([^<\\r\\n]*)`, 'i').exec(m[1])?.[1].trim() || ''), f = v('DTPOSTED'); return { d: real(+f.slice(0, 4), +f.slice(4, 6), +f.slice(6, 8)), x: limpia([...new Set([v('NAME'), v('MEMO')])].filter(Boolean).join(' ')) || 'Movimiento del banco', i: centimos(v('TRNAMT')) }; }).filter(m => m.d && m.i);

function leer(b) {
  if (b.length > 2e7) throw new Error('Ese archivo es demasiado grande. Descarga menos meses.');
  if (b.toString('latin1', 0, 4) === '%PDF') throw new Error('Los PDF no se leen bien. Descarga de tu banco los mismos movimientos en Excel o CSV.');
  if (b.length > 8 && b.readUInt32BE(0) === 0xd0cf11e0) throw new Error('Es un Excel antiguo (.xls). Ábrelo, guárdalo como .xlsx o CSV y vuelve a cargarlo.');
  let r = null;
  if (b.length > 22 && b.readUInt32LE(0) === 0x04034b50) { let h; try { h = xlsx(b); } catch { throw new Error(MAL); } for (const f of h) if ((r = tabla(f))) break; }
  else { const t = texto(b); if (/<STMTTRN>/i.test(t)) r = { mov: ofx(t), fuera: 0 }; else if (/^11\d{18}/.test(t) && /^22/m.test(t)) r = { mov: n43(t), fuera: 0 }; else r = tabla(/<table/i.test(t) ? html(t) : csv(t.replace(/^\ufeff/, ''))); }
  if (!r?.mov.length) throw new Error(MAL); if (r.mov.length > 20000) throw new Error('Ese archivo tiene demasiados movimientos. Descarga menos meses.'); return r;
}
module.exports = { leer, centimos, fecha, limpia };
