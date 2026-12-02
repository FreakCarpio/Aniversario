import {VoiceEntrance} from "../voice/VoiceEntrance"
import {useEffect, useLayoutEffect, useRef, useState} from "react"
import {gsap} from "gsap"
import {ScrollTrigger} from "gsap/ScrollTrigger"
import {chapters, photoUrl, readCatalog, type Photograph} from "./catalog"
import "./gallery.css"

gsap.registerPlugin(ScrollTrigger)

type SelectPhoto = (photo: Photograph, trigger: HTMLButtonElement) => void

function Print({photo, select, sizes}: {photo: Photograph; select: SelectPhoto; sizes: string}) {
  const [missing, setMissing] = useState<string|null>(null)
  const number = photo.image.slice(1)
  return <figure className="album-print">
    <button className="print-mount" type="button" aria-label={`Ampliar ${photo.title}, toma ${number}`}
      onClick={event => select(photo, event.currentTarget)}>
      {missing === photo.image ? <span className="print-unavailable">{photo.alt} · Copia pendiente.</span> :
        <img loading="lazy" decoding="async" width={photo.width} height={photo.height}
          src={photoUrl(photo,640)} srcSet={`${photoUrl(photo,640)} ${Math.min(640,photo.width)}w, ${photoUrl(photo,1440)} ${Math.min(1440,photo.width)}w`}
          sizes={sizes} alt={photo.alt} style={{objectPosition:`${photo.focal.x}% ${photo.focal.y}%`}}
          onError={() => setMissing(photo.image)}/>}
    </button>
    <figcaption><span>{photo.title}</span><small aria-label={`Toma ${number}`}>{number} <b aria-hidden="true">↗</b></small></figcaption>
  </figure>
}

function Enlargement({photo, dismiss}: {photo: Photograph; dismiss: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [missing,setMissing] = useState(false)
  useLayoutEffect(() => {
    const el = dialog.current!
    const style = document.documentElement.style
    const overflow = style.overflow
    const scrollBehavior = style.scrollBehavior
    style.scrollBehavior = "auto"
    window.scrollTo({top:window.scrollY, behavior:"instant"})
    style.overflow = "hidden"
    el.showModal()
    return () => {
      el.close()
      style.overflow = overflow
      style.scrollBehavior = scrollBehavior
    }
  }, [])
  return <dialog ref={dialog} className="enlargement" aria-labelledby="enlargement-title" aria-describedby={photo.draft ? undefined : "enlargement-note"}
    onCancel={event => {event.preventDefault(); dismiss()}}>
    <div className="enlargement-image">
      {missing ? <p>{photo.alt} · Copia pendiente.</p> :
        <img src={photoUrl(photo,1440)} width={photo.width} height={photo.height} alt={photo.alt} onError={()=>setMissing(true)}/>}
    </div>
    <div className="enlargement-note"><div>
      {/* A draft dedication is a placeholder: the photograph is shown without it. */}
      {(!photo.draft || photo.date) && <p className="folio-label">{!photo.draft && "Dedicatoria"}{!photo.draft && photo.date && " · "}{photo.date && <time dateTime={photo.date}>{photo.date}</time>}</p>}
      <h2 id="enlargement-title">{photo.title}</h2>{!photo.draft && <p id="enlargement-note">{photo.dedication}</p>}
    </div><button type="button" className="album-link" autoFocus onClick={dismiss}>Cerrar <span aria-hidden="true">×</span></button></div>
  </dialog>
}

function visit(id: string, keyboard: boolean) {
  const target = document.getElementById(id)
  target?.focus({preventScroll:true})
  target?.scrollIntoView({behavior:keyboard || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"})
}

function ChapterSpread({chapter, photos, select}: {chapter: typeof chapters[number]; photos: Photograph[]; select: SelectPhoto}) {
  const [lead, left, right, ...archive] = photos
  const [expanded, setExpanded] = useState(false)
  const previousFold = useRef(false)
  useLayoutEffect(() => {
    if (previousFold.current !== expanded) ScrollTrigger.refresh()
    previousFold.current = expanded
  }, [expanded])
  return <section className={`folio-spread folio-${chapter.id}`} aria-labelledby={`folio-${chapter.id}`}>
    <header className="spread-title" id={`folio-${chapter.id}`} tabIndex={-1}>
      <p className="folio-label">Capítulo {chapter.roman}</p>
      <h3>{chapter.title} <em>{chapter.ending}.</em></h3>
    </header>
    {lead && <div className="hero-print"><Print photo={lead} select={select} sizes="(max-width: 700px) 95vw, 80vw"/></div>}
    {(left || right) && <div className="album-diptych">
      {left && <Print photo={left} select={select} sizes="(max-width: 700px) 72vw, 42vw"/>}
      {right && <Print photo={right} select={select} sizes="(max-width: 700px) 68vw, 36vw"/>}
    </div>}
    {archive.length > 0 && <div className="contact-fold">
      <button type="button" className="fold-toggle" aria-expanded={expanded} aria-controls={`tomas-${chapter.id}`}
        onClick={()=>setExpanded(value=>!value)}>
        <span>{expanded ? "Plegar las tomas" : "Desplegar las demás tomas"}</span><span>{archive.length} <b aria-hidden="true">{expanded?"−":"+"}</b></span>
      </button>
      <div id={`tomas-${chapter.id}`} hidden={!expanded}>
        {expanded && <div className="contact-prints">
          {archive.map(photo=><Print key={photo.image} photo={photo} select={select} sizes="(max-width: 700px) 86vw, 40vw"/>)}
        </div>}
      </div>
    </div>}
    <footer className="folio-turn"><button type="button" className="album-link" onClick={event=>visit(chapter.id===3?"fragmentos":"folio-"+(chapter.id+1),event.detail===0)}>
      {chapter.id===3?"Volver al inicio del álbum":"Pasar al capítulo "+chapters[chapter.id].roman} <span aria-hidden="true">{chapter.id===3?"↑":"↓"}</span>
    </button></footer>
  </section>
}

export default function Gallery() {
  const [photos,setPhotos] = useState<Photograph[]>([])
  const [status,setStatus] = useState<"loading"|"ready"|"invalid">("loading")
  const [selected,setSelected] = useState<Photograph|null>(null)
  const opener = useRef<HTMLButtonElement|null>(null)
  const root = useRef<HTMLElement>(null)
  const [alternate, setAlternate] = useState(false)
  const openingPhoto = (alternate && photos.find(photo=>photo.image===photos[0]?.matchFrom)) || photos[0]
  useEffect(() => {
    const controller = new AbortController()
    readCatalog(controller.signal).then(items => {
      if (!controller.signal.aborted) {setPhotos(items); setStatus("ready")}
    }).catch(() => {if (!controller.signal.aborted) setStatus("invalid")})
    return () => controller.abort()
  }, [])
  useLayoutEffect(() => {
    if (!photos.length || !root.current) return
    const mm = gsap.matchMedia()
    const start = () => mm.add("(prefers-reduced-motion: no-preference)", () => {
      const scope = gsap.utils.selector(root)
      const opening = scope(".album-front")[0]
      if (photos[0].matchFrom) {
        ScrollTrigger.create({trigger:opening, start:"bottom 70%", end:"max",
          onToggle:self=>setAlternate(!self.isActive && self.progress===0)})
        setAlternate(opening.getBoundingClientRect().bottom > innerHeight * .7)
      }
      const enter = gsap.timeline({scrollTrigger:{trigger:opening,start:"top 98%",end:"top 7%",scrub:true}})
      enter.fromTo(scope(".front-shadow"),{yPercent:-9},{yPercent:8,ease:"none"},0)
        .fromTo(scope(".front-print"),{y:38,rotation:2},{y:0,rotation:-3,ease:"sine.out"},0)
        .fromTo(scope(".front-print .print-mount"),{"--ink-reach":"12%"},{"--ink-reach":"195%",ease:"sine.inOut"},0)
      for (const spread of scope(".folio-spread")) {
        const hero = spread.querySelector(".hero-print")
        if (hero) gsap.fromTo(hero,{y:18},{y:-12,ease:"none",scrollTrigger:{trigger:hero,start:"top bottom",end:"bottom top",scrub:true}})
      }
      return () => setAlternate(false)
    },root)
    if (!("IntersectionObserver" in window)) {start(); return () => mm.revert()}
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {observer.disconnect(); start()}
    }, {threshold: .002})
    observer.observe(root.current.querySelector(".album-front")!)
    return () => {observer.disconnect(); mm.revert()}
  },[photos])
  function select(photo: Photograph,trigger: HTMLButtonElement) {
    opener.current=trigger
    setSelected(photo)
  }
  useLayoutEffect(() => {
    if (selected || !opener.current) return
    // Return focus in the same commit that removes the dialog. A deferred
    // focus could otherwise take the user's next keystroke back to the print.
    if (document.activeElement !== opener.current) opener.current.focus({preventScroll:true})
    opener.current = null
  }, [selected])
  function close() {
    setSelected(null)
  }
  const third = photos.filter(photo=>photo.chapter===3)
  const lastPrint = third[Math.min(2,third.length-1)]
  return <><section ref={root} className="fragments" aria-labelledby="album-title">
    <header className="album-front" id="fragmentos" tabIndex={-1}>
      <div className="front-shadow" aria-hidden="true" style={{backgroundImage:photos.length ? `url("${import.meta.env.BASE_URL}_memoria/ramas.webp")` : undefined}}/>
      <div className="album-imprint"><i>A <span>&amp;</span> M</i><span>Álbum fotográfico · Vol. II</span></div>
      <div className="album-front-body">
        <div className="front-title"><h2 id="album-title">Fragmentos <em>de nosotros.</em></h2>
          <p>Hay momentos que quisiera volver a vivir, aunque fuera por un instante.</p></div>
        {openingPhoto && <div className="front-print"><Print photo={openingPhoto} select={select} sizes="(max-width:700px) 80vw, 45vw"/></div>}
        {status!=="loading" && !photos.length && <p className="private-edition" role="status">
          {status==="invalid"?"Revisa el manifiesto de la edición local.":"Las fotografías y sus dedicatorias se conservan en la edición privada."}</p>}
      </div>
      <nav className="album-index" aria-label="Capítulos del álbum">{chapters.map(ch=><button type="button" key={ch.id} onClick={event=>visit("folio-"+ch.id,event.detail===0)}>
        <i>{ch.roman}</i> <span>{ch.title} {ch.ending}</span></button>)}</nav>
    </header>
    {chapters.map(ch=><ChapterSpread key={ch.id} chapter={ch} photos={photos.filter(photo=>photo.chapter===ch.id)} select={select}/>)}
    {selected && <Enlargement photo={selected} dismiss={close}/>}
  </section><VoiceEntrance lastPrint={lastPrint && photoUrl(lastPrint,640)}/></>
}
