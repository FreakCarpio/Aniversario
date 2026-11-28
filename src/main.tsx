import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import Premiere from "./premiere/Premiere"
import { Countdown } from "./components/Countdown"
import { readClock, release } from "./config/clock"
import "./styles/countdown.css"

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
    {clock.released ? <Premiere/> : <Countdown clock={clock}/>}
  </>
}
createRoot(document.getElementById("root")!).render(<Album/>)
