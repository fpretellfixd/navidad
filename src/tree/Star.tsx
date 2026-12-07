import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { brand } from '../config'
import { type Group, type MeshStandardMaterial, Shape } from 'three'
import { starHeight } from './layout'
import type { TreeMotion } from './motion'

export function Star({ motion }: { motion: TreeMotion }) {
  const group = useRef<Group>(null)
  const surface = useRef<MeshStandardMaterial>(null)
  const shape = useMemo(() => {
    const outline = new Shape()
    for (let index = 0; index < 10; index++) {
      const angle = Math.PI / 2 + index * Math.PI / 5
      const radius = index % 2 === 0 ? 0.31 : 0.143
      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius
      if (index === 0) outline.moveTo(x, y)
      else outline.lineTo(x, y)
    }
    outline.closePath()
    return outline
  }, [])
  const bevel = useMemo(() => ({
    depth: 0.065, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.023, bevelThickness: 0.022, steps: 1,
  }), [])

  useFrame(() => {
    if (!group.current || !surface.current) return
    group.current.rotation.y = motion.angle - 0.22
    group.current.scale.setScalar(1 + motion.crown * 0.12)
    surface.current.emissiveIntensity = 1.15 + motion.crown * 2.8
  })

  return (
    <group ref={group} position={[0, starHeight, 0]}>
      <mesh>
        <extrudeGeometry args={[shape, bevel]} />
        <meshStandardMaterial ref={surface} color={brand.amber} emissive={brand.amber}
          metalness={0.63} roughness={0.25} toneMapped={false} />
      </mesh>
    </group>
  )
}
