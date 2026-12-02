import {useLayoutEffect, type RefObject} from "react"
import {gsap} from "gsap"
import {ScrollTrigger} from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number) => {const t = clamp(v); return t * t * (3 - 2 * t)}
// Center and diameter of the disc inside prensado.webp (674 × 682).
const pressing = {x: 336 / 674, y: 338 / 682, size: 667 / 674}

// The engraved disc of the atlas becomes the pressing: wine fills it from the label,
// then the record floats down while the night turns into the paper of the album.
export function useRecordMotion(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current!
    const atlas = root.previousElementSibling
    const coda = atlas?.querySelector<HTMLElement>(".atlas-coda")
    const engraving = atlas?.querySelector<HTMLElement>(".atlas-disc")
    if (!coda || !engraving) return
    const stars = Array.from(atlas!.querySelectorAll<HTMLElement>(".atlas-star"))
    const words = atlas!.querySelector<HTMLElement>(".atlas-next")
    const home = root.querySelector<HTMLElement>(".record-home")!
    const travel = root.querySelector<HTMLElement>(".record-flight")!
    const spin = root.querySelector<HTMLElement>(".record-spin")!
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      let dx = 0, dy = 0, scale = 1, progress = 0, stacked = false
      function measure() {
        const from = engraving!.getBoundingClientRect(), to = home.getBoundingClientRect()
        dx = from.left + from.width / 2 - (to.left + to.width * pressing.x)
        dy = from.top + from.height / 2 - (to.top + to.height * pressing.y)
        scale = from.width / (to.width * pressing.size)
        // In one column the title lies under the disc, right where the record descends.
        stacked = !!words && words.getBoundingClientRect().top >= from.bottom - 1
      }
      function draw() {
        // The pressing stays on the engraving until the wine has filled it, then floats to the table.
        // Smoothstep starts and ends at the speed of the page, so it leaves and lands without a jolt.
        const fill = smooth(progress / .18)
        const t = smooth((progress - .18) / .82)
        const front = fill * 1.08 - .08
        travel.style.transform = `translate3d(${dx * (1 - t)}px,${dy * (1 - t)}px,0) scale(${scale + (1 - scale) * t})`
        travel.style.setProperty("--fill", String(fill))
        travel.style.setProperty("--land", String(smooth((progress - .5) / .5)))
        spin.style.transform = `rotate(${10 * fill + 44 * t}deg)`
        engraving!.style.opacity = progress > 0 ? String(1 - fill) : ""
        if (words) words.style.opacity = stacked && progress > 0 ? String(1 - smooth((progress - .14) / .22)) : ""
        // The inner ring of stars (every third one) sinks first, as the wine front reaches it.
        stars.forEach((star, i) => {star.style.opacity = progress > 0 ? String(clamp(((i % 3 ? .87 : .47) + .04 - front) / .12)) : ""})
      }
      const passage = ScrollTrigger.create({trigger:coda, start:"top top", endTrigger:home, end:"center 50%",
        onUpdate:self => {progress = self.progress; draw()}, onRefresh:self => {measure(); progress = self.progress; draw()}})
      measure()
      progress = passage.progress
      draw()
      let frame = 0
      const resize = () => {cancelAnimationFrame(frame); frame = requestAnimationFrame(() => ScrollTrigger.refresh())}
      const observer = new ResizeObserver(resize)
      observer.observe(home)
      observer.observe(engraving)
      // A transcript or the player opening above or below moves the passage without resizing it.
      if (root.parentElement) observer.observe(root.parentElement)
      return () => {
        observer.disconnect()
        cancelAnimationFrame(frame)
        for (const property of ["transform", "--fill", "--land"]) travel.style.removeProperty(property)
        spin.style.removeProperty("transform")
        engraving!.style.removeProperty("opacity")
        words?.style.removeProperty("opacity")
        for (const star of stars) star.style.removeProperty("opacity")
      }
    })
    return () => media.revert()
  }, [ref])
}
