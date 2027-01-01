# Conectar tus correos en AV

Entra en **Ajustes → Conexiones**, escribe tu dirección en **Añadir un correo** y pulsa **Continuar**. AV reconoce de quién es y te enseña solo sus pasos. En todos los casos AV lee y nunca envía, mueve ni borra mensajes, ni los marca como leídos.

| Tu correo | Qué necesitas |
|---|---|
| Gmail o Google Workspace | El archivo de cliente de Google, una sola vez. Está explicado más abajo |
| Outlook, Hotmail, Live o Microsoft 365 | Registrar AV en Microsoft, una sola vez |
| iCloud | Una [contraseña específica para apps](https://support.apple.com/es-es/102654) de Apple, que pide tener la autenticación de doble factor |
| Yahoo o AOL | Una [contraseña de aplicación](https://help.yahoo.com/kb/SLN15241.html). Yahoo no la ofrece en todas las cuentas |
| Tu propio dominio | El servidor IMAP, que AV intenta encontrar, y la contraseña del buzón |
| Proton o Tuta | No se pueden conectar: cifran los mensajes y AV no puede leerlos |

## Outlook y Microsoft 365

Microsoft [ya no deja usar la contraseña](https://support.microsoft.com/en-us/office/f4202ebf-89c6-4a8a-bec3-3d60cf7deaef) en otros programas. Hay que [registrar AV](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) una vez, y sirve para todas tus cuentas de Microsoft:

1. Necesitas una cuenta de [Azure](https://azure.microsoft.com/free/). Es gratis, pero puede pedirte una tarjeta para comprobar quién eres.
2. En [Microsoft Entra](https://entra.microsoft.com) abre **Registros de aplicaciones → Nuevo registro**. Llámala AV y elige cuentas de cualquier organización y cuentas personales de Microsoft.
3. En **URI de redirección** elige **Cliente público o nativo (móvil y escritorio)** y escribe `http://localhost`.
4. Copia el **Id. de aplicación (cliente)** y pégalo en AV. No hace falta crear ningún secreto.
5. Pulsa **Entrar con Microsoft**. AV solo pide `Mail.Read`, el permiso de lectura.

Si no quieres registrar nada, [activa el reenvío](https://support.microsoft.com/en-us/outlook/mail/turn-automatic-forwarding-on-or-off-in-outlook) de Outlook.com hacia otro correo que ya tengas conectado.

Códigos que puede enseñar Microsoft: **AADSTS50011**, la dirección no es `http://localhost`. **AADSTS7000218**, la dirección se añadió como web y no como cliente público. **AADSTS700016**, el identificador está mal copiado. **AADSTS65001** o **AADSTS90094**, el administrador de tu empresa tiene que dar permiso.

## iCloud, Yahoo, AOL y dominio propio

- AV comprueba la contraseña con el servidor antes de guardarla. Si no entra, no guarda nada.
- La contraseña se guarda con el cifrado del sistema, separada de la agenda y de las copias, y no vuelve a la pantalla. Solo se envía al servidor de ese correo, por conexión cifrada.
- Una contraseña de aplicación permite más que leer. AV solo usa órdenes de lectura, y puedes anularla cuando quieras en la web de tu proveedor.
- **Desconectar** borra la contraseña de AV. Para cerrar del todo el acceso, anúlala también en la web de tu proveedor.

## «No he enviado tu contraseña»

AV comprueba que el servidor es quien dice ser antes de enviarle nada. Algunos antivirus se ponen en medio del correo y firman las conexiones con un certificado propio. Si ese certificado no es de confianza para Windows, AV se detiene.

Actualiza el antivirus o reinstálalo, como indica la [ayuda de AVG](https://support.avg.com/SupportArticleView?l=en&urlName=troubleshoot-invalid-avg-antivirus-email-certificate), y vuelve a probar. Las cuentas de Google y de Microsoft no se ven afectadas, porque van por la web.

## Gmail

En Windows marca **Configurar Gmail al abrir AV después de instalar** y deja activada la opción de abrir AV al terminar. También puedes pulsar **Conectar mis correos** en la primera pantalla de Don Sol. Si ya tenías una agenda, entra en **Ajustes → Conexiones**. Puedes seguir utilizando AV sin conectar ninguna cuenta.

La autorización se realiza en el navegador de Google. AV no pide tu contraseña de Gmail. El conector de Google de otra aplicación no da permiso a AV.

### Preparar el cliente de Google

Solo se necesita un archivo de cliente OAuth para las distintas cuentas de este equipo. Si ya está configurado, pasa a la siguiente sección.

1. Abre [Google Cloud](https://console.cloud.google.com/projectcreate) y selecciona un proyecto propio o crea uno.
2. Activa [Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com) y, si quieres incluir Calendar, [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com).
3. Configura la aplicación y su audiencia en [Google Auth Platform](https://console.cloud.google.com/auth/overview). Si se encuentra en pruebas, añade las cuentas admitidas en [Usuarios de prueba](https://console.cloud.google.com/auth/audience).
4. En [Clientes](https://console.cloud.google.com/auth/clients) crea un cliente OAuth de tipo **Aplicación de escritorio** y descarga el JSON. En AV pulsa **Elegir JSON de Google**. Guárdalo fuera del repositorio y no lo envíes por chat.
5. Pulsa **Conectar Gmail**, elige una cuenta en Google y revisa los permisos. Vuelve a AV y pulsa **Probar**. Añade las demás con **Añadir otra cuenta de Gmail**.

Si Google rechaza la autorización, comprueba el proyecto y la cuenta de prueba. En una organización el administrador puede restringir el acceso. El botón **Reconectar** permite renovar el acceso de la misma cuenta. Para sustituir un proyecto por otro, desconecta las cuentas anteriores.

## Qué puede hacer cada conexión

- **Gmail** usa [gmail.readonly](https://developers.google.com/workspace/gmail/api/auth/scopes). AV consulta mensajes recientes para sugerir tareas. Al probar Gmail solo comprueba el perfil.
- **Calendar** se elige por cuenta. El permiso [calendar.events](https://developers.google.com/workspace/calendar/api/auth) admite lectura y edición. AV trabaja con el calendario principal. El botón Probar realiza una consulta sin cambiar citas. Puedes añadir Calendar después. Para volver a solo correo, desconecta esa cuenta, revisa los permisos en Google y vuelve a conectarla sin Calendar.
- **IA y correo** se gestiona por separado en **Ajustes → Volta → Secretario**. Es una opción global para todas las cuentas, incluidas las nuevas. Las tareas y resúmenes guardados pueden formar parte del contexto de la agenda. Desconectar una cuenta no borra el historial local.
- **Otros conectores y API** abre las opciones de Claude, ChatGPT, claves de Anthropic y OpenAI, y Ollama. Las API de pago son opcionales. No se admiten direcciones de API arbitrarias.

## Claude Code y ChatGPT

AV usa los programas oficiales que instales tú: [Claude Code](https://code.claude.com/docs/en/setup), de Anthropic, y Codex, de ChatGPT. En **Ajustes → Volta → IA**, **Abrir Claude Code** abre el programa en su propia ventana. Entra como prefieras, con tu plan, con una clave o con tu empresa; si ya estaba abierto sin sesión, escribe `/login`. AV no ve tu contraseña y se conecta sola al terminar.

Si Claude Code está usando una clave que se paga por uso, AV te lo dice y espera a que pulses **Usar mi cuenta**. Las claves configuradas solo en los archivos de ajustes de Claude Code no funcionan en AV.

## Cuándo cambia AV de IA

Con Claude y ChatGPT conectados, **Ajustes → Volta → IA** permite seguir con la otra cuando la elegida no está disponible. AV lo pregunta una vez y no cambia hasta que aceptas: la segunda IA recibe lo mismo que la primera, también los correos si lo has permitido en Secretario.

- **Cambia** si la IA llega a su límite, se cierra la sesión, el servicio falla, tarda demasiado o no hay conexión con ella. Volta lo dice en la conversación y firma la respuesta con la IA que contesta.
- **No cambia** si la IA se niega a algo, si responde de forma extraña o si pulsas **Parar**.
- **No repite cambios.** Si la primera ya había tocado la agenda, AV se para y ofrece **Seguir con** la otra, que recibe la lista de lo que ya está hecho.
- **Vuelve sola** a la elegida. Si el programa dice a qué hora se recupera, espera hasta entonces; si no, prueba en unos minutos. **Probar otra vez** la intenta en ese momento.
- **Las claves de pago** solo se usan como relevo si marcas su propia casilla. Con la IA local elegida no hay relevo, para que nada salga del ordenador.
- La segunda IA recibe las últimas frases de la conversación para no empezar de cero. Ese resumen no se guarda al cerrar AV.

## Privacidad y pruebas

El flujo para [aplicaciones de escritorio](https://developers.google.com/identity/protocols/oauth2/native-app) utiliza el navegador, PKCE y una dirección local temporal. Las credenciales se guardan mediante el almacén del sistema, por separado de la agenda. Las copias de la agenda contienen datos locales sin cifrar. Revisa [las conexiones de tu cuenta de Google](https://myaccount.google.com/connections) si la revocación no se confirma.

Con las dependencias instaladas, ejecuta `node test/gmail.js` o pasa la ruta del ejecutable como argumento. Se simulan las respuestas de Google en un perfil temporal. La prueba incluye permisos parciales, cancelación, dos buzones con el mismo identificador de mensaje, conexión de Calendar posterior, cambio de cuenta equivocado, desconexión y reapertura. Para la prueba completa usa `npm test`.

`node test/relevo.js` prueba el cambio entre Claude y ChatGPT con programas falsos que imitan sus mensajes de límite, sesión cerrada y avería. No usa cuentas reales.

`node test/correo.js` prueba los demás correos con servidores falsos: iCloud, Yahoo, dominio propio y Microsoft. Comprueba que solo se dan órdenes de lectura, que la contraseña no se envía a un servidor dudoso y que una cuenta con problemas no tapa a las demás. No usa cuentas reales.
