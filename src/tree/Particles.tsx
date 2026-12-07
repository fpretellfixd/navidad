import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, Group, ShaderMaterial, Vector3 } from 'three'
import { brand } from '../config'
import { type TreeMotion, treeWorldPosition } from './motion'

const vertexShader = `
  uniform float size;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp(size * 9. / -view.z, 1., 12.);
  }
`
const fragmentShader = `
  uniform vec3 tint;
  uniform float alpha;
  void main() {
    float radius = length(gl_PointCoord - .5) * 2.;
    gl_FragColor = vec4(tint, alpha * (1. - smoothstep(.05, 1., radius)));
    #include <colorspace_fragment>
  }
`

function Dust({ count, spread, size, material }: {
  count: number
  spread: 'ambient' | 'spark' | 'wave'
  size: number
  material: React.RefObject<ShaderMaterial>
}) {
  const positions = useMemo(() => Float32Array.from(
    Array.from({ length: count }, (_, index) => {
      const angle = index * 2.39996
      const t = (index + 0.5) / count
      const radius = spread === 'ambient' ? 1.5 + (index % 11) * 0.23
        : spread === 'wave' ? 0.6 + (index % 11) * 0.11 : 0.3 + (index % 11) * 0.065
      const y = spread === 'ambient' ? t * 6 : spread === 'spark' ? 2 * t - 1 : (t - 0.5) * 0.46
      return [Math.sin(angle) * radius, y, Math.cos(angle) * radius]
    }).flat(),
  ), [count, spread])
  const uniforms = useMemo(() => ({
    size: { value: size }, tint: { value: new Color(spread === 'wave' ? brand.green : brand.amber) },
    alpha: { value: spread === 'ambient' ? 0.55 : 0 },
  }), [size, spread])
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial ref={material} args={[{ uniforms, vertexShader, fragmentShader }]}
        blending={AdditiveBlending} transparent depthWrite={false} />
    </points>
  )
}

export function Particles({ motion, lowPower, reduced, animating }: {
  motion: TreeMotion
  lowPower: boolean
  reduced: boolean
  animating: boolean
}) {
  const ambient = useRef<Group>(null)
  const sparks = useRef<Group>(null)
  const wave = useRef<Group>(null)
  const trail = useRef<Group>(null)
  const ambientMaterial = useRef<ShaderMaterial>(null)
  const sparksMaterial = useRef<ShaderMaterial>(null)
  const waveMaterial = useRef<ShaderMaterial>(null)
  const target = useMemo(() => new Vector3(), [])

  const effectTime = useRef(0)
  useFrame((_, delta) => {
    if (!reduced && animating) effectTime.current += Math.min(delta, 0.25)
    const time = effectTime.current
    if (ambient.current && ambientMaterial.current) {
      ambient.current.rotation.y = time * 0.035
      ambient.current.position.y = Math.sin(time * 0.34) * 0.12
      ambientMaterial.current.uniforms.alpha.value = 0.39 + motion.crown * 0.25
    }
    if (motion.target) target.fromArray(treeWorldPosition(motion.target.position, motion.treeAngle))
    if (sparks.current && sparksMaterial.current) {
      sparks.current.visible = motion.flash > 0.005
      sparks.current.position.copy(target)
      sparks.current.scale.setScalar(0.12 + (1 - motion.flash) * 0.76)
      if (motion.target) sparksMaterial.current.uniforms.tint.value.set(motion.target.color)
      sparksMaterial.current.uniforms.alpha.value = motion.flash
    }
    if (wave.current && waveMaterial.current) {
      const progress = Math.max(0, Math.min(1, motion.wave / 5.6))
      wave.current.visible = motion.wave > 0 && motion.wave < 5.35
      wave.current.position.y = motion.wave
      wave.current.scale.set(1.35 - progress, 1.4, 1.35 - progress)
      wave.current.rotation.y = time * 0.42
      waveMaterial.current.uniforms.alpha.value = Math.sin(Math.PI * progress) * 0.92
    }
    if (trail.current) {
      trail.current.visible = motion.trail > 0 && motion.trail < 1
      trail.current.children.forEach((child, index) => {
        const t = Math.max(0, motion.trail - index * 0.025)
        const arc = Math.sin(Math.PI * t)
        child.position.set(
          target.x + 2.5 * (1 - t) + arc * 0.24,
          target.y + 1.6 * (1 - t) - arc * 0.55,
          target.z + 1.7 * (1 - t),
        )
      })
    }
  })

  return (
    <>
      <group ref={ambient}><Dust count={lowPower ? 46 : 95} spread="ambient" size={4} material={ambientMaterial} /></group>
      <group ref={sparks} visible={false}><Dust count={26} spread="spark" size={7} material={sparksMaterial} /></group>
      <group ref={wave} visible={false}><Dust count={lowPower ? 36 : 72} spread="wave" size={6} material={waveMaterial} /></group>
      <group ref={trail} visible={false}>
        {Array.from({ length: 6 }, (_, index) => (
          <mesh key={index} scale={1 - index * 0.12}>
            <sphereGeometry args={[0.045, 10, 8]} />
            <meshBasicMaterial color={brand.amber} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </>
  )
}
