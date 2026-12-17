import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, Shape, type Group } from 'three'
import type { Vec3 } from '../types/schema'
import { Box, CylZ, Mat, RgbMat, Shaped } from './materials'
import { cachedGeo, circle, extrude, roundedRect } from './shapes'
import { label } from './textures'

const BLADES = 9

/** Frame: rounded square with a circular throat and four screw holes. */
function frameGeo(size: number) {
  return cachedGeo(`fan-frame:${size}`, () => {
    const s = roundedRect(size, size, size * 0.07) as Shape
    s.holes.push(circle(0, 0, size * 0.47))
    const c = size * 0.41
    for (const [x, y] of [[c, c], [-c, c], [c, -c], [-c, -c]]) s.holes.push(circle(x, y, size * 0.022))
    return extrude(s, size * 0.2, size * 0.006, 48)
  })
}

/** One swept blade centred on +x: widens and curves towards the tip. */
function bladeGeo(size: number) {
  return cachedGeo(`fan-blade:${size}`, () => {
    const r0 = size * 0.15
    const r1 = size * 0.455
    const half = (Math.PI / BLADES) * 0.86
    const sweep = 0.32
    const pt = (t: number, side: number): [number, number] => {
      const r = r0 + (r1 - r0) * t
      const a = side * half * (0.55 + 0.45 * t) + sweep * t * t
      return [r * Math.cos(a), r * Math.sin(a)]
    }
    const s = new Shape()
    const steps = 14
    s.moveTo(...pt(0, -1))
    for (let i = 1; i <= steps; i++) s.lineTo(...pt(i / steps, -1))
    for (let i = steps; i >= 0; i--) s.lineTo(...pt(i / steps, 1))
    s.closePath()
    return extrude(s, size * 0.012, size * 0.003, 8)
  })
}

/**
 * A case/cooler/GPU fan in the local XY plane, blowing along +z.
 * `frame={false}` drops the square frame for fans that sit in a shroud cut-out (GPUs).
 */
export function Fan({ size, spinning, rgb = false, frame = true, position, rotation }: { size: number; spinning: boolean; rgb?: boolean; frame?: boolean; position?: Vec3; rotation?: Vec3 }) {
  const rotor = useRef<Group>(null)
  const speed = useRef(0)
  const depth = size * 0.2

  useFrame((_, dt) => {
    speed.current = MathUtils.damp(speed.current, spinning ? 30 : 0, 1.4, dt)
    if (rotor.current) rotor.current.rotation.z += speed.current * dt
  })

  const sticker = label({
    w: 256,
    h: 256,
    bg: '#111113',
    lines: [
      { text: 'PBL', size: 64, y: 112, weight: 800, color: '#e4e4e7' },
      { text: `${Math.round(size * 1000)} mm · PWM`, size: 26, y: 162, color: '#a1a1aa' },
    ],
  })

  return (
    <group position={position} rotation={rotation}>
      {frame && <Shaped geometry={frameGeo(size)} color="#1b1b1e" roughness={0.55} />}
      {/* Motor struts on the exhaust side */}
      {[0, 1, 2, 3].map((k) => {
        const a = Math.PI / 4 + (k * Math.PI) / 2
        const mid = size * 0.33
        return <Box key={k} size={[size * 0.37, size * 0.028, depth * 0.14]} position={[Math.cos(a) * mid, Math.sin(a) * mid, depth * 0.43]} rotation={[0, 0, a]} color="#1b1b1e" roughness={0.55} />
      })}
      <CylZ radius={size * 0.15} length={depth * 0.14} position={[0, 0, depth * 0.43]} color="#1b1b1e" roughness={0.55} />
      <group ref={rotor}>
        <CylZ radius={size * 0.148} length={depth * 0.62} position={[0, 0, -depth * 0.06]} color="#222226" roughness={0.4} segments={32} />
        <mesh position={[0, 0, -depth * 0.375]} rotation={[Math.PI, 0, 0]}>
          <circleGeometry args={[size * 0.13, 32]} />
          <Mat color="#ffffff" map={sticker} roughness={0.5} />
        </mesh>
        {Array.from({ length: BLADES }, (_, i) => (
          <group key={i} rotation={[0, 0, (i / BLADES) * Math.PI * 2]}>
            <Shaped geometry={bladeGeo(size)} position={[0, 0, -depth * 0.05]} rotation={[0.3, 0, 0]} color="#1f1f23" roughness={0.42} />
          </group>
        ))}
      </group>
      {/* Light ring (frosted diffuser) set into the throat on the exhaust face */}
      {frame && (
        <mesh position={[0, 0, depth * 0.47]}>
          <torusGeometry args={[size * 0.466, size * 0.01, 10, 72]} />
          <RgbMat on={rgb} />
        </mesh>
      )}
    </group>
  )
}
