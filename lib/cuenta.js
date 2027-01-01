// La IA de la oficina: Claude Code y Codex instalados en el ordenador, con la cuenta de cada persona y sin clave API.
const { tr } = require('./idioma'), { vuelta } = require('./relevo');
const { spawn } = require('child_process'), crypto = require('crypto'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const win = process.platform === 'win32', home = os.homedir(), local = process.env.LOCALAPPDATA || '', roaming = process.env.APPDATA || '';
const testing = n => process.env.AGENDA_DATOS && process.env[n];
let base, tools, runTool, server, token, session = null, turns = [], state = { cuenta: null, codex: null };
const running = new Set();

function deep(dir, name, n = 6) { // busca un programa dentro de una carpeta conocida
  let l; try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; }
  return l.flatMap(e => { const f = path.join(dir, e.name); return e.isDirectory() ? n ? deep(f, name, n - 1) : [] : e.name === name ? [f] : []; });
}
const newest = l => l.map(f => { try { const s = fs.statSync(f); return [f, s.isFile() && s.mtimeMs]; } catch { return [f, 0]; } }).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
const bins = () => [...(process.env.PATH || '').split(path.delimiter).filter(path.isAbsolute), path.join(home, '.local', 'bin'), ...(win ? [] : ['/opt/homebrew/bin', '/usr/local/bin', path.join(home, '.npm-global', 'bin')])];
function find(name) {
  const t = testing(name === 'claude' ? 'PRUEBA_CUENTA' : 'PRUEBA_CODEX'); if (process.env.AGENDA_DATOS) return t || null;
  const exe = win ? name + '.exe' : name, l = bins().map(d => path.join(d, exe));
  if (name === 'claude') l.push(...(win ? [path.join(roaming, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', exe), ...[path.join(local, 'Claude-Data'), path.join(local, 'Packages', 'Claude_pzs8sxrjxfjjc', 'LocalCache', 'Local', 'Claude-Data'), path.join(local, 'Programs', 'claude'), path.join(roaming, 'Claude', 'claude-code')].flatMap(d => deep(d, exe))] : deep(path.join(home, 'Library', 'Application Support', 'Claude', 'claude-code'), exe)));
  else if (win) l.push(...deep(path.join(local, 'OpenAI', 'Codex', 'bin'), exe));
  return newest(l);
}
// Anthropic pide no quitarle a Claude Code ninguna de sus formas de entrar: se respetan sus variables de acceso y, si cobran por uso, AV lo dice antes (pago).
const ENTRADA = /^(ANTHROPIC_(API_KEY|AUTH_TOKEN|BASE_URL|PROFILE|FEDERATION_RULE_ID|ORGANIZATION_ID|SERVICE_ACCOUNT_ID|WORKSPACE_ID|IDENTITY_TOKEN\w*|BEDROCK_\w+|VERTEX_\w+|FOUNDRY_\w+)|CLAUDE_CODE_(OAUTH_TOKEN|USE_(BEDROCK|VERTEX|FOUNDRY))|CLAUDE_CONFIG_DIR)$/i;
function clean(claude) { // lo demás sobra: son restos de otros programas
  const e = { ...process.env }; for (const k of Object.keys(e)) if (/^(CLAUDE|ANTHROPIC|OPENAI_|CODEX_API_KEY|NODE_OPTIONS|ELECTRON_)/i.test(k) && !(claude && ENTRADA.test(k))) delete e[k];
  e.PATH = [...new Set(bins())].join(path.delimiter); return Object.assign(e, { ENABLE_TOOL_SEARCH: 'false', MCP_TOOL_TIMEOUT: '900000', DISABLE_AUTOUPDATER: '1' });
}
const folder = () => { const d = path.join(base, 'volta'); fs.mkdirSync(d, { recursive: true }); return d; };
function run(file, args, input = '', ms = 9e5, extra = {}) {
  return new Promise((res, rej) => {
    const claude = /^claude/i.test(path.basename(file));
    if (process.env.AGENDA_DATOS && /(?:claude|codex)-falso\.js$/.test(file)) {
      args = [file, ...args]; file = process.execPath;
      extra = { ...extra, ELECTRON_RUN_AS_NODE: '1' };
    }
    const p = spawn(file, args, { cwd: folder(), env: Object.assign(clean(claude), extra), windowsHide: true }); let out = '', err = '', late = false; running.add(p);
    const t = setTimeout(() => { late = true; p.kill(); }, ms);
    p.stdout.setEncoding('utf8').on('data', d => { out += d; }); p.stderr.setEncoding('utf8').on('data', d => { err = (err + d).slice(-4000); });
    p.on('error', e => { clearTimeout(t); running.delete(p); rej(e); }); p.stdin.on('error', () => { }); p.stdin.end(input);
    p.on('close', code => { clearTimeout(t); running.delete(p); p.parada ? rej(friendly(tr('Lo he dejado a medias, como me has pedido.'))) : late ? rej(friendly(tr('La IA ha tardado demasiado. Prueba otra vez.'), 'tarde')) : res({ code, out, err }); });
  });
}
const friendly = (m, por = '', hasta = 0) => Object.assign(new Error(m), { friendly: m, por, hasta }); // por: el motivo, si puede seguir otra IA

const cobra = t => { try { const o = JSON.parse(t); return !!o.apiKeySource && o.apiKeySource !== 'none' || !!o.authMethod && !/claude\.ai|oauth/i.test(o.authMethod); } catch { return false; } }; // con una clave o un proveedor se paga por uso, aunque haya un plan
async function check() {
  const one = async (name, args, ok) => { const f = find(name); if (!f) return { exe: '', on: false }; try { const r = await run(f, args, '', 2e4); const on = r.code === 0 && ok(r); return { exe: f, on, pago: on && cobra(r.out) }; } catch { return { exe: f, on: false }; } };
  const [a, b] = await Promise.all([one('claude', ['auth', 'status'], r => /"loggedIn"\s*:\s*true/.test(r.out)), one('codex', ['login', 'status'], r => /logged in using chatgpt/i.test(r.out + r.err))]);
  state = { cuenta: a, codex: b }; return status();
}
const status = () => ({ cuenta: { found: !!state.cuenta?.exe, on: !!state.cuenta?.on, pago: !!state.cuenta?.pago }, codex: { found: !!state.codex?.exe, on: !!state.codex?.on } });

// Ventana de terminal con el programa oficial, donde la propia persona entra. AV no lo instala, no elige cómo se entra y no ve la contraseña.
// Claude Code se abre tal cual, sin «auth login», para que ofrezca todas sus formas de entrar (docs/PUBLICAR.md).
function login(name) {
  const f = find(name), claude = name === 'claude', d = folder();
  if (!f) throw friendly(claude ? tr('No encuentro Claude Code, el programa de Anthropic. Instálalo desde su web y vuelve a pulsar.') : tr('No encuentro Codex, el programa de ChatGPT. Instálalo desde su web y vuelve a pulsar.'));
  let file, text;
  if (win) {
    file = path.join(d, 'entrar.cmd');
    text = ['@echo off', 'chcp 65001 >nul', 'cd /d "%~dp0"', claude ? 'echo Claude Code: /login' : 'echo Codex', claude ? `"${f}"` : `"${f}" login`, 'echo Ya puedes cerrar esta ventana.', 'timeout /t 5 >nul'].join('\r\n');
  } else {
    file = path.join(d, 'entrar.command'); const exe = `'${f.replace(/'/g, `'\\''`)}'`;
    text = ['#!/bin/bash', 'cd "$(dirname "$0")"', claude ? 'echo "Claude Code: /login"' : 'echo Codex', claude ? exe : `${exe} login`, 'echo "Ya puedes cerrar esta ventana."', ''].join('\n');
  }
  fs.writeFileSync(file, text, { mode: 0o700 }); return file;
}

// Servidor MCP local: da a Claude las herramientas de la agenda. Solo escucha en este ordenador y exige una clave de un solo arranque.
function serve() {
  if (server) return server;
  token = crypto.randomBytes(32).toString('hex');
  return server = new Promise((res, rej) => {
    const s = http.createServer(async (q, a) => {
      const send = (code, body) => { a.writeHead(code, { 'content-type': 'application/json' }); a.end(body === undefined ? '' : JSON.stringify(body)); };
      if (q.headers.authorization !== 'Bearer ' + token || q.headers.origin) return send(403);
      if (q.method !== 'POST') return send(405);
      let b = '', m; for await (const c of q) if ((b += c).length > 1e6) return send(413);
      try { m = JSON.parse(b); } catch { return send(400); }
      if (m?.id === undefined) return send(202);
      const ok = result => send(200, { jsonrpc: '2.0', id: m.id, result });
      if (m.method === 'initialize') return ok({ protocolVersion: m.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'agenda', version: '1' } });
      if (m.method === 'ping') return ok({});
      if (m.method === 'tools/list') return ok({ tools: tools.map(t => ({ name: t.name, description: t.description, inputSchema: t.schema })) });
      if (m.method === 'tools/call') { try { return ok({ content: [{ type: 'text', text: JSON.stringify(await runTool(m.params.name, m.params.arguments || {})) }] }); } catch (e) { return ok({ content: [{ type: 'text', text: e.message }], isError: true }); } }
      send(200, { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Método desconocido' } });
    });
    s.requestTimeout = 0; s.on('error', rej); s.listen(0, '127.0.0.1', () => res(s.address().port));
  });
}
async function mcpFile() { // la clave va en un archivo privado, no en la línea de órdenes
  const port = await serve(), f = path.join(folder(), 'conexion.json');
  fs.writeFileSync(f, JSON.stringify({ mcpServers: { agenda: { type: 'http', url: `http://127.0.0.1:${port}/mcp`, headers: { Authorization: 'Bearer ' + token } } } }), { mode: 0o600 }); return f;
}
function answer(r) {
  let o; try { o = JSON.parse(r.out); if (Array.isArray(o)) o = o.findLast(x => x.type === 'result'); } catch { }
  const t = String(o?.result || r.err || '');
  if (o && !o.is_error && o.subtype === 'success') return o;
  throw noPuede('cuenta', t) || Object.assign(NADA.cuenta(), { lost: /session|conversation/i.test(t) });
}
const NADA = { cuenta: () => friendly(tr('Claude no ha podido responder. Prueba otra vez.'), 'raro'), codex: () => friendly(tr('ChatGPT no ha podido responder. Comprueba tu sesión o el límite de tu plan.'), 'raro') };
function noPuede(k, t) { // por qué no está disponible, con las frases que usa cada programa
  const n = k === 'cuenta' ? 'Claude' : 'ChatGPT';
  if (/\b5\d\d\b|overloaded|high load|high demand|at capacity|not your usage limit/i.test(t)) return friendly(tr`${n} tiene problemas ahora mismo. Prueba en unos minutos.`, 'caida');
  if (/hit your|limit reached|(?:usage|rate|session|weekly|spend) limit|\b429\b|credit balance|out of credits|spend cap/i.test(t)) return friendly(tr`Tu plan de ${n} ha llegado a su límite por ahora. Prueba más tarde o elige otra IA.`, 'limite', vuelta(t));
  if (/log(?:ged)? ?in|sign in|authenticat|unauthorized|refresh token|\b401\b/i.test(t)) { state[k].on = false; return friendly(tr`Tu sesión de ${n} se ha cerrado. Entra otra vez en Ajustes, en IA.`, 'sesion'); }
  if (/unable to connect|disconnected|connection|network|ECONN|ENOTFOUND|error sending request/i.test(t)) return friendly(tr`No consigo conectar con ${n}. Revisa tu internet.`, 'red');
}
const model = m => ['opus', 'sonnet', 'haiku'].includes(m) ? ['--model', m] : [];
const common = m => ['-p', '--output-format', 'json', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', ...model(m)];
function exe(k) { if (!state[k]?.on) throw friendly(k === 'cuenta' ? tr('Falta conectar tu cuenta de Claude. Ábrela en Ajustes, en IA.') : tr('Falta conectar tu cuenta de ChatGPT. Ábrela en Ajustes, en IA.'), 'sesion');
  if (!fs.existsSync(state[k].exe)) state[k].exe = find(k === 'cuenta' ? 'claude' : 'codex') || state[k].exe; return state[k].exe; } // al actualizarse, el programa cambia de carpeta
const lanza = (k, ...a) => run(exe(k), ...a).catch(e => { throw e.friendly ? e : NADA[k](); });

async function chat(text, system, m) {
  exe('cuenta'); const args = ['--mcp-config', await mcpFile(), '--tools', 'WebSearch', '--allowedTools', 'WebSearch,mcp__agenda', '--system-prompt', system];
  const go = s => lanza('cuenta', [...common(m), ...args, ...(s ? ['--resume', s] : [])], text).then(answer);
  let o; try { o = await go(session); } catch (e) { if (!session || !e.lost) throw e; session = null; o = await go(null); }
  session = o.session_id || null; return String(o.result || tr('Hecho.')).trim();
}
async function ask(text, system, schema, m) { // sin herramientas ni memoria: lo que lea aquí no puede provocar acciones
  const o = answer(await lanza('cuenta', [...common(m), '--tools', '', '--no-session-persistence', '--system-prompt', system, '--json-schema', JSON.stringify(schema)], text, 3e5));
  if (o.structured_output) return o.structured_output; try { return JSON.parse(o.result); } catch { throw friendly(tr('La IA no ha respondido como esperaba. Prueba otra vez.')); }
}
const toml = s => JSON.stringify(s); // una cadena JSON también es una cadena TOML válida
const OFF = ['shell_tool', 'apps', 'plugins', 'browser_use', 'computer_use', 'goals', 'image_generation', 'hooks', 'view_image']; let offs;
const off = () => offs ||= run(exe('codex'), ['features', 'list'], '', 2e4).then(r => { const l = (r.out || '').split('\n').map(x => x.trim().split(/\s+/)[0]); return OFF.filter(f => l.includes(f)); }).catch(() => { offs = null; return ['shell_tool']; }); // cada versión de Codex conoce nombres distintos y rechaza los que no existen
async function codex(text, system, act, schema) { // ChatGPT, con las mismas herramientas de la agenda si act es verdadero
  const args = ['exec', '--sandbox', 'read-only', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules', '--ephemeral', '--json', '-c', 'approval_policy="never"', ...(await off()).flatMap(f => ['-c', `features.${f}=false`])], extra = {}; // sin terminal, archivos ni navegador
  if (act) { const port = await serve(); extra.AGENDA_TOKEN = token; for (const [k, v] of [['url', toml(`http://127.0.0.1:${port}/mcp`)], ['bearer_token_env_var', toml('AGENDA_TOKEN')], ['default_tools_approval_mode', toml('approve')], ['tool_timeout_sec', '900']]) args.push('-c', `mcp_servers.agenda.${k}=${v}`); }
  if (schema) { const f = path.join(folder(), 'forma.json'); fs.writeFileSync(f, JSON.stringify(schema)); args.push('--output-schema', f); }
  const past = act && turns.length ? 'Conversación reciente:\n' + turns.map(t => `Persona: ${t[0]}\nTú: ${t[1]}`).join('\n') + '\n\n' : '';
  const r = await lanza('codex', [...args, '-'], system + '\n\n' + past + text, act ? 9e5 : 3e5, extra);
  let out = '', mal = ''; for (const l of r.out.split('\n')) { try { const e = JSON.parse(l); if (e.type === 'item.completed' && e.item?.type === 'agent_message') out = e.item.text; else if (e.type === 'turn.failed' || e.type === 'error') mal = String(e.error?.message || e.error || e.message || mal); } catch { } }
  if (r.code || !out) throw noPuede('codex', mal || r.err) || NADA.codex(); if (act) turns = [...turns, [text.split('</contexto>').at(-1).trim().slice(0, 1500), out.slice(0, 1500)]].slice(-6); return out.trim();
}
module.exports = { setup: (b, t, r) => { base = b; tools = t; runTool = r; }, check, status, login, chat, ask, codex, mcpFile, forget: () => { session = null; turns = []; }, halt: () => running.forEach(p => { p.parada = true; p.kill(); }), stop: () => running.forEach(p => p.kill()) };
