# Entrega privada: Cloudflare Pages + Access + R2 (Fase 09, 1/12/2026)

GitHub Pages es público: cualquier archivo publicado ahí se descarga con su URL, y ni el contador del cliente ni `noindex` protegen nada. Por eso la edición se divide en dos:

- **Edición pública** (GitHub Pages, `https://freakcarpio.github.io/Aniversario/`). Countdown y estreno sin contenido personal. Si se compila con `VITE_PRIVATE_URL`, a partir de las 00:00 del 2 de diciembre (CDMX) lleva a la edición privada.
- **Edición privada** (Cloudflare Pages). La aplicación compilada con `VITE_PRIVATE_EDITION=1`, protegida por Cloudflare Access con PIN de un solo uso. Un middleware de Pages Functions valida el token de Access y la fecha en el servidor. Los archivos personales viven solo en el bucket R2 `contigo-siempre-private`, que tiene el acceso público desactivado.

Nada de esto está publicado. No se hizo deploy, upload ni push.

## Arquitectura

| Pieza | Archivo | Qué hace |
| --- | --- | --- |
| Middleware | functions/_middleware.ts | Corre antes de cada petición, incluidos los archivos estáticos. Valida `Cf-Access-Jwt-Assertion` (o la cookie `CF_Authorization`): firma RS256 con las claves de `https://<equipo>.cloudflareaccess.com/cdn-cgi/access/certs`, `iss`, `aud`, `exp`, `nbf` y correo en `ALLOWED_EMAILS`. Sin token válido responde 403. Con la configuración incompleta, falla cerrado |
| Fecha | functions/_middleware.ts (`release`) | `/_memoria/*` responde 403 antes de 2026-12-02T06:00:00Z según el reloj del servidor. Ni el reloj del teléfono ni `?preview` cambian eso. La aplicación con el countdown sí se sirve antes, solo a quien está autorizado |
| Memoria privada | Enlace R2 `MEMORIA` → `contigo-siempre-private` | `/_memoria/<clave>` se lee de R2 y nunca de los archivos estáticos. Las claves validadas no admiten `..`. El audio admite rangos de bytes (206/416) con el tipo detectado |
| Cabeceras | Todas las respuestas, incluidas las de error y las parciales | `Cache-Control: private, no-store`, `X-Robots-Tag: noindex`, `nosniff`, `Referrer-Policy: same-origin` y `CORP: same-origin` en la memoria |
| Configuración | wrangler.toml | Proyecto `contigo-siempre`, salida `release-private/site` y enlace R2. Los valores sensibles van como secretos, nunca en Git |
| Publicación | scripts/build-private.mjs | Valida los manifiestos y compila `release-private/site` (39 archivos, sin texto personal) y `release-private/r2` (295 objetos). Busca frases privadas en todo lo que iría a Pages y rechaza los source maps |
| Carga a R2 | scripts/upload-r2.mjs | Lista los objetos y genera `release-private/upload-r2.sh`, que los sube con `wrangler r2 object put --remote` de cuatro en cuatro y solo cuenta los que Wrangler confirma |

La edición privada mantiene la base `/Aniversario/`, igual que GitHub Pages (`ALBUM_BASE` la cambia si hiciera falta). `/` redirige a `/Aniversario/` después de autenticar.

## Lo que dice la documentación vigente (consultada el 1/12/2026)

- **Proteger el dominio de producción `*.pages.dev`.** Activar Access desde los ajustes del proyecto solo protege las previsualizaciones: «this will only protect your preview deployments … and not your `*.pages.dev` domain». El procedimiento documentado no exige un dominio propio. Consiste en activar la política, abrir la aplicación de Access creada, quitar el comodín `*` del subdominio, guardarla (a veces hay que cambiar su nombre) y volver a activar la política para que existan dos aplicaciones: una para `contigo-siempre.pages.dev` y otra para `*.contigo-siempre.pages.dev`. [Problemas conocidos](https://developers.cloudflare.com/pages/platform/known-issues/) · [Previsualizaciones](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
- **JWT.** Cloudflare recomienda validar la cabecera `Cf-Access-Jwt-Assertion`. Las claves rotan cada seis semanas y la anterior sigue siendo válida siete días; el middleware busca por `kid` y vuelve a pedir las claves si no encuentra uno nuevo. [Validar JWT](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)
- **Middleware.** `functions/_middleware` corre «including in front of static files». Una vez que hay Functions, todas las peticiones las invocan, salvo exclusiones de `_routes.json`, y aquí no hay ninguna. Hay un ajuste **Settings > Runtime > Fail open / closed**: en «fail open», si se agota el cupo de Functions, se sirven los archivos estáticos sin pasar por el middleware. Hay que elegir **fail closed**. Aun en el peor caso, la memoria no está entre los archivos estáticos y Access sigue delante. [Enrutamiento](https://developers.cloudflare.com/pages/functions/routing/) · [Middleware](https://developers.cloudflare.com/pages/functions/middleware/)
- **Límites.** El plan Free comparte el cupo diario de Workers (el ejemplo de la documentación: 100 000 peticiones al día, reiniciado a medianoche UTC). Una visita completa hace del orden de 350 peticiones a Functions, por las fotografías. Además: 20 000 archivos y 25 MiB por archivo. [Precios de Functions](https://developers.cloudflare.com/pages/functions/pricing/) · [Límites](https://developers.cloudflare.com/pages/platform/limits/)
- **R2.** El nivel gratuito mensual ofrece 10 GB-mes de almacenamiento Standard, 1 millón de operaciones clase A y 10 millones de clase B, con salida gratuita. Estos objetos ocupan unos 39 MB. La página no dice si hace falta método de pago; el bucket ya existe. [Precios de R2](https://developers.cloudflare.com/r2/pricing/)
- **PIN.** Caduca a los 10 minutos y es de un solo uso. La página no aclara el plan ni el límite de usuarios; Alejandro ya lo configuró. [One-time PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)
- **Carga directa.** `wrangler pages deploy` sube la carpeta `functions` del directorio desde el que se ejecuta, así que se lanza desde la raíz del repositorio. [Carga directa](https://developers.cloudflare.com/pages/get-started/direct-upload/)

No se verificó en la cuenta real: el plan contratado, la aplicación de Access, la política, el AUD ni el ajuste fail open/closed.

## Pasos (cada uno requiere tu autorización)

Desde la raíz del proyecto, con Wrangler autenticado (`npx wrangler login` o `npx wrangler whoami`):

1. **Proyecto Pages.** `npx wrangler pages project create contigo-siempre --production-branch main`. Si usas otro nombre, cámbialo en wrangler.toml y en los comandos.
2. **Access.** En Zero Trust, una aplicación self-hosted para `contigo-siempre.pages.dev` y otra para `*.contigo-siempre.pages.dev`, siguiendo los pasos documentados. Política *Allow* con *Include → Emails*: el correo de Sol y el tuyo. Método de acceso: One-time PIN. Copia el **Application Audience (AUD) Tag** y el dominio del equipo (`<equipo>.cloudflareaccess.com`).
3. **Secretos** (los pide por la terminal y no quedan en archivos):
   - `npx wrangler pages secret put ACCESS_TEAM_DOMAIN --project-name contigo-siempre`
   - `npx wrangler pages secret put ACCESS_AUD --project-name contigo-siempre`
   - `npx wrangler pages secret put ALLOWED_EMAILS --project-name contigo-siempre` (los correos separados por comas)
4. **Fail closed.** Panel del proyecto → Settings → Runtime → *Fail open / closed* → **Fail closed**.
5. **Compilar.** `npm test`, después `node scripts/build-private.mjs`.
6. **Subir la memoria.** `node scripts/upload-r2.mjs` lista los objetos y genera `release-private/upload-r2.sh`. Después, `bash release-private/upload-r2.sh` los sube (295 objetos, unos minutos). Lanzar `npx` desde Node se caía en Windows con el código 0xC0000409.
7. **Publicar.** `npx wrangler pages deploy --branch main` (lee wrangler.toml y sube functions/).
8. **Comprobar sin sesión**, en una ventana privada o con curl:
   - `curl -sI https://contigo-siempre.pages.dev/Aniversario/` → redirección a `*.cloudflareaccess.com`.
   - `curl -sI https://contigo-siempre.pages.dev/Aniversario/_memoria/carta/carta.json` → redirección o 403, nunca 200.
   - Lo mismo con la URL de previsualización `https://<hash>.contigo-siempre.pages.dev/`.
   - En el panel de R2, el bucket sigue sin acceso público ni dominio r2.dev.
9. **Comprobar con sesión antes de las 00:00.** Entra con tu correo y el PIN: debe verse el countdown, y `/_memoria/…` debe responder 403. Después de las 00:00, el estreno completo.
10. **Enlace desde GitHub Pages.** `VITE_PRIVATE_URL=https://contigo-siempre.pages.dev/Aniversario/ npm run build` y publicar `dist` como hasta ahora. Esto requiere push o deploy, y por tanto tu autorización. Sin ese paso, la edición pública sigue mostrando su estreno sin contenido personal.

## Reversión y respaldo

- **Pages.** Panel → Deployments → *Rollback* a una publicación anterior. Para cortar el acceso, quitar los correos de la política de Access, o borrar el proyecto con `npx wrangler pages project delete contigo-siempre`.
- **R2.** Volver a ejecutar `bash release-private/upload-r2.sh` sobrescribe los objetos. Para retirarlos: `npx wrangler r2 object delete contigo-siempre-private/<clave> --remote`. No hay que borrar el bucket ni hacerlo público.
- **Si el middleware falla** (por ejemplo, falta un secreto), la memoria responde 403 o 500 y nada se expone. Sol vería avisos de edición privada; se corrige el secreto y no hace falta volver a compilar.
- **Respaldo local (D).** `node scripts/build-private.mjs`, después `npm run build` y `npx vite preview` en tu computadora. Muestra la edición completa en ese equipo, porque loopback lee `media-private` directamente.

## Guía de prueba en un iPhone físico

Lo emulado (WebKit para Windows en Playwright) no equivale a Safari en iOS. Nada de esta lista se ha ejecutado todavía.

1. Abre el enlace privado en Safari. Debe aparecer la pantalla de Access. Escribe el correo autorizado, recibe el PIN (caduca en 10 minutos) y entra.
2. Antes de las 00:00 se ve el countdown. Recarga cerca de las 00:00 y, al llegar, el estreno debe empezar sin que haga falta cambiar nada.
3. Recorre el museo y la galería: fotos nítidas, sin girar ni recortar caras, con desplazamiento fluido.
4. **Cintas de voz** (lo más importante de esta prueba). Pulsa «Escuchar» en cada una. Debe sonar, avanzar la barra y poder pausarse. Si no suena en iOS, el audio no llegó con la sesión. El remedio, todavía sin implementar, es un cambio pequeño en TapePlayer para cargarlo con `fetch` (que sí envía la cookie) y reproducirlo como Blob.
5. Atlas: abre varias estrellas, cambia de mes con las flechas y el selector, y comprueba la estrella 24.
6. Música: elige canciones al principio, en medio y al final de las 23. La dedicatoria debe quedar a la vista tras tocar. «Escuchar aquí» carga Spotify y «Abrir en Spotify» abre la app. Anota si la pista suena completa o un fragmento, con sesión de Spotify y sin ella.
7. Carta completa en vertical: ocho párrafos legibles, el énfasis y la cursiva visibles, ningún asterisco, firma «Tu Emi.», y «Volver al comienzo».
8. Con VoiceOver: avanza por la carta, las estrellas y las canciones, y comprueba que se anuncian.
9. Con *Reducir movimiento* activado en Ajustes → Accesibilidad, repite un recorrido corto.
