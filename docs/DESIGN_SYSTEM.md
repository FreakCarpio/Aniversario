# Design system — identidad editorial

## Paleta
| Token | Valor | Uso |
|---|---|---|
| black | #090909 | fondo principal |
| warm | #181414 | superficies oscuras |
| gold | #C8AB78 | acentos champán, detalles |
| ivory | #F1E8D9 | texto principal, papel de carta |
| wine | #601B2C | etiqueta del disco y acentos |
| muted | #A59A8D | texto secundario, revisar contraste |

Tipografía: Playwrite AU SA Guides (solicitada por usuario; títulos selectivos, detalles manuscritos, firma; evaluar líneas guía y legibilidad), Bodoni Moda (titulares editoriales y números), Manrope (interfaz y textos secundarios). Fallbacks apropiados. Revisar carga real de fuentes, caracteres españoles y licencias antes de alojarlas localmente.

Composición: contraste, asimetría, espacio negativo, bordes finos, textura sutil, iluminación de estudio. Nada de UI de dashboard o tarjetas uniformes. El vinilo es motivo visual y narrativo. Imágenes reales aportadas por el usuario. Evitar renders ficticios de la pareja. Mantener coherencia entre countdown y estreno.

## Responsive y accesibilidad
Diseño móvil primero, especialmente Safari iOS. Probar 320, 390, 768 y 1280 px; sin desbordamiento. Usar HTML semántico, etiquetas, teclado, foco, contraste y controles grandes. No hacer obligatorio el long press ni depender del hover. Respetar prefers-reduced-motion. No ocultar texto esencial dentro de canvas. Control de audio visible y silencioso inicialmente.


## Fase 03 · Las cosas que guardamos (versión definitiva)

La primera obra parte de la fotografía de Sol con Snoopy y el ramo, en Nosotros-img. De esa misma toma proceden el recorte del peluche con las flores, el retrato completo y la impresión de las ramas. Se conserva suficiente contexto en el recorte para reconocer el ramo cuando se abre el encuadre.

El soporte es el papel de la edición privada. Las ramas impresas en tono café reciben luz lateral y rodean el recorte. Bodoni Moda compone el título y la dedicatoria en tinta vino. Playwrite identifica a Snoopy bajo la imagen. En escritorio, título y fotografía ocupan lados distintos de la hoja; en móvil se leen de arriba abajo, con la fotografía desplazada hacia el margen derecho. El segundo paisaje reutiliza las ramas en una página de tinta oscura, con el texto provisional «Por escribir.».

La carta de entrada lleva «Para mi Princesa Hermosa.» y la invitación «Recorramos nuestra historia». El encabezado, la dedicatoria y las alternativas al gesto son HTML. El foco de teclado subraya la palabra final del título y los botones disponen de un área de al menos 44 px de alto.

Se eligió la primera composición como definitiva. Las referencias vigentes son las capturas de escritorio y móvil de docs/review/phase-03/, anteriores a la ronda de refinamiento.
