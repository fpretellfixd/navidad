import { useEffect, useState, type ReactNode } from 'react'
import type { DevelopmentIdentity, SessionIdentity } from '../../shared/contracts'
import { createDevelopmentSession, getDevelopmentIdentities, getSession, SessionRequired, sessionExpiredEvent } from '../api/client'

export function IdentityGate({ children }: { children: (identity: SessionIdentity) => ReactNode }) {
  const [identity, setIdentity] = useState<SessionIdentity | null>(null)
  const [identities, setIdentities] = useState<DevelopmentIdentity[]>([])
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const session = await getSession()
      setIdentity(session.collaborator)
    } catch (reason) {
      if (!(reason instanceof SessionRequired)) {
        setError((reason as Error).message)
        return
      }
      setIdentity(null)
      if (import.meta.env.DEV) {
        try {
          const result = await getDevelopmentIdentities()
          setIdentities(result.identities)
        } catch (error) {
          setError((error as Error).message)
        }
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const expire = () => {
      setIdentity(null)
      setError('Tu sesión terminó. Vuelve a identificarte.')
    }
    void load()
    window.addEventListener(sessionExpiredEvent, expire)
    return () => window.removeEventListener(sessionExpiredEvent, expire)
  }, [])

  if (identity) return <>{children(identity)}</>

  return (
    <main className="identity-layout">
      <section className="identity-card" aria-labelledby="identity-title">
        <p className="identity-eyebrow">Tu lugar en el árbol</p>
        <h1 id="identity-title">Antes de encontrar tu luz</h1>
        <p>Validamos quién eres para que cada persona pueda encender únicamente su propio foco.</p>
        {loading ? <p role="status">Preparando una bienvenida segura…</p> : import.meta.env.DEV && identities.length > 0 ? (
          <form onSubmit={async (event) => {
            event.preventDefault()
            if (!selected || pending) return
            setPending(true)
            setError('')
            try {
              const session = await createDevelopmentSession(selected)
              setIdentity(session.collaborator)
            } catch (reason) {
              setError((reason as Error).message)
            } finally {
              setPending(false)
            }
          }}>
            <label htmlFor="mock-identity">Identidad ficticia de desarrollo</label>
            <select id="mock-identity" value={selected} onChange={(event) => setSelected(event.target.value)} required>
              <option value="" disabled>Elige una identidad ficticia</option>
              {identities.map((person) => <option key={person.id} value={person.id}>{person.lastName}, {person.firstName}</option>)}
            </select>
            <button className="primary-button" type="submit" disabled={!selected || pending}>
              {pending ? 'Validando…' : 'Continuar hacia mi luz'}
            </button>
          </form>
        ) : (
          <div>
            <p>Necesitas una sesión válida para encontrar tu luz.</p>
            <button className="primary-button" type="button" onClick={load}>Comprobar mi sesión</button>
          </div>
        )}
        {error && <p className="message" role="alert">{error}</p>}
      </section>
    </main>
  )
}
