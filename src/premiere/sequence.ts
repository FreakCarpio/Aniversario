import { gsap } from "gsap"

// The record crosses the folded note. Its edge acts as the first wipe.
export function buildSequence(root: HTMLElement, finished: () => void) {
  const find = gsap.utils.selector(root)
  return gsap.timeline({paused: true, onComplete: finished, defaults: {ease: "sine.inOut"}})
    .addLabel("extract", 0)
    .to(find(".sleeve-travel"), {x: "-20vw", y: "5svh", rotation: -4, duration: 2.25}, "extract")
    .to(find(".record-travel"), {xPercent: 22, yPercent: -5, duration: 2.25}, "extract")
    .addLabel("turn", .95)
    .to(find(".pressing"), {rotation: 43, duration: 3.75}, "turn")
    .to(find(".sleeve-travel"), {x: "-112vw", y: "21svh", rotation: -9, duration: 2.8}, 2.25)
    .to(find(".record-travel"), {scale: 1.27, duration: 2.1}, 1.7)
    .addLabel("paper", 2.85)
    .to(find(".record-travel"), {x: "49vw", y: "-37svh", xPercent: 0, yPercent: 0, duration: 2.9}, "paper")
    .to(find(".record-travel"), {scale: 1, duration: 1.95}, 3.8)
    .fromTo(find(".inscription"), {rotation: -7, scale: .76, xPercent: -5, yPercent: -8},
      {rotation: -3, scale: 1, xPercent: 0, yPercent: 0, duration: 3.65}, "paper")
    .addLabel("unfold", 3.5)
    .fromTo(find(".letter-leaf"), {rotationX: -176}, {rotationX: 0, duration: 2.7}, "unfold")
    .fromTo(find(".fold-shadow"), {opacity: .4, scaleY: .95},
      {opacity: 0, scaleY: .08, duration: 2.35}, 3.85)
    .addLabel("dedication", 6.5)
}
