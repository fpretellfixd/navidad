import { useEffect, useRef } from 'react'
import { alphabet, fullName } from '../directory/filters'
import type { Collaborator } from '../directory/repository'
import type { useDirectoryNavigation } from '../directory/useDirectoryNavigation'
import { Messages } from './Messages'

interface Props {
  navigation: ReturnType<typeof useDirectoryNavigation>
  lit: ReadonlySet<string>
  busy: boolean
  pending: boolean
  activationError: string
  onLeave?: () => void
  activeBulbId: string | null
  onActivate: (person: Collaborator) => void
}

function LetterKeys({ available, onLetter }: {
  available: ReadonlySet<string>
  onLetter: (letter: string) => void
}) {
  return (
    <div className="letter-keys" role="group" aria-label="Teclado de iniciales">
      {alphabet.map((letter) => (
        <button key={letter} type="button" disabled={!available.has(letter)} onClick={() => onLetter(letter)}>
          {letter}
        </button>
      ))}
    </div>
  )
}

function SparkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.5c.8 5.8 3.7 8.7 9.5 9.5-5.8.8-8.7 3.7-9.5 9.5-.8-5.8-3.7-8.7-9.5-9.5 5.8-.8 8.7-3.7 9.5-9.5Z"
        stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

export function DirectoryJourney({
  navigation, lit, busy, pending, activationError, onLeave, activeBulbId, onActivate,
}: Props) {
  const { screen } = navigation
  const heading = useRef<HTMLHeadingElement>(null)
  const homeButton = useRef<HTMLButtonElement>(null)
  const previous = useRef(screen.step)

  useEffect(() => {
    if (previous.current === screen.step) return
    previous.current = screen.step
    if (screen.step === 'home') homeButton.current?.focus()
    else heading.current?.focus()
  }, [screen.step])

  if (screen.step === 'home') {
    return (
      <div className="journey-home">
        <p>Nuestro árbol está esperando tu luz</p>
        <button ref={homeButton} className="primary-button" type="button" onClick={navigation.start}>
          <SparkIcon /> Encontrar mi luz
        </button>
      </div>
    )
  }

  const titles = {
    surname: 'La inicial de tu apellido',
    given: 'La inicial de tu nombre',
    results: 'Selecciona tu nombre',
    welcome: screen.step === 'welcome' ? `Te damos la bienvenida, ${fullName(screen.person)}` : '',
  }
  const stepNumber = { surname: 1, given: 2, results: 3, welcome: null }[screen.step]
  const person = screen.step === 'welcome' ? screen.person : null
  const alreadyLit = person !== null && lit.has(person.bulbId)
  const animating = person !== null && activeBulbId === person.bulbId

  return (
    <section className="directory" aria-labelledby="directory-title" key={screen.step}>
      <div className="directory-top">
        <button className="directory-back" type="button" onClick={() => { onLeave?.(); navigation.back() }} disabled={busy}>
          <span aria-hidden="true">←</span> Volver
        </button>
        {stepNumber && <span className="directory-step">Paso {stepNumber} de 3</span>}
      </div>
      <h2 id="directory-title" tabIndex={-1} ref={heading}>{titles[screen.step]}</h2>
      {navigation.loading && <p className="directory-hint" role="status">Buscando coincidencias…</p>}
      {navigation.error && (
        <div>
          <p className="directory-hint" role="status">No pudimos consultar el directorio.</p>
          <button type="button" className="primary-button" onClick={navigation.retry}>Reintentar búsqueda</button>
        </div>
      )}
      {screen.step === 'surname' && (
        <LetterKeys available={navigation.initials} onLetter={navigation.chooseSurname} />
      )}
      {screen.step === 'given' && (
        <>
          <p className="directory-hint">Inicial del apellido: <strong>{screen.surname}</strong></p>
          <LetterKeys available={navigation.initials} onLetter={navigation.chooseGiven} />
        </>
      )}
      {screen.step === 'results' && (
        <ul className="directory-results">
          {navigation.matches.map((person) => (
            <li key={person.id}>
              <button type="button" onClick={() => navigation.choosePerson(person)}>
                <span><strong>{person.lastName}</strong>, {person.firstName}</span>
                <span aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {person && (
        <>
          <p className="directory-hint">{alreadyLit ? 'Tu luz ya forma parte del árbol.' : 'Tu luz tiene un lugar en nuestro árbol.'}</p>
          <button className="primary-button" type="button" disabled={busy} onClick={() => onActivate(person)}>
            <SparkIcon />
            {pending ? 'Confirmando tu luz…' : animating ? 'Iluminando tu luz…' : alreadyLit ? 'Volver a ver mi luz' : 'Encender mi luz'}
          </button>
          {activationError && <p className="message" role="alert">{activationError}</p>}
          <Messages greeting={alreadyLit} name={fullName(person)} />
        </>
      )}
    </section>
  )
}
