# AV · Guía del piloto 5.0.0-alpha.1

## Primera prueba en cinco minutos

1. Sin conectar cuentas, crea la meta «Viajar» con un paso «Comparar fechas».
2. Desde la foto, elige «Ponerle día y hora». Pon la tarea para hoy, deja la hora vacía y selecciona 15 minutos y poca energía. Agéndala.
3. Durante tu horario y con al menos un cuarto de hora libre, pulsa «¿Qué hago ahora?», elige 15 minutos y activa «Hoy tengo poca energía». Comprueba la recomendación y su motivo.
4. Márcala hecha. Comprueba el progreso de la foto. Usa Deshacer y comprueba que vuelves al estado anterior.
5. Añade una cita de prueba dentro de diez minutos. La tarea de quince ya no debería proponerse para ese hueco.

Las tareas antiguas sin estimación usan la duración de la cita vinculada o, si falta, 45 minutos. La recomendación usa los datos disponibles en AV. Revisa Google si la última actualización falló. La opción de energía baja filtra las tareas que tú marcaste como ligeras.

## Datos y recuperación

| Información | Dónde está | Qué conviene saber |
|---|---|---|
| Programa y pruebas | Rama desarrollo/av-5-piloto | No guardar contenido personal en Git |
| Perfil Windows | %APPDATA%\AV - Agenda Virtual | Carpeta independiente de Agenda 2027 |
| Perfil macOS previsto | ~/Library/Application Support/AV - Agenda Virtual | Pendiente de comprobación en el piloto |
| Agenda y ajustes | agenda.json, o agenda.json.av si se cifra | Archivo local en texto legible hasta que se [cifra](CIFRADO.md). Se mantiene la estructura de datos v4 con campos adicionales |
| Metas por meses | m y years | m conserva los doce valores de 2027. Los demás años tienen un vector independiente |
| Tareas | tasks | duration en minutos, energy normal o low, y deferred con fechas aplazadas al cerrar el día |
| Vínculos | m, p y task en los objetivos relacionados | Identificadores de meta, paso y tarea. Evitar inferirlos por título |
| Google | g en la tarea vinculada | Cuenta, id del evento, último estado conocido y versión remota. Solo se usa el calendario principal de cada cuenta |
| Fotografías | fotos | JPEG locales. Las nuevas copias incluyen el fondo y fotos de metas activas |
| Accesos | conexiones.bin | Protección del sistema operativo. Las exportaciones excluyen las claves, aunque pueden contener referencias a cuentas y resúmenes |
| Copias | copias y archivo .agenda | Las copias se cifran con la agenda. El archivo .agenda no va cifrado. Probar la restauración en un perfil temporal vacío |

Si una cita presenta un conflicto, conserva la versión remota y compara la fecha y la hora mostradas. No fuerces un envío. Si necesitas cambiar una cita importante, compruébala primero directamente en Calendar. No reutilices la misma carpeta de datos en varios dispositivos.

## Qué aportan otros productos

| Referencia consultada | Idea útil | Decisión para AV |
|---|---|---|
| [Todoist](https://www.todoist.com/es/help/todoist/features/set-a-task-duration-L1kYkZv8d) | Estimar la duración de la tarea | El piloto admite 15, 30, 45, 60 y 90 minutos |
| [Amazing Marvin](https://help.amazingmarvin.com/amazing-marvin/filtering-lists) | Filtrar por energía y otras propiedades | El piloto incluye un filtro para días de poca energía |
| [Sunsama](https://help.sunsama.com/docs/getting-started/basics/daily-planning-the-basics/) | Comparar el plan con el tiempo disponible | El piloto suma minutos pendientes. Próximo paso, descontar citas y descansos en el total diario |
| [Sunsama, tiempos](https://help.sunsama.com/docs/usage-guides/tasks/planned-and-actual-times/) | Distinguir estimación y tiempo real | Probar un temporizador opcional, con historial privado y correcciones manuales |
| [Reclaim](https://help.reclaim.ai/en/articles/11325700-habits-vs-tasks-vs-focus-time-when-to-use-each-in-reclaim) | Separar hábitos flexibles y compromisos fijos | Proponer dos huecos para una rutina, siempre con confirmación antes de mover citas |

## Qué revisar antes de usarlo con cuentas importantes

1. Ampliar la protección de [cambios simultáneos de Google](https://developers.google.com/workspace/calendar/api/guides/version-resources) con una pantalla de resolución, reintentos sin duplicados y pruebas con dos cuentas de ensayo. La versión actual detecta el conflicto y detiene la escritura que Google rechaza.
2. Unificar todos los cambios con permiso explícito, incluidos botones locales y acciones por lotes. La cuenta de 3 y 20 se comprueba en las acciones de herramientas por turno. El correo genera propuestas para aceptar y los recuerdos requieren confirmación.
3. Completar el historial de todas las vías de aplazamiento. Medir primero durante 14 días. Añadir aprendizaje explicable solo con datos suficientes y permitir borrar cada preferencia.
4. El cifrado recuperable ya existe: consulta [Cifrado](CIFRADO.md). Falta comprobar en dos equipos reales la restauración tras perder uno.
5. Validar en macOS, probar instalación limpia y actualización y valorar firma de distribución. El segundo plano ya existe: consulta «AV siempre atenta» en el [README](../README.md).

El paquete de prueba no incorpora certificados comerciales. No desactives protecciones del sistema para instalarlo.
