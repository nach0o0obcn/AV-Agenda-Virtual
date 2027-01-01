// Lee un correo en bruto: cabeceras, partes, letras de cada país y texto sin formato. No abre adjuntos, imágenes ni enlaces.
const bytes = s => Buffer.from(s, 'latin1');
function letras(b, juego) { // sin juego de letras, o con uno falso, se prueba UTF-8 y después el occidental de siempre
  const j = String(juego || '').trim().toLowerCase();
  if (j && !/^(us-)?ascii$|^utf-?8$/.test(j)) try { return new TextDecoder(j).decode(b); } catch { }
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return /^utf-?8$/.test(j) ? new TextDecoder().decode(b) : new TextDecoder('windows-1252').decode(b); }
}
const qp = s => s.replace(/=[ \t]*\n/g, '').replace(/=([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
function rotulo(s) { // asunto y remitente: «=?utf-8?B?…?=». Una letra puede venir partida entre dos trozos seguidos
  const limpio = letras(bytes(s), ''); if (!s.includes('=?')) return limpio;
  const L = /=\?([^?\s]{1,40})\?([bq])\?([^?]*)\?=/gi; let out = '', fin = 0, cola = null; const suelta = () => { if (cola) out += letras(Buffer.concat(cola.b), cola.j); cola = null; };
  for (const m of s.matchAll(L)) {
    const medio = s.slice(fin, m.index), j = m[1].split('*')[0].toLowerCase(), b = m[2].toLowerCase() === 'b' ? Buffer.from(m[3], 'base64') : bytes(qp(m[3].replace(/_/g, ' ')));
    if (!cola || medio.trim() || cola.j !== j) { const pegado = cola && !medio.trim(); suelta(); if (!pegado) out += letras(bytes(medio), ''); cola = { j, b: [] }; }
    cola.b.push(b); fin = m.index + m[0].length;
  }
  suelta(); return out + letras(bytes(s.slice(fin)), '');
}
function cabeceras(s) { // { nombre: valor }, la primera de cada una
  const h = Object.create(null); for (const l of s.slice(0, 65536).replace(/\n[ \t]+/g, ' ').split('\n')) { const i = l.indexOf(':'), n = l.slice(0, i).trim().toLowerCase(); if (i > 0 && !(n in h)) h[n] = l.slice(i + 1).trim().slice(0, 4000); }
  return h;
}
const dato = (v, n) => { const m = String(v || '').match(new RegExp(`;\\s*${n}\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))`, 'i')); return m ? m[1] ?? m[2] : ''; };
function parte(s, hondo = 0) { // el texto de la primera parte que se puede leer; si no hay, la primera en HTML
  const i = s.startsWith('\n') ? 0 : s.indexOf('\n\n'), h = cabeceras(i < 0 ? s : s.slice(0, i)), cuerpo = i < 0 ? '' : s.slice(i + (s.startsWith('\n') ? 1 : 2)), tipo = (h['content-type'] || 'text/plain').split(';')[0].trim().toLowerCase();
  if (/^attachment/i.test(h['content-disposition'] || '') || hondo > 8) return {};
  if (tipo.startsWith('multipart/')) {
    const raya = dato(h['content-type'], 'boundary'); if (!raya) return {}; let html = '';
    for (const x of ('\n' + cuerpo).split('\n--' + raya).slice(1, 60)) { if (x.startsWith('--')) break; const r = parte(x.replace(/^[ \t]*\n/, ''), hondo + 1); if (r.texto) return r; html ||= r.html || ''; }
    return { html };
  }
  if (tipo !== 'text/plain' && tipo !== 'text/html') return {};
  const modo = (h['content-transfer-encoding'] || '').trim().toLowerCase(), t = letras(modo === 'base64' ? Buffer.from(cuerpo, 'base64') : bytes(modo === 'quoted-printable' ? qp(cuerpo) : cuerpo), dato(h['content-type'], 'charset'));
  return tipo === 'text/html' ? { html: t } : { texto: t.trim() && t };
}
const SIGNOS = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", euro: '€', iexcl: '¡', iquest: '¿', laquo: '«', raquo: '»', middot: '·', bull: '•', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', zwnj: '', shy: '', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', ccedil: 'ç', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ' };
function quita(s, abre, cierra) { // de una en una y siempre hacia delante: un correo raro no puede dejar la app pensando
  let out = '', i = 0; const m = s.toLowerCase(); for (;;) { const a = m.indexOf(abre, i); if (a < 0) return out + s.slice(i); out += s.slice(i, a) + ' '; const b = m.indexOf(cierra, a + abre.length); if (b < 0) return out; i = b + cierra.length; }
}
const plano = html => [['<!--', '-->'], ['<style', '</style>'], ['<script', '</script>'], ['<title', '</title>']].reduce((s, x) => quita(s, ...x), html)
  .replace(/<(br|\/p|\/div|\/tr|\/li|\/h[1-6])\b[^<>]*>/gi, '\n').replace(/<[^<>]*>/g, ' ')
  .replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|(\w{2,8}));/gi, (t, d, x, n) => { if (n) return Object.hasOwn(SIGNOS, n) ? SIGNOS[n] : t; const c = d ? +d : parseInt(x, 16); return c > 31 && c < 0x110000 && !(c > 0xd7ff && c < 0xe000) ? String.fromCodePoint(c) : ' '; });
const ordena = t => t.replace(/[\u200b-\u200f\u2060\ufeff\u034f\u00ad]/g, '').replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
exports.plano = plano; exports.ordena = ordena;
exports.cabeza = b => { const h = cabeceras(b.toString('latin1').replace(/\r\n?/g, '\n')); return { de: rotulo(h.from || '').slice(0, 300), asunto: rotulo(h.subject || '').replace(/\s+/g, ' ').trim().slice(0, 500), lista: !!h['list-unsubscribe'] || /^(bulk|list|junk)/i.test(h.precedence || '') }; };
exports.texto = b => { const r = parte(b.toString('latin1').replace(/\r\n?/g, '\n')); return ordena(r.texto || plano(r.html || '')); };
