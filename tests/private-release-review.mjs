// End to end: release-private/ served through functions/_middleware.ts with a synthetic Access issuer.
// Run `node scripts/build-private.mjs` first. The server clock is simulated; nothing leaves this machine.
import assert from "node:assert/strict"
import {createServer} from "node:http"
import {mkdir, readFile, stat, writeFile} from "node:fs/promises"
import path from "node:path"
import {chromium, webkit} from "playwright"
import {onRequest, release} from "../functions/_middleware.ts"

const root = path.resolve("release-private/site"), objects = path.resolve("release-private/r2")
const output = path.resolve(process.env.REVIEW_OUTPUT ?? "docs/review/phase-09/publicacion")
await mkdir(output, {recursive: true})
const domain = "equipo-prueba.cloudflareaccess.com", aud = "aud-prueba"
// Stand-in for the R2 binding, reading the objects the upload script would send.
const MEMORIA = {get: async key => {const bytes = await readFile(path.join(objects, key)).catch(() => null); return bytes && {body: new Response(bytes).body}}}
const env = {ACCESS_TEAM_DOMAIN: domain, ACCESS_AUD: aud, ALLOWED_EMAILS: "autorizada@example.com", MEMORIA}
const algorithm = {name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256"}
const {privateKey, publicKey} = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"])
const jwk = {...await crypto.subtle.exportKey("jwk", publicKey), kid: "k1"}
const realFetch = globalThis.fetch
globalThis.fetch = (input, init) => String(input) === `https://${domain}/cdn-cgi/access/certs` ? Promise.resolve(Response.json({keys: [jwk]})) : realFetch(input, init)
const b64 = value => Buffer.from(JSON.stringify(value)).toString("base64url")
async function token(email, at) {
  const body = b64({alg: "RS256", kid: "k1"}) + "." + b64({iss: `https://${domain}`, aud: [aud], email, exp: Math.floor(at / 1000) + 3600, nbf: Math.floor(at / 1000) - 5})
  return body + "." + Buffer.from(await crypto.subtle.sign(algorithm, privateKey, new TextEncoder().encode(body))).toString("base64url")
}

let serverNow = release + 5000
const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json; charset=utf-8",
  ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain"}
// Stand-in for Pages static asset serving: exact files, directory index, 404 otherwise.
async function asset(request) {
  let file = path.join(root, decodeURIComponent(new URL(request.url).pathname))
  if (!file.startsWith(root)) return new Response(null, {status: 404})
  if ((await stat(file).catch(() => null))?.isDirectory()) file = path.join(file, "index.html")
  const bytes = await readFile(file).catch(() => null)
  return bytes ? new Response(bytes, {headers: {"Content-Type": types[path.extname(file)] ?? "application/octet-stream"}}) : new Response("Not found", {status: 404})
}
const mediaLog = []
const server = createServer(async (req, res) => {
  if (req.url.endsWith("/audio")) mediaLog.push({url: req.url, cookie: /CF_Authorization=/.test(req.headers.cookie ?? ""), range: req.headers.range ?? null, agent: (req.headers["user-agent"] ?? "").slice(0, 60)})
  const realNow = Date.now
  Date.now = () => serverNow
  try {
    const request = new Request("http://" + req.headers.host + req.url, {method: req.method, headers: req.headers})
    const response = await onRequest({request, env, next: input => asset(input instanceof Request ? input : request)})
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  } finally {Date.now = realNow}
}).listen(0, "127.0.0.1")
await new Promise(done => server.once("listening", done))
const origin = `http://127.0.0.1:${server.address().port}`
const results = {}

// HTTP: identity, date gate, cache headers and ranges, as a browser without a session would see them.
const memoryPaths = ["/Aniversario/_memoria/carta/carta.json", "/Aniversario/_memoria/atlas/estrellas.json", "/Aniversario/_memoria/musica/dedicatorias.json",
  "/Aniversario/_memoria/voz/catalogo.json", "/Aniversario/_memoria/voz/primer-beso/audio", "/Aniversario/_memoria/fragmentos/f001-640.webp", "/Aniversario/_memoria/retrato.webp"]
const get = (p, headers = {}) => realFetch(origin + p, {headers, redirect: "manual"})
results.anonymous = await Promise.all(["/", "/Aniversario/", ...memoryPaths].map(async p => [p, (await get(p)).status]))
assert.ok(results.anonymous.every(([, status]) => status === 403), JSON.stringify(results.anonymous))
const intruder = await token("otra@example.com", serverNow)
results.intruder = (await get(memoryPaths[0], {Cookie: "CF_Authorization=" + intruder})).status
assert.equal(results.intruder, 403)
const gate = []
for (const at of [release - 60_000, release - 1, release, release + 60_000]) {
  serverNow = at
  const cookie = {Cookie: "CF_Authorization=" + await token("Autorizada@example.com", at)}
  const shell = await get("/Aniversario/", cookie), letter = await get(memoryPaths[0] + "?preview=1", cookie)
  gate.push({at: new Date(at).toISOString(), shell: shell.status, letter: letter.status, cache: letter.headers.get("cache-control")})
}
results.gate = gate
assert.deepEqual(gate.map(g => [g.shell, g.letter]), [[200, 403], [200, 403], [200, 200], [200, 200]])
assert.ok(gate.every(g => g.cache === "private, no-store"))
serverNow = release + 5000
const session = "CF_Authorization=" + await token("autorizada@example.com", serverNow)
results.root = (await get("/", {Cookie: session})).headers.get("location")
assert.equal(results.root, origin + "/Aniversario/")
const range = await get(memoryPaths[4], {Cookie: session, Range: "bytes=0-1023"})
results.range = {status: range.status, type: range.headers.get("content-type"), range: range.headers.get("content-range"), cache: range.headers.get("cache-control")}
assert.equal(range.status, 206)
assert.equal(results.range.type, "audio/mpeg")
for (const p of memoryPaths) assert.equal((await get(p, {Cookie: session})).status, 200, p)

// Browsers: the whole private edition with a session, after release, in Chromium and WebKit.
results.browsers = []
for (const [engine, name] of [[chromium, "chromium"], [webkit, "webkit"]]) {
  const browser = await engine.launch()
  const context = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true})
  await context.addCookies([{name: "CF_Authorization", value: session.split("=")[1], url: origin}])
  const page = await context.newPage()
  const errors = [], denied = [], audioRequests = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("request", request => {if (request.url().includes("/audio")) audioRequests.push(request.headers().range ?? "sin rango")})
  page.on("response", response => {if (response.status() >= 400 && response.url().startsWith(origin)) denied.push(response.status() + " " + new URL(response.url()).pathname)})
  await page.route("https://open.spotify.com/**", route => route.abort())
  await page.addInitScript(() => {
    const native = Date.now.bind(Date), offset = Date.UTC(2026, 11, 2, 6, 0, 5) - native()
    Date.now = () => native() + offset
  })
  await page.goto(origin + "/")
  await page.getByRole("button", {name: "Omitir introducción", exact: true}).click()
  await page.getByRole("button", {name: "Recorramos nuestra historia", exact: true}).click()
  await page.locator(".museum.is-open").waitFor()
  await page.locator(".whole-print").evaluate(img => img.complete && img.naturalWidth > 0 || new Promise(done => img.onload = done))
  await page.getByRole("button", {name: "Siguiente paisaje", exact: true}).click()
  await page.locator(".folio-3 .folio-turn").waitFor({state: "attached"})
  await page.locator(".folio-3 .folio-turn").evaluate(el => el.scrollIntoView({block: "center", behavior: "instant"}))
  await page.locator(".letter-body p").first().waitFor({state: "attached", timeout: 20000})
  const row = {engine: name,
    photos: await page.locator(".fragments img").evaluateAll(imgs => imgs.filter(img => img.naturalWidth > 0).length).catch(() => null),
    tapes: await page.locator(".voice-room").count() ? await page.locator(".voice-room button").count() : 0,
    starTexts: (await (await page.request.get(origin + "/Aniversario/_memoria/atlas/estrellas.json")).json()) && true,
    letterParagraphs: await page.locator(".letter-body > p:not(.letter-greeting):not(.letter-signature)").count(),
    songs: await page.locator(".song-list button").count()}
  await page.locator(".song-list button").nth(22).tap()
  row.lastSongDedication = !!(await page.locator(".note-dedication").textContent())?.length
  await page.locator(".atlas-controls select").selectOption("24")
  row.lastStarTitle = !!(await page.locator("#atlas-reading h3").textContent())?.length
  row.tapePlayed = await page.evaluate(() => new Promise(done => {
    const audio = new Audio("/Aniversario/_memoria/voz/suenos-contigo/audio")
    audio.muted = true
    setTimeout(() => done({error: audio.error?.code ?? null, network: audio.networkState, ready: audio.readyState}), 12000)
    audio.ontimeupdate = () => {if (audio.currentTime > .3) {audio.pause(); done(true)}}
    audio.play().catch(error => done({error: error.name}))
  }))
  row.errors = errors
  row.audioRequests = audioRequests
  row.serverMediaLog = mediaLog.splice(0)
  row.denied = denied
  await page.screenshot({path: path.join(output, name + "-390.png")})
  results.browsers.push(row)
  assert.equal(row.letterParagraphs, 8)
  assert.equal(row.songs, 23)
  assert.ok(row.lastSongDedication && row.lastStarTitle, JSON.stringify(row))
  // WebKit for Windows hands <audio> to Windows Media Foundation (user agent NSPlayer), which sends no cookies, so the
  // session cannot reach the tape there. Safari on iOS loads media through WebKit with cookies: verify on the iPhone.
  if (name === "chromium") assert.equal(row.tapePlayed, true, JSON.stringify(row))
  else row.tapeNote = "No verificable en WebKit para Windows: Media Foundation pide el audio sin cookies"
  assert.deepEqual(errors, [])
  assert.deepEqual(denied, [])
  await browser.close()
}
server.close()
await writeFile(path.join(output, "verificacion.json"), JSON.stringify(results, null, 2))
console.log(JSON.stringify(results, null, 1))
