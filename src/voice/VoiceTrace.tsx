import {useEffect, useRef, useState, type RefObject} from "react"

// One RMS value per 25 ms of the real file. Playback stays on the native media element.
async function readEnvelope(url: string, signal: AbortSignal) {
  const Offline = window.OfflineAudioContext ?? (window as Window & {webkitOfflineAudioContext?: typeof OfflineAudioContext}).webkitOfflineAudioContext
  if (!Offline) return null
  const response = await fetch(url,{signal})
  const length = Number(response.headers.get("Content-Length"))
  if (!response.ok || !length || length > 12 * 1024 * 1024) {await response.body?.cancel(); return null}
  const bytes = await response.arrayBuffer()
  if (signal.aborted) return null
  const audio = await new Offline(1,1,12000).decodeAudioData(bytes)
  if (signal.aborted) return null
  const step = Math.round(audio.sampleRate / 40)
  const levels = new Float32Array(Math.ceil(audio.length / step))
  for (let channel = 0; channel < audio.numberOfChannels; channel++) {
    const samples = audio.getChannelData(channel)
    for (let n = 0; n < levels.length; n++) {
      const begin = n * step, end = Math.min(begin + step,samples.length)
      let sum = 0
      for (let i = begin; i < end; i++) sum += samples[i] * samples[i]
      levels[n] += sum / ((end-begin) * audio.numberOfChannels)
    }
  }
  return levels.map(Math.sqrt)
}

const straight = "M0 24 H320"
export function VoiceTrace({media,url,started,playing}: {
  media: RefObject<HTMLAudioElement|null>; url: string; started: boolean; playing: boolean
}) {
  const line = useRef<SVGPathElement>(null)
  const [ready,setReady] = useState(false)
  const levels = useRef<Float32Array|null>(null)
  useEffect(()=>{
    if (!started) return
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    let controller: AbortController | undefined
    function prepare() {
      controller?.abort()
      levels.current = null
      setReady(false)
      line.current?.setAttribute("d",straight)
      if (motion.matches || !media.current || media.current.duration > 600) return
      const request = new AbortController()
      controller = request
      void readEnvelope(url,request.signal).then(result=>{
        if (!request.signal.aborted) {levels.current = result; setReady(!!result)}
      }).catch(()=>{}) // A missing decoder leaves the engraving and native transport available.
    }
    prepare()
    motion.addEventListener("change",prepare)
    return ()=>{controller?.abort(); levels.current=null; motion.removeEventListener("change",prepare)}
  },[media,url,started])

  useEffect(()=>{
    const el = media.current, path = line.current
    if (!el || !path || !ready) return
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    let frame=0, last=-100, visible=true
    function draw() {
      const data = levels.current
      if (!data || motion.matches || !path || !el) return
      const end = Math.floor(el.currentTime*40)
      const edge = (direction:number) => Array.from({length:65},(_,n)=>{
        const level=data[end-64+n] ?? 0
        return `${n*5} ${(24 + direction*Math.min(22,level*58)).toFixed(1)}`
      })
      path.setAttribute("d","M"+edge(-1).join(" L")+" L"+edge(1).reverse().join(" L")+" Z")
    }
    function tick(time:number) {
      if (time-last>=42) {draw(); last=time}
      frame=requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      if (playing && visible && !motion.matches && !document.hidden) frame=requestAnimationFrame(tick)
    }
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries=>{visible=entries[0].isIntersecting; sync()}) : null
    if (path.ownerSVGElement) observer?.observe(path.ownerSVGElement)
    el.addEventListener("seeked",draw)
    motion.addEventListener("change",sync)
    document.addEventListener("visibilitychange",sync)
    sync()
    return ()=>{cancelAnimationFrame(frame); observer?.disconnect(); el.removeEventListener("seeked",draw);motion.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync)}
  },[media,playing,ready])
  return <svg data-signal={ready?"measured":"engraved"} className="voice-trace" viewBox="0 0 320 48" preserveAspectRatio="none" aria-hidden="true">
    <path className="trace-engraving" d="M0 21H320 M0 27H320"/>
    <path className="trace-signal" ref={line} d={straight}/>
  </svg>
}
