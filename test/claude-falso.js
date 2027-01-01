#!/usr/bin/env node
// Imita a Claude Code en las pruebas: usa de verdad el servidor de herramientas de la aplicación.
const fs = require('fs'), a = process.argv.slice(2), log = process.env.HOME + '/claude-falso.log', val = n => { const i = a.indexOf(n); return i < 0 ? undefined : a[i + 1]; };
if (a[0] === 'auth') { console.log(JSON.stringify({ loggedIn: !fs.existsSync(process.env.HOME + '/fuera'), authMethod: 'claude.ai', apiKeySource: process.env.ANTHROPIC_API_KEY ? 'ANTHROPIC_API_KEY' : undefined })); process.exit(); }
let q = ''; process.stdin.on('data', d => { q += d; }).on('end', async () => {
  const say = (result, extra = {}) => { console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result, session_id: 'sesion-1', ...extra })); };
  const hay = f => fs.existsSync(process.env.HOME + '/' + f), mal = t => say(t, { is_error: true }); // como el programa real: «success» con is_error
  const quieto = () => hay('limite') ? "You've hit your session limit · resets 11:59pm" : hay('cerrada') ? 'Login expired · Please run /login' : hay('caida') ? 'API Error: Repeated 529 Overloaded errors. The API is at capacity' : '';
  const rec = { a, q, sucio: Object.keys(process.env).filter(k => /^(CLAUDE|ANTHROPIC|OPENAI_)/.test(k)), res: [] };
  if (quieto()) { rec.mal = true; fs.appendFileSync(log, JSON.stringify(rec) + '\n'); return mal(quieto()); }
  if (val('--json-schema')) { fs.appendFileSync(log, JSON.stringify(rec) + '\n'); const j = JSON.parse(q);
    if (j.anio) return say('', { structured_output: { mensaje: 'Un año a tu medida.', metas: [...j.metas.map(m => ({ id: m.id, meses: [...m.meses.map((mes, i) => ({ mes, objetivo: i ? `Etapa ${i + 1} de ${m.nombre}` : m.pasos_pendientes[0] })), { mes: '1999-01', objetivo: 'No vale' }] })), { id: 'inventada', meses: [] }] } });
    if (j.entrevista) { if (fs.existsSync(process.env.HOME + '/falla')) return say('sin ideas'); if (fs.existsSync(process.env.HOME + '/lento')) await new Promise(r => setTimeout(r, 20000)); }
    if (j.entrevista === 'preguntas') return say('', { structured_output: { preguntas: [{ meta: j.metas[0].id, pregunta: '¿Qué verías al llegar, <b>nada más</b> abrir la puerta?', ayuda: 'El mar, una plaza…' }, { meta: j.metas.at(-1).id, pregunta: '¿Con quién lo celebrarías?', ayuda: '' }, { meta: 'inventada', pregunta: 'No vale', ayuda: '' }] } });
    if (j.entrevista === 'afinar') return say('', { structured_output: { metas: [...j.metas.map((m, i) => ({ id: m.id, descripcion: 'Vivo ' + m.meta + ' <i>de verdad</i>', pasos: ['Paso uno de ' + m.id, 'Paso dos de ' + m.id], primer_paso: 'Mirar 15 minutos ' + m.id, escena: 'Escena de ' + m.id, busquedas: ['afinada ' + m.id, 'general ' + i] })), { id: 'inventada', descripcion: 'x', pasos: [], primer_paso: '', escena: '', busquedas: [] }] } });
    if (j.charla) { if (fs.existsSync(process.env.HOME + '/falla')) return say('sin ideas'); if (fs.existsSync(process.env.HOME + '/lento')) await new Promise(r => setTimeout(r, 20000)); const n = j.conversacion.filter(m => m.quien === 'persona').length; return say('', { structured_output: { respuesta: j.seguimiento ? 'Te escucho <b>bien</b>. Sigue.' : 'La Luna es de agua. Respira.', sugerencias: ['¿Y mi Marte?', ''], paso: /paso/.test(j.mensaje) ? 'Mirar fechas' : '', resumen_semana: j.seguimiento && /cuidar/.test(j.mensaje) ? 'Cansada, y quiere cuidar el sueño.' : '' } }); }
    if (j.metas?.[0]?.fotos) return say('', { structured_output: { elecciones: j.metas.map(m => ({ id: m.id, orden: /ninguna/i.test(m.meta) ? [] : [99, m.fotos.at(-1).n] })) } });
    return say('', { structured_output: j.metas && !j.correos ? { metas: j.metas.map(m => ({ id: m.id, busquedas: ['plan ' + m.meta] })) } : { resumen: 'Buen día.', tareas: [] } }); }
  const c = JSON.parse(fs.readFileSync(val('--mcp-config'), 'utf8')).mcpServers.agenda, rpc = async (method, params, id = 1) => { const r = await fetch(c.url, { method: 'POST', headers: { ...c.headers, 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id, method, params }) }); return (await r.json()).result; };
  await rpc('initialize', { protocolVersion: '2025-06-18' }); rec.tools = (await rpc('tools/list')).tools.map(t => t.name);
  const ahora = q.split('</contexto>').at(-1); // lo de antes puede ir en el contexto
  const call = async (name, args) => { const r = await rpc('tools/call', { name, arguments: args }); rec.res.push([name, !!r.isError, r.content[0].text]); return r; };
  let out = 'Hola, Ana.';
  if (/iniciativa tuya/.test(ahora)) { await call('ver_correos', { buscar: 'x' }); await call('borrar_tarea', { id: 'x', fecha: '2027-01-01' }); await call('crear_objetivo', { periodo: 'dia', texto: 'Salir a andar' }); out = 'He añadido un paseo a tu día.'; }
  else if (/hazlo a medias/.test(ahora)) { await call('crear_objetivo', { periodo: 'dia', texto: 'La primera mitad' }); fs.appendFileSync(log, JSON.stringify(rec) + '\n'); return mal("You've hit your weekly limit · resets Mon 12:00am"); }
  else if (/sin prisa/.test(ahora)) { fs.appendFileSync(log, JSON.stringify(rec) + '\n'); return setTimeout(() => say('tarde'), 6e4); }
  else if (/foto/.test(ahora)) { const m = JSON.parse((await call('ver_metas', {})).content[0].text); await call('buscar_foto', { id: m[0].id, busqueda: 'otra playa' }); await call('recordar', { dato: 'Le gusta el mar' }); out = 'Foto cambiada.'; }
  fs.appendFileSync(log, JSON.stringify(rec) + '\n'); say(out);
});
