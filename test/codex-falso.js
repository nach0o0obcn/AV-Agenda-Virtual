#!/usr/bin/env node
// Imita al programa oficial de ChatGPT: lee la conexión de sus argumentos y usa de verdad las herramientas de la aplicación.
const fs = require('fs'), a = process.argv.slice(2);
if (a[0] === 'login') { console.error('Logged in using ChatGPT'); process.exit(); }
if (a[0] === 'features') { console.log('shell_tool   stable   true\nview_image   stable   true'); process.exit(); }
let q = ''; process.stdin.on('data', d => { q += d; }).on('end', async () => {
  const conf = Object.fromEntries(a.filter(x => x.startsWith('mcp_servers.agenda.')).map(x => { const i = x.indexOf('='); return [x.slice(19, i), JSON.parse(x.slice(i + 1))]; })), rec = { a, q, res: [] };
  const say = text => { fs.appendFileSync(process.env.HOME + '/codex-falso.log', JSON.stringify(rec) + '\n'); console.log(JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text } })); };
  if (fs.existsSync(process.env.HOME + '/codex-limite')) { rec.mal = true; fs.appendFileSync(process.env.HOME + '/codex-falso.log', JSON.stringify(rec) + '\n'); console.log(JSON.stringify({ type: 'error', message: 'Reconnecting... 1/5' })); console.log(JSON.stringify({ type: 'turn.failed', error: { message: 'You’ve hit your usage limit. Upgrade to Plus to continue using Codex (https://chatgpt.com/explore/plus), or try again at 11:58 PM.' } })); process.exitCode = 1; return; }
  if (a.includes('--output-schema')) { const s = JSON.parse(fs.readFileSync(a[a.indexOf('--output-schema') + 1], 'utf8')); return say(JSON.stringify(s.properties.objetivos ? { mensaje: 'Buena semana.', objetivos: [] } : { resumen: 'Buen día.', tareas: [] })); }
  if (!conf.url) return say('Segunda opinión.');
  const current = q.split('</contexto>').at(-1);
  if (/espera mucho/.test(current)) return setTimeout(() => say('tarde'), 6e4);
  const call = async (name, args) => { const r = (await (await fetch(conf.url, { method: 'POST', headers: { authorization: 'Bearer ' + process.env[conf.bearer_token_env_var], 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) })).json()).result; rec.res.push([name, !!r.isError, r.content[0].text]); };
  const n = +(/crea (\d+) objetivos/.exec(current)?.[1] || 0); for (let i = 1; i <= n; i++) await call('crear_objetivo', { periodo: 'dia', texto: 'Objetivo ' + i });
  say(n ? 'Objetivos creados.' : 'Hola desde ChatGPT.');
});
