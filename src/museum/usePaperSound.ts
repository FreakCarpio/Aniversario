import { useEffect, useRef, useState } from "react"

export function usePaperSound() {
  const available = typeof window.AudioContext === "function"
  const context = useRef<AudioContext | null>(null)
  const [enabled, setEnabled] = useState(false)
  useEffect(() => () => {void context.current?.close()}, [])
  async function toggle() {
    if (enabled) {setEnabled(false); await context.current?.suspend(); return}
    try {
      const audio = context.current ??= new AudioContext()
      await audio.resume()
      setEnabled(audio.state === "running")
    } catch { setEnabled(false) }
  }
  function rustle() {
    const audio=context.current
    if (!enabled || !audio || audio.state !== "running") return
    const length=.36
    const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*length),audio.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)
    const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain()
    filter.type="bandpass"; filter.frequency.value=1950; filter.Q.value=.64
    const now=audio.currentTime
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.exponentialRampToValueAtTime(.045,now+.075)
    gain.gain.exponentialRampToValueAtTime(.0001,now+length)
    source.buffer=buffer; source.connect(filter).connect(gain).connect(audio.destination)
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()}
    source.start()
  }
  return {available,enabled,toggle,rustle}
}
