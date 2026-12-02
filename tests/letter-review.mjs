import assert from "node:assert/strict"
import {mkdir,mkdtemp,rm,writeFile} from "node:fs/promises"
import path from "node:path"
import {chromium,webkit} from "playwright"
import {preview} from "vite"
import {albumConfig} from "../vite.config.ts"
import {recordingTemplate} from "../src/voice/recordings.ts"
import {epilogue} from "../src/letter/letter.ts"

// Review of «Para mi Princesa Hermosa.». A temporary library serves a test letter, a test cassette and
// their WAV files through the real private routes: WebKit on Windows does not route <audio> requests.
// The template in media-private is checked on a second server with the normal configuration.
const output=path.resolve(process.env.REVIEW_OUTPUT ?? "docs/review/phase-08")
await mkdir(output,{recursive:true})
const sizes=[[320,740],[390,844],[430,932],[768,1024],[1280,931]]
const rows=[],errors=[]
const para=n=>`Texto de prueba ${n} para medir la lectura de la carta. No forma parte de la carta definitiva: solo sirve para comprobar la medida de la línea, el interlineado y el ritmo de los párrafos en distintos anchos de pantalla, con frases de longitud variable que se alargan un poco más de lo habitual para ver cómo respira la página.`
const letter={draft:false,date:"2 de diciembre de 2026",greeting:"Saludo de prueba:",body:[para(1),para(2),{highlight:"Fragmento destacado de prueba."},para(3),para(4)],
  signature:"Firma de prueba",postscript:"P. D. Todavía hay algo que quiero decirte…",dedication:"Dedicatoria final de prueba.",audioTitle:null,audio:true}
const paragraphs=letter.body.filter(block=>typeof block==="string")
const sample=Buffer.alloc(44+8*8000*2)
sample.write("RIFF");sample.writeUInt32LE(sample.length-8,4);sample.write("WAVEfmt ",8)
sample.writeUInt32LE(16,16);sample.writeUInt16LE(1,20);sample.writeUInt16LE(1,22)
sample.writeUInt32LE(8000,24);sample.writeUInt32LE(16000,28);sample.writeUInt16LE(2,32);sample.writeUInt16LE(16,34)
sample.write("data",36);sample.writeUInt32LE(sample.length-44,40)
const library=await mkdtemp(path.join(output,"sonda-"))
await mkdir(path.join(library,"voz"));await mkdir(path.join(library,"carta"))
await writeFile(path.join(library,"voz","primer-beso.wav"),sample)
await writeFile(path.join(library,"voz","cintas.json"),JSON.stringify(recordingTemplate.map((entry,i)=>({...entry,file:i===0?"primer-beso.wav":null}))))
await writeFile(path.join(library,"carta","pista.wav"),sample)
await writeFile(path.join(library,"carta","carta.json"),JSON.stringify({...letter,audio:"pista.wav"}))
const serve=(...dirs)=>preview({...albumConfig(...dirs),configFile:false,logLevel:"error",preview:{host:"127.0.0.1",port:0}})
const production=await serve(path.join(library,"voz"),path.join(library,"carta"))
const home=production.resolvedUrls.local[0]
const button=(page,name)=>page.getByRole("button",{name,exact:true})
const waitFrames=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)
const act=(locator,mode)=>mode==="tap"?locator.tap():mode==="key"?locator.press("Enter"):locator.click()

async function enter(page,url,{content=null}={}){
  if(content)await page.route("**/_memoria/carta/carta.json",route=>route.fulfill({json:content}))
  page.setDefaultTimeout(15000)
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
  await page.locator(".folio-3 .folio-turn").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}))
  await waitFrames(page)
  await page.locator(".letter-room .letter-body").waitFor({state:"attached"})
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(250)
}
// From the desk entering the window to the head of the letter at 14 % of it.
async function passage(page,fraction){
  await page.evaluate(fraction=>{
    const desk=document.querySelector(".letter-desk").getBoundingClientRect(),stage=document.querySelector(".letter-stage").getBoundingClientRect()
    const start=scrollY+desk.top-innerHeight,end=scrollY+stage.top-innerHeight*.14
    scrollTo({top:start+(end-start)*fraction,behavior:"instant"})
  },fraction)
  await waitFrames(page)
}
const state=page=>page.evaluate(()=>{
  const desk=document.querySelector(".letter-desk").getBoundingClientRect(),veil=document.querySelector(".letter-veil").getBoundingClientRect()
  const sheet=document.querySelector(".letter-sheet"),shown=selector=>getComputedStyle(document.querySelector(selector)).opacity
  return {veilOffset:veil.top-desk.top,veilHeight:veil.height,flap:sheet.style.getPropertyValue("--flap"),shadow:sheet.style.getPropertyValue("--fold-shadow"),
    face:shown(".flap-face"),back:shown(".flap-back")}
})
// Nothing covers a line once it is in view: not the night, not the fold.
const readable=(page,selector)=>page.locator(selector).evaluateAll(nodes=>nodes.map(node=>{
  node.scrollIntoView({block:"center",behavior:"instant"})
  const r=node.getBoundingClientRect()
  return [.3,.5,.7].every(y=>node.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height*y)))
}))

async function review(browser,name,width,height){
  const mobile=width<500, mode=mobile?"tap":width===1280?"key":"click"
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile})
  const p=await ctx.newPage()
  const shot=async stage=>{if([390,1280].includes(width))await p.screenshot({path:path.join(output,`${name}-${width}-${stage}.jpg`),quality:90})}
  try{
    await enter(p,home)
    await passage(p,0)
    let s=await state(p)
    assert.ok(Math.abs(s.veilOffset)<1 && s.flap==="-172deg" && s.face==="0" && s.back==="1","Noche sobre la mesa "+JSON.stringify(s))
    await passage(p,.5)
    s=await state(p)
    const flap=parseFloat(s.flap)
    assert.ok(s.veilOffset<-20 && s.veilOffset>-s.veilHeight && flap>-172 && flap<0,"Amanecer intermedio "+JSON.stringify(s))
    assert.equal(await overflow(p),false)
    await shot("amanecer")
    await passage(p,1)
    s=await state(p)
    // Scroll offsets round to device pixels, so the end of the passage can stop a hair short.
    assert.ok(s.veilOffset<=-s.veilHeight+1 && Math.abs(parseFloat(s.flap))<.05 && Number(s.shadow)<.001 && s.face==="1" && s.back==="0","Carta abierta "+JSON.stringify(s))
    assert.equal(await p.locator("#letter-title").evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),true)
    assert.equal(await overflow(p),false)
    await shot("carta")
    // The whole letter reads on a still page
    assert.equal(await p.locator(".letter-date").textContent(),letter.date)
    assert.equal(await p.locator(".letter-greeting").textContent(),letter.greeting)
    assert.deepEqual(await p.locator(".letter-body > p:not([class])").allTextContents(),paragraphs)
    assert.equal(await p.locator(".letter-highlight").textContent(),letter.body[2].highlight)
    assert.equal(await p.locator(".letter-signature").textContent(),letter.signature)
    assert.deepEqual(await readable(p,".letter-body > p"),Array(paragraphs.length+3).fill(true))
    // P. D.: the hidden track opens on request, by touch, mouse or keyboard
    const ps=p.locator(".letter-postscript > button")
    assert.equal(await ps.textContent(),letter.postscript)
    assert.equal(await ps.getAttribute("aria-expanded"),"false")
    assert.equal(await p.locator(".hidden-dedication").count(),0)
    await act(ps,mode)
    await p.waitForFunction(()=>document.querySelector(".letter-postscript > button").getAttribute("aria-expanded")==="true")
    assert.equal(await p.locator(".hidden-dedication").textContent(),letter.dedication)
    if(mode==="key")assert.equal(await ps.evaluate(el=>el.matches(":focus-visible")),true)
    await p.waitForFunction(()=>!document.querySelector(".letter-hidden").dataset.ink)
    await p.locator(".letter-postscript").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}))
    assert.deepEqual(await readable(p,".hidden-dedication"),[true])
    await shot("posdata")
    // The recording plays only when asked, and a voice cassette stops for it
    if(width===390){
      await p.locator(".tape-play").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}))
      await p.locator(".tape-play").click()
      await p.waitForFunction(()=>!document.querySelector(".voice-room audio").paused)
    }
    const listen=p.getByRole("button",{name:"Escuchar la pista oculta"})
    await act(listen,mode)
    await p.waitForFunction(()=>!document.querySelector(".hidden-recording audio").paused)
    if(width===390)assert.equal(await p.evaluate(()=>document.querySelector(".voice-room audio").paused),true)
    await act(p.getByRole("button",{name:"Pausar"}).last(),mode)
    await p.waitForFunction(()=>document.querySelector(".hidden-recording audio").paused)
    // Reduced motion during the visit: the night and the fold let go of their styles
    await p.emulateMedia({reducedMotion:"reduce"})
    await p.waitForFunction(()=>!document.querySelector(".letter-veil").style.transform && !document.querySelector(".letter-sheet").style.getPropertyValue("--flap"))
    await passage(p,.5)
    s=await state(p)
    assert.ok(s.veilOffset<=-s.veilHeight+1,"Sin noche con movimiento reducido")
    await p.emulateMedia({reducedMotion:"no-preference"})
    await p.waitForFunction(()=>!!document.querySelector(".letter-veil").style.transform)
    // «Por escribir.» and the end
    await p.locator(".letter-epilogue").evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}))
    assert.equal(await p.locator(".letter-epilogue p").textContent(),epilogue.years)
    assert.equal(await p.locator("#eternity-title").textContent(),epilogue.eternity+" "+epilogue.written)
    await p.waitForTimeout(150)
    await shot("eternidad")
    await p.locator(".letter-end").evaluate(el=>el.scrollIntoView({block:"end",behavior:"instant"}))
    assert.deepEqual(await p.locator(".letter-end").evaluate(el=>[el.querySelector("h2").textContent,el.querySelector(".letter-chapter").textContent,el.querySelector(".letter-next").textContent]),
      [epilogue.always+" "+epilogue.alwaysEnd,epilogue.chapter,epilogue.next])
    assert.equal(await overflow(p),false)
    await shot("final")
    // Back to the closed edition, without the countdown and without sound
    await act(button(p,"Volver al comienzo"),mode)
    await p.locator('[data-phase="cover"]').waitFor()
    await p.waitForFunction(()=>document.activeElement?.textContent==="Comenzar")
    assert.deepEqual(await p.evaluate(()=>({y:Math.round(scrollY),museum:!!document.querySelector(".museum"),letter:!!document.querySelector(".letter-room"),
      countdown:!!document.querySelector(".track-count"),sounding:[...document.querySelectorAll("audio")].some(a=>!a.paused)})),{y:0,museum:false,letter:false,countdown:false,sounding:false})
    rows.push({motor:name,width,height,mode,paragraphs:paragraphs.length,readable:true,postscript:true,recording:true,reducedMotion:true,restart:true,overflow:false})
    console.log(name,width,"correcto")
  }finally{await ctx.close()}
}

// Reduced motion from the first frame: no night, an open fold and an immediate P. D.
async function reduced(browser,name){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:"reduce"})
  try{
    await enter(p,home)
    await passage(p,0)
    const s=await state(p)
    assert.ok(s.veilOffset<=-s.veilHeight+1 && s.flap==="" && s.face==="1" && s.back==="0","Composición final "+JSON.stringify(s))
    assert.deepEqual(await readable(p,".letter-body > p"),Array(paragraphs.length+3).fill(true))
    await p.locator(".letter-postscript > button").tap()
    assert.equal(await p.locator(".letter-hidden").evaluate(el=>!el.dataset.ink),true)
    assert.equal(await p.locator(".hidden-dedication").textContent(),letter.dedication)
    return {motor:name,reducedMotion:"desde el inicio"}
  }finally{await p.close()}
}

// The template in media-private, an invalid manifest and the public edition on another host.
async function editions(browser){
  const result={}
  const template=await serve()
  let p=await browser.newPage({viewport:{width:390,height:844}})
  try{
    await enter(p,template.resolvedUrls.local[0])
    await p.locator(".letter-greeting").waitFor()
    // Fase 09: media-private now holds the definitive letter; check its state without copying any text.
    result.definitiva={greeting:!!(await p.locator(".letter-greeting").textContent()).trim(),draft:await p.locator(".letter-draft").count(),
      paragraphs:await p.locator(".letter-body > p:not(.letter-greeting):not(.letter-signature)").count(),
      postscript:await p.locator(".letter-postscript").count(),recording:await p.getByRole("button",{name:"Escuchar la pista oculta"}).count()}
    assert.deepEqual(result.definitiva,{greeting:true,draft:0,paragraphs:8,postscript:0,recording:0})
  }finally{await p.close();await new Promise(resolve=>template.httpServer.close(resolve))}
  p=await browser.newPage({viewport:{width:390,height:844}})
  try{
    await enter(p,home,{content:{draft:true,body:[]}})
    await p.getByText("Revisa el manifiesto de la carta.").waitFor()
    result.manifiestoInvalido="avisado"
  }finally{await p.close()}
  p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"})
  const url=new URL(home)
  url.hostname="edicion.localhost"
  const requests=[]
  p.on("request",request=>{if(request.url().includes("/_memoria/carta/"))requests.push(request.url())})
  try{
    await enter(p,url.href)
    await p.getByText("La carta se conserva en la edición privada.").waitFor()
    assert.equal(await p.locator(".letter-postscript").count(),0)
    await p.locator(".letter-end").evaluate(el=>el.scrollIntoView({block:"end",behavior:"instant"}))
    await button(p,"Volver al comienzo").click()
    await p.locator('[data-phase="cover"]').waitFor()
    assert.deepEqual(requests,[])
    result.edicionPublica={base:url.pathname,privateRequests:requests.length,restart:true}
  }finally{await p.close()}
  return result
}

// The hidden track route of the temporary library: ranges for Safari, and no path outside the folder.
async function route(){
  const manifest=path.join(library,"carta","carta.json")
  try{
    const base=home+"_memoria/carta/"
    const served=await (await fetch(base+"carta.json")).json()
    assert.equal(served.audio,true)
    const range=await fetch(base+"pista",{headers:{Range:"bytes=0-3"}})
    assert.equal(range.status,206);assert.equal(await range.text(),"RIFF")
    assert.equal(range.headers.get("cache-control"),"private, no-store")
    assert.equal((await fetch(base+"pista",{headers:{Range:"bytes="+sample.length+"-"}})).status,416)
    await writeFile(manifest,JSON.stringify({...letter,audio:"../fuera.wav"}))
    assert.equal((await fetch(base+"carta.json")).status,404)
    return {carta:"200",rango:"206",fueraDeRango:"416",rutaInvalida:"404"}
  }finally{await writeFile(manifest,JSON.stringify({...letter,audio:"pista.wav"}))}
}

async function film(browser){
  const viewport={width:390,height:844}
  const p=await browser.newPage({viewport,hasTouch:true})
  try{
    await enter(p,home)
    await p.locator(".record-coda").evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}))
    await waitFrames(p)
    await p.screencast.start({path:path.join(output,"recorrido.webm"),size:viewport})
    const glide=async(to,ms)=>p.evaluate(async({to,ms})=>{
      const start=scrollY
      await new Promise(resolve=>{
        const began=performance.now()
        function frame(now){
          const t=Math.max(0,Math.min(1,(now-began)/ms))
          scrollTo({top:start+(to-start)*t*t*(3-2*t),behavior:"instant"})
          if(t<1)requestAnimationFrame(frame);else resolve()
        }
        requestAnimationFrame(frame)
      })
    },{to,ms})
    const top=selector=>p.locator(selector).evaluate(el=>scrollY+el.getBoundingClientRect().top)
    await p.waitForTimeout(900)
    await glide(await top(".letter-stage")-844*.14,6200)
    await p.waitForTimeout(1400)
    await glide(await top(".letter-postscript")-300,3800)
    await p.locator(".letter-postscript > button").tap()
    await p.waitForTimeout(2200)
    await glide(await top(".letter-epilogue"),3000)
    await p.waitForTimeout(1500)
    await glide(await top(".letter-end")+120,2600)
    await p.waitForTimeout(1800)
    await p.screencast.stop()
  }finally{await p.close()}
}

try{
  assert.equal(new URL(home).pathname,"/Aniversario/")
  const extra=[]
  let checks=null
  for(const [engine,name] of [[chromium,"chromium"],[webkit,"webkit"]]){
    if(process.env.LETTER_ENGINE && name!==process.env.LETTER_ENGINE)continue
    const browser=await engine.launch()
    try{
      for(const [w,h] of sizes)await review(browser,name,w,h)
      extra.push(await reduced(browser,name))
      if(name==="chromium"){checks={...await editions(browser),ruta:await route()};await film(browser)}
    }finally{await browser.close()}
  }
  assert.deepEqual(errors,[])
  await writeFile(path.join(output,process.env.LETTER_ENGINE?process.env.LETTER_ENGINE+".json":"verificacion.json"),
    JSON.stringify({interfaz:rows,movimientoReducido:extra,ediciones:checks},null,2)+"\n")
}finally{
  await new Promise(resolve=>production.httpServer.close(resolve))
  await rm(library,{recursive:true,force:true})
}
