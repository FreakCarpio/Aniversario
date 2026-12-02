# Liquid Cinema — Motion design

Inspiración aprobada: David Whyte Experience de Immersive Garden. Adaptar el carácter orgánico, poético e inmersivo, no copiar literalmente su estética de acuarelas ni afirmar que se conocen sus shaders. Referencias: https://immersive-g.com/projects/david-whyte-experience/ y https://www.awwwards.com/sites/david-whyte-experience.

- Estreno: disco sale de funda, giro controlado, acercamiento a surcos, transformación a líneas de luz; transición a dedicatoria.
- Galería: revelado de tinta/luz, desplazamiento leve de capas, reacción al tacto; detalles mediante tap o long press con alternativa accesible.
- Museo: foco de luz cálida, perspectiva discreta, objeto central, revelar historia; sin exigir un museo 3D completo.
- Voz: partículas y onda derivadas del audio original; no fingir que un visualizador está conectado si no hay audio.
- Constelación: partículas se dispersan y forman 24 estrellas, revelar textos en tap.
- Carta: negro se disuelve a marfil; tipografía manuscrita aparece sin bloquear lectura.
- Pista oculta: último motivo del disco y reproducción voluntaria de audio original.

| Acción | Duración objetivo | Técnica |
|---|---|---|
| Transición escenas | 1.4–2 s | shader dissolve o máscara CSS |
| Fotografías | 1–1.5 s | máscara orgánica |
| Tipografía | 0.8–1.2 s | mask reveal |
| Ambiente | 10–20 s | loops lentos |
| Long press opcional | 0.8 s | indicador de progreso |
| Perspectiva | continua | parallax amortiguado |
| Constelación | 2–3 s | particle morphing |
| Audio propio | 1.5 s | crossfade opcional |

Propuesta técnica: canvas WebGL único persistente (Three.js + React Three Fiber) solo cuando aporte valor. Shaders GLSL propios para disolución, ruido y distorsión. GSAP/ScrollTrigger para secuencias, Lenis opcional si no perjudica desplazamiento nativo. React/CSS/SVG para UI. Renderizado adaptativo, pausa fuera de pantalla, carga diferida, fallback estático y reduced motion. No acumular librerías redundantes. No bloquear scroll ni usar transiciones que impidan saltar capítulos. Las duraciones son objetivos, no resultados medidos.

## V.04 · Primera puesta en escena (histórico)

La funda lleva el título y un sol grabado. Sus círculos anticipan los surcos del disco. La cámara se acerca al cuadrante superior del vinilo mientras una reflexión fija en el espacio se desliza sobre la superficie en rotación. Dos aperturas elípticas de borde suave descubren el texto situado detrás de la escena.

| Tiempo de la timeline | Acción |
| --- | --- |
| 0–2.65 s | Al pulsar Comenzar, la funda se desplaza a la izquierda y se inclina. El disco se extrae hacia la derecha. |
| 0.95–5.50 s | La etiqueta y los surcos giran juntos 248°. |
| 1.85–5.70 s | La cámara amplía el objeto hasta 5.6 veces su escala y se desplaza hacia los surcos. |
| 2.90–4.30 s | Los anillos SVG del propio disco recogen luz champán. |
| 4.45–6.15 s | Dos máscaras radiales abren el campo de luz hasta descubrir la dedicatoria. |
| 4.85–6.50 s | La inscripción recorre los últimos 10 px. Al terminar recibe el foco. |

El botón de omitir está disponible desde la portada y durante la secuencia. Con movimiento reducido, Comenzar abre directamente la dedicatoria. Volver a la portada prepara otra reproducción. Toda la secuencia es silenciosa.

La timeline de GSAP vive en src/premiere/sequence.ts. Sus etiquetas extract, spin, approach, light, dissolve y dedication permiten sincronizar otra capa visual en una iteración posterior. React gestiona la interacción y el foco, y el texto permanece en HTML.

### Evidencia visual

Se capturaron los estados del build local en Chromium y la transición a 390 px en WebKit para Windows. La duración programada es 6.50 s. La prueba observó el estado final entre 6.53 y 7.04 s después de la activación según el ancho y el navegador. Esta medición incluye la espera del automatizador y la captura de fotogramas.

[Demostración de escritorio](review/phase-02/estreno.webm) · [Secuencia a 390 px](review/phase-02/secuencia.jpg) · [Disolución en WebKit](review/phase-02/webkit-dissolve-390.png)


## Estreno vigente · Una edición privada para Sol

El plano comienza con la funda de cordón sobre papel marfil. El botón Comenzar ocupa el lugar de una inscripción en la cubierta. La luz entra por el lado superior izquierdo. La funda, la transparencia del disco y la marca del doblez comparten la iluminación del tríptico v04-1. La línea de madera aporta la distancia corta de cámara y la importancia visual de los cantos.

| Tiempo | Acción y continuidad |
| --- | --- |
| 0–2.25 s | La funda se aparta con una inclinación de 4°. El disco se desliza en sentido opuesto y descubre la etiqueta. |
| 0.95–4.70 s | El prensado gira 43°. El aumento de escala llega a 1.27 a los 3.80 s y vuelve a tamaño natural. La pigmentación viaja con el disco. |
| 2.25–5.75 s | La funda sale por el borde izquierdo. El disco cruza hacia la esquina superior derecha. La zona clara deja entrever el papel situado debajo. |
| 2.85–6.50 s | La hoja pasa del 76 % al tamaño de lectura y se asienta a −3°. |
| 3.50–6.20 s | La mitad superior de la carta gira desde −176° alrededor de su pliegue. La sombra cae sobre la mitad inferior y se recoge a medida que se abre. |
| 6.50 s | El foco llega a la dedicatoria. Un fragmento del vinilo permanece en el encuadre junto a la carta. |

El fondo y el control de omitir permanecen fijos. La tinta se mueve con la hoja. La dedicatoria y la firma son texto HTML. El inicio, la omisión y la repetición responden al teclado y al tacto. Con movimiento reducido se presenta directamente el papel abierto tras la activación.

[Comparativa de escritorio](review/edicion-privada/antes-despues-1280.jpg) · [Comparativa móvil](review/edicion-privada/antes-despues-390.jpg) · [Grabación](review/edicion-privada/estreno.webm)


## Fase 03 · De la carta a Snoopy (versión definitiva)

| Momento | Comportamiento implementado |
| --- | --- |
| Recorramos nuestra historia | El plano de la carta se amplía hasta 2.7 veces en 1.65 s. A los 0.32 s, una máscara de tinta con borde irregular empieza a descubrir el capítulo. El relevo termina a los 1.82 s, en la misma URL. |
| Reposo | La sombra de las ramas oscila 2.8° durante 8 s por trayecto. ScrollTrigger la pausa cuando el paisaje sale de pantalla. |
| Mantener presionado | En 850 ms, la máscara se expande desde el ramo, el recorte vuelve a su posición dentro del retrato y la dedicatoria queda disponible. Soltar después del revelado conserva la lectura. |
| Toque o teclado | Un toque en la imagen o el botón «Revelar recuerdo» abre el mismo estado. El botón permite volver al detalle. Enter y Espacio activan los controles nativos. |
| Interrupción | Un movimiento superior a 10 px, pointercancel, pérdida de captura, scroll, pérdida de foco de la ventana o pestaña oculta cancelan el gesto activo. Se permite el desplazamiento vertical y el zoom táctil. |
| Siguiente paisaje | El desplazamiento del navegador mueve el recorte y acerca las ramas de la página «Por escribir.». Se puede continuar incluso con el recuerdo cerrado. |
| Movimiento reducido | La carta da paso directamente al museo. El retrato se revela sin interpolación visual y el siguiente paisaje queda disponible por desplazamiento natural. |
| Sonido voluntario | Al activar el sonido, el revelado produce un roce corto de papel sintetizado con ruido filtrado. El contexto de audio se cierra al salir del capítulo. |

La ficha de Awwwards identifica cuatro momentos centrados en la acuarela, el poema a pantalla completa, la pulsación prolongada y el recorrido entre paisajes. En el sitio de Whyte se comprobó el desplazamiento; el estado de carga impidió observar allí la secuencia completa de la pulsación. Las curvas, la máscara y los tiempos de este museo son propios. [Experiencia](https://davidwhyte.com/experience/) · [Estudio](https://immersive-g.com/projects/david-whyte-experience/) · [Interacciones en Awwwards](https://www.awwwards.com/sites/david-whyte-experience)

El recorrido definitivo recupera la máscara original tinta.webp y los tiempos de la primera versión de la Fase 03 descritos en esta sección.

## Fase 04 · Del paisaje vino al álbum fotográfico

La secuencia avanza con el desplazamiento del navegador. El final de «Por escribir.» y el inicio de la cubierta comparten el color vino. Al entrar la cubierta, la sombra de las ramas se mueve detrás de la copia y la máscara de papel se abre. ScrollTrigger vincula el gesto al tramo que va del 98 % al 7 % de la altura visible. La copia pasa de +2° a −3° mientras recorre 38 px. Título y dedicatoria quedan quietos para su lectura.

En el frontispicio hay dos tomas consecutivas con las caras en posiciones próximas. Cuando el borde inferior de la cubierta llega al 70 % de la ventana, el papel encuadra la segunda toma. Esa misma fotografía reaparece como la primera copia del capítulo I. El campo opcional `matchFrom` del manifiesto permite editar la pareja. El botón que amplía la imagen mantiene su identidad y abre la toma visible. Las copias protagonistas recorren 30 px en profundidad con el scroll. Las demás permanecen quietas.

El índice y los pies de página llevan el foco al capítulo elegido. Con teclado el salto es inmediato. El movimiento del documento se detiene al abrir una copia. Cada pliego puede desplegarse y plegarse. La ampliación se abre de inmediato y se cierra con el control inferior o Escape. Al salir, el foco vuelve a la foto. Con movimiento reducido se muestra el encuadre de lectura, se eliminan las interpolaciones y el desplazamiento de los controles es inmediato. Las pausas duran lo que la persona decida al leer.

El cambio de paisaje y la pausa poética parten de las referencias de movimiento. Las máscaras, el corte entre dos fotos de la misma serie y los encuadres son propios del álbum. [Immersive Garden](https://immersive-g.com/projects/david-whyte-experience/) · [Interacciones documentadas por Awwwards](https://www.awwwards.com/sites/david-whyte-experience)

## Fase 05 · De la fotografía a la cinta

El último díptico conserva su encuadre. En la hoja siguiente, una franja de la foto se recoge hacia su eje y el extremo de cinta se extiende desde ese mismo punto. La bobina se asienta mientras el papel pasa por la ventana. ScrollTrigger acompaña el desplazamiento entre la llegada de la unión al borde inferior y la llegada de su base al 24 % de la ventana. La selección de pista y los controles responden de inmediato.

La traza mide la energía de la propia grabación en intervalos de 25 ms. OfflineAudioContext decodifica la pista seleccionada después de reproducirla por primera vez. La aguja lee las últimas 65 muestras según la posición del audio. En reproducción visible, el trazo se actualiza como máximo unas 24 veces por segundo. Una pausa conserva el trazo. Con movimiento reducido, sin decodificador o por encima del presupuesto de análisis (12 MiB o diez minutos) quedan el grabado fijo y la posición real del transporte. El reproductor nativo lleva el sonido por separado.

Al salir, las tres líneas grabadas se separan en puntos champán conforme avanza el scroll. El pie permite volver a las fotografías. En movimiento reducido la salida presenta los puntos ya impresos. La pausa poética y la continuidad de paisaje siguen la dirección de [Immersive Garden](https://immersive-g.com/projects/david-whyte-experience/).


## Fase 06 — De la cinta al atlas y a los surcos

El punto de partida son los tres trazados SVG de la salida sonora. Ocho guiones de cada trazo ceden su lugar a ocho estrellas. Se mide su posición sobre la curva renderizada y se aplica una máscara local en los puntos de origen al comenzar la separación. El resto de la cinta conserva su dibujo. Si la edición disponible omite el capítulo de voz, un pequeño preludio retoma esos mismos trazados al salir de «Fragmentos de nosotros».

El desplazamiento natural conduce dos tramos reversibles con ScrollTrigger. En el primero, la entrada del atlas por el borde inferior inicia la transferencia. Termina cuando el borde superior del mapa llega al 48 % de la ventana. Las tres filas tienen un pequeño desfase y una curvatura que se extingue al llegar al papel. El grabado pasa de una escala de 1.17 a 1 mientras aparecen las conexiones. Al detenerse, el atlas queda quieto para leer. La continuidad entre paisajes y la pausa para el poema proceden del estudio de la experiencia de David Whyte. [Immersive Garden](https://immersive-g.com/projects/david-whyte-experience/) · [Detalles de interacción en Awwwards](https://www.awwwards.com/sites/david-whyte-experience)

La selección abre el texto de inmediato. La luz del signo cambia en 450 ms y la lámina se acerca un 2.5 % hacia el mes elegido en 600 ms. La lectura permanece abierta hasta otra selección o el regreso a la vista general. El tramo de salida comienza cuando el pie llega al 78 % de la ventana y termina cuando el centro del disco llega al 55 %. Los mismos 24 signos se ordenan en dos surcos, con ocho marcas interiores y dieciséis exteriores. Al retroceder, recuperan sus posiciones en el mapa.

Con movimiento reducido, la cinta, la carta celeste y el disco aparecen en su composición final. El cambio de preferencia durante la visita desmonta los dos tramos y las máscaras. La lectura, las flechas y el regreso a la estrella siguen disponibles. [Empalme](review/phase-06/chromium-390-empalme.jpg) · [Demostración](review/phase-06/recorrido.webm)


## Fase 07 · Del grabado al prensado

Un solo tramo de ScrollTrigger, reversible, conduce la escena. Empieza cuando el borde superior de la coda del atlas llega al borde de la ventana, es decir, después de la composición final de la Fase 06. Termina cuando el centro del disco en reposo llega al 50 % de la ventana. El prensado se dibuja en la posición medida del disco grabado y se interpola hasta su lugar en la mesa. Al retroceder, las estrellas y el grabado reaparecen.

| Progreso del tramo | Acción |
| --- | --- |
| 0–0.18 | El vino llena el disco desde la etiqueta con una máscara radial de borde suave. El prensado gira 10° y permanece exactamente sobre el grabado, que se desvanece. Las estrellas del anillo interior y luego las del exterior se hunden cuando el frente del vino alcanza su surco. |
| 0.14–0.36 | Solo cuando el título de la coda queda bajo el disco (una columna), el título se desvanece mientras el disco desciende sobre él. Con foco de teclado dentro, permanece visible. |
| 0.18–1 | El disco desciende hacia la mesa con una curva smoothstep: sale y aterriza a la velocidad de la página. Su escala pasa de la del grabado a 1 y gira 44° más. |
| 0.5–1 | La sombra se acerca y se endurece hasta posarse junto al disco. |

Al elegir una canción, la dedicatoria aparece de inmediato. La luz de su banda cambia en 450 ms y el círculo manuscrito se traza en 380 ms. La lista, la hoja y la cubierta se desplazan con la página sin entradas propias. El disco es la única figura que se mueve. Con movimiento reducido, el disco aparece en reposo, el atlas conserva su coda y la selección no tiene transiciones. El cambio de preferencia durante la visita desmonta el tramo y devuelve a la Fase 06 sus estilos.

La reproducción de Spotify no gobierna ninguna animación. El giro del disco depende solo del desplazamiento. [Película a 390 px](review/phase-07/recorrido.webm) · [Descenso](review/phase-07/chromium-1280-descenso.jpg)


## Fase 08 · De la contraportada a la carta

Un tramo de ScrollTrigger, reversible, empieza cuando la mesa de la carta asoma por el borde inferior. Termina cuando el borde superior de la hoja llega al 14 % de la ventana.

| Progreso | Acción |
| --- | --- |
| 0.02–0.74 | La noche de la contraportada se retira hacia arriba como una cortina con borde suave. Solo cambia su transformación. La mesa y la hoja aparecen desde abajo, con el negro todavía arriba. |
| 0.30–1 | La cabeza de la hoja, doblada sobre el cuerpo, gira de −172° a 0° sobre su pliegue. La sombra del doblez se recoge. Pasada la vertical se muestra la cara escrita, con el título y la fecha. |

El estreno abría la carta en el tiempo, con el disco como cortina. Aquí el mismo papel y el mismo pliegue responden al desplazamiento y nada más se mueve: la lectura empieza sobre una hoja quieta. La posdata revela la última dedicatoria con la máscara de tinta del museo, que crece desde el inicio de la línea en 1.1 s; al terminar, la máscara desaparece. Las ramas del epílogo se asientan como en la Fase 03. Con movimiento reducido no hay cortina, la hoja aparece abierta y la posdata se lee de inmediato. «Volver al comienzo» lleva a la portada cerrada, sin reiniciar el countdown ni reproducir sonido. [Película a 390 px](review/phase-08/recorrido.webm) · [Amanecer](review/phase-08/chromium-1280-amanecer.jpg)
