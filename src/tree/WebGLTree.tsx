import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { type ReactNode, useRef } from 'react'
import type { Group } from 'three'
import { experience } from '../config'
import { Bulbs } from './Bulbs'
import type { Bulb } from './layout'
import type { TreeMotion } from './motion'
import { Particles } from './Particles'
import { Filaments, Stage } from './Stage'
import { Star } from './Star'

function CameraRig({ motion }: { motion: TreeMotion }) {
  useFrame(({ camera, size }) => {
    const distance = motion.distance * Math.max(1, 0.81 * size.height / Math.max(size.width, 1))
    camera.position.set(
      motion.lookX + Math.sin(motion.angle) * distance,
      motion.lookY + motion.lift,
      motion.lookZ + Math.cos(motion.angle) * distance,
    )
    camera.lookAt(motion.lookX, motion.lookY, motion.lookZ)
  })
  return null
}

const angularSpeed = -2 * Math.PI / experience.treeRotationSeconds

function RotatingTree({ bulbs, lit, motion, lowPower, reduced }: {
  bulbs: Bulb[]
  lit: ReadonlySet<string>
  motion: TreeMotion
  lowPower: boolean
  reduced: boolean
}) {
  const group = useRef<Group>(null)

  useFrame((_, delta) => {
    if (!group.current) return
    if (!reduced) motion.treeAngle += angularSpeed * motion.rotationSpeed * Math.min(delta, 1)
    group.current.rotation.y = motion.treeAngle
  }, -1)

  return (
    <group ref={group} name="rotating-tree">
      <Filaments />
      <Bulbs bulbs={bulbs} lit={lit} motion={motion} lowPower={lowPower} />
      <Star motion={motion} />
    </group>
  )
}

export default function WebGLTree({ bulbs, lit, motion, lowPower, reduced, live, animating, setCanvas, fallback }: {
  bulbs: Bulb[]
  lit: ReadonlySet<string>
  motion: TreeMotion
  lowPower: boolean
  reduced: boolean
  live: boolean
  animating: boolean
  setCanvas: (canvas: HTMLCanvasElement) => void
  fallback: ReactNode
}) {
  return (
    <Canvas dpr={lowPower ? 1 : [1, 1.25]} frameloop={live ? 'always' : 'demand'}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: lowPower ? 'low-power' : 'high-performance' }}
      camera={{ fov: 35, near: 0.15, far: 45 }} fallback={fallback}
      onCreated={({ gl }) => setCanvas(gl.domElement)}>
      <CameraRig motion={motion} />
      <Stage lowPower={lowPower} />
      <RotatingTree bulbs={bulbs} lit={lit} motion={motion} lowPower={lowPower} reduced={reduced} />
      <group name="tree-effects">
        <Particles motion={motion} lowPower={lowPower} reduced={reduced} animating={animating} />
      </group>
      {!lowPower && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.22} intensity={0.55} levels={3} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
