'use strict';
// Fotos reales del vision board: Volta las busca, las recorta y las coloca; la persona puede cambiarlas.
const FBASE = { playa: 'beach travel', boda: 'wedding celebration', gym: 'running outdoors', ventas: 'small business packages', ahorro: 'savings coins', europa: 'warehouse shipping', casa: 'cozy home interior', aprender: 'books study desk', amigos: 'friends dinner table' };
const FWORD = { aurora: 'northern lights', islandia: 'Iceland', correr: 'running', maraton: 'marathon', nadar: 'swimming', yoga: 'yoga', bici: 'cycling', cardio: 'running', gimnasio: 'gym', fuerte: 'gym weights', esqui: 'skiing', montana: 'mountain', playa: 'beach', isla: 'island', nieve: 'snow', japon: 'Japan', italia: 'Italy', grecia: 'Greece', londres: 'London', paris: 'Paris', roma: 'Rome', boda: 'wedding', cumpleanos: 'birthday party', bebe: 'baby', perro: 'dog', gato: 'cat', coche: 'car', moto: 'motorcycle', barco: 'boat', casa: 'house', cocina: 'kitchen', jardin: 'garden', terraza: 'terrace', oficina: 'office', escritorio: 'home office desk', trabajar: 'home office', piano: 'piano', guitarra: 'guitar', ingles: 'London', frances: 'Paris', leer: 'reading books', libro: 'books', pintar: 'painting art', cocinar: 'cooking', almacen: 'warehouse', tienda: 'shop', vender: 'packages', amazon: 'cardboard packages', familia: 'family', amigos: 'friends' };
let filling = false, photoGoal = null, seek = 0;
function queries(g) { // las que pensó la IA o, sin ella, lo que nombra la meta más el tema
  if (g.q?.length) return g.q;
  const t = `${g.n.replace('…', '')} ${g.x || ''}`, base = FBASE[g.a] || 'happy life', names = [...t.matchAll(/(?<=[\p{Ll},] )\p{Lu}\p{Ll}{2,}(?: \p{Lu}\p{Ll}{2,})*/gu)].map(m => m[0]).filter(n => !Object.keys(FWORD).some(k => norm(n).startsWith(k)));
  const hit = [...new Set(norm(t).split(/[^a-z]+/).flatMap(w => { const k = Object.keys(FWORD).find(k => w === k || w === k + 's' || w === k + 'es'); return k ? [FWORD[k]] : []; }))];
  return [...new Set([[names[0], ...hit.slice(0, 2)].filter(Boolean).join(' '), [names[0], base].filter(Boolean).join(' '), hit[0], base].filter(Boolean))];
}
async function putPhoto(g, q, used) { for (const s of [].concat(q)) if (await putFrom(g, (await api.findPhotos(s)).filter(f => !used.has(f.id)).slice(0, 3), used)) return true; return false; }
async function candidates(g, used) { // fotos entre las que elige la IA, sin agotar los bancos libres
  const out = []; for (const s of queries(g).slice(0, 4)) { for (const f of (await api.findPhotos(s)).slice(0, 10)) if (!used.has(f.id) && !out.some(o => o.id === f.id)) out.push(f); if (out.length >= 12) break; } return out.slice(0, 20);
}
async function selected(list, used) { // la IA lee títulos y etiquetas, y ordena las que de verdad cuentan cada meta; sin respuesta para una meta, decide la búsqueda sencilla
  const c = {}; for (const g of list) try { const l = await candidates(g, used); if (l.length) c[g.id] = l; } catch { break; }
  const L = list.filter(g => c[g.id]); if (!L.length) return {}; const r = await api.pickPhotos(turno(), L.map(g => ({ id: g.id, meta: g.n, detalle: g.x || '', foto_ideal: g.e || '', fotos: c[g.id].map((f, n) => ({ n, titulo: f.titulo, etiquetas: f.pista || '' })) })));
  return Object.fromEntries(L.filter(g => r[g.id]).map(g => [g.id, r[g.id].map(n => c[g.id][n]).filter(Boolean)]));
}
async function putFrom(g, l, used) {
  for (const f of l) {
    if (used.has(f.id)) continue;
    used.add(f.id); let id; try { id = await storePhoto(await api.getPhoto(f.id), 1400); } catch { continue; }
    if (!S.goals.includes(g)) return false; g.p = id; g.pc = { id: f.id, a: f.autor, l: f.licencia, u: f.web }; save(true); drawBoard(); return true;
  }
  return false;
}
async function fillPhotos(list = S.goals.filter(g => !g.p)) {
  if (filling || !list.length) return; filling = true; drawBoard(); let ok = 0, err = ''; const note = say(tr`Busco fotos reales para ${list.length === 1 ? tr('tu meta') : tr`tus ${list.length} metas`} y las recorto a su medida…`, [], '', false);
  try {
    const used = new Set(S.goals.map(g => g.pc?.id).filter(Boolean)); let best = {};
    if (main() !== 'no') { // si la IA falla, sirve la búsqueda sencilla
      const sin = list.filter(g => !g.q?.length); if (sin.length) try { const plan = await api.plan(turno(), sin.map(g => ({ id: g.id, meta: g.n, detalle: g.x || '' }))); for (const g of sin) if (plan[g.id]?.length) g.q = plan[g.id]; } catch { }
      try { best = await selected(list, used); } catch { }
    }
    for (const g of list) { if (g.p || !S.goals.includes(g)) continue; const l = best[g.id]; try { if (l && await putFrom(g, l, used) || !(l && !l.length) && await putPhoto(g, queries(g), used)) ok++; } catch (e) { err = e.message; break; } }
  } finally { filling = false; save(true); note.remove(); drawBoard(); }
  say(ok ? tr`He puesto ${ok === 1 ? tr('una foto real') : tr`${ok} fotos reales`} en tu vision board.${ok < list.length ? tr(' En las demás no he encontrado ninguna buena.') : ''} Para cambiar una, selecciónala y pulsa «Elegir foto» o «Cambiar foto».` : err || tr('No he encontrado fotos que encajen. Selecciona una meta y pulsa «Elegir foto».'));
}
function openPhotos(g) { photoGoal = g; $('fq').value = queries(g)[0]; $('fgrid').innerHTML = ''; $('fmsg').textContent = ''; $('fotosd').showModal(); if ($('fq').value) searchPhotos(); else $('fq').focus(); }
async function searchPhotos(escrita) { // lo que escribe la persona, en español y con sus palabras, lo convierte la IA en una buena búsqueda
  const n = ++seek; let q = $('fq').value.trim(); if (!q) return; $('fmsg').textContent = tr('Buscando…'); $('fgrid').innerHTML = '';
  if (escrita && main() !== 'no') { try { q = (await api.plan(turno(), [{ id: 'x', meta: q, detalle: '' }])).x?.[0] || q; } catch { } if (n !== seek) return; }
  try { const l = await api.findPhotos(q, true); if (n !== seek) return; $('fmsg').textContent = l.length ? tr('Pulsa la que más te guste. Son fotos libres de Openverse y Wikimedia.') : tr('No hay fotos con esas palabras. Prueba con otras, mejor en inglés.'); $('fgrid').innerHTML = l.map((f, i) => `<button type="button" data-f="${i}" title="${esc(`${f.titulo} · ${f.autor}`)}" aria-label="${esc(f.titulo || tr`Foto ${i + 1}`)}"><img src="${f.ver}" alt=""></button>`).join(''); $('fgrid').list = l; }
  catch (e) { if (n === seek) $('fmsg').textContent = e.message; }
}
async function choose(get, pc, titulo) {
  const g = photoGoal; $('fmsg').textContent = tr('Poniendo la foto…');
  try { const url = await get(); if (!url) return void ($('fmsg').textContent = tr('No has elegido ninguna foto.')); if (g.pon) { await g.pon(url, pc, titulo); return $('fotosd').close(); } /* una pieza del mural */ const id = await storePhoto(url, 1400); if (!S.goals.includes(g)) return; g.p = id; if (pc) g.pc = pc; else delete g.pc; save(); drawBoard(); $('fotosd').close(); } catch (e) { $('fmsg').textContent = e.message || tr('No he podido abrir esa foto.'); }
}
$('fgrid').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = $('fgrid').list[b.dataset.f]; choose(() => api.getPhoto(f.id), { id: f.id, a: f.autor, l: f.licencia, u: f.web }, f.titulo); });
document.addEventListener('click', e => { const id = e.target.closest('button')?.id; if (id === 'fclose') $('fotosd').close(); else if (id === 'fmine') { $('fotosd').close(); if (photoGoal.pon) Mural.archivo(); else pick(photoGoal); } else if (id === 'fgoogle') choose(() => api.googlePhotos($('fq').value.trim() || photoGoal.n)); });
document.addEventListener('submit', e => { if (e.target.id === 'ff') searchPhotos(true); });
