import {useEffect, useRef, useState} from "react"
import sleeve from "../premiere/materials/funda.webp"
import vinyl from "../premiere/materials/prensado.webp"
import {isLocal, playlist, provisional, readPrivateDedications, songs, type Song} from "./collection"
import {SpotifyPlayer} from "./SpotifyPlayer"
import {useRecordMotion} from "./useRecordMotion"
import "./record.css"

const ordered = [...songs].sort((a, b) => a.order - b.order)
const pad = (n: number) => String(n).padStart(2, "0")
// Grooved area of prensado.webp (674 × 682), split into one band per song.
// The first song is the outermost band, where the needle meets the record.
const center = {x: 336, y: 338}, outer = 322, inner = 128
const step = (outer - inner) / ordered.length

function visit(target: HTMLElement | null, keyboard: boolean, block: ScrollLogicalPosition = "start") {
  target?.focus({preventScroll: true})
  target?.scrollIntoView({behavior: keyboard || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block})
}

export default function RecordRoom() {
  const root = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const note = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLHeadingElement>(null)
  const [active, setActive] = useState<Song | null>(null)
  const [privateNotes, setPrivateNotes] = useState<Record<string, string>>({})
  useRecordMotion(root)
  useEffect(() => {
    const controller = new AbortController()
    readPrivateDedications(controller.signal).then(setPrivateNotes, () => {/* The private notes are optional. */})
    return () => controller.abort()
  }, [])
  function choose(song: Song) {
    setActive(song)
    // In one column the note lies under the list; keep it in view after a tap.
    if (matchMedia("(max-width: 839px)").matches) requestAnimationFrame(() => note.current?.scrollIntoView({block: "nearest", behavior: "instant"}))
  }
  const dedication = active && (privateNotes[active.id] ?? active.dedication)
  return <section ref={root} className="record-room" aria-labelledby="record-title">
    <div className="record-spread">
      <div className="record-objects" aria-hidden="true">
        <img className="record-sleeve" src={sleeve} alt="" draggable={false}/>
        <div className="record-home">
          <div className="record-flight">
            <span className="record-shadow"/>
            <div className="record-disc"><div className="record-spin">
              <img src={vinyl} alt="" draggable={false}/>
              <svg className="record-bands" viewBox="0 0 674 682">
                {ordered.map((song, i) => <circle key={song.id} className="record-band" data-active={active?.id === song.id}
                  cx={center.x} cy={center.y} r={outer - (i + .5) * step} strokeWidth={step - 4}/>)}
                {ordered.slice(1).map((song, i) => <circle key={song.id} className="record-gap" cx={center.x} cy={center.y} r={outer - (i + 1) * step}/>)}
              </svg>
              <span className="record-inscription">Alejandro y Sol</span>
            </div></div>
          </div>
        </div>
      </div>
      <article className="liner">
        <header className="liner-imprint"><span>Notas interiores</span><span>Lado A · {pad(ordered.length)} canciones</span></header>
        <h2 id="record-title" ref={title} tabIndex={-1}>Así suena <em>nuestro amor.</em></h2>
        <p className="liner-epigraph">«Hay canciones que dejaron de pertenecerle al mundo desde que empecé a dedicártelas a ti.»</p>
        <ol className="song-list">{ordered.map((song, i) => <li key={song.id}>
          <button type="button" aria-pressed={active?.id === song.id} aria-controls="liner-note" onClick={() => choose(song)}>
            <span className="song-number">{pad(i + 1)}<svg className="song-mark" viewBox="0 0 44 30" aria-hidden="true">
              <path pathLength="1" d="M31 6C23 1 8 3 4.5 12.5 1.5 21 13 27 24 25.5 35 24 41 15.5 36 8.5 32.5 4 25 3.4 19 4.6"/></svg></span>
            <span className="song-title">{song.title}</span>
            <span className="song-artist">{song.artist}</span>
          </button>
        </li>)}</ol>
        <div className="liner-note" id="liner-note" ref={note}>
          <div aria-live="polite" aria-atomic="true">
            {active ? <>
              <p className="note-label">Pista {pad(ordered.indexOf(active) + 1)} · {active.artist}</p>
              <h3>{active.title}</h3>
              {active.image && <img className="note-image" src={active.image.src} alt={active.image.alt}/>}
              {dedication ? <p className="note-dedication">{dedication}</p> :
                <p className="note-pending">{isLocal() ? "Dedicatoria por escribir." : "Su dedicatoria se conserva en la edición privada."}</p>}
            </> : <p className="note-invite">Elige una canción para leer su dedicatoria.</p>}
          </div>
          {active && <SpotifyPlayer song={active}/>}
        </div>
        <footer className="liner-colophon">
          {provisional && <span>Selección provisional · por confirmar</span>}
          {playlist.url ? <a href={playlist.url} target="_blank" rel="noopener noreferrer">
            La colección completa en Spotify <span aria-hidden="true">↗</span><span className="album-sr"> (se abre en otra pestaña)</span></a>
            : import.meta.env.DEV && <span>Playlist completa pendiente</span>}
          {/* The letter now follows the back cover, so its heading is centered with «El siguiente capítulo». */}
          <button type="button" onClick={event => visit(next.current, event.detail === 0, "center")}>Continuar hacia la carta <span aria-hidden="true">↓</span></button>
        </footer>
      </article>
    </div>
    <footer className="record-coda">
      <p>El siguiente capítulo</p>
      <h2 ref={next} tabIndex={-1}>Para mi <em>Princesa Hermosa.</em></h2>
      <button type="button" onClick={event => visit(title.current, event.detail === 0)}>Volver a la colección <span aria-hidden="true">↑</span></button>
    </footer>
  </section>
}
