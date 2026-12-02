import {lazy, Suspense, useEffect, useRef, useState} from "react"
import {recordingTemplate, type ListeningTrack} from "./recordings"
import {privateEdition} from "../config/edition"

const ListeningRoom = lazy(() => import("./ListeningRoom"))
const Atlas = lazy(() => import("../universe/Atlas"))
const RecordRoom = lazy(() => import("../music/RecordRoom"))
const LetterRoom = lazy(() => import("../letter/LetterRoom"))
const local = privateEdition()
export function VoiceEntrance({lastPrint}: {lastPrint?: string}) {
  const boundary = useRef<HTMLDivElement>(null)
  const [tracks,setTracks] = useState<ListeningTrack[]|null>(null)
  useEffect(() => {
    if (!local) return
    const controller = new AbortController()
    async function open() {
      let catalog: ListeningTrack[] = []
      try {
        const response = await fetch(import.meta.env.BASE_URL + "_memoria/voz/catalogo.json",{signal:controller.signal,cache:"no-store"})
        if (response.ok && response.headers.get("content-type")?.includes("application/json")) catalog = await response.json()
      } catch { /* The private library is optional. */ }
      if (controller.signal.aborted) return
      if (import.meta.env.DEV && !catalog.length) catalog = recordingTemplate.map(({id,title})=>({id,title,available:false,transcript:null}))
      setTracks(import.meta.env.DEV ? catalog : catalog.filter(track=>track.available))
    }
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting)) {observer?.disconnect(); void open()}
    },{rootMargin:"125% 0px"}) : null
    if (observer && boundary.current) observer.observe(boundary.current)
    else void open()
    return () => {observer?.disconnect(); controller.abort()}
  },[])
  return <div ref={boundary}>{(!local || tracks !== null) && <Suspense fallback={null}>
    {!!tracks?.length && <ListeningRoom tracks={tracks} lastPrint={lastPrint}/>}
    <Atlas hasVoice={!!tracks?.length}/>
    <RecordRoom/>
    <LetterRoom/>
  </Suspense>}</div>
}
