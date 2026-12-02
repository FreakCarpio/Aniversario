import {tapeCurves} from "./tapeCurves"
import {useLayoutEffect, useRef, useState} from "react"
import {gsap} from "gsap"
import {ScrollTrigger} from "gsap/ScrollTrigger"
import type {ListeningTrack} from "./recordings"
import {TapePlayer} from "./TapePlayer"
import reel from "./bobina.webp"
import "./voice.css"

gsap.registerPlugin(ScrollTrigger)

export default function ListeningRoom({tracks,lastPrint}: {tracks:ListeningTrack[];lastPrint?:string}) {
  const [selected,setSelected] = useState(()=>tracks.find(track=>track.available)?.id ?? tracks[0].id)
  const track = tracks.find(item=>item.id===selected)!
  const room = useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    const motion = gsap.matchMedia()
    motion.add("(prefers-reduced-motion: no-preference)",()=>{
      const scope=gsap.utils.selector(room)
      const joint=scope(".voice-splice")[0]
      const enter=gsap.timeline({scrollTrigger:{trigger:joint,start:"top bottom",end:"bottom 24%",scrub:true}})
      if (lastPrint) enter.fromTo(scope(".splice-print"),{clipPath:"inset(0% 0% 0% 0%)"},{clipPath:"inset(48% 0% 49% 0%)",ease:"sine.inOut"},0)
      enter.fromTo(scope(".splice-tape"),{scaleX:.12},{scaleX:1,ease:"none"},0)
        .fromTo(scope(".reel-print img"),{scale:1.055,yPercent:1},{scale:1,yPercent:0,ease:"sine.out"},.15)
      gsap.fromTo(scope(".tape-tail path"),{strokeDasharray:"1 0"},{strokeDasharray:".12 2.9",ease:"sine.inOut",
        scrollTrigger:{trigger:scope(".voice-runout")[0],start:"top 96%",end:"bottom bottom",scrub:true}})
    },room)
    return ()=>motion.revert()
  },[lastPrint])

  return <section ref={room} className="voice-room" aria-labelledby="voice-title">
    <div className="voice-splice" aria-hidden="true">
      {lastPrint && <img className="splice-print" alt="" src={lastPrint} loading="lazy"/>}
      <span className="splice-tape"/>
    </div>
    <div className="voice-sheet">
      <header className="voice-heading"><h2 id="voice-title">Si pudieras escuchar <em>mi corazón.</em></h2>
        <p>Palabras que solo son para ti.</p></header>
      <div className="voice-desk">
        <figure className="reel-print"><img src={reel} loading="lazy" alt="Una bobina de cinta magnética con la punta suelta sobre una caja de tela vino."/></figure>
        <div className="voice-cue">
          <h3>Cintas de voz</h3>
          <ol className="cue-list">{tracks.map((item,i)=><li key={item.id}>
            <button type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>
              <span className="cue-number" aria-hidden="true">0{i+1}</span><span>{item.title}</span>
              <span className="cue-mark" aria-hidden="true">{selected===item.id?"●":"○"}</span>
            </button>
          </li>)}</ol>
          {track.available ? <TapePlayer key={track.id} track={track}/> :
            import.meta.env.DEV && <p className="voice-notice" role="status">Grabación pendiente en esta edición de desarrollo.</p>}
        </div>
      </div>
    </div>
    <footer className="voice-runout">
      <svg className="tape-tail" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          {tapeCurves.map(d=><path key={d} pathLength="160" d={d}/>)}
        </g>
      </svg>
      <button type="button" onClick={event=>{
        const heading=document.getElementById("folio-3")
        heading?.focus({preventScroll:true})
        heading?.scrollIntoView({behavior:event.detail===0 || matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})
      }}>Volver a las fotografías <span aria-hidden="true">↑</span></button>
    </footer>
  </section>
}
