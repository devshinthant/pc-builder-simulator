/**
 * Socket hardware that lives on the host (slot plastic, CPU socket frame) plus
 * its procedural mechanism animation. `open` = ready to receive / part seating,
 * `locked` = part fully home.
 */
import { animated, useSpring } from '@react-spring/three'
import { DIMM_LENGTH, M2, PCIE } from '../../data/dimensions'
import type { SocketDef } from '../../types/schema'
import { Box, CylZ, Face, Mat } from '../materials'
import { pinField } from '../textures'

interface FixtureProps {
  socket: SocketDef
  open: boolean
  occupied: boolean
  locked: boolean
}

const STEEL = { color: '#a1a1aa', metalness: 0.9, roughness: 0.3 }
const SNAPPY = { tension: 320, friction: 18 }

export function Fixture({ socket, open, occupied, locked }: FixtureProps) {
  switch (socket.mechanism) {
    case 'cpu-retention':
      return <CpuSocket open={open} />
    case 'dimm-latch':
      return <DimmSlot open={open} highlight={!!socket.recommended} />
    case 'pcie-latch':
      return <PcieSlot open={open} />
    case 'm2-screw':
      return <M2Slot occupied={occupied} locked={locked} />
    case 'none':
      return null
  }
}

/** Lever lifts first, then the load plate swings open; closing runs in reverse. */
function CpuSocket({ open }: { open: boolean }) {
  const { plate } = useSpring({ plate: open ? -1.9 : 0, delay: open ? 220 : 0, config: SNAPPY })
  const { lever } = useSpring({ lever: open ? 1.2 : 0, delay: open ? 0 : 380, config: SNAPPY })
  return (
    <group>
      <Box size={[0.046, 0.052, 0.0035]} position={[0, 0, 0.00175]} color="#2e2e33" roughness={0.5} />
      <Box size={[0.036, 0.043, 0.0003]} position={[0, 0, 0.0036]} radius={0} color="#2a2622" roughness={0.6} />
      <Face size={[0.036, 0.043]} position={[0, 0, 0.00376]} color="#ffffff" map={pinField()} metalness={0.7} roughness={0.35} />
      <mesh position={[-0.021, -0.0245, 0.0037]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0016, 0.0016, 0.0002, 3]} />
        <Mat color="#e4e4e7" />
      </mesh>
      {/* Load plate, hinged on the -x edge */}
      <animated.group position={[-0.025, 0, 0.0055]} rotation-y={plate}>
        <Box size={[0.05, 0.005, 0.0008]} position={[0.025, 0.0235, 0]} {...STEEL} />
        <Box size={[0.05, 0.005, 0.0008]} position={[0.025, -0.0235, 0]} {...STEEL} />
        <Box size={[0.005, 0.052, 0.0008]} position={[0.0025, 0, 0]} {...STEEL} />
        <Box size={[0.005, 0.052, 0.0008]} position={[0.0475, 0, 0]} {...STEEL} />
      </animated.group>
      {/* Retention lever, pivoting at its lower end */}
      <animated.group position={[0.03, -0.028, 0.0035]} rotation-x={lever}>
        <mesh position={[0, 0.029, 0]}>
          <cylinderGeometry args={[0.0011, 0.0011, 0.058, 8]} />
          <Mat {...STEEL} />
        </mesh>
        <Box size={[0.006, 0.0025, 0.0025]} position={[0.002, 0.058, 0]} {...STEEL} />
      </animated.group>
    </group>
  )
}

/** Latches at both ends swing outward when open and snap shut on seating. */
function DimmSlot({ open, highlight }: { open: boolean; highlight: boolean }) {
  const { a } = useSpring({ a: open ? 0.6 : 0, config: SNAPPY })
  const half = DIMM_LENGTH / 2
  return (
    <group>
      <Box size={[0.006, DIMM_LENGTH, 0.008]} position={[0, 0, 0.004]} color={highlight ? '#3f3f46' : '#111114'} />
      <animated.group position={[0, half + 0.002, 0.002]} rotation-x={a.to((v) => -v)}>
        <Box size={[0.0065, 0.004, 0.012]} position={[0, 0, 0.006]} color="#d4d4d8" />
      </animated.group>
      <animated.group position={[0, -half - 0.002, 0.002]} rotation-x={a}>
        <Box size={[0.0065, 0.004, 0.012]} position={[0, 0, 0.006]} color="#d4d4d8" />
      </animated.group>
    </group>
  )
}

function PcieSlot({ open }: { open: boolean }) {
  const { a } = useSpring({ a: open ? -0.6 : 0, config: SNAPPY })
  return (
    <group>
      <Box size={[PCIE.length + 0.002, 0.0075, 0.009]} position={[0, 0, 0.0045]} {...STEEL} />
      <Box size={[PCIE.length, 0.0065, 0.011]} position={[0, 0, 0.0055]} color="#18181b" />
      <animated.group position={[-PCIE.length / 2 - 0.003, 0, 0.002]} rotation-y={a}>
        <Box size={[0.004, 0.0075, 0.011]} position={[0, 0, 0.0055]} color="#d4d4d8" />
      </animated.group>
    </group>
  )
}

/** Screw spins down onto the standoff once the drive is pressed flat. */
function M2Slot({ occupied, locked }: { occupied: boolean; locked: boolean }) {
  const { z, spin } = useSpring({ z: locked ? 0.0042 : 0.014, spin: locked ? Math.PI * 6 : 0, config: { tension: 120, friction: 20 } })
  const standX = M2.length / 2 - 0.001
  return (
    <group>
      <Box size={[0.004, 0.022, 0.0035]} position={[-M2.length / 2 - 0.002, 0, 0.00175]} color="#111114" />
      <CylZ radius={0.0022} length={0.0025} position={[standX, 0, 0.00125]} color="#b8860b" metalness={0.8} roughness={0.35} />
      <animated.group visible={occupied} position-x={standX} position-z={z} rotation-z={spin}>
        <CylZ radius={0.0028} length={0.001} {...STEEL} />
        <Box size={[0.004, 0.0006, 0.0003]} position={[0, 0, 0.0006]} color="#52525b" />
      </animated.group>
    </group>
  )
}
