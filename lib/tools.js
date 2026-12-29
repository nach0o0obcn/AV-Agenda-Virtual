const s = (description, extra) => ({ type: 'string', description, ...extra }), D = s('Fecha AAAA-MM-DD'), H = s('Hora HH:MM en 24 h');
const t = (name, description, properties = {}, required = []) => ({ name, description, schema: { type: 'object', properties, required, additionalProperties: false } });
const P = s('Periodo del objetivo', { enum: ['dia', 'semana', 'mes'] }), C = s('Categoría', { enum: ['Personal', 'Empresa', 'Gym', 'Viajes'] });
const CG = s('Categoría del gasto', { enum: ['Casa y recibos', 'Supermercado', 'Comer fuera', 'Transporte', 'Salud y cuidado', 'Suscripciones', 'Compras', 'Ocio', 'Viajes', 'Otros'] });
module.exports = [
  t('ver_agenda', 'Devuelve las tareas y las citas de Google entre dos fechas, ambas incluidas (como mucho 62 días).', { desde: D, hasta: D }, ['desde', 'hasta']),
  t('crear_tarea', 'Añade una tarea a la agenda de la aplicación. Para una cita en Google Calendar usa crear_cita.', { titulo: s('Texto breve'), fecha: D, hora: H, categoria: C, repetir: s('Repetición', { enum: ['no', 'dia', 'semana', 'mes'] }), meta: s('id de la meta que hace avanzar, si la hay'), paso: s('Texto exacto del paso de esa meta, si es uno') }, ['titulo', 'fecha']),
  t('cambiar_tarea', 'Cambia el texto, la fecha o la hora de una tarea. En una que se repite, cambia toda la serie.', { id: s('id que da ver_agenda'), titulo: s('Texto nuevo'), fecha: D, hora: H }, ['id']),
  t('completar_tarea', 'Marca una tarea como hecha en un día.', { id: s('id que da ver_agenda'), fecha: D }, ['id', 'fecha']),
  t('borrar_tarea', 'Borra una tarea. Si se repite, quita solo ese día.', { id: s('id que da ver_agenda'), fecha: D }, ['id', 'fecha']),
  t('ver_objetivos', 'Devuelve los objetivos del día, de la semana y del mes actuales, cuáles están cumplidos y qué parte se cumplió en semanas anteriores.'),
  t('crear_objetivo', 'Añade un objetivo al día, la semana o el mes actual.', { periodo: P, texto: s('Objetivo breve y comprobable'), meta: s('id de la meta que hace avanzar, si la hay') }, ['periodo', 'texto']),
  t('completar_objetivo', 'Marca un objetivo como cumplido.', { periodo: P, texto: s('Texto exacto del objetivo') }, ['periodo', 'texto']),
  t('ver_metas', 'Devuelve las metas del vision board con su progreso, sus pasos, su fecha límite y los días que llevan sin avanzar.'),
  t('crear_meta', 'Añade una meta al vision board, con una lista de pasos.', { nombre: s('Máximo 30 caracteres'), descripcion: s('Qué quiere y por qué'), ilustracion: s('Dibujo', { enum: ['playa', 'boda', 'gym', 'ventas', 'ahorro', 'europa', 'casa', 'aprender', 'amigos'] }), pasos: { type: 'array', items: { type: 'string' } } }, ['nombre', 'descripcion', 'ilustracion', 'pasos']),
  t('anadir_paso', 'Añade un paso a una meta que se mide con pasos.', { id: s('id que da ver_metas'), paso: s('Paso concreto'), antes_de: s('Texto exacto del paso delante del que va; vacío para ponerlo al final') }, ['id', 'paso']),
  t('completar_paso', 'Marca como hecho un paso de una meta.', { id: s('id que da ver_metas'), paso: s('Texto exacto del paso') }, ['id', 'paso']),
  t('registrar_avance', 'Suma una cantidad a una meta que se mide en euros, sesiones u otra unidad. Úsala solo si la persona dice la cantidad.', { id: s('id que da ver_metas'), cantidad: { type: 'number', description: 'Cuánto se suma; negativo para corregir' } }, ['id', 'cantidad']),
  t('planificar_meta', 'Pone a una meta su fecha límite o su plan «si pasa X, haré Y».', { id: s('id que da ver_metas'), fecha_limite: D, si: s('El obstáculo probable'), hare: s('Qué hará entonces') }, ['id']),
  t('ver_plan_anual', 'Devuelve el plan del año: el objetivo de cada mes de cada meta y si está cumplido.'),
  t('planificar_mes', 'Pone o cambia el objetivo de un mes para una meta del año.', { id: s('id que da ver_metas'), mes: s('Mes AAAA-MM'), objetivo: s('Resultado concreto y comprobable') }, ['id', 'mes', 'objetivo']),
  t('anotar_seguimiento', 'Guarda cómo dice la persona que va una meta, para tenerlo en cuenta más adelante.', { id: s('id que da ver_metas'), como: s('avanza, atasco o pausa si esta semana no puede', { enum: ['avanza', 'atasco', 'pausa'] }), nota: s('El motivo, en una frase corta. Sin datos de salud') }, ['id', 'como']),
  t('ver_finanzas', 'Devuelve los totales de gastos del mes por categoría, los límites, la media mensual y lo que falta por apartar para las metas de ahorro. No incluye movimientos sueltos.'),
  t('anotar_movimiento', 'Anota un gasto o un ingreso que la persona cuenta. Úsala solo si ella dice el importe.', { tipo: s('gasto si no se dice otra cosa', { enum: ['gasto', 'ingreso'] }), euros: { type: 'number', description: 'Importe en euros, positivo' }, concepto: s('En qué, en pocas palabras'), categoria: CG, fecha: D }, ['tipo', 'euros', 'concepto']),
  t('poner_limite', 'Pone un límite de gasto al mes en una categoría. Con 0 lo quita.', { categoria: CG, euros: { type: 'number', description: 'Euros al mes' } }, ['categoria', 'euros']),
  t('ver_correos', 'Busca en las cuentas de Gmail conectadas. Devuelve cuenta, id, remitente, asunto, fecha y un fragmento.', { buscar: s('Búsqueda con la sintaxis de Gmail, por ejemplo: from:banco newer_than:7d') }, ['buscar']),
  t('leer_correo', 'Lee el texto de un correo.', { cuenta: s('Cuenta que da ver_correos'), id: s('id que da ver_correos') }, ['cuenta', 'id']),
  t('crear_cita', 'Crea una cita en Google Calendar.', { cuenta: s('Dirección de la cuenta conectada; vacía usa la primera'), titulo: s('Texto breve'), fecha: D, hora: H, minutos: { type: 'integer', description: 'Duración, 60 si no se sabe' } }, ['titulo', 'fecha', 'hora']),
  t('cambiar_cita', 'Mueve o renombra una cita de Google Calendar.', { id: s('id que da ver_agenda'), titulo: s('Texto nuevo'), fecha: D, hora: H }, ['id']),
  t('buscar_foto', 'Busca en internet una foto real y libre y la pone en una meta del vision board. Sustituye a la que hubiera.', { id: s('id que da ver_metas'), busqueda: s('2 a 4 palabras en inglés que describan la foto') }, ['id', 'busqueda']),
  t('recordar', 'Guarda un dato sobre la persona para conocerla mejor en próximas conversaciones. Ella puede verlo y borrarlo.', { dato: s('Una frase corta, por ejemplo: prefiere entrenar por la mañana') }, ['dato'])
];
