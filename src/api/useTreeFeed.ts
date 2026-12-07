import { useCallback, useEffect, useRef, useState } from 'react'
import type { Collaborator, TreeStatus } from '../../shared/contracts'
import { connected, getTree, register } from './client'

export function useTreeFeed() {
  const [initial, setInitial] = useState<TreeStatus>()
  const [latest, setLatest] = useState<TreeStatus>()
  const [syncError, setSyncError] = useState('')
  const [activationError, setActivationError] = useState('')
  const [pending, setPending] = useState(false)
  const mounted = useRef(false)
  const posting = useRef(false)
  const revision = useRef(0)
  const inFlight = useRef<symbol | null>(null)

  const refresh = useCallback(async () => {
    if (!mounted.current || inFlight.current || posting.current) return
    const token = Symbol()
    const version = revision.current
    inFlight.current = token
    try {
      const status = await getTree()
      if (!mounted.current || revision.current !== version) return
      setInitial((previous) => previous ?? status)
      setLatest(status)
      setSyncError('')
    } catch (error) {
      if (mounted.current && revision.current === version) setSyncError((error as Error).message)
    } finally {
      if (inFlight.current === token) inFlight.current = null
    }
  }, [])

  useEffect(() => {
    if (!connected) return
    mounted.current = true
    void refresh()
    const timer = window.setInterval(() => void refresh(), 5000)
    return () => {
      mounted.current = false
      revision.current++
      inFlight.current = null
      window.clearInterval(timer)
    }
  }, [refresh])

  async function confirm(person: Collaborator, animate: () => void) {
    if (!connected || posting.current) return
    posting.current = true
    revision.current++
    setPending(true)
    setActivationError('')
    try {
      const result = await register()
      if (!mounted.current) return
      if (!result.participation.participated || result.participation.bulbId !== person.bulbId) {
        throw new Error('La API no confirmó el foco asignado. Vuelve a intentarlo.')
      }
      animate()
      setLatest(result.tree)
      setSyncError('')
    } catch (error) {
      if (mounted.current) setActivationError((error as Error).message)
    } finally {
      posting.current = false
      if (mounted.current) setPending(false)
    }
  }

  return {
    initial, latest, pending, activationError, syncError, confirm, refresh,
    clearActivationError: () => setActivationError(''),
    rejectIdentity: () => setActivationError('La selección del directorio no prueba identidad. Esta sesión solo puede encender tu propia luz.'),
  }
}
