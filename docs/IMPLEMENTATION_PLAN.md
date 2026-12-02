# Implementación propuesta — por etapas

Stack propuesto: React + TypeScript + Vite, CSS/SCSS, GSAP + ScrollTrigger, Lenis opcional, Three.js + React Three Fiber/GLSL para efectos selectivos, Web Audio API y HTML5 Audio para material propio. Vercel preferido; GitHub Pages y Railway evaluables. No se ha inicializado aplicación aquí. Verifica versiones y compatibilidad antes de instalar.

1. Inspeccionar workspace y skills disponibles. Crear estructura React/TS/Vite si no existe. Separar componentes, configuración, datos, medios y docs. Migrar countdown V03 sin regresión visual. Pruebas del reloj en antes/exactamente/después de 2026-12-02T06:00:00Z, zonas horarias, reanudación tras pestaña suspendida, barra de progreso acotada. Preview solo dev.
2. Crear estreno del álbum y navegación por capítulos. Prototipar una transición orgánica y verificar móvil antes de extender WebGL. Fallback CSS. Control de sonido con gesto.
3. Construir galería, museo interactivo, reproductor de voz, carta y pista oculta. Separar contenidos en datos editables. Incorporar constelación y mapa de días. Priorizar museo, voz, galería y carta ante fecha próxima.
4. Integrar playlist como enlace/embed independiente. Web Playback SDK solo si se verifican condiciones actuales, autenticación y elegibilidad Premium de quien escucha; no exponer tokens. El propietario Premium no transfiere su suscripción. Mantener opción abrir Spotify. No sincronizar música de Spotify a montaje audiovisual ni mezclarla con narraciones. Para banda sonora propia, archivos originales/autorizados.
5. Seguridad: si el requisito es ocultar contenido hasta la fecha, servidor con reloj confiable, bloqueo de rutas, assets privados y respuestas/cache que no filtren contenido previo. Considerar enlace privado con autenticación, tokens o clave compartida; no publicar fotos/voz en Git público. GitHub Pages estático no da bloqueo real. Vercel con funciones y almacenamiento privado es opción a evaluar. No usar solo reloj del navegador, URL secreta, noindex ni CSS como protección.
6. QA: build, lint, typecheck, pruebas de flujo y reloj; navegador real móvil y escritorio; tacto, teclado, reduced motion, reproducción por gesto y fallback WebGL. Revisar carga/consumo móvil y privacidad. No declarar pruebas físicas iPhone hechas si solo hubo emulación. No desplegar ni publicar hasta autorización.

## Contenido pendiente del usuario
Fotos reales, imágenes de objetos, historias/hitos, 24 razones, grabaciones de voz, carta final, composición original, playlist URL y decisión de privacidad/despliegue. No inventarlos. No se requieren para maquetar placeholders.

## Fase 04 · Recorrido y edición local

La galería entra después de «Por escribir.» en la misma URL. `src/gallery/` contiene la entrada diferida, las composiciones, la ampliación y el contrato TypeScript del catálogo. El manifiesto editable está en [media-private/fragmentos/catalogo.json](../media-private/fragmentos/catalogo.json). Es un archivo local ignorado por Git. La distribución provisional es de 47, 42 y 53 tomas. La cronología y las dedicatorias definitivas quedan a elección del autor.

| Campo | Edición |
| --- | --- |
| `source`, `image` | Original relativo a Nosotros-img e identificador estable de la copia (por ejemplo, f002). |
| `width`, `height`, `focal.x`, `focal.y` | Dimensiones después de orientar la imagen y centro del encuadre de 0 a 100. |
| `title`, `alt` | Pie de foto y descripción accesible de lo que se ve. |
| `date`, `dedication`, `draft` | Fecha confirmada o null, texto editable y bandera de dedicatoria provisional. |
| `chapter`, `order`, `matchFrom` | Capítulo de 1 a 3 y posición dentro de él. Las primeras tres tomas forman la composición principal. La primera puede indicar otra toma para el corte de apertura. |

Con originales y manifiesto disponibles, `python scripts/prepare-fragments.py` regenera las dos variantes WebP locales mediante Pillow. Los cambios de orden, texto o punto focal solo requieren recargar el álbum. `npm run dev` sirve la edición local bajo `/Aniversario/`. Al entrar desde localhost se conserva el selector de diseño del proyecto para revisar el aniversario antes de la fecha.

GitHub Pages aloja la edición estática. Para entregar fotos o futuras grabaciones en producción queda pendiente acordar quién tiene acceso, implementar autenticación y validación de la fecha en servidor, y servir desde almacenamiento privado mediante peticiones autorizadas o URLs de corta duración. La validación también debe cubrir el manifiesto y las miniaturas. El reloj del cliente habilita la narrativa. Los medios locales permanecen fuera de dist.

## Fase 05 · Incorporación de las voces

El [manifiesto local de cintas](../media-private/voz/cintas.json) contiene las tres entradas en orden de lectura. El [contrato TypeScript](../src/voice/recordings.ts) define sus campos y la plantilla para otra copia de trabajo. Para incorporar una grabación, coloca el archivo en `media-private/voz/`, escribe su nombre con extensión en `file` y sus palabras en `transcript`. Conserva el identificador estable `id`. El título y los saltos de párrafo son editables. Un valor `null` deja el material pendiente. La edición acepta M4A con audio AAC, MP3 y WAV PCM.

El reproductor usa un elemento audio por selección, con inicio por gesto, pausa, reanudación, búsqueda temporal y repetición. Cambiar de cinta libera la anterior y espera una nueva orden de escucha. Al ocultar la página se pausa la reproducción. El regreso conserva la posición. El endpoint local admite GET, HEAD y rangos de bytes para la búsqueda de Safari. [Guía de medios de Apple](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/Using_HTML5_Audio_Video/AudioandVideoTagBasics/AudioandVideoTagBasics.html)

En desarrollo local aparecen las entradas pendientes. La previsualización de producción ofrece únicamente cintas con archivo disponible. GitHub Pages conserva el capítulo fuera de pantalla mientras se acuerda una entrega privada. En producción quedan pendientes la autenticación, el control de acceso y fecha en servidor, la protección de las transcripciones y las peticiones autenticadas por rangos para las grabaciones. El catálogo y los audios permanecen fuera de dist y de Git.

La matriz se puede repetir tras el build con `node tests/voice-review.mjs`. Usa los navegadores de Playwright del proyecto, Python con SoundFile para la sonda MP3 y el FFmpeg de Playwright para Windows para ensamblar la demostración. La prueba utiliza su propio manifiesto temporal. Las flechas izquierda y derecha desplazan cinco segundos la posición de escucha.


## Fase 06 — Edición y verificación del atlas

El atlas se integra al final de la galería mediante VoiceEntrance. La edición con voces utiliza la salida de ListeningRoom. En el sitio estático el último pliego conduce directamente al preludio de puntos. El código del atlas se carga por separado. SVG dibuja la lámina y los enlaces, HTML presenta las estrellas y la lectura, y GSAP sincroniza las posiciones con el desplazamiento.

Cada entrada del manifiesto conserva un identificador estable del 1 al 24, el mes en formato YYYY-MM, una posición porcentual medida desde la esquina superior izquierda, el título y la dedicatoria. Para revisar los textos, edita `title` y `dedication` y cambia `draft` a `false` al aprobar cada uno. `discovered` establece el estado inicial. `connections` enumera los destinos de los trazos que salen de esa estrella, una vez por pareja. Los descubrimientos se recuerdan en la pestaña actual mediante sessionStorage. [Manifiesto editable](../src/universe/stars.ts)

Para repetir la revisión, ejecuta `npm run build` y `npm test`. Con los navegadores de Playwright instalados, configura `PLAYWRIGHT_BROWSERS_PATH` para el directorio local correspondiente y ejecuta `node tests/atlas-review.mjs`. El ensayo de la transición utiliza en el navegador un catálogo aislado y una muestra PCM silenciosa. También se ensaya la edición estática con un nombre de host distinto de localhost y con ambas bibliotecas privadas ausentes. Las regresiones de estreno, museo, galería y escucha admiten `REVIEW_OUTPUT` para conservar las evidencias de fases anteriores. [Resultados del atlas](review/phase-06/verificacion.json) · [Ensayo de la edición estática](review/phase-06/edicion-estatica.json)

Quedan por revisar las dedicatorias con Alejandro y la interacción con VoiceOver en un iPhone físico. El extremo del recorrido preparado para el capítulo musical es el disco con los dos surcos de estrellas.


## Fase 07 · Colección musical y Spotify

La escena se carga después del atlas desde VoiceEntrance (chunk RecordRoom). [El manifiesto tipado](../src/music/collection.ts) define el orden del lado A, que también reparte las bandas del disco.

| Campo | Edición |
| --- | --- |
| `id` | Identificador estable en minúsculas. También es la clave de la dedicatoria privada. |
| `order` | Posición de 1 a n. |
| `title`, `artist` | Texto tal como debe imprimirse en las notas. |
| `spotifyUrl`, `spotifyUri` | `https://open.spotify.com/track/<id>` y `spotify:track:<id>` con el mismo identificador de 22 caracteres. En Spotify: Compartir → Copiar enlace de la canción, sin el parámetro `?si=`. |
| `dedication` | Texto público o `null`. Lo que deba quedar fuera del sitio público va en el archivo privado. |
| `image` | `null`, o `{src, alt}` solo para una imagen con permiso de publicación. |

`provisional` se cambia a `false` cuando Alejandro confirme las canciones. `playlist` admite la URL y la URI de la playlist completa; si existen, las notas añaden el enlace «La colección completa en Spotify». Las dedicatorias privadas se escriben en `media-private/musica/dedicatorias.json` como `{"id": "texto"}`. Una cadena vacía cuenta como pendiente. El servidor local las entrega únicamente a loopback por `/_memoria/musica/dedicatorias.json`; quedan fuera de Git y de dist. La dedicatoria privada tiene prioridad sobre la pública. En la edición estática, una dedicatoria sin texto público se presenta como conservada en la edición privada.

El reproductor usa la iFrame API oficial (`https://open.spotify.com/embed/iframe-api/v1`), cargada al pulsar «Escuchar aquí». La API crea el iframe con `allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"`; el código solo añade un título accesible. Cambiar de canción usa `loadEntity` sobre el mismo iframe. No hay reproducción automática, OAuth, Web Playback SDK, tokens ni descarga de audio. Si el script no responde o el reproductor no informa `ready` en 15 s, la hoja ofrece reintentar y conserva «Abrir en Spotify». Al iniciar una grabación personal se llama a `pause()` del reproductor. Al recibir `playback_update` en reproducción, se pausan las grabaciones; durante 1.5 s se ignoran los avisos que llegan tarde.

Para repetir la revisión: `npm run build`, `npm test` y `node tests/music-review.mjs` con `PLAYWRIGHT_BROWSERS_PATH` apuntando a node_modules/.cache/pw-browsers. La matriz sustituye la API de Spotify por un doble local que respeta su contrato. `SPOTIFY_REAL=1` ejecuta en cambio el reproductor oficial por red, sin sesión de Spotify. `MUSIC_ENGINE` limita la prueba a un motor y `REVIEW_OUTPUT` cambia la carpeta de evidencias; el atlas también acepta ahora esa variable.

Pendientes: la selección y la playlist definitivas, las dedicatorias, y una prueba de reproducción real en un iPhone con Safari y con una cuenta de Spotify iniciada, además de VoiceOver.


## Fase 08 · Carta, pista oculta y cierre

El capítulo se carga después de «Así suena nuestro amor» desde VoiceEntrance (chunk LetterRoom). La carta es privada: se escribe en `media-private/carta/carta.json` y el servidor local la entrega solo a loopback por `/_memoria/carta/carta.json`. [El contrato tipado](../src/letter/letter.ts) valida el archivo en el servidor y en la página.

| Campo | Edición |
| --- | --- |
| `draft` | `true` mientras sea un borrador; la hoja lo indica. |
| `date`, `greeting`, `signature` | Texto o `null`. |
| `body` | Lista en orden. Una cadena es un párrafo, `{"highlight": "…"}` es un fragmento destacado, y un salto de línea dentro de una cadena se respeta. |
| `postscript` | La línea de la posdata, por ejemplo «P. D. Todavía hay algo que quiero decirte…». |
| `dedication` | La última dedicatoria que revela la posdata, o `null`. |
| `audio`, `audioTitle` | Archivo opcional en la misma carpeta (m4a con AAC, mp3 o wav) y etiqueta de su control. Solo una composición o grabación propia. |

Sin dedicatoria ni audio no aparece la posdata. El audio se sirve por `/_memoria/carta/pista` con rangos de bytes, mediante la función que ahora comparten las cintas de voz (`streamAudio` en server/voice.ts). Los textos del cierre, que son provisionales y públicos, están en `epilogue` del mismo módulo. «Volver al comienzo» emite el evento `contigo:restart` y el estreno vuelve a su portada.

Para repetir la revisión: `npm run build` y `node tests/letter-review.mjs` con `PLAYWRIGHT_BROWSERS_PATH`. La prueba levanta una biblioteca temporal con una carta, una cinta y dos WAV de prueba, porque WebKit para Windows no permite interceptar las peticiones de `<audio>`. `LETTER_ENGINE` limita la prueba a un motor y `REVIEW_OUTPUT` cambia la carpeta de evidencias. La auditoría de los recursos privados y la propuesta de entrega están en [PRIVATE_DELIVERY.md](PRIVATE_DELIVERY.md).


## Fase 09 · Estreno definitivo y entrega privada

**Contenido.** Los textos personales viven solo en `media-private/` (fuera de Git). El código público conserva los datos mínimos.

- **Música.** src/music/collection.ts tiene las 23 canciones definitivas (`id` = ID de la pista de Spotify) y la playlist. Las dedicatorias están en `media-private/musica/dedicatorias.json`, por ID. En pantallas de 840 px o más, la lista se desplaza dentro de la hoja para que la dedicatoria quede junto al disco; en una columna, la nota se trae a la vista tras tocar.
- **Atlas.** src/universe/stars.ts conserva posiciones, conexiones y meses (diciembre de 2024 a noviembre de 2026). Los títulos y razones están en `media-private/atlas/estrellas.json` (`{id: {title, dedication}}`).
- **Carta.** `media-private/carta/carta.json`. Dentro de un párrafo, `*texto*` se muestra en cursiva y `**texto**` con énfasis; nunca como asteriscos.
- **Galería.** Las fotos con `draft: true` se muestran sin dedicatoria.
- **Voces.** Se aceptan mp3, m4a, wav y ogg. Se prefiere mp3 o m4a, que Safari reproduce en cualquier versión.

[Lista de control del contenido](CONTENT_CHECKLIST.md)

**Edición privada.** `src/config/edition.ts` decide si se leen los datos privados: loopback, o una compilación con `VITE_PRIVATE_EDITION=1`. `VITE_PRIVATE_URL` activa en la edición pública el paso a la privada el día del estreno. La publicación, el middleware, R2 y Access se describen en [la entrega privada](PRIVATE_DELIVERY.md).

**Pruebas.**

- `npm test`: reloj y middleware (claves, identidades y fechas sintéticas).
- `node tests/content-review.mjs`: contenido real en Chromium y WebKit, a cinco anchos y con movimiento reducido.
- `node scripts/build-private.mjs` y `node tests/private-release-review.mjs`: la publicación servida a través del middleware con un emisor de Access sintético y el reloj del servidor simulado.

Todas necesitan `PLAYWRIGHT_BROWSERS_PATH=.browsers`, la carpeta local ignorada con Chromium y WebKit.
