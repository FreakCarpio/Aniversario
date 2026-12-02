// Builds the private edition into release-private/ (ignored by Git). Nothing is uploaded.
//   release-private/site  the app for Cloudflare Pages: no personal text or media
//   release-private/r2    the private files, keyed as the app requests them, for the R2 bucket contigo-siempre-private
// Usage: node scripts/build-private.mjs   then follow docs/PRIVATE_DELIVERY.md.
import {build} from "vite"
import {cp, mkdir, readFile, readdir, rm, stat, writeFile} from "node:fs/promises"
import path from "node:path"
import assert from "node:assert/strict"
import {validLetter, audioFile} from "../src/letter/letter.ts"
import {recordingIds, validEntry} from "../src/voice/recordings.ts"
import {songs} from "../src/music/collection.ts"
import {stars} from "../src/universe/stars.ts"

const root = path.resolve(import.meta.dirname, "..")
const media = path.join(root, "media-private")
const out = path.join(root, "release-private")
const base = process.env.ALBUM_BASE ?? "/Aniversario/"
const site = path.join(out, "site", base)
const memory = path.join(out, "r2")
const json = async file => JSON.parse(await readFile(path.join(media, file), "utf8"))
const put = async (file, data) => {
  await mkdir(path.dirname(path.join(memory, file)), {recursive: true})
  await writeFile(path.join(memory, file), typeof data === "string" || data instanceof Uint8Array ? data : JSON.stringify(data))
}
const copy = async (from, to) => {
  const info = await stat(path.join(media, from))
  assert.ok(info.isFile() && info.size > 0 && info.size < 25 * 1024 * 1024, `${from}: falta o supera 25 MiB`)
  await put(to, await readFile(path.join(media, from)))
}

// 1. Validate the private manifests before building anything.
const letter = await json("carta/carta.json")
assert.ok(validLetter(letter) && audioFile(letter.audio), "carta.json inválida")
assert.equal(letter.draft, false, "la carta sigue marcada como borrador")
const voices = await json("voz/cintas.json")
assert.ok(Array.isArray(voices) && voices.every(validEntry) && voices.length === recordingIds.length, "cintas.json inválido")
const notes = await json("musica/dedicatorias.json")
const missingNotes = songs.filter(song => !notes[song.id]?.trim())
assert.equal(missingNotes.length, 0, "faltan dedicatorias: " + missingNotes.map(song => song.order).join(", "))
const starTexts = await json("atlas/estrellas.json")
assert.ok(stars.every(star => starTexts[star.id]?.title?.trim() && starTexts[star.id]?.dedication?.trim()), "faltan textos de estrellas")
const catalog = await json("fragmentos/catalogo.json")
assert.ok(catalog.photos?.length > 0, "catálogo vacío")

// 2. Build the app with private reads enabled (no handoff URL: this is the destination).
await rm(out, {recursive: true, force: true})
process.env.VITE_PRIVATE_EDITION = "1"
delete process.env.VITE_PRIVATE_URL
await build({root, base, logLevel: "warn", build: {outDir: site, emptyOutDir: true, sourcemap: false}})

// 3. Private files, keyed by their URL after /_memoria/. Only the middleware reads them, from R2.
for (const name of ["snoopy.webp", "retrato.webp", "ramas.webp"]) await copy("museo/" + name, name)
await put("fragmentos/catalogo.json", catalog)
for (const photo of catalog.photos) for (const width of [640, 1440])
  await copy(`fragmentos/${photo.image}-${width}.webp`, `fragmentos/${photo.image}-${width}.webp`)
await put("musica/dedicatorias.json", notes)
await put("atlas/estrellas.json", starTexts)
await put("carta/carta.json", {...letter, audio: !!letter.audio})
if (letter.audio) await copy("carta/" + letter.audio, "carta/pista")
const tracks = []
for (const {id, title, file, transcript} of voices) {
  if (file) await copy("voz/" + file, `voz/${id}/audio`)
  tracks.push({id, title, available: !!file, transcript: file ? transcript : null})
}
await put("voz/catalogo.json", tracks)

// 4. Nothing personal may live in the Pages upload: scan it for private sentences and file names.
const secrets = [...Object.values(notes), ...Object.values(starTexts).flatMap(s => [s.title, s.dedication]),
  ...letter.body.map(String), letter.greeting, ...voices.flatMap(v => [v.transcript, v.file]),
  ...catalog.photos.flatMap(p => [p.source, p.alt])].filter(Boolean).map(s => String(s).slice(0, 48))
  .filter(s => s !== "Para mi Princesa Hermosa") // Star 24 shares its title with the public chapter heading
const files = (await readdir(path.join(out, "site"), {recursive: true, withFileTypes: true})).filter(entry => entry.isFile())
for (const entry of files) {
  const file = path.join(entry.parentPath, entry.name)
  assert.ok(!file.endsWith(".map"), "source map en la publicación: " + file)
  if (!/\.(js|css|html|json|txt|svg)$|_redirects$/.test(file)) continue
  const text = await readFile(file, "utf8")
  for (const secret of secrets) assert.ok(!text.includes(secret), `${path.relative(out, file)} contiene texto privado`)
}
const count = files.length
const objects = (await readdir(memory, {recursive: true, withFileTypes: true})).filter(entry => entry.isFile()).length
assert.ok(!(await readdir(site)).includes("_memoria"), "_memoria no debe publicarse como archivo estático")
assert.ok(count < 20000, "más de 20 000 archivos")
console.log(`release-private listo: ${count} archivos para Pages, ${objects} objetos para R2, ${tracks.filter(t => t.available).length} de ${tracks.length} cintas, carta ${letter.audio ? "con" : "sin"} pista de audio.`)
