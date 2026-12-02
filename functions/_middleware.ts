// Cloudflare Pages middleware for the private edition. It runs in front of every request, static files included,
// and fails closed: no valid Cloudflare Access token for an authorized email, no response. Before 06:00 UTC on
// 2 December (server clock) the R2 memory answers 403; the app shell with the countdown is served to authorized users.
// Docs: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/

export interface Env {
  ACCESS_TEAM_DOMAIN?: string // e.g. "your-team.cloudflareaccess.com"
  ACCESS_AUD?: string // Application Audience (AUD) tag of the Access application
  ALLOWED_EMAILS?: string // Comma-separated; set as an encrypted variable, never in Git
  MEMORIA?: {get(key: string): Promise<{body: ReadableStream} | null>} // R2 bucket contigo-siempre-private (no public access)
}
interface Context {request: Request; env: Env; next(input?: Request | string, init?: RequestInit): Promise<Response>}

// Same instant as src/config/clock.ts: 2026-12-02 00:00 in Mexico City.
export const release = Date.parse("2026-12-02T06:00:00Z")

let certs: {domain: string; at: number; keys: (JsonWebKey & {kid?: string})[]} | null = null
async function keyFor(domain: string, kid: string) {
  const fresh = certs && certs.domain === domain && Date.now() - certs.at < 3600_000
  if (!fresh || !certs!.keys.some(key => key.kid === kid)) {
    const response = await fetch(`https://${domain}/cdn-cgi/access/certs`)
    if (!response.ok) throw Error("certs")
    certs = {domain, at: Date.now(), keys: ((await response.json()) as {keys?: []}).keys ?? []}
  }
  const jwk = certs!.keys.find(key => key.kid === kid)
  return jwk && crypto.subtle.importKey("jwk", jwk, {name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"}, false, ["verify"])
}

const decode = (part: string) => Uint8Array.from(atob(part.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))
const json = (part: string) => JSON.parse(new TextDecoder().decode(decode(part)))

// Returns the authorized email, or null. Checks signature (RS256), issuer, audience, expiry, not-before and allowlist.
export async function verifyAccess(request: Request, env: Env): Promise<string | null> {
  const domain = env.ACCESS_TEAM_DOMAIN?.trim(), aud = env.ACCESS_AUD?.trim()
  const allowed = (env.ALLOWED_EMAILS ?? "").split(",").map(email => email.trim().toLowerCase()).filter(Boolean)
  if (!domain || !aud || !allowed.length) return null
  const token = request.headers.get("Cf-Access-Jwt-Assertion")
    ?? /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(request.headers.get("Cookie") ?? "")?.[1]
  const parts = token?.split(".")
  if (!parts || parts.length !== 3) return null
  try {
    const header = json(parts[0]), claims = json(parts[1])
    if (header.alg !== "RS256" || typeof header.kid !== "string") return null
    const key = await keyFor(domain, header.kid)
    if (!key || !await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decode(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]))) return null
    const now = Date.now() / 1000
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud]
    if (claims.iss !== `https://${domain}` || !audiences.includes(aud)) return null
    if (typeof claims.exp !== "number" || claims.exp <= now || (typeof claims.nbf === "number" && claims.nbf > now + 60)) return null
    const email = typeof claims.email === "string" ? claims.email.toLowerCase() : ""
    return allowed.includes(email) ? email : null
  } catch {return null}
}

// Private files live only in R2, never among the static assets; keys mirror the URL after /_memoria/.
const memoryTypes: Record<string, string> = {json: "application/json; charset=utf-8", webp: "image/webp"}
async function fromBucket(env: Env, pathname: string) {
  if (!env.MEMORIA) throw Error("Falta el enlace R2 MEMORIA")
  const key = decodeURIComponent(pathname.slice(pathname.indexOf("/_memoria/") + "/_memoria/".length))
  if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(key) || key.includes("..")) return new Response(null, {status: 404})
  const object = await env.MEMORIA.get(key)
  const type = memoryTypes[key.split(".").pop()!] ?? "application/octet-stream"
  return object ? new Response(object.body, {headers: {"Content-Type": type}}) : new Response(null, {status: 404})
}

function sealed(response: Response, memory: boolean) {
  const out = new Response(response.body, response)
  out.headers.set("Cache-Control", "private, no-store")
  out.headers.set("X-Robots-Tag", "noindex, nofollow")
  out.headers.set("X-Content-Type-Options", "nosniff")
  out.headers.set("Referrer-Policy", "same-origin")
  if (memory) out.headers.set("Cross-Origin-Resource-Policy", "same-origin")
  return out
}

const audioType = (b: Uint8Array) =>
  b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53 ? "audio/ogg" :
  b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 ? "audio/mp4" :
  b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 ? "audio/wav" : "audio/mpeg"

// Byte ranges for Safari, sliced here so the asset server's own caching or range handling never matters.
// shortcut: the whole file is read into memory; fine for voice notes of a few MB, stream it if files grow past ~20 MB.
async function audio(request: Request, response: Response) {
  if (!response.ok) return response
  const bytes = new Uint8Array(await response.arrayBuffer()), size = bytes.length
  const headers = {"Content-Type": audioType(bytes), "Accept-Ranges": "bytes"}
  const header = request.headers.get("Range")
  if (!header) return new Response(request.method === "HEAD" ? null : bytes, {headers: {...headers, "Content-Length": String(size)}})
  const range = /^bytes=(\d*)-(\d*)$/.exec(header)
  const start = !range || (!range[1] && !range[2]) ? NaN : range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
  const end = range?.[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
  if (!(start <= end && start < size)) return new Response(null, {status: 416, headers: {"Content-Range": `bytes */${size}`}})
  return new Response(request.method === "HEAD" ? null : bytes.slice(start, end + 1), {status: 206,
    headers: {...headers, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${size}`}})
}

export async function onRequest({request, env, next}: Context): Promise<Response> {
  const url = new URL(request.url)
  const memory = url.pathname.includes("/_memoria/")
  const deny = (status: number) => sealed(new Response(null, {status}), memory)
  try {
    if (!await verifyAccess(request, env)) return deny(403)
    // The edition lives under the same base as on GitHub Pages; _redirects is not relied on in front of Functions.
    if (url.pathname === "/") return sealed(Response.redirect(new URL("/Aniversario/", url).toString(), 302), false)
    if (!memory) return sealed(await next(), false)
    // The server clock decides; nothing the browser sends can open the private memory early.
    if (Date.now() < release) return deny(403)
    if (!["GET", "HEAD"].includes(request.method)) return deny(405)
    const file = await fromBucket(env, url.pathname)
    if (request.method === "HEAD" && !/\/(?:audio|pista)$/.test(url.pathname)) return sealed(new Response(null, file), true)
    return sealed(/\/(?:audio|pista)$/.test(url.pathname) ? await audio(request, file) : file, true)
  } catch {return deny(500)}
}
