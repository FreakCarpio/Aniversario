import {privateEdition} from "../config/edition.ts"

export interface AtlasStar {
  id: number
  month: string // YYYY-MM: the month each period of the relationship began, a narrative association
  position: readonly [number, number] // Percentages from top left of the plate
  discovered: boolean
  connections: readonly number[] // Draw each pair only once
}
// Titles and dedications are private (media-private/atlas/estrellas.json), keyed by id.
export interface StarText {title: string; dedication: string}

export const stars: readonly AtlasStar[] = [
  {id:1,month:"2024-12",position:[11,64.9],discovered:false,connections:[2,12]},
  {id:2,month:"2025-01",position:[17.1,76.1],discovered:false,connections:[3]},
  {id:3,month:"2025-02",position:[33,82.1],discovered:false,connections:[4,10]},
  {id:4,month:"2025-03",position:[49,86],discovered:false,connections:[5]},
  {id:5,month:"2025-04",position:[65,77],discovered:false,connections:[6,9]},
  {id:6,month:"2025-05",position:[80.9,82],discovered:false,connections:[7]},
  {id:7,month:"2025-06",position:[89.5,69],discovered:false,connections:[8]},
  {id:8,month:"2025-07",position:[73.5,60],discovered:false,connections:[9,23]},
  {id:9,month:"2025-08",position:[57.5,64],discovered:false,connections:[10,24]},
  {id:10,month:"2025-09",position:[41.5,70.9],discovered:false,connections:[11]},
  {id:11,month:"2025-10",position:[34,59.1],discovered:false,connections:[12,15]},
  {id:12,month:"2025-11",position:[17,52],discovered:false,connections:[13]},
  {id:13,month:"2025-12",position:[10,37],discovered:false,connections:[14]},
  {id:14,month:"2026-01",position:[26,39],discovered:false,connections:[15,17]},
  {id:15,month:"2026-02",position:[42,47.9],discovered:false,connections:[16]},
  {id:16,month:"2026-03",position:[49.5,33],discovered:false,connections:[17,24]},
  {id:17,month:"2026-04",position:[32.8,24.6],discovered:false,connections:[18,19]},
  {id:18,month:"2026-05",position:[22,13.4],discovered:false,connections:[]},
  {id:19,month:"2026-06",position:[48.8,15],discovered:false,connections:[20]},
  {id:20,month:"2026-07",position:[64.7,20],discovered:false,connections:[21,24]},
  {id:21,month:"2026-08",position:[80.7,12],discovered:false,connections:[22]},
  {id:22,month:"2026-09",position:[88,30],discovered:false,connections:[23]},
  {id:23,month:"2026-10",position:[82,48],discovered:false,connections:[24]},
  {id:24,month:"2026-11",position:[65.5,42],discovered:false,connections:[]},
]

const names = new Intl.DateTimeFormat("es-MX",{month:"long",year:"numeric",timeZone:"UTC"})
export function monthName(star: AtlasStar) {
  return names.format(new Date(star.month+"-02T12:00:00Z"))
}

const text = (v: unknown): v is string => typeof v === "string" && !!v.trim()
export async function readStarTexts(signal: AbortSignal): Promise<Record<number, StarText>> {
  if (!privateEdition()) return {}
  const response = await fetch(import.meta.env.BASE_URL + "_memoria/atlas/estrellas.json", {signal, cache:"no-store"})
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return {}
  const data: unknown = await response.json()
  if (!data || typeof data !== "object") return {}
  return Object.fromEntries(Object.entries(data as Record<string, Partial<StarText>>)
    .filter(([id, star]) => stars.some(item => String(item.id) === id) && text(star?.title) && text(star?.dedication))) as Record<number, StarText>
}
