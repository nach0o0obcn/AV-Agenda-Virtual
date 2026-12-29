# Agenda 2027

Panel personal para Mac y Windows, en español: vision board, metas del año repartidas en objetivos de mes, semana y día, agenda, Google Calendar y Gmail, carta natal, y Volta, un robot que hace de secretario con iniciativa propia.

## Instalar en un Mac

1. En este repositorio, abre **Releases** (columna derecha) y entra en la última versión.
2. Descarga tu archivo. Míralo en el menú Apple → Acerca de este Mac:
   - Chip Apple (M1 o posterior): `Agenda-2027-Mac-arm64.dmg`
   - Procesador Intel: `Agenda-2027-Mac-x64.dmg`
3. Abre el `.dmg` y arrastra **Agenda 2027** a **Aplicaciones**.
4. Ábrela. El Mac avisará de que no puede verificarla, porque no está registrada en Apple. Cierra el aviso sin moverla a la papelera.
5. Ve a **Ajustes del Sistema → Privacidad y seguridad**, baja hasta el final y pulsa **Abrir igualmente**. Solo hace falta una vez.

Necesita macOS 13 o posterior.

## Instalar en Windows

Descarga `Agenda-2027-Instalador.exe` desde **Releases** y ábrelo. Si aparece el aviso de editor desconocido, pulsa **Más información → Ejecutar de todas formas**.

## El programa está aquí; lo personal, en tu ordenador

Este repositorio es la base: guarda el programa y sus instaladores. Tu vision board, metas, tareas, fotos, tema y colores se cambian dentro de la app instalada y se guardan solo en tu ordenador. Nada de eso se sube aquí.

- **Actualizar:** la app mira una vez al día si hay versión nueva en este repositorio y te lo dice. Descárgala e instálala encima; tus datos se conservan. Solo consulta el número de versión.
- **Copias:** la app guarda una al día (las últimas 14) y otra antes de rehacer las preguntas. Están en **Ajustes → Mis datos**.
- **Llevarlo a otro ordenador:** en **Ajustes → Mis datos**, pulsa **Guardar todo en un archivo** y ábrelo en el otro con **Abrir un archivo guardado**. Las cuentas y claves no van en ese archivo; se conectan de nuevo.

Tus respuestas de la entrevista se guardan en tu ordenador y se envían a la IA que hayas conectado, para que Volta te guíe. Se ven y se borran en **Ajustes**, en el apartado del secretario.

Las claves de IA y los permisos de Google se guardan cifrados por el sistema.

## Los primeros minutos

Al abrirla por primera vez, la app te guía en este orden:

1. **Tu estilo:** tema, colores y foto de fondo.
2. **Sobre ti:** nombre, carta natal opcional, cómo eres y qué IA usar.
3. **Tu vision board:** una entrevista de preguntas abiertas, como la que harían varios especialistas. La IA sigue con otras a tu medida, propone las metas y elige fotos reales de internet. Puedes corregirlo todo. Sin IA conectada, eliges las áreas de una lista.
4. **Agenda y correo:** Google Calendar, Gmail y tu horario.
5. **Tu año:** cada meta recibe un objetivo cada mes, que puedes editar.

Todo se puede saltar y cambiar después. El plan está en **Mis objetivos → Año**. Al empezar cada mes, Volta te dice cómo fue el anterior y qué toca.

## Aspecto

En **Ajustes → Aspecto** hay ocho temas. **Órbita** (oscuro) y **Cristal** (claro) son los futuristas: esfera del día con tus citas, carga de la semana, anillos de progreso y un Volta nuevo. El iPhone usa el mismo tema que el ordenador.

## Actualizar

Cuando hay una versión nueva, Volta avisa. Pulsa **Actualizar ahora**: hace una copia de tus datos, descarga la versión, comprueba que es la publicada, la instala y se vuelve a abrir. También está en Ajustes, Mis datos. En Mac, la aplicación tiene que estar en la carpeta Aplicaciones.

## Centro de mando

El botón **Centro de mando** reúne a tu equipo. Volta lo dirige y tú hablas solo con Volta.

- **Secretario:** agenda, correo y lo que se quedó atrás.
- **Agente de metas:** dice cómo va cada meta y por qué, pregunta por las que se paran (como mucho una vez al día) y busca un paso más pequeño o un hueco libre.

- **Asesor de finanzas:** apunta tus gastos, vigila los límites que pongas y calcula cuánto apartar para cada meta de ahorro.

El estado de cada meta y las preguntas los calcula la app, sin gastar de tu cuenta de IA. Lo que hagas desde ahí se puede deshacer, y también está en el iPhone.

## Mis finanzas

Se abre desde el centro de mando.

- **Hablando:** escribe a Volta «he gastado 12,50 en café», también desde el iPhone. Lo entiende la app, sin enviarlo a la IA.
- **Con el archivo de tu banco:** descarga los movimientos en Excel (`.xlsx`), CSV, Norma 43 u OFX y pulsa «Cargar archivo del banco». Se enseña antes de guardar, y lo que ya estaba no se repite.

No hay conexión con el banco ni se piden claves. Todo queda en tu ordenador. La IA solo ve totales por categoría, y eso se puede apagar. No mueve dinero, no recomienda inversiones y no sustituye a un profesional.

## Hablar con Volta desde el iPhone

El iPhone es una ventana a la app del ordenador: Volta piensa allí, con tu cuenta, y tus datos no salen a ninguna web. El ordenador tiene que estar encendido, sin suspender y con la app abierta.

1. Instala [Tailscale](https://tailscale.com/download) en el ordenador y en el iPhone, y entra con la misma cuenta en los dos.
2. En la app, abre **Ajustes → iPhone**, permite la conexión y pulsa **Enseñar el código**. Si Windows pregunta, permite el acceso a la red.
3. Apunta con la cámara del iPhone y pulsa **Conectar este iPhone**.
4. En Safari, pulsa **Compartir → Añadir a pantalla de inicio**.

Está apagado hasta que lo actives. Solo escucha en tu red privada de Tailscale, el código sirve una vez y puedes quitar un teléfono cuando quieras. La dirección que abre el iPhone es su llave: no la compartas.

## La IA de Volta: Claude o ChatGPT

En **Ajustes → IA** eliges con quién piensa Volta. Las dos opciones usan tu propia cuenta, sin clave API, y gastan del límite de tu plan:

- **Claude**, con el programa oficial Claude Code.
- **ChatGPT**, con el programa oficial Codex.

Las dos pueden mirar y cambiar tu agenda. Con **Los dos**, actúa Claude y ChatGPT da una segunda opinión. También sirven una clave API o una IA local gratis con Ollama.

Volta toma la iniciativa por la mañana (hasta tres cambios), al cerrar el día y en la revisión semanal. Todo lo que cambia queda en **Lo que ha hecho Volta**, con un botón para deshacerlo.

La app está pensada para uso propio. Antes de repartirla a otras personas, revisa las [normas de Anthropic](https://code.claude.com/docs/en/legal-and-compliance) sobre el uso de cuentas de Claude en productos de terceros.

## Fotos y carta natal

Las fotos son reales y libres, de [Openverse](https://openverse.org) y [Wikimedia Commons](https://commons.wikimedia.org); la app enseña el autor y la licencia. También puedes elegir en Google Imágenes con el botón derecho; esas fotos pueden tener derechos de autor y son para tu uso personal. La carta natal se calcula en tu ordenador con [Astronomy Engine](https://github.com/cosinekitty/astronomy). Las ciudades se buscan en [Open-Meteo](https://open-meteo.com). La astrología no tiene base científica.

## Para desarrollar

```
npm ci
npm start
npm test
npm run dist:mac   # en un Mac
npm run dist       # en Windows
```

Cada cambio en `main` vuelve a construir los instaladores. Para publicar una versión nueva, sube el número de `version` en `package.json`.

Nunca subas aquí claves API ni el archivo JSON de Google.
