import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties} from "react"
import {gsap} from "gsap"
import {epilogue, isLocal, readLetter, type Letter} from "./letter"
import {useLetterMotion} from "./useLetterMotion"
import "./letter.css"

type Status = "loading" | "ready" | "private" | "invalid"

// Paragraphs keep the author's *italics* and **emphasis** as markup, never as literal asterisks.
const inline = (text: string) => text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((part, i) =>
  /^\*\*[^*]+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> :
  /^\*[^*]+\*$/.test(part) ? <em key={i}>{part.slice(1, -1)}</em> : part)

// Optional original recording behind the P. D.; it only plays when she asks.
function HiddenRecording({title}: {title: string | null}) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const el = audio.current!
    const hide = () => {if (document.hidden) el.pause()}
    document.addEventListener("visibilitychange", hide)
    return () => {document.removeEventListener("visibilitychange", hide); el.pause()}
  }, [])
  function toggle() {
    const el = audio.current!
    if (!el.paused) {el.pause(); return}
    // One voice at a time: the cassettes stop, and Spotify pauses through its own listener.
    document.querySelectorAll("audio").forEach(other => {if (other !== el) other.pause()})
    setFailed(false)
    void el.play().catch((reason: Error) => {if (reason.name !== "AbortError") setFailed(true)})
  }
  return <div className="hidden-recording">
    <audio ref={audio} src={import.meta.env.BASE_URL + "_memoria/carta/pista"} preload="metadata"
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => {setFailed(true); setPlaying(false)}}/>
    <button type="button" aria-pressed={playing} onClick={toggle}>
      <span aria-hidden="true">{playing ? "Ⅱ" : "▷"}</span>{playing ? "Pausar" : title ?? "Escuchar la pista oculta"}
    </button>
    {failed && <p role="status">No se pudo reproducir la pista oculta.</p>}
  </div>
}

export default function LetterRoom() {
  const root = useRef<HTMLElement>(null)
  const hidden = useRef<HTMLDivElement>(null)
  const [letter, setLetter] = useState<Letter | null>(null)
  const [status, setStatus] = useState<Status>(() => isLocal() ? "loading" : "private")
  const [revealed, setRevealed] = useState(false)
  useLetterMotion(root)
  useEffect(() => {
    if (!isLocal()) return
    const controller = new AbortController()
    readLetter(controller.signal).then(data => {setLetter(data); setStatus(data ? "ready" : "private")},
      () => {if (!controller.signal.aborted) setStatus("invalid")})
    return () => controller.abort()
  }, [])
  useLayoutEffect(() => {
    // The last dedication soaks into the paper like ink, from where the P. D. begins.
    const el = hidden.current
    if (!revealed || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    el.dataset.ink = "true"
    const tween = gsap.fromTo(el, {"--ink": "0%", "--ink-x": "0%"}, {"--ink": "320%", "--ink-x": "50%", duration: 1.1, ease: "sine.out", onComplete: () => {delete el.dataset.ink}})
    return () => {tween.kill(); delete el.dataset.ink}
  }, [revealed])
  const secret = letter && (letter.dedication || letter.audio)
  const branches = isLocal() ? {"--branch-photo": `url("${import.meta.env.BASE_URL}_memoria/ramas.webp")`} as CSSProperties : undefined
  return <section ref={root} className="letter-room" aria-labelledby="letter-title">
    <div className="letter-desk">
      <div className="letter-veil" aria-hidden="true"/>
      <div className="letter-stage">
        <article className="letter-sheet" aria-labelledby="letter-title">
          <div className="letter-fold">
            <header className="letter-flap">
              <div className="flap-face">
                {letter?.date && <p className="letter-date">{letter.date}</p>}
                <h2 id="letter-title" tabIndex={-1}>Para mi Princesa Hermosa.</h2>
              </div>
              <div className="flap-back" aria-hidden="true"/>
            </header>
          </div>
          <div className="letter-body">
            <span className="flap-shadow" aria-hidden="true"/>
            {status === "ready" && letter ? <>
              {letter.greeting && <p className="letter-greeting">{letter.greeting}</p>}
              {letter.body.map((block, i) => typeof block === "string" ? <p key={i}>{inline(block)}</p> :
                <p key={i} className="letter-highlight"><em>{block.highlight}</em></p>)}
              {letter.signature && <p className="letter-signature">{letter.signature}</p>}
              {secret && <div className="letter-postscript">
                <button type="button" aria-expanded={revealed} aria-controls="pista-oculta" onClick={() => setRevealed(value => !value)}>{letter.postscript}</button>
                <div id="pista-oculta" className="letter-hidden" ref={hidden} aria-live="polite">
                  {revealed && <>
                    <p className="hidden-label">Pista oculta</p>
                    {letter.dedication && <p className="hidden-dedication">{letter.dedication}</p>}
                    {letter.audio && <HiddenRecording title={letter.audioTitle}/>}
                  </>}
                </div>
              </div>}
              {letter.draft && <p className="letter-draft">Carta provisional · por escribir</p>}
            </> : <p className="letter-private" role="status">
              {status === "invalid" ? "Revisa el manifiesto de la carta." : status === "private" ? "La carta se conserva en la edición privada." : ""}</p>}
          </div>
        </article>
      </div>
    </div>
    <section className="letter-epilogue" aria-labelledby="eternity-title" style={branches}>
      <div className="letter-grove" aria-hidden="true"/>
      <div><p>{epilogue.years}</p><h2 id="eternity-title">{epilogue.eternity} <em>{epilogue.written}</em></h2></div>
    </section>
    <footer className="letter-end">
      <h2>{epilogue.always} <em>{epilogue.alwaysEnd}</em></h2>
      <p className="letter-chapter">{epilogue.chapter}</p>
      <p className="letter-next">{epilogue.next}</p>
      <button type="button" onClick={() => window.dispatchEvent(new Event("contigo:restart"))}>Volver al comienzo</button>
    </footer>
  </section>
}
