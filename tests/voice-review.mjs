import assert from "node:assert/strict"
import {execFileSync} from "node:child_process"
import {mkdir,mkdtemp,readFile,writeFile,unlink,rmdir,readdir} from "node:fs/promises"
import path from "node:path"
import {performance} from "node:perf_hooks"
import {createServer,preview} from "vite"
import {chromium,webkit} from "playwright"
import {albumConfig} from "../vite.config.ts"
import {recordingTemplate} from "../src/voice/recordings.ts"

const output=path.resolve(process.env.REVIEW_OUTPUT ?? "docs/review/phase-05")
await mkdir(output,{recursive:true})
const temp=await mkdtemp(path.join(output,"sonda-"))
const tracks=recordingTemplate.map((track,i)=>({...track,file:["sonda.wav","sonda.mp3",null][i],
  transcript:i===2?null:"Señal de prueba técnica. Esta cinta de demostración no contiene palabras."}))
const report=[]
const errors=[]
const sizes=[[320,740],[390,844],[430,932],[768,1024],[1280,931]]
const fixture=path.join(temp,"sonda.wav")
const filename=id=>path.join(output,id)
const btn=(p,name)=>p.getByRole("button",{name,exact:true})
const select=(p,i)=>p.locator(".cue-list button").nth(i)
const act=(el,mobile)=>mobile?el.tap():el.press("Enter")
let prod,empty,emptyPreview

async function enter(p,url){
  await p.addInitScript(()=>{
    const native=Date.now.bind(Date), offset=Date.UTC(2026,11,2,6,0,5)-native()
    Date.now=()=>native()+offset
  })
  p.on("pageerror",error=>errors.push(error.message))
  await p.goto(url)
  await btn(p,"Omitir introducción").click()
  await btn(p,"Recorramos nuestra historia").click()
  await p.locator(".museum.is-open").waitFor()
  await btn(p,"Siguiente paisaje").click()
  await p.locator(".folio-3 .hero-print img").waitFor({state:"attached"})
  const last=p.locator(".folio-3 .folio-turn")
  await last.waitFor({state:"attached"})
  await last.evaluate(el=>el.scrollIntoView({behavior:"instant",block:"center"}))
}
async function view(p,selector,behavior="instant"){
  await p.locator(selector).evaluate((el,mode)=>el.scrollIntoView({block:"start",behavior:mode}),behavior)
  if(behavior==="smooth") await p.waitForTimeout(750)
}
async function review(engine,name,width,height){
  const browser=await engine.launch()
  const mobile=width<500
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile})
  const p=await ctx.newPage()
  try {
    if(width===430) await p.addInitScript(()=>{
      Object.defineProperty(window,"OfflineAudioContext",{value:undefined,configurable:true})
      Object.defineProperty(window,"webkitOfflineAudioContext",{value:undefined,configurable:true})
    })
    await enter(p,prod.resolvedUrls.local[0])
    await p.locator(".voice-room").waitFor()
    await view(p,".voice-sheet")
    await p.locator(".reel-print img").evaluate(im=>im.decode())
    await p.evaluate(()=>document.fonts.ready)
    assert.equal(await select(p,0).getAttribute("aria-pressed"),"true")
    assert.equal(await p.locator(".cue-list button").count(),2)
    assert.equal(await p.locator(".voice-notice").count(),0)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    const audio=p.locator(".tape-player audio")
    assert.equal(await audio.evaluate(el=>el.paused && el.currentTime===0),true)
    const formats=await audio.evaluate(el=>({wav:el.canPlayType("audio/wav"),mp3:el.canPlayType("audio/mpeg"),aac:el.canPlayType('audio/mp4; codecs="mp4a.40.2"')}))
    const snap=async(stage)=>{if([390,1280].includes(width))await p.screenshot({path:filename(name+"-"+width+"-"+stage+".jpg"),quality:88})}
    await snap("hoja")
    await p.locator(".voice-transcript summary").press("Enter")
    assert.ok(await p.locator(".voice-transcript p").isVisible())
    const activate=async name=>act(btn(p,name),mobile)
    if(!formats.wav && !formats.mp3){
      await act(p.locator(".tape-play"),mobile)
      await p.getByText("No se pudo reproducir esta cinta.").waitFor()
      await act(select(p,1),mobile)
      assert.ok(await audio.evaluate(el=>el.paused))
      report.push({name,width,formats,playback:"El motor no anuncia códecs. Se comprobó el error, el selector y la transcripción."})
    }else{
      await activate("Escuchar")
      await p.waitForFunction(()=>document.querySelector(".tape-player audio").currentTime>.35)
      const analyser=await p.evaluate(()=>typeof window.OfflineAudioContext==="function" || typeof window.webkitOfflineAudioContext==="function")
      if(analyser) {
        await p.locator(".voice-trace").scrollIntoViewIfNeeded()
        await p.waitForFunction(()=>{
          const line=document.querySelector(".trace-signal").getAttribute("d")
          return line.includes("Z") && Array.from(line.matchAll(/L\d+ ([\d.]+)/g)).some(match=>Math.abs(Number(match[1])-24)>1)
        })

      }
      await snap("onda")
      await activate("Pausar")
      const time=await audio.evaluate(el=>el.currentTime)
      await p.waitForTimeout(160)
      assert.equal(await audio.evaluate(el=>el.currentTime),time)
      const slider=p.getByRole("slider",{name:"Posición de la grabación"})
      await p.waitForFunction(()=>!document.querySelector(".voice-seek input").disabled)
      await slider.focus()
      assert.equal(await slider.evaluate(el=>document.activeElement===el),true)
      await slider.press("ArrowRight")
      await p.waitForFunction(old=>document.querySelector(".tape-player audio").currentTime>old+3,time,{timeout:2500}).catch(async error=>{
        throw Error("Búsqueda "+JSON.stringify(await audio.evaluate(a=>[a.currentTime,a.duration,a.seekable.length,a.seekable.length?a.seekable.end(0):null]))+" desde "+time,{cause:error})
      })
      await activate("Reanudar")
      await activate("Repetir")
      await p.waitForFunction(()=>{const a=document.querySelector(".tape-player audio");return !a.paused && a.currentTime<.9})
      await p.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:true}); document.dispatchEvent(new Event("visibilitychange"))})
      await p.waitForFunction(()=>document.querySelector(".tape-player audio").paused)
      await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event("visibilitychange"))})
      assert.equal(await audio.evaluate(el=>el.paused),true)
      await act(p.locator(".tape-play"),mobile)
      const previous=await audio.elementHandle()
      await act(select(p,1),mobile)
      assert.equal(await previous.evaluate(el=>el.paused && !el.hasAttribute("src")),true)
      await act(p.locator(".tape-play"),mobile)
      await p.waitForFunction(()=>document.querySelector(".tape-player audio").currentTime>.4)
      await p.evaluate(()=>window.dispatchEvent(new Event("pagehide")))
      assert.equal(await audio.evaluate(el=>el.paused),true)
      await p.emulateMedia({reducedMotion:"reduce"})
      await act(p.locator(".tape-play"),mobile)
      await p.waitForFunction(()=>!document.querySelector(".tape-player audio").paused,undefined,{timeout:3000})
      const box=await slider.boundingBox()
      if(mobile)await p.touchscreen.tap(box.x+box.width*.55,box.y+box.height/2)
      else await slider.click({position:{x:box.width*.55,y:box.height/2}})
      await p.waitForFunction(()=>document.querySelector(".tape-player audio").ended,undefined,{timeout:8500}).catch(async error=>{
        throw Error("Fin de cinta "+JSON.stringify(await audio.evaluate(a=>({time:a.currentTime,duration:a.duration,paused:a.paused,ended:a.ended,
          source:a.currentSrc,ready:a.readyState,error:a.error?.message,hidden:document.hidden,button:document.querySelector(".tape-play").textContent}))),{cause:error})
      })
      await activate("Volver a escuchar")
      await p.waitForFunction(()=>{const a=document.querySelector(".tape-player audio");return !a.ended && !a.paused && a.currentTime>.2},undefined,{timeout:5500}).catch(async error=>{
        throw Error("Repetición "+JSON.stringify(await audio.evaluate(a=>[a.currentTime,a.paused,a.ended,a.readyState,a.error?.message,document.activeElement?.textContent])),{cause:error})
      })
      assert.equal(await p.locator(".trace-signal").getAttribute("d"),"M0 24 H320")
      await activate("Pausar")
      await p.locator(".voice-transcript summary").press("Enter")
      await p.locator(".voice-transcript p").waitFor()
      await snap("lectura")
      report.push({name,width,formats,playback:"WAV y MP3",analysis:analyser})
    }
    await p.emulateMedia({reducedMotion:"reduce"})
    await view(p,".voice-runout")
    await snap("salida")
    await act(btn(p,"Volver a las fotografías"),mobile)
    await p.waitForFunction(()=>document.activeElement?.id==="folio-3")
    console.log(name,width,JSON.stringify(report.at(-1)))
  }finally{await ctx.close();await browser.close()}
}

async function developmentState(){
  const b=await chromium.launch()
  try{
    const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"})
    await enter(p,empty.resolvedUrls.local[0]);await p.locator(".voice-notice").waitFor({timeout:7000}).catch(async error=>{throw Error(JSON.stringify(await p.evaluate(()=>({y:scrollY,height:document.body.scrollHeight,root:document.querySelector(".fragments + div")?.getBoundingClientRect().top,notice:document.querySelector(".voice-room")?.textContent,requests:performance.getEntriesByType("resource").map(r=>r.name).filter(s=>s.includes("/voz/"))})))+JSON.stringify(errors),{cause:error})})
    assert.equal(await p.locator(".cue-list button").count(),3)
    assert.equal(await p.locator(".voice-room audio").count(),0)
    await view(p,".voice-sheet")
    await p.screenshot({path:filename("desarrollo-pendiente.jpg"),quality:87})
    const requested=p.waitForResponse(r=>r.url().endsWith("/voz/catalogo.json"))
    await enter(p,emptyPreview.resolvedUrls.local[0]);await requested
    assert.equal(await p.locator(".voice-room").count(),0)
  }finally{await b.close()}
}

async function film(){
  const browser=await chromium.launch()
  const viewport={width:390,height:844}
  const ctx=await browser.newContext({viewport,hasTouch:true,recordVideo:{dir:temp,size:viewport}})
  try {
    const start=performance.now()
    const p=await ctx.newPage()
    await enter(p,prod.resolvedUrls.local[0])
    await p.locator(".voice-room").waitFor()
    await p.evaluate(()=>{
      const note=document.createElement("div");note.textContent="Demostración técnica · señal sin voz"
      note.style.cssText="position:fixed;bottom:0;left:0;z-index:99;background:#312027;color:#fff3de;padding:4px 9px;font:11px system-ui"
      document.body.append(note)
    })
    await view(p,".folio-3 .album-diptych","smooth")
    await view(p,".voice-splice","smooth")
    await view(p,".voice-sheet","smooth")
    await p.waitForTimeout(850)
    const offset=(performance.now()-start)/1000
    await p.evaluate(async()=>{
      const context=new AudioContext()
      const dest=context.createMediaStreamDestination()
      const source=context.createMediaElementSource(document.querySelector(".tape-player audio"))
      source.connect(dest);source.connect(context.destination)
      const recorder=new MediaRecorder(dest.stream,{mimeType:"audio/webm;codecs=opus"})
      const chunks=[]
      window.finishDemo=new Promise(resolve=>{
        recorder.ondataavailable=e=>chunks.push(e.data)
        recorder.onstop=async()=>{const buffer=await new Blob(chunks).arrayBuffer();resolve(Array.from(new Uint8Array(buffer)));await context.close()}
      })
      window.stopDemo=()=>recorder.stop()
      await context.resume();recorder.start()
    })
    await view(p,".voice-cue","smooth")
    await btn(p,"Escuchar").tap();await p.waitForTimeout(1750)
    await btn(p,"Pausar").tap()
    await p.locator(".voice-transcript summary").tap()
    await p.waitForTimeout(650)
    await btn(p,"Reanudar").tap();await p.waitForTimeout(1150)
    await btn(p,"Pausar").tap();await select(p,1).tap()
    await view(p,".voice-runout","smooth");await p.waitForTimeout(650)
    const captured=await p.evaluate(()=>{window.stopDemo();return window.finishDemo})
    await writeFile(path.join(temp,"audio.webm"),Buffer.from(captured))
    const video=p.video()
    await ctx.close()
    const ffmpeg=path.join(process.env.PLAYWRIGHT_BROWSERS_PATH,"ffmpeg-1013","ffmpeg-win64.exe")
    execFileSync(ffmpeg,["-y","-loglevel","error","-i",await video.path(),"-itsoffset",offset.toFixed(3),"-i",path.join(temp,"audio.webm"),"-map","0:v","-map","1:a","-c","copy",filename("demostracion.webm")])
  }finally{await browser.close()}
}

try{
  const sampleRate=22050,seconds=12,bytes=sampleRate*seconds*2
  const wav=Buffer.alloc(44+bytes)
  wav.write("RIFF");wav.writeUInt32LE(36+bytes,4);wav.write("WAVEfmt ",8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(sampleRate,24);wav.writeUInt32LE(sampleRate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write("data",36);wav.writeUInt32LE(bytes,40)
  for(let i=0;i<bytes/2;i++){const t=i/sampleRate;wav.writeInt16LE(Math.round(7800*Math.sin(2*Math.PI*262*t)*(Math.sin(Math.PI*t*1.5)**2)),44+i*2)}
  await writeFile(fixture,wav)
  execFileSync("python",["-c","import sys,soundfile as sf; data,rate=sf.read(sys.argv[1]); sf.write(sys.argv[2],data[:rate*4],rate,format='MP3')",fixture,path.join(temp,"sonda.mp3")])
  await writeFile(path.join(temp,"cintas.json"),JSON.stringify(tracks))
  const emptyDir=path.join(temp,"sin-cintas")
  await mkdir(emptyDir)
  await writeFile(path.join(emptyDir,"cintas.json"),JSON.stringify(recordingTemplate))
  const config=directory=>({...albumConfig(directory),configFile:false,logLevel:"error",server:{...albumConfig(directory).server,host:"127.0.0.1",port:0},preview:{host:"127.0.0.1",port:0}})
  empty=await createServer(config(emptyDir));await empty.listen()
  assert.equal(empty.config.isProduction,false)
  prod=await preview(config(temp))
  emptyPreview=await preview(config(emptyDir))
  const root=prod.resolvedUrls.local[0]
  assert.equal(new URL(root).pathname,"/Aniversario/")
  const resource=root+"_memoria/voz/primer-beso/audio"
  const range=await fetch(resource,{headers:{Range:"bytes=0-1"}})
  assert.equal(range.status,206);assert.equal(await range.text(),"RI")
  assert.equal(range.headers.get("content-range"),"bytes 0-1/"+wav.length)
  assert.equal(range.headers.get("cache-control"),"private, no-store")
  assert.equal((await fetch(resource,{headers:{Range:"bytes=-32"}})).headers.get("content-length"),"32")
  assert.equal((await fetch(resource,{headers:{Range:"bytes="+wav.length+"-"}})).status,416)
  assert.equal((await fetch(resource,{method:"HEAD"})).headers.get("accept-ranges"),"bytes")
  assert.equal((await fetch(root+"_memoria/voz/suenos-contigo/audio")).status,404)
  const denied=await fetch(empty.resolvedUrls.local[0]+"media-private/voz/cintas.json")
  assert.ok([403,404].includes(denied.status))
  await developmentState()
  await film()
  for(const [engine,name] of [[webkit,"webkit"],[chromium,"chromium"]])for(const [w,h] of [...sizes].reverse())await review(engine,name,w,h)
  assert.deepEqual(errors,[])
  await writeFile(filename("verificacion.json"),JSON.stringify(report,null,2)+"\n")
}finally{
  if(empty) await empty.close()
  for(const server of [prod,emptyPreview])if(server)await new Promise(resolve=>server.httpServer.close(resolve))
  for(const file of await readdir(temp,{withFileTypes:true})){
    const entry=path.join(temp,file.name)
    if(file.isDirectory()){await unlink(path.join(entry,"cintas.json"));await rmdir(entry)}else await unlink(entry)
  }
  await rmdir(temp)
}
