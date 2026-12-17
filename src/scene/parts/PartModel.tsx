import { useGLTF } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import { Mesh, MeshStandardMaterial } from 'three'
import { portsOnHost } from '../../data/ports'
import { socketsOnHost } from '../../data/sockets'
import type { ModelSource, PartDef } from '../../types/schema'
import { PortHousing } from '../cables/PortNode'
import { Box, useMatMode } from '../materials'
import { Fixture } from '../sockets/Fixture'
import { PROCEDURAL_MODELS } from './procedural'

const GHOST_MATERIAL = new MeshStandardMaterial({ color: '#67e8f9', emissive: '#06b6d4', emissiveIntensity: 0.7, transparent: true, opacity: 0.3, depthWrite: false })

/** Resolves a part's model source. Swapping `model` in data/parts.ts to a glTF needs no other change. */
export function PartModel({ def }: { def: PartDef }) {
  const src = def.model
  if (src.type === 'procedural') {
    const Model = PROCEDURAL_MODELS[src.key]
    return <Model />
  }
  return (
    <Suspense fallback={<Box size={def.size} position={[0, 0, def.size[2] / 2]} color="#52525b" opacity={0.6} />}>
      <GltfModel src={src} />
    </Suspense>
  )
}

function GltfModel({ src }: { src: Extract<ModelSource, { type: 'gltf' }> }) {
  const { scene } = useGLTF(src.url)
  const mode = useMatMode()
  const clone = useMemo(() => {
    const c = scene.clone(true)
    // Clones share materials with the cache; swapping the reference only affects this clone.
    if (mode === 'ghost') c.traverse((o) => o instanceof Mesh && (o.material = GHOST_MATERIAL))
    return c
  }, [scene, mode])
  return (
    <group position={src.offset} rotation={src.rotation} scale={src.scale ?? 1}>
      <primitive object={clone} />
    </group>
  )
}

/**
 * A part plus the static (closed, empty) fixtures and headers it hosts.
 * Used for ghost silhouettes and Inspect mode, where nothing is live.
 */
export function PartPreview({ def }: { def: PartDef }) {
  return (
    <group>
      <PartModel def={def} />
      {socketsOnHost(def.id).map((s) => (
        <group key={s.id} position={s.position} rotation={s.rotation}>
          <Fixture socket={s} open={false} occupied={false} locked={false} />
        </group>
      ))}
      {portsOnHost(def.id).map((p) => (
        <group key={p.id} position={p.position} rotation={p.rotation}>
          <PortHousing port={p} />
        </group>
      ))}
    </group>
  )
}
