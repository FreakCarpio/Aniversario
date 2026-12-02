export const recordingIds = ["primer-beso", "eras-tu", "suenos-contigo"] as const
export type RecordingId = typeof recordingIds[number]

export interface RecordingEntry {
  id: RecordingId
  title: string
  file: string | null
  transcript: string | null
}

export interface ListeningTrack extends Omit<RecordingEntry, "file"> {
  available: boolean
}

export function validEntry(value: unknown): value is RecordingEntry {
  if (!value || typeof value !== "object") return false
  const entry = value as Partial<RecordingEntry>
  return recordingIds.some(id => id === entry.id) && typeof entry.title === "string" && !!entry.title.trim()
    && (entry.file === null || (typeof entry.file === "string" && /^[\p{L}\d][\p{L}\d _.()-]*\.(m4a|mp3|wav|ogg)$/iu.test(entry.file)))
    && (entry.transcript === null || typeof entry.transcript === "string")
}


export const recordingTemplate: RecordingEntry[] = [
  {id:"primer-beso",title:"Desde aquel primer beso.",file:null,transcript:null},
  {id:"eras-tu",title:"Cuando entendí que eras tú.",file:null,transcript:null},
  {id:"suenos-contigo",title:"Todo lo que sueño contigo.",file:null,transcript:null},
]
