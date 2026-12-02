import assert from "node:assert/strict"
import {mkdir,writeFile} from "node:fs/promises"
import path from "node:path"
import {chromium,webkit} from "playwright"
import {preview} from "vite"
import {recordingTemplate} from "../src/voice/recordings.ts"
import {playlist,provisional,songs} from "../src/music/collection.ts"

// Interface review of «Así suena nuestro amor». The Spotify iFrame API is replaced by a
// local double so the matrix is deterministic; SPOTIFY_REAL=1 adds the official embed over the network.
const output=path.resolve(process.env.REVIEW_OUTPUT ?? "docs/review/phase-07")
await mkdir(output,{recursive:true})
const sizes=[[320,740],[390,844],[430,932],[768,1024],[1280,931]]
const ordered=[...songs].sort((a,b)=>a.order-b.order)
const apiUrl="https://open.spotify.com/embed/iframe-api/v1"
const privateNote="Prueba local de una dedicatoria privada."
const rows=[],errors=[]
const production=await preview({preview:{host:"127.0.0.1",port:0},logLevel:"error"})
const button=(page,name)=>page.getByRole("button",{name,exact:true})
const waitFrames=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)

const sample=Buffer.alloc(44+8*8000*2)
sample.write("RIFF");sample.writeUInt32LE(sample.length-8,4);sample.write("WAVEfmt ",8)
sample.writeUInt32LE(16,16);sample.writeUInt16LE(1,20);sample.writeUInt16LE(1,22)
sample.writeUInt32LE(8000,24);sample.writeUInt32LE(16000,28);sample.writeUInt16LE(2,32);sample.writeUInt16LE(16,34)
sample.write("data",36);sample.writeUInt32LE(sample.length-44,40)

// Same contract as the official API: it replaces the target with an iframe and reports ready.
const fakeApi=`(()=>{window.__fake={loads:[],pauses:0,controller:null}
setTimeout(()=>window.onSpotifyIframeApiReady({createController(target,options,created){
  const frame=document.createElement("iframe")
  frame.setAttribute("allow","autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture")
  frame.setAttribute("width","100%");frame.setAttribute("height",options.height);frame.setAttribute("src","about:blank")
  target.parentElement.replaceChild(frame,target)
  const listeners={}
  const controller={loadEntity(uri){window.__fake.loads.push(uri)},pause(){window.__fake.pauses++},destroy(){frame.remove()},
    addListener(event,handler){(listeners[event]??=[]).push(handler)},emit(event,data){(listeners[event]??[]).forEach(h=>h({data}))}}
  window.__fake.controller=controller;window.__fake.loads.push(options.uri)
  created(controller)
  if(!window.__silentEmbed)setTimeout(()=>controller.emit("ready",{}),60)
}}),40)})()`

async function enter(page,url,{voice=true,spotify="fake",sink=errors}={}){
  await page.route("**/_memoria/voz/catalogo.json",route=>route.fulfill({json:voice?
    recordingTemplate.map(({id,title},i)=>({id,title,available:i===0,transcript:null})):[]}))
  await page.route("**/_memoria/voz/primer-beso/audio",route=>route.fulfill({body:sample,contentType:"audio/wav"}))
  await page.route("**/_memoria/musica/dedicatorias.json",route=>route.fulfill({json:{[ordered[1].id]:privateNote}}))
  if(spotify==="fake")await page.route(apiUrl,route=>route.fulfill({body:fakeApi,contentType:"text/javascript"}))
  if(spotify==="offline")await page.route("https://open.spotify.com/**",route=>route.abort())
  page.setDefaultTimeout(15000)
  page.on("pageerror",error=>sink.push(error.message))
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
  await page.locator(".record-room .song-list button").first().waitFor({state:"attached"})
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(250)
}
// Scroll to a fraction of the passage: from the coda at the top of the window to the record at rest.
async function passage(page,fraction){
  await page.evaluate(fraction=>{
    const coda=document.querySelector(".atlas-coda").getBoundingClientRect(),home=document.querySelector(".record-home").getBoundingClientRect()
    const start=scrollY+coda.top,end=scrollY+home.top+home.height/2-innerHeight/2
    scrollTo({top:start+(end-start)*fraction,behavior:"instant"})
  },fraction)
  await waitFrames(page)
}
const discOffset=page=>page.evaluate(()=>{
  const a=document.querySelector(".atlas-disc").getBoundingClientRect(),r=document.querySelector(".record-disc").getBoundingClientRect()
  return {dx:r.left+r.width*336/674-(a.left+a.width/2),dy:r.top+r.height*338/682-(a.top+a.height/2),ratio:r.width*667/674/a.width}
})
async function choose(page,index,mobile){
  const target=page.locator(".song-list button").nth(index)
  await (mobile?target.tap():target.click())
  await page.waitForFunction(i=>document.querySelectorAll(".song-list button")[i].getAttribute("aria-pressed")==="true",index)
  assert.equal(await page.locator(".liner-note h3").textContent(),ordered[index].title)
  assert.equal(await page.locator(`.record-band[data-active=true]`).count(),1)
}

async function review(browser,name,width,height){
  const mobile=width<500
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile})
  const p=await ctx.newPage()
  const shot=async stage=>{if([390,1280].includes(width))await p.screenshot({path:path.join(output,`${name}-${width}-${stage}.jpg`),quality:90})}
  try{
    await enter(p,production.resolvedUrls.local[0])
    await passage(p,0)
    assert.equal(await p.locator(".record-flight").evaluate(el=>el.style.getPropertyValue("--fill")),"0")
    assert.equal(await p.locator(".atlas-disc").evaluate(el=>el.style.opacity),"")
    // While the wine fills the engraving, the pressing sits exactly on it.
    await passage(p,.09)
    const fill=await p.locator(".record-flight").evaluate(el=>Number(el.style.getPropertyValue("--fill")))
    assert.ok(fill>.2 && fill<.8,"Revelado intermedio "+fill)
    const locked=await discOffset(p)
    assert.ok(Math.abs(locked.dx)<1.5 && Math.abs(locked.dy)<1.5 && Math.abs(locked.ratio-1)<.01,"Disco sobre el grabado "+JSON.stringify(locked))
    assert.equal(await overflow(p),false)
    await shot("revelado")
    await passage(p,.6)
    assert.equal(await p.locator(".atlas-disc").evaluate(el=>el.style.opacity),"0")
    assert.equal(await p.locator(".atlas-star").evaluateAll(stars=>stars.every(star=>star.style.opacity==="0")),true)
    assert.equal(await overflow(p),false)
    await shot("descenso")
    await passage(p,1)
    const landed=await p.evaluate(()=>{
      const h=document.querySelector(".record-home").getBoundingClientRect(),r=document.querySelector(".record-disc").getBoundingClientRect()
      return Math.max(Math.abs(h.x-r.x),Math.abs(h.y-r.y),Math.abs(h.width-r.width))
    })
    assert.ok(landed<1,"Disco en reposo "+landed)
    assert.equal(await overflow(p),false)
    await shot("album")
    // Liner notes
    assert.equal(await p.locator(".song-list button").count(),ordered.length)
    assert.equal(await p.locator(".song-list [aria-pressed=true]").count(),0)
    assert.equal(await p.locator(".liner-colophon").getByText("Selección provisional").count(),provisional?1:0)
    await choose(p,0,mobile)
    assert.equal(await p.locator(".note-pending").textContent(),"Dedicatoria por escribir.")
    const open=p.getByRole("link",{name:/Abrir en Spotify/})
    assert.equal(await open.getAttribute("href"),ordered[0].spotifyUrl)
    assert.equal(await open.getAttribute("target"),"_blank")
    assert.match(await open.getAttribute("rel"),/noopener/)
    assert.equal(await p.locator("iframe").count(),0,"Spotify solo carga bajo demanda")
    // Keyboard: Enter and Space on the native buttons, with a visible focus ring
    await p.locator(".song-list button").nth(1).press("Enter")
    await p.waitForFunction(()=>document.querySelectorAll(".song-list button")[1].getAttribute("aria-pressed")==="true")
    assert.equal(await p.locator(".note-dedication").textContent(),privateNote)
    assert.equal(await p.locator(".song-list button").nth(1).evaluate(el=>el.matches(":focus-visible")),true)
    await p.locator(".song-list button").nth(2).press("Space")
    await p.waitForFunction(()=>document.querySelectorAll(".song-list button")[2].getAttribute("aria-pressed")==="true")
    assert.equal(await p.locator(".liner-note h3").textContent(),ordered[2].title)
    await p.waitForTimeout(500)
    await shot("seleccion")
    // Official player on demand: one iframe that keeps Spotify's permissions and follows the selection
    await (mobile?button(p,"Escuchar aquí").tap():button(p,"Escuchar aquí").click())
    await p.locator(".spotify-slot iframe").waitFor()
    await p.waitForFunction(()=>!document.querySelector(".listen-open"))
    const frame=await p.locator(".spotify-slot iframe").evaluate(el=>({allow:el.getAttribute("allow"),title:el.getAttribute("title"),width:el.getBoundingClientRect().width}))
    assert.match(frame.allow,/encrypted-media/)
    assert.equal(frame.title,"Reproductor de Spotify")
    assert.ok(frame.width>=279.5,"Ancho del reproductor "+frame.width)
    await choose(p,3,mobile)
    assert.deepEqual(await p.evaluate(()=>window.__fake.loads),[ordered[2].spotifyUri,ordered[3].spotifyUri])
    assert.equal(await p.locator("iframe").count(),1)
    assert.equal(await overflow(p),false)
    // Spotify and the personal recordings never sound together
    await p.locator(".tape-play").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}))
    await p.locator(".tape-play").click()
    await p.waitForFunction(()=>!document.querySelector(".voice-room audio").paused)
    await p.waitForFunction(()=>window.__fake.pauses===1)
    await p.evaluate(()=>window.__fake.controller.emit("playback_update",{isPaused:false}))
    assert.equal(await p.evaluate(()=>document.querySelector(".voice-room audio").paused),false,"Aviso tardío ignorado")
    await p.waitForTimeout(1600)
    await p.evaluate(()=>window.__fake.controller.emit("playback_update",{isPaused:false}))
    await p.waitForFunction(()=>document.querySelector(".voice-room audio").paused)
    // Toward the letter and back, from the keyboard
    await p.locator(".liner-colophon button").focus()
    await p.keyboard.press("Enter")
    await p.waitForFunction(()=>document.activeElement?.textContent==="Para mi Princesa Hermosa.")
    await shot("coda")
    await p.locator(".record-coda button").focus()
    await p.keyboard.press("Enter")
    await p.waitForFunction(()=>document.activeElement?.id==="record-title")
    // Reduced motion: the album rests in place and Phase 06 regains its own styles
    await p.emulateMedia({reducedMotion:"reduce"})
    await p.waitForFunction(()=>!document.querySelector(".record-flight").style.transform)
    assert.equal(await p.evaluate(()=>[...document.querySelectorAll(".atlas-disc,.atlas-star,.atlas-next")].every(el=>!el.style.opacity)),true)
    await choose(p,4,mobile)
    await p.emulateMedia({reducedMotion:"no-preference"})
    await p.waitForFunction(()=>!!document.querySelector(".record-flight").style.transform)
    rows.push({motor:name,width,height,lockedOffsetPx:Number(Math.hypot(locked.dx,locked.dy).toFixed(2)),landedErrorPx:Number(landed.toFixed(2)),
      playerWidthPx:Math.round(frame.width),touch:mobile,keyboard:true,reducedMotion:true,overflow:false})
    console.log(name,width,"correcto")
  }finally{await ctx.close()}
}

// Spotify unreachable, then a retry, and an embed that never reports ready.
async function unavailable(browser,name){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  try{
    await enter(p,production.resolvedUrls.local[0],{spotify:"offline"})
    await p.locator(".record-room .liner").scrollIntoViewIfNeeded()
    await choose(p,0,true)
    await button(p,"Escuchar aquí").tap()
    await p.getByText("Spotify no respondió en esta página. Puedes abrir la canción en Spotify.").waitFor()
    assert.equal(await p.getByRole("link",{name:/Abrir en Spotify/}).count(),1)
    await p.unrouteAll({behavior:"ignoreErrors"})
    await p.route(apiUrl,route=>route.fulfill({body:fakeApi,contentType:"text/javascript"}))
    await button(p,"Intentar de nuevo").tap()
    await p.locator(".spotify-slot iframe").waitFor()
    await p.waitForFunction(()=>!document.querySelector(".listen-open"))
    let timeout=null
    if(name==="chromium"){
      const q=await browser.newPage({viewport:{width:390,height:844}})
      try{
        await q.addInitScript(()=>{window.__silentEmbed=true})
        await enter(q,production.resolvedUrls.local[0])
        await q.locator(".record-room .liner").scrollIntoViewIfNeeded()
        await choose(q,0,false)
        const began=Date.now()
        await button(q,"Escuchar aquí").click()
        await q.getByText("Spotify no respondió en esta página. Puedes abrir la canción en Spotify.").waitFor({timeout:20000})
        timeout=Math.round((Date.now()-began)/100)/10
        assert.equal(await q.locator("iframe").count(),0)
      }finally{await q.close()}
    }
    return {motor:name,offline:true,retry:true,readyTimeoutSeconds:timeout}
  }finally{await p.close()}
}

// The public edition on another host: no private notes requested, explicit placeholder.
async function staticEdition(browser){
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"})
  const url=new URL(production.resolvedUrls.local[0])
  url.hostname="edicion.localhost"
  const requests=[]
  p.on("request",request=>{if(request.url().includes("/_memoria/musica/"))requests.push(request.url())})
  try{
    await enter(p,url.href,{voice:false})
    await p.locator(".record-room .liner").scrollIntoViewIfNeeded()
    await choose(p,1,false)
    assert.equal(await p.locator(".note-pending").textContent(),"Su dedicatoria se conserva en la edición privada.")
    assert.deepEqual(requests,[])
    return {base:url.pathname,privateNotesRequests:requests.length,songs:await p.locator(".song-list button").count()}
  }finally{await p.close()}
}

async function film(browser){
  const viewport={width:390,height:844}
  const p=await browser.newPage({viewport,hasTouch:true})
  try{
    await enter(p,production.resolvedUrls.local[0])
    await p.locator(".atlas-coda").evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}))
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
    const target=selector=>p.locator(selector).evaluate(el=>scrollY+el.getBoundingClientRect().top)
    await p.waitForTimeout(900)
    const home=await p.locator(".record-home").evaluate(el=>{const r=el.getBoundingClientRect();return scrollY+r.top+r.height/2-innerHeight/2})
    await glide(home,5200)
    await p.waitForTimeout(900)
    await glide(await target(".song-list")-120,1800)
    await p.locator(".song-list button").nth(0).tap()
    await p.waitForTimeout(1300)
    await p.locator(".song-list button").nth(2).tap()
    await p.waitForTimeout(1500)
    await glide(await target(".record-coda")+40,2600)
    await p.waitForTimeout(1200)
    await p.screencast.stop()
  }finally{await p.close()}
}

// Optional: the official embed over the network, without a Spotify session.
async function realSpotify(browser,name){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const external=[]
  await p.addInitScript(()=>{
    window.__spotify=[]
    addEventListener("message",e=>{if(e.origin==="https://open.spotify.com" && e.data?.type)window.__spotify.push({type:e.data.type,isPaused:e.data.payload?.isPaused,duration:e.data.payload?.duration})})
  })
  try{
    // Errors on this page come from Spotify's own scripts; they are reported apart.
    await enter(p,production.resolvedUrls.local[0],{spotify:"real",sink:external})
    await p.locator(".record-room .liner").scrollIntoViewIfNeeded()
    await choose(p,0,true)
    const began=Date.now()
    await button(p,"Escuchar aquí").tap()
    await p.waitForFunction(()=>!document.querySelector(".listen-open"),null,{timeout:30000})
    const readySeconds=Math.round((Date.now()-began)/100)/10
    const frame=await p.locator(".spotify-slot iframe").evaluate(el=>({src:el.getAttribute("src"),allow:el.getAttribute("allow")}))
    await p.frameLocator(".spotify-slot iframe").locator('[data-testid="play-pause-button"]').first().click({timeout:15000})
    await p.waitForFunction(()=>window.__spotify.some(m=>m.type==="playback_update" && m.isPaused===false && m.duration>0),null,{timeout:20000})
    const update=await p.evaluate(()=>window.__spotify.filter(m=>m.type==="playback_update" && m.isPaused===false).at(-1))
    await p.locator(".liner-note").screenshot({path:path.join(output,`${name}-spotify-real.png`)})
    await choose(p,3,true)
    await p.waitForFunction(uri=>document.querySelector(".spotify-slot iframe")?.getAttribute("src")?.includes(uri.split(":").at(-1)),ordered[3].spotifyUri)
    return {motor:name,session:false,readySeconds,frame,durationMs:update.duration,fragment:update.duration<35000,iframes:await p.locator("iframe").count(),externalErrors:external}
  }finally{await p.close()}
}

try{
  // Manifest contract
  assert.equal(typeof provisional,"boolean")
  assert.equal(new Set(songs.map(s=>s.id)).size,songs.length)
  assert.deepEqual(ordered.map(s=>s.order),ordered.map((_,i)=>i+1))
  for(const s of songs){
    assert.match(s.id,/^[A-Za-z0-9]{22}$/) // Fase 09: the Spotify track id
    assert.ok(s.title.trim() && s.artist.trim())
    const id=/^https:\/\/open\.spotify\.com\/track\/([A-Za-z0-9]{22})$/.exec(s.spotifyUrl)?.[1]
    assert.ok(id,"URL de Spotify "+s.id)
    assert.equal(s.spotifyUri,"spotify:track:"+id)
    assert.equal(s.id,id)
    assert.ok(s.dedication===null || !!s.dedication.trim())
    assert.ok(s.image===null || (!!s.image.src && !!s.image.alt.trim()))
  }
  assert.ok((playlist.url===null)===(playlist.uri===null))
  if(playlist.url)assert.equal(playlist.uri,"spotify:playlist:"+/^https:\/\/open\.spotify\.com\/playlist\/([A-Za-z0-9]{22})$/.exec(playlist.url)?.[1])
  assert.equal(new URL(production.resolvedUrls.local[0]).pathname,"/Aniversario/")
  const resilience=[],real=[]
  let publicEdition=null
  for(const [engine,name] of [[chromium,"chromium"],[webkit,"webkit"]]){
    if(process.env.MUSIC_ENGINE && name!==process.env.MUSIC_ENGINE)continue
    const browser=await engine.launch()
    try{
      if(process.env.SPOTIFY_REAL){real.push(await realSpotify(browser,name));continue}
      for(const [w,h] of sizes)await review(browser,name,w,h)
      resilience.push(await unavailable(browser,name))
      if(name==="chromium"){publicEdition=await staticEdition(browser);await film(browser)}
    }finally{await browser.close()}
  }
  assert.deepEqual(errors,[])
  const report=process.env.SPOTIFY_REAL?{reproduccionReal:real}:{interfaz:rows,spotifySinConexion:resilience,edicionPublica:publicEdition}
  const file=process.env.SPOTIFY_REAL?"spotify-real.json":process.env.MUSIC_ENGINE?process.env.MUSIC_ENGINE+".json":"verificacion.json"
  await writeFile(path.join(output,file),JSON.stringify(report,null,2)+"\n")
}finally{
  await new Promise(resolve=>production.httpServer.close(resolve))
}
