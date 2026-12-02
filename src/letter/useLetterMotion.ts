import {useLayoutEffect, type RefObject} from "react"
import {gsap} from "gsap"
import {ScrollTrigger} from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)
const smooth = (v: number) => {const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t)}

// The black of the back cover lifts from the desk, then the folded head of the letter opens
// over its crease. Once the title is in place the page stays still for reading.
export function useLetterMotion(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current!
    const desk = root.querySelector<HTMLElement>(".letter-desk")!
    const stage = root.querySelector<HTMLElement>(".letter-stage")!
    const sheet = root.querySelector<HTMLElement>(".letter-sheet")!
    const veil = root.querySelector<HTMLElement>(".letter-veil")!
    const epilogue = root.querySelector<HTMLElement>(".letter-epilogue")!
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      function draw(progress: number) {
        const open = smooth((progress - .3) / .7)
        veil.style.transform = `translate3d(0,${-100 * smooth((progress - .02) / .72)}%,0)`
        sheet.style.setProperty("--flap", -172 * (1 - open) + "deg")
        // Past the vertical the blank side faces her; WebKit needs to be told which side that is.
        sheet.toggleAttribute("data-folded", 172 * (1 - open) > 90)
        sheet.style.setProperty("--fold-shadow", String(.55 * (1 - open)))
      }
      ScrollTrigger.create({trigger:desk, start:"top bottom", endTrigger:stage, end:"top 14%",
        onUpdate:self => draw(self.progress), onRefresh:self => draw(self.progress)})
      // The branches of «Por escribir.» settle as in the museum.
      gsap.fromTo(root.querySelector(".letter-grove"), {scale:1.2, yPercent:12, rotation:-3}, {scale:1, yPercent:0, rotation:0, ease:"none",
        scrollTrigger:{trigger:epilogue, start:"top bottom", end:"top top", scrub:true}})
      // The letter arrives after its manifest and the P. D. can grow; keep the triggers below in place.
      let frame = 0
      const observer = new ResizeObserver(() => {cancelAnimationFrame(frame); frame = requestAnimationFrame(() => ScrollTrigger.refresh())})
      observer.observe(sheet)
      return () => {
        observer.disconnect()
        cancelAnimationFrame(frame)
        veil.style.removeProperty("transform")
        sheet.style.removeProperty("--flap")
        sheet.style.removeProperty("--fold-shadow")
        sheet.removeAttribute("data-folded")
      }
    })
    return () => media.revert()
  }, [ref])
}
