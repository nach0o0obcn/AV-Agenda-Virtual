# Idiomas de AV

El español está escrito en el código. Los demás idiomas viven en `idiomas/<código>.json`, un archivo por idioma con el texto en español como clave y su traducción como valor. `{0}`, `{1}` marcan los datos que pone la aplicación y deben aparecer en la traducción.

Incluidos: inglés (`en`), francés (`fr`), alemán (`de`), italiano (`it`), portugués (`pt`), chino simplificado (`zh`), japonés (`ja`), árabe (`ar`), neerlandés (`nl`), polaco (`pl`), ruso (`ru`), turco (`tr`), coreano (`ko`), hindi (`hi`), indonesio (`id`), vietnamita (`vi`), sueco (`sv`), danés (`da`), noruego bokmål (`nb`), finés (`fi`), checo (`cs`), rumano (`ro`), ucraniano (`uk`), griego (`el`), húngaro (`hu`), búlgaro (`bg`), croata (`hr`), serbio (`sr`, en cirílico), eslovaco (`sk`), catalán (`ca`), chino tradicional (`zh-TW`), tailandés (`th`), bengalí (`bn`), urdu (`ur`), tamil (`ta`), telugu (`te`), maratí (`mr`), persa (`fa`), hebreo (`he`) y malayo (`ms`). El árabe, el urdu, el persa y el hebreo van de derecha a izquierda. Las traducciones las ha hecho una IA y no las ha revisado una persona nativa.

## Añadir un idioma

1. Crea `idiomas/<código>.json` con las mismas claves que `idiomas/en.json`. No uses comillas dobles rectas, `<` ni `>` en las traducciones.
2. Añádelo a `LISTA` en `app/idioma.js` y a `electronLanguages` en `package.json`.
3. Escribe en `app/ordenes.js` cómo se dicen en ese idioma las órdenes de Volta: recordar, objetivo, resumen, fechas y horas. Incluye las frases de peligro que hacen que Don Sol deje la astrología y oriente hacia ayuda.
4. Añade sus casos a `test/idiomas.js` y ejecuta `node test/idiomas.js`, `node test/idiomas2.js`, `node test/idiomas3.js`, `node test/idiomas4.js` y `node test/idiomas5.js` (una por tanda). Con `IDIOMAS=en,de` prueba solo esos.

La prueba falla si falta o sobra un texto, si queda español en alguna pantalla, si un botón se corta o si una orden no se entiende. Si en el uso real faltara una traducción, se enseña el texto en español.

Los botones de la página de Google se nombran como salen en ella. Donde Google no traduce su consola se dejan en inglés, con la traducción entre paréntesis: «Desktop app» (aplikacja komputerowa), en polaco.

Detalles por idioma: en polaco, ruso, checo, eslovaco, croata, serbio, rumano, ucraniano y finés las cantidades se escriben «tareas: 5», porque el nombre cambia según el número. En turco, coreano, hindi y japonés el verbo va al final y la orden se reconoce por cómo termina la frase (`fin`). El vietnamita se compara sin tonos, salvo las frases de peligro que se confundirían con otras (`peligroExacto`). En finés la orden lleva el verbo en «-maan» y se apunta en infinitivo (`limpia`). Los planetas se buscan también declinados (`FLEXION` en `app/maestro.js`). «Cáncer» solo se toma como signo si la frase habla de signos, porque en muchos idiomas nombra también la enfermedad. El croata y el serbio comparten reglas (`BALCAN`): se escriben en alfabeto latino con sus signos y aceptan también el cirílico. En tailandés las horas se dicen por tramos («3 ทุ่ม» son las 21), los años budistas se pasan al calendario común y la aplicación enseña siempre este último. El chino tradicional usa el vocabulario de Taiwán y prefiere las voces de allí. En persa se entienden también los meses del calendario persa («15 دی»), aunque la aplicación enseña siempre el común. En urdu, bengalí y maratí hay palabras para la media y los cuartos («ساڑھے», «সাড়ে», «साडे»). Los signos que en un idioma son también palabras corrientes, como «דגים» (peces), van en `dudoso` y solo cuentan si la frase habla de signos.

El mensaje de peligro no lleva teléfonos en la traducción: los pone `app/ayuda.js` según el país del ordenador, no según el idioma. Cómo repasarlos antes de publicar: [Antes de publicar AV](PUBLICAR.md#teléfonos-de-ayuda).

## Lo que no se traduce

Lo que escribe la persona: metas, tareas, notas y conversaciones. Los cuatro hábitos de ejemplo cambian de idioma mientras no se les cambie el nombre. Las instrucciones internas para la IA siguen en español y se le pide que responda en el idioma elegido.
