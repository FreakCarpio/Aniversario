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
