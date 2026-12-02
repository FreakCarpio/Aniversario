# Contenido de la edición privada: lista de control (1/12/2026)

Esta lista solo registra rutas, campos y estado. Ningún texto personal se copia aquí: todo vive en `media-private/`, que Git ignora. «Obligatorio» indica si el estreno puede salir sin ese elemento.

| Elemento | Ruta | Campos | Estado | Obligatorio | Acción |
| --- | --- | --- | --- | --- | --- |
| 23 canciones (título, artista, pista) | src/music/collection.ts | `id` (ID de pista de Spotify), `order`, `title`, `artist`, `spotifyUrl`, `spotifyUri` | Definitivas, en el orden entregado. `provisional = false` | Sí | Ninguna |
| Playlist | src/music/collection.ts (`playlist`) | `url`, `uri` | Definitiva (29Cc1jMqqRWKSnavtFUn2Z) | Sí | Ninguna |
| 23 dedicatorias musicales | media-private/musica/dedicatorias.json | Objeto `{idDePista: texto}` | 23 de 23, literales | Sí | Ninguna |
| 24 estrellas: posición, mes y conexiones | src/universe/stars.ts | `id`, `month` (2024-12 a 2026-11), `position`, `connections` | Definitivas. Los meses son asociaciones narrativas | Sí | Ninguna |
| 24 títulos y dedicatorias de las estrellas | media-private/atlas/estrellas.json | `{id: {title, dedication}}` | 24 de 24, literales | Sí | Ninguna |
| Carta | media-private/carta/carta.json | `draft` (false), `date`, `greeting`, `body` (8 párrafos; `*cursiva*` y `**énfasis**` se muestran como formato), `signature` | Definitiva | Sí | Ninguna |
| Dedicatoria de la P. D. | media-private/carta/carta.json (`dedication`) | Texto o `null` | Pendiente (`null`). Mientras falte, la P. D. no aparece | No | Si Alejandro la entrega, escribirla en `dedication` y regenerar la publicación |
| Pista oculta (audio) | media-private/carta/ + `audio`, `audioTitle` | Archivo mp3, m4a, wav u ogg | Sin archivo | No | Opcional; solo una grabación propia |
| Tres cintas de voz | media-private/voz/cinta-1.mp3, cinta-2.mp3, cinta-3.mp3 | — | Presentes. Se convirtieron a MP3 desde las notas de voz Ogg Opus originales, que se conservan en la misma carpeta. Mismas duraciones (42.2, 43.2 y 73.0 s) | Sí | Ninguna |
| Asignación de cada cinta a su título | media-private/voz/cintas.json | `id`, `title`, `file`, `transcript` | Asignadas por orden de grabación (10:30, 10:31 y 10:33) a «primer beso», «eras tú» y «sueños contigo» | Sí | **Confirmar** que ese orden corresponde a cada título; si no, intercambiar los valores de `file` |
| Transcripciones de las cintas | media-private/voz/cintas.json (`transcript`) | Texto o `null` | 0 de 3 | Recomendado (accesibilidad) | Escribirlas o dictarlas; sin ellas la cinta suena, pero no ofrece «Leer transcripción» |
| Fotografías | media-private/fragmentos/f001–f142 (-640 y -1440 .webp) | — | 142 de 142, generadas desde Nosotros-img | Sí | Ninguna |
| Catálogo fotográfico | media-private/fragmentos/catalogo.json | `title`, `alt`, `focal`, `chapter`, `order`, `date`, `dedication`, `draft` | Títulos y textos alternativos completos. Las 142 dedicatorias son marcadores (`draft: true`), así que la edición final muestra las fotos sin dedicatoria. Sin fechas | No | Opcional: escribir una dedicatoria y poner `draft: false` en las fotos que se quieran comentar |
| Museo (retrato, Snoopy, ramas) | media-private/museo/ | — | Completo | Sí | Ninguna |

Comprobación automática: `node scripts/build-private.mjs` valida todos los manifiestos, rechaza la carta en borrador, las canciones o estrellas sin texto y los archivos que faltan o superan 25 MiB, y busca frases privadas fuera de `_memoria`.
