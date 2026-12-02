import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import Premiere from "./premiere/Premiere"
import { Countdown } from "./components/Countdown"
import { readClock, release } from "./config/clock"
import { privateEdition, privateUrl } from "./config/edition"
import "./styles/countdown.css"

// The public countdown carries nothing personal: on release day it hands over to the private edition.
function Handoff() {
  useEffect(() => { location.replace(privateUrl()) }, [])
  return <main className="handoff"><p>Contigo, siempre</p><a href={privateUrl()}>Abrir nuestra edición <span aria-hidden="true">→</span></a></main>
}

function Album() {
  const [now, setNow] = useState(Date.now)
  const [preview, setPreview] = useState<number | null>(null)
  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const interval = window.setInterval(refresh, 1000)
    document.addEventListener("visibilitychange", refresh)
    window.addEventListener("pageshow", refresh)
    return () => {
      clearInterval(interval)
      document.removeEventListener("visibilitychange", refresh)
      window.removeEventListener("pageshow", refresh)
    }
  }, [])
  const clock = readClock(preview ?? now)
  return <>
    {import.meta.env.DEV && ["localhost","127.0.0.1","[::1]"].includes(location.hostname) &&
      <nav className="demo" aria-label="Vista de diseño">
        <span>VISTA DE DISEÑO</span>
        <button aria-pressed={!clock.released} onClick={() => setPreview(now < release ? null : release - 1000)}>01 · Countdown</button>
        <button aria-pressed={clock.released} onClick={() => setPreview(release)}>02 · Aniversario</button>
      </nav>}
    {!clock.released ? <Countdown clock={clock}/> : privateUrl() && !privateEdition() ? <Handoff/> : <Premiere/>}
  </>
}
createRoot(document.getElementById("root")!).render(<Album/>)
