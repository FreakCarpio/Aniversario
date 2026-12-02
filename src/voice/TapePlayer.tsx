import {useEffect, useRef, useState} from "react"
import type {ListeningTrack} from "./recordings"
import {VoiceTrace} from "./VoiceTrace"

function clock(seconds: number) {
  return Math.floor(seconds/60) + ":" + String(Math.floor(seconds%60)).padStart(2,"0")
}

export function TapePlayer({track}: {track: ListeningTrack}) {
  const audio = useRef<HTMLAudioElement>(null)
  const [duration,setDuration] = useState(0)
  const [position,setPosition] = useState(0)
  const [playing,setPlaying] = useState(false)
  const [started,setStarted] = useState(false)
  const [error,setError] = useState(false)
  const attempt = useRef(0)
  const url = import.meta.env.BASE_URL + "_memoria/voz/" + track.id + "/audio"

  useEffect(()=>{
    const el = audio.current
    if (!el) return
    const stop = () => {attempt.current++; el.pause()}
    const visibility = () => {if (document.hidden) stop()}
    document.addEventListener("visibilitychange",visibility)
    window.addEventListener("pagehide",stop)
    return ()=>{
      stop()
      document.removeEventListener("visibilitychange",visibility)
      window.removeEventListener("pagehide",stop)
      el.removeAttribute("src")
      el.load()
    }
  },[])
  function readDuration(el: HTMLAudioElement) {
    setDuration(Number.isFinite(el.duration) ? el.duration : 0)
  }
  function seek(value: number) {
    if (!audio.current || !duration) return
    const time=Math.max(0,Math.min(duration,value))
    audio.current.currentTime=time
    setPosition(time)
  }
  function start(rewind=false) {
    const el=audio.current
    if (!el) return
    const token=++attempt.current
    if (el.error) el.load()
    if (rewind && !el.ended) el.currentTime=0
    setError(false)
    void el.play().catch((reason: Error)=>{
      if (attempt.current===token && reason.name!=="AbortError") setError(true)
    })
  }
  return <div className="tape-player" aria-label={track.title}>
    <audio ref={audio} src={url} preload="metadata"
      onDurationChange={e=>readDuration(e.currentTarget)} onLoadedMetadata={e=>readDuration(e.currentTarget)}
      onTimeUpdate={e=>setPosition(e.currentTarget.currentTime)}
      onPlaying={e=>{readDuration(e.currentTarget); if (document.hidden) {e.currentTarget.pause(); return} setStarted(true); setPlaying(true)}}
      onPause={e=>{setPlaying(false);setPosition(e.currentTarget.currentTime)}} onEnded={()=>setPlaying(false)} onError={()=>{setError(true);setPlaying(false)}}/>
    <VoiceTrace media={audio} url={url} started={started} playing={playing}/>
    <div className="voice-seek"><span>{clock(position)}</span><input aria-label="Posición de la grabación" type="range" min="0" max={duration || 1} step=".1"
      disabled={!duration} value={Math.min(position,duration)} aria-valuetext={clock(position)+" de "+clock(duration)}
      onKeyDown={e=>{
        if ((e.key==="ArrowRight" || e.key==="ArrowLeft") && audio.current) {
          e.preventDefault()
          seek(audio.current.currentTime+(e.key==="ArrowRight"?5:-5))
        }
      }} onChange={e=>seek(e.currentTarget.valueAsNumber)}/>
      <span>{duration?clock(duration):"—"}</span></div>
    <div className="voice-transport">
      <button type="button" className="tape-play" onClick={()=>{if(audio.current && !audio.current.paused && !audio.current.ended) audio.current.pause(); else start()}}>
        <span aria-hidden="true">{playing?"Ⅱ":"▷"}</span>{playing?"Pausar":error?"Reintentar":audio.current?.ended?"Volver a escuchar":position>0?"Reanudar":"Escuchar"}
      </button>
      <button type="button" onClick={()=>start(true)}>Repetir</button>
    </div>
    {error && <p role="status" className="voice-notice">No se pudo reproducir esta cinta.</p>}
    {track.transcript && <details className="voice-transcript"><summary>Leer transcripción</summary><p>{track.transcript}</p></details>}
  </div>
}
