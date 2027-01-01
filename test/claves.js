// Todas las frases del código que pasan por tr(): sirve para saber si a un idioma le falta alguna. «node test/claves.js» las lista.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), { partes, clave, une } = require(R + '/app/idioma.js');
const SRC = f => fs.readFileSync(path.join(R, f), 'utf8');
function lee(s) { const out = []; // cada tr`…` y tr('…'), también los anidados
  const cadena = (i, q) => { let j = i + 1; while (s[j] !== q) j += s[j] === '\\' ? 2 : 1; return j; };
  const plantilla = (i, col) => { const qs = []; let j = i + 1, a = j; for (;;) { if (s[j] === '\\') j += 2; else if (s[j] === '`') { qs.push(s.slice(a, j)); break; } else if (s[j] === '$' && s[j + 1] === '{') { qs.push(s.slice(a, j)); j = codigo(j + 2, true) + 1; a = j; } else j++; } if (col) out.push(une(qs.map(x => eval('`' + x.replace(/\$\{/g, '\\${') + '`')))); return j; };
  function codigo(i, dentro) { let n = 0, prev = ''; for (let j = i; j < s.length; j++) { const c = s[j];
    if (c === '/' && s[j + 1] === '/' && prev !== ':' ) { j = s.indexOf('\n', j); if (j < 0) return s.length; continue; } if (c === '/' && s[j + 1] === '*') { j = s.indexOf('*/', j) + 1; continue; }
    if (c === '/' && /[(,=:\[!&|?{};\n]|^$/.test(prev)) { let k = j + 1, cl = false; for (; cl || s[k] !== '/'; k++) { if (s[k] === '\\') k++; else if (s[k] === '[') cl = true; else if (s[k] === ']') cl = false; } j = k; prev = '/r'; continue; }
    if (c === "'" || c === '"') { const f = cadena(j, c); if (/(^|[^\w$.])tr\($/.test(s.slice(Math.max(0, j - 5), j)) && s[f + 1] === ')') out.push(eval(s.slice(j, f + 1))); j = f; prev = 'x'; continue; }
    if (c === '`') { j = plantilla(j, /(^|[^\w$.])tr$/.test(s.slice(Math.max(0, j - 3), j))); prev = 'x'; continue; }
    if (c === '{') n++; if (c === '}') { if (dentro && !n) return j; n--; } if (!/\s/.test(c)) prev = c; } return s.length; }
  codigo(0); return out; }
function claves() { const k = new Map(), mete = (x, f) => partes(x, t => { const c = clave(t).k; if (!k.has(c)) k.set(c, f); return t; });
  for (const f of ['app/index.html', 'movil/index.html']) mete(SRC(f).replace(/^[^]*<body>/, '').replace(/<script[^]*?<\/script>/g, ''), f);
  for (const d of ['app', 'lib', 'movil', '.']) for (const n of fs.readdirSync(path.join(R, d)).filter(n => n.endsWith('.js') && !['gridstack.js', 'idioma.js'].includes(n))) for (const x of lee(SRC(path.join(d, n)))) mete(x, n); return k; }
module.exports = { claves, lee }; if (require.main === module) { const k = claves(); let f = ''; [...k].forEach(([c, a], i) => { if (a !== f) console.log('## ' + (f = a)); console.log(i + ' ' + c); }); }
