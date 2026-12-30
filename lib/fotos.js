// Fotos reales y libres para el vision board: Openverse y, si no basta, Wikimedia Commons.
const { tr } = require('./idioma');
const t = (n, d) => process.env.AGENDA_DATOS && process.env[n] || d, OV = () => t('PRUEBA_OPENVERSE', 'https://api.openverse.org'), WM = () => t('PRUEBA_WIKIMEDIA', 'https://commons.wikimedia.org');
const UA = { 'User-Agent': 'Agenda2027/3.0 (aplicacion de escritorio)' }, MAX = 15e6;
const text = h => String(h || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 120);
const get = (u, ms = 15000) => fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) });
const pausa = {}; // si un sitio pide esperar, se respeta y mientras se usa el otro
async function json(u, again = true) {
  const h = new URL(u).host; if (pausa[h] > Date.now()) throw Object.assign(new Error('en pausa'), { limit: true });
  const r = await get(u); if (r.ok) return r.json(); if (r.status !== 429 && r.status !== 503) throw new Error('HTTP ' + r.status);
  const s = +(r.headers.get('retry-after') || 0); if (again && s <= 10) { await new Promise(k => setTimeout(k, Math.max(2, s) * 1000)); return json(u, false); }
  pausa[h] = Date.now() + Math.min(Math.max(s, 120), 3600) * 1000; throw Object.assign(new Error('límite'), { limit: true });
}

async function openverse(q) { // solo licencias que permiten recortar
  const r = await json(`${OV()}/v1/images/?${new URLSearchParams({ q, page_size: 20, license: 'cc0,pdm,by,by-sa', category: 'photograph', mature: 'false' })}`);
  return (r.results || []).filter(x => !(x.width < 500)).map(x => ({ id: 'ov' + x.id, url: x.url, mini: `${OV()}/v1/images/${x.id}/thumb/`, titulo: text(x.title), pista: (x.tags || []).map(t => t.name).filter(n => typeof n === 'string').slice(0, 10).join(', ').slice(0, 160), autor: text(x.creator) || tr('Autor sin nombre'), licencia: x.license === 'cc0' || x.license === 'pdm' ? tr('dominio público') : `CC ${x.license.toUpperCase()} ${x.license_version || ''}`.trim(), web: 'https://openverse.org/image/' + x.id }));
}
async function wikimedia(q) {
  const r = await json(`${WM()}/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrnamespace: 6, gsrlimit: 20, gsrsearch: q + ' filetype:bitmap', prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: 1280 })}`);
  return Object.values(r.query?.pages || {}).sort((a, b) => a.index - b.index).map(p => [p, p.imageinfo?.[0]]).filter(([, i]) => i && i.mime === 'image/jpeg' && i.width >= 700 && /^(cc|public|no restr)/i.test(i.extmetadata?.LicenseShortName?.value || '')).map(([p, i]) => ({ id: 'wm' + p.pageid, url: i.thumburl || i.url, mini: (i.thumburl || i.url).replace(/\/1280px-/, '/330px-'), titulo: text(p.title.replace(/^File:|\.\w+$/g, '')), pista: text(i.extmetadata.ImageDescription?.value).slice(0, 160), autor: text(i.extmetadata.Artist?.value) || tr('Autor sin nombre'), licencia: text(i.extmetadata.LicenseShortName.value), web: i.descriptionurl }));
}
async function buscar(q) {
  q = String(q).trim().slice(0, 120); if (!q) return []; let a = [], fail = 0, limit = false; const bad = e => { fail++; limit ||= !!e.limit; };
  try { a = await openverse(q); } catch (e) { bad(e); }
  if (a.length < 4) try { a = [...a, ...await wikimedia(q)]; } catch (e) { bad(e); }
  if (fail === 2) throw new Error(limit ? tr('Los bancos de fotos libres han llegado a su límite por ahora. Prueba más tarde, o elige una en Google Imágenes o entre las tuyas.') : tr('No consigo buscar fotos. Revisa tu internet y prueba otra vez.'));
  return a;
}
function safe(u) { // solo webs públicas
  const x = new URL(u); if (process.env.AGENDA_DATOS && x.hostname === '127.0.0.1') return x.href;
  if (x.protocol !== 'https:' || !/\.[a-z]{2,}$/i.test(x.hostname) || /\.(local|internal|lan|home)$/i.test(x.hostname)) throw new Error(tr('Dirección no permitida.')); return x.href;
}
async function read(r) {
  const type = (r.headers.get('content-type') || '').split(';')[0]; if (!r.ok || !/^image\/(jpeg|png|webp|avif|gif)$/.test(type)) throw new Error(tr('Eso no es una foto.'));
  const b = Buffer.from(await r.arrayBuffer()); if (!b.length || b.length > MAX) throw new Error('La foto es demasiado grande.'); return `data:${type};base64,${b.toString('base64')}`;
}
async function bajar(...urls) { let e; for (const u of urls) try { return await read(await get(safe(u), 25000)); } catch (x) { e = x; } throw new Error(tr('No he podido descargar esa foto.'), { cause: e }); }
const minis = l => Promise.all(l.map(async f => ({ ...f, ver: await bajar(f.mini).catch(() => null) }))).then(l => l.filter(f => f.ver));
const webOk = u => /^https:\/\/(openverse\.org\/image\/|commons\.wikimedia\.org\/)/.test(String(u));
module.exports = { buscar, bajar, minis, read, safe, webOk };
