/**
 * Recursive build tree: host -> sockets -> installed part -> its sockets ...
 * Installed parts render inside their socket's group, so moving a host moves
 * everything on it, and anchors always resolve to live world transforms.
 */
import { animated, useSpring } from '@react-spring/three'
import { Edges, useCursor } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import type { MeshBasicMaterial } from 'three'
import { PARTS } from '../data/parts'
import { portsOnHost } from '../data/ports'
import { socketsOnHost } from '../data/sockets'
import { assessInstall, occupantOf, type TargetLevel } from '../logic/rules'
import { useBuildState, useStore } from '../store'
import type { HostId, PartId, SocketDef, Vec3 } from '../types/schema'
import { useAnchor } from './anchors'
import { PortNode } from './cables/PortNode'
import { Label } from './Label'
import { MatMode, NoRaycast } from './materials'
import { PartModel, PartPreview } from './parts/PartModel'
import { Fixture } from './sockets/Fixture'

export function HostChildren({ host }: { host: HostId }) {
  return (
    <>
      {socketsOnHost(host).map((s) => (
        <SocketNode key={s.id} socket={s} />
      ))}
      {portsOnHost(host).map((p) => (
        <PortNode key={p.id} port={p} />
      ))}
    </>
  )
}

function SocketNode({ socket }: { socket: SocketDef }) {
  const anchor = useAnchor(`socket:${socket.id}`)
  const occupant = useStore((s) => occupantOf(socket.id, s))
  const phase = useStore((s) => (occupant ? s.installed[occupant]?.phase : undefined))
  const awaiting = useStore((s) => !occupant && !!s.selected && PARTS[s.selected].fits === socket.type)

  return (
    <group ref={anchor} position={socket.position} rotation={socket.rotation}>
      <Fixture socket={socket} open={awaiting || phase === 'seating'} occupied={!!occupant} locked={phase === 'locked'} />
      <SocketTarget socket={socket} />
      {occupant && <InstalledPart key={occupant} id={occupant} />}
    </group>
  )
}

const LEVEL_COLOR: Record<TargetLevel, string> = { recommended: '#22c55e', allowed: '#f59e0b', blocked: '#ef4444' }
const LEVEL_TONE = { recommended: 'ok', allowed: 'warn', blocked: 'bad' } as const

/** Highlight volume + ghost silhouette shown while a part that fits is selected or dragged. */
function SocketTarget({ socket }: { socket: SocketDef }) {
  const selected = useStore((s) => s.selected)
  const hovered = useStore((s) => s.hoveredSocket === socket.id)
  const install = useStore((s) => s.install)
  const setHoveredSocket = useStore((s) => s.setHoveredSocket)
  const bs = useBuildState()
  const verdict = useMemo(() => (selected ? assessInstall(selected, socket.id, bs) : null), [selected, socket.id, bs])
  const mat = useRef<MeshBasicMaterial>(null)
  useCursor(hovered && !!verdict)

  useFrame(({ clock }) => {
    if (mat.current) mat.current.opacity = hovered ? 0.32 : 0.1 + Math.sin(clock.elapsedTime * 4) * 0.05
  })

  if (!verdict || !selected) return null
  const color = LEVEL_COLOR[verdict.level]
  const offset: Vec3 = socket.hitOffset ?? [0, 0, 0]

  const tryInstall = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    e.stopPropagation()
    install(selected, socket.id)
  }

  return (
    <group>
      <mesh
        position={offset}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHoveredSocket(socket.id)
        }}
        onPointerOut={() => useStore.getState().hoveredSocket === socket.id && setHoveredSocket(null)}
        onClick={(e) => !useStore.getState().dragging && tryInstall(e)}
        // Drag-and-drop from the HTML drawer: there is no canvas pointerdown, so no click; drop on pointerup.
        onPointerUp={(e) => useStore.getState().dragging && tryInstall(e)}
      >
        <boxGeometry args={socket.hitSize} />
        <meshBasicMaterial ref={mat} color={color} transparent opacity={0.12} depthWrite={false} />
        <Edges color={color} />
      </mesh>
      {hovered && verdict.level !== 'blocked' && (
        <NoRaycast>
          <MatMode value="ghost">
            <PartPreview def={PARTS[selected]} />
          </MatMode>
        </NoRaycast>
      )}
      {hovered && (
        <Label position={[offset[0], offset[1], offset[2] + socket.hitSize[2] / 2 + 0.01]} tone={LEVEL_TONE[verdict.level]}>
          {socket.label}
          {verdict.level === 'blocked' ? ': blocked' : verdict.level === 'recommended' ? ': recommended' : ''}
        </Label>
      )}
    </group>
  )
}

function InstalledPart({ id }: { id: PartId }) {
  const def = PARTS[id]
  const anchor = useAnchor(`part:${id}`)
  const markLocked = useStore((s) => s.markLocked)
  const select = useStore((s) => s.select)
  const isSelected = useStore((s) => s.selected === id)
  const busy = useStore((s) => s.selected !== null || s.held !== null)
  const showLabels = useStore((s) => s.showLabels)
  const [hovered, setHovered] = useState(false)
  const hot = hovered && !busy
  useCursor(hot)

  // Procedural install motion: start at the approach offset, ease home, then lock.
  const { pos } = useSpring({
    from: { pos: def.install.approach },
    to: { pos: [0, 0, 0] as Vec3 },
    delay: def.install.delayMs ?? 0,
    config: { tension: 150, friction: 22, clamp: true },
    onRest: () => markLocked(id),
  })

  // While placing a part or routing a cable, let clicks fall through to sockets/ports behind.
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (busy) return
    e.stopPropagation()
    setHovered(true)
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (busy) return
    e.stopPropagation()
    select(id)
  }

  return (
    <animated.group position={pos as unknown as Vec3}>
      <group ref={anchor} onPointerOver={onOver} onPointerOut={() => setHovered(false)} onClick={onClick}>
        <MatMode value={isSelected ? 'selected' : hot ? 'hovered' : 'normal'}>
          <PartModel def={def} />
        </MatMode>
      </group>
      <HostChildren host={id} />
      {(hot || isSelected || showLabels) && <Label position={def.labelAt ?? [0, 0, def.size[2] + 0.012]}>{def.name}</Label>}
    </animated.group>
  )
}
