import { gsap } from 'gsap'
import { useEffect, useId, useRef } from 'react'
import { brand } from '../config'
import { type Bulb, bulbPalette } from './layout'
import type { TreeMotion } from './motion'

function project({ position: [x, y, z], radius }: Bulb) {
  const perspective = 1 + z * 0.10
  return { x: 230 + (x * 85 + z * 12) * perspective, y: 510 - y * 84 + z * 10, r: radius * 83 * perspective }
}

export function TreeFallback({ bulbs, lit, celebration, motion, reduced }: {
  bulbs: Bulb[]
  lit: ReadonlySet<string>
  celebration: boolean
  motion: TreeMotion
  reduced: boolean
}) {
  const id = useId()
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (reduced || !svg.current) return
    const trail = svg.current.querySelector<SVGCircleElement>('.fallback-trail')
    const flash = svg.current.querySelector<SVGCircleElement>('.fallback-flash')
    if (!trail || !flash) return
    const draw = () => {
      const target = motion.target
      const flying = target && motion.trail > 0 && motion.trail < 1
      const glowing = target && (motion.flash > 0 || motion.charge > 0)
      trail.style.visibility = flying ? 'visible' : 'hidden'
      flash.style.visibility = glowing ? 'visible' : 'hidden'
      if (!target) return
      const { x, y } = project(target)
      if (flying) {
        const remaining = 1 - motion.trail
        trail.setAttribute('cx', String(x + 105 * remaining))
        trail.setAttribute('cy', String(y - 70 * remaining + 33 * Math.sin(Math.PI * motion.trail)))
      }
      if (glowing) {
        flash.setAttribute('cx', String(x))
        flash.setAttribute('cy', String(y))
        flash.setAttribute('r', String(9 + (1 - motion.flash) * 15))
        flash.setAttribute('stroke', target.color)
        flash.style.color = target.color
        flash.style.opacity = String(Math.max(motion.flash, motion.charge * 0.35))
      }
    }
    gsap.ticker.add(draw)
    return () => gsap.ticker.remove(draw)
  }, [motion, reduced])

  const depthSorted = [...bulbs].sort((a, b) => a.position[2] - b.position[2])
  return (
    <svg ref={svg} className="tree-fallback" viewBox="0 0 460 580" aria-label="Representación del árbol de luces" role="img">
      <defs>
        {bulbPalette.map((color) => (
          <radialGradient key={color} id={`${id}-glass-${color.slice(1)}`} cx=".28" cy=".23" r=".75">
            <stop stopColor={color} stopOpacity=".72" />
            <stop offset=".42" stopColor={color} stopOpacity=".38" />
            <stop offset="1" stopColor={color} stopOpacity=".22" />
          </radialGradient>
        ))}
        <radialGradient id={`${id}-halo`}>
          <stop stopColor={brand.amber} stopOpacity=".12" />
          <stop offset="1" stopColor={brand.amber} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="230" cy="285" rx="190" ry="234" fill={`url(#${id}-halo)`} />
      <ellipse cx="230" cy="520" rx="180" ry="25" fill="#101112" stroke={brand.charcoal} />
      <ellipse cx="230" cy="511" rx="175" ry="21" fill="#1e1e1e" stroke={brand.charcoal} />
      <path d="M230 56l9 20h23l-18 14 7 23-21-13-20 13 6-23-18-14h23z"
        fill={brand.amber} className={celebration ? 'fallback-star is-celebrating' : 'fallback-star'} />
      {depthSorted.map((bulb) => {
        const { x, y, r } = project(bulb)
        const on = lit.has(bulb.id)
        return (
          <circle key={bulb.id} data-bulb={bulb.id} cx={x} cy={y}
            r={r} fill={on ? bulb.color : `url(#${id}-glass-${bulb.color.slice(1)})`}
            stroke={bulb.color} strokeWidth={0.7} strokeOpacity={on ? 1 : 0.44}
            style={{ color: bulb.color }}
            className={on ? 'fallback-light is-lit' : 'fallback-light'} />
        )
      })}
      <circle className="fallback-trail is-lit fallback-light" visibility="hidden" r="4" fill={brand.amber} style={{ color: brand.amber }} />
      <circle className="fallback-flash is-lit fallback-light" visibility="hidden" fill="none" strokeWidth="1.8" />
    </svg>
  )
}
