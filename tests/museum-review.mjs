import assert from "node:assert/strict"
import {mkdir, rename} from "node:fs/promises"
import path from "node:path"
import {chromium, webkit} from "playwright"
import {preview} from "vite"

const output=path.resolve(process.env.REVIEW_OUTPUT ?? "docs/review/phase-03")
await mkdir(output,{recursive:true})
const server=await preview({preview:{host:"127.0.0.1",port:0}})
const url=server.resolvedUrls.local[0]
const errors=[]
const sizes=[[320,740],[390,844],[430,932],[768,1024],[1280,931]]
async function check(engine,name){
  const browser=await engine.launch()
  try {
    for(const [width,height] of sizes){
      const video=name==="chromium" && width===390
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<500})
      const p=await ctx.newPage()
      p.on("pageerror",e=>errors.push(String(e)))
      await p.clock.install({time:new Date("2026-12-02T06:00:03Z")})
      if(width===320)await p.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.includes("webgl")?null:original.call(this,type,...args)
        }
      })
      await p.goto(url)
      const button=text=>p.getByRole("button",{name:text,exact:true})
      const act=locator=>width<500?locator.tap():locator.press("Enter")
      if(video) {
        await act(button("Comenzar"))
        await p.locator('[data-phase="dedication"]').waitFor()
      } else await act(button("Omitir introducción"))
      await p.getByText("Para mi Princesa Hermosa.",{exact:true}).waitFor()
      const snap=async stage=>{if([390,1280].includes(width))await p.screenshot({path:path.join(output,name+"-"+stage+"-"+width+".jpg"),quality:88})}
      await snap("carta")
      await act(button("Recorramos nuestra historia"))
      await p.locator(".museum.is-entering").waitFor()
      if(video){await p.waitForTimeout(850);await snap("entrada")}
      await p.locator(".museum.is-open").waitFor()
      await p.waitForFunction(()=>[...document.querySelectorAll(".print img")].length===2 && [...document.querySelectorAll(".print img")].every(i=>i.complete && i.naturalWidth))
      assert.equal(await p.locator("#museum-title").evaluate(el=>el===document.activeElement),true)
      await p.evaluate(()=>document.fonts.ready)
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      await snap("snoopy")
      const audioAvailable = await p.evaluate(() => typeof window.AudioContext === "function")
      if (!audioAvailable) assert.equal(await button("Activar sonido del papel").count(), 0)
      if(width===390 && audioAvailable) {
        await act(button("Activar sonido del papel"))
        assert.equal(await button("Silenciar papel").getAttribute("aria-pressed"),"true")
      }
      const target=button("Recordar con Snoopy")
      const pt=await target.boundingBox()
      const x=pt.x+pt.width/2,y=pt.y+pt.height/2
      await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(300)
      if(video)await snap("pulsacion")
      await p.waitForTimeout(710);await p.mouse.up()
      await p.locator('.print[data-revealed="true"]').waitFor()
      await p.locator("#tradicion").waitFor()
      await p.waitForTimeout(350)
      await snap("tradicion")
      await act(button("Siguiente paisaje"))
      await p.waitForFunction(()=>document.querySelector(".unwritten").getBoundingClientRect().top<5)
      await snap("segundo")
      if(video)await p.waitForTimeout(550)
      await act(button("Volver a Snoopy"))
      await target.scrollIntoViewIfNeeded()
      assert.equal(await p.locator("#tradicion").isVisible(),true)
      await act(button("Volver al detalle"))
      // A real active pointer followed by cancellation must never complete the hold.
      await target.scrollIntoViewIfNeeded()
      const box=await target.boundingBox()
      await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down()
      await p.waitForTimeout(110)
      await target.dispatchEvent("pointercancel",{pointerId:1,isPrimary:true,pointerType:"mouse"})
      await p.mouse.up();await p.waitForTimeout(900)
      assert.equal(await p.locator("#tradicion").isVisible(),false)
      await act(button("Revelar recuerdo"))
      await p.locator("#tradicion").waitFor()
      if(name==="chromium" && width===390) {
        await act(button("Volver al detalle"))
        await p.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}))
        const cdp=await ctx.newCDPSession(p)
        const rect=await target.boundingBox(), tx=rect.x+rect.width/2,ty=rect.y+rect.height/2
        await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:tx,y:ty}]})
        for(let step=1;step<=8;step++) {
          await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:tx,y:ty-step*17}]})
          await p.waitForTimeout(30)
        }
        await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]})
        await p.waitForFunction(()=>scrollY>45)
        assert.equal(await p.locator("#tradicion").isVisible(),false)
        await cdp.detach()
      }
      await act(button("Volver a la carta"))
      await p.emulateMedia({reducedMotion:"reduce"})
      await act(button("Recorramos nuestra historia"))
      await p.locator(".museum.is-open").waitFor({timeout:1200})
      await button("Recordar con Snoopy").press("Space")
      await p.locator("#tradicion").waitFor()
      await act(button("Volver al detalle"))
      await act(button("Siguiente paisaje"))
      await p.waitForFunction(()=>document.querySelector(".unwritten").getBoundingClientRect().top<5)

      await ctx.close()

      console.log(name,width,"OK")
    }
  }finally{await browser.close()}
}
async function recordTour() {
  const browser=await chromium.launch()
  try{
    const viewport={width:390,height:844}
    const ctx=await browser.newContext({viewport,hasTouch:true,recordVideo:{dir:output,size:viewport}})
    const p=await ctx.newPage()
    await p.clock.install({time:new Date("2026-12-02T06:00:03Z")})
    await p.goto(url)
    await p.evaluate(()=>document.fonts.ready)
    await p.waitForTimeout(500)
    await p.getByRole("button",{name:"Comenzar"}).tap()
    await p.locator('[data-phase="dedication"]').waitFor()
    await p.waitForTimeout(900)
    await p.getByRole("button",{name:"Recorramos nuestra historia"}).tap()
    await p.locator(".museum.is-open").waitFor()
    await p.waitForTimeout(900)
    const box=await p.locator(".hold-area").boundingBox()
    const cdp=await ctx.newCDPSession(p)
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]})
    await p.waitForTimeout(1050)
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]})
    await p.locator("#tradicion").waitFor()
    await p.waitForTimeout(1800)
    await p.getByRole("button",{name:"Siguiente paisaje"}).tap()
    await p.waitForFunction(()=>document.querySelector(".unwritten").getBoundingClientRect().top<5)
    await p.waitForTimeout(900)
    const video=p.video()
    await ctx.close()
    await rename(await video.path(),path.join(output,"recorrido-completo.webm"))
  }finally{await browser.close()}
}
try{
 const media=await fetch(url+"_memoria/snoopy.webp")
 assert.equal(media.status,200)
 assert.match(media.headers.get("cache-control"),/no-store/)
 for(const [engine,name] of [[chromium,"chromium"],[webkit,"webkit"]])await check(engine,name)
 await recordTour()
 assert.deepEqual(errors,[])
}finally{await new Promise(resolve=>server.httpServer.close(resolve))}
