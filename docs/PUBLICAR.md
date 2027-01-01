# Antes de publicar AV

Repasa esta lista cada vez que vayas a publicar una versión. Lo último se comprobó el 1 de enero de 2027.

- [ ] Los teléfonos de ayuda siguen siendo correctos
- [ ] Las condiciones de Anthropic y de OpenAI no han cambiado
- [ ] Has decidido lo que solo puede decidir quien publica: [condiciones comerciales de Anthropic](#lo-que-decide-quien-publica) y licencia de AV
- [ ] Las pruebas pasan en GitHub
- [ ] El número de versión es mayor que el publicado. Si se repite, GitHub sustituye los archivos de la versión que ya existe
- [ ] [Novedades](NOVEDADES.md) cuenta lo nuevo: es el texto que acompaña a la descarga

## Teléfonos de ayuda

Cuando alguien escribe a Don Sol que piensa en hacerse daño, AV deja la astrología y enseña al momento los teléfonos del país, también si la IA está conectada, tarda o falla. El país es el que tiene configurado el ordenador (Windows o macOS), no el idioma: en español hacen falta números distintos en España, México o Argentina. El país no sale del ordenador.

La tabla está en `app/ayuda.js`. Cubre 99 países. En los demás, AV pide llamar al número de emergencias del país y no da ninguno. El botón **Estoy en otro país** abre [Find A Helpline](https://findahelpline.com/), un directorio de líneas de ayuda de todo el mundo.

Cómo repasarla:

1. **Emergencias.** Compara cada número con dos fuentes, por ejemplo los [consejos de viaje del Gobierno británico](https://www.gov.uk/foreign-travel-advice) y la [lista de Wikipedia](https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers).
2. **Línea de ayuda.** Búscala en la web del propio servicio y en [Find A Helpline](https://findahelpline.com/), que dice cuándo la comprobó. Mira también el horario.
3. Si dos fuentes no coinciden, quita el número. Uno equivocado es peor que ninguno.
4. Cambia la fecha del comentario de `app/ayuda.js` y la de esta página, y ejecuta `node test/maestro.js`.

Números que conviene mirar primero:

| País | Qué pasa |
|---|---|
| Italia | El 02 2327 2327 atiende las 24 horas desde septiembre de 2026 |
| Portugal | El 1411 es nuevo |
| Ecuador, Costa Rica, Honduras, Luxemburgo, Dinamarca, Bulgaria, Croacia, Bangladés y Vietnam | La línea tiene horario, y AV lo enseña |
| Turquía, República Dominicana, Paraguay, Bolivia, Venezuela, El Salvador, Nicaragua, Cuba y 23 más | Solo emergencias: falta una línea de ayuda confirmada. En `app/ayuda.js` tienen un solo número |
| Marruecos, Argelia, Mozambique y Surinam | Fuera de la tabla: las fuentes no coinciden |

Las frases que AV reconoce como peligro están en `app/ordenes.js` (`peligro`), una lista por idioma. No las reconoce todas, y no sustituyen a nadie: con IA, además, la propia IA tiene orden de orientar hacia esos teléfonos. Las traducciones no las ha revisado una persona nativa.

## Condiciones de Anthropic

Esto es un resumen de lo que dice su página de [condiciones de Claude Code](https://code.claude.com/docs/en/legal-and-compliance), no un consejo legal. Ante la duda, pregunta a [Anthropic](https://www.anthropic.com/contact-sales).

| Qué piden | Qué hace AV |
|---|---|
| Usar el programa sin modificar | Ejecuta el Claude Code que la persona ya tiene. AV no lo incluye ni lo instala: enlaza a su [guía de instalación](https://code.claude.com/docs/en/setup) |
| No quitar ni limitar ninguna forma de entrar | **Abrir Claude Code** abre el programa tal cual, y ahí se elige: plan, clave o empresa. AV respeta las variables de acceso de Anthropic, Bedrock, Vertex y Foundry |
| No ofrecer la entrada de Claude.ai dentro de otra aplicación | La entrada ocurre en el programa de Anthropic. AV no tiene formulario, no ve la contraseña y no guarda la sesión |
| No pagar, revender ni hacer de intermediario | Cada persona usa su plan o su clave. AV no tiene servidor ni cobra por la IA |
| Nombrar a Claude solo con texto, sin logotipos ni dar a entender un respaldo | AV escribe «Claude Code» sin logotipos y dice que no es un producto de Anthropic |

Si Claude Code está usando una clave que se paga por uso, AV lo avisa y no la usa hasta que la persona lo acepta.

Un límite conocido: AV abre Claude Code sin leer sus archivos de ajustes, para que los programas añadidos por otras herramientas no toquen la agenda. Por eso no funcionan las claves configuradas solo en `settings.json` (`apiKeyHelper` o `env`). Hay que entrar con la cuenta o usar una variable del sistema.

## Condiciones de OpenAI

AV usa el programa Codex que la persona ha instalado, con su propia sesión. OpenAI explica su uso con un plan de ChatGPT en [su ayuda](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan). Para aplicaciones de código abierto hay además un [registro propio](https://developers.openai.com/siwc/token-sharing-open-source), que AV no utiliza.

## Lo que decide quien publica

- **Condiciones comerciales de Anthropic.** Anthropic pide que quien publica un producto que ejecuta Claude Code acepte sus [condiciones comerciales](https://www.anthropic.com/legal/commercial-terms). Léelas y acéptalas tú, o pregunta antes a Anthropic si AV encaja.
- **Licencia de AV.** El repositorio es público, pero no tiene archivo de licencia. Así, otras personas pueden verlo pero no tienen permiso para reutilizarlo. Si quieres que sea de código abierto, hay que elegir una licencia.
