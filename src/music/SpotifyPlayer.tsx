import {useEffect, useRef, useState} from "react"
import type {Song} from "./collection"

// Official iFrame API: https://developer.spotify.com/documentation/embeds/references/iframe-api
interface EmbedController {
  loadEntity(uriOrUrl: string): void
  pause(): void
  destroy(): void
  addListener(event: "ready" | "error" | "playback_update", handler: (event: {data?: {isPaused?: boolean}}) => void): void
}
interface IFrameAPI {
  createController(target: HTMLElement, options: {uri: string; height: string}, created: (controller: EmbedController) => void): void
}
declare global {
  interface Window {onSpotifyIframeApiReady?: (api: IFrameAPI) => void}
}

const apiSource = "https://open.spotify.com/embed/iframe-api/v1"
let api: Promise<IFrameAPI> | null = null
function loadApi() {
  api ??= new Promise<IFrameAPI>((resolve, reject) => {
    window.onSpotifyIframeApiReady = resolve
    const script = document.createElement("script")
    script.src = apiSource
    script.async = true
    script.onerror = () => {forgetApi(); reject(Error("Spotify no respondió"))}
    document.body.append(script)
  })
  return api
}
function forgetApi() {
  api = null
  document.querySelectorAll(`script[src="${apiSource}"]`).forEach(script => script.remove())
}

type Status = "idle" | "loading" | "ready" | "unavailable"

export function SpotifyPlayer({song}: {song: Song}) {
  const host = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const embed = useRef<EmbedController | null>(null)
  const uri = useRef(song.spotifyUri)
  const quietUntil = useRef(0)
  const timer = useRef(0)
  const [status, setStatus] = useState<Status>("idle")
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    uri.current = song.spotifyUri
    setFailed(false)
    embed.current?.loadEntity(song.spotifyUri)
  }, [song.spotifyUri])
  useEffect(() => () => {clearTimeout(timer.current); embed.current?.destroy(); embed.current = null}, [])
  useEffect(() => {
    if (status !== "ready") return
    // Spotify must never overlap a personal recording (Developer Policy III.7).
    const recordingStarted = (event: Event) => {
      if (!(event.target instanceof HTMLMediaElement) || !embed.current) return
      quietUntil.current = performance.now() + 1500
      embed.current.pause()
    }
    document.addEventListener("play", recordingStarted, true)
    return () => document.removeEventListener("play", recordingStarted, true)
  }, [status])

  function open() {
    if (status === "loading") return
    // The trigger disappears once the player is ready, so its focus moves into the embed.
    const hadFocus = document.activeElement === trigger.current
    setStatus("loading")
    let settled = false
    const fail = () => {
      if (settled) return
      settled = true
      embed.current?.destroy()
      embed.current = null
      forgetApi()
      setStatus("unavailable")
    }
    timer.current = window.setTimeout(fail, 15000)
    loadApi().then(spotify => {
      if (!host.current || settled) return
      const target = document.createElement("div")
      host.current.replaceChildren(target)
      spotify.createController(target, {uri: uri.current, height: "152"}, controller => {
        embed.current = controller
        controller.addListener("ready", () => {
          if (settled) return
          settled = true
          clearTimeout(timer.current)
          setStatus("ready")
          if (hadFocus) host.current?.querySelector("iframe")?.focus()
        })
        controller.addListener("error", () => setFailed(true))
        controller.addListener("playback_update", ({data}) => {
          if (data?.isPaused === false && performance.now() > quietUntil.current)
            document.querySelectorAll("audio").forEach(audio => audio.pause())
        })
      })
      // Only an accessible name is added; src and permissions remain Spotify's own.
      host.current.querySelector("iframe")?.setAttribute("title", "Reproductor de Spotify")
    }, () => {clearTimeout(timer.current); fail()})
  }

  return <div className="listen">
    <div className="listen-actions">
      {status !== "ready" && <button type="button" ref={trigger} className="listen-open" aria-disabled={status === "loading"} onClick={open}>
        <span aria-hidden="true">▷</span>{status === "unavailable" ? "Intentar de nuevo" : "Escuchar aquí"}
      </button>}
      <a href={song.spotifyUrl} target="_blank" rel="noopener noreferrer">
        Abrir en Spotify <span aria-hidden="true">↗</span><span className="album-sr"> (se abre en otra pestaña)</span>
      </a>
    </div>
    <div className="spotify-slot" ref={host} hidden={status === "idle" || status === "unavailable"}/>
    <p className="listen-status" role="status">
      {status === "loading" ? "Preparando el reproductor de Spotify…" :
        status === "unavailable" ? "Spotify no respondió en esta página. Puedes abrir la canción en Spotify." :
        failed ? "Spotify no pudo reproducirla aquí. Puedes abrirla en Spotify." : ""}
    </p>
    <p className="listen-note">La reproducción completa depende de la cuenta de Spotify y del navegador.</p>
  </div>
}
