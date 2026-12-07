import { useEffect, useRef, useState } from 'react'
import { connected } from './api/client'
import { useTreeFeed } from './api/useTreeFeed'
import { BrandLogo } from './components/BrandLogo'
import { DemoPanel } from './components/DemoPanel'
import { DirectoryJourney } from './components/DirectoryJourney'
import { CollectiveMessage } from './components/Messages'
import { IdentityGate } from './components/IdentityGate'
import type { SessionIdentity } from '../shared/contracts'
import { experience } from './config'
import { createHolidayAudio } from './holidayAudio'
import { type Collaborator, directoryRepository } from './directory/repository'
import { useDirectoryNavigation } from './directory/useDirectoryNavigation'
import { TreeScene } from './tree/TreeScene'
import { useLightExperience } from './useLightExperience'

export function App() {
  const audio = useRef<ReturnType<typeof createHolidayAudio> | null>(null)
  const [sound, setSound] = useState(false)
  const [soundError, setSoundError] = useState(false)

  useEffect(() => () => { audio.current?.close(); audio.current = null }, [])

  async function toggleSound() {
    setSoundError(false)
    if (audio.current) {
      audio.current.close()
      audio.current = null
      setSound(false)
      return
    }
    try {
      const player = createHolidayAudio()
      audio.current = player
      setSound(true)
      await player.start()
    } catch {
      if (!audio.current) return
      audio.current.close()
      audio.current = null
      setSound(false)
      setSoundError(true)
    }
  }

  const play = (kind: 'light' | 'celebration') => audio.current?.play(kind)

  return (
    <div className="experience">
      <header className="masthead flex items-center justify-between gap-4">
        <BrandLogo />
        <div className="masthead-actions">
          <p className="edition">Navidad 2026</p>
          <button type="button" className="secondary-button sound-button" aria-pressed={sound}
            onClick={() => void toggleSound()}>Sonido <span aria-hidden="true">{sound ? '· Sí' : '· No'}</span></button>
        </div>
      </header>
      <div className="ambient-glow ambient-glow--one" aria-hidden="true" />
      <div className="ambient-glow ambient-glow--two" aria-hidden="true" />
      {soundError && <p className="sound-status" role="status">El navegador no pudo activar el sonido.</p>}
      {import.meta.env.MODE === 'presentation' || !connected
        ? <LightExperience play={play} />
        : <ConnectedExperience play={play} />}
    </div>
  )
}

type PlaySound = (kind: 'light' | 'celebration') => void

function ConnectedExperience({ play }: { play: PlaySound }) {
  const feed = useTreeFeed()
  if (feed.initial) {
    return <IdentityGate>{(identity) => <LightExperience feed={feed} identity={identity} play={play} />}</IdentityGate>
  }
  return (
    <div className="message">
      <p role="status">{feed.syncError || 'Preparando el árbol…'}</p>
      {feed.syncError && <button type="button" className="primary-button" onClick={feed.refresh}>Reintentar conexión</button>}
    </div>
  )
}

function LightExperience({ feed, identity, play }: {
  play: PlaySound
} & ({ feed: ReturnType<typeof useTreeFeed>; identity: SessionIdentity } | { feed?: never; identity?: never })) {
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [confirmed, setConfirmed] = useState<Collaborator | null>(null)
  const waiting = !!feed?.pending || confirmed !== null
  const state = useLightExperience(reduced, feed?.initial, feed?.latest, waiting)
  const navigation = useDirectoryNavigation(directoryRepository)
  const scene = useRef<HTMLElement>(null)
  const count = state.lit.size
  const total = feed?.latest?.total ?? state.bulbs.length
  const full = count === total
  const { screen } = navigation
  const previousCelebration = useRef(false)
  useEffect(() => {
    if (state.celebration && !previousCelebration.current) play('celebration')
    previousCelebration.current = state.celebration
  }, [state.celebration, play])

  function animate(person: Collaborator) {
    state.activate(person, () => play('light'))
    if (!reduced && matchMedia('(max-width: 860px)').matches) {
      scene.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }

  useEffect(() => {
    if (!confirmed || state.busy || !state.ready || feed?.pending) return
    animate(confirmed)
    setConfirmed(null)
  }, [confirmed, state.busy, state.ready, feed?.pending])

  function activate(person: Collaborator) {
    if (state.busy || waiting) return
    if (feed && identity) {
      if (person.id !== identity.employeeId) {
        feed.rejectIdentity()
        return
      }
      const ownPerson = {
        id: identity.employeeId, firstName: identity.firstName,
        lastName: identity.lastName, bulbId: identity.bulbId,
      }
      void feed.confirm(ownPerson, () => setConfirmed(ownPerson))
    }
    else animate(person)
  }

  return (
      <main className="main-layout">
        <section className="introduction" aria-labelledby="title">
          <div className="intro-copy">
            <p className="eyebrow">Una celebración hecha por todos</p>
            <h1 id="title">Cada persona,<br /><em>una luz.</em></h1>
            <p className="subtitle">Juntos iluminamos el futuro.</p>
          </div>
          <div className={`progress-card ${state.ready ? 'progress-card--ready' : ''}`}>
            <div className="progress-label">Participación</div>
            <div className="progress-count" role="status">
              <strong>{count}</strong><span> / {total} luces</span>
            </div>
            <progress className="progress-track" value={count} max={Math.max(1, total)} aria-label="Luces encendidas" />
          </div>
        </section>
        <figure ref={scene} className={`scene ${state.celebration ? 'scene--celebration' : ''}`} data-active-bulb={state.activeBulbId ?? undefined}>
          <TreeScene bulbs={state.bulbs} lit={state.lit} motion={state.motion} reduced={reduced}
            celebration={state.celebration} animating={state.busy} />
          <figcaption className="scene-caption">
            <span><i className="legend-dot legend-dot--lit" />Encendido</span>
            <span><i className="legend-dot" />Por encender</span>
          </figcaption>
        </figure>
        <section className={`participation ${state.ready ? 'participation--ready' : ''}`} aria-label="Participación">
          {feed?.syncError && <p className="directory-hint" role="status">Mostramos el último estado conocido. {feed.syncError}</p>}
          <DirectoryJourney navigation={navigation} lit={state.lit} busy={state.busy || waiting}
            pending={waiting} activationError={feed?.activationError ?? ''} onLeave={feed?.clearActivationError}
            activeBulbId={state.activeBulbId} onActivate={activate} />
          <CollectiveMessage visible={state.celebration} total={total} />
        </section>
        {import.meta.env.DEV && import.meta.env.MODE !== 'presentation' && experience.showDemo && !connected && (
          <DemoPanel startingCount={state.startingCount} total={total} busy={state.busy} full={full}
            onSimulate={(amount) => state.simulate(amount, screen.step === 'welcome' ? screen.person.bulbId : undefined)}
            onReset={(initial) => { navigation.home(); state.reset(initial) }} />
        )}
      </main>
  )
}
