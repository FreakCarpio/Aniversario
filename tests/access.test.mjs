// Private-edition middleware with synthetic keys, identities and files: no personal data.
import test from "node:test"
import assert from "node:assert/strict"
import {onRequest, release} from "../functions/_middleware.ts"

const domain = "equipo-prueba.cloudflareaccess.com", aud = "aud-prueba"
const bucket = {"carta/carta.json": "{}", "voz/primer-beso/audio": null} // filled below
const env = {ACCESS_TEAM_DOMAIN: domain, ACCESS_AUD: aud, ALLOWED_EMAILS: "sol@example.com, emi@example.com",
  MEMORIA: {get: async key => key in bucket ? {body: new Response(bucket[key]).body} : null}}
const {privateKey, publicKey} = await crypto.subtle.generateKey(
  {name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256"}, true, ["sign", "verify"])
const other = await crypto.subtle.generateKey(
  {name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256"}, true, ["sign", "verify"])
const jwk = {...await crypto.subtle.exportKey("jwk", publicKey), kid: "k1", alg: "RS256"}
globalThis.fetch = async url => {
  assert.equal(String(url), `https://${domain}/cdn-cgi/access/certs`)
  return Response.json({keys: [jwk]})
}
const b64 = value => Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url")
async function token(claims = {}, {kid = "k1", alg = "RS256", key = privateKey, at = release + 1000} = {}) {
  const now = Math.floor(at / 1000)
  const body = b64({alg, kid}) + "." + b64({iss: `https://${domain}`, aud: [aud], email: "Sol@example.com", exp: now + 600, nbf: now - 5, ...claims})
  return body + "." + Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(body))).toString("base64url")
}
const audioBytes = Uint8Array.from([0x4f, 0x67, 0x67, 0x53, ...Array.from({length: 96}, (_, i) => i)])
bucket["voz/primer-beso/audio"] = audioBytes
// Static assets: the shell, plus a decoy proving /_memoria/ is never served from the Pages upload.
const site = {"/Aniversario/": "<!doctype html>", "/Aniversario/_memoria/carta/carta.json": "SEÑUELO ESTÁTICO"}
async function call(path, {jwt, cookie, headers = {}, method = "GET", at = release + 1000, config = env} = {}) {
  const realNow = Date.now
  Date.now = () => at
  try {
    const request = new Request("https://contigo.pages.dev" + path, {method, headers: {
      ...headers, ...(jwt && {"Cf-Access-Jwt-Assertion": jwt}), ...(cookie && {Cookie: cookie})}})
    return await onRequest({request, env: config, next: async input => {
      const asset = site[new URL(input?.url ?? request.url).pathname]
      return asset ? new Response(asset, {headers: {"Cache-Control": "public, max-age=14400"}}) : new Response("no", {status: 404})
    }})
  } finally {Date.now = realNow}
}

test("sin token, firma ajena, alg none, issuer, audiencia, caducidad o correo no autorizado: 403", async () => {
  const at = release + 1000, now = Math.floor(at / 1000)
  const bad = [undefined, "a.b.c", await token({}, {key: other.privateKey}), await token({}, {alg: "none"}), await token({}, {kid: "otro"}),
    await token({iss: "https://otro.cloudflareaccess.com"}), await token({aud: ["otra"]}), await token({exp: now - 1}),
    await token({nbf: now + 3600}), await token({email: "intruso@example.com"}), await token({email: undefined})]
  for (const jwt of bad) for (const path of ["/Aniversario/", "/Aniversario/_memoria/carta/carta.json"]) {
    const response = await call(path, {jwt, at})
    assert.equal(response.status, 403, `${path} ${jwt}`)
    assert.equal(response.headers.get("Cache-Control"), "private, no-store")
  }
})

test("configuración incompleta: cerrado", async () => {
  const jwt = await token()
  for (const config of [{}, {...env, ACCESS_AUD: ""}, {...env, ALLOWED_EMAILS: " , "}])
    assert.equal((await call("/Aniversario/", {jwt, config})).status, 403)
})

test("fecha del servidor: la memoria se abre a las 06:00 UTC del 2 de diciembre", async () => {
  for (const [at, status] of [[release - 60_000, 403], [release - 1, 403], [release, 200], [release + 86400_000, 200]]) {
    const jwt = await token({}, {at})
    const shell = await call("/Aniversario/", {jwt, at})
    assert.equal(shell.status, 200, "la portada con el countdown siempre se sirve a quien está autorizado")
    const memory = await call("/Aniversario/_memoria/carta/carta.json?preview=1", {jwt, at, headers: {Date: "Thu, 03 Dec 2026 00:00:00 GMT"}})
    assert.equal(memory.status, status, String(new Date(at).toISOString()))
    assert.equal(memory.headers.get("Cache-Control"), "private, no-store")
  }
})

test("cookie CF_Authorization, métodos y rutas inexistentes", async () => {
  const jwt = await token()
  assert.equal((await call("/Aniversario/_memoria/carta/carta.json", {cookie: "otra=1; CF_Authorization=" + jwt})).status, 200)
  assert.equal((await call("/Aniversario/_memoria/carta/carta.json", {jwt, method: "POST"})).status, 405)
  assert.equal((await call("/Aniversario/_memoria/../../secreto", {jwt})).status, 404)
  assert.equal((await call("/Aniversario/_memoria/%2e%2e/secreto", {jwt})).status, 404)
  bucket["retrato.webp"] = "img"
  assert.equal((await call("/Aniversario/_memoria/retrato.webp", {jwt})).headers.get("Content-Type"), "image/webp")
  const letter = await call("/Aniversario/_memoria/carta/carta.json", {jwt})
  assert.equal(await letter.text(), "{}", "la memoria sale de R2, no de los archivos estáticos")
  assert.equal(letter.headers.get("Content-Type"), "application/json; charset=utf-8")
  assert.equal((await call("/", {jwt})).headers.get("Location"), "https://contigo.pages.dev/Aniversario/")
  assert.equal((await call("/", {})).status, 403)
  assert.equal((await call("/Aniversario/_memoria/carta/carta.json", {jwt, config: {...env, MEMORIA: undefined}})).status, 500)
})

test("audio con rangos de bytes y tipo detectado", async () => {
  const jwt = await token(), path = "/Aniversario/_memoria/voz/primer-beso/audio"
  const whole = await call(path, {jwt})
  assert.equal(whole.status, 200)
  assert.equal(whole.headers.get("Content-Type"), "audio/ogg")
  assert.equal(whole.headers.get("Accept-Ranges"), "bytes")
  assert.equal((await whole.arrayBuffer()).byteLength, 100)
  const part = await call(path, {jwt, headers: {Range: "bytes=0-1"}})
  assert.equal(part.status, 206)
  assert.equal(part.headers.get("Content-Range"), "bytes 0-1/100")
  assert.deepEqual([...new Uint8Array(await part.arrayBuffer())], [0x4f, 0x67])
  const tail = await call(path, {jwt, headers: {Range: "bytes=-4"}})
  assert.equal(tail.headers.get("Content-Range"), "bytes 96-99/100")
  const head = await call(path, {jwt, method: "HEAD", headers: {Range: "bytes=10-"}})
  assert.equal(head.status, 206)
  assert.equal(head.headers.get("Content-Length"), "90")
  const outside = await call(path, {jwt, headers: {Range: "bytes=500-"}})
  assert.equal(outside.status, 416)
  assert.equal(outside.headers.get("Cache-Control"), "private, no-store")
  assert.equal((await call("/Aniversario/_memoria/voz/otra/audio", {jwt})).status, 404)
})
