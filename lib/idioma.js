// El idioma elegido en Ajustes. Vive en este ordenador, aparte de la agenda, porque la ventana lo necesita antes de abrir los datos.
const fs = require('fs'), path = require('path'), { crea, LISTA } = require('../app/idioma');
let actual = { cod: 'es', textos: {} }, i = crea(actual), donde = '';
function pon(cod) { // cambia el idioma de todo el programa
  if (!LISTA.some(l => l[0] === cod)) throw new Error('Ese idioma no existe.');
  actual = { cod, textos: cod === 'es' ? {} : JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'idiomas', cod + '.json'), 'utf8')) }; i = crea(actual);
}
module.exports = {
  tr: (...a) => i.tr(...a), idioma: () => actual,
  abre: carpeta => { donde = path.join(carpeta, 'idioma.json'); try { pon(JSON.parse(fs.readFileSync(donde, 'utf8')).cod); } catch { pon('es'); } return actual.cod; },
  elige: cod => { pon(String(cod)); fs.writeFileSync(donde, JSON.stringify({ cod: actual.cod })); },
  enIdioma: s => actual.cod === 'es' ? s : `${s}\n\nIdioma: la persona usa la aplicación en ${LISTA.find(l => l[0] === actual.cod)[1]} (${actual.cod}). Escribe en ese idioma todo lo que ella vaya a leer, aunque estas instrucciones y los datos estén en español y aunque arriba se pida español. No traduzcas identificadores, valores fijos, fechas AAAA-MM-DD ni búsquedas que se piden en inglés. Si recomiendas un teléfono de ayuda, que sirva en su país; si no lo sabes, el de emergencias local.`
};
