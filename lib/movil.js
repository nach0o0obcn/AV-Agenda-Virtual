// AV en el iPhone. El teléfono es una ventana a esta aplicación: Volta y los datos siguen en el ordenador.
// Solo se escucha en la dirección privada de Tailscale, que cifra la conexión. Cada teléfono entra con una clave propia que se puede retirar.
const { tr, idioma } = require('./idioma');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), crypto = require('crypto'), qr = require('qrcode-generator');
const vault = require('./vault'), PORT = 47828, WEB = path.join(__dirname, '..', 'movil'), ICONO = path.join(__dirname, '..', 'app', 'icon.png'); // otro puerto que Agenda 2027, para poder tener las dos abiertas
let pide, foto, cambia, server = null, at = '', err = '', code = null, last = { v: '', s: '', fotos: new Set() };
const prueba = () => process.env.AGENDA_DATOS && process.env.PRUEBA_MOVIL;
const cfg = () => vault.get().movil ||= { on: false, despierto: false, dev: [] };
const hash = x => crypto.createHash('sha256').update(String(x)).digest('hex');
const privada = ip => { const m = /^(?:::ffff:)?100\.(\d+)\.\d+\.\d+$/.exec(ip || ''); return !!m && m[1] >= 64 && m[1] <= 127; };
const ip = () => prueba() || Object.entries(os.networkInterfaces()).filter(([n]) => /tailscale|utun/i.test(n)).flatMap(x => x[1]).find(a => a.family === 'IPv4' && privada(a.address))?.address || '';
const TYPES = { 'index.html': 'text/html', 'app.js': 'text/javascript', 'idioma.js': 'text/javascript', 'estilo.css': 'text/css', 'icono.png': 'image/png', 'manifiesto.json': 'application/manifest+json' }, OPS = ['hablar', 'boton', 'tarea', 'objetivo', 'nueva', 'parar', 'mando'];
const HEAD = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" };
const page = (t, x, form = '') => `<!DOCTYPE html><html lang="${idioma().cod}" dir="${/^(ar|ur|fa|he)$/.test(idioma().cod) ? 'rtl' : 'ltr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AV - Agenda Virtual</title><style>body{font:18px/1.5 -apple-system,sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#f8e6d6;color:#33261f}main{max-width:340px;padding:28px;background:#fffaf5;border-radius:28px;margin:16px}h1{font-size:24px;margin:0 0 8px}button{font:inherit;font-weight:600;color:#fff;background:#a5563b;border:0;border-radius:16px;padding:14px 20px;width:100%}</style><main><h1>${t}</h1><p>${x}</p>${form}</main></html>`;

async function atiende(q, a) {
  const send = (n, body = '', type = 'text/html', extra = {}) => { a.writeHead(n, { ...HEAD, 'content-type': type + (/^text|json/.test(type) ? '; charset=utf-8' : ''), ...extra }); a.end(body); }, json = (n, o) => send(n, JSON.stringify(o), 'application/json');
  if (!prueba() && !privada(q.socket.remoteAddress)) return a.destroy();
  const p = new URL(q.url, 'http://x').pathname.split('/').slice(1), vale = () => code && code.t > Date.now() && hash(p[1]) === code.h;
  if (p[0] === 'e' && p.length === 2) { // emparejar: el código sirve una vez y dura cinco minutos
    if (!vale()) return send(404, page(tr('Este código ya no sirve'), tr('Pide uno nuevo en el ordenador, en Ajustes, iPhone.')));
    if (q.method === 'GET') return send(200, page(tr('Conectar con Volta'), tr('Este teléfono podrá ver y cambiar tu agenda, y hablar con Volta.'), tr('<form method="post"><button>Conectar este iPhone</button></form>')));
    if (q.method !== 'POST') return send(405);
    code = null; const k = crypto.randomBytes(32).toString('hex'), ua = q.headers['user-agent'] || ''; cfg().dev.push({ id: crypto.randomBytes(6).toString('hex'), h: hash(k), n: /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : tr('Otro aparato'), t: Date.now() }); vault.save(); cambia();
    return send(303, '', 'text/plain', { location: `/m/${k}/` });
  }
  const d = p[0] === 'm' && p[1] && cfg().dev.find(d => d.h === hash(p[1])); if (!d) return send(404, page(tr('Sin conexión con tu agenda'), tr('Este teléfono no está emparejado. Hazlo en el ordenador, en Ajustes, iPhone.')));
  if (p.length === 2) return send(302, '', 'text/plain', { location: `/m/${p[1]}/` });
  d.u = Date.now(); const r = p.slice(2).join('/');
  try {
    if (q.method === 'GET') {
      const f = r || 'index.html'; if (Object.hasOwn(TYPES, f)) return send(200, fs.readFileSync(f === 'icono.png' ? ICONO : f === 'idioma.js' ? path.join(__dirname, '..', 'app', f) : path.join(WEB, f)), TYPES[f]);
      if (f === 'textos.js') return send(200, `globalThis.TEXTOS_AV = ${JSON.stringify(idioma())};`, 'text/javascript');
      if (r === 'api/estado') { const s = JSON.stringify(await pide('estado')), v = hash(s).slice(0, 16); last = { v, s, fotos: new Set(JSON.parse(s).metas.map(m => m.foto)) }; return new URL(q.url, 'http://x').searchParams.get('v') === v ? json(200, { v }) : send(200, `{"v":"${v}","s":${s}}`, 'application/json'); }
      if (p[2] === 'foto' && p.length === 4 && last.fotos.has(p[3])) { const b = foto(p[3]); if (b) return send(200, b, 'image/jpeg', { 'cache-control': 'private, max-age=604800' }); }
      return send(404);
    }
    const op = p[2] === 'api' && p.length === 4 && p[3]; if (q.method !== 'POST' || !OPS.includes(op) || !/^application\/json/.test(q.headers['content-type'] || '')) return send(404);
    let b = ''; q.setEncoding('utf8'); for await (const c of q) if ((b += c).length > 2e4) return send(413);
    let m; try { m = JSON.parse(b); } catch { return send(400); }
    return json(200, { ok: await pide(op, m) ?? true });
  } catch (e) { return json(200, { error: e.message }); }
}
function cierra() { server?.close(); server?.closeAllConnections(); server = null; at = ''; }
function abre() { // se repite cada poco: Tailscale puede encenderse después o cambiar
  const i = cfg().on ? ip() : ''; if (server && i === at) return Promise.resolve(); cierra(); if (!i) return Promise.resolve();
  return new Promise(r => { const s = http.createServer((q, a) => atiende(q, a).catch(() => a.destroy())); s.headersTimeout = 1e4; s.requestTimeout = 2e4;
    s.on('error', e => { err = e.code === 'EADDRINUSE' ? tr('Otro programa usa la conexión que necesito. Reinicia el ordenador y prueba otra vez.') : tr('No he podido abrir la conexión con el iPhone.'); if (server === s) cierra(); r(); }); server = s; at = i; s.listen(prueba() ? 0 : PORT, i, () => { err = ''; r(); }); });
}
module.exports = {
  setup: o => { ({ pide, foto, cambia } = o); abre(); setInterval(abre, 2e4).unref(); }, cierra,
  status: () => ({ on: cfg().on, despierto: cfg().despierto, red: !!ip(), listo: !!server, err: cfg().on ? err : '', dev: cfg().dev.map(({ h, ...d }) => d) }),
  poner: async (k, v) => { if (!['on', 'despierto'].includes(k)) return; cfg()[k] = !!v; if (k === 'on' && !v) code = null; vault.save(); await abre(); },
  quitar: id => { cfg().dev = cfg().dev.filter(d => d.id !== id); vault.save(); },
  emparejar: async () => { await abre(); if (!server) throw new Error(err || tr('No encuentro Tailscale encendido en este ordenador.')); const c = crypto.randomBytes(16).toString('hex'), t = Date.now() + 3e5; code = { h: hash(c), t }; const url = `http://${at}:${server.address().port}/e/${c}`, q = qr(0, 'M'); q.addData(url); q.make(); return { svg: q.createSvgTag({ cellSize: 5, margin: 12, scalable: true }), url, t }; }
};
