import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { AlbumArtwork } from "./AlbumArtwork"
import { buildSequence } from "./sequence"
import "./premiere.css"

const Museum = lazy(() => import("../museum/Museum"))

export default function Premiere() {
  const [phase, setPhase] = useState<"cover" | "playing" | "dedication">("cover")
  const [museum, setMuseum] = useState<"closed" | "entering" | "open">("closed")
  const invitation = useRef<HTMLButtonElement>(null)
  const entered = useCallback(() => setMuseum("open"), [])
  function returnToLetter() {
    setMuseum("closed")
    window.scrollTo({top:0, behavior:"instant"})
    requestAnimationFrame(() => invitation.current?.focus({preventScroll:true}))
  }
  const root = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const skip = useRef<HTMLButtonElement>(null)
  const start = useRef<HTMLButtonElement>(null)

  // The last page of the album returns here, to the closed edition, without sound.
  useEffect(() => {
    const restart = () => {
      setMuseum("closed")
      setPhase("cover")
      window.scrollTo({top:0, behavior:"instant"})
      requestAnimationFrame(() => start.current?.focus({preventScroll:true}))
    }
    window.addEventListener("contigo:restart", restart)
    return () => window.removeEventListener("contigo:restart", restart)
  }, [])

  useLayoutEffect(() => {
    if (phase === "dedication") heading.current?.focus({preventScroll: true})
    if (phase !== "playing" || !root.current) return
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const finish = () => setPhase("dedication")
    if (media.matches) { finish(); return }
    skip.current?.focus({preventScroll: true})
    const timeline = buildSequence(root.current, finish)
    const motionChanged = () => { if (media.matches) finish() }
    media.addEventListener("change", motionChanged)
    timeline.play()
    return () => {
      timeline.revert()
      media.removeEventListener("change", motionChanged)
    }
  }, [phase])

  function begin() {
    setPhase(matchMedia("(prefers-reduced-motion: reduce)").matches ? "dedication" : "playing")
  }
  return <div className={"memory-book" + (museum === "open" ? " museum-ready" : "")}><main inert={museum !== "closed"} className="premiere" ref={root} data-phase={phase}>
    <h1 className="album-sr">Contigo, siempre. Edición privada para Sol.</h1>
    <div className="tableau">
      <div className="inscription" aria-hidden={phase !== "dedication"}>

        <div className="letter-leaf">
          <div className="letter-back"/>
          <div className="letter-front">
            <h2 tabIndex={-1} ref={heading}>Entre todas las historias,<br/><em>elegiría la nuestra.</em></h2>
          </div>
        </div>
        <div className="letter-bottom"><span className="fold-shadow"/><p>Para mi Princesa Hermosa.</p>{phase === "dedication" && <button className="museum-invitation" ref={invitation} onClick={() => setMuseum("entering")}>Recorramos nuestra historia</button>}</div>
      </div>
      <AlbumArtwork ready={phase === "cover"} start={start} begin={begin}/>
    </div>
    <footer className="album-controls">
      <small>A &amp; M · Edición privada</small>
      {phase !== "dedication" && <button className="skip-intro" ref={skip} onClick={() => setPhase("dedication")}>Omitir introducción</button>}
      {phase === "dedication" && <button className="skip-intro" onClick={() => {setPhase("cover"); requestAnimationFrame(() => start.current?.focus())}}>Volver a la portada</button>}
    </footer>
  </main>
    {museum !== "closed" && <Suspense fallback={null}>
      <Museum entered={museum === "open"} onEnter={entered} onReturn={returnToLetter} letter={root.current?.querySelector(".tableau") ?? null}/>
    </Suspense>}
  </div>
}
