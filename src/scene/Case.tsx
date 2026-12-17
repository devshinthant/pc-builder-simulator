import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { DoubleSide, type PointLight, type Shape } from 'three'
import { CASE, MB, STANDOFFS } from '../data/dimensions'
import { Fan } from './Fan'
import { HostChildren } from './Hierarchy'
import { Box, CylZ, Face, Shaped, type MatProps } from './materials'
import { useFansOn, useRgbOn } from './power'
import { cachedGeo, extrude, roundedRect } from './shapes'
import { label, perforation, tiled, ventSlots } from './textures'

/** Powder-coated steel. */
const STEEL: MatProps = { color: '#2a2c31', metalness: 0.4, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.7 }
const RUBBER: MatProps = { color: '#0c0c0d', roughness: 0.9 }
const { length: L, height: H, width: W, wall: T, shroudHeight: SH } = CASE

/** A rubber-lined cable pass-through cut into the tray. */
function Grommet({ size, position }: { size: [number, number]; position: [number, number, number] }) {
  const geo = cachedGeo(`grommet:${size}`, () => extrude(roundedRect(size[0], size[1], Math.min(...size) / 2 - 0.0005) as Shape, 0.0025, 0.0006))
  return <Shaped geometry={geo} position={position} {...RUBBER} />
}

/** Soft interior glow that follows the RGB colour cycle once the system has booted. */
function InteriorGlow({ on }: { on: boolean }) {
  const ref = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    const l = ref.current
    if (!l) return
    l.intensity = on ? 0.35 : 0
    if (on) l.color.setHSL((clock.elapsedTime * 0.12) % 1, 0.9, 0.55)
  })
  return <pointLight ref={ref} position={[0, H * 0.55, 0]} distance={0.6} decay={2} intensity={0} />
}

/** Neutral interior fill, like a case LED strip under the roof, so the build stays readable in the shade of the roof. */
function InteriorFill() {
  return <pointLight position={[0.02, H - 0.05, W * 0.45]} color="#f4f1ea" intensity={0.3} distance={0.7} decay={2} />
}

/** Open mid-tower ATX case. Front faces -x, side panel removed on +z. */
export function Case() {
  const fans = useFansOn()
  const rgb = useRgbOn()
  const tray = MB.trayPosition
  const frontX = -L / 2 + T
  return (
    <group position={CASE.position}>
      {/* Floor and roof; the roof carries a magnetic mesh dust filter */}
      <Box size={[L, T, W]} position={[0, T / 2, 0]} {...STEEL} />
      <Box size={[L, T, W]} position={[0, H - T / 2, 0]} {...STEEL} />
      <Face size={[L * 0.78, W * 0.8]} position={[0.02, H + 0.0002, 0]} rotation={[-Math.PI / 2, 0, 0]} color="#3a3b40" map={tiled(perforation(), 70, 36)} metalness={0.6} roughness={0.45} />

      {/* Motherboard tray (back wall) with cable grommets beside and above the board */}
      <Box size={[L, H, T]} position={[0, H / 2, -W / 2 + T / 2]} {...STEEL} color="#202125" />
      <Grommet size={[0.018, 0.17]} position={[tray[0] - MB.width / 2 - 0.016, tray[1] + 0.01, -W / 2 + T + 0.0012]} />
      <Grommet size={[0.1, 0.012]} position={[tray[0] - 0.02, tray[1] + MB.height / 2 + 0.011, -W / 2 + T + 0.0012]} />

      {/* Front: steel frame around a perforated mesh sheet; the intake fans show through it */}
      <Box size={[T * 2, T * 2, W]} position={[frontX, T, 0]} {...STEEL} />
      <Box size={[T * 2, T * 2, W]} position={[frontX, H - T, 0]} {...STEEL} />
      <Box size={[T * 2, H, T * 2]} position={[frontX, H / 2, W / 2 - T]} {...STEEL} />
      <Box size={[T * 2, H, T * 2]} position={[frontX, H / 2, -W / 2 + T]} {...STEEL} />
      <Face size={[W - T * 4, H - T * 4]} position={[frontX, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} color="#2a2b2f" alphaMap={tiled(perforation(), 46, 55)} alphaTest={0.5} side={DoubleSide} metalness={0.6} roughness={0.45} />

      {/* Rear panel: I/O shield opening and vented expansion-slot covers */}
      <Box size={[T, H, W]} position={[L / 2 - T / 2, H / 2, 0]} {...STEEL} />
      <Box size={[0.0012, 0.092, 0.03]} position={[L / 2 - T - 0.0006, tray[1] + 0.1, tray[2] + 0.017]} radius={0.0004} color="#9ca3af" metalness={0.9} roughness={0.35} />
      {Array.from({ length: 7 }, (_, i) => (
        <group key={i} position={[L / 2 - T - 0.0006, tray[1] - 0.012 - i * 0.0203, -0.03]}>
          <Box size={[0.0012, 0.0175, 0.11]} radius={0.0004} color="#26272b" metalness={0.6} roughness={0.45} />
          <Face size={[0.09, 0.012]} position={[-0.00062, 0, 0]} rotation={[0, -Math.PI / 2, 0]} color="#26272b" map={tiled(ventSlots(), 12, 1)} metalness={0.6} roughness={0.45} />
        </group>
      ))}

      {/* Feet */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * (L / 2 - 0.045), -0.006, sz * (W / 2 - 0.03)]}>
            <Box size={[0.05, 0.008, 0.03]} position={[0, 0.002, 0]} radius={0.003} {...STEEL} />
            <Box size={[0.044, 0.004, 0.024]} position={[0, -0.004, 0]} radius={0.0015} {...RUBBER} />
          </group>
        )),
      )}

      {/* Front I/O on the roof: power button, USB-A pair, USB-C */}
      <group position={[-L / 2 + 0.03, H, 0.02]}>
        <mesh position={[0, 0.0015, 0.055]} castShadow>
          <cylinderGeometry args={[0.0065, 0.0065, 0.003, 32]} />
          <meshStandardMaterial color="#2a2b2f" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.0031, 0.055]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.0047, 0.0055, 32]} />
          <meshStandardMaterial color="#111" emissive="#38bdf8" emissiveIntensity={fans ? 2.5 : 0} />
        </mesh>
        {[0.033, 0.018].map((z) => (
          <Box key={z} size={[0.0062, 0.0006, 0.0135]} position={[0, 0.0003, z]} radius={0} color="#0b0b0c" roughness={0.6} />
        ))}
        <Box size={[0.0035, 0.0006, 0.009]} position={[0, 0.0003, 0.004]} radius={0} color="#0b0b0c" roughness={0.6} />
      </group>

      {/* Standoffs: brass spacers that keep the board off the steel tray */}
      {STANDOFFS.map(([x, y], i) => (
        <CylZ key={i} radius={0.0028} length={0.008} position={[tray[0] + x, tray[1] + y, tray[2] - 0.004]} color="#c8a04a" metalness={1} roughness={0.3} segments={6} />
      ))}

      {/* PSU shroud: vented top plate with a cable cut-out, tinted acrylic side so the PSU stays visible */}
      <Box size={[0.165, T / 2, W - T]} position={[-L / 2 + 0.0825, SH, T / 2]} {...STEEL} />
      <Box size={[0.225, T / 2, W - T]} position={[0.1125, SH, T / 2]} {...STEEL} />
      <Face size={[0.18, 0.12]} position={[0.12, SH + T / 4 + 0.0002, T / 2]} rotation={[-Math.PI / 2, 0, 0]} color="#1d1e21" map={tiled(ventSlots(), 3, 14)} metalness={0.4} roughness={0.55} />
      <Box size={[L - T * 2, SH, 0.003]} position={[0, SH / 2, W / 2 - 0.0015]} radius={0.001} color="#9aa4b2" metalness={0.1} roughness={0.08} opacity={0.16} />
      <Face
        size={[0.09, 0.022]}
        position={[-0.15, SH * 0.55, W / 2 + 0.0002]}
        color="#ffffff"
        opacity={0.9}
        roughness={0.4}
        map={label({ w: 512, h: 128, bg: '#16171a', lines: [{ text: 'PBL  AIRFLOW', size: 54, y: 66, weight: 900, color: '#e4e4e7' }] })}
      />

      {/* Intake + exhaust fans */}
      {[0.22, 0.35].map((y) => (
        <Fan key={y} size={0.12} spinning={fans} rgb={rgb} position={[-L / 2 + 0.026, y, 0]} rotation={[0, Math.PI / 2, 0]} />
      ))}
      <Fan size={0.12} spinning={fans} rgb={rgb} position={[L / 2 - 0.024, 0.37, 0.03]} rotation={[0, Math.PI / 2, 0]} />

      {/* Front-panel lead bundle running from the front I/O */}
      <Box size={[0.03, 0.002, 0.004]} position={[-0.205, 0.118, -0.06]} color="#a855f7" />

      <InteriorFill />
      <InteriorGlow on={rgb} />
      <HostChildren host="case" />
    </group>
  )
}
