import type {IncomingMessage, ServerResponse} from "node:http"
import {readFile, stat} from "node:fs/promises"
import path from "node:path"
import {audioFile, validLetter, type LetterFile} from "../src/letter/letter.ts"
import {streamAudio} from "./voice.ts"

// carta.json reaches the page with `audio` reduced to whether the recording exists; pista streams it.
export async function serveLetter(req: IncomingMessage, res: ServerResponse, resource: string, directory: string) {
  try {
    const letter: unknown = JSON.parse(await readFile(path.join(directory, "carta.json"), "utf8"))
    if (!validLetter(letter) || !audioFile(letter.audio)) throw Error("Carta inválida")
    const {audio} = letter as LetterFile
    const file = audio ? path.join(directory, audio) : null
    const info = file ? await stat(file).catch(() => null) : null
    const available = !!info?.isFile() && info.size > 0
    if (resource === "carta.json") {
      res.setHeader("Content-Type", "application/json; charset=utf-8")
      res.end(req.method === "HEAD" ? undefined : JSON.stringify({...letter, audio: available}))
      return
    }
    if (resource === "pista" && file && available) return await streamAudio(req, res, file)
    res.writeHead(404).end()
  } catch {res.writeHead(404).end()}
}
