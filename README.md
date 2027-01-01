# wobblob

Caen blobs. Truénalos antes de que llenen la pantalla. Al final sale el tuyo, con 15 palabras hechas con el ruido de tu partida.

**Uso no recomendado aún.** Es un juego para probar la idea: las palabras todavía no abren nada.

## Jugar

| Haces | Pasa |
|---|---|
| Tocar | Truena uno |
| Dejar apretado | Se infla y revienta más fuerte |
| Arrastrar | Lo usas de martillo |
| Mouse rápido | Los empuja |
| Agitar, o barra espaciadora | Chocan entre ellos |
| Gritar | Truenan |
| Soplar | Flotan |

En el celular se puede instalar: en Android, "Instalar app"; en iPhone, Compartir y "Agregar a inicio".

## El ruido

Lo que haces se pasa por SHA-256 y HKDF, y se combina (XOR) con el azar del navegador, que siempre se pide. El juego solo suma: aunque no toques nada, las palabras salen del azar del sistema. Son 15 palabras de dos sílabas de Wobdoo, dificultad 1: unos 256 bits. Nadie de fuera lo ha revisado.

No hay servidor, cuentas ni rastreadores. El sonido se mide y se olvida. No se guarda nada de tu partida.

## Publicar

Sube estos archivos a la rama `main`. En **Settings → Pages**, escoge *Deploy from a branch*, `main`, `/ (root)`. No hay que compilar nada.

Inclinar, agitar y el micrófono necesitan https, y GitHub Pages ya lo trae.

## Licencia

**wobblob** es de tat, con [PolyForm Strict 1.0.0](LICENSE). En corto: puedes jugarlo y leer el código sin fines comerciales. **No puedes copiarlo a otro lado, cambiarlo, publicar tu versión ni usarlo para ganar dinero.** Es temporal, mientras se prueba la idea. Si quieres usarlo para algo, pregunta.

Tres partes tienen su propia licencia, y esa es la que vale para ellas:

| Parte | Archivos | Licencia |
|---|---|---|
| [blober](https://github.com/mrtatiso/blober), los blobs | `js/blober.js` | PolyForm Noncommercial 1.0.0 |
| [Wobdoo](https://github.com/mrtatiso/wobdoo), las palabras | `js/wobdoo.js`, `js/silabas.js` | MIT |
| Varela Round, la letra | `varela-round.woff2` | SIL Open Font License 1.1 |

Sus textos completos están en `licencias/`. Si este resumen y una licencia no coinciden, manda la licencia.
