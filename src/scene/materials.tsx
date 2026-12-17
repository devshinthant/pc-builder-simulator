import { useFrame } from '@react-three/fiber'
import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import type { BufferGeometry, Group, MeshStandardMaterial, Side, Texture } from 'three'
import type { Vec3 } from '../types/schema'
import { boxGeo } from './shapes'

/**
 * Every procedural mesh uses <Mat>, which reads this context. That gives one
 * switch for ghost previews and hover/selected tints without touching each model.
 */
export type MatMode = 'normal' | 'ghost' | 'hovered' | 'selected'
const MatModeCtx = createContext<MatMode>('normal')
export const MatMode = MatModeCtx.Provider
export const useMatMode = () => useContext(MatModeCtx)

export interface MatProps {
  color: string
  metalness?: number
  roughness?: number
  emissive?: string
  emissiveIntensity?: number
  opacity?: number
  map?: Texture
  roughnessMap?: Texture
  bumpMap?: Texture
  bumpScale?: number
  alphaMap?: Texture
  alphaTest?: number
  side?: Side
  envMapIntensity?: number
  /** > 0 switches to a physical material with a lacquer layer (solder mask, painted panels). */
  clearcoat?: number
  clearcoatRoughness?: number
}

export function GhostMat() {
  return <meshStandardMaterial color="#67e8f9" emissive="#06b6d4" emissiveIntensity={0.7} transparent opacity={0.3} depthWrite={false} />
}

/** Drops undefined props so three keeps its own defaults (R3F would assign `undefined`). */
function defined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>
}

export function Mat({ color, metalness = 0.1, roughness = 0.7, emissive = '#000000', emissiveIntensity = 0, opacity = 1, clearcoat, clearcoatRoughness = 0.3, ...maps }: MatProps) {
  const mode = useMatMode()
  if (mode === 'ghost') return <GhostMat />
  const tint = mode === 'selected' ? 0.45 : mode === 'hovered' ? 0.2 : 0
  const props = {
    color,
    metalness,
    roughness,
    emissive: tint ? '#38bdf8' : emissive,
    emissiveIntensity: tint || emissiveIntensity,
    transparent: opacity < 1,
    opacity,
    ...defined(maps),
  }
  if (clearcoat) return <meshPhysicalMaterial {...props} clearcoat={clearcoat} clearcoatRoughness={clearcoatRoughness} />
  return <meshStandardMaterial {...props} />
}

/** Hue-cycling RGB lighting, dark when off. */
export function RgbMat({ on, phase = 0 }: { on: boolean; phase?: number }) {
  const mode = useMatMode()
  const ref = useRef<MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    if (on) m.emissive.setHSL((clock.elapsedTime * 0.12 + phase) % 1, 1, 0.5)
    m.emissiveIntensity = on ? 2.4 : 0
  })
  if (mode === 'ghost') return <GhostMat />
  // Frosted diffuser: milky when off, glowing when on.
  return <meshStandardMaterial ref={ref} color={on ? '#1a1a1e' : '#d4d4d8'} roughness={0.55} transparent opacity={on ? 1 : 0.85} />
}

/** Ghost previews never cast or receive shadows. */
function useShadow(shadow: boolean) {
  const mode = useMatMode()
  return shadow && mode !== 'ghost'
}

interface MeshBase {
  position?: Vec3
  rotation?: Vec3
  scale?: number | Vec3
  /** Cast/receive shadows (default on). */
  shadow?: boolean
}

type BoxProps = { size: Vec3; radius?: number } & MeshBase & MatProps

/** The workhorse primitive. Edges get a small bevel unless `radius={0}`. */
export function Box({ size, radius, position, rotation, scale, shadow = true, ...mat }: BoxProps) {
  const cast = useShadow(shadow)
  return (
    <mesh geometry={boxGeo(size, radius)} position={position} rotation={rotation} scale={scale} castShadow={cast} receiveShadow={cast}>
      <Mat {...mat} />
    </mesh>
  )
}

/** Cylinder whose axis runs along local z (three's default is y). */
export function CylZ({ radius, radiusTop, length, position, segments = 24, shadow = true, ...mat }: { radius: number; radiusTop?: number; length: number; segments?: number } & Omit<MeshBase, 'rotation'> & MatProps) {
  const cast = useShadow(shadow)
  return (
    <mesh position={position} rotation={[Math.PI / 2, 0, 0]} castShadow={cast} receiveShadow={cast}>
      <cylinderGeometry args={[radiusTop ?? radius, radius, length, segments]} />
      <Mat {...mat} />
    </mesh>
  )
}

/** Any prebuilt (usually cached) geometry with a <Mat>. */
export function Shaped({ geometry, position, rotation, scale, shadow = true, ...mat }: { geometry: BufferGeometry } & MeshBase & MatProps) {
  const cast = useShadow(shadow)
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} scale={scale} castShadow={cast} receiveShadow={cast}>
      <Mat {...mat} />
    </mesh>
  )
}

/** A flat printed surface (label, PCB face, mesh panel) in the local XY plane facing +z. */
export function Face({ size, position, rotation, ...mat }: { size: [number, number] } & Omit<MeshBase, 'scale' | 'shadow'> & MatProps) {
  return (
    <mesh position={position} rotation={rotation} receiveShadow>
      <planeGeometry args={size} />
      <Mat {...mat} />
    </mesh>
  )
}

/** Makes previews (ghosts) transparent to pointer raycasts so they never steal clicks. */
export function NoRaycast({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      o.raycast = () => {}
    })
  })
  return <group ref={ref}>{children}</group>
}
