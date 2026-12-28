// Google: varias cuentas, correo en solo lectura y calendario con lectura y escritura.
const http = require('http'), crypto = require('crypto'), vault = require('./vault');
const B = process.env.AGENDA_DATOS && process.env.PRUEBA_GOOGLE; // solo en los tests
const URLS = { auth: B ? B + '/auth' : 'https://accounts.google.com/o/oauth2/v2/auth', token: B ? B + '/token' : 'https://oauth2.googleapis.com/token', revoke: B ? B + '/revoke' : 'https://oauth2.googleapis.com/revoke', gmail: (B || 'https://gmail.googleapis.com') + '/gmail/v1/users/me/', cal: (B || 'https://www.googleapis.com') + '/calendar/v3/calendars/primary/events' };
const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/calendar.events'];
const g = () => vault.get().google ||= { client: null, accounts: {} };
const live = {}; // permisos temporales, solo en memoria
let pending;
const fail = t => { throw new Error(t); };

exports.status = () => ({ client: !!g().client, accounts: Object.keys(g().accounts) });
exports.setClient = text => {
  let c; try { c = JSON.parse(text).installed; } catch { }
  if (!c?.client_id || !c.client_secret) fail('Ese archivo no es el correcto. En Google, crea un cliente de tipo «App de escritorio» y descarga su JSON.');
  g().client = { id: c.client_id, secret: c.client_secret }; vault.save();
};
async function token(body) {
  const c = g().client || fail('Falta el archivo de permiso de Google.');
  const r = await fetch(URLS.token, { method: 'POST', body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, ...body }) }).catch(() => fail('No consigo conectar con Google. Revisa tu internet.'));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error('Google no ha aceptado el permiso.'), { code: j.error });
  return j;
}
exports.add = async open => {
  const c = g().client || fail('Primero elige el archivo de permiso de Google.');
  pending?.(); const b64 = n => crypto.randomBytes(n).toString('base64url'), verifier = b64(48), state = b64(24);
  const srv = http.createServer(); await new Promise((r, j) => srv.once('error', j).listen(0, '127.0.0.1', r));
  const redirect = `http://127.0.0.1:${srv.address().port}`;
  try {
    const code = await new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error('Se ha acabado el tiempo para conectar. Vuelve a intentarlo.')), 3e5); timer.unref?.();
      pending = () => { clearTimeout(timer); rej(new Error('Conexión cancelada.')); };
      srv.on('request', (q, a) => {
        const u = new URL(q.url, redirect); if (u.pathname !== '/' || u.searchParams.get('state') !== state) { a.writeHead(404); return a.end(); }
        a.writeHead(200, { 'content-type': 'text/html; charset=utf-8', connection: 'close' }); a.end('<body style="font:20px system-ui;background:#fbeee1;color:#33261f;padding:15vh 10vw"><h1>Listo</h1><p>Ya puedes volver a AV - Agenda Virtual.</p>');
        clearTimeout(timer); const k = u.searchParams.get('code'); k ? res(k) : rej(new Error('No has dado permiso a la aplicación.'));
      });
      open(URLS.auth + '?' + new URLSearchParams({ client_id: c.id, redirect_uri: redirect, response_type: 'code', scope: SCOPES.join(' '), state, code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent select_account' }));
    });
    const k = await token({ grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: redirect });
    if (!k.refresh_token) fail('Google no ha dado un permiso duradero. Vuelve a intentarlo.');
    if (!SCOPES.every(s => (k.scope || '').split(' ').includes(s))) fail('Faltan permisos. Vuelve a conectar y marca las casillas de correo y calendario.');
    const me = await (await fetch(URLS.gmail + 'profile', { headers: { authorization: 'Bearer ' + k.access_token } })).json();
    if (!me.emailAddress) fail('No puedo leer la cuenta. Comprueba que la API de Gmail está activada en tu proyecto de Google.');
    g().accounts[me.emailAddress] = { refresh: k.refresh_token }; live[me.emailAddress] = [k.access_token, Date.now() + (k.expires_in - 60) * 1e3]; vault.save(); return me.emailAddress;
  } finally { pending = null; srv.close(); }
};
exports.remove = async a => { const r = g().accounts[a]?.refresh; delete g().accounts[a]; delete live[a]; vault.save(); if (r) await fetch(URLS.revoke, { method: 'POST', body: new URLSearchParams({ token: r }) }).catch(() => { }); };

async function call(a, url, opt = {}) {
  const acc = Object.hasOwn(g().accounts, a) ? g().accounts[a] : fail('Esa cuenta no está conectada.');
  if (!live[a] || live[a][1] < Date.now()) {
    try { const k = await token({ grant_type: 'refresh_token', refresh_token: acc.refresh }); live[a] = [k.access_token, Date.now() + (k.expires_in - 60) * 1e3]; }
    catch (e) { fail(e.code === 'invalid_grant' ? `El permiso de ${a} ha caducado. Vuelve a conectarla en Ajustes.` : e.message); }
  }
  const r = await fetch(url, { ...opt, headers: { authorization: 'Bearer ' + live[a][0], ...opt.headers, ...(opt.body && { 'content-type': 'application/json' }) } }).catch(() => fail('No consigo conectar con Google. Revisa tu internet.'));
  if (r.status === 412) fail('La cita ha cambiado en Google. Actualiza la agenda y revisa ambas horas antes de continuar.');
  if (r.status === 401) delete live[a];
  if (!r.ok) { const j = await r.json().catch(() => ({})); fail(`Google (${a}): ${j.error?.message?.slice(0, 180) || 'error ' + r.status}`); }
  return r.status === 204 ? null : r.json();
}
const dec = d => Buffer.from(d, 'base64url').toString('utf8');
const find = (p, type) => p.mimeType === type && p.body?.data ? dec(p.body.data) : (p.parts || []).reduce((r, x) => r || find(x, type), '');
const body = p => (find(p, 'text/plain') || find(p, 'text/html').replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
const mail = (a, m, max) => { const h = n => m.payload.headers?.find(x => x.name.toLowerCase() === n)?.value || '', b = body(m.payload); return { cuenta: a, id: m.id, de: h('from'), asunto: h('subject') || '(sin asunto)', fecha: new Date(+m.internalDate).toISOString(), fragmento: m.snippet || '', texto: b.slice(0, max), ...(b.length > max && { recortado: true }) }; };

exports.mails = async (q, n = 20, max = 1500) => { // una cuenta con fallo no impide leer las demás
  const out = [], errors = [];
  await Promise.all(Object.keys(g().accounts).map(async a => { try {
    const l = (await call(a, URLS.gmail + 'messages?' + new URLSearchParams({ q, maxResults: n }))).messages || [];
    for (let i = 0; i < l.length; i += 5) out.push(...(await Promise.all(l.slice(i, i + 5).map(m => call(a, URLS.gmail + `messages/${m.id}?format=full`)))).map(m => mail(a, m, max)));
  } catch (e) { errors.push(e.message); } }));
  return { mails: out.sort((a, b) => a.fecha < b.fecha ? 1 : -1), errors };
};
exports.read = async (a, id) => /^[\w-]+$/.test(id) ? mail(a, await call(a, URLS.gmail + `messages/${id}?format=full`), 12000) : fail('Ese correo no existe.');
exports.events = async (from, to) => {
  const out = [], errors = [];
  await Promise.all(Object.keys(g().accounts).map(async a => { try {
    let page = ''; do {
      const r = await call(a, URLS.cal + '?' + new URLSearchParams({ timeMin: from, timeMax: to, singleEvents: 'true', orderBy: 'startTime', maxResults: '2500', ...(page && { pageToken: page }) }));
      for (const e of r.items || []) if (e.status !== 'cancelled' && e.start) out.push({ a, id: e.id, tag: e.etag, x: e.summary || '(sin título)', s: e.start.dateTime || e.start.date, f: e.end?.dateTime || e.end?.date || e.start.dateTime || e.start.date, all: !e.start.dateTime, transparent: e.transparency === 'transparent' });
      page = r.nextPageToken || '';
    } while (page);
  } catch (e) { errors.push(e.message); } }));
  return { events: out, errors };
};
function conditional(id, tag) {
  if (!id) return {};
  if (!tag && B) return {}; // servidores antiguos de prueba
  if (!tag || tag === '*') fail('Falta verificar la versión de la cita. Actualiza Google antes de cambiarla.');
  return { 'If-Match': tag };
}
exports.write = (a, id, ev, tag) => id && !/^[\w-]+$/.test(id) ? fail('Esa cita no existe.') : call(a, URLS.cal + (id ? '/' + id : ''), { headers: conditional(id, tag), method: id ? 'PATCH' : 'POST', body: JSON.stringify(ev) }).then(r => ({ id: r.id, tag: r.etag }));
exports.del = (a, id, tag) => /^[\w-]+$/.test(id) ? call(a, URLS.cal + '/' + id, { method: 'DELETE', headers: conditional(id, tag) }).then(() => true) : fail('Esa cita no existe.');
