import { gsap } from 'gsap'
import { Component, lazy, Suspense, type ReactNode, useEffect, useRef, useState } from 'react'
import type { Bulb } from './layout'
import type { TreeMotion } from './motion'
import { TreeFallback } from './TreeFallback'

const WebGLTree = lazy(() => import('./WebGLTree'))

interface Props {
  bulbs: Bulb[]
  lit: ReadonlySet<string>
  motion: TreeMotion
  reduced: boolean
  celebration: boolean
  animating: boolean
}

class GraphicsBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(context)
  } catch {
    return false
  }
}

export function TreeScene({ bulbs, lit, motion, reduced, celebration, animating }: Props) {
  const viewport = useRef<HTMLDivElement>(null)
  const [canRender, setCanRender] = useState<boolean | null>(null)
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)
  const [visible, setVisible] = useState(true)
  const requestedProfile = import.meta.env.VITE_GRAPHICS_PROFILE || 'low'
  const chooseLowPower = () => requestedProfile === 'low' || (
    requestedProfile !== 'full' && (
      matchMedia('(max-width: 900px), (pointer: coarse), (prefers-reduced-motion: reduce)').matches ||
      navigator.hardwareConcurrency <= 4
    )
  )
  const [lowPower, setLowPower] = useState(chooseLowPower)

  useEffect(() => {
    setCanRender(supportsWebGL())
    const query = matchMedia('(max-width: 900px), (pointer: coarse), (prefers-reduced-motion: reduce)')
    const update = () => setLowPower(chooseLowPower())
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!viewport.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '100px' })
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!canvas) return
    const onLoss = () => setCanRender(false)
    canvas.addEventListener('webglcontextlost', onLoss)
    return () => canvas.removeEventListener('webglcontextlost', onLoss)
  }, [canvas])

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    if (reduced) {
      element.style.setProperty('--reveal', '1')
      return
    }
    let last = -1
    const update = () => {
      if (motion.reveal === last) return
      last = motion.reveal
      element.style.setProperty('--reveal', String(last))
    }
    update()
    gsap.ticker.add(update)
    return () => gsap.ticker.remove(update)
  }, [motion, reduced])

  const fallback = <TreeFallback bulbs={bulbs} lit={lit} celebration={celebration} motion={motion} reduced={reduced} />

  return (
    <div ref={viewport} className="tree-viewport" data-graphics-profile={lowPower ? 'low' : 'full'}
      role="img" aria-label={`Árbol navideño, ${lit.size} de ${bulbs.length} luces encendidas`}>
      {!canRender ? fallback : (
        <GraphicsBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <WebGLTree bulbs={bulbs} lit={lit} motion={motion} lowPower={lowPower} reduced={reduced}
              live={!reduced && visible} animating={animating} setCanvas={setCanvas} fallback={fallback} />
          </Suspense>
        </GraphicsBoundary>
      )}
    </div>
  )
}
