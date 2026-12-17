import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CubicBezierCurve3, Mesh, Plane, Quaternion, Raycaster, TubeGeometry, Vector3 } from 'three'
import { CONNECTORS, PORTS } from '../../data/ports'
import { useStore } from '../../store'
import type { PortId } from '../../types/schema'
import { getAnchor } from '../anchors'
import { braid } from '../textures'
import { plugTopZ } from './PortNode'

export function Cables() {
  const connections = useStore((s) => s.connections)
  const held = useStore((s) => s.held)
  return (
    <>
      {(Object.entries(connections) as [PortId, PortId][]).map(([src, dst]) => (
        <Cable key={src} source={src} dest={dst} />
      ))}
      {held && <Cable key={`held-${held}`} source={held} dest={null} />}
    </>
  )
}

interface End {
  pos: Vector3
  dir: Vector3
}

const tmpQ = new Quaternion()

/** World-space cable end for a port: top of its plug, heading along the port normal. */
function portEnd(id: PortId): End | null {
  const anchor = getAnchor(`port:${id}`)
  if (!anchor?.parent) return null
  const port = PORTS[id]
  const pos = anchor.localToWorld(new Vector3(0, 0, plugTopZ(port)))
  const dir = new Vector3(...port.normal).normalize().applyQuaternion(anchor.parent.getWorldQuaternion(tmpQ))
  return { pos, dir }
}

const ray = new Raycaster()
const plane = new Plane()
const camDir = new Vector3()
const UP = new Vector3(0, 1, 0)

/**
 * Flexible cable: a cubic bezier leaving each plug along its port normal, with
 * gravity sag, swept into a TubeGeometry. Rebuilt only when an endpoint moves
 * (parts animating, or the free end following the pointer).
 */
function Cable({ source, dest }: { source: PortId; dest: PortId | null }) {
  const mesh = useRef<Mesh>(null)
  const freePlug = useRef<Mesh>(null)
  const lastKey = useRef('')
  const spec = CONNECTORS[PORTS[source].connector]
  // Own copy of the braid so each cable can scale its weave to its length.
  const sleeve = useMemo(() => braid().clone(), [])

  useEffect(
    () => () => {
      mesh.current?.geometry.dispose()
      sleeve.dispose()
    },
    [sleeve],
  )

  useFrame((state) => {
    const m = mesh.current
    if (!m) return
    const a = portEnd(source)
    let b: End | null = dest ? portEnd(dest) : null

    if (!dest && a) {
      // Snap to a compatible hovered header, otherwise follow the pointer on a camera-facing plane.
      const hp = useStore.getState().hoveredPort
      if (hp && PORTS[hp].role === 'dest' && PORTS[hp].connector === PORTS[source].connector) b = portEnd(hp)
      if (!b) {
        state.camera.getWorldDirection(camDir)
        plane.setFromNormalAndCoplanarPoint(camDir, a.pos)
        ray.setFromCamera(state.pointer, state.camera)
        const hit = ray.ray.intersectPlane(plane, new Vector3())
        if (hit) b = { pos: hit, dir: UP }
      }
      if (freePlug.current && b) freePlug.current.position.copy(b.pos).addScaledVector(UP, -spec.plug[2] / 2)
    }

    m.visible = !!(a && b)
    if (!a || !b) return
    const key = [a.pos, b.pos, a.dir, b.dir].map((v) => v.toArray().map((n) => n.toFixed(4)).join(',')).join('|')
    if (key === lastKey.current) return
    lastKey.current = key

    const dist = a.pos.distanceTo(b.pos)
    const reach = Math.min(Math.max(dist * 0.45, 0.03), 0.2)
    const sag = dist * 0.12
    const c1 = a.pos.clone().addScaledVector(a.dir, reach).addScaledVector(UP, -sag)
    const c2 = b.pos.clone().addScaledVector(b.dir, reach).addScaledVector(UP, -sag)
    const curve = new CubicBezierCurve3(a.pos, c1, c2, b.pos)
    m.geometry.dispose()
    m.geometry = new TubeGeometry(curve, 64, spec.radius, 12, false)
    sleeve.repeat.set(curve.getLength() / (spec.radius * 3), 2)
  })

  return (
    <>
      <mesh ref={mesh} raycast={() => {}}>
        <meshStandardMaterial color={spec.color} map={sleeve} bumpMap={sleeve} bumpScale={spec.radius * 0.08} roughness={0.6} emissive={spec.color} emissiveIntensity={dest ? 0 : 0.25} />
      </mesh>
      {!dest && (
        <mesh ref={freePlug} raycast={() => {}}>
          <boxGeometry args={spec.plug} />
          <meshStandardMaterial color={spec.color} emissive={spec.color} emissiveIntensity={0.3} />
        </mesh>
      )}
    </>
  )
}
