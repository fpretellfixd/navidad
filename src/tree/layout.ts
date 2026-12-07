import { brand } from '../config'

export type Position = [number, number, number]
export interface Bulb {
  id: string
  position: Position
  radius: number
  color: string
}

export const treeHeight = 4.55
export const starHeight = 4.95
export const bulbPalette = [brand.orange, brand.charcoal, brand.amber, brand.green] as const
const goldenAngle = Math.PI * (3 - Math.sqrt(5))

export function bulbLayout(total: number): Bulb[] {
  return Array.from({ length: total }, (_, index) => {
    const height = 1 - Math.sqrt(1 - (index + 0.5) / total)
    const angle = index * goldenAngle
    const radius = 1.78 * (1 - height) * (0.94 + 0.06 * Math.sin(index * 2.1))
    return {
      id: `luz-${index + 1}`,
      position: [Math.sin(angle) * radius, 0.32 + height * treeHeight, Math.cos(angle) * radius],
      radius: 0.058 + (index % 5) * 0.006,
      color: bulbPalette[index % bulbPalette.length],
    }
  })
}
