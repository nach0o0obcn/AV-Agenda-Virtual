# Agenda 2027

Panel personal para Mac y Windows, en español: vision board, objetivos del día, la semana y el mes, agenda, Google Calendar y Gmail, carta natal, y Volta, un robot que hace de secretario con iniciativa propia.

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

## Tus datos

Las metas, tareas y fotos se guardan solo en tu ordenador y no están en este repositorio. No se copian de un ordenador a otro. Las claves de IA y los permisos de Google se guardan cifrados por el sistema: hay que conectarlos en cada ordenador.

Para llevar tus metas, tareas y fotos a otro Mac, cierra la app en los dos y copia `agenda.json` y la carpeta `fotos`. Están en la carpeta que se abre desde Finder con **Ir → Ir a la carpeta** y `~/Library/Application Support/Agenda 2027`. En Windows es `%APPDATA%\Agenda 2027`.

## La IA de Volta

Volta piensa con tu cuenta de Claude, sin clave API: usa el programa oficial Claude Code instalado en tu ordenador. En **Ajustes → IA** hay un botón que lo instala, si falta, y abre el inicio de sesión. Gasta del límite de tu plan. ChatGPT se conecta igual, con Codex. También sirven una clave API o una IA local gratis con Ollama.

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
