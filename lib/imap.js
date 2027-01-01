// Lector de correo por IMAP. Solo conoce las órdenes de esta lista: no hay ninguna para enviar, borrar, mover ni marcar.
const { tr } = require('./idioma'), tls = require('tls'), crypto = require('crypto'), mime = require('./mime');
const ORDENES = ['CAPABILITY', 'AUTHENTICATE', 'LOGIN', 'EXAMINE', 'UID SEARCH', 'UID FETCH', 'LOGOUT'];
const PRUEBA = process.env.AGENDA_DATOS && process.env.PRUEBA_IMAP ? JSON.parse(process.env.PRUEBA_IMAP) : null; // solo en los tests: { tubo, ca, hay }: un canal interno del ordenador y los servidores que existen
const fail = (t, code) => { throw Object.assign(new Error(t), { code }); };
let raices; // las autoridades de siempre y las que el propio ordenador da por buenas, como hacen los navegadores
const ca = () => { if (PRUEBA) return PRUEBA.ca; if (!raices) { let s = []; try { s = tls.getCACertificates('system'); } catch { } raices = [...new Set([...tls.rootCertificates, ...s])]; } return raices; };
const abre = (host, extra) => tls.connect({ ...(PRUEBA ? { path: PRUEBA.tubo + (PRUEBA.hay.includes(host) ? '' : '-no') } : { host, port: 993 }), servername: /^[\d.]+$/.test(host) ? '' : host, ca: ca(), minVersion: 'TLSv1.2', ...extra });
const FIRMA = /^(CERT_|UNABLE_TO_|DEPTH_ZERO|SELF_SIGNED|ERR_TLS_CERT|HOSTNAME_MISMATCH)/;
const firmante = host => new Promise(r => { // quién se ha presentado en lugar del servidor; por aquí no sale ningún dato
  const s = abre(host, { rejectUnauthorized: false }), fin = x => { s.destroy(); r(x); }; s.setTimeout(8000, () => fin('')); s.on('error', () => fin(''));
  s.on('secureConnect', () => { const c = s.getPeerCertificate(); fin([c?.issuer?.O, c?.issuer?.CN].flat().filter(Boolean).join(' ')); });
});
async function porque(e, host) { // el fallo de conexión, con palabras
  if (!FIRMA.test(e.code || '')) return Object.assign(new Error(tr`No consigo conectar con ${host}. Revisa tu internet.`), { code: 'red' });
  const m = (await firmante(host)).match(/\b(avast|avg|kaspersky|eset|bitdefender|norton|mcafee|dr\.? ?web|panda|sophos|g ?data)\b/i);
  return Object.assign(new Error(m ? tr`No he enviado tu contraseña. Tu antivirus (${m[0]}) revisa el correo y dice que no puede comprobar ${host}. Actualiza o reinstala el antivirus y vuelve a probar.` : tr`No he enviado tu contraseña. ${host} no demuestra que sea quien dice ser: su certificado no es válido.`), { code: 'firma' });
}
// Comprueba, sin dar ningún dato, si en esa dirección hay un servidor de correo: 'si', 'duda' (está, pero su certificado no convence) o ''
exports.hay = host => new Promise(r => { const s = abre(host), fin = x => { s.destroy(); r(x); }; s.setTimeout(7000, () => fin('')); s.on('error', e => fin(FIRMA.test(e.code || '') ? 'duda' : '')); s.once('data', d => fin(/^\* (OK|PREAUTH)/i.test(d.toString('latin1')) ? 'si' : '')); });

function habla(s) { // preguntas y respuestas con el servidor, con los bloques largos aparte
  let trozos = [], total = 0, avisa = null, mal = null, n = 0;
  const rompe = e => { mal ||= e || Object.assign(new Error(''), { code: 'CORTADA' }); avisa?.(); };
  s.on('data', d => { trozos.push(d); total += d.length; avisa?.(); }); s.on('error', rompe); s.on('close', () => rompe()); s.setTimeout(20000, () => s.destroy(Object.assign(new Error(''), { code: 'ETIMEDOUT' })));
  const mas = () => new Promise((ok, no) => { if (mal) return no(mal); avisa = () => { avisa = null; mal ? no(mal) : ok(); }; });
  const todo = () => { if (trozos.length > 1) trozos = [Buffer.concat(trozos)]; return trozos[0] || Buffer.alloc(0); }, toma = k => { const b = todo(); trozos = [b.subarray(k)]; total = b.length - k; return b.subarray(0, k); };
  const linea = async () => { let i; while ((i = todo().indexOf('\r\n')) < 0) { if (total > 2e6) fail('', 'RARO'); await mas(); } return toma(i + 2).subarray(0, i).toString('utf8'); };
  const respuesta = async () => { const r = { t: '', b: [] }; for (;;) { const x = await linea(), m = x.match(/\{(\d{1,9})\}$/); if (!m) { r.t += x; return r; } if (+m[1] > 4e6) fail('', 'RARO'); while (total < +m[1]) await mas(); r.t += x.slice(0, m.index) + '\0'; r.b.push(toma(+m[1])); } };
  const pide = async (orden, partes = [], sigue = '') => { // cada parte es texto, o un Buffer que va como bloque
    if (!ORDENES.includes(orden) || partes.some(p => typeof p === 'string' && /[\r\n]|BODY\[/i.test(p))) fail('Orden no permitida.', 'NO');
    const marca = 'A' + ++n, out = []; let txt = marca + ' ' + orden;
    const hasta = async f => { for (;;) { const r = await respuesta(); if (r.t.startsWith(marca + ' ')) { if (!/^\S+ OK\b/i.test(r.t)) fail(r.t.slice(marca.length + 1, 300), 'NEGADO'); return true; } if (r.t.startsWith('+')) { if (f()) return false; } else out.push(r); } };
    for (const p of partes) if (Buffer.isBuffer(p)) { s.write(`${txt} {${p.length}}\r\n`); if (await hasta(() => true)) return out; s.write(p); txt = ''; } else txt += ' ' + p;
    s.write(txt + '\r\n'); await hasta(() => { s.write(sigue + '\r\n'); sigue = '*'; }); return out;
  };
  return pide;
}
async function entra(pide, host, user, pass) {
  const puede = (await pide('CAPABILITY')).map(r => r.t).join(' ').toUpperCase();
  try { /\bAUTH=PLAIN\b/.test(puede) ? await pide('AUTHENTICATE', ['PLAIN'], Buffer.from(`\0${user}\0${pass}`).toString('base64')) : await pide('LOGIN', [Buffer.from(user), Buffer.from(pass)]); }
  catch (e) { if (e.code !== 'NEGADO') throw e; if (/UNAVAILABLE|INUSE|LIMIT|try again|too many/i.test(e.message)) fail(tr`${host} tiene problemas ahora mismo. Prueba en unos minutos.`, 'espera'); fail(tr('El servidor no acepta esa dirección o esa contraseña.'), 'clave'); }
}
// Abre la bandeja de entrada en modo de consulta (EXAMINE), hace «fn» y se despide
exports.sesion = async ({ host, user, pass }, fn) => {
  const s = abre(host);
  try {
    await new Promise((ok, no) => { s.setTimeout(15000, () => s.destroy(Object.assign(new Error(''), { code: 'ETIMEDOUT' }))); s.once('secureConnect', ok); s.once('error', no); });
    const pide = habla(s); await entra(pide, host, user, pass);
    const v = (await pide('EXAMINE', ['INBOX'])).map(r => r.t).join('\n'), sello = v.match(/UIDVALIDITY (\d+)/i)?.[1] || '0', vacia = /^\* 0 EXISTS/im.test(v);
    const trae = async (uids, que) => { if (!uids.length) return []; const l = await pide('UID FETCH', [uids.join(','), `(UID INTERNALDATE ${que})`]);
      return l.filter(r => /^\* \d+ FETCH/i.test(r.t) && r.b.length).map(r => ({ uid: +r.t.match(/\bUID (\d+)/i)?.[1], fecha: new Date((r.t.match(/INTERNALDATE "([^"]+)"/i)?.[1] || '').trim().replace(/-/, ' ').replace(/-/, ' ')), b: r.b[0] })).filter(r => uids.includes(r.uid)); };
    const busca = async criterios => vacia ? [] : (await pide('UID SEARCH', criterios)).filter(r => /^\* SEARCH/i.test(r.t)).flatMap(r => r.t.match(/\d+/g) || []).map(Number).sort((a, b) => b - a);
    const r = await fn({ busca, trae, sello }); await pide('LOGOUT').catch(() => { }); return r;
  } catch (e) { throw ['clave', 'espera'].includes(e.code) ? e : ['NEGADO', 'RARO', 'NO'].includes(e.code) ? Object.assign(new Error(tr`${host} ha rechazado la petición: ${e.message || 'IMAP'}`), { code: 'raro' }) : e.code && !e.message.startsWith('Orden') ? await porque(e, host) : e; }
  finally { s.destroy(); }
};

const MES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], dia = d => `${d.getDate()}-${MES[d.getMonth()]}-${d.getFullYear()}`;
const CAMPO = { from: 'FROM', to: 'TO', subject: 'SUBJECT', text: 'TEXT' };
function criterios(q, llano) { // de la búsqueda ya entendida a órdenes IMAP
  const raro = !llano && q.grupos.flat().some(t => /[^\x20-\x7e]/.test(t.v)), sin = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '');
  const uno = t => [(t.no ? 'NOT ' : '') + CAMPO[t.k], raro ? Buffer.from(t.v) : `"${sin(t.v).replace(/["\\]/g, '\\$&')}"`], o = l => l.length === 1 ? uno(l[0]) : ['OR', ...uno(l[0]), ...o(l.slice(1))];
  const l = [...(raro ? ['CHARSET UTF-8'] : []), ...(q.desde ? ['SINCE ' + dia(q.desde)] : []), ...(q.hasta ? ['BEFORE ' + dia(q.hasta)] : []), ...(q.nuevos ? ['UNSEEN'] : []), ...q.grupos.flatMap(o)];
  return { l: l.length > (raro ? 1 : 0) ? l : ['ALL'], raro };
}
const CABEZA = 'BODY.PEEK[HEADER.FIELDS (FROM SUBJECT LIST-UNSUBSCRIBE PRECEDENCE)]', BRUTO = n => `BODY.PEEK[]<0.${n}>`;
const marca = cuenta => crypto.createHash('sha256').update(cuenta).digest('hex').slice(0, 6); // dos buzones pueden repetir número: sin esto la IA los confundiría
const correo = (cuenta, sello, h, b, max) => { const t = mime.texto(b.b); return { cuenta, id: `${sello}-${b.uid}-${marca(cuenta)}`, de: h.de, asunto: h.asunto || tr('(sin asunto)'), fecha: (isNaN(b.fecha) ? new Date() : b.fecha).toISOString(), fragmento: t.slice(0, 200).replace(/\n/g, ' '), texto: t.slice(0, max), ...(t.length > max && { recortado: true }) }; };
exports.mails = (c, cuenta, q, n, max) => exports.sesion(c, async ({ busca, trae, sello }) => {
  const k = criterios(q); let uids; try { uids = await busca(k.l); } catch (e) { if (!k.raro || e.code !== 'NEGADO') throw e; uids = await busca(criterios(q, true).l); }
  const cab = new Map((await trae(uids.slice(0, q.personal ? 60 : n), CABEZA)).map(r => [r.uid, mime.cabeza(r.b)])); // los boletines, detrás: solo entran si sobra sitio
  const l = [...cab.keys()].sort((a, b) => (q.personal ? cab.get(a).lista - cab.get(b).lista : 0) || b - a).slice(0, n);
  return (await trae(l, BRUTO(98304))).map(r => correo(cuenta, sello, cab.get(r.uid), r, max));
});
exports.read = (c, cuenta, id) => { const m = String(id).match(/^(\d+)-(\d+)-([0-9a-f]{6})$/); if (!m || m[3] !== marca(cuenta)) fail(tr('Ese correo no existe.')); return exports.sesion(c, async ({ trae, sello }) => { const r = sello === m[1] && (await trae([+m[2]], BRUTO(1048576)))[0]; if (!r) fail(tr('Ese correo no existe.')); return correo(cuenta, sello, mime.cabeza(r.b), r, 12000); }); };
