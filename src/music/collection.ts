export interface Song {
  id: string // Spotify track id; also the key in the private dedications file
  order: number
  title: string
  artist: string
  spotifyUrl: string // https://open.spotify.com/track/<id>
  spotifyUri: string // spotify:track:<id>
  dedication: string | null // Public text only. Private ones go in media-private/musica/dedicatorias.json
  image: {src: string; alt: string} | null // Only an image the author is allowed to publish
}

// Definitive selection, in the order of the playlist the author delivered (Fase 09). Track ids are the last
// segment of the links he supplied. Dedications are private: media-private/musica/dedicatorias.json, keyed by id.
export const provisional = false

export const playlist: {url: string | null; uri: string | null} = {
  url: "https://open.spotify.com/playlist/29Cc1jMqqRWKSnavtFUn2Z", uri: "spotify:playlist:29Cc1jMqqRWKSnavtFUn2Z"}

export const songs: readonly Song[] = [
  {id:"4lQWZGUrquRfH9se6nlmp3",order:1,title:"Amarte es un placer",artist:"Luis Miguel",
    spotifyUrl:"https://open.spotify.com/track/4lQWZGUrquRfH9se6nlmp3",spotifyUri:"spotify:track:4lQWZGUrquRfH9se6nlmp3",dedication:null,image:null},
  {id:"2jFglF0pDwhrrXmeWZvmKY",order:2,title:"Te amo",artist:"Alexander Acha",
    spotifyUrl:"https://open.spotify.com/track/2jFglF0pDwhrrXmeWZvmKY",spotifyUri:"spotify:track:2jFglF0pDwhrrXmeWZvmKY",dedication:null,image:null},
  {id:"5qlJg0Wbj3sslxfwiaRNpq",order:3,title:"I Don't Want To Miss A Thing - From \"Armageddon\" Soundtrack",artist:"Aerosmith",
    spotifyUrl:"https://open.spotify.com/track/5qlJg0Wbj3sslxfwiaRNpq",spotifyUri:"spotify:track:5qlJg0Wbj3sslxfwiaRNpq",dedication:null,image:null},
  {id:"35E8of4u0B5PI8o4Hy0tWq",order:4,title:"Verona",artist:"Muse",
    spotifyUrl:"https://open.spotify.com/track/35E8of4u0B5PI8o4Hy0tWq",spotifyUri:"spotify:track:35E8of4u0B5PI8o4Hy0tWq",dedication:null,image:null},
  {id:"66iygyOSvvoQQsKJ1vEXfT",order:5,title:"Tú de Qué Vas",artist:"Franco De Vita",
    spotifyUrl:"https://open.spotify.com/track/66iygyOSvvoQQsKJ1vEXfT",spotifyUri:"spotify:track:66iygyOSvvoQQsKJ1vEXfT",dedication:null,image:null},
  {id:"2A1izwuHiZjoxyH6y6W0U4",order:6,title:"Eres Mi Religión",artist:"Maná y Joy",
    spotifyUrl:"https://open.spotify.com/track/2A1izwuHiZjoxyH6y6W0U4",spotifyUri:"spotify:track:2A1izwuHiZjoxyH6y6W0U4",dedication:null,image:null},
  {id:"51LfO8PLG7Qi0sUwA74tCw",order:7,title:"Si Tú Quieres",artist:"Elefante",
    spotifyUrl:"https://open.spotify.com/track/51LfO8PLG7Qi0sUwA74tCw",spotifyUri:"spotify:track:51LfO8PLG7Qi0sUwA74tCw",dedication:null,image:null},
  {id:"0WXSnjqHBvN7dHNCzWmTPk",order:8,title:"Te Quiero Tanto",artist:"Danna Paola",
    spotifyUrl:"https://open.spotify.com/track/0WXSnjqHBvN7dHNCzWmTPk",spotifyUri:"spotify:track:0WXSnjqHBvN7dHNCzWmTPk",dedication:null,image:null},
  {id:"5tyznRXlcIx0XlQ7S8iCMW",order:9,title:"Love",artist:"Zoé",
    spotifyUrl:"https://open.spotify.com/track/5tyznRXlcIx0XlQ7S8iCMW",spotifyUri:"spotify:track:5tyznRXlcIx0XlQ7S8iCMW",dedication:null,image:null},
  {id:"4WtO0pdIHTuVwQAVFmfIHQ",order:10,title:"Te Amo",artist:"Franco De Vita",
    spotifyUrl:"https://open.spotify.com/track/4WtO0pdIHTuVwQAVFmfIHQ",spotifyUri:"spotify:track:4WtO0pdIHTuVwQAVFmfIHQ",dedication:null,image:null},
  {id:"7sRXhReWmJF5pqyg3uUTES",order:11,title:"Solamente tú",artist:"Pablo Alborán",
    spotifyUrl:"https://open.spotify.com/track/7sRXhReWmJF5pqyg3uUTES",spotifyUri:"spotify:track:7sRXhReWmJF5pqyg3uUTES",dedication:null,image:null},
  {id:"5dV6EX9OLmxC8c9duynaRs",order:12,title:"A Tu Lado",artist:"CD9",
    spotifyUrl:"https://open.spotify.com/track/5dV6EX9OLmxC8c9duynaRs",spotifyUri:"spotify:track:5dV6EX9OLmxC8c9duynaRs",dedication:null,image:null},
  {id:"1vrq0gc8U6kxkNNnD79gEp",order:13,title:"Corazones Invencibles",artist:"Aleks Syntek",
    spotifyUrl:"https://open.spotify.com/track/1vrq0gc8U6kxkNNnD79gEp",spotifyUri:"spotify:track:1vrq0gc8U6kxkNNnD79gEp",dedication:null,image:null},
  {id:"0qkftSyehmgEES0ymuYiTS",order:14,title:"Bendita Tu Luz",artist:"Maná y Juan Luis Guerra 4.40",
    spotifyUrl:"https://open.spotify.com/track/0qkftSyehmgEES0ymuYiTS",spotifyUri:"spotify:track:0qkftSyehmgEES0ymuYiTS",dedication:null,image:null},
  {id:"35Al5qqEh6ocP9wN8tZiZM",order:15,title:"Contigo",artist:"Elefante",
    spotifyUrl:"https://open.spotify.com/track/35Al5qqEh6ocP9wN8tZiZM",spotifyUri:"spotify:track:35Al5qqEh6ocP9wN8tZiZM",dedication:null,image:null},
  {id:"6IJP7TOKjXJ2WpRuo0ss5W",order:16,title:"Nada Valgo Sin Tu Amor",artist:"Juanes",
    spotifyUrl:"https://open.spotify.com/track/6IJP7TOKjXJ2WpRuo0ss5W",spotifyUri:"spotify:track:6IJP7TOKjXJ2WpRuo0ss5W",dedication:null,image:null},
  {id:"4IMBNHCtJWAAqEoOktyl3a",order:17,title:"Únicos",artist:"Siddhartha",
    spotifyUrl:"https://open.spotify.com/track/4IMBNHCtJWAAqEoOktyl3a",spotifyUri:"spotify:track:4IMBNHCtJWAAqEoOktyl3a",dedication:null,image:null},
  {id:"4m3vLNZkFAjm30XxPXf7E3",order:18,title:"Eres para Mí",artist:"Julieta Venegas y Ana Tijoux",
    spotifyUrl:"https://open.spotify.com/track/4m3vLNZkFAjm30XxPXf7E3",spotifyUri:"spotify:track:4m3vLNZkFAjm30XxPXf7E3",dedication:null,image:null},
  {id:"4wawsUsrEH4rnWBnDrTtAn",order:19,title:"Mi Corazón",artist:"CD9",
    spotifyUrl:"https://open.spotify.com/track/4wawsUsrEH4rnWBnDrTtAn",spotifyUri:"spotify:track:4wawsUsrEH4rnWBnDrTtAn",dedication:null,image:null},
  {id:"0JsCnQ0xGg6zE7WZkBD9hA",order:20,title:"Delirio",artist:"Luis Miguel",
    spotifyUrl:"https://open.spotify.com/track/0JsCnQ0xGg6zE7WZkBD9hA",spotifyUri:"spotify:track:0JsCnQ0xGg6zE7WZkBD9hA",dedication:null,image:null},
  {id:"4dr2h9rnEW6OBxm8LvRBW2",order:21,title:"Somos Novios",artist:"Luis Miguel",
    spotifyUrl:"https://open.spotify.com/track/4dr2h9rnEW6OBxm8LvRBW2",spotifyUri:"spotify:track:4dr2h9rnEW6OBxm8LvRBW2",dedication:null,image:null},
  {id:"5hTuYsUm5AI7fLVR5nrpxs",order:22,title:"Cómplices",artist:"Luis Miguel",
    spotifyUrl:"https://open.spotify.com/track/5hTuYsUm5AI7fLVR5nrpxs",spotifyUri:"spotify:track:5hTuYsUm5AI7fLVR5nrpxs",dedication:null,image:null},
  {id:"5TpPSTItCwtZ8Sltr3vdzm",order:23,title:"Last Night on Earth",artist:"Green Day",
    spotifyUrl:"https://open.spotify.com/track/5TpPSTItCwtZ8Sltr3vdzm",spotifyUri:"spotify:track:5TpPSTItCwtZ8Sltr3vdzm",dedication:null,image:null},
]

// Private dedications are served only to loopback, like the photographs and the voices.
import {privateEdition as isLocal} from "../config/edition.ts"
export {isLocal}
export async function readPrivateDedications(signal: AbortSignal): Promise<Record<string,string>> {
  if (!isLocal()) return {}
  const response = await fetch(import.meta.env.BASE_URL + "_memoria/musica/dedicatorias.json", {signal, cache:"no-store"})
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return {}
  const data: unknown = await response.json()
  if (!data || typeof data !== "object" || Array.isArray(data)) return {}
  return Object.fromEntries(Object.entries(data).filter(([id,text]) =>
    songs.some(song => song.id === id) && typeof text === "string" && text.trim()))
}
