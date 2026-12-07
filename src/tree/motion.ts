import type { Bulb, Position } from './layout'

export const overview = {
  angle: 0.26,
  distance: 10.2,
  lookX: 0,
  lookY: 2.46,
  lookZ: 0,
  lift: 1.3,
}

export function createMotion() {
  return {
    ...overview,
    treeAngle: 0,
    rotationSpeed: 1,
    reveal: 0,
    dim: 1,
    charge: 0,
    flash: 0,
    trail: 0,
    wave: -1,
    crown: 0,
    target: null as Bulb | null,
    remote: null as { ids: ReadonlySet<string>; amount: number } | null,
  }
}

export type TreeMotion = ReturnType<typeof createMotion>

export function treeWorldPosition([x, y, z]: Position, angle: number): Position {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return [x * cos + z * sin, y, z * cos - x * sin]
}

export function focusOn([x, y, z]: Position, currentAngle: number) {
  const angle = Math.atan2(x, z)
  const offset = Math.atan2(Math.sin(angle - currentAngle), Math.cos(angle - currentAngle))
  return {
    angle: currentAngle + offset,
    lookX: x * 0.66,
    lookY: y,
    lookZ: z * 0.66,
    distance: 5.0,
    lift: 0.65,
  }
}
