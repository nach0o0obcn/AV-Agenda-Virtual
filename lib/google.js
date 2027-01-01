// Google: varias cuentas, correo en solo lectura y calendario con lectura y escritura.
const { tr } = require('./idioma');
const vault = require('./vault'), permiso = require('./permiso'), { plano, ordena } = require('./mime');
const B = process.env.AGENDA_DATOS && process.env.PRUEBA_GOOGLE; // solo en los tests
const URLS = { auth: B ? B + '/auth' : 'https://accounts.google.com/o/oauth2/v2/auth', token: B ? B + '/token' : 'https://oauth2.googleapis.com/token', revoke: B ? B + '/revoke' : 'https://oauth2.googleapis.com/revoke', gmail: (B || 'https://gmail.googleapis.com') + '/gmail/v1/users/me/', cal: (B || 'https://www.googleapis.com') + '/calendar/v3/calendars/primary/events' };
const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/calendar.events'];
const g = () => vault.get().google ||= { client: null, accounts: {} };
const live = {}; // permisos temporales, solo en memoria
const calendars = () => Object.keys(g().accounts).filter(a => g().accounts[a].calendar !== false); // Las cuentas anteriores ya tenían Calendar.
const fail = t => { throw new Error(t); };

exports.status = () => ({ client: !!g().client, accounts: Object.keys(g().accounts), calendars: calendars() });
exports.setClient = text => {
  let c; try { c = JSON.parse(text).installed; } catch { }
  if (!c?.client_id || !c.client_secret) fail(tr('Ese archivo no es el correcto. En Google, crea un cliente de tipo «App de escritorio» y descarga su JSON.'));
  if (typeof c.client_id !== 'string' || typeof c.client_secret !== 'string' || !c.client_id.trim() || !c.client_secret.trim()) fail(tr('Faltan datos del cliente de Google.'));
  permiso.libre();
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
  permiso.libre();
  if (expected && !Object.hasOwn(g().accounts, expected)) fail(tr('La cuenta ya no está conectada.'));
  const scopes = calendar === true ? SCOPES : SCOPES.slice(0, 1);
  return permiso.pide(open, v => URLS.auth + '?' + new URLSearchParams({ client_id:c.id, response_type:'code', scope:scopes.join(' '), access_type:'offline', prompt:'consent select_account', ...v, ...(expected && {login_hint:expected}) }), { noAbre: tr('No se pudo abrir Google. Vuelve a intentarlo.') }, async (vuelta, signal) => {
    const k = await token({grant_type:'authorization_code', ...vuelta}, signal);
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
  });
};
exports.remove = async a => {
  permiso.libre();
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
const body = p => ordena(find(p, 'text/plain') || plano(find(p, 'text/html')));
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
