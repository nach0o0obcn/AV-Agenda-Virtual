# AV 5.0.0-alpha.2 · Cuánto cabe en el día

## Decisión

Dar a «¿Qué hago ahora?» dos respuestas. Primero, qué tarea cabe sin pisar una cita. Segundo, cuánto trabajo queda sin hora y qué margen hay hasta el final de la jornada. Si nada cabe en este momento, AV busca la primera ventana útil de hoy. El usuario conserva la decisión de colocar las tareas.

## Comparativa

Estos testimonios sirven para formular hipótesis. No son una encuesta representativa. Revisamos documentación y código de proyectos públicos. Las pruebas de ejecución se hicieron en AV.

| Alternativa | Qué cuentan los usuarios | Qué aporta GitHub | Decisión para AV |
| --- | --- | --- | --- |
| Estimar el trabajo pendiente | En [r/todoist](https://www.reddit.com/r/todoist/comments/1x6iis4/helpful_overlooked_metric/) señalan que sumar duraciones ayuda a detectar exceso de trabajo y que las tareas sin duración distorsionan el resultado. | Super Productivity separa [tareas fijas y flexibles](https://github.com/super-productivity/super-productivity/blob/d45542b09c3627ba492a766785c5f504270e0d14/docs/wiki/4.08-Time-Estimates.md) y muestra la [carga frente al horario](https://github.com/super-productivity/super-productivity/blob/d45542b09c3627ba492a766785c5f504270e0d14/docs/wiki/4.03-Planner-View.md). | Primera prioridad. Mostrar minutos libres, trabajo sin hora y déficit mínimo. Indicar la estimación de 45 minutos cuando falta la duración. |
| Buscar huecos pequeños | En [r/todoist](https://www.reddit.com/r/todoist/comments/1y09lzi/i_love_new_duration_feature_but_without_filter_it/) se pide filtrar por duración para aprovechar ratos cortos. | [FullCalendar](https://github.com/fullcalendar/fullcalendar/blob/d61a2e1ce2cf227856ce9b1a37a4b1b60213d922/packages/headless-calendar/src/date-range.ts) representa intervalos y comprueba su intersección. | Calcular huecos continuos, con el extremo final libre. AV une reservas que se pisan y permite terminar justo cuando empieza una cita. |
| Rehacer todo el plan | En [r/ProductivityApps](https://www.reddit.com/r/ProductivityApps/comments/1xtwg1s/does_anyone_else_feel_like_productivity_apps_dont/) se comenta lo difícil que es mantener planes rígidos con imprevistos. | [Timefold](https://github.com/timefoldai/timefold-quickstarts/blob/7f947ba3fbbecf44a43c62b3bac1d9b99d7c4762/use-cases/meeting-scheduling/src/main/java/org/acme/meetingschedule/solver/MeetingSchedulingConstraintProvider.java) distingue restricciones obligatorias de preferencias en la programación de reuniones. | Aplicar primero el horario, las citas y los filtros. Después priorizar metas. Revalidar la propuesta al aceptarla. Aplazar un optimizador de la semana por su complejidad. |
| Cronometrar cada tarea | En [r/superProductivity](https://www.reddit.com/r/superProductivity/comments/1twifrh) piden asociar el temporizador a la estimación. En [r/productivity](https://www.reddit.com/r/productivity/comments/1ulp2f5) algunos usuarios describen el esfuerzo de registrar cada sesión. | Las [estimaciones de Super Productivity](https://github.com/super-productivity/super-productivity/blob/d45542b09c3627ba492a766785c5f504270e0d14/docs/wiki/4.08-Time-Estimates.md) también permiten contrastar tiempo previsto y empleado. | Dejar el cronómetro para una prueba voluntaria posterior. La mejora actual aprovecha datos que AV ya recoge. |

## Prueba comparativa local

Lunes ficticio a las 10:00, jornada hasta las 11:00 y dos tareas sin hora de 90 y 15 minutos, en ese orden. Se repitieron los mismos casos antes y después.

| Caso | Piloto anterior | Piloto actual |
| --- | --- | --- |
| Volta organiza el día sin citas | Indicó que ya no había hueco. | Propone la tarea breve a las 10:00 y deja una sin colocar. |
| Citas de 10:10 a 10:30 y de 10:20 a 10:35 | Mostró 105 minutos pendientes y sugirió cambiar el filtro. | Encuentra 10 + 25 minutos libres, un déficit mínimo de 70 y propone 10:35 a 10:50. |
| Cita de las 23:00 de ayer a las 10:30 de hoy | Sugirió empezar a las 10:00. | Propone 10:30 a 10:45. |

La prueba [test/capacidad.js](../test/capacidad.js) compara también 1.000 horarios sintéticos contra un recuento minuto a minuto y verifica el diálogo con Electron. Incluye la llegada de una cita entre propuesta y aceptación, la falta de tiempo continuo, el filtro de energía, una tarea ya hecha y el límite de jornada.

En Windows con dependencias instaladas, ejecuta `npm test`. Para probar el ejecutable construido usa `node test/capacidad.js "dist\alpha2\win-unpacked\AV - Agenda Virtual.exe"`. Se utiliza una carpeta temporal con datos ficticios.

## Cómo interpretar las cifras

- La barra colorea los tramos libres desde ahora o desde la apertura de la jornada. Cada segmento indica su horario al pasar el ratón.
- La carga incluye tareas de hoy sin hora y sin completar. Las tareas con hora reservan su tramo pendiente. Las tareas vencidas que tenían hora se revisan aparte. Las metas sin tarea todavía no cuentan como trabajo estimado.
- El déficit es un mínimo. Los minutos libres pueden estar fragmentados y el planificador reserva descansos de 15 minutos entre propuestas sucesivas dentro del mismo hueco. «¿Qué hago ahora?» busca una única tarea sin exigir ese descanso.
- Se consideran las citas disponibles en AV. Los eventos marcados como libres y los de todo el día no restan minutos. Si un evento ocupa todo tu día, añade un bloqueo con hora. Las citas de prueba son simuladas. El cálculo local no necesita IA.
- El orden de colocación es determinista. Puede haber otra combinación que coloque más tareas. AV no mueve automáticamente las que se quedan fuera.

## Siguiente validación con uso real

Durante una semana, registrar en una copia privada del diario cuándo la primera propuesta fue útil, cuándo chocó con una cita ausente y cuándo la estimación se quedó corta. Si predominan los choques, priorizar el tratamiento de días completos y calendarios incompletos. Si predominan estimaciones cortas, probar un ajuste al finalizar cada tarea. Sin telemetría añadida.
