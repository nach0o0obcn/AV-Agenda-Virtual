# Cifrado de tus datos

AV guarda la agenda, las fotos y las copias en tu ordenador. Al principio están sin cifrar. Con **Ajustes → Mis datos → Cifrar mis datos** quedan protegidas.

## Cómo se activa

1. AV crea una clave de recuperación de siete grupos de cuatro letras o números y te la enseña.
2. Guárdala fuera de este ordenador: en papel, en tu gestor de contraseñas o en otro dispositivo.
3. Marca que la has guardado y confirma. AV cifra cada archivo, comprueba que se puede abrir y solo entonces quita el original. Si algo falla, todo se queda como estaba.

Después se usa igual que antes. AV no pide la clave en tu usuario de siempre.

## Cuándo hace falta la clave

Si cambias de ordenador y llevas la carpeta de datos, reinstalas el sistema o se restablece tu contraseña de usuario, el sistema pierde su llave. AV muestra **Tus datos están cerrados** y pide la clave de recuperación. También puedes empezar una agenda nueva: los datos cerrados pasan a otra carpeta y no se borran.

**Sin tu usuario y sin la clave, nadie puede recuperar los datos.** Puedes volver a verla en **Ajustes → Mis datos** mientras AV esté abierta.

## Qué protege y qué no

| Situación | ¿Protege? |
|---|---|
| Alguien copia la carpeta o se lleva el disco | Sí |
| Otro usuario del mismo ordenador abre los archivos | Sí |
| Alguien usa tu sesión abierta, o un programa malicioso se ejecuta con tu usuario | No |
| El archivo de **Guardar todo en un archivo** | No va cifrado, para poder abrirlo en otro ordenador |
| La carpeta de Agenda 2027, si la usabas | No se toca |
| Las conversaciones que Claude Code guarda en su propia carpeta | No las controla AV |
| Restos de los archivos antiguos en un disco SSD | No se puede garantizar que desaparezcan |

## Detalles

- Cifrado AES-256-GCM, con un número aleatorio distinto en cada archivo. La llave se obtiene de la clave de recuperación con HKDF.
- La clave se guarda en `llave.bin`, protegida por el almacén del sistema: DPAPI en Windows y Llavero en Mac.
- Los archivos cifrados terminan en `.av`. Una versión anterior de AV no los reconoce y abriría una agenda vacía. Lo que escribas en ella se guarda como copia especial cuando vuelvas a esta versión, sin reemplazar tus datos.
- **Dejar de cifrar** devuelve los archivos a como estaban.
- La prueba es `node test/premium.js`.
