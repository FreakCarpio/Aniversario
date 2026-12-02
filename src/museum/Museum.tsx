import {GalleryEntrance} from "../gallery/GalleryEntrance"
import type {CSSProperties} from "react"
import {useLayoutEffect, useRef, useState} from "react"
import {gsap} from "gsap"
import {ScrollTrigger} from "gsap/ScrollTrigger"
import {useRemember} from "./useRemember"
import {usePaperSound} from "./usePaperSound"
import "./museum.css"

gsap.registerPlugin(ScrollTrigger)

interface Props {
  entered: boolean
  onEnter: () => void
  onReturn: () => void
  letter: HTMLElement | null
}
export default function Museum({entered,onEnter,onReturn,letter}:Props) {
  const root=useRef<HTMLElement>(null)
  const title=useRef<HTMLHeadingElement>(null)
  const next=useRef<HTMLElement>(null)
  const sound=usePaperSound()
  const {stage,revealed,toggle,gesture}=useRemember(sound.rustle)
  const [missing,setMissing]=useState(false)
  useLayoutEffect(()=>{
    if(entered) return
    const media=matchMedia("(prefers-reduced-motion: reduce)")
    if(media.matches){onEnter();return}
    const scene=root.current!
    const finish=()=>onEnter()
    const ctx=gsap.context(()=>{
      const tl=gsap.timeline({onComplete:finish})
      if(letter)tl.to(letter,{scale:2.7,rotation:2,transformOrigin:"48% 54%",duration:1.65,ease:"power2.inOut"},0)
      tl.fromTo(scene,{"--bloom":"0%"},{"--bloom":"340%",duration:1.5,ease:"sine.inOut"},.32)
    },scene)
    const motionChanged=()=>{if(media.matches)finish()}
    media.addEventListener("change",motionChanged)
    return ()=>{ctx.revert();media.removeEventListener("change",motionChanged)}
  },[entered,onEnter,letter])
  useLayoutEffect(()=>{
    if(!entered)return
    title.current?.focus({preventScroll:true})
    const mm=gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)",()=>{
      const scope=gsap.utils.selector(root)
      gsap.to(scope(".canopy-shadow"),{rotation:2.8,xPercent:1.6,duration:8,yoyo:true,repeat:-1,ease:"sine.inOut",
        scrollTrigger:{trigger:scope(".memory-sheet")[0],start:"top bottom",end:"bottom top",toggleActions:"play pause resume pause"}})
      gsap.fromTo(scope(".second-grove"),{scale:1.2,yPercent:12,rotation:-3},{scale:1,yPercent:0,rotation:0,ease:"none",
        scrollTrigger:{trigger:next.current,start:"top bottom",end:"top top",scrub:true}})
      gsap.to(scope(".specimen"),{yPercent:-5,rotation:2.2,ease:"none",
        scrollTrigger:{trigger:root.current,start:"top top",end:"50% top",scrub:true}})
    },root)
    return ()=>mm.revert()
  },[entered])
  function visit(target:HTMLElement|null) {
    target?.focus({preventScroll:true})
    target?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"})
  }
  return <><main style={{"--branch-photo": `url("${import.meta.env.BASE_URL}_memoria/ramas.webp")` } as CSSProperties} ref={root} className={"museum "+(entered?"is-open":"is-entering")} aria-label="Museo de recuerdos" inert={!entered}>
    <section className="memory-sheet" aria-labelledby="museum-title">
      <div className="canopy-shadow" aria-hidden="true"/>
      <header className="museum-nav"><button onClick={onReturn}>Volver a la carta</button>
        {sound.available && <button onClick={sound.toggle} aria-pressed={sound.enabled}>{sound.enabled?"Silenciar papel":"Activar sonido del papel"}</button>}</header>
      <div className="museum-layout">
        <div className="memory-copy">
          <h1 id="museum-title" ref={title} tabIndex={-1}>Las cosas que <em>guardamos.</em></h1>
          <p className="museum-subtitle">Un museo que solo nosotros podemos entender.</p>
        </div>
        <div className="specimen">
          <div className="print" ref={stage} data-revealed={revealed}>
            <div className="ink-ground" aria-hidden="true"/>
            {!missing && <>
              <img className="whole-print" src={import.meta.env.BASE_URL + "_memoria/retrato.webp"} alt={revealed?"Sol con Snoopy y un ramo de flores al aire libre.":""} onError={()=>setMissing(true)} draggable={false}/>
              <img className="cut-print" src={import.meta.env.BASE_URL + "_memoria/snoopy.webp"} alt={revealed?"":"Snoopy entre las flores del ramo."} onError={()=>setMissing(true)} draggable={false}/>
            </>}
            {missing && <span className="missing-print">Fotografía privada disponible en la edición local.</span>}
            <button className="hold-area" aria-label="Recordar con Snoopy" aria-describedby="hold-hint" {...gesture}/>
          </div>
          <div className="specimen-caption"><span>Snoopy</span><button onClick={toggle} aria-expanded={revealed} aria-controls="tradicion">{revealed?"Volver al detalle":"Revelar recuerdo"}</button></div>
        </div>
        <div className="reading" aria-live="polite">
          <p id="hold-hint" hidden={revealed}>Mantén presionado a Snoopy o toca para recordar.</p>
          <blockquote id="tradicion" hidden={!revealed}>Hay tradiciones que quisiera conservar toda mi vida.</blockquote>
        </div>
      </div>
      <button className="turn-page" onClick={()=>visit(next.current)}>Siguiente paisaje <span aria-hidden="true">↓</span></button>
    </section>
    {entered && <section className="unwritten" ref={next} tabIndex={-1} aria-label="Segundo paisaje provisional">
      <div className="second-grove" aria-hidden="true"/>
      <div><p>El siguiente paisaje</p><h2>Por <em>escribir.</em></h2><button onClick={()=>visit(title.current)}>Volver a Snoopy</button></div>
    </section>}
  </main>{entered && <GalleryEntrance/>}</>
}
