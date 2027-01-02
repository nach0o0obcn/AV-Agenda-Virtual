// Pide permiso en el navegador de la persona y espera aquí la respuesta, con PKCE y una dirección local de un solo uso. Sirve para Google y Microsoft.
const { tr } = require('./idioma'), http = require('http'), crypto = require('crypto');
let pendiente = null;
exports.cancel = () => pendiente?.abort();
exports.libre = () => { if (pendiente) throw new Error(tr('Termina primero la conexión pendiente.')); };
// Un servidor puede cerrar una conexión justo cuando se va a usar: se prueba otra vez antes de dar un fallo. «escribe»: nunca se repite, podría quedar hecho dos veces
exports.insiste = (pide, aviso, escribe) => pide().catch(e => { if (escribe) throw e; return pide(); }).catch(() => { throw new Error(aviso); });
// «url» recibe los datos de la vuelta y devuelve la página que se abre; «luego» cambia el código por el permiso
exports.pide = async (open, url, { casa = '127.0.0.1', noAbre }, luego) => {
  exports.libre(); const control = pendiente = new AbortController(), { signal } = control, b64 = n => crypto.randomBytes(n).toString('base64url'), code_verifier = b64(48), state = b64(24), srv = http.createServer();
  let reloj, tarde = false;
  try {
    await new Promise((ok, no) => srv.once('error', no).listen(0, '127.0.0.1', ok)); signal.throwIfAborted();
    const redirect_uri = `http://${casa}:${srv.address().port}`; reloj = setTimeout(() => { tarde = true; control.abort(); }, 300000);
    const code = await new Promise((ok, no) => {
      signal.addEventListener('abort', () => no(signal.reason), { once: true });
      srv.on('request', (req, res) => {
        let u; try { u = new URL(req.url, redirect_uri); } catch { res.writeHead(400); return res.end(); }
        if (u.pathname !== '/' || u.searchParams.get('state') !== state) { res.writeHead(404); return res.end(); }
        const code = u.searchParams.get('code'); res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', connection: 'close' });
        res.end(tr`<body style="font:20px system-ui;background:#fbeee1;color:#33261f;padding:15vh 10vw"><h1>AV · Agenda Virtual</h1><p>${code ? tr('Vuelve a AV para comprobar la conexión.') : tr('No se ha autorizado el acceso. Puedes volver a AV.')}</p>`);
        code ? ok(code) : no(new Error(tr('No has dado permiso a la aplicación.')));
      });
      const reto = { redirect_uri, state, code_challenge: crypto.createHash('sha256').update(code_verifier).digest('base64url'), code_challenge_method: 'S256' };
      Promise.resolve(open(url(reto))).catch(() => no(new Error(noAbre)));
    });
    return await luego({ code, code_verifier, redirect_uri }, signal);
  } catch (e) { if (signal.aborted) throw new Error(tarde ? tr('Se ha acabado el tiempo para conectar. Vuelve a intentarlo.') : tr('Conexión cancelada.')); throw e; }
  finally { clearTimeout(reloj); pendiente = null; srv.close(); srv.closeAllConnections(); }
};
