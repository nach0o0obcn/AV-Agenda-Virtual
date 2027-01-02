// Todos los correos de la persona en un solo sitio y solo para leer: Gmail (lib/google), Microsoft (lib/outlook) y los demás por IMAP (lib/imap).
const { tr } = require('./idioma'), dns = require('dns').promises, vault = require('./vault'), google = require('./google'), outlook = require('./outlook'), imap = require('./imap');
const PRUEBA = process.env.AGENDA_DATOS && process.env.PRUEBA_DNS ? JSON.parse(process.env.PRUEBA_DNS) : null; // solo en los tests: { dominio: { mx, srv } }
const fail = t => { throw new Error(t); }, c = () => vault.get().correo ||= { cuentas: {}, microsoft: '' }, tiene = a => Object.hasOwn(c().cuentas, a);
const FIJOS = { // los que no dependen del dominio; «clave» dice dónde se crea la contraseña de aplicación
  icloud: { n: 'iCloud', host: 'imap.mail.me.com', clave: 'claveApple', de: /^(icloud|me|mac)\.com$/, mx: /\.icloud\.com$/ },
  yahoo: { n: 'Yahoo', host: 'imap.mail.yahoo.com', clave: 'claveYahoo', de: /^(yahoo\.[a-z.]+|ymail\.com|rocketmail\.com|myyahoo\.com)$/, mx: /\.(yahoodns\.net|mail\.yahoo\.com)$/ },
  aol: { n: 'AOL', host: 'imap.aol.com', clave: 'claveAol', de: /^aol\.[a-z.]+$/, mx: /\.aol\.com$/ },
  microsoft: { n: 'Microsoft', de: /^(outlook|hotmail|live|msn|windowslive)\.[a-z.]+$/, mx: /\.(outlook\.com|mx\.microsoft)$/ },
  google: { n: 'Gmail', de: /^(gmail|googlemail)\.com$/, mx: /(^|\.)(google|googlemail)\.com$/ },
  cerrado: { n: 'Proton', de: /^(proton\.me|protonmail\.(com|ch)|pm\.me|tuta\.(com|io)|tutanota\.(com|de)|tutamail\.com)$/, mx: /\.(protonmail\.ch|tutanota\.de)$/ }
};
const SERVIDOR = [ // alojamientos habituales: por dónde entra el correo del dominio → por dónde se lee. Si no está, se busca y, si no aparece, lo escribe la persona
  [/\.ionos\.(es|com|de|fr|it|co\.uk)$|\.kundenserver\.de$/, 'imap.ionos.es'], [/\.hostinger\.com$/, 'imap.hostinger.com'], [/\.ovh\.(net|es)$/, 'ssl0.ovh.net'], [/\.zoho\.eu$/, 'imappro.zoho.eu'], [/\.zoho\.com$/, 'imappro.zoho.com'],
  [/\.secureserver\.net$/, 'imap.secureserver.net'], [/\.messagingengine\.com$/, 'imap.fastmail.com'], [/\.gandi\.net$/, 'mail.gandi.net'], [/\.privateemail\.com$/, 'mail.privateemail.com'], [/\.(rzone|strato)\.(de|com)$/, 'imap.strato.de'], [/\.infomaniak\.(ch|com)$/, 'mail.infomaniak.com'], [/\.dondominio\.com$/, 'imap.dondominio.com']
];
const CASA = { 'gmx.es': 'imap.gmx.com', 'gmx.com': 'imap.gmx.com', 'gmx.net': 'imap.gmx.net', 'gmx.de': 'imap.gmx.net', 'web.de': 'imap.web.de', 'libero.it': 'imapmail.libero.it', 'orange.fr': 'imap.orange.fr', 'free.fr': 'imap.free.fr', 'fastmail.com': 'imap.fastmail.com', 'posteo.de': 'posteo.de', 'mail.ru': 'imap.mail.ru', 'yandex.ru': 'imap.yandex.com', 'yandex.com': 'imap.yandex.com', 'zoho.com': 'imap.zoho.com', 'zohomail.eu': 'imap.zoho.eu' };
const DIRECCION = /^[^\s@"<>]{1,64}@([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+)$/, HOST = /^(?=.{3,200}$)[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
const limpia = a => { const x = String(a || '').trim().toLowerCase(); return DIRECCION.test(x) ? x : fail(tr('Escribe la dirección completa, por ejemplo ana@example.com.')); };
const pronto = (p, ms, no) => Promise.race([p.catch(() => no), new Promise(r => setTimeout(r, ms, no))]), baja = x => String(x).toLowerCase().replace(/\.$/, '');
const mx = d => PRUEBA ? Promise.resolve(PRUEBA[d]?.mx || []) : pronto(dns.resolveMx(d).then(l => l.sort((a, b) => a.priority - b.priority).map(x => baja(x.exchange))), 6000, []);
const srv = d => PRUEBA ? Promise.resolve(PRUEBA[d]?.srv || []) : pronto(dns.resolveSrv('_imaps._tcp.' + d).then(l => l.filter(x => x.port === 993).map(x => baja(x.name))), 6000, []);

// De quién es una dirección y cómo se conecta. Solo pregunta por el dominio y nunca da la dirección
exports.mira = async email => {
  const a = limpia(email), d = a.split('@')[1]; if (tiene(a) || google.status().accounts.includes(a)) fail(tr('Esa cuenta ya está conectada.'));
  const es = (t, mas) => ({ a, t, n: FIJOS[t]?.n || '', host: FIJOS[t]?.host || '', clave: FIJOS[t]?.clave || '', ...mas });
  for (const [t, x] of Object.entries(FIJOS)) if (x.de.test(d)) return es(t);
  if (Object.hasOwn(CASA, d)) return es('imap', { host: CASA[d], seguro: true });
  const [m, s] = await Promise.all([mx(d), srv(d)]); for (const [t, x] of Object.entries(FIJOS)) if (m.some(y => x.mx.test(y))) return es(t, { propio: true });
  const fijo = SERVIDOR.find(([r]) => m.some(y => r.test(y)))?.[1], l = [...new Set([...s, fijo, 'imap.' + d, 'mail.' + d, m[0]].filter(h => h && HOST.test(h)))], r = await Promise.all(l.map(imap.hay)), i = r.indexOf('si') >= 0 ? r.indexOf('si') : r.indexOf('duda');
  return es('imap', { host: i >= 0 ? l[i] : fijo || '', seguro: i >= 0 || !!fijo });
};
const perdidas = new Set(), lee = async (a, f) => { try { const r = await f(); perdidas.delete(a); return r; } catch (e) { if (tiene(a) && ['clave', 'caducado'].includes(e.code)) perdidas.add(a); throw e; } }; // cuentas que ya no dejan leer: contraseña cambiada o permiso caducado
const pon = (a, x) => { const antes = c().cuentas[a]; c().cuentas[a] = x; try { vault.save(); perdidas.delete(a); } catch (e) { if (antes) c().cuentas[a] = antes; else delete c().cuentas[a]; throw e; } };
exports.add = async ({ email, pass, host, user, t }) => { // se guarda solo si el servidor la acepta; también sirve para cambiar la contraseña
  const a = limpia(email), ya = tiene(a) ? c().cuentas[a] : null, tipo = ya?.t || (['icloud', 'yahoo', 'aol'].includes(t) ? t : 'imap'), casa = FIJOS[tipo]?.host || ya?.host || baja(String(host || '').trim());
  if (ya?.t === 'microsoft' || google.status().accounts.includes(a)) fail(tr('Esa cuenta ya está conectada.')); if (!HOST.test(casa)) fail(tr('Falta el servidor de tu correo. Suele parecerse a imap.example.com.'));
  const clave = String(pass || '').replace(/[\r\n\0]/g, ''), p = tipo === 'yahoo' || tipo === 'aol' ? clave.replace(/\s/g, '') : clave.trim(); if (!p) fail(tr('El servidor no acepta esa dirección o esa contraseña.'));
  const quien = String(user || ya?.user || '').trim(), prueba = quien ? [quien] : tipo === 'icloud' && FIJOS.icloud.de.test(a.split('@')[1]) ? [a.split('@')[0], a] : [a]; // Apple suele pedir solo el nombre
  for (const [i, u] of prueba.entries()) try { await imap.sesion({ host: casa, user: u, pass: p }, () => { }); pon(a, { t: tipo, host: casa, user: u, pass: p }); return a; } catch (e) { if (e.code !== 'clave' || i === prueba.length - 1) throw e; }
};
const GUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, MALID = () => tr('Ese identificador no es correcto. Son 36 letras, números y guiones.');
exports.microsoft = id => { const x = String(id || '').trim(), antes = c().microsoft; if (!GUID.test(x)) fail(MALID()); if (antes && antes !== x && Object.values(c().cuentas).some(y => y.t === 'microsoft')) fail(tr('Esa cuenta ya está conectada.')); c().microsoft = x; try { vault.save(); } catch (e) { c().microsoft = antes; throw e; } };
exports.entra = async (open, pista, misma) => {
  if (!c().microsoft) fail(MALID()); const r = await outlook.entra(open, c().microsoft, String(pista || ''));
  if (misma && r.cuenta !== pista) fail(tr('Has elegido otra cuenta. Se conserva tu conexión anterior.')); if (google.status().accounts.includes(r.cuenta) || (tiene(r.cuenta) && c().cuentas[r.cuenta].t !== 'microsoft')) fail(tr('Esa cuenta ya está conectada.'));
  pon(r.cuenta, { t: 'microsoft', refresh: r.refresh }); r.listo(); return r.cuenta;
};
exports.remove = a => { if (!tiene(a)) fail(tr('Esa cuenta no está conectada.')); const x = c().cuentas[a]; delete c().cuentas[a]; try { vault.save(); } catch (e) { c().cuentas[a] = x; throw e; } outlook.olvida(a); perdidas.delete(a); return x.t; };
const renueva = (a, x) => llave => { if (c().cuentas[a] === x) { x.refresh = llave; vault.save(); } };
exports.check = async a => { if (!tiene(a)) fail(tr('Esa cuenta no está conectada.')); const x = c().cuentas[a]; await lee(a, () => x.t === 'microsoft' ? outlook.check(c().microsoft, a, x, renueva(a, x)) : imap.sesion(x, () => { })); return true; };
exports.status = () => ({ microsoft: !!c().microsoft, cuentas: Object.entries(c().cuentas).map(([a, x]) => ({ a, t: x.t, n: FIJOS[x.t]?.n || '', clave: FIJOS[x.t]?.clave || '', host: x.host || '', perdida: perdidas.has(a) })) });

// La búsqueda se escribe siempre como en Gmail; aquí se entiende lo que también pueden hacer los demás
exports.entiende = (q, hoy = new Date()) => {
  const r = { grupos: [], desde: null, hasta: null, nuevos: false, personal: /-category:/.test(q) }, DIAS = { d: 1, w: 7, m: 30, y: 365 }, menos = (n, u) => { const d = new Date(hoy); d.setDate(d.getDate() - n * DIAS[u]); return d; }, fecha = v => { const m = v.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const t = String(q).slice(0, 500).replace(/(\w+):\(([^()]*)\)/g, (_, k, v) => (v.match(/-?"[^"]*"|[^\s"]+/g) || []).map(x => x === 'OR' ? x : x.startsWith('-') ? `-${k}:${x.slice(1)}` : `${k}:${x}`).join(' ')); let une = false;
  for (const m of t.matchAll(/(-?)(?:([a-z_]+):)?(?:"([^"]*)"|([^\s()"{}]+))/gi)) {
    const k = (m[2] || '').toLowerCase(), v = (m[3] ?? m[4]).trim().slice(0, 100), n = v.match(/^(\d{1,4})([dwmy])$/i); if (!m[2] && m[4] === 'OR') { une = true; continue; } if (!v || (!m[2] && m[4] === 'AND')) continue;
    if (k === 'newer_than') { if (n) r.desde = menos(+n[1], n[2].toLowerCase()); } else if (k === 'older_than') { if (n) r.hasta = menos(+n[1], n[2].toLowerCase()); } else if (k === 'after') r.desde = fecha(v) || r.desde; else if (k === 'before') r.hasta = fecha(v) || r.hasta; else if (k === 'is') { if (/^unread$/i.test(v) && !m[1]) r.nuevos = true; }
    else if (!k || ['from', 'to', 'subject'].includes(k)) { const x = { k: k || 'text', v, no: !!m[1] }; if (une && r.grupos.length) r.grupos.at(-1).push(x); else r.grupos.push([x]); }
    une = false; // «in:», «category:», «label:» y «has:» no existen fuera de Gmail: se busca en la bandeja de entrada
  }
  return r;
};
exports.mails = async (q, n = 20, max = 1500) => { // una cuenta con fallo no impide leer las demás
  const k = exports.entiende(q), errors = [], g = google.mails(q, n, max), l = await Promise.all(Object.entries(c().cuentas).map(async ([a, x]) => { try { return await lee(a, () => x.t === 'microsoft' ? outlook.mails(c().microsoft, a, x, k, n, max, renueva(a, x)) : imap.mails(x, a, k, n, max)); } catch (e) { errors.push(e.message.includes(a) ? e.message : `${a}: ${e.message}`); return []; } })), r = await g;
  return { mails: [...r.mails, ...l.flat()].sort((a, b) => a.fecha < b.fecha ? 1 : -1), errors: [...r.errors, ...errors] };
};
exports.read = (a, id) => { if (!tiene(a)) return google.read(a, id); const x = c().cuentas[a]; return lee(a, () => x.t === 'microsoft' ? outlook.read(c().microsoft, a, x, id, renueva(a, x)) : imap.read(x, a, id)); };
