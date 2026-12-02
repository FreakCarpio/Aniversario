import {useId} from "react"

// Engraved meridians, an oblique ecliptic and the divided limb of the plate.
export function Graticule() {
  const clip=useId()
  return <svg className="atlas-graticule" viewBox="0 0 720 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><clipPath id={clip}><circle cx="391" cy="266" r="246"/></clipPath></defs>
    <g fill="none" stroke="currentColor">
      <g className="atlas-limb">
        <circle cx="391" cy="266" r="246"/><circle cx="391" cy="266" r="255"/>
        {Array.from({length:120},(_,i)=><path key={i} transform={`rotate(${i*3} 391 266)`} d={i%5===0?"M391 11v9":"M391 11v3"}/>)}
      </g>
      <g clipPath={`url(#${clip})`} className="atlas-meridians">
        <g transform="rotate(-29 391 266)">
          {[57,134,205].map(r=><ellipse key={r} cx="391" cy="266" rx={r} ry="246"/>)}
          {[-160,-82,0,82,160].map(y=><ellipse key={y} cx="391" cy={266+y} rx={Math.sqrt(246**2-y**2)} ry="32"/>)}
        </g>
      </g>
      <g className="atlas-ecliptic" transform="rotate(-31 391 266)">
        <ellipse cx="391" cy="266" rx="325" ry="79"/><ellipse cx="391" cy="266" rx="325" ry="74"/>
      </g>
    </g>
  </svg>
}
