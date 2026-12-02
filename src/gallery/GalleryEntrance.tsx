import {lazy, Suspense, useEffect, useRef, useState} from "react"
const Gallery = lazy(() => import("./Gallery"))

export function GalleryEntrance() {
  const boundary = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (!boundary.current || !("IntersectionObserver" in window)) {setNear(true); return}
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {setNear(true); observer.disconnect()}
    }, {rootMargin:"100% 0px"})
    observer.observe(boundary.current)
    return () => observer.disconnect()
  }, [])
  return <div ref={boundary} style={{minHeight:"100svh",background:"#291923"}}>
    {near && <Suspense fallback={null}><Gallery/></Suspense>}
  </div>
}
