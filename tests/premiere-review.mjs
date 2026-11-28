import assert from "node:assert/strict"
import { mkdir, rename } from "node:fs/promises"
import path from "node:path"
import { chromium, webkit } from "playwright"
import { createServer, preview } from "vite"

const output = path.resolve(process.env.REVIEW_OUTPUT ?? "docs/review/edicion-privada")
await mkdir(output, {recursive: true})
const dev = await createServer({server: {host:"127.0.0.1",port:0}})
await dev.listen()
const production = await preview({preview:{host:"127.0.0.1",port:0}})
const devUrl = dev.resolvedUrls.local[0]
const prodUrl = production.resolvedUrls.local[0]
const sizes = [[320, 740], [390, 844], [430, 932], [768, 1024], [1280, 931]]
const errors = []

async function fits(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "horizontal overflow")
}
async function shot(page, name) {
  await page.screenshot({path:path.join(output, name+".png"),fullPage:true, animations:"disabled"})
}
async function review(engine, label) {
  const browser = await engine.launch()
  try {
    for (const [width,height] of sizes) {
      const context = await browser.newContext({viewport:{width,height}, hasTouch:width<500})
      const page = await context.newPage()
      page.on("pageerror", e => errors.push(String(e)))
      await page.clock.setFixedTime(new Date("2026-11-27T16:00:00Z"))
      await page.goto(devUrl)
      await page.locator(".track-count").waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert.deepEqual(await page.locator(".track-main strong").allTextContents(), ["04","14","00","00"])
      const loadedFamilies = await page.evaluate(async () => {
        const families = ["Playwrite AU SA Guides", "Bodoni Moda", "Manrope"]
        return Promise.all(families.map(async family => {
          const faces = await document.fonts.load(`16px "${family}"`, "Sol")
          return faces.some(face => face.status === "loaded") ? family : null
        }))
      })
      assert.deepEqual(loadedFamilies, ["Playwrite AU SA Guides", "Bodoni Moda", "Manrope"])
      await fits(page)
      if(label === "chromium") await shot(page, "countdown-"+width)
      // The approved screenshots were made with fallback fonts. Capture the same condition separately.
      if(label === "chromium" && [390,1280].includes(width)) {
        await page.addStyleTag({content:":root {--serif:Didot,'Times New Roman',serif;--sans:Arial,sans-serif;--hand:'Times New Roman',serif}"})
        await shot(page,"countdown-fallback-"+width)
      }
      await page.clock.setFixedTime(new Date("2026-12-02T05:59:42Z"))
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))
      await page.waitForFunction(() => document.querySelector(".time-digits span:last-child strong")?.textContent === "18")
      await page.clock.install({time:new Date("2026-12-02T06:00:01Z")})
      await page.goto(prodUrl)
      await page.locator('[data-phase="cover"]').waitFor()
      assert.equal(await page.locator(".demo").count(),0)
      await page.evaluate(() => document.fonts.ready)
      await fits(page)
      if(label==="chromium") await shot(page,"cover-"+width)
      const play = page.getByRole("button",{name:"Comenzar"})
      const act = button => width < 500 ? button.tap() : button.press("Enter")
      await act(play)
      const began = performance.now()
      if((label==="chromium" && [390,1280].includes(width) || label==="webkit" && width===390)) {
        for (const [name,ms] of [["extract",1750],["papel",3650],["pliegue",4700]]) {
          await page.waitForTimeout(Math.max(0, ms-(performance.now()-began)))
          await shot(page,(label==="webkit" ? "webkit-" : "")+name+"-"+width)
        }
      }
      await page.locator('[data-phase="dedication"]').waitFor({timeout:15000})
      const elapsed = (performance.now()-began)/1000
      assert.equal(await page.locator("h2").evaluate(el=>el===document.activeElement),true)
      await fits(page)
      if(label==="chromium") await shot(page,"dedication-"+width)
      await act(page.getByRole("button",{name:"Volver a la portada"}))
      await act(play)
      await act(page.getByRole("button",{name:"Omitir introducción"}))
      await page.locator('[data-phase="dedication"]').waitFor()
      await act(page.getByRole("button",{name:"Volver a la portada"}))
      await page.emulateMedia({reducedMotion:"reduce"})
      await act(play)
      await page.locator('[data-phase="dedication"]').waitFor({timeout:1000})
      console.log(label, width, "ok, reproducción observada", elapsed.toFixed(2),"s")
      await context.close()
    }
    if (label === "chromium") {
      const viewport = {width:960,height:720}
      const context = await browser.newContext({viewport,recordVideo:{dir:output,size:viewport}})
      const page = await context.newPage()
      await page.clock.install({time:new Date("2026-12-02T06:00:01Z")})
      await page.goto(prodUrl)
      await page.evaluate(()=>document.fonts.ready)
      await page.waitForTimeout(600)
      await page.getByRole("button",{name:"Comenzar"}).click()
      await page.locator('[data-phase="dedication"]').waitFor()
      await page.waitForTimeout(1100)
      const video = page.video()
      await context.close()
      await rename(await video.path(),path.join(output,"estreno.webm"))
    }
  } finally {await browser.close()}
}
try {
  if (!process.argv.includes("--webkit-only")) await review(chromium,"chromium")
  await review(webkit,"webkit")
  assert.deepEqual(errors,[])
} finally {
  await dev.close()
  await new Promise(resolve=>production.httpServer.close(resolve))
}
