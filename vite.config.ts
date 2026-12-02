import {serveVoice} from "./server/voice.ts"
import {serveLetter} from "./server/letter.ts"
import {defineConfig, type Plugin} from "vite"
import {readFile} from "node:fs/promises"
import {fileURLToPath} from "node:url"
import type {IncomingMessage, ServerResponse} from "node:http"

// GitHub Pages serves /Aniversario/; the private host may use another base (ALBUM_BASE).
const base = process.env.ALBUM_BASE ?? "/Aniversario/"
const museumFiles = new Set(["snoopy.webp", "retrato.webp", "ramas.webp"])
const peers = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"])

async function memoryMedia(req: IncomingMessage, res: ServerResponse, next: () => void, voices: string, letters: string) {
  const pathname = (req.url ?? "").split("?")[0]
  const relative = pathname.startsWith(base) ? pathname.slice(base.length) : pathname.slice(1)
  if (!relative.startsWith("_memoria/")) return next()
  const name = relative.slice("_memoria/".length)
  const host = req.headers.host?.replace(/:\d+$/, "")
  res.setHeader("Cache-Control", "private, no-store")
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin")
  const local = peers.has(req.socket.remoteAddress ?? "") && ["localhost","127.0.0.1","[::1]"].includes(host ?? "")
  const album = /^(?:fragmentos\/(?:catalogo\.json|f\d{3,6}-(?:640|1440)\.webp)|musica\/dedicatorias\.json|atlas\/estrellas\.json)$/.test(name)
  const voice = name.startsWith("voz/")
  const letter = name === "carta/carta.json" || name === "carta/pista"
  if (!local || (!museumFiles.has(name) && !album && !voice && !letter) || !["GET","HEAD"].includes(req.method ?? "")) {
    res.writeHead(404).end()
    return
  }
  if (voice) return serveVoice(req,res,name.slice(4),voices)
  if (letter) return serveLetter(req,res,name.slice(6),letters)
  try {
    const file = album ? name : "museo/" + name
    const bytes = await readFile(fileURLToPath(new URL("./media-private/" + file, import.meta.url)))
    res.setHeader("Content-Type", name.endsWith(".json") ? "application/json; charset=utf-8" : "image/webp")
    res.end(req.method === "HEAD" ? undefined : bytes)
  } catch { res.writeHead(404).end() }
}

export function albumConfig(voices = fileURLToPath(new URL("./media-private/voz/",import.meta.url)), letters = fileURLToPath(new URL("./media-private/carta/",import.meta.url))) {
  const privatePreview: Plugin = {
    name: "private-album-preview",
    configureServer(server) {server.middlewares.use((req,res,next)=>memoryMedia(req,res,next,voices,letters))},
    configurePreviewServer(server) {server.middlewares.use((req,res,next)=>memoryMedia(req,res,next,voices,letters))}
  }
  return defineConfig({
    base,
    plugins: [privatePreview],
    server: {fs: {deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/Nosotros-img/**", "**/private/**", "**/media-private/**", "**/docs/review/phase-0{3,4,5,6,7,8,9}/**", "**/release-private/**"]}}
  })
}
export default albumConfig()
