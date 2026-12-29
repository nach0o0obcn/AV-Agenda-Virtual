# AV · Pruebas para Claude Code

Revisión del 27 de diciembre de 2026 sobre [Agenda 2027, versión 4.0.0](https://github.com/nach0o0obcn/AV-Agenda-Virtual/tree/00e8b2936b9848cbf359b9bac6c6b2f6e3644a87).

## Alcance

Ejecuté fragmentos de las funciones originales de app/app.js, app/bot.js y app/plan.js en memoria. Usé datos ficticios y sustituí la interfaz, el almacenamiento, la IA y Google por funciones de prueba. Estos resultados describen la lógica aislada. Quedan pendientes el ciclo completo en Electron, las cuentas reales y las seis pruebas de npm test. No se usaron correos, credenciales ni citas personales.

## Casos reproducidos

| Caso | Preparación y acción | Resultado en 4.0.0 | Criterio para la próxima versión |
|---|---|---|---|
| 1. Mañana desactivada | Partir de fresh(). Poner S.me.mom.m=false, S.sec.hour='00:00', S.sec.read=true y una cuenta ficticia. Simular api.mails con cinco mensajes nuevos y api.brief con una tarea diferente por mensaje. Llamar a secretary(false). | El valor inicial de auto es todo. Se enviaron cinco mensajes a la IA simulada, se crearon cinco tareas y cinco entradas en el registro. El contador de acciones seguía en cero. | Con el resumen automático apagado debe haber cero llamadas automáticas a la IA para ese resumen. Con el resumen encendido debe haber solo propuestas de correo. Ninguna tarea hasta aceptar. |
| 2. Controles de la prueba anterior | Repetir en perfiles limpios cambiando solo auto a medio y después solo read a false. | En medio, la IA simulada recibió cinco mensajes y se crearon cero tareas. Con read=false recibió cero mensajes y se crearon cero tareas, aunque se invocó el resumen. | Separar permisos para consultar Gmail, enviar contenido a IA, preparar resumen y tomar iniciativa. Cada control debe hacer lo que anuncia. |
| 3. Deshacer después de sincronizar | Tarea local y vínculo t.g a las 10. Usar act('cambiar_tarea', ...) para moverla a las 11, esperar pushLinks() y ejecutar undoEntry sobre el registro. | Deshacer rechazó el cambio porque el propio envío actualizó los metadatos de t.g. | Si nadie editó la cita, volver a las 10 en ambos lados. Si hay una edición posterior, mostrarla antes de cambiar nada. |
| 4. Cambios simultáneos | En el caso 3, fijar la copia remota simulada a las 16 antes del envío local. El receptor simulado acepta escrituras sin condición como hace el cliente actual. | El envío pidió las 11 y sustituyó las 16 sin comprobar la versión remota. | Guardar la versión de Google y usar If-Match para actualizar o eliminar. Si Google responde 412, volver a leer y presentar ambas versiones. Incluir Deshacer. |
| 5. Dos cuentas | Simular dos citas con id uno, primero A y luego B. Llamar a cambiar_cita indicando B. Registrar la cuenta recibida por saveEvent, sin escribir en Google. | Se eligió A. La herramienta de lib/tools.js tampoco declara cuenta para cambiar_cita. | Identificar por cuenta, calendario e id. Si falta información y hay duda, preguntar. Comprobar edición manual y por Volta. |
| 6. Recuerdos | Ejecutar act('recordar', ...) con auto=poco, count=20 y una confirmación simulada que fallaría si se solicitase. | Guardó el recuerdo sin preguntar y el contador quedó en 20. | Pedir permiso para recordar, contar la escritura y respetar el máximo. Probar también el límite de tres y la cancelación. |
| 7. Cambio de año | Usar una meta de tipo meses, unidad veces, con 12 ceros. Completar con setDone una tarea vinculada en enero de 2026, 2027 y 2028. | Solo se acumuló una unidad en el enero común. La condición YEAR acepta 2027. | Un registro por año y mes. Conservar los valores originales de 2027 sin reinterpretarlos como del año de instalación. |
| 8. Títulos idénticos | Añadir al día dos objetivos independientes llamados Llamar. Completar con setDone una única tarea sin meta llamada Llamar. | Ambos objetivos quedaron marcados. | Actualizar solo el vínculo explícito. Ante una coincidencia ambigua de datos antiguos, pedir que se elija. |
| 9. Aplazar entre semanas | El domingo 10/01/2027 usar una sola tarea pendiente. Consultar weekStats, pasar la fecha al lunes y subir apl a 1 como hace closeDay. Repetir la consulta de la semana original. | El total pasó de 1 a 0. | Conservar el compromiso inicial como aplazado, distinguirlo de lo que se completó después y evitar contar la misma tarea dos veces como logro. |

## Casos adicionales que conviene automatizar

- En app/plan.js comprobar que aceptar dos veces la misma revisión y reformular el texto de un paso ya agendado mantienen una sola tarea y su identidad. Probar dos pasos con palabras iguales en metas diferentes.
- En app/bot.js probar que Parar cancela trabajo pendiente incluso si hay dos acciones en cola y una esperando permiso. Indicar qué llegó a Google antes de la cancelación.
- En lib/google.js simular una creación aceptada cuya respuesta se pierde. Reintentar y verificar que existe una sola cita. Probar cuentas sin conexión, cambio de hora de verano, citas de día completo y ediciones desde el móvil.
- En main.js y lib/copias.js simular disco lleno, fallo de escritura, 48 horas de uso continuo, foto ausente, copia inválida y recuperación en perfil limpio. Suspender envíos si falla el guardado local. Probar que una copia anterior sigue siendo recuperable.
- Antes de renombrar, preparar un perfil de versión 4 de prueba con foto, tema, meta, historial y un nombre de panel personalizado. Instalar la siguiente versión encima en el mismo equipo. Repetir el arranque dos veces. Verificar los datos y la lectura de conexiones de prueba. Los archivos portátiles deben excluir credenciales y requerir reconexión en otro equipo.
- Verificar instalación nueva y actualización en Windows y Mac. El flujo actual solo arranca el paquete de Mac ARM. No declarar que se ha ejecutado en Intel si solo se verificó la firma.

## Referencias de implementación

- [Acciones, límites y permisos](https://github.com/nach0o0obcn/AV-Agenda-Virtual/blob/00e8b2936b9848cbf359b9bac6c6b2f6e3644a87/app/bot.js#L135-L166)
- [Resumen y tareas del correo](https://github.com/nach0o0obcn/AV-Agenda-Virtual/blob/00e8b2936b9848cbf359b9bac6c6b2f6e3644a87/app/bot.js#L193-L216)
- [Vínculos, historial y revisión semanal](https://github.com/nach0o0obcn/AV-Agenda-Virtual/blob/00e8b2936b9848cbf359b9bac6c6b2f6e3644a87/app/plan.js)
- [Control de versiones en Google Calendar](https://developers.google.com/workspace/calendar/api/guides/version-resources)
- [Ruta de datos de Electron](https://www.electronjs.org/docs/latest/api/app#appgetpathname)
