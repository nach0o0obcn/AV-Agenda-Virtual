// Google: varias cuentas, correo en solo lectura y calendario con lectura y escritura.
const { tr } = require('./idioma');
const http = require('http'), crypto = require('crypto'), vault = require('./vault');
const B = process.env.AGENDA_DATOS && process.env.PRUEBA_GOOGLE; // solo en los tests
const URLS = { auth: B ? B + '/auth' : 'https://accounts.google.com/o/oauth2/v2/auth', token: B ? B + '/token' : 'https://oauth2.googleapis.com/token', revoke: B ? B + '/revoke' : 'https://oauth2.googleapis.com/revoke', gmail: (B || 'https://gmail.googleapis.com') + '/gmail/v1/users/me/', cal: (B || 'https://www.googleapis.com') + '/calendar/v3/calendars/primary/events' };
const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/calendar.events'];
const g = () => vault.get().google ||= { client: null, accounts: {} };
const live = {}; // permisos temporales, solo en memoria
let pending;
const calendars = () => Object.keys(g().accounts).filter(a => g().accounts[a].calendar !== false); // Las cuentas anteriores ya tenían Calendar.
exports.cancel = () => pending?.abort();
const fail = t => { throw new Error(t); };

exports.status = () => ({ client: !!g().client, accounts: Object.keys(g().accounts), calendars: calendars() });
exports.setClient = text => {
  let c; try { c = JSON.parse(text).installed; } catch { }
  if (!c?.client_id || !c.client_secret) fail(tr('Ese archivo no es el correcto. En Google, crea un cliente de tipo «App de escritorio» y descarga su JSON.'));
  if (typeof c.client_id !== 'string' || typeof c.client_secret !== 'string' || !c.client_id.trim() || !c.client_secret.trim()) fail(tr('Faltan datos del cliente de Google.'));
  if (pending) fail(tr('Termina primero la conexión pendiente.'));
  const old = g().client;
  if (old && old.id !== c.client_id && Object.keys(g().accounts).length) fail(tr('Desconecta las cuentas antes de cambiar de proyecto de Google.'));
  g().client = { id: c.client_id, secret: c.client_secret };
  try { vault.save(); } catch (e) { g().client = old; throw e; }
};
async function token(body, signal = AbortSignal.timeout(20000)) {
  const c = g().client || fail(tr('Falta el archivo de permiso de Google.'));
  const r = await fetch(URLS.token, { signal, method: 'POST', body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, ...body }) }).catch(() => fail(tr('No consigo conectar con Google. Revisa tu internet.')));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(tr('Google no ha aceptado el permiso.')), { code: j.error });
  return j;
}
exports.add = async (open, calendar = false, expected = '') => {
  const c = g().client || fail(tr('Primero elige el archivo de permiso de Google.'));
  if (pending) fail(tr('Ya hay una conexión de Google en curso.'));
  if (expected && !Object.hasOwn(g().accounts, expected)) fail(tr('La cuenta ya no está conectada.'));
  const scopes = calendar === true ? SCOPES : SCOPES.slice(0, 1);
  const controller = pending = new AbortController();
  const { signal } = controller;
  const b64 = n => crypto.randomBytes(n).toString('base64url'), verifier = b64(48), state = b64(24);
  const srv = http.createServer();
  let timer, expired = false;
  try {
    await new Promise((resolve, reject) => srv.once('error', reject).listen(0, '127.0.0.1', resolve));
    signal.throwIfAborted();
    const redirect = 'http://127.0.0.1:' + srv.address().port;
    timer = setTimeout(() => { expired = true; controller.abort(); }, 300000);
    const code = await new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), {once:true});
      srv.on('request', (req, res) => {
        let u;
        try { u = new URL(req.url, redirect); } catch { res.writeHead(400); return res.end(); }
        if (u.pathname !== '/' || u.searchParams.get('state') !== state) { res.writeHead(404); return res.end(); }
        const code = u.searchParams.get('code');
        res.writeHead(200, { 'content-type':'text/html; charset=utf-8', 'cache-control':'no-store', connection:'close' });
        res.end(tr`<body style="font:20px system-ui;background:#fbeee1;color:#33261f;padding:15vh 10vw"><h1>AV · Agenda Virtual</h1><p>${code ? tr('Vuelve a AV para comprobar la conexión.') : tr('No se ha autorizado el acceso. Puedes volver a AV.')}</p>`);
        code ? resolve(code) : reject(new Error(tr('No has dado permiso a la aplicación.')));
      });
      const params = new URLSearchParams({
        client_id:c.id, redirect_uri:redirect, response_type:'code', scope:scopes.join(' '), state,
        code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method:'S256', access_type:'offline', prompt:'consent select_account',
        ...(expected && {login_hint:expected})
      });
      Promise.resolve(open(URLS.auth + '?' + params)).catch(() => reject(new Error(tr('No se pudo abrir Google. Vuelve a intentarlo.'))));
    });
    const k = await token({grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri:redirect}, signal);
    if (!k.refresh_token || !k.access_token) fail(tr('Google no ha dado un permiso duradero. Vuelve a intentarlo.'));
    if (!scopes.every(s => (k.scope || '').split(' ').includes(s))) fail(tr('Faltan permisos. Revisa las casillas de Google o elige solo Gmail.'));
    const res = await fetch(URLS.gmail + 'profile', {signal,headers:{authorization:'Bearer ' + k.access_token}});
    const me = await res.json().catch(() => ({}));
    signal.throwIfAborted();
    const a = me.emailAddress;
    if (!res.ok || typeof a !== 'string' || !a.includes('@')) fail(tr('Comprueba que la API de Gmail está activada en tu proyecto de Google.'));
    if (expected && expected.toLowerCase() !== a.toLowerCase()) fail(tr('Has elegido otra cuenta. Se conserva tu conexión anterior.'));
    const old = g().accounts[a];
    if (old && !expected && old.calendar !== false && !calendar) fail(tr('Esta cuenta ya tiene Calendar. Usa «Reconectar» para conservar los permisos.'));
    g().accounts[a] = {refresh:k.refresh_token, calendar:calendar === true};
    try { vault.save(); } catch (e) { if (old) g().accounts[a] = old; else delete g().accounts[a]; throw e; }
    live[a] = [k.access_token, Date.now() + (k.expires_in - 60) * 1000];
    return a;
  } catch (e) {
    if (signal.aborted) fail(expired ? tr('Se ha acabado el tiempo para conectar. Vuelve a intentarlo.') : tr('Conexión cancelada.'));
    throw e;
  } finally {
    clearTimeout(timer); pending = null; srv.close(); srv.closeAllConnections();
  }
};
exports.remove = async a => {
  if (pending) fail(tr('Termina primero la conexión pendiente.'));
  if (!Object.hasOwn(g().accounts,a)) fail(tr('Esa cuenta no está conectada.'));
  const account = g().accounts[a];
  delete g().accounts[a];
  try { vault.save(); } catch (e) { g().accounts[a] = account; throw e; }
  delete live[a];
  const r = await fetch(URLS.revoke, {signal:AbortSignal.timeout(12000), method:'POST', body:new URLSearchParams({token:account.refresh})}).catch(()=>null);
  return !!r?.ok;
};
exports.check = async a => {
  const profile = await call(a, URLS.gmail + 'profile');
  if (profile?.emailAddress !== a) fail(tr('No se ha podido confirmar esta cuenta de Gmail.'));
  if (calendars().includes(a)) {
    await call(a, URLS.cal + '?maxResults=1&fields=kind');
    return tr('Gmail y Calendar responden correctamente.');
  }
  return tr('Gmail responde correctamente.');
};

async function call(a, url, opt = {}) {
  const acc = Object.hasOwn(g().accounts, a) ? g().accounts[a] : fail(tr('Esa cuenta no está conectada.'));
  if (url.startsWith(URLS.cal) && acc.calendar === false) fail(tr('Esta cuenta solo tiene Gmail. Activa Calendar en Ajustes → Conexiones.'));
  if (!live[a] || live[a][1] < Date.now()) {
    try { const k = await token({ grant_type: 'refresh_token', refresh_token: acc.refresh }); if (g().accounts[a] !== acc) fail(tr('La cuenta ha cambiado.')); live[a] = [k.access_token, Date.now() + (k.expires_in - 60) * 1e3]; }
    catch (e) { fail(e.code === 'invalid_grant' ? tr`El permiso de ${a} ha caducado. Vuelve a conectarla en Ajustes.` : e.message); }
  }
  const r = await fetch(url, { signal:AbortSignal.timeout(20000), ...opt, headers: { authorization: `Bearer ${live[a][0]}`, ...opt.headers, ...(opt.body && { 'content-type': 'application/json' }) } }).catch(() => fail(tr('No consigo conectar con Google. Revisa tu internet.')));
  if (g().accounts[a] !== acc) fail(tr('La cuenta ha cambiado.'));
  if (r.status === 412) fail(tr('La cita ha cambiado en Google. Actualiza la agenda y revisa ambas horas antes de continuar.'));
  if (r.status === 401) { delete live[a]; fail(tr`El permiso de ${a} ha caducado. Reconecta en Ajustes → Conexiones.`); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); fail(tr`Google (${a}): ${j.error?.message?.slice(0, 180) || 'error ' + r.status}`); }
  return r.status === 204 ? null : r.json();
}
const dec = d => Buffer.from(d, 'base64url').toString('utf8');
const find = (p, type) => p.mimeType === type && p.body?.data ? dec(p.body.data) : (p.parts || []).reduce((r, x) => r || find(x, type), '');
const body = p => (find(p, 'text/plain') || find(p, 'text/html').replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
const mail = (a, m, max) => { const h = n => m.payload.headers?.find(x => x.name.toLowerCase() === n)?.value || '', b = body(m.payload); return { cuenta: a, id: m.id, de: h('from'), asunto: h('subject') || tr('(sin asunto)'), fecha: new Date(+m.internalDate).toISOString(), fragmento: m.snippet || '', texto: b.slice(0, max), ...(b.length > max && { recortado: true }) }; };

exports.mails = async (q, n = 20, max = 1500) => { // una cuenta con fallo no impide leer las demás
  const out = [], errors = [];
  await Promise.all(Object.keys(g().accounts).map(async a => { try {
    const l = (await call(a, URLS.gmail + 'messages?' + new URLSearchParams({ q, maxResults: n }))).messages || [];
    for (let i = 0; i < l.length; i += 5) out.push(...(await Promise.all(l.slice(i, i + 5).map(m => call(a, URLS.gmail + `messages/${m.id}?format=full`)))).map(m => mail(a, m, max)));
  } catch (e) { errors.push(e.message); } }));
  return { mails: out.sort((a, b) => a.fecha < b.fecha ? 1 : -1), errors };
};
exports.read = async (a, id) => /^[\w-]+$/.test(id) ? mail(a, await call(a, `${URLS.gmail}messages/${id}?format=full`), 12000) : fail(tr('Ese correo no existe.'));
exports.events = async (from, to) => {
  const out = [], errors = [];
  await Promise.all(calendars().map(async a => { try {
    let page = ''; do {
      const r = await call(a, URLS.cal + '?' + new URLSearchParams({ timeMin: from, timeMax: to, singleEvents: 'true', orderBy: 'startTime', maxResults: '2500', ...(page && { pageToken: page }) }));
      for (const e of r.items || []) if (e.status !== 'cancelled' && e.start) out.push({ a, id: e.id, tag: e.etag, x: e.summary || tr('(sin título)'), s: e.start.dateTime || e.start.date, f: e.end?.dateTime || e.end?.date || e.start.dateTime || e.start.date, all: !e.start.dateTime, transparent: e.transparency === 'transparent' });
      page = r.nextPageToken || '';
    } while (page);
  } catch (e) { errors.push(e.message); } }));
  return { events: out, errors };
};
function conditional(id, tag) {
  if (!id) return {};
  if (!tag && B) return {}; // servidores antiguos de prueba
  if (!tag || tag === '*') fail(tr('Falta verificar la versión de la cita. Actualiza Google antes de cambiarla.'));
  return { 'If-Match': tag };
}
exports.write = (a, id, ev, tag) => id && !/^[\w-]+$/.test(id) ? fail(tr('Esa cita no existe.')) : call(a, URLS.cal + (id ? '/' + id : ''), { headers: conditional(id, tag), method: id ? 'PATCH' : 'POST', body: JSON.stringify(ev) }).then(r => ({ id: r.id, tag: r.etag }));
exports.del = (a, id, tag) => /^[\w-]+$/.test(id) ? call(a, URLS.cal + '/' + id, { method: 'DELETE', headers: conditional(id, tag) }).then(() => true) : fail(tr('Esa cita no existe.'));
