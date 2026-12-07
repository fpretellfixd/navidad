import { gsap } from 'gsap'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Collaborator, TreeStatus } from '../shared/contracts'
import { demoCollaboratorId, demoDirectory } from '@local-directory'
import { experience } from './config'
import { initialParticipation, normalizeCount } from './participation'
import { type Bulb, bulbLayout } from './tree/layout'
import { createMotion, focusOn, overview, treeWorldPosition } from './tree/motion'

const bulbs = bulbLayout(experience.totalLights)
const bulbsById = new Map(bulbs.map((bulb) => [bulb.id, bulb]))
const localMode = import.meta.env.MODE === 'presentation' || import.meta.env.DEV
const assigned = localMode
  ? bulbs.filter(({ id }) => demoDirectory.some(({ bulbId }) => bulbId === id))
  : bulbs
const demoBulbId = localMode ? demoDirectory.find(({ id }) => id === demoCollaboratorId)?.bulbId : undefined

export function useLightExperience(reduced: boolean, initialStatus?: TreeStatus, latest?: TreeStatus, pending = false) {
  const [startingCount, setStartingCount] = useState(experience.initialLit)
  const [revision, setRevision] = useState(0)
  const [lit, setLit] = useState(() => initialStatus
    ? new Set(initialStatus.litBulbIds) : initialParticipation(assigned, demoBulbId, startingCount))
  const committed = useRef(lit)
  const motion = useMemo(createMotion, [])
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(true)
  const [activeBulbId, setActiveBulbId] = useState<string | null>(null)
  const [celebration, setCelebration] = useState(false)
  const celebrated = useRef(false)

  function commit(next: Set<string>) {
    committed.current = next
    setLit(next)
  }

  function collect(animation: gsap.core.Timeline, time: number) {
    celebrated.current = true
    animation
      .fromTo(motion, { wave: -0.55 }, { wave: 5.8, duration: 2.4, ease: 'power1.inOut' }, time)
      .to(motion, { angle: overview.angle + 0.78, distance: 11.1, lift: 2.1, duration: 2.3 }, time)
      .to(motion, { crown: 1, duration: 0.8 }, time + 1.65)
      .call(() => setCelebration(true), [], time + 2.15)
      .to(motion, overviewTween(1.35), time + 2.3)
  }

  function overviewTween(duration: number) {
    return { ...overview, duration, ease: 'sine.inOut' }
  }

  function closeAnimation() {
    timeline.current = null
    setBusy(false)
    setActiveBulbId(null)
  }

  useEffect(() => {
    timeline.current?.kill()
    const initial = initialStatus
      ? new Set(initialStatus.litBulbIds) : initialParticipation(assigned, demoBulbId, startingCount)
    const full = initialStatus?.celebration ?? initial.size === bulbs.length
    celebrated.current = reduced && full
    commit(initial)
    setActiveBulbId(null)
    setCelebration(reduced && full)
    Object.assign(motion, createMotion(), {
      treeAngle: motion.treeAngle, reveal: reduced ? 1 : 0, crown: reduced && full ? 1 : 0,
    })
    setReady(reduced)
    setBusy(!reduced)
    if (!reduced) {
      Object.assign(motion, { angle: -0.54, distance: 12.4, lift: 2.3 })
      const intro = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: closeAnimation })
      timeline.current = intro
      intro
        .to(motion, { reveal: 1, duration: 1.7, ease: 'power2.out' }, 0.35)
        .to(motion, overviewTween(2.65), 0.25)
        .call(() => setReady(true), [], 2.55)
      if (full) collect(intro, 2.95)
    }
    return () => {
      timeline.current?.kill()
      timeline.current = null
    }
  }, [initialStatus, motion, reduced, revision, startingCount])

  function begin() {
    setBusy(true)
    const animation = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: closeAnimation })
    timeline.current = animation
    return animation
  }

  function showCompleteTree() {
    celebrated.current = true
    motion.crown = 1
    setCelebration(true)
  }

  useEffect(() => {
    if (!latest || !ready || busy || pending || timeline.current) return
    const next = new Set(latest.litBulbIds)
    const added = new Set([...next].filter((id) => !committed.current.has(id)))
    const changed = added.size > 0 || next.size !== committed.current.size
    const completesTree = latest.celebration && !celebrated.current
    if (!changed && !completesTree) return

    if (reduced) {
      if (changed) commit(next)
      if (completesTree) showCompleteTree()
      return
    }

    if (!added.size && !completesTree) {
      commit(next)
      return
    }

    const animation = begin()
    if (added.size) {
      const transition = { ids: added, amount: 0 }
      motion.remote = transition
      commit(next)
      animation.to(transition, { amount: 1, duration: 0.8, ease: 'power2.out' })
        .call(() => { motion.remote = null })
    }
    if (completesTree) collect(animation, added.size ? 0.85 : 0)
  }, [latest, ready, busy, pending, motion, reduced])

  function activate(person: Collaborator, onLight: () => void) {
    if (!ready || busy || timeline.current) return
    const target = bulbsById.get(person.bulbId)
    if (!target) return
    const current = committed.current
    const replay = current.has(target.id)
    const next = replay ? current : new Set([...current, target.id])
    const completesTree = !initialStatus && !replay && next.size === bulbs.length
    if (reduced) {
      if (!replay) commit(next)
      onLight()
      if (completesTree) showCompleteTree()
      return
    }

    const animation = begin()
    const braking = 0.45
    const approach = { progress: 0 }
    let interpolateCamera: ((progress: number) => typeof overview) | undefined
    setActiveBulbId(target.id)
    motion.target = target
    motion.charge = replay ? 1 : 0
    animation
      .to(motion, { rotationSpeed: 0, duration: braking, ease: 'sine.inOut' }, 0)
      .to(approach, {
        progress: 1, duration: 1.28, ease: 'sine.inOut',
        onStart: () => {
          const { angle, distance, lift, lookX, lookY, lookZ } = motion
          const focus = focusOn(treeWorldPosition(target.position, motion.treeAngle), angle)
          interpolateCamera = gsap.utils.interpolate({ angle, distance, lift, lookX, lookY, lookZ }, focus)
          motion.trail = 0.001
        },
        onUpdate: () => {
          if (interpolateCamera) Object.assign(motion, interpolateCamera(approach.progress))
        },
      }, braking)
      .to(motion, { dim: 0.64, duration: 1 }, braking + 0.15)
      .to(motion, { trail: 1, duration: 1.08, ease: 'power2.inOut' }, braking + 0.45)
      .to(motion, { charge: 1, duration: 0.65, ease: 'power2.out' }, braking + 1.5)
      .fromTo(motion, { flash: 0.66 }, { flash: 0, duration: 1.15, ease: 'power3.out', immediateRender: false }, braking + 1.95)
      .call(() => { if (!replay) commit(next); onLight() }, [], braking + 2.02)
      .to(motion, { dim: 1, duration: 1.18 }, braking + 2.27)
      .to(motion, overviewTween(1.62), braking + 2.43)
    if (replay) animation.to(motion, { charge: 0.2, duration: 0.65 }, braking + 0.25)
    if (completesTree) collect(animation, braking + 4.1)
    animation.call(() => { motion.target = null; motion.trail = 0; motion.charge = 0 })
    animation.to(motion, { rotationSpeed: 1, duration: 0.55, ease: 'sine.inOut' })
  }

  function simulate(amount: number, reservedId?: string) {
    if (!ready || busy || timeline.current) return
    const current = committed.current
    const available = assigned.filter(({ id }) => !current.has(id))
    const incoming: Bulb[] = amount >= bulbs.length
      ? available
      : [...available.filter(({ id }) => id !== reservedId),
        ...available.filter(({ id }) => id === reservedId)].slice(0, amount)
    if (!incoming.length) return
    const next = new Set([...current, ...incoming.map(({ id }) => id)])
    const full = next.size === bulbs.length
    if (reduced) {
      commit(next)
      if (full) showCompleteTree()
      return
    }

    const animation = begin()
    if (full) {
      animation.call(() => commit(next), [], 0.15)
      collect(animation, 0.2)
    } else {
      const staged = [...incoming].sort((a, b) => a.position[1] - b.position[1])
      staged.forEach((bulb, index) => {
        animation.call(() => commit(new Set([...committed.current, bulb.id])), [], 0.1 + index * 0.055)
      })
      animation.fromTo(motion, { wave: -0.55 }, { wave: 5.8, duration: 1.1, ease: 'power1.out' }, 0)
    }
  }

  function reset(count = startingCount) {
    timeline.current?.kill()
    timeline.current = null
    setReady(false)
    setBusy(true)
    setStartingCount(normalizeCount(count, bulbs.length))
    setRevision((value) => value + 1)
  }

  return {
    bulbs, lit, motion, ready, busy, activeBulbId, celebration,
    startingCount, activate, simulate, reset,
  }
}
