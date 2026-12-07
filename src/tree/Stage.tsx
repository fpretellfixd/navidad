import { Environment, Lightformer, Line } from '@react-three/drei'
import { useMemo } from 'react'
import { brand } from '../config'
import type { Position } from './layout'

export function Filaments() {
  const filaments = useMemo(() => [0, Math.PI].map((phase) =>
    Array.from({ length: 105 }, (_, index): Position => {
      const t = index / 104
      const angle = phase + t * Math.PI * 8
      const radius = 1.74 * (1 - t) ** 0.89
      return [Math.sin(angle) * radius, 0.27 + t * 4.48, Math.cos(angle) * radius]
    }),
  ), [])

  return (
    <group name="tree-filaments">
      {filaments.map((points, index) => (
        <Line key={index} points={points} color={brand.amber} lineWidth={0.65} transparent opacity={0.25} />
      ))}
    </group>
  )
}

export function Stage({ lowPower }: { lowPower: boolean }) {
  return (
    <>
      <hemisphereLight intensity={0.8} color="#ededed" groundColor={brand.charcoal} />
      <directionalLight position={[3, 6, 5]} intensity={1.85} color="#ededed" />
      <directionalLight position={[-4, 3, -4]} intensity={1.75} color={brand.green} />
      <Environment resolution={lowPower ? 32 : 64} frames={1}>
        <Lightformer position={[0, 5, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[5, 3, 1]}
          intensity={3.3} color="#ededed" />
        <Lightformer position={[-4, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[3, 4, 1]}
          intensity={1.8} color="#d4d4d4" />
      </Environment>
      <group name="tree-platform">
        <mesh position={[0, -0.065, 0]}>
          <cylinderGeometry args={[2.19, 2.24, 0.19, 72]} />
          <meshStandardMaterial color="#242426" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.043, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.17, 72]} />
          <meshStandardMaterial color="#252528" roughness={0.34} metalness={0.72} envMapIntensity={0.78} />
        </mesh>
        <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.08, 2.095, 72]} />
          <meshBasicMaterial color={brand.amber} transparent opacity={0.62} />
        </mesh>
      </group>
    </>
  )
}
