import { defineConfig, type Plugin } from "vite"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import type { IncomingMessage, ServerResponse } from "node:http"

// Local proof only. These media are outside public/ and the static bundle.
const names = new Set(["snoopy.webp", "retrato.webp", "ramas.webp"])
const localPeers = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"])
async function memoryMedia(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = (req.url ?? "").split("?")[0]
  if (!url.startsWith("/_memoria/")) return next()
  const name = url.slice("/_memoria/".length)
  const host = req.headers.host?.replace(/:\d+$/, "")
  res.setHeader("Cache-Control", "private, no-store")
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin")
  if (!localPeers.has(req.socket.remoteAddress ?? "") || !["localhost","127.0.0.1","[::1]"].includes(host ?? "") ||
      !names.has(name) || !["GET","HEAD"].includes(req.method ?? "")) {
    res.writeHead(404).end()
    return
  }
  try {
    const bytes = await readFile(fileURLToPath(new URL("./media-private/museo/" + name, import.meta.url)))
    res.setHeader("Content-Type", "image/webp")
    res.end(req.method === "HEAD" ? undefined : bytes)
  } catch { res.writeHead(404).end() }
}
const localMuseum: Plugin = {
  name: "private-museum-preview",
  configureServer(server) {server.middlewares.use(memoryMedia)},
  configurePreviewServer(server) {server.middlewares.use(memoryMedia)}
}
export default defineConfig({
  plugins: [localMuseum],
  server: {fs: {deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/Nosotros-img/**", "**/private/**", "**/media-private/**", "**/docs/review/phase-03/**"]}}
})
