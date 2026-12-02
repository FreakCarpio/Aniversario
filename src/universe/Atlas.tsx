import {useEffect,useRef,useState} from "react"
import {Graticule} from "./Graticule"
import {monthName,readStarTexts,stars,type AtlasStar,type StarText} from "./stars"
import {privateEdition} from "../config/edition"
import {useAtlasMotion} from "./useAtlasMotion"
import {tapeCurves} from "../voice/tapeCurves"
import "./atlas.css"

const storageKey="contigo.atlas.discoveries.v1"
function initialDiscoveries() {
  const found=new Set(stars.filter(star=>star.discovered).map(star=>star.id))
  try {
    const saved:unknown=JSON.parse(sessionStorage.getItem(storageKey) ?? "[]")
    if(Array.isArray(saved)) for(const id of saved) if(stars.some(star=>star.id===id)) found.add(id)
  } catch { /* The current visit also works with browser storage disabled. */ }
  return found
}
const pad=(id:number)=>String(id).padStart(2,"0")
const links=stars.flatMap(star=>star.connections.map(id=>({from:star,to:stars.find(item=>item.id===id)!})))

function SiderealMark({anniversary}: {anniversary:boolean}) {
  return <svg className="sidereal-mark" viewBox="-18 -18 36 36" aria-hidden="true">
    {anniversary && <g className="anniversary-seal" fill="none"><circle r="14.5"/><circle r="11.6" strokeDasharray="1 2.7"/></g>}
    <circle className="star-orbit" r="10.5" fill="none"/>
    <path className="star-grain" d="M0 -10 Q1 -1.8 7.5 0 Q1 1.8 0 10 Q-1 1.8 -7.5 0 Q-1 -1.8 0 -10Z"/>
    <path className="star-cross" d="M-4.6 -4.6L4.6 4.6M-4.6 4.6L4.6 -4.6"/>
    <circle className="star-core" r="1.7"/>
  </svg>
}

export default function Atlas({hasVoice}:{hasVoice:boolean}) {
  const root=useRef<HTMLElement>(null)
  const sheet=useRef<HTMLDivElement>(null)
  const chart=useRef<HTMLDivElement>(null)
  const reading=useRef<HTMLElement>(null)
  const [active,setActive]=useState<AtlasStar|null>(null)
  const [discovered,setDiscovered]=useState(initialDiscoveries)
  const [cursor,setCursor]=useState(1)
  const [texts,setTexts]=useState<Record<number,StarText>>({})
  useEffect(()=>{
    const controller=new AbortController()
    readStarTexts(controller.signal).then(setTexts,()=>{/* Without its texts the atlas still opens every month. */})
    return ()=>controller.abort()
  },[])
  useAtlasMotion(root)

  function focusPin(id:number) {
    chart.current?.querySelector<HTMLButtonElement>(`[data-star="${id}"]`)?.focus({preventScroll:true})
  }
  function open(star:AtlasStar, focus=false) {
    // A selection from the moving tape or the runout belongs on the open plate.
    const box=chart.current!.getBoundingClientRect()
    if(box.top>innerHeight*.48 || box.bottom<innerHeight*.25) sheet.current?.scrollIntoView({behavior:"instant"})
    setActive(star);setCursor(star.id)
    if(!discovered.has(star.id)){
      const next=new Set(discovered).add(star.id)
      setDiscovered(next)
      try{sessionStorage.setItem(storageKey,JSON.stringify([...next]))}catch{/* In-memory discovery remains available. */}
    }
    if(focus)focusPin(star.id)
    if(matchMedia("(max-width: 839px)").matches) requestAnimationFrame(()=>reading.current?.scrollIntoView({block:"nearest",behavior:"instant"}))
  }
  function overview(){
    setActive(null)
    requestAnimationFrame(()=>{sheet.current?.scrollIntoView({behavior:"instant"});focusPin(cursor)})
  }
  function advance(delta:number,focus=false) {
    const index=active?stars.indexOf(active):delta>0?-1:0
    open(stars[(index+delta+stars.length)%stars.length],focus)
  }
  return <section ref={root} className="atlas" aria-labelledby="atlas-title" onKeyDown={e=>{
    if(e.key==="Escape" && active){e.preventDefault();overview()}
  }}>
    {!hasVoice && <div className="atlas-prelude" aria-hidden="true"><svg className="atlas-seed" viewBox="0 0 1000 100" preserveAspectRatio="none">
      {tapeCurves.map(d=><path key={d} d={d} pathLength="160" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeDasharray=".12 2.9"/>)}
    </svg></div>}
    <div className="atlas-sheet" ref={sheet}>
      <header className="atlas-colophon"><span>Nuestro pequeño universo</span><span>Diciembre 2024 — Noviembre 2026</span></header>
      <div className="atlas-spread">
        <div className="atlas-title">
          <h2 id="atlas-title">De todas las <span>estrellas, <em>tú.</em></span></h2>
          <p>24 meses, 24 estrellas, <br/>24 razones para elegirte.</p>
        </div>
        <div className="atlas-chart" ref={chart} role="group" aria-label="Constelación de 24 meses">
          <div className="atlas-plate" aria-hidden="true" style={{transformOrigin:active ? `${active.position[0]}% ${active.position[1]}%`:"50% 50%",scale:active?"1.025":"1"}}><Graticule/></div>
          <svg className="atlas-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {links.map(({from,to})=><line key={from.id+"-"+to.id} x1={from.position[0]} y1={from.position[1]} x2={to.position[0]} y2={to.position[1]}
              className={active && [from.id,to.id].includes(active.id)?"lit":undefined} pathLength="1" vectorEffect="non-scaling-stroke"/>)}
          </svg>
          {stars.map(star=><button type="button" key={star.id} className="atlas-star" data-star={star.id}
            data-anniversary={star.id===24} data-found={discovered.has(star.id)} aria-pressed={active?.id===star.id}
            style={{left:star.position[0]+"%",top:star.position[1]+"%"}}
            aria-label={`Estrella ${star.id}, ${monthName(star)}${star.id===24?", segundo aniversario":""}`}
            aria-controls="atlas-reading" tabIndex={cursor===star.id?0:-1} onClick={()=>open(star)}
            onKeyDown={e=>{
              const key=e.key
              if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(key))return
              e.preventDefault()
              const idx=stars.indexOf(star)
              const next=key==="Home"?0:key==="End"?23:(idx+(key==="ArrowRight"||key==="ArrowDown"?1:-1)+24)%24
              open(stars[next],true)
            }}>
            <span className="star-face"><SiderealMark anniversary={star.id===24}/>
              {([1,12,24].includes(star.id) || active?.id===star.id) && <small aria-hidden="true">{star.id===24?"XXIV":star.id===12?"XII":star.id===1?"I":pad(star.id)}</small>}
            </span>
          </button>)}
        </div>
        <section className="atlas-reader" ref={reading} aria-label="Lectura de las estrellas">
          <div id="atlas-reading" aria-live="polite" aria-atomic="true">
            {active ? <><p className="atlas-date">{monthName(active)}{active.id===24?" · Segundo aniversario":""}</p>
              {texts[active.id] ? <><h3>{texts[active.id].title}</h3><p className="atlas-dedication">{texts[active.id].dedication}</p></> :
                <p className="atlas-dedication">{privateEdition() ? "" : "Su razón se conserva en la edición privada."}</p>}</> :
              <p className="atlas-invite">Elige una estrella para leer su razón.</p>}
          </div>
          <div className="atlas-controls">
            <label><span className="album-sr">Elegir un mes</span><select value={active?.id ?? ""} onChange={e=>open(stars.find(item=>item.id===Number(e.target.value))!)}>
              <option value="" disabled>Elegir un mes</option>
              {stars.map(s=><option key={s.id} value={s.id}>{monthName(s)}</option>)}
            </select></label>
            <button type="button" aria-label="Estrella anterior" onClick={()=>advance(-1)}>←</button>
            <button type="button" aria-label="Estrella siguiente" onClick={()=>advance(1)}>→</button>
          </div>
          {active && <button type="button" className="atlas-back" onClick={overview}>Volver a la vista general</button>}
        </section>
      </div>
    </div>
    <footer className="atlas-coda" aria-labelledby="groove-title">
      <div className="atlas-disc" aria-hidden="true">
        <svg viewBox="0 0 300 300"><g fill="none" stroke="currentColor">
          {Array.from({length:20},(_,i)=><circle key={i} cx="150" cy="150" r={45+i*5.35} strokeWidth={i%5===0?.75:.35}/>)}
          <circle cx="150" cy="150" r="37"/><circle cx="150" cy="150" r="2.4"/>
        </g></svg>
      </div>
      <div className="atlas-next"><p>El siguiente capítulo</p><h2 id="groove-title">Así suena <em>nuestro amor.</em></h2>
        <button type="button" onClick={overview}>Volver al atlas ↑</button></div>
    </footer>
  </section>
}
