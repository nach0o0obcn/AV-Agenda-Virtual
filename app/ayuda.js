'use strict';
// Teléfonos de ayuda del país del ordenador, no del idioma: quien usa AV en español desde México necesita los de México.
// Cada país: [emergencias, línea para hablar, opción del menú, [primer día, último día, desde, hasta]]. Sin horario, atiende siempre; 1 es lunes.
// Comprobados el 1 de enero de 2027: las emergencias, en al menos dos fuentes; las líneas, en su web o en findahelpline.com.
// Hay que repasarlos antes de cada publicación (docs/PUBLICAR.md). Si un número no está claro, es mejor no ponerlo.
const AYUDA = {
  // Español
  ES: ['112', '024'], MX: ['911', '800 911 2000'], AR: ['911', '0800 999 0091'], CO: ['123', '106'], CL: ['131', '*4141'], PE: ['106', '113', 5], UY: ['911', '0800 0767'], EC: ['911', '171', 6, [1, 7, '08:00', '14:00']], CR: ['911', '800 273 7869', 0, [1, 5, '14:00', '22:00']], PA: ['911', '147'], GT: ['123', '1582'], HN: ['911', '150', 0, [1, 6, '08:00', '20:00']], PR: ['911', '988'], AD: ['116', '177'], PY: ['911'], BO: ['118'], VE: ['911'], SV: ['911'], NI: ['911'], DO: ['911'], CU: ['104'],
  // Inglés
  US: ['911', '988'], CA: ['911', '988'], GB: ['999', '116 123'], IE: ['112', '1800 247 247'], AU: ['000', '13 11 14'], NZ: ['111', '1737'], ZA: ['112', '0800 567 567'], SG: ['995', '1767'], PH: ['911', '1553'],
  // Europa
  FR: ['112', '3114'], BE: ['112', '0800 32 123 (français) / 1813 (Nederlands)'], LU: ['112', '45 45 45', 0, [1, 7, '17:00', '23:00']], CH: ['144', '143'], LI: ['144', '143'], DE: ['112', '0800 111 0 111'], AT: ['112', '142'], IT: ['112', '02 2327 2327'], PT: ['112', '1411'], NL: ['112', '113'], PL: ['112', '116 123'], SE: ['112', '90101'], DK: ['112', '70 201 201', 0, [1, 7, '17:00', '05:00']], NO: ['113', '116 123'], FI: ['112', '09 2525 0111'], CZ: ['112', '116 123'], SK: ['112', '0800 500 333'], HU: ['112', '116 123'], RO: ['112', '0374 456 420'], BG: ['112', '0800 114 66', 0, [1, 7, '10:00', '18:00']], GR: ['112', '1018'], HR: ['112', '01 4828 888', 0, [1, 5, '10:00', '22:00']], RS: ['112', '0800 309 309', 1], UA: ['103', '7333'], RU: ['112', '8 (495) 989-50-50'], BY: ['103', '133'],
  MC: ['112'], MD: ['112'], CY: ['112'], BA: ['124'], ME: ['112'], EE: ['112'], LV: ['112'], LT: ['112'], SI: ['112'], MT: ['112'], IS: ['112'], KZ: ['103'],
  // América y África en portugués
  BR: ['192', '188'], AO: ['112'],
  // Asia
  TR: ['112'], IL: ['101', '1201'], IR: ['115', '123'], IN: ['112', '14416'], PK: ['1122', '0311-7786264'], BD: ['999', '09612-119911', 0, [1, 7, '15:00', '03:00']], LK: ['110', '1333'], NP: ['102', '1166'], AF: ['119'], CN: ['120', '12356'], TW: ['119', '1925'], HK: ['999', '18111'], MO: ['999', '2852 5222'], JP: ['119', '0120-279-338'], KR: ['119', '109'], ID: ['119', '119 ext. 8'], MY: ['999', '03-7627 2929'], BN: ['991'], TH: ['1669', '1323'], VN: ['115', '096 306 1414', 0, [3, 7, '13:00', '20:30']],
  // Países árabes
  SA: ['911'], EG: ['123'], AE: ['998'], JO: ['911'], LB: ['140', '1564'], IQ: ['911'], KW: ['112'], QA: ['999'], TN: ['190']
};
const suelto = x => IDIOMA.rtl ? '\u2066' + x + '\u2069' : x; // en árabe, hebreo, persa y urdu los grupos de cifras no deben cambiar de orden
function horario(h) { // «lun–vie 10:00–22:00», con los días del idioma
  if (!h) return suelto('24 h'); const d = n => new Intl.DateTimeFormat(IDIOMA.loc, { weekday: 'short' }).format(new Date(2024, 0, n)); // el 1 de enero de 2024 fue lunes
  return `${h[0] === 1 && h[1] === 7 ? '' : `${d(h[0])}–${d(h[1])} `}${suelto(`${h[2]}–${h[3]}`)}`;
}
function telefonos(pais = api.pais) { // las líneas que se enseñan y las que recibe la IA
  const a = AYUDA[pais]; if (!a) return [tr('Si estás en peligro, llama ahora al número de emergencias de tu país.')];
  const [emergencias, linea, opcion, h] = a, nombre = new Intl.DisplayNames(IDIOMA.loc, { type: 'region', style: 'short' }).of(pais), tel = linea && suelto(linea);
  return [nombre, tr`Si estás en peligro, llama ahora: ${suelto(emergencias)}.`, tel && tr`Para hablar con alguien que te escuche: ${`${opcion ? tr`${tel}, opción ${opcion}` : tel} (${horario(h)})`}.`].filter(Boolean);
}
const pideAyuda = pais => [tr('Dejemos hoy las estrellas. Lo que me cuentas importa mucho y no tienes que llevarlo a solas.'), telefonos(pais).join('\n'), tr('Y busca a alguien de confianza que pueda estar contigo.')].join('\n\n');
