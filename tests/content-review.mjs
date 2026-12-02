// Fase 09: the definitive content, read from the ignored private manifests at run time (never copied here).
// Covers the 23 songs, the 24 stars, the whole letter, the voice routes and a Spotify outage, in Chromium and WebKit.
// Evidence (with private text) goes to docs/review/phase-09, which Git ignores.
import assert from "node:assert/strict"
import {mkdir, readFile, writeFile} from "node:fs/promises"
import path from "node:path"
import {chromium, webkit} from "playwright"
import {preview} from "vite"
import {songs, playlist} from "../src/music/collection.ts"
import {stars, monthName} from "../src/universe/stars.ts"

const output = path.resolve(process.env.REVIEW_OUTPUT ?? "docs/review/phase-09/contenido")
await mkdir(output, {recursive: true})
const read = file => readFile("media-private/" + file, "utf8").then(JSON.parse)
const notes = await read("musica/dedicatorias.json"), texts = await read("atlas/estrellas.json"), letter = await read("carta/carta.json")
const strip = text => text.replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g, "$1$2")
const sizes = [[320, 740], [390, 844], [430, 932], [768, 1024], [1280, 931]]
const server = await preview({preview: {host: "127.0.0.1", port: 0}, logLevel: "error"})
const url = server.resolvedUrls.local[0]
const rows = [], errors = []
const ordered = [...songs].sort((a, b) => a.order - b.order)

async function enter(page) {
  page.setDefaultTimeout(15000)
  page.on("pageerror", error => errors.push(error.message))
  await page.route("https://open.spotify.com/**", route => route.abort()) // Spotify down: the rest must work
  await page.addInitScript(() => {
    const native = Date.now.bind(Date), offset = Date.UTC(2026, 11, 2, 6, 0, 5) - native()
    Date.now = () => native() + offset
  })
  await page.goto(url)
  await page.getByRole("button", {name: "Omitir introducción", exact: true}).click()
  await page.getByRole("button", {name: "Recorramos nuestra historia", exact: true}).click()
  await page.locator(".museum.is-open").waitFor()
  await page.getByRole("button", {name: "Siguiente paisaje", exact: true}).click()
  await page.locator(".folio-3 .folio-turn").waitFor({state: "attached"})
  await page.locator(".folio-3 .folio-turn").evaluate(el => el.scrollIntoView({block: "center", behavior: "instant"}))
  await page.locator(".letter-body p").first().waitFor({state: "attached", timeout: 20000})
  await page.evaluate(() => document.fonts.ready)
}
const inView = locator => locator.evaluate(el => {const r = el.getBoundingClientRect(); return r.top >= -1 && r.top < innerHeight - 20})

async function review(engine, name, width, height, reducedMotion = "no-preference") {
  const touch = width <= 430
  const context = await engine.newContext({viewport: {width, height}, hasTouch: touch, isMobile: touch && name === "chromium", reducedMotion})
  const page = await context.newPage()
  const row = {engine: name, width, reducedMotion}
  try {
    await enter(page)
    // Atlas: every month, title and reason, in order, via the month picker.
    await page.locator(".atlas-sheet").scrollIntoViewIfNeeded()
    assert.equal(await page.locator(".atlas-colophon span").nth(1).textContent(), "Diciembre 2024 — Noviembre 2026")
    for (const star of stars) {
      await page.locator(".atlas-controls select").selectOption(String(star.id))
      await page.waitForFunction(id => document.querySelector(`[data-star="${id}"]`)?.getAttribute("aria-pressed") === "true", star.id)
      assert.equal(await page.locator("#atlas-reading h3").textContent(), texts[star.id].title)
      assert.equal(await page.locator(".atlas-dedication").textContent(), texts[star.id].dedication)
      assert.equal(await page.locator(".atlas-date").textContent(), monthName(star) + (star.id === 24 ? " · Segundo aniversario" : ""))
    }
    row.stars = stars.length
    assert.equal(monthName(stars[0]), "diciembre de 2024")
    assert.equal(monthName(stars[23]), "noviembre de 2026")
    // Music: all 23 songs, by tap (phones) or click, with the full private dedication visible after choosing.
    await page.locator(".record-room .liner").scrollIntoViewIfNeeded()
    const buttons = page.locator(".song-list button")
    assert.equal(await buttons.count(), 23)
    let hidden = 0
    for (const [i, song] of ordered.entries()) {
      await buttons.nth(i).scrollIntoViewIfNeeded()
      touch ? await buttons.nth(i).tap() : await buttons.nth(i).click()
      assert.equal(await buttons.nth(i).getAttribute("aria-pressed"), "true")
      assert.equal(await page.locator(".liner-note h3").textContent(), song.title)
      assert.equal(await page.locator(".note-dedication").textContent(), notes[song.id])
      await page.waitForTimeout(30)
      if (!await inView(page.locator(".note-dedication"))) hidden++
    }
    row.songs = 23
    row.noteOutOfViewAfterChoosing = hidden
    // Keyboard: Enter on the last song from focus.
    await buttons.nth(0).focus()
    await page.keyboard.press("Enter")
    assert.equal(await page.locator(".note-dedication").textContent(), notes[ordered[0].id])
    assert.equal(await page.locator(".liner-colophon a").getAttribute("href"), playlist.url)
    assert.equal(await page.locator(".liner-colophon").getByText("Selección provisional").count(), 0)
    // Spotify unreachable: the sheet offers to retry and the direct link, nothing else breaks.
    await page.locator(".listen-open").click()
    await page.getByText("Spotify no respondió en esta página. Puedes abrir la canción en Spotify.").waitFor({timeout: 20000})
    assert.equal(await page.locator(".listen a").getAttribute("href"), ordered[0].spotifyUrl)
    // Letter: the eight paragraphs in full, emphasis as markup, no literal asterisks, no draft marks, no P. D. yet.
    await page.locator(".letter-body").scrollIntoViewIfNeeded()
    const body = page.locator(".letter-body > p:not(.letter-greeting):not(.letter-signature):not(.letter-private)")
    assert.equal(await body.count(), 8)
    assert.deepEqual(await body.allTextContents(), letter.body.map(strip))
    assert.equal(await page.locator(".letter-greeting").textContent(), "Mi Sol,")
    assert.equal(await page.locator(".letter-signature").textContent(), "Tu Emi.")
    assert.equal(await page.locator(".letter-date").textContent(), "2 de diciembre de 2026")
    assert.equal(await page.locator(".letter-body strong").textContent(), /\*\*([^*]+)\*\*/.exec(letter.body.join(" "))[1])
    assert.equal(await page.locator(".letter-body p em").textContent(), "La Familia: Una Proclamación para el Mundo")
    assert.ok(!(await page.locator(".letter-body").textContent()).includes("*"))
    assert.equal(await page.locator(".letter-draft, .letter-postscript").count(), 0)
    assert.equal(await page.locator(".letter-body p span").count(), 0, "no letter-by-letter spans")
    // Readable: each paragraph inside the viewport width and the sheet, and the sheet grows with the text.
    const layout = await page.evaluate(() => {
      const sheet = document.querySelector(".letter-sheet").getBoundingClientRect()
      const ps = [...document.querySelectorAll(".letter-body p")].map(p => p.getBoundingClientRect())
      return {overflow: document.documentElement.scrollWidth - innerWidth, sheetBottom: sheet.bottom, lastBottom: Math.max(...ps.map(r => r.bottom)),
        widest: Math.max(...ps.map(r => r.right)), sheetRight: sheet.right, fontSize: parseFloat(getComputedStyle(document.querySelector(".letter-body p")).fontSize)}
    })
    assert.ok(layout.overflow <= 0, "desbordamiento horizontal " + layout.overflow)
    assert.ok(layout.lastBottom <= layout.sheetBottom + 1 && layout.widest <= Math.min(width, layout.sheetRight) + 1, JSON.stringify(layout))
    assert.ok(layout.fontSize >= 16, "letra de la carta " + layout.fontSize)
    row.letterFontPx = layout.fontSize
    // Every line can come into view: scroll each paragraph and check nothing covers its centre.
    for (let i = 0; i < 8; i++) {
      await body.nth(i).evaluate(el => el.scrollIntoView({block: "center", behavior: "instant"}))
      await page.waitForTimeout(60)
      const covered = await body.nth(i).evaluate(el => {
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2))
        const top = document.elementFromPoint(x, y)
        return !(top === el || el.contains(top))
      })
      assert.ok(!covered, `párrafo ${i + 1} cubierto`)
    }
    if (width === 390 || width === 320 || width === 430) {
      await page.locator(".letter-sheet").screenshot({path: path.join(output, `${name}-${width}${reducedMotion === "reduce" ? "-reducido" : ""}-carta.png`)})
    }
    // Return to the beginning still works.
    await page.getByRole("button", {name: "Volver al comienzo"}).click()
    await page.getByRole("button", {name: "Comenzar", exact: true}).waitFor()
    row.ok = true
  } catch (error) {
    row.ok = false
    row.error = String(error.message).slice(0, 400)
    await page.screenshot({path: path.join(output, `fallo-${name}-${width}.png`)}).catch(() => {})
  }
  rows.push(row)
  console.log(JSON.stringify(row))
  await context.close()
}

// Voice routes against the real files: catalogue, ranges and type.
const catalog = await (await fetch(url + "_memoria/voz/catalogo.json")).json()
const voice = {available: catalog.filter(t => t.available).length, transcripts: catalog.filter(t => t.transcript).length, ranges: []}
for (const track of catalog.filter(t => t.available)) {
  const response = await fetch(url + `_memoria/voz/${track.id}/audio`, {headers: {Range: "bytes=0-3"}})
  voice.ranges.push({id: track.id, status: response.status, type: response.headers.get("content-type"), range: response.headers.get("content-range")})
}
assert.equal(voice.available, 3)
assert.ok(voice.ranges.every(r => r.status === 206 && r.type === "audio/mpeg" && r.range.startsWith("bytes 0-3/")), JSON.stringify(voice.ranges))

for (const [engine, name] of [[chromium, "chromium"], [webkit, "webkit"]]) {
  const browser = await engine.launch()
  // Each real tape decodes and advances in this engine (muted; the app itself never autoplays).
  const probe = await browser.newPage()
  await probe.goto(url)
  voice[name] = await probe.evaluate(ids => Promise.all(ids.map(id => new Promise(done => {
    const audio = new Audio(`_memoria/voz/${id}/audio`)
    audio.muted = true
    const timer = setTimeout(() => done({id, played: false, error: audio.error?.code ?? null}), 8000)
    audio.ontimeupdate = () => {if (audio.currentTime > .3) {clearTimeout(timer); audio.pause(); done({id, played: true, duration: Math.round(audio.duration * 10) / 10})}}
    audio.play().catch(error => {clearTimeout(timer); done({id, played: false, error: error.name})})
  }))), catalog.map(t => t.id))
  assert.ok(voice[name].every(t => t.played), JSON.stringify(voice[name]))
  await probe.close()
  for (const [width, height] of sizes) await review(browser, name, width, height)
  await review(browser, name, 390, 844, "reduce")
  await browser.close()
}
await server.close()
await writeFile(path.join(output, "verificacion.json"), JSON.stringify({rows, voice, errors}, null, 2))
console.log(JSON.stringify({voice, errors: errors.length, failed: rows.filter(r => !r.ok).length}))
if (rows.some(r => !r.ok) || errors.length) process.exitCode = 1
