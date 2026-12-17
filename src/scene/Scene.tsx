import { ContactShadows } from '@react-three/drei'
import { CameraRig } from './CameraRig'
import { Cables } from './cables/Cables'
import { Case } from './Case'
import { HostChildren } from './Hierarchy'
import { StudioEnvironment } from './Studio'
import { Workbench } from './Workbench'

/** Shadow frustum covers the bench; ~0.7 mm per texel at 2048². */
const SHADOW_EXTENT = 0.75

export function Scene() {
  return (
    <>
      <color attach="background" args={['#0b0d12']} />
      <fog attach="fog" args={['#0b0d12', 2.5, 7]} />
      <hemisphereLight intensity={0.2} color="#dfe8ff" groundColor="#2a2118" />
      {/* Key light: the only shadow caster, soft PCF edges */}
      <directionalLight
        position={[1.0, 2.2, 1.6]}
        intensity={2.6}
        color="#fff6ea"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.0004}
        shadow-radius={4}
        shadow-camera-left={-SHADOW_EXTENT}
        shadow-camera-right={SHADOW_EXTENT}
        shadow-camera-top={SHADOW_EXTENT}
        shadow-camera-bottom={-SHADOW_EXTENT}
        shadow-camera-near={0.5}
        shadow-camera-far={5}
      />
      <directionalLight position={[-1.5, 1, 0.6]} intensity={0.35} color="#cfdcff" />
      <StudioEnvironment intensity={0.9} />

      <Workbench />
      <Case />
      <HostChildren host="world" />
      <Cables />
      <ContactShadows position={[0, 0.0005, 0]} scale={1.8} blur={2.4} opacity={0.35} far={0.6} resolution={512} />
      <CameraRig />
    </>
  )
}
