import type { ActivationResult, DevelopmentIdentity, SessionStatus, TreeStatus } from '../../shared/contracts'

const url = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:3001/api' : '/api')).replace(/\/+$/, '')
export const connected = import.meta.env.MODE !== 'presentation' &&
  (!import.meta.env.DEV || import.meta.env.VITE_EXPERIENCE_MODE === 'api')
export const sessionExpiredEvent = 'intexa-session-expired'

export class SessionRequired extends Error {
  constructor() { super('Tu sesión terminó. Vuelve a identificarte.') }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`${url}${path}`, {
      ...options,
      cache: 'no-store',
      credentials: 'include',
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) {
      if (response.status === 401) {
        if (path !== '/auth/session') window.dispatchEvent(new Event(sessionExpiredEvent))
        throw new SessionRequired()
      }
      if (response.status === 403) throw new Error('Esta sesión no tiene permiso para realizar esa acción.')
      if (response.status === 404) throw new Error('El colaborador ya no está disponible en el directorio.')
      if (response.status === 429) throw new Error('Hiciste demasiadas consultas. Espera un momento y vuelve a intentarlo.')
      throw new Error('La API no pudo completar la solicitud. Vuelve a intentarlo.')
    }
    if (response.status === 204) return undefined as T
    return await response.json() as T
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new Error('La API tardó demasiado en responder. Vuelve a intentarlo.')
    }
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error('No hay conexión con la API. Vuelve a intentarlo.')
    }
    throw error
  }
}

export const getTree = () => request<TreeStatus>('/tree/status')
export const register = () => request<ActivationResult>('/participations', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
})

export const getSession = () => request<SessionStatus>('/auth/session')
export const getDevelopmentIdentities = () => request<{ identities: DevelopmentIdentity[] }>('/auth/dev/identities')
export const createDevelopmentSession = (employeeId: string) => request<SessionStatus>('/auth/dev/session', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employeeId }),
})
export const endSession = () => request<void>('/auth/session', { method: 'DELETE' })
