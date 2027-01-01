// Un servidor de correo falso para las pruebas: habla IMAP cifrado, guarda lo que le piden y nunca deja cambiar nada. También fabrica certificados de usar y tirar.
const tls = require('tls'), crypto = require('crypto'), os = require('os'), path = require('path');
const der = (t, ...x) => { const b = Buffer.concat(x), n = b.length; return Buffer.concat([Buffer.from(n < 128 ? [t, n] : n < 256 ? [t, 0x81, n] : [t, 0x82, n >> 8, n & 255]), b]); };
const oid = s => { const [a, b, ...r] = s.split('.').map(Number), o = [a * 40 + b]; for (const n of r) { const l = [n & 127]; for (let m = n >> 7; m; m >>= 7) l.unshift(128 | m & 127); o.push(...l); } return der(6, Buffer.from(o)); };
const nombre = (cn, o) => der(0x30, ...(o ? [der(0x31, der(0x30, oid('2.5.4.10'), der(12, Buffer.from(o))))] : []), der(0x31, der(0x30, oid('2.5.4.3'), der(12, Buffer.from(cn))))), pem = (n, b) => `-----BEGIN ${n}-----\n${b.toString('base64').replace(/.{64}/g, '$&\n')}\n-----END ${n}-----\n`;
exports.certificado = (cn, dominios, o) => { // firmado por sí mismo
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), firma = der(0x30, oid('1.2.840.10045.4.3.2')), d = t => der(0x18, Buffer.from(t)), yo = nombre(cn, o);
  const tbs = der(0x30, der(0xa0, der(2, Buffer.from([2]))), der(2, Buffer.from([1, ...crypto.randomBytes(8)])), firma, yo, der(0x30, d('20200101000000Z'), d('20400101000000Z')), yo, publicKey.export({ type: 'spki', format: 'der' }),
    der(0xa3, der(0x30, der(0x30, oid('2.5.29.19'), der(1, Buffer.from([255])), der(4, der(0x30, der(1, Buffer.from([255]))))), der(0x30, oid('2.5.29.17'), der(4, der(0x30, ...dominios.map(x => der(0x82, Buffer.from(x)))))))));
  return { cert: pem('CERTIFICATE', der(0x30, tbs, firma, der(3, Buffer.from([0]), crypto.sign('sha256', tbs, privateKey)))), key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
};
// «buzones»: { 'servidor': { claves: { usuario: clave }, plano, sello, correos: [{ uid, fecha, crudo }], busca } }. «registro» guarda cada orden
exports.servidor = (certs, buzones, registro) => new Promise(listo => {
  const de = h => certs.find(c => c.de.includes(h)) || certs[0], srv = tls.createServer({ ...certs[0], SNICallback: (h, cb) => cb(null, tls.createSecureContext(de(h))) }, s => {
    const h = s.servername, b = buzones[h]; let buf = Buffer.alloc(0), dentro = false, espera = null; s.on('error', () => { }); if (!b) return s.end('* BYE nada aqui\r\n'); s.write('* OK listo\r\n');
    const di = x => s.write(x + '\r\n'), entra = (m, u, p) => { registro.push([h, 'ENTRA', u, p]); if (b.ocupado) return di(m + ' NO [UNAVAILABLE] luego'); dentro = b.claves[u] !== undefined && b.claves[u] === p; di(dentro ? m + ' OK dentro' : m + ' NO [AUTHENTICATIONFAILED] no'); };
    const manda = (l, bloques) => { const [m, ...r] = l.split(' '), o = r.join(' '); registro.push([h, o, ...bloques.map(x => x.toString())]);
      if (/^CAPABILITY/.test(o)) { di('* CAPABILITY IMAP4rev1' + (b.plano ? '' : ' AUTH=PLAIN')); return di(m + ' OK'); }
      if (/^AUTHENTICATE PLAIN$/.test(o)) { espera = x => { const [, u, p] = Buffer.from(x, 'base64').toString().split('\0'); entra(m, u, p); }; return di('+ '); }
      if (/^LOGIN/.test(o)) return entra(m, ...bloques.map(x => x.toString())); if (/^LOGOUT/.test(o)) { di('* BYE'); di(m + ' OK'); return s.end(); } if (!dentro) return di(m + ' BAD sin entrar');
      if (/^EXAMINE INBOX$/.test(o)) { di(`* ${b.correos.length} EXISTS\r\n* OK [UIDVALIDITY ${b.sello || 7}] ok`); return di(m + ' OK [READ-ONLY]'); }
      if (/^UID SEARCH/.test(o)) { if (b.sinCharset && /CHARSET/.test(o)) return di(m + ' NO [BADCHARSET] no'); di('* SEARCH ' + (b.busca ? b.busca(o, bloques) : b.correos).map(x => x.uid).join(' ')); return di(m + ' OK'); }
      const f = o.match(/^UID FETCH ([\d,]+) \(UID INTERNALDATE (BODY\.PEEK\[(HEADER\.FIELDS [^\]]*)?\](?:<0\.(\d+)>)?)\)$/);
      if (f) { for (const x of b.correos.filter(x => f[1].split(',').includes(String(x.uid)))) { let c = Buffer.from(x.crudo, 'latin1'); if (f[3]) c = c.subarray(0, c.indexOf('\r\n\r\n') + 4); else c = c.subarray(0, +f[4]); s.write(`* ${x.uid} FETCH (UID ${x.uid} INTERNALDATE "${x.fecha}" BODY[${f[3] || ''}]${f[3] ? '' : '<0>'} {${c.length}}\r\n`); s.write(c.subarray(0, 9)); s.write(c.subarray(9)); di(')'); } return di(m + ' OK'); }
      di(m + ' BAD no entiendo'); };
    let parte = '', bloques = [], falta = -1; s.on('data', d => { buf = Buffer.concat([buf, d]); for (;;) {
      if (falta >= 0) { if (buf.length < falta) return; bloques.push(buf.subarray(0, falta)); buf = buf.subarray(falta); falta = -1; }
      const i = buf.indexOf('\r\n'); if (i < 0) return; const l = buf.subarray(0, i).toString(); buf = buf.subarray(i + 2); if (espera) { const e = espera; espera = null; e(l); continue; }
      const k = l.match(/\{(\d+)\}$/); if (k) { parte += l.slice(0, k.index) + '§'; falta = +k[1]; di('+ sigue'); continue; } const todo = parte + l, x = bloques; parte = ''; bloques = []; manda(todo, x); } });
  }); srv.on('tlsClientError', () => { }); const tubo = process.platform === 'win32' ? `\\\\.\\pipe\\av-${crypto.randomUUID()}` : path.join(os.tmpdir(), `av-${crypto.randomUUID()}`); srv.listen(tubo, () => listo({ tubo, cierra: () => srv.close() })); // no por la red: un antivirus que revise el correo cambiaría los certificados
});
// 1-Jan-2027 10:00:00 +0000
exports.fechaImap = d => `${String(d.getUTCDate()).padStart(2, ' ')}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]}-${d.getUTCFullYear()} ${d.toISOString().slice(11, 19)} +0000`;
