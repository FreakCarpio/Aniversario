# Registro de decisiones — 27/11/2026

- V01: concepto de álbum romántico de lujo con vinilo, galería editorial y carta.
- V02: cambio a sobre/lacre no aprobado como reemplazo del vinilo; conservar tipografía Playwrite solicitada.
- V03: regreso al vinilo, contador estilo pista con días grandes, tiempo secundario y progreso; base visual que se debe preservar. La maqueta incluye botones para alternar vistas y selectores locales de fotos. No es código de producción ni bloqueo real. El HTML y capturas originales se incluyen sin modificación. En conversación se indicó que pruebas usaron fuentes de respaldo; no se revalidó el renderizado en este handoff.
- V04: usuario aprobó selección de vinilo, museo, voz, constelación y pieza musical original, más galería, carta y playlist. Solicitó inspiración explícita de animaciones de David Whyte Experience. Liquid Cinema, stack y storyboard son propuestas técnicas, todavía no implementadas en el HTML.
- Fecha 2 diciembre 2026, medianoche CDMX; hora exacta fue una decisión propuesta en la conversación, confirmar antes de publicar si el usuario quiere otra.
- No incluir información de la sorpresa del anillo en contenido público. No hay material personal real en los archivos del handoff.
- Skill emil-ui-skills mencionada por el usuario; no disponible en el chat previo. Verificar si está instalada en Codex localmente.
- El paquete es una síntesis operativa, no una exportación literal del chat. No se hizo deploy, push ni implementación V04.

## Fase 1 · Portada y reloj

- React conserva la composición y los estilos del vinilo V03. La portada de aniversario es provisional hasta la fase 2.
- El reloj usa un instante absoluto y recalcula al volver a la pestaña. Los controles de diseño requieren desarrollo en localhost.
- Los originales de Nosotros-img quedan fuera del build. El reloj del cliente solo controla la presentación.
- GSAP entra con la secuencia de estreno. Se evaluará WebGL despu?s de probar la transición en móvil.

## Fase 02 · Estreno cinematográfico

- Se eligió una funda color vino con un sol grabado para vincular la portada a Sol. La perspectiva, el giro, los anillos SVG y la disolución comparten una timeline GSAP de 6.50 s. En la revisión se desplazó la cámara hacia los surcos y se fijó la posición de Omitir introducción. La aprobación artística queda pendiente del autor.
- La experiencia termina en la dedicatoria y permite volver a la portada. El render actual utiliza CSS y SVG. Las etiquetas temporales quedan disponibles para integrar otro renderizador si una escena posterior lo requiere.
- Las fuentes latinas Bodoni Moda, Manrope y Playwrite AU SA Guides se sirven desde el build. Los avisos de licencia se incluyen en public/font-licenses. Las líneas guía en «contigo» y «Para mi Sol» pertenecen al diseño de Playwrite.
- Revisión V.03 con la cuenta fijada en 04 días y 14:00:00. A 390 y 1280 px se compararon el original, la migración con fuentes de respaldo y la versión con fuentes locales. El encuadre del vinilo, la jerarquía del contador y el orden de lectura se conservan. Las métricas de las fuentes locales producen variaciones visibles. Las páginas completas midieron 1066 y 937 px de alto frente a 1059 y 931 px en las referencias.
- Chromium y WebKit de Playwright en Windows completaron las pruebas a 320, 390, 430, 768 y 1280 px. Se comprobó la ausencia de desbordamiento horizontal en portada, contador y dedicatoria, la carga de las tres familias, activación táctil emulada o con Enter, omisión durante la reproducción, repetición, foco final y movimiento reducido. Se verificó la actualización del contador al simular visibilitychange tras adelantar el reloj. El ancho mínimo reveló un desbordamiento de 5 px en la primera revisión del estreno, corregido antes de la captura final.
- TypeScript, build de Vite y pruebas del reloj pasaron. La prueba de navegador está en tests/premiere-review.mjs y requiere un build previo y los binarios de Playwright. En este workspace los navegadores residen en node_modules/.cache/pw-browsers mediante PLAYWRIGHT_BROWSERS_PATH. Las capturas y el WebM se obtuvieron en localhost. Quedan pendientes Safari en un iPhone físico y la medición del rendimiento de su GPU.

[Comparación V.03](review/phase-02/comparacion-v03.jpg) · [Secuencia V.04](review/phase-02/secuencia.jpg) · [Grabación](review/phase-02/estreno.webm)

## V.04 · Redirección de arte: la edición privada

- La propuesta coloca a Sol ante un objeto preparado para ella. Se eligió el tríptico marfil y vino de references/v04-1.png para la funda, el cordón, la resina roja y la carta. De references/v04.png se tomaron el encuadre cercano y la relación entre luz lateral y relieve.
- Cuatro derivados WebP locales separan funda, prensado, fibra y hoja plegada. El montaje conserva las marcas del material aportado por el usuario. La etiqueta usa «Alejandro y Sol» y la fecha del aniversario. La zona clara del disco tiene transparencia parcial y la etiqueta central es opaca.
- El título y la fecha forman parte de la reproducción de la cubierta. El título cuenta con equivalente semántico en HTML. Comenzar es un botón sobre la funda. La dedicatoria en Bodoni Moda y la firma en Playwrite AU SA Guides siguen siendo texto editable.
- La carta está debajo de la edición desde el primer plano. El borde del disco la descubre y el doblez abre la dedicatoria. La timeline dura 6.50 s. Se retiraron los anillos luminosos, la máscara radial y la cabecera del opening.
- La primera inspección reveló una sombra floral repetida en la textura y una fecha duplicada en el centro del disco. Se extrajo una muestra limpia de papel, se recuperó la fecha original de la etiqueta y se alineó la bisagra con el pliegue visible de la carta.
- Las imágenes originales y las capturas de la puesta en escena anterior se conservan para comparación. El registro visual de esta dirección se guarda en docs/review/edicion-privada.


### Verificación de esta revisión

La compilación de producción y la prueba del reloj pasaron. Playwright completó portada, reproducción, omisión durante el giro, regreso a portada y entrada directa con movimiento reducido en Chromium y WebKit para Windows a 320, 390, 430, 768 y 1280 px. Se comprobó el foco final en el encabezado y la ausencia de desbordamiento horizontal. El subrayado de la segunda línea indica el foco de teclado. Las comparativas usan capturas del build a igual resolución. El video muestra una reproducción de escritorio a 960 × 720. La revisión móvil corresponde a emulación; falta observar la pieza en Safari de un iPhone físico.

[Antes y después en móvil](review/edicion-privada/antes-despues-390.jpg) · [Antes y después en escritorio](review/edicion-privada/antes-despues-1280.jpg) · [Movimiento](review/edicion-privada/estreno.webm)


## Fase 03 · Primer paisaje del museo

**Fuente y alcance.** Se utilizó la toma IMG_20260215_152959174_HDR.jpg de Nosotros-img. El detalle del peluche da paso al retrato de Sol con el ramo. La frase aprobada se conserva al soltar. La salida abre un paisaje provisional con las ramas de la misma foto. La revisión de skills encontró emil-design-eng, gestures y choreograph; no se encontró emil-ui-skills con ese nombre.

**Prueba de renderizado.** En el laboratorio privado se renderizaron dos planos con Three.js, React Three Fiber y un shader GLSL en WebGL 2 de Chromium. La prueba utilizó cámara ortográfica, profundidad, ruido interpolado, desplazamiento de coordenadas de textura y mezcla del borde con el plano de papel. La captura empareja la máscara CSS a la izquierda y el shader a la derecha. El shader produjo un contorno más suave; en el ramo, la impresión CSS mostró un borde irregular más cercano a la fibra del papel. Se eligió CSS con máscara WebP, GSAP y ScrollTrigger para esta obra. Three.js y R3F quedan en el laboratorio aislado. El capítulo carga bajo demanda y prescinde de un canvas en producción. La prueba compara apariencia en un fotograma, no rendimiento de GPU en un teléfono. [Comparativa técnica](review/phase-03/prueba-css-webgl.jpg)

**Medios privados.** Se usan tres WebP optimizados: 34 742 bytes para el recorte, 369 582 para el retrato y 241 952 para las ramas. El servidor local de desarrollo y de previsualización entrega únicamente esos nombres por /_memoria/, con caché privada desactivada. Los originales, derivados privados, laboratorio y evidencias personales están excluidos de Git. Las rutas directas al original, al derivado, a la captura personal y a la copia de laboratorio devolvieron HTTP 403 en desarrollo. Con las tres imágenes bloqueadas se pudo revelar el texto del recuerdo. Un despliegue futuro con fotos requerirá entrega privada autorizada de medios. El build estático por sí solo contiene la experiencia textual y los materiales públicos.

**Regresión.** Las capturas Chromium del countdown y de la portada coincidieron píxel a píxel con las aprobadas en 320, 390, 430, 768 y 1280 px. La suite de estreno completó sus diez combinaciones de navegador y ancho. En la carta final cambiaron la firma y la invitación solicitadas. Pasaron TypeScript, el build de Vite y la prueba del reloj. [Capturas de regresión](review/phase-03/regresion/)


**Verificación del recorrido.** Chromium y WebKit para Windows completaron la escena a 320, 390, 430, 768 y 1280 px, incluyendo entrada, foco inicial, pulsación sostenida, lectura persistente, cancelación, alternativa de un toque y teclado, retorno a la carta y movimiento reducido. A 320 px se deshabilitó WebGL en ambos motores. En Chromium a 390 px se inició un arrastre táctil sobre Snoopy: avanzó la página y el recuerdo permaneció cerrado. Chromium activó Web Audio mediante gesto. WebKit para Windows carecía de AudioContext y completó el recorrido en silencio. La evaluación móvil es emulada; siguen pendientes el tacto y el sonido en un iPhone físico.

[Grabación completa](review/phase-03/recorrido-completo.webm) · [Paisaje de escritorio](review/phase-03/chromium-snoopy-1280.jpg) · [Recuerdo revelado en móvil](review/phase-03/webkit-tradicion-390.jpg) · [Segundo paisaje](review/phase-03/chromium-segundo-1280.jpg)


## Fase 03 · Refinamiento artístico (ensayo descartado)

- Se compuso el paisaje sobre la textura de la carta, con una arboleda continua y el retrato en el centro. Para la nueva impresión se tomó el sector de árboles y césped de la misma fotografía. Este cuarto derivado se entrega por la ruta privada de medios locales.
- Se eligió una impresión cálida bajo el color para introducir profundidad. Las irregularidades de la máscara están moduladas por la textura del papel. Se conservó el gesto aprobado con su tiempo de lectura y sus alternativas táctiles y de teclado.
- La mancha de entrada nace en el doblez medido de la carta. En la primera revisión la mancha se leía como una franja uniforme y el pie de foto se perdía en las ramas. Se abrieron claros en el pigmento, se despejó el margen de la anotación y se ajustó el relevo tipográfico para que las dos frases no compitieran.
- «Por escribir.» conserva su atmósfera oscura. El borde seco de la tinta, el pliegue visible y la impresión invertida de las ramas hacen de esta escena el reverso del primer paisaje. La fotografía y la dedicatoria siguen siendo las de la base aprobada.
- Las capturas anteriores permanecen en docs/review/phase-03/. Las comparaciones y la película de esta ronda están en el subdirectorio refinamiento/, dentro de la misma exclusión de medios privados.


**Verificación.** El build de producción y TypeScript pasaron. La suite del museo completó los cinco anchos (320, 390, 430, 768 y 1280 px) en Chromium y WebKit para Windows. Se probaron pulsación completa y cancelada, revelado alternativo, lectura persistente, teclado, desplazamiento al segundo pliego, regreso a la carta y movimiento reducido. Se comprobó el arrastre desde Snoopy con emulación táctil en Chromium a 390 px. No se realizó una prueba en iPhone físico. El video documenta la entrada desde la carta, el gesto y el paso al reverso. La prueba del reloj también pasó.

[Antes y después en escritorio](review/phase-03/refinamiento/antes-despues-1280.jpg) · [Antes y después en móvil](review/phase-03/refinamiento/antes-despues-390.jpg) · [Recorrido breve](review/phase-03/refinamiento/recorrido-completo.webm)

## Fase 03 · Elección definitiva de la primera versión

Por elección del autor se restauró la implementación anterior al ensayo de refinamiento. En escritorio el título ocupa la columna izquierda y la fotografía de Sol con Snoopy la derecha. La entrada desde la carta vuelve a usar tinta.webp, la pulsación revela la dedicatoria original y «Por escribir.» recupera las ramas sobre fondo vino oscuro. La firma de la edición privada es «Para mi Princesa Hermosa.».

La restauración se contrastó con el código previo de la sesión y las capturas de docs/review/phase-03/. El build volvió a generar Museum-BVBSAAdx.css y Museum-D1JpbNQS.js, los mismos identificadores registrados en la compilación aprobada. Las capturas del ensayo se conservan como registro histórico en refinamiento/.

**Verificación de la restauración.** Pasaron TypeScript, la prueba del reloj y el build de producción. El recorrido del museo y la regresión del countdown y del estreno pasaron en Chromium y WebKit para Windows a 320, 390, 430, 768 y 1280 px. El ensayo de fuentes espera explícitamente cada familia local. Las quince capturas de Chromium del countdown, la portada y la carta final coincidieron píxel por píxel con la primera Fase 03. En las capturas del museo se verificaron encuadre, ramas, máscara y fondo vino contra la misma referencia. Los fotogramas del movimiento ambiental y de las transiciones presentan pequeñas diferencias de muestreo. Se comprobaron la pulsación, su cancelación, el revelado alternativo, el foco y el movimiento reducido. La verificación móvil se hizo en emulación. Queda pendiente la prueba en un iPhone físico.

[Escena restaurada en escritorio](review/phase-03/restauracion/museo/chromium-snoopy-1280.jpg) · [Recuerdo revelado en móvil](review/phase-03/restauracion/museo/webkit-tradicion-390.jpg) · [Por escribir.](review/phase-03/restauracion/museo/chromium-segundo-1280.jpg) · [Recorrido completo](review/phase-03/restauracion/museo/recorrido-completo.webm)
