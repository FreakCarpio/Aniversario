# AGENTS.md — Contigo, siempre

## Contexto obligatorio
Proyecto personal de aniversario de Alejandro y Marisol (Sol), 2 años el 2 de diciembre de 2026. Idioma español de México. Antes de diseñar o programar, lee `docs/PROJECT_BRIEF.md`, `docs/DESIGN_SYSTEM.md`, `docs/MOTION_SPEC.md`, `docs/IMPLEMENTATION_PLAN.md` y `docs/DECISIONS.md`. Inspecciona `references/contigo-siempre-v03.html` y sus capturas. V03 es referencia aprobada para el countdown, no la arquitectura de producción. La experiencia de aniversario V04 es conceptual y aún no está implementada.

## Reglas de trabajo
- Mantén el concepto de vinilo y la composición y jerarquía del contador V03; no reemplaces el vinilo por un sobre. Playwrite AU SA Guides para detalles manuscritos.
- La identidad es editorial de lujo, romántica y cinematográfica; el movimiento se inspira en David Whyte Experience, sin copiar sus activos, marca o código. Evita UI genérica, tarjetas repetitivas, corazones flotantes y glassmorphism.
- Prioriza experiencia móvil Safari/iPhone, navegación accesible, foco visible, reduced motion, fallback sin WebGL, sonido activado por interacción.
- No inventes fotos, fechas de recuerdos, audios, cartas definitivas ni playlist. Usa placeholders explícitos y datos configurables. No reveles el anillo de promesa.
- Fecha objetivo fija: 2026-12-02T00:00:00-06:00 (06:00 UTC, CDMX). Para bloqueo real usa verificación del servidor y protege contenido y medios; un contador cliente o noindex no es seguridad. El modo preview es exclusivamente local/desarrollo, nunca público.
- Spotify independiente de la narrativa audiovisual; no prometas reproducción completa a Sol por la cuenta Premium del propietario. No descargues canciones ni implementes elusión de DRM. Comprueba documentación vigente antes de integrar SDK.
- Si existe una skill local emil-ui-skills, léela y úsala si es compatible. No afirmes que existe sin verificar. No instales nada fuera del proyecto sin permiso.
- Antes de cambios, revisa estado de Git y archivos existentes. No sobrescribas trabajo ajeno. No publiques, despliegues, hagas push ni expongas datos privados sin autorización explícita. Conserva las referencias.
- Implementa incrementalmente, ejecuta pruebas, documenta resultados reales y actualiza `docs/DECISIONS.md` con las decisiones nuevas. No marques tareas como verificadas sin ejecutarlas.
