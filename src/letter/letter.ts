// A string is a paragraph; {highlight} is a fragment the author wants to stand out.
export type LetterBlock = string | {highlight: string}

export interface Letter {
  draft: boolean
  date: string | null
  greeting: string | null
  body: LetterBlock[]
  signature: string | null
  postscript: string // The P. D. line that opens the hidden track
  dedication: string | null // Revealed by the P. D.
  audioTitle: string | null // Label for an optional original recording
  audio: boolean // Served flag; the private file names it as a file instead
}
export type LetterFile = Omit<Letter, "audio"> & {audio: string | null}

const text = (v: unknown): v is string => typeof v === "string" && !!v.trim()
const optional = (v: unknown) => v === null || text(v)
export const audioFile = (v: unknown) => v === null || (typeof v === "string" && /^[\p{L}\d][\p{L}\d _.()-]*\.(m4a|mp3|wav|ogg)$/iu.test(v))

export function validLetter(value: unknown): value is Omit<Letter, "audio"> & {audio: unknown} {
  if (!value || typeof value !== "object") return false
  const l = value as Record<string, unknown>
  return typeof l.draft === "boolean" && text(l.postscript) && [l.date, l.greeting, l.signature, l.dedication, l.audioTitle].every(optional)
    && Array.isArray(l.body) && l.body.length > 0
    && l.body.every(block => text(block) || (!!block && typeof block === "object" && text((block as {highlight?: unknown}).highlight)))
}

import {privateEdition as isLocal} from "../config/edition.ts"
export {isLocal}

// Served only to loopback, like the photographs and the voices. null means the private edition is elsewhere.
export async function readLetter(signal: AbortSignal): Promise<Letter | null> {
  if (!isLocal()) return null
  const response = await fetch(import.meta.env.BASE_URL + "_memoria/carta/carta.json", {signal, cache: "no-store"})
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return null
  const data: unknown = await response.json()
  if (!validLetter(data) || typeof data.audio !== "boolean") throw Error("Revisa el manifiesto de la carta.")
  return data as Letter
}

// Closing words, provisional until the author confirms them. They are not private.
export const epilogue = {
  years: "Dos años contigo.",
  eternity: "Y toda una eternidad por",
  written: "escribir.",
  always: "Contigo,",
  alwaysEnd: "siempre.",
  chapter: "Fin del segundo capítulo.",
  next: "Continuará…",
}
