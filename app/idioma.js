'use strict';
// Idiomas. tr`…` y tr('…') traducen solo los textos fijos de la aplicación: lo que va entre ${} es de la persona y pasa tal cual.
// La clave es el propio texto en español, trozo a trozo (entre etiquetas HTML y saltos de línea), con {0}, {1}… donde va cada dato.
(raiz => {
  const LISTA = [['es', 'Español', 'es-ES'], ['en', 'English', 'en-GB'], ['fr', 'Français', 'fr-FR'], ['de', 'Deutsch', 'de-DE'], ['it', 'Italiano', 'it-IT'], ['pt', 'Português', 'pt-PT'], ['zh', '简体中文', 'zh-CN'], ['ja', '日本語', 'ja-JP'], ['ar', 'العربية', 'ar-u-nu-latn'], ['nl', 'Nederlands', 'nl-NL'], ['pl', 'Polski', 'pl-PL'], ['ru', 'Русский', 'ru-RU'], ['tr', 'Türkçe', 'tr-TR'], ['ko', '한국어', 'ko-KR'], ['hi', 'हिन्दी', 'hi-IN-u-nu-latn'], ['id', 'Bahasa Indonesia', 'id-ID'], ['vi', 'Tiếng Việt', 'vi-VN'], ['sv', 'Svenska', 'sv-SE'], ['da', 'Dansk', 'da-DK'], ['nb', 'Norsk bokmål', 'nb-NO'], ['fi', 'Suomi', 'fi-FI'], ['cs', 'Čeština', 'cs-CZ'], ['ro', 'Română', 'ro-RO'], ['uk', 'Українська', 'uk-UA'], ['el', 'Ελληνικά', 'el-GR'],
    ['hu', 'Magyar', 'hu-HU'], ['bg', 'Български', 'bg-BG'], ['hr', 'Hrvatski', 'hr-HR'], ['sr', 'Српски', 'sr-RS'], ['sk', 'Slovenčina', 'sk-SK'], ['ca', 'Català', 'ca-ES'], ['zh-TW', '繁體中文', 'zh-TW'], ['th', 'ไทย', 'th-TH-u-ca-gregory'],
    ['bn', 'বাংলা', 'bn-BD-u-hc-h23-nu-latn'], ['ur', 'اردو', 'ur-PK-u-hc-h23-nu-latn'], ['ta', 'தமிழ்', 'ta-IN-u-hc-h23'], ['te', 'తెలుగు', 'te-IN-u-hc-h23'], ['mr', 'मराठी', 'mr-IN-u-hc-h23-nu-latn'], ['fa', 'فارسی', 'fa-IR-u-ca-gregory-nu-latn'], ['he', 'עברית', 'he-IL'], ['ms', 'Bahasa Melayu', 'ms-MY-u-hc-h23']]; // en tailandés, el año del calendario común y no el budista
  // Nombres que se guardan o se comparan en español y solo se traducen al enseñarlos
  const SUELTOS = ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis', 'Sol', 'Luna', 'Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Neptuno', 'Plutón', 'fuego', 'tierra', 'aire', 'agua', 'Hoy', 'Calendario', 'Salud', 'Metas', 'Finanzas', 'Vision board', 'Año en puntos', 'Cierre mensual', 'Ajustes', 'Un momento de calma', 'Beber agua', 'Leer un poco', 'Salir a caminar'];
  const HUECO = /\uE000(\d+)\uE001/g, TROZOS = /(<[^>]*>|\n)/, ATRIB = /(\s(?:aria-label|placeholder|title|alt|data-say)=")([^"]*)(")/g, LETRAS = /\p{L}{2}|(?:^|\s)[aeouy](?:\s|$)/u; // también «a», «o» e «y» sueltas
  const une = s => s.map((x, i) => i ? `\uE000${i - 1}\uE001${x}` : x).join('');
  function clave(x) { const ids = []; return { k: x.replace(HUECO, (_m, n) => `{${ids.push(n) - 1}}`), ids }; } // los datos se numeran dentro de cada trozo
  function partes(texto, fn) { // recorre cada trozo con letras; fn devuelve lo que va en su lugar
    const una = x => { const m = /^(\s*)([^]*?)(\s*)$/.exec(x); return LETRAS.test(m[2].replace(HUECO, '')) ? m[1] + fn(m[2]) + m[3] : x; };
    return texto.split(TROZOS).map(x => x[0] === '<' && x.at(-1) === '>' ? x.replace(ATRIB, (_m, a, b, c) => a + una(b) + c) : x === '\n' ? x : una(x)).join('');
  }
  function crea({ cod = 'es', textos = {} } = {}) {
    const [, nombre, loc] = LISTA.find(l => l[0] === cod) || LISTA[0], plantillas = new WeakMap(), sueltos = new Map(), falta = new Set();
    const busca = x => { const { k, ids } = clave(x), t = Object.hasOwn(textos, k) ? textos[k] : null; if (t === null) { falta.add(k); return x; } return t.replace(/\{(\d+)\}/g, (m, n) => ids[n] === undefined ? m : `\uE000${ids[n]}\uE001`); };
    const tr = (s, ...v) => {
      if (typeof s === 'string') { if (cod === 'es') return s; if (!sueltos.has(s)) sueltos.set(s, partes(s, busca)); return sueltos.get(s); }
      if (cod === 'es') return s.map((x, i) => i ? v[i - 1] + x : x).join('');
      let p = plantillas.get(s); if (!p) plantillas.set(s, p = partes(une(s), busca).split(HUECO)); // texto, número, texto, número…
      return p.map((x, i) => i % 2 ? v[x] : x).join('');
    };
    return { tr, IDIOMA: { cod, nombre, loc, rtl: /^(ar|ur|fa|he)$/.test(cod), coma: { zh: ',', ja: '、', ar: '، ', ur: '، ', fa: '، ', 'zh-TW': '、' }[cod] || ', ', lista: LISTA, falta } };
  }
  function pagina({ tr, IDIOMA }, doc) { // la página escrita en HTML se traduce al abrir, antes de que haya datos de la persona
    doc.documentElement.lang = IDIOMA.cod; doc.documentElement.dir = IDIOMA.rtl ? 'rtl' : 'ltr'; if (IDIOMA.cod === 'es') return;
    const w = doc.createTreeWalker(doc.body, 5); for (let n = w.currentNode; n; n = w.nextNode()) if (n.nodeType === 3) { if (n.parentNode.nodeName !== 'SCRIPT' && LETRAS.test(n.data)) n.data = tr(n.data); } else for (const a of ['aria-label', 'placeholder', 'title', 'alt']) if (n.hasAttribute(a)) n.setAttribute(a, tr(n.getAttribute(a)));
  }
  if (typeof module === 'object' && module.exports) module.exports = { crea, partes, clave, une, LISTA, SUELTOS }; else { const i = crea(raiz.api?.idioma || raiz.TEXTOS_AV); raiz.tr = i.tr; raiz.IDIOMA = i.IDIOMA; pagina(i, document); }
})(globalThis);
