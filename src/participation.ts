import { initialLights } from '../shared/initial-lights'
import type { Bulb } from './tree/layout'

export function normalizeCount(value: number, total: number) {
  return Number.isFinite(value) ? Math.min(total, Math.max(0, Math.trunc(value))) : 0
}

export function initialParticipation(bulbs: Bulb[], demoBulbId: string | undefined, value: number) {
  const count = normalizeCount(value, bulbs.length)
  return new Set(initialLights(bulbs.map(({ id }) => id), demoBulbId, count))
}
