# Conectar tus correos en AV

Entra en **Ajustes → Conexiones**, escribe tu dirección en **Añadir un correo** y pulsa **Continuar**. AV reconoce de quién es y te enseña solo sus pasos. En todos los casos AV lee y nunca envía, mueve ni borra mensajes, ni los marca como leídos.

| Tu correo | Qué necesitas |
|---|---|
| Gmail o Google Workspace | Un archivo de permiso de Google para cada cuenta. Es gratis y está [explicado más abajo](#gmail) |
| Outlook, Hotmail, Live o Microsoft 365 | Registrar AV en Microsoft, una sola vez |
| iCloud | Una [contraseña específica para apps](https://support.apple.com/es-es/102654) de Apple, que pide tener la autenticación de doble factor |
| Yahoo o AOL | Una [contraseña de aplicación](https://help.yahoo.com/kb/SLN15241.html). Yahoo no la ofrece en todas las cuentas |
| Tu propio dominio | El servidor IMAP, que AV intenta encontrar, y la contraseña del buzón |
| Proton o Tuta | No se pueden conectar: cifran los mensajes y AV no puede leerlos |

Junto a cada dirección AV enseña si puede leerla:

- **Falta conectar**: has escrito la dirección, pero AV aún no puede leerla. Termina los pasos de su tarjeta.
- **Conectado**: AV puede leerla.
- **Sin acceso**: estaba conectada y el proveedor ya no deja entrar. Pulsa **Reconectar** o **Cambiar contraseña**. Si no funciona, desconéctala y vuelve a añadirla. Tus tareas no se pierden.

El resultado de cada botón sale en la tarjeta de ese correo. Si la red se corta un momento, AV vuelve a intentar la lectura una vez; un cambio en Google Calendar no lo repite nunca, para no crear la cita dos veces.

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

### Preparar el archivo de Google

Google pide un archivo de permiso para que un programa lea Gmail. Se crea en su [modo personal](https://support.google.com/cloud/answer/15544987#personal-mode-onboarding): es gratis, no hay que publicar ni verificar nada y el permiso no caduca a los siete días. Ese archivo solo sirve para la cuenta que lo crea, así que cada Gmail necesita el suyo. AV guarda el de cada cuenta.

1. Escribe tu dirección en **Añadir un correo**, pulsa **Continuar** y después **Abrir la página de Google**.
2. Elige en Google esa misma cuenta. Puede pedirte antes que actives la [verificación en dos pasos](https://docs.cloud.google.com/docs/authentication/mfa-requirement). Si nunca ha usado Google Cloud, sale una bienvenida: comprueba tu país, lee sus condiciones, márcalas si estás de acuerdo y baja hasta **Aceptar y continuar**. No hace falta **Comenzar gratis**, que pide una tarjeta.
3. Deja marcados **Crear un proyecto nuevo** y **App de escritorio**. Lee la política de datos de Google, acéptala si estás de acuerdo y pulsa **Continuar**.
4. Pulsa **Descargar JSON** antes de cerrar la ventana. Google [no lo vuelve a ofrecer](https://support.google.com/cloud/answer/15549257). Si lo pierdes, repite los pasos.
5. En AV pulsa **Elegir el archivo**, marca el calendario si lo quieres y pulsa **Conectar Gmail**. Elige la misma cuenta y acepta el permiso.
6. Cuando la dirección diga **Conectado**, borra el archivo de tus descargas: AV ya lo tiene guardado y cifrado. No lo envíes por chat ni lo subas a ningún repositorio.

El proyecto que crea Google es tuyo. La página activa en él las API de Google Workspace, pero AV solo pide leer Gmail y, si lo marcas, tu calendario.

### Otra forma: un archivo para varias cuentas

Con un proyecto **externo** un mismo archivo sirve para varios Gmail. A cambio, mientras la aplicación esté en pruebas, Google [corta el permiso cada siete días](https://developers.google.com/identity/protocols/oauth2#expiration) y hay que pulsar **Reconectar**.

1. [Crea un proyecto](https://console.cloud.google.com/projectcreate) en Google Cloud o usa uno tuyo.
2. Activa [Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com) y, si quieres incluir el calendario, [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com).
3. Configura [Google Auth Platform](https://console.cloud.google.com/auth/overview) con el tipo **Externo**. En [Público](https://console.cloud.google.com/auth/audience) añade tus direcciones en **Usuarios de prueba** y comprueba que aparecen en la lista después de guardar.
4. En [Clientes](https://console.cloud.google.com/auth/clients) crea un cliente de tipo **App de escritorio** y descarga el JSON en ese momento.
5. En AV escribe tu dirección, pulsa **Elegir el archivo** y después **Conectar Gmail**. Con las demás cuentas pulsa **Usar el archivo que ya tengo**.

Para quitar el límite de los siete días hay que publicar la aplicación, y Google exige una página web y una [política de privacidad](https://support.google.com/cloud/answer/15549049) públicas. Un proyecto externo no se puede pasar al modo personal.

### Si Google no te deja entrar

- **`client_user_mismatch`**: el archivo es de otra cuenta. Prepara uno con la cuenta que quieres conectar.
- **La aplicación está en pruebas**: falta tu dirección en **Usuarios de prueba**.
- **AV dice que la API de Gmail no está activada**: actívala en tu proyecto. Los cambios en Google pueden tardar desde cinco minutos hasta unas horas.
- **Cuenta de empresa o de estudios**: el administrador de Google Workspace puede tener que permitir el acceso.

Google también corta el permiso si cambias la contraseña de tu cuenta o lo quitas en [tus conexiones](https://myaccount.google.com/connections). Pulsa **Reconectar** y AV usará el archivo que ya guarda. Para cambiar el archivo de una cuenta, desconéctala y añádela otra vez.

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

Con las dependencias instaladas, ejecuta `node test/gmail.js` o pasa la ruta del ejecutable como argumento. Se simulan las respuestas de Google en un perfil temporal. La prueba incluye permisos parciales, cancelación, dos buzones con el mismo identificador de mensaje, conexión de Calendar posterior, cambio de cuenta equivocado, un archivo distinto por cuenta, permiso cortado, cortes de red, desconexión y reapertura, y mira que cada aviso salga a la vista en su tarjeta. Para la prueba completa usa `npm test`.

`node test/relevo.js` prueba el cambio entre Claude y ChatGPT con programas falsos que imitan sus mensajes de límite, sesión cerrada y avería. No usa cuentas reales.

`node test/correo.js` prueba los demás correos con servidores falsos: iCloud, Yahoo, dominio propio y Microsoft. Comprueba que solo se dan órdenes de lectura, que la contraseña no se envía a un servidor dudoso y que una cuenta con problemas no tapa a las demás. No usa cuentas reales.
