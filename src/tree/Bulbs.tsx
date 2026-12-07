import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D } from 'three'
import type { Bulb } from './layout'
import type { TreeMotion } from './motion'

interface Props {
  bulbs: Bulb[]
  lit: ReadonlySet<string>
  motion: TreeMotion
  lowPower: boolean
}

const haloVertex = `
  attribute vec3 haloTint;
  attribute float haloStrength;
  varying vec2 vUv;
  varying vec3 vTint;
  varying float vStrength;

  void main() {
    vUv = uv;
    vTint = haloTint;
    vStrength = haloStrength;
    vec4 center = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
    center.xy += position.xy * length(instanceMatrix[0].xyz);
    gl_Position = projectionMatrix * center;
  }
`

const haloFragment = `
  varying vec2 vUv;
  varying vec3 vTint;
  varying float vStrength;

  void main() {
    float radius = length(vUv - .5) * 2.;
    float glow = 1. - smoothstep(0., 1., radius);
    gl_FragColor = vec4(vTint, glow * glow * vStrength);
    #include <colorspace_fragment>
  }
`

export function Bulbs({ bulbs, lit, motion, lowPower }: Props) {
  const glass = useRef<InstancedMesh>(null)
  const cores = useRef<InstancedMesh>(null)
  const halos = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])
  const shade = useMemo(() => new Color(), [])
  const colors = useMemo(() => bulbs.map(({ color }) => new Color(color)), [bulbs])
  const haloTints = useMemo(() => new InstancedBufferAttribute(
    Float32Array.from(colors.flatMap((color) => color.toArray())), 3,
  ), [colors])
  const haloStrengths = useMemo(() => new InstancedBufferAttribute(
    new Float32Array(bulbs.length), 1,
  ).setUsage(DynamicDrawUsage), [bulbs.length])

  useFrame(() => {
    const shells = glass.current
    const lights = cores.current
    const glow = halos.current
    if (!shells || !lights || !glow) return
    bulbs.forEach((bulb, index) => {
      const selected = motion.target?.id === bulb.id
      const strength = selected ? motion.charge
        : motion.remote?.ids.has(bulb.id) ? motion.remote.amount
          : Number(lit.has(bulb.id))
      const wave = Math.max(0, 1 - Math.abs(bulb.position[1] - motion.wave) * 2.6) * strength
      const radius = bulb.radius * (1 + wave * 0.24 + (selected ? motion.flash * 0.45 : 0))

      dummy.position.fromArray(bulb.position)
      dummy.scale.setScalar(radius)
      dummy.updateMatrix()
      shells.setMatrixAt(index, dummy.matrix)
      dummy.scale.multiplyScalar(0.77)
      dummy.updateMatrix()
      lights.setMatrixAt(index, dummy.matrix)
      const flash = selected ? motion.flash : 0
      shade.copy(colors[index]).multiplyScalar(
        (0.18 + strength * 0.82 + wave * 0.22 + flash * 0.17) *
        (selected ? 1 : motion.dim),
      )
      lights.setColorAt(index, shade)
      dummy.scale.setScalar(radius * (5.4 + flash * 2))
      dummy.updateMatrix()
      glow.setMatrixAt(index, dummy.matrix)
      haloStrengths.setX(index, Math.min(1, strength * 0.78 + wave * 0.16 + flash * 0.32))
    })
    shells.instanceMatrix.needsUpdate = true
    lights.instanceMatrix.needsUpdate = true
    glow.instanceMatrix.needsUpdate = true
    haloStrengths.needsUpdate = true
    if (lights.instanceColor) lights.instanceColor.needsUpdate = true
  })

  const segments = lowPower ? 12 : 20
  return (
    <>
      <instancedMesh ref={glass} args={[undefined, undefined, bulbs.length]} frustumCulled={false}>
        <sphereGeometry args={[1, segments, segments]} />
        <meshPhysicalMaterial color="#e5e5e5" metalness={0.08} roughness={0.08} clearcoat={1}
          clearcoatRoughness={0.06} transmission={lowPower ? 0 : 0.16} thickness={0.22} ior={1.42}
          transparent opacity={lowPower ? 0.32 : 0.4} depthWrite={false} envMapIntensity={1.55} />
      </instancedMesh>
      <instancedMesh ref={halos} args={[undefined, undefined, bulbs.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}>
          <primitive object={haloTints} attach="attributes-haloTint" />
          <primitive object={haloStrengths} attach="attributes-haloStrength" />
        </planeGeometry>
        <shaderMaterial vertexShader={haloVertex} fragmentShader={haloFragment}
          transparent depthWrite={false} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={cores} args={[undefined, undefined, bulbs.length]} frustumCulled={false}>
        <sphereGeometry args={[1, segments, segments]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  )
}
