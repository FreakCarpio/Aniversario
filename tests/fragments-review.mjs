import assert from "node:assert/strict"
import {mkdir, readFile, readdir, rename} from "node:fs/promises"
import path from "node:path"
import {chromium, webkit} from "playwright"
import {preview, createServer} from "vite"

const output = process.env.REVIEW_OUTPUT ?? "docs/review/phase-04"
const sizes = [[320,740],[390,844],[430,932],[768,1024],[1280,931]]
const media = "_memoria/fragmentos/"
const errors = []
const server = await preview({preview:{host:"127.0.0.1",port:0}})
const url = server.resolvedUrls.local[0]
const development = await createServer({server:{host:"127.0.0.1",port:0}})
const localCatalog = JSON.parse(await readFile("media-private/fragmentos/catalogo.json","utf8"))
const button = (p,name) => p.getByRole("button",{name,exact:true})
const activate = (el,mobile) => mobile ? el.tap() : el.press("Enter")

async function align(locator, behavior = "instant") {
  const el = await locator.elementHandle()
  await locator.evaluate((node,mode) => node.scrollIntoView({behavior:mode,block:"start"}),behavior)
  const visible = node => {
    const rect=node.getBoundingClientRect()
    return rect.top < innerHeight * .15 && rect.bottom > 0 ||
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight-2
  }
  await locator.page().waitForFunction(visible,el,{timeout:4500}).catch(async error=>{
    throw Error("Encuadre "+await locator.getAttribute("class")+" "+JSON.stringify(await locator.boundingBox()),{cause:error})
  })
}
async function enter(page, mobile, fromCover=false) {
  await page.clock.install({time:new Date("2026-12-02T06:00:05Z")})
  await page.goto(url)
  await activate(button(page,fromCover?"Comenzar":"Omitir introducción"),mobile)
  await activate(button(page,"Recorramos nuestra historia"),mobile)
  await page.locator(".museum.is-open").waitFor()
  await activate(button(page,"Siguiente paisaje"),mobile)
  await page.waitForFunction(()=>Math.abs(document.querySelector(".unwritten").getBoundingClientRect().top)<4,undefined,{timeout:6000})
    .catch(async error => {throw Error("Llegada al puente: "+JSON.stringify(await page.locator(".unwritten").boundingBox()),{cause:error})})
}
async function photoReady(locator) {
  await locator.scrollIntoViewIfNeeded()
  await locator.evaluate(async el => {await el.decode(); if (!el.naturalWidth) throw Error("copia vacía")})
}
async function review(engine,name,width,height) {
  const browser = await engine.launch()
  const mobile = width<500
  const ctx = await browser.newContext({viewport:{width,height},hasTouch:mobile})
  try {
    const p = await ctx.newPage()
    p.on("pageerror",e=>errors.push(e.message))
    const snap = async label => {
      if ([390,1280].includes(width)) await p.screenshot({path:path.join(output,`${name}-${width}-${label}.jpg`),quality:87})
    }
    await enter(p,mobile)
    if(name==="chromium" && width===390) {
      const before=await p.evaluate(()=>scrollY)
      const cdp=await ctx.newCDPSession(p)
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:240,y:620}]})
      for (let y=590;y>=350;y-=30) {
        await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:240,y}]})
        await p.waitForTimeout(22)
      }
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]})
      await p.waitForFunction(old=>window.scrollY>old+80,before)
      await cdp.detach()
    }
    await p.locator(".front-print img").waitFor({state:"attached"})
    await p.locator("#fragmentos").focus()
    await align(p.locator("#fragmentos"))
    await photoReady(p.locator(".front-print img"))
    await align(p.locator("#fragmentos"))
    await p.evaluate(()=>document.fonts.ready)
    await snap("album")
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    let total=0
    for (let id=1;id<=3;id++) {
      const section = p.locator(".folio-"+id)
      const title=p.locator("#folio-"+id)
      const next=id===1?p.getByRole("navigation",{name:"Capítulos del álbum"}).getByRole("button").first():
        p.locator(".folio-"+(id-1)+" .folio-turn button")
      await activate(next,mobile)
      await p.waitForFunction(el=>el===document.activeElement,await title.elementHandle())
      await align(title)
      await photoReady(section.locator(".hero-print img"))
      await align(title)
      await snap("capitulo-"+id)
      const hero=section.locator(".hero-print button")
      await activate(hero,mobile)
      const modal=p.getByRole("dialog")
      await modal.waitFor()
      await photoReady(modal.locator("img"))
      // Draft dedications are placeholders: the final edition shows the photograph with its title only.
      assert.ok(await p.locator("#enlargement-title").textContent())
      assert.equal(await p.locator(".enlargement-note").getByText("provisional").count(),0)
      assert.equal(await p.evaluate(()=>document.activeElement?.textContent?.includes("Cerrar")),true)
      const closeButton = button(p,"Cerrar")
      const box = await closeButton.boundingBox()
      assert.ok(box && box.y >= 0 && box.y + box.height <= height + 1,"El cierre debe quedar dentro del viewport")
      if(id===2) {
        await p.waitForTimeout(220)
        await snap("ampliacion")
      }
      if(mobile) await button(p,"Cerrar").tap()
      else await p.keyboard.press("Escape")
      await p.waitForFunction(el=>!document.querySelector("dialog[open]") && document.activeElement===el,await hero.elementHandle())
      const fold=section.locator(".fold-toggle")
      await activate(fold,mobile)
      await section.locator(".contact-prints").waitFor()
      total+=await section.locator(".album-print").count()
      assert.ok(await section.locator(".contact-prints .album-print").count()>0)
      if(id===1) {
        const end=section.locator(".contact-prints button").last()
        await activate(end,mobile)
        await photoReady(p.getByRole("dialog").locator("img"))
        await button(p,"Cerrar").click()
        await p.waitForFunction(el=>!document.querySelector("dialog[open]") && document.activeElement===el,await end.elementHandle())
      }
      await activate(fold,mobile)
      await section.locator(".contact-prints").waitFor({state:"detached"})
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    }
    assert.equal(total,localCatalog.photos.length)
    await p.emulateMedia({reducedMotion:"reduce"})
    await p.waitForFunction(()=>getComputedStyle(document.querySelector(".front-print .print-mount")).maskImage==="none" &&
      getComputedStyle(document.querySelector(".hero-print")).transform==="none")
    await activate(button(p,"Volver al inicio del álbum"),mobile)
    await p.waitForFunction(()=>Math.abs(document.getElementById("fragmentos").getBoundingClientRect().top)<3,undefined,{timeout:6000})
      .catch(async error=>{throw Error("Regreso al álbum "+JSON.stringify(await p.evaluate(()=>({
        top:document.getElementById("fragmentos").getBoundingClientRect().top,focus:document.activeElement?.id,scrollY
      }))),{cause:error})})
    assert.equal(await p.locator(".front-print .print-mount").evaluate(el=>getComputedStyle(el).maskImage),"none")
    if(width===320) {
      await p.route("**/_memoria/fragmentos/catalogo.json",route=>route.fulfill({status:404,body:""}))
      await enter(p,mobile)
      await align(p.locator("#fragmentos"))
      await p.getByText("Las fotografías y sus dedicatorias se conservan en la edición privada.").waitFor()
      assert.equal(await p.locator(".fragments .album-print").count(),0)
      assert.equal(await p.locator(".folio-spread h3").count(),3)
    }
    console.log(name,width,total,"tomas OK")
  } finally {await ctx.close();await browser.close()}
}

async function recordTour() {
  const browser=await chromium.launch()
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,recordVideo:{dir:output,size:{width:390,height:844}}})
  try {
    const p=await ctx.newPage()
    await enter(p,true,true)
    await p.waitForTimeout(700)
    const show=async loc=>{await align(loc,"smooth");await p.waitForTimeout(850)}
    await show(p.locator("#fragmentos"))
    for(const id of [1,2,3]){
      const s=p.locator(".folio-"+id)
      await show(s.locator(".spread-title"))
      await show(s.locator(".hero-print"))
      await s.locator(".hero-print button").tap()
      await photoReady(p.getByRole("dialog").locator("img"))
      await p.waitForTimeout(1250)
      await button(p,"Cerrar").tap()
      await show(s.locator(".album-diptych"))
      if(id===1) {
        await s.locator(".fold-toggle").tap()
        await show(s.locator(".contact-prints"))
        await s.locator(".fold-toggle").tap()
      }
    }
    await show(p.locator(".folio-3 .folio-turn"))
    const film=p.video()
    await ctx.close()
    await rename(await film.path(),path.join(output,"recorrido-completo.webm"))
  } finally {await browser.close()}
}
try {
  await mkdir(output,{recursive:true})
  assert.equal(new URL(url).pathname,"/Aniversario/")
  await development.listen()
  const dev=development.resolvedUrls.local[0]
  for(const denied of ["media-private/fragmentos/catalogo.json","docs/review/phase-03/chromium-carta-390.jpg",
    "docs/review/phase-04/regresion/museo/chromium-carta-390.jpg","Nosotros-img/"+encodeURIComponent(localCatalog.photos[0].source)]) {
    assert.ok([403,404].includes((await fetch(dev+denied)).status),denied)
  }
  const cat=await fetch(url+media+"catalogo.json")
  assert.equal(cat.status,200)
  assert.match(cat.headers.get("cache-control"),/no-store/)
  for (const photo of localCatalog.photos) {
    for (const width of [640,1440]) {
      const result=await fetch(url+media+photo.image+"-"+width+".webp",{method:"HEAD"})
      assert.equal(result.status,200)
    }
  }
  const files=await readdir("dist",{recursive:true})
  assert.ok(!files.some(f=>/catalogo|f\d{3}-(640|1440)|Nosotros-img|media-private/i.test(f)))
  for(const [engine,name] of [[chromium,"chromium"],[webkit,"webkit"]])
    for(const [w,h] of sizes) await review(engine,name,w,h)
  await recordTour()
  assert.deepEqual(errors,[])
} finally {await development.close();await new Promise(resolve=>server.httpServer.close(resolve))}

