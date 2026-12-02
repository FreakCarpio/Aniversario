import {useLayoutEffect, type RefObject} from "react"
import {gsap} from "gsap"
import {ScrollTrigger} from "gsap/ScrollTrigger"
import {stars} from "./stars"

gsap.registerPlugin(ScrollTrigger)
const ns="http://www.w3.org/2000/svg"
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
interface Offset {fromX:number;fromY:number;toX:number;toY:number}

// A black cut in each mask lifts just the eight sampled dashes off that tape.
function tapeTransfer(svg:SVGSVGElement, paths:SVGPathElement[]) {
  const defs=document.createElementNS(ns,"defs")
  const holes:SVGCircleElement[]=[]
  paths.forEach((path,row)=>{
    const mask=document.createElementNS(ns,"mask")
    mask.id="atlas-lift-"+row
    const base=document.createElementNS(ns,"rect")
    base.setAttribute("x","-15");base.setAttribute("width","1030");base.setAttribute("height","110");base.setAttribute("fill","white")
    mask.append(base)
    for(let col=0;col<8;col++) {
      const index=col*3+row
      const length=((3+col*6+row)*3.02+.06)/160*path.getTotalLength()
      const point=path.getPointAtLength(length)
      const hole=document.createElementNS(ns,"circle")
      hole.setAttribute("cx",String(point.x));hole.setAttribute("cy",String(point.y))
      hole.setAttribute("r","2.4")
      mask.append(hole);holes[index]=hole
    }
    defs.append(mask)
    path.setAttribute("mask",`url(#${mask.id})`)
  })
  svg.prepend(defs)
  // Mask content inherits this custom property from its source SVG.
  for(const hole of holes) hole.style.opacity="var(--lift,0)"
  return {holes,remove:()=>{paths.forEach(path=>path.removeAttribute("mask"));defs.remove();svg.style.removeProperty("--lift")}}
}

export function useAtlasMotion(ref:RefObject<HTMLElement|null>) {
  useLayoutEffect(()=>{
    const root=ref.current!
    const chart=root.querySelector<HTMLElement>(".atlas-chart")!
    const disc=root.querySelector<HTMLElement>(".atlas-disc")!
    const source=root.parentElement!.querySelector<SVGSVGElement>(".tape-tail, .atlas-seed")!
    const paths=Array.from(source.querySelectorAll<SVGPathElement>("path"))
    const pins=Array.from(chart.querySelectorAll<HTMLButtonElement>(".atlas-star"))
    const media=gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)",()=>{
      const transfer=tapeTransfer(source,paths)
      let offsets:Offset[]=[]
      let arrival=0, departure=0
      function measure() {
        const map=chart.getBoundingClientRect(),ring=disc.getBoundingClientRect()
        offsets=stars.map((star,i)=>{
          const matrix=paths[i%3].getScreenCTM()
          const hole=transfer.holes[i]
          const seed=new DOMPoint(hole.cx.baseVal.value,hole.cy.baseVal.value).matrixTransform(matrix ?? undefined)
          const x=map.left+map.width*star.position[0]/100,y=map.top+map.height*star.position[1]/100
          const inner=i%3===0, slot=inner?i/3:i-1-Math.floor(i/3)
          const angle=2*Math.PI*slot/(inner?8:16)+(inner?.16:0)-Math.PI/2
          const radius=ring.width*(inner?.235:.435)
          return {fromX:seed.x-x,fromY:seed.y-y,toX:ring.left+ring.width/2+Math.cos(angle)*radius-x,
            toY:ring.top+ring.height/2+Math.sin(angle)*radius-y}
        })
      }
      function draw() {
        const out=smooth(departure)
        for(let i=0;i<pins.length;i++){
          const enter=smooth((arrival-(i%3)*.026)/.948)
          const o=offsets[i]
          const bend=Math.sin(Math.PI*enter)*(1-enter)*28
          pins[i].style.transform=`translate(${(1-enter)*o.fromX+out*o.toX+bend*(i%3-1)}px,${(1-enter)*o.fromY+out*o.toY-bend}px)`
          pins[i].style.setProperty("--point-scale",String(.19+.81*enter-.66*out))
        }
        const lift=String(clamp(arrival*11))
        source.style.setProperty("--lift",lift)
        chart.style.setProperty("--grain-opacity",lift)
        chart.style.setProperty("--camera-scale",String(1+.17*(1-smooth(arrival))))
        chart.style.setProperty("--mark-events",arrival>.7 && departure<.35 ? "auto":"none")
        chart.style.setProperty("--atlas-ink",String(smooth((arrival-.23)/.77)*(1-out)))
        chart.style.setProperty("--line-pattern",arrival>=.999 && out===0 ? "none":"1")
        chart.style.setProperty("--line-length",String(1-smooth((arrival-.3)/.7)*(1-out)))
        disc.style.setProperty("--grooves",String(out))
      }
      function refresh(){measure();draw()}
      measure()
      const enter=ScrollTrigger.create({trigger:root,start:"top bottom",endTrigger:chart,end:"top 48%",
        onUpdate:self=>{arrival=self.progress;draw()},onRefresh:self=>{arrival=self.progress;refresh()}})
      const exit=ScrollTrigger.create({trigger:root.querySelector(".atlas-coda"),start:"top 78%",endTrigger:disc,end:"center 55%",
        onUpdate:self=>{departure=self.progress;draw()},onRefresh:self=>{departure=self.progress;refresh()}})
      arrival=enter.progress;departure=exit.progress;draw()
      let frame=0
      const resize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>ScrollTrigger.refresh())}
      const observer=new ResizeObserver(resize)
      observer.observe(chart);observer.observe(root);observer.observe(source)
      return ()=>{
        observer.disconnect();cancelAnimationFrame(frame);transfer.remove()
        for(const pin of pins){pin.style.removeProperty("transform");pin.style.removeProperty("--point-scale")}
        for(const property of ["--line-pattern","--grain-opacity","--camera-scale","--mark-events"])chart.style.removeProperty(property)
        chart.style.removeProperty("--atlas-ink");chart.style.removeProperty("--line-length");disc.style.removeProperty("--grooves")
      }
    })
    return ()=>media.revert()
  },[ref])
}
