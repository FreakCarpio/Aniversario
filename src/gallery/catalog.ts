import {privateEdition} from "../config/edition"
export type Chapter = 1 | 2 | 3

export interface Photograph {
  image: string
  matchFrom?: string
  title: string
  date: string | null
  dedication: string
  draft: boolean
  alt: string
  focal: {x: number; y: number}
  width: number
  height: number
  chapter: Chapter
  order: number
}

export const chapters = [
  {id: 1, roman: "I", title: "Cuando todo", ending: "comenzó"},
  {id: 2, roman: "II", title: "Qué bonito ha sido", ending: "vivir contigo"},
  {id: 3, roman: "III", title: "Y todavía nos", ending: "queda tanto"},
] as const

const media = import.meta.env.BASE_URL + "_memoria/fragmentos/"
export const photoUrl = (photo: Photograph, width: 640 | 1440) => media + photo.image + "-" + width + ".webp"

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}
const coordinate = (n: unknown) => typeof n === "number" && n >= 0 && n <= 100
const positive = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n > 0
function isPhoto(value: unknown): value is Photograph {
  if (!record(value) || !record(value.focal)) return false
  return typeof value.image === "string" && /^f\d{3,6}$/.test(value.image)
    && [value.title,value.alt,value.dedication].every(text => typeof text === "string" && text.trim())
    && (value.date === null || typeof value.date === "string") && typeof value.draft === "boolean"
    && (value.matchFrom === undefined || typeof value.matchFrom === "string")
    && coordinate(value.focal.x) && coordinate(value.focal.y)
    && positive(value.width) && positive(value.height) && positive(value.order)
    && (value.chapter === 1 || value.chapter === 2 || value.chapter === 3)
}
export async function readCatalog(signal: AbortSignal): Promise<Photograph[]> {
  if (!privateEdition()) return []
  const response = await fetch(media + "catalogo.json", {signal, cache:"no-store"})
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return []
  const data: unknown = await response.json()
  if (!record(data) || !Array.isArray(data.photos) || !data.photos.every(isPhoto))
    throw new Error("Revisa los campos del catálogo fotográfico.")
  if (new Set(data.photos.map(item => item.image)).size !== data.photos.length)
    throw new Error("Cada fotografía necesita un identificador único.")
  return data.photos.sort((a,b) => a.chapter - b.chapter || a.order - b.order || a.image.localeCompare(b.image))
}
