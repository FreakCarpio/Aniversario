import type { RefObject } from "react"
import sleeve from "./materials/funda.webp"
import vinyl from "./materials/prensado.webp"

interface ArtworkProps {
  ready: boolean
  start: RefObject<HTMLButtonElement | null>
  begin: () => void
}

export function AlbumArtwork({ready, start, begin}: ArtworkProps) {
  return <>
    <div className="record-travel" aria-hidden="true">
      <div className="pressing">
        <img src={vinyl} alt="" draggable={false}/>
        <span className="record-name">Alejandro y Sol</span>
      </div>
    </div>
    <div className="sleeve-travel">
      <img className="cloth-sleeve" src={sleeve} alt="" draggable={false}/>
      {ready && <button className="play-intro" ref={start} onClick={begin}>Comenzar</button>}
    </div>
  </>
}
