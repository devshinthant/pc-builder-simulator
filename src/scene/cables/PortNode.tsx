import { useCursor } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { useMemo } from 'react'
import { CONNECTORS, PORTS } from '../../data/ports'
import { assessConnect, isPortConnected } from '../../logic/rules'
import { useBuildState, useStore } from '../../store'
import type { PortDef } from '../../types/schema'
import { useAnchor } from '../anchors'
import { Label } from '../Label'
import { Box } from '../materials'

/** Header housing height (dest) or recessed socket depth (source). */
const housingHeight = (port: PortDef) => (port.role === 'dest' ? CONNECTORS[port.connector].plug[2] * 0.5 : 0.003)

/** Local z where the plug's cable end sits; cables attach here. */
export const plugTopZ = (port: PortDef) => {
  const h = housingHeight(port)
  const plugZ = CONNECTORS[port.connector].plug[2]
  return port.role === 'dest' ? h * 0.5 + plugZ : plugZ
}

export function PortHousing({ port }: { port: PortDef }) {
  const [x, y] = CONNECTORS[port.connector].plug
  const h = housingHeight(port)
  return <Box size={[x * 1.08, y * 1.15, h]} position={[0, 0, h / 2]} color={port.role === 'dest' ? '#0f0f10' : '#1f1f22'} roughness={0.6} />
}

function Plug({ port }: { port: PortDef }) {
  const spec = CONNECTORS[port.connector]
  const top = plugTopZ(port)
  const [x, y, z] = spec.plug
  return (
    <group position={[0, 0, top - z / 2]}>
      <Box size={spec.plug} color={spec.color} roughness={0.45} />
      {/* Latch clip on the plug's side */}
      <Box size={[Math.min(x * 0.3, 0.006), y * 0.35, z * 0.7]} position={[0, y / 2 + y * 0.12, z * 0.05]} color={spec.color} roughness={0.45} />
    </group>
  )
}

type Tone = 'idle' | 'source' | 'ok' | 'warn' | 'bad'
const TONE_COLOR: Record<Tone, string> = { idle: '#38bdf8', source: '#38bdf8', ok: '#22c55e', warn: '#f59e0b', bad: '#ef4444' }

export function PortNode({ port }: { port: PortDef }) {
  const anchor = useAnchor(`port:${port.id}`)
  const held = useStore((s) => s.held)
  const hovered = useStore((s) => s.hoveredPort === port.id)
  const showLabels = useStore((s) => s.showLabels)
  const pickPort = useStore((s) => s.pickPort)
  const setHoveredPort = useStore((s) => s.setHoveredPort)
  const bs = useBuildState()
  useCursor(hovered)

  const connected = isPortConnected(port.id, bs)
  const tone: Tone = useMemo(() => {
    if (held) {
      if (port.id === held) return 'ok'
      if (port.role === 'source') return 'idle'
      const v = assessConnect(held, port.id, bs)
      if (v.ok) return 'ok'
      return PORTS[held].connector === port.connector ? 'warn' : 'bad'
    }
    return port.role === 'source' && !connected ? 'source' : 'idle'
  }, [held, port, bs, connected])

  const spec = CONNECTORS[port.connector]
  const active = tone !== 'idle' || hovered
  const showLabel = hovered || (held && port.role === 'dest' && tone !== 'bad') || (showLabels && !held && tone === 'source')

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setHoveredPort(port.id)
  }
  const onOut = () => {
    if (useStore.getState().hoveredPort === port.id) setHoveredPort(null)
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    pickPort(port.id)
  }

  return (
    <group ref={anchor} position={port.position} rotation={port.rotation}>
      <PortHousing port={port} />
      {(connected || held === port.id) && <Plug port={port} />}
      <mesh position={[0, 0, plugTopZ(port) / 2]} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <boxGeometry args={[spec.plug[0] * 1.6 + 0.006, spec.plug[1] * 1.8 + 0.006, plugTopZ(port) + 0.008]} />
        <meshBasicMaterial color={TONE_COLOR[tone]} transparent opacity={active ? (hovered ? 0.5 : 0.28) : 0} depthWrite={false} />
      </mesh>
      {showLabel && (
        <Label position={[0, 0, plugTopZ(port) + 0.012]} tone={tone === 'ok' ? 'ok' : tone === 'warn' ? 'warn' : tone === 'bad' ? 'bad' : 'info'}>
          {port.label}
        </Label>
      )}
    </group>
  )
}
