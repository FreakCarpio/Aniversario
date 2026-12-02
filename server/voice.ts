import type {IncomingMessage, ServerResponse} from "node:http"
import {createReadStream} from "node:fs"
import {readFile, stat} from "node:fs/promises"
import path from "node:path"
import {recordingIds, validEntry, type RecordingEntry} from "../src/voice/recordings.ts"

const mime: Record<string,string> = {".m4a":"audio/mp4", ".mp3":"audio/mpeg", ".wav":"audio/wav", ".ogg":"audio/ogg"}

function byteRange(header: string, size: number) {
  const range = /^bytes=(\d*)-(\d*)$/.exec(header)
  if (!range || (!range[1] && !range[2])) return null
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
  const end = range[1] && range[2] ? Math.min(Number(range[2]),size - 1) : size - 1
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end && start < size ? {start,end} : null
}

export async function serveVoice(req: IncomingMessage, res: ServerResponse, resource: string, directory: string) {
  try {
    const manifest: unknown = JSON.parse(await readFile(path.join(directory,"cintas.json"),"utf8"))
    if (!Array.isArray(manifest) || !manifest.every(validEntry) || manifest.length !== recordingIds.length ||
        new Set(manifest.map(entry => entry.id)).size !== manifest.length) throw Error("Catálogo inválido")
    const entries: RecordingEntry[] = manifest
    if (resource === "catalogo.json") {
      const tracks = await Promise.all(entries.map(async ({id,title,file,transcript}) => {
        const info = file ? await stat(path.join(directory,file)).catch(()=>null) : null
        const available = !!info?.isFile() && info.size > 0
        return {id,title,available,transcript:available ? transcript : null}
      }))
      res.setHeader("Content-Type","application/json; charset=utf-8")
      res.end(req.method === "HEAD" ? undefined : JSON.stringify(tracks))
      return
    }
    const track = entries.find(entry=>resource === entry.id + "/audio")
    if (!track?.file) {res.writeHead(404).end(); return}
    await streamAudio(req,res,path.join(directory,track.file))
  } catch {res.writeHead(404).end()}
}

// GET and HEAD with byte ranges, which Safari needs to play and seek. Throws if the file is missing.
export async function streamAudio(req: IncomingMessage, res: ServerResponse, filename: string) {
  const info = await stat(filename)
  if (!info.isFile() || !info.size) {res.writeHead(404).end(); return}
  const range = req.headers.range ? byteRange(req.headers.range,info.size) : null
  res.setHeader("Accept-Ranges","bytes")
  if (req.headers.range && !range) {
    res.writeHead(416,{"Content-Range":"bytes */"+info.size}).end()
    return
  }
  res.setHeader("Content-Type",mime[path.extname(filename).toLowerCase()])
  res.setHeader("Content-Length",range ? range.end-range.start+1 : info.size)
  if (range) res.setHeader("Content-Range",`bytes ${range.start}-${range.end}/${info.size}`)
  res.statusCode = range ? 206 : 200
  if (req.method === "HEAD") {res.end(); return}
  const stream = createReadStream(filename,range ?? {})
  res.on("close",()=>stream.destroy())
  stream.on("error",()=>res.destroy())
  stream.pipe(res)
}
