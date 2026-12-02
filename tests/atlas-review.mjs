import assert from "node:assert/strict"
import {mkdir,readFile,writeFile} from "node:fs/promises"
import path from "node:path"
import {chromium,webkit} from "playwright"
import {preview} from "vite"
import {recordingTemplate} from "../src/voice/recordings.ts"
import {stars} from "../src/universe/stars.ts"
// Private texts are read at run time from the ignored manifest, never copied into the suite.
const texts=JSON.parse(await readFile("media-private/atlas/estrellas.json","utf8"))

const output=path.resolve(process.env.REVIEW_OUTPUT ?? "docs/review/phase-06")
await mkdir(output,{recursive:true})
const sizes=[[320,740],[390,844],[430,932],[768,1024],[1280,931]]
const rows=[]
const errors=[]
const options={host:"127.0.0.1",port:0}
const production=await preview({preview:options,logLevel:"error"})
const button=(page,name)=>page.getByRole("button",{name,exact:true})
const pin=(page,id)=>page.locator('[data-star="'+id+'"]')
const waitFrames=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
const sheet=".atlas-sheet"
async function scroll(page,selector,block="start"){
  await page.locator(selector).evaluate((el,block)=>el.scrollIntoView({block,behavior:"instant"}),block)
  await waitFrames(page)
}
// Isolated voice catalogue so a production build can show the actual runout even
// before delivery of the private recordings. Its single WAV is silent PCM.
const sample=Buffer.alloc(44+8*8000*2)
sample.write("RIFF");sample.writeUInt32LE(sample.length-8,4);sample.write("WAVEfmt ",8)
sample.writeUInt32LE(16,16);sample.writeUInt16LE(1,20);sample.writeUInt16LE(1,22)
sample.writeUInt32LE(8000,24);sample.writeUInt32LE(16000,28);sample.writeUInt16LE(2,32);sample.writeUInt16LE(16,34)
sample.write("data",36);sample.writeUInt32LE(sample.length-44,40)
async function enter(page,url,voice=true){
  await page.route("**/_memoria/voz/catalogo.json",route=>route.fulfill({json:voice?
    recordingTemplate.map(({id,title},i)=>({id,title,available:i===0,transcript:null})):[]}))
  await page.route("**/_memoria/voz/primer-beso/audio",route=>route.fulfill({body:sample,contentType:"audio/wav"}))
  page.setDefaultTimeout(12000)
  page.on("pageerror",error=>errors.push(error.message))
  await page.addInitScript(()=>{
    const native=Date.now.bind(Date),offset=Date.UTC(2026,11,2,6,0,5)-native()
    Date.now=()=>native()+offset
  })
  await page.goto(url)
  await button(page,"Omitir introducción").click()
  await button(page,"Recorramos nuestra historia").click()
  await page.locator(".museum.is-open").waitFor()
  await button(page,"Siguiente paisaje").click()
  await page.locator(".folio-3 .folio-turn").waitFor({state:"attached"})
  await page.locator(".folio-3 .hero-print img, .private-edition").first().waitFor({state:"attached"})
  await scroll(page,".folio-3 .folio-turn","center")
  await page.locator(sheet).waitFor({state:"attached"}).catch(async error=>{
    throw Error(JSON.stringify({errors,layout:await page.evaluate(()=>({scroll:scrollY,folio:document.querySelector(".folio-3")?.getBoundingClientRect().bottom,voice:!!document.querySelector(".voice-room"),atlas:!!document.querySelector(".atlas")}))}),{cause:error})
  })
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(300)
}
async function assertActive(p,id){
  await p.waitForFunction(id=>document.querySelector('[data-star="'+id+'"]').getAttribute("aria-pressed")==="true",id)
  assert.equal(await p.locator("#atlas-reading h3").textContent(),texts[id].title)
  assert.equal(await p.locator(".atlas-dedication").textContent(),texts[id].dedication)
}
async function review(browser,name,width,height){
  const mobile=width<500
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile})
  const p=await ctx.newPage()
  const shot=async(stage)=>{if([390,1280].includes(width))await p.screenshot({path:path.join(output,name+"-"+width+"-"+stage+".jpg"),quality:91})}
  try{
    await enter(p,production.resolvedUrls.local[0])
    assert.equal(await p.locator(".tape-tail mask circle").count(),24)
    await p.evaluate(()=>{
      const sheet=document.querySelector(".atlas"),chart=document.querySelector(".atlas-chart")
      const start=sheet.getBoundingClientRect().top-innerHeight
      const end=chart.getBoundingClientRect().top-innerHeight*.48
      scrollTo({top:scrollY+(start+end)/2,behavior:"instant"})
    })
    await waitFrames(p)
    const ink=await p.locator(".atlas-chart").evaluate(el=>Number(el.style.getPropertyValue("--atlas-ink")))
    assert.ok(ink>0 && ink<1,"Transferencia intermedia "+ink)
    await shot("empalme")
    await scroll(p,sheet)
    await p.waitForFunction(()=>Number(document.querySelector(".atlas-chart").style.getPropertyValue("--atlas-ink"))>.999)
    assert.equal(await p.locator(".atlas-star").count(),24)
    assert.equal(await p.locator(".atlas-star:disabled").count(),0)
    assert.equal(await p.locator("[data-anniversary=true]").count(),1)
    const geometry=await p.evaluate(()=>{
      const buttons=[...document.querySelectorAll(".atlas-star")]
      const boxes=buttons.map(el=>el.getBoundingClientRect())
      return {overflow:document.documentElement.scrollWidth>innerWidth,minTarget:Math.min(...boxes.flatMap(b=>[b.width,b.height])),
        covered:boxes.map((b,i)=>[document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest(".atlas-star")===buttons[i],b.y+b.height/2,i+1])
          .filter(([same,y])=>!same && y>=0 && y<innerHeight).map(row=>row[2])}
    })
    assert.equal(geometry.overflow,false)
    assert.ok(geometry.minTarget>=43.99)
    assert.deepEqual(geometry.covered,[])
    await shot("atlas")
    if(name==="chromium" && width===390){
      const client=await ctx.newCDPSession(p),before=await p.evaluate(()=>scrollY)
      await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:200,y:600}]})
      for(let y=560;y>=360;y-=40){
        await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:200,y}]})
        await p.waitForTimeout(30)
      }
      await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]})
      await p.waitForFunction(start=>scrollY>start+100,before)
      await p.waitForTimeout(550)
      await scroll(p,sheet)
      await client.detach()
    }
    const last=pin(p,24)
    await (mobile?last.tap():last.click())
    await assertActive(p,24)
    await p.waitForTimeout(470)
    await shot("aniversario")
    await button(p,"Estrella siguiente").click()
    await assertActive(p,1)
    await button(p,"Estrella anterior").click()
    await assertActive(p,24)
    await button(p,"Volver a la vista general").click()
    await p.waitForFunction(()=>document.activeElement?.dataset.star==="24")
    await last.press("Home");await assertActive(p,1)
    await pin(p,1).press("ArrowRight");await assertActive(p,2)
    await pin(p,2).press("End");await assertActive(p,24)
    await p.keyboard.press("Escape")
    await p.waitForFunction(()=>!document.querySelector(".atlas-dedication"))
    // Capture the touch/pointer view after the separate keyboard focus check.
    await pin(p,24).click()
    await button(p,"Volver a la vista general").click()
    await waitFrames(p)
    await scroll(p,".atlas-coda")
    await p.waitForFunction(()=>Number(document.querySelector(".atlas-disc").style.getPropertyValue("--grooves"))>.999)
    const ringError=await p.evaluate(()=>{
      const r=document.querySelector(".atlas-disc").getBoundingClientRect()
      return Math.max(...[...document.querySelectorAll(".atlas-star")].map((el,i)=>{
        const s=el.getBoundingClientRect()
        return Math.abs(Math.hypot(s.x+s.width/2-r.x-r.width/2,s.y+s.height/2-r.y-r.height/2)-r.width*(i%3===0?.235:.435))
      }))
    })
    assert.ok(ringError<2,"Error circular "+ringError)
    await shot("surcos")
    await p.locator(".atlas-next button").click()
    await p.waitForFunction(()=>document.activeElement?.dataset.star==="24")
    await p.emulateMedia({reducedMotion:"reduce"})
    await p.waitForFunction(()=>!document.querySelector(".atlas-star").style.transform)
    assert.equal(await p.locator(".tape-tail mask").count(),0)
    for(const star of stars){
      await p.getByLabel("Elegir un mes").selectOption(String(star.id))
      await assertActive(p,star.id)
    }
    assert.equal(await p.locator("[data-found=true]").count(),24)
    assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.getItem("contigo.atlas.discoveries.v1")).length),24)
    const ref=await pin(p,1).boundingBox()
    await p.emulateMedia({reducedMotion:"no-preference"})
    await p.waitForFunction(()=>document.querySelectorAll(".tape-tail mask circle").length===24)
    assert.ok(ref.width>=44)
    rows.push({motor:name,width,height, ...geometry,ringErrorPx:Number(ringError.toFixed(2)),monthsRead:24,touch:mobile,keyboard:true,reducedMotion:true})
    console.log(name,width,"correcto")
  }finally{await ctx.close()}
}
async function staticEdition(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"})
  const url=new URL(production.resolvedUrls.local[0])
  url.hostname="edicion.localhost"
  // A non-loopback hostname in the client follows the same media policy as Pages.
  const voiceRequests=[]
  page.on("request",request=>{if(/\/_memoria\/(voz|atlas)\//.test(request.url()))voiceRequests.push(request.url())})
  try{
    await enter(page,url.href,false)
    await page.locator(".private-edition").waitFor()
    assert.equal(await page.locator(".voice-room").count(),0)
    assert.equal(await page.locator(".atlas-seed").count(),1)
    await scroll(page,sheet)
    await pin(page,24).click()
    // Fase 09: the reasons are private; the public edition opens the month and says where its reason lives.
    await page.waitForFunction(()=>document.querySelector('[data-star="24"]').getAttribute("aria-pressed")==="true")
    assert.equal(await page.locator(".atlas-dedication").textContent(),"Su razón se conserva en la edición privada.")
    assert.equal(await page.locator("#atlas-reading h3").count(),0)
    assert.deepEqual(voiceRequests,[])
    await writeFile(path.join(output,"edicion-estatica.json"),JSON.stringify({base:url.pathname,privateGallery:false,voiceRequests,accessibleMonths:await page.locator(".atlas-star").count()},null,2)+"\n")
  }finally{await page.close()}
}
async function film(browser){
  const viewport={width:390,height:844}
  const p=await browser.newPage({viewport,hasTouch:true})
  try{
    await enter(p,production.resolvedUrls.local[0])
    await scroll(p,".voice-runout","end")
    await p.screencast.start({path:path.join(output,"recorrido.webm"),size:viewport})
    const glide=async(selector,align,ms)=>p.locator(selector).evaluate(async(el,{align,ms})=>{
      const rect=el.getBoundingClientRect(),start=scrollY
      const end=Math.min(document.documentElement.scrollHeight-innerHeight,start+rect.top-(innerHeight-rect.height)*align)
      await new Promise(resolve=>{
        const began=performance.now()
        function frame(now){
          const t=Math.max(0,Math.min(1,(now-began)/ms))
          scrollTo({top:start+(end-start)*t*t*(3-2*t),behavior:"instant"})
          if(t<1)requestAnimationFrame(frame);else resolve()
        }
        requestAnimationFrame(frame)
      })
    },{align,ms})
    await p.waitForTimeout(600)
    await glide(sheet,0,3200)
    await p.waitForTimeout(950)
    await pin(p,12).tap()
    await p.waitForTimeout(1400)
    await button(p,"Volver a la vista general").tap()
    await pin(p,24).tap()
    await p.waitForTimeout(1900)
    await glide(".atlas-coda",0,3100)
    await p.waitForTimeout(1200)
    await p.screencast.stop()
  }finally{await p.close()}
}
try{
  for(const [i,s] of stars.entries()){
    assert.equal(s.id,i+1)
    // Fase 09: the month each period began, December 2024 to November 2026
    const m=i+11
    assert.equal(s.month,(2024+Math.floor(m/12))+"-"+String(m%12+1).padStart(2,"0"))
    assert.ok(s.connections.every(n=>n!==s.id && stars.some(t=>t.id===n)))
    assert.ok(s.position.every(n=>n>0 && n<100))
  }
  assert.equal(new URL(production.resolvedUrls.local[0]).pathname,"/Aniversario/")
  for(const [engine,name] of [[chromium,"chromium"],[webkit,"webkit"]]){
    if(process.env.ATLAS_ENGINE && name!==process.env.ATLAS_ENGINE)continue
    const browser=await engine.launch()
    try{
      if(name==="chromium")await staticEdition(browser)
      if(process.env.ATLAS_STATIC_ONLY)continue
      for(const [w,h] of sizes) await review(browser,name,w,h)
      if(name==="chromium"){
        const p=await browser.newPage({reducedMotion:"reduce"})
        await enter(p,production.resolvedUrls.local[0],false)
        assert.equal(await p.locator(".voice-room").count(),0)
        assert.equal(await p.locator(".atlas-seed").count(),1)
        await scroll(p,sheet)
        await pin(p,24).click()
        await assertActive(p,24)
        await p.close()
        await film(browser)
      }
    }finally{await browser.close()}
  }
  assert.deepEqual(errors,[])
  if(!process.env.ATLAS_STATIC_ONLY)await writeFile(path.join(output,process.env.ATLAS_ENGINE?process.env.ATLAS_ENGINE+".json":"verificacion.json"),JSON.stringify(rows,null,2)+"\n")
}finally{
  await new Promise(resolve=>production.httpServer.close(resolve))
}
