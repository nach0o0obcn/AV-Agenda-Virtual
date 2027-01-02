// Outlook, Hotmail y Microsoft 365: entra en el navegador con la cuenta de Microsoft. El permiso que se pide, Mail.Read, solo deja leer.
const { tr } = require('./idioma'), permiso = require('./permiso'), { ordena, plano } = require('./mime');
const B = process.env.AGENDA_DATOS && process.env.PRUEBA_MICROSOFT; // solo en los tests
const ENTRA = (B || 'https://login.microsoftonline.com') + '/common/oauth2/v2.0/', GRAPH = (B || 'https://graph.microsoft.com') + '/v1.0/me/', SCOPE = 'openid profile email offline_access https://graph.microsoft.com/Mail.Read';
const vivo = {}, fail = (t, code) => { throw Object.assign(new Error(t), { code }); };
async function token(id, body, signal = AbortSignal.timeout(20000)) { // programa de escritorio: sin secreto, con PKCE
  const r = await permiso.insiste(() => fetch(ENTRA + 'token', { signal, method: 'POST', body: new URLSearchParams({ client_id: id, scope: SCOPE, ...body }) }), tr`No consigo conectar con ${'Microsoft'}. Revisa tu internet.`);
  const j = await r.json().catch(() => ({})); if (r.ok) return j;
  const n = String(j.error_description || '').match(/AADSTS\d+/)?.[0] || '';
  fail(tr`${'Microsoft'} ha rechazado la petición: ${n || j.error || r.status}`, j.error); // docs/CONEXIONES.md explica los códigos habituales
}
const NO = () => tr('Microsoft no ha dado permiso para leer ese correo. Vuelve a intentarlo.');
const guarda = (a, k) => { vivo[a] = [k.access_token, Date.now() + (k.expires_in - 60) * 1000]; };
// Devuelve { cuenta, refresh }. «id» es el identificador público con el que la persona registró AV en Microsoft
exports.entra = (open, id, pista = '') => permiso.pide(open, v => ENTRA + 'authorize?' + new URLSearchParams({ client_id: id, response_type: 'code', response_mode: 'query', scope: SCOPE, prompt: 'select_account', ...v, ...(pista && { login_hint: pista }) }), { casa: 'localhost', noAbre: tr('No he podido abrir la ventana para entrar en tu cuenta.') }, async (vuelta, signal) => {
  const k = await token(id, { grant_type: 'authorization_code', ...vuelta }, signal);
  if (!k.access_token || !k.refresh_token || !/Mail\.Read\b/i.test(k.scope || '')) fail(NO());
  let yo = {}; try { yo = JSON.parse(Buffer.from(String(k.id_token).split('.')[1], 'base64url')); } catch { }
  const cuenta = [yo.email, yo.preferred_username].find(x => typeof x === 'string' && x.includes('@'))?.toLowerCase(); if (!cuenta) fail(NO());
  const r = await permiso.insiste(() => fetch(GRAPH + 'mailFolders/inbox?$select=id', { signal, headers: { authorization: 'Bearer ' + k.access_token } }), tr`No consigo conectar con ${'Microsoft'}. Revisa tu internet.`); signal.throwIfAborted(); if (!r.ok) fail(NO());
  return { cuenta, refresh: k.refresh_token, listo: () => guarda(cuenta, k) };
});
exports.olvida = a => { delete vivo[a]; };
async function call(id, a, c, ruta, renueva) {
  if (!vivo[a] || vivo[a][1] < Date.now()) {
    let k; try { k = await token(id, { grant_type: 'refresh_token', refresh_token: c.refresh }); } catch (e) { if (['invalid_grant', 'interaction_required'].includes(e.code)) fail(tr`El permiso de ${a} ha caducado. Reconecta en Ajustes → Conexiones.`, 'caducado'); throw e; }
    guarda(a, k); if (k.refresh_token && k.refresh_token !== c.refresh) renueva(k.refresh_token); // Microsoft cambia la llave de vez en cuando
  }
  const todo = { signal: AbortSignal.timeout(20000), headers: { authorization: 'Bearer ' + vivo[a][0], prefer: 'outlook.body-content-type="text", IdType="ImmutableId"' } };
  const r = await permiso.insiste(() => fetch(GRAPH + ruta, todo), tr`No consigo conectar con ${'Microsoft'}. Revisa tu internet.`);
  if (r.status === 401) { delete vivo[a]; fail(tr`El permiso de ${a} ha caducado. Reconecta en Ajustes → Conexiones.`, 'caducado'); }
  if (r.status === 404) fail(tr('Ese correo no existe.')); if (r.status === 429 || r.status >= 500) fail(tr`${'Microsoft'} tiene problemas ahora mismo. Prueba en unos minutos.`);
  if (!r.ok) fail(tr`${'Microsoft'} ha rechazado la petición: ${r.status}`); return r.json();
}
const QUE = 'id,from,subject,receivedDateTime,bodyPreview,body,isRead,inferenceClassification';
const correo = (a, m, max) => { const d = m.from?.emailAddress || {}, t = ordena(m.body?.contentType === 'html' ? plano(m.body.content || '') : m.body?.content || ''); return { cuenta: a, id: m.id, de: d.name && d.name !== d.address ? `${d.name} <${d.address || ''}>` : d.address || '', asunto: m.subject || tr('(sin asunto)'), fecha: new Date(m.receivedDateTime).toISOString(), fragmento: String(m.bodyPreview || '').slice(0, 200).replace(/\s+/g, ' '), texto: t.slice(0, max), ...(t.length > max && { recortado: true }) }; };
const KQL = { from: 'from:', to: 'to:', subject: 'subject:', text: '' };
exports.mails = async (id, a, c, q, n, max, renueva) => {
  const p = new URLSearchParams({ $select: QUE, $top: String(Math.min(100, n * 3)) }), desde = q.desde || new Date(0), hasta = q.hasta || new Date(864e13);
  if (q.grupos.length) p.set('$search', `"${q.grupos.map(g => { const x = g.map(t => `${t.no ? 'NOT ' : ''}${KQL[t.k]}\\"${t.v.replace(/["\\]/g, ' ')}\\"`).join(' OR '); return g.length > 1 ? `(${x})` : x; }).join(' AND ')}"`); // buscar no admite fecha ni orden: se miran aquí
  else { p.set('$filter', [`receivedDateTime ge ${desde.toISOString()}`, q.hasta && `receivedDateTime lt ${hasta.toISOString()}`, q.nuevos && 'isRead eq false'].filter(Boolean).join(' and ')); p.set('$orderby', 'receivedDateTime desc'); }
  const l = ((await call(id, a, c, 'mailFolders/inbox/messages?' + p, renueva)).value || []).filter(m => { const f = new Date(m.receivedDateTime); return f >= desde && f < hasta && !(q.nuevos && m.isRead); }), otro = m => q.personal && m.inferenceClassification === 'other';
  return l.sort((x, y) => otro(x) - otro(y) || (x.receivedDateTime < y.receivedDateTime ? 1 : -1)).slice(0, n).map(m => correo(a, m, max));
};
exports.read = async (id, a, c, cual, renueva) => { if (!/^[\w=+/-]{5,600}$/.test(cual)) fail(tr('Ese correo no existe.')); return correo(a, await call(id, a, c, `messages/${encodeURIComponent(cual)}?$select=${QUE}`, renueva), 12000); };
exports.check = (id, a, c, renueva) => call(id, a, c, 'mailFolders/inbox?$select=id', renueva);
