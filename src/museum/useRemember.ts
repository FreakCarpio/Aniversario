import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { gsap } from "gsap"

export function useRemember(sound: () => void) {
  const stage = useRef<HTMLDivElement>(null)
  const [revealed, setRevealed] = useState(false)
  const active = useRef<{id:number; x:number; y:number} | null>(null)
  const suppressClick = useRef(false)
  const tween = useRef<gsap.core.Tween | null>(null)
  const amount = useRef({value:0})
  const settled = useRef(false)
  function paint() {
    stage.current?.style.setProperty("--memory", String(amount.current.value))
  }
  function settle(value: boolean) {
    tween.current?.kill()
    settled.current = value
    active.current = null
    setRevealed(value)
    if (value) sound()
    tween.current = gsap.to(amount.current, {value: Number(value), duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : .47, onUpdate: paint})
  }
  function cancel() {
    if (!active.current) return
    active.current = null
    suppressClick.current = true
    tween.current?.kill()
    tween.current = gsap.to(amount.current, {value:0,duration:.16,onUpdate:paint})
  }
  useEffect(() => {
    const interrupted = () => cancel()
    const hidden = () => { if (document.hidden) cancel() }
    window.addEventListener("blur", interrupted)
    window.addEventListener("scroll", interrupted, {passive:true})
    document.addEventListener("visibilitychange", hidden)
    return () => {
      window.removeEventListener("blur", interrupted)
      window.removeEventListener("scroll", interrupted)
      document.removeEventListener("visibilitychange", hidden)
      tween.current?.kill()
    }
  }, [])
  function down(e: ReactPointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary) {cancel(); return}
    if (e.button !== 0) return
    suppressClick.current = false
    if (settled.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    active.current = {id:e.pointerId,x:e.clientX,y:e.clientY}
    tween.current?.kill()
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
    tween.current = gsap.to(amount.current, {value:1, duration:.85, ease:"none",
      onUpdate: reduce ? undefined : paint, onComplete:() => {
        if (!active.current) return
        suppressClick.current = true
        settle(true)
        paint()
      }})
  }
  function move(e: ReactPointerEvent<HTMLButtonElement>) {
    const a = active.current
    if (a?.id === e.pointerId && Math.hypot(e.clientX-a.x,e.clientY-a.y)>10) cancel()
  }
  function up(e: ReactPointerEvent<HTMLButtonElement>) {
    if (active.current?.id !== e.pointerId) return
    cancel()
    suppressClick.current = false
  }
  return {stage, revealed, toggle:()=>settle(!settled.current), gesture:{
    onPointerDown:down, onPointerMove:move,onPointerUp:up,onPointerCancel:cancel,onLostPointerCapture:cancel,
    onContextMenu:(e: React.MouseEvent)=>e.preventDefault(),
    onClick:(e: React.MouseEvent)=>{if (!suppressClick.current || e.detail === 0) settle(true); suppressClick.current=false}
  }}
}
