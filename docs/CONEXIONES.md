# Conectar Gmail en AV

## Primer acceso

En Windows marca **Configurar Gmail al abrir AV después de instalar** y deja activada la opción de abrir AV al terminar. También puedes pulsar **Conectar Gmail** en la primera pantalla de Don Sol. Si ya tenías una agenda, entra en **Ajustes → Conexiones**. Puedes seguir utilizando AV sin conectar ninguna cuenta.

La autorización se realiza en el navegador de Google. AV no pide tu contraseña de Gmail. El conector de Google de otra aplicación no da permiso a AV.

## Preparar el cliente de Google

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
- **IA y correo** se gestiona por separado en **Ajustes → Secretario**. Es una opción global para todas las cuentas, incluidas las nuevas. Las tareas y resúmenes guardados pueden formar parte del contexto de la agenda. Desconectar una cuenta no borra el historial local.
- **Otros conectores y API** abre las opciones de Claude, ChatGPT, claves de Anthropic y OpenAI, y Ollama. Las API de pago son opcionales. No se admiten direcciones de API arbitrarias.

## Privacidad y pruebas

El flujo para [aplicaciones de escritorio](https://developers.google.com/identity/protocols/oauth2/native-app) utiliza el navegador, PKCE y una dirección local temporal. Las credenciales se guardan mediante el almacén del sistema, por separado de la agenda. Las copias de la agenda contienen datos locales sin cifrar. Revisa [las conexiones de tu cuenta de Google](https://myaccount.google.com/connections) si la revocación no se confirma.

Con las dependencias instaladas, ejecuta `node test/gmail.js` o pasa la ruta del ejecutable como argumento. Se simulan las respuestas de Google en un perfil temporal. La prueba incluye permisos parciales, cancelación, dos buzones con el mismo identificador de mensaje, conexión de Calendar posterior, cambio de cuenta equivocado, desconexión y reapertura. Para la prueba completa usa `npm test`.
