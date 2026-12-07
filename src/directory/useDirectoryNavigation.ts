import { useEffect, useState } from 'react'
import { type Collaborator, type DirectoryRepository } from './repository'

type Screen =
  | { step: 'home' | 'surname' }
  | { step: 'given'; surname: string }
  | { step: 'results'; surname: string; given: string }
  | { step: 'welcome'; surname: string; given: string; person: Collaborator }

export function useDirectoryNavigation(repository: DirectoryRepository) {
  const [screen, setScreen] = useState<Screen>({ step: 'home' })
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{
    screen: Screen; revision: number; initials?: readonly string[]; people?: readonly Collaborator[]; error?: boolean
  }>()

  useEffect(() => {
    let current = true
    const resolve = (data: { initials?: readonly string[]; people?: readonly Collaborator[]; error?: boolean }) => {
      if (current) setResult({ screen, revision, ...data })
    }
    const fail = () => resolve({ error: true })
    if (screen.step === 'surname') void repository.surnameInitials().then((initials) => resolve({ initials }), fail)
    if (screen.step === 'given') void repository.nameInitials(screen.surname).then((initials) => resolve({ initials }), fail)
    if (screen.step === 'results') void repository.list(screen.surname, screen.given).then((people) => resolve({ people }), fail)
    return () => { current = false }
  }, [repository, revision, screen])

  const loaded = result?.screen === screen && result.revision === revision ? result : null
  const matches = loaded?.people ?? []
  const initials = new Set(loaded?.initials)

  function back() {
    switch (screen.step) {
      case 'surname': setScreen({ step: 'home' }); break
      case 'given': setScreen({ step: 'surname' }); break
      case 'results': setScreen({ step: 'given', surname: screen.surname }); break
      case 'welcome': setScreen({ step: 'results', surname: screen.surname, given: screen.given }); break
    }
  }

  return {
    screen,
    matches,
    initials,
    loading: ['surname', 'given', 'results'].includes(screen.step) && !loaded,
    error: loaded?.error ?? false,
    retry: () => setRevision((value) => value + 1),
    back,
    home: () => setScreen({ step: 'home' }),
    start: () => setScreen({ step: 'surname' }),
    chooseSurname: (surname: string) => {
      if (screen.step === 'surname' && initials.has(surname)) setScreen({ step: 'given', surname })
    },
    chooseGiven: (given: string) => {
      if (screen.step === 'given' && initials.has(given)) setScreen({ step: 'results', surname: screen.surname, given })
    },
    choosePerson: (person: Collaborator) => {
      if (screen.step === 'results' && matches.includes(person)) setScreen({ ...screen, step: 'welcome', person })
    },
  }
}
