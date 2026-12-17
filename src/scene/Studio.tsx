import { Environment, Lightformer } from '@react-three/drei'
import type { RootState } from '@react-three/fiber'
import { NeutralToneMapping } from 'three'

/**
 * Photographic renderer setup shared by the main scene and Inspect: Khronos PBR
 * Neutral tone mapping keeps part colours true instead of ACES's warm, crushed look.
 */
export function configureRenderer({ gl }: RootState) {
  gl.toneMapping = NeutralToneMapping
  gl.toneMappingExposure = 1.05
}

/**
 * Product-photography lighting baked into a local environment map: an overhead
 * softbox, a key strip, cool rim lights and a warm bounce. No HDR download needed.
 */
export function StudioEnvironment({ intensity = 1 }: { intensity?: number }) {
  return (
    <Environment resolution={256} environmentIntensity={intensity}>
      <color attach="background" args={['#08090c']} />
      <Lightformer form="rect" intensity={3.2} position={[0, 4, 0.5]} scale={[5, 3, 1]} />
      <Lightformer form="rect" intensity={2.2} position={[-3, 1.6, 3]} scale={[3.5, 0.8, 1]} />
      <Lightformer form="rect" intensity={1.4} color="#cfe3ff" position={[4, 1.2, -2]} scale={[1, 4, 1]} />
      <Lightformer form="rect" intensity={0.9} color="#dbe7ff" position={[-4, 0.8, -2.5]} scale={[1, 3, 1]} />
      <Lightformer form="ring" intensity={1.1} position={[1.5, 1.5, 5]} scale={1.6} />
      <Lightformer form="rect" intensity={0.12} color="#efe6dc" position={[0, -2.5, 0]} scale={[4, 4, 1]} />
    </Environment>
  )
}
