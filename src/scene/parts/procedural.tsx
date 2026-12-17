/**
 * Procedural models for each part. Each model's origin is its mating point
 * with the socket (same convention a drop-in .glb must follow).
 *
 * Board-mounted parts use board space: x = width (rear I/O at +x), y = height, z = up off the PCB.
 */
import { useFrame } from '@react-three/fiber'
import { useRef, type ComponentType } from 'react'
import { Shape, type MeshStandardMaterial } from 'three'
import { CPU_SEAT_Z, CPU_SOCKET, MB, MB_TOP } from '../../data/dimensions'
import { useStore } from '../../store'
import type { PostCode, ProceduralModelKey, Vec3 } from '../../types/schema'
import { Fan } from '../Fan'
import { Box, CylZ, Face, Mat, RgbMat, Shaped, useMatMode, type MatProps } from '../materials'
import { useFansOn, useRgbOn } from '../power'
import { alongX, alongY, bentPipe, boxGeo, cachedGeo, circle, extrude, poly, roundedRect } from '../shapes'
import { brushed, chip, goldFingers, label, pcbMaps, perforation, smallPcb, tiled, ventSlots } from '../textures'

// ---------------------------------------------------------------------------
// Shared finishes

const GOLD: MatProps = { color: '#d9b04a', metalness: 1, roughness: 0.28 }
const COPPER: MatProps = { color: '#c87f4f', metalness: 1, roughness: 0.24 }
const NICKEL: MatProps = { color: '#c9ccd1', metalness: 1, roughness: 0.22 }
const PLASTIC: MatProps = { color: '#151517', roughness: 0.55 }
const brushedMetal = (color: string, roughness = 0.38): MatProps => ({ color, metalness: 0.9, roughness, roughnessMap: brushed(), bumpMap: brushed(), bumpScale: 0.00003 })
const anodized = (color = '#34373c') => brushedMetal(color, 0.42)

/** A packaged IC: body plus a laser-etched top. */
function Chip({ size, position, mark, sub }: { size: Vec3; position: Vec3; mark: string; sub?: string }) {
  return (
    <group position={position}>
      <Box size={size} position={[0, 0, size[2] / 2]} color="#141414" roughness={0.6} />
      <Face size={[size[0] * 0.94, size[1] * 0.94]} position={[0, 0, size[2] + 0.00002]} color="#ffffff" map={chip(mark, sub)} roughness={0.6} />
    </group>
  )
}

/** Solid-polymer capacitor standing on the board. */
function Cap({ position, r = 0.0024, h = 0.006, color = '#2b2b30' }: { position: [number, number]; r?: number; h?: number; color?: string }) {
  return (
    <group position={[position[0], position[1], MB_TOP]}>
      <CylZ radius={r} length={h} position={[0, 0, h / 2]} color={color} metalness={0.6} roughness={0.35} />
      <CylZ radius={r * 0.92} length={0.0002} position={[0, 0, h + 0.0001]} {...NICKEL} />
    </group>
  )
}

/** Finned aluminium block: base plus plates. `axis` = direction the fins repeat along. */
function Heatsink({ size, position, axis, fins }: { size: Vec3; position: Vec3; axis: 'x' | 'y'; fins: number }) {
  const [sx, sy, sz] = size
  const base = sz * 0.45
  const finH = sz - base
  const span = axis === 'x' ? sx : sy
  const pitch = span / fins
  const t = pitch * 0.45
  return (
    <group position={position}>
      <Box size={[sx, sy, base]} position={[0, 0, base / 2]} {...anodized()} />
      {Array.from({ length: fins }, (_, i) => {
        const o = -span / 2 + pitch * (i + 0.5)
        return <Box key={i} size={axis === 'x' ? [t, sy, finH] : [sx, t, finH]} position={axis === 'x' ? [o, 0, base + finH / 2] : [0, o, base + finH / 2]} {...anodized()} />
      })}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Motherboard

function Motherboard() {
  const { map, bump } = pcbMaps()
  const z = MB_TOP
  return (
    <group>
      <Box size={[MB.width, MB.height, MB.thickness]} position={[0, 0, MB.thickness / 2]} radius={0.0006} color="#0d100e" roughness={0.6} />
      <Face size={[MB.width, MB.height]} position={[0, 0, z + 0.00003]} color="#ffffff" map={map} bumpMap={bump} bumpScale={0.00004} metalness={0.1} roughness={0.6} clearcoat={0.55} clearcoatRoughness={0.38} />

      {/* VRM: heatsinks on two sides of the socket, chokes and caps along their inner edges */}
      <Heatsink size={[0.014, 0.07, 0.018]} position={[CPU_SOCKET.x - 0.04, CPU_SOCKET.y, z]} axis="y" fins={10} />
      <Heatsink size={[0.07, 0.014, 0.018]} position={[CPU_SOCKET.x + 0.005, CPU_SOCKET.y + 0.05, z]} axis="x" fins={10} />
      <Box size={[0.0145, 0.022, 0.003]} position={[CPU_SOCKET.x - 0.04, CPU_SOCKET.y - 0.024, z + 0.0195]} color="#1a1b1e" metalness={0.5} roughness={0.35} />
      {Array.from({ length: 6 }, (_, i) => (
        <Box key={`cl${i}`} size={[0.0052, 0.0052, 0.0042]} position={[-0.0125, 0.04 + i * 0.0085, z + 0.0021]} color="#55575c" metalness={0.5} roughness={0.5} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <Box key={`ct${i}`} size={[0.0052, 0.0052, 0.0042]} position={[-0.004 + i * 0.0085, 0.1035, z + 0.0021]} color="#55575c" metalness={0.5} roughness={0.5} />
      ))}
      {[0.035, 0.042, 0.049, 0.056].map((x) => (
        <Cap key={x} position={[x, 0.138]} />
      ))}

      <RearIo />

      {/* Chipset heatsink with a brushed, printed cover */}
      <group position={[0.07, -0.085, z]}>
        <Shaped geometry={cachedGeo('chipset', () => extrude(poly([[-0.021, -0.015], [-0.015, -0.021], [0.021, -0.021], [0.021, 0.015], [0.015, 0.021], [-0.021, 0.021]]), 0.008, 0.0006))} position={[0, 0, 0.004]} {...anodized('#2c2e33')} />
        <Face
          size={[0.03, 0.03]}
          position={[0, 0, 0.0081]}
          color="#ffffff"
          metalness={0.8}
          roughness={0.4}
          map={label({ w: 256, h: 256, bg: '#2c2e33', lines: [{ text: 'PBL', size: 78, y: 112, weight: 900, color: '#d4d4d8' }, { text: 'X1 SERIES', size: 24, y: 168, color: '#9ca3af' }], accent: { color: '#ef4444', x: 40, y: 196, w: 176, h: 6 } })}
        />
      </group>

      {/* Secondary PCIe x4 slot (decorative) */}
      <Box size={[0.04, 0.0065, 0.011]} position={[0.03, -0.12, z + 0.0055]} color="#18181b" roughness={0.5} />
      <Box size={[0.037, 0.0016, 0.0005]} position={[0.03, -0.12, z + 0.011]} radius={0} color="#050505" roughness={0.9} />

      {/* SATA ports along the front edge */}
      {[-0.074, -0.088].map((y) => (
        <group key={y} position={[-0.1165, y, z]}>
          <Box size={[0.009, 0.012, 0.0125]} position={[0, 0, 0.00625]} {...PLASTIC} />
          {[0.0035, 0.0095].map((sz) => (
            <Box key={sz} size={[0.0004, 0.009, 0.0022]} position={[-0.0046, 0, sz]} radius={0} color="#050505" roughness={0.9} />
          ))}
        </group>
      ))}

      {/* Audio section: shielded codec and gold audio caps */}
      <Box size={[0.011, 0.011, 0.0016]} position={[0.108, -0.124, z + 0.0008]} {...NICKEL} roughness={0.35} />
      {([[0.098, -0.1], [0.108, -0.1], [0.118, -0.1], [0.099, -0.112], [0.099, -0.136]] as [number, number][]).map((p, i) => (
        <Cap key={i} position={p} r={0.0026} h={0.0065} color="#c9a447" />
      ))}

      {/* CMOS battery, BIOS flash, Super I/O, LAN controller */}
      <group position={[-0.03, -0.11, z]}>
        <CylZ radius={0.0105} length={0.0012} position={[0, 0, 0.0006]} color="#111" />
        <CylZ radius={0.01} length={0.0032} position={[0, 0, 0.0028]} {...NICKEL} roughness={0.3} segments={40} />
        <mesh position={[0, 0, 0.00442]}>
          <circleGeometry args={[0.0085, 40]} />
          <Mat color="#ffffff" metalness={0.9} roughness={0.3} map={label({ w: 128, h: 128, bg: '#c9ccd1', lines: [{ text: 'CR2032', size: 22, y: 56, color: '#6b7280', weight: 700 }, { text: '3V', size: 18, y: 82, color: '#6b7280' }] })} />
        </mesh>
      </group>
      <Chip size={[0.006, 0.005, 0.0012]} position={[-0.06, -0.13, z]} mark="25Q256" />
      <Chip size={[0.011, 0.011, 0.0013]} position={[-0.08, -0.03, z]} mark="IT8689" sub="E-DXA" />
      <Chip size={[0.008, 0.008, 0.0012]} position={[0.1, 0.03, z]} mark="RTL8125" sub="BG" />

      {/* CPU fan header */}
      <Box size={[0.0095, 0.0032, 0.0055]} position={[0.068, 0.097, z + 0.00275]} color="#e7e5e4" roughness={0.6} />

      <DebugLeds />
    </group>
  )
}

/** Rear I/O cover: angular shroud with a brushed cap, light strip and the port stack on the edge. */
function RearIo() {
  const z = MB_TOP
  const shroud = cachedGeo('io-shroud', () => extrude(poly([[-0.015, 0.045], [0.015, 0.045], [0.015, -0.045], [-0.003, -0.045], [-0.015, -0.031]]), 0.026, 0.0008))
  const rgb = useRgbOn()
  return (
    <group position={[0.106, 0.1, z]}>
      <Shaped geometry={shroud} position={[0, 0, 0.013]} color="#1c1d21" metalness={0.45} roughness={0.42} clearcoat={0.3} />
      <Face
        size={[0.022, 0.07]}
        position={[0.002, 0.006, 0.0261]}
        color="#ffffff"
        metalness={0.85}
        roughness={0.35}
        roughnessMap={brushed()}
        map={label({ w: 160, h: 512, bg: '#3a3d43', lines: [], accent: { color: '#ef4444', x: 18, y: 60, w: 6, h: 390 } })}
      />
      <mesh position={[-0.0166, 0.006, 0.016]} geometry={boxGeo([0.0012, 0.07, 0.012])}>
        <RgbMat on={rgb} phase={0.6} />
      </mesh>
      {/* Port stack on the rear edge */}
      {[0.035, 0.018, 0.001, -0.016].map((y, i) => (
        <group key={y} position={[0.0175, y, 0]}>
          <Box size={[0.006, 0.0145, 0.016]} position={[0, 0, 0.008]} {...NICKEL} roughness={0.35} />
          {[0.0045, 0.0115].map((pz) => (
            <Box key={pz} size={[0.0004, 0.0118, 0.0042]} position={[0.003, 0, pz]} radius={0} color={i === 0 ? '#ef4444' : i === 1 ? '#2563eb' : '#0a0a0a'} roughness={0.6} />
          ))}
        </group>
      ))}
      {['#22c55e', '#ec4899', '#3b82f6'].map((c, i) => (
        <group key={c} position={[0.0175, -0.034, 0.005 + i * 0.0075]}>
          <Box size={[0.006, 0.008, 0.007]} {...PLASTIC} />
          <mesh position={[0.0031, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.0018, 0.0006, 8, 20]} />
            <Mat color={c} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

const LED_CODES: PostCode[] = ['CPU', 'DRAM', 'VGA', 'BOOT']
const LED_COLORS = ['#ef4444', '#f59e0b', '#f8fafc', '#22c55e']

/** EZ-debug LEDs: cycle during POST, then the failing stage stays lit. */
function DebugLeds() {
  const mode = useMatMode()
  const mats = useRef<(MeshStandardMaterial | null)[]>([])
  const power = useStore((s) => s.power)

  useFrame(({ clock }) => {
    const r = power.result
    const halted = r?.haltedAt && r.haltedAt !== 'PWR' ? LED_CODES.indexOf(r.haltedAt) : -1
    const last = halted >= 0 ? halted : LED_CODES.length - 1
    mats.current.forEach((m, i) => {
      if (!m) return
      let lit = false
      if (r?.powered && power.status === 'booting') lit = i === Math.floor(clock.elapsedTime * 4) % (last + 1)
      if (r?.powered && power.status === 'done') lit = i === halted
      m.emissiveIntensity = lit ? 4 : 0
    })
  })

  if (mode === 'ghost') return null
  return (
    <group position={[-0.092, 0.105, MB_TOP + 0.0008]}>
      {LED_CODES.map((code, i) => (
        <mesh key={code} position={[0, -i * 0.008, 0]} geometry={boxGeo([0.004, 0.0025, 0.0016])}>
          <meshStandardMaterial ref={(m) => void (mats.current[i] = m)} color="#e8e8e8" roughness={0.3} transparent opacity={0.9} emissive={LED_COLORS[i]} emissiveIntensity={0} />
        </mesh>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// CPU

function Cpu() {
  const etch = label({
    w: 512,
    h: 512,
    bg: '#cfd2d6',
    lines: [
      { text: 'PBL', size: 72, y: 120, weight: 800, color: '#8b8f96' },
      { text: 'CORE X7-14700', size: 40, y: 210, weight: 700, color: '#7d8188', mono: true },
      { text: 'SRN4X  3.40GHZ', size: 34, y: 270, color: '#868a91', mono: true },
      { text: 'L4C1700 · X412B907', size: 28, y: 330, color: '#8d9198', mono: true },
    ],
  })
  return (
    <group position={[0, 0, CPU_SEAT_Z]}>
      <Box size={[0.0375, 0.045, 0.0015]} position={[0, 0, 0.00075]} radius={0.0003} color="#ffffff" map={smallPcb('#285a3b', 3)} roughness={0.5} />
      {/* SMD capacitors on the substrate edge */}
      {Array.from({ length: 7 }, (_, i) => [-0.0172, 0.0172].map((x) => <Box key={`${i}${x}`} size={[0.0011, 0.0018, 0.0005]} position={[x, -0.0135 + i * 0.0045, 0.00175]} radius={0} color={i % 2 ? '#7a6a4a' : '#3a3a38'} roughness={0.5} />))}
      {/* Integrated heat spreader: nickel base flange plus raised top */}
      <Box size={[0.032, 0.0365, 0.0008]} position={[0, 0, 0.0015 + 0.0004]} radius={0.0003} {...NICKEL} roughness={0.3} />
      <Box size={[0.029, 0.031, 0.0017]} position={[0, 0, 0.0023 + 0.00085]} radius={0.0006} {...NICKEL} roughness={0.26} />
      <Face size={[0.0265, 0.0285]} position={[0, 0, 0.00402]} color="#ffffff" map={etch} metalness={0.95} roughness={0.28} />
      {/* Pin-1 triangle: must match the socket's mark */}
      <mesh position={[-0.0165, -0.0195, 0.0016]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0018, 0.0018, 0.0002, 3]} />
        <Mat {...GOLD} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Tower cooler

const PIPE_X = [-0.0135, -0.0045, 0.0045, 0.0135]
const PIPE_TOP = 0.1565

/** Stamped fin: notched intake edge and chamfered corners. */
function finGeo() {
  return cachedGeo('cooler-fin', () => {
    const pts: [number, number][] = [[0.025, -0.057], [0.025, 0.057], [0.022, 0.06], [-0.022, 0.06]]
    const teeth = 10
    for (let i = 0; i <= teeth * 2; i++) pts.push([i % 2 ? -0.025 : -0.0215, 0.06 - (0.12 * i) / (teeth * 2)])
    pts.push([-0.022, -0.06], [0.022, -0.06])
    return extrude(poly(pts), 0.0005, 0, 1)
  })
}

function Cooler() {
  const fans = useFansOn()
  const rgb = useRgbOn()
  return (
    <group>
      {/* Copper contact plate and aluminium block the pipes pass through */}
      <Box size={[0.036, 0.038, 0.002]} position={[0, 0, 0.001]} radius={0.0004} {...COPPER} />
      <Box size={[0.038, 0.04, 0.0065]} position={[0, 0, 0.00525]} {...brushedMetal('#c3c7cd')} />
      {/* Mounting bar with spring screws */}
      <Box size={[0.075, 0.012, 0.0035]} position={[0, 0, 0.0103]} color="#2a2b2f" metalness={0.7} roughness={0.35} />
      {[-0.034, 0.034].map((x) => (
        <group key={x} position={[x, 0, 0.012]}>
          <CylZ radius={0.0028} length={0.0035} position={[0, 0, 0.00175]} {...NICKEL} segments={6} />
          <mesh position={[0, 0, -0.0025]}>
            <torusGeometry args={[0.0022, 0.0004, 6, 16]} />
            <Mat {...NICKEL} />
          </mesh>
        </group>
      ))}
      {/* U-shaped heat pipes: through the base, up both sides into the fin stack */}
      {PIPE_X.map((x, i) => {
        const yl = i % 2 ? 0.03 : 0.045
        const geo = cachedGeo(`pipe:${x}`, () =>
          bentPipe(
            [
              [x, -yl, PIPE_TOP],
              [x, -yl, 0.022],
              [x, -0.012, 0.005],
              [x, 0.012, 0.005],
              [x, yl, 0.022],
              [x, yl, PIPE_TOP],
            ],
            0.003,
            0.007,
          ),
        )
        return (
          <group key={x}>
            <Shaped geometry={geo} {...COPPER} />
            {[-yl, yl].map((y) => (
              <CylZ key={y} radius={0.0031} length={0.0016} position={[x, y, PIPE_TOP + 0.0008]} {...NICKEL} />
            ))}
          </group>
        )
      })}
      {Array.from({ length: 22 }, (_, i) => (
        <Shaped key={i} geometry={finGeo()} position={[0, 0, 0.04 + i * 0.005]} {...brushedMetal('#d3d7dc', 0.32)} />
      ))}
      {/* Top cover with printed cap */}
      <Shaped geometry={cachedGeo('cooler-cap', () => extrude(roundedRect(0.054, 0.124, 0.006) as Shape, 0.004, 0.0008))} position={[0, 0, 0.152]} color="#18181b" metalness={0.5} roughness={0.35} clearcoat={0.4} />
      <Face
        size={[0.046, 0.08]}
        position={[0, 0, 0.1541]}
        color="#ffffff"
        metalness={0.7}
        roughness={0.35}
        map={label({
          w: 256,
          h: 448,
          bg: '#1d1e22',
          lines: [
            { text: 'PBL', size: 70, y: 196, weight: 900, color: '#e4e4e7' },
            { text: 'FROST 120', size: 30, y: 250, weight: 600, color: '#a1a1aa' },
          ],
          accent: { color: '#38bdf8', x: 64, y: 290, w: 128, h: 5 },
        })}
      />
      <Fan size={0.12} spinning={fans} rgb={rgb} position={[0.038, 0, 0.095]} rotation={[0, Math.PI / 2, 0]} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// RAM

function Ram() {
  const rgb = useRgbOn()
  const spreader = cachedGeo('ram-spreader', () =>
    alongX(
      poly([[-0.067, 0.0045], [0.067, 0.0045], [0.067, 0.033], [0.058, 0.0375], [0.012, 0.0375], [0.006, 0.0345], [-0.006, 0.0345], [-0.012, 0.0375], [-0.058, 0.0375], [-0.067, 0.033]]),
      0.0011,
      0.0002,
    ),
  )
  const print = label({
    w: 1024,
    h: 192,
    bg: '#2b2d31',
    lines: [
      { text: 'PBL  VENOM', size: 72, y: 78, weight: 900, color: '#d4d4d8', x: 60, align: 'left' },
      { text: 'DDR5-6000 · 16GB · CL30', size: 34, y: 140, weight: 600, color: '#9ca3af', x: 62, align: 'left' },
    ],
    accent: { color: '#ef4444', x: 760, y: 70, w: 200, h: 8 },
  })
  const faceZ = 0.019
  return (
    <group>
      <Box size={[0.0012, 0.133, 0.031]} position={[0, 0, 0.003 + 0.0155]} radius={0.0003} color="#ffffff" map={smallPcb('#1c4a2f', 5)} roughness={0.5} />
      <Box size={[0.0013, 0.12, 0.003]} position={[0, 0, 0.0015]} radius={0} color="#ffffff" map={tiled(goldFingers('v'), 1, 72)} metalness={0.9} roughness={0.3} />
      {[-0.0019, 0.0019].map((x) => (
        <Shaped key={x} geometry={spreader} position={[x, 0, 0]} {...anodized('#2b2d31')} />
      ))}
      <Face size={[0.11, 0.0206]} position={[0.00267, 0, faceZ]} rotation={[0, Math.PI / 2, Math.PI / 2]} color="#ffffff" map={print} metalness={0.75} roughness={0.38} />
      <Face size={[0.11, 0.0206]} position={[-0.00267, 0, faceZ]} rotation={[0, -Math.PI / 2, -Math.PI / 2]} color="#ffffff" map={print} metalness={0.75} roughness={0.38} />
      <mesh position={[0, 0, 0.0395]} geometry={boxGeo([0.0046, 0.128, 0.004], 0.0012)}>
        <RgbMat on={rgb} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------
// M.2 SSD

function Ssd() {
  const pcb = cachedGeo('ssd-pcb', () => {
    const s = new Shape()
    s.moveTo(-0.04, -0.011)
    s.lineTo(0.04, -0.011)
    s.lineTo(0.04, -0.0018)
    s.absarc(0.04, 0, 0.0018, -Math.PI / 2, Math.PI / 2, true) // screw notch
    s.lineTo(0.04, 0.011)
    s.lineTo(-0.04, 0.011)
    s.lineTo(-0.04, -0.0062)
    s.lineTo(-0.0365, -0.0062) // M-key notch
    s.lineTo(-0.0365, -0.0074)
    s.lineTo(-0.04, -0.0074)
    s.closePath()
    return extrude(s, 0.0012, 0.0001)
  })
  const sticker = label({
    w: 768,
    h: 384,
    bg: '#0f0f11',
    lines: [
      { text: 'PBL  NV4', size: 80, y: 110, weight: 900, color: '#f4f4f5', x: 40, align: 'left' },
      { text: 'NVMe™ M.2 2280', size: 40, y: 190, color: '#a1a1aa', x: 42, align: 'left' },
      { text: '1 TB · PCIe 4.0 x4', size: 40, y: 245, color: '#a1a1aa', x: 42, align: 'left' },
    ],
    accent: { color: '#ef4444', x: 40, y: 290, w: 300, h: 8 },
    barcode: [470, 300, 260, 50],
    fg: '#d4d4d8',
  })
  return (
    <group position={[0, 0, 0.0025]}>
      <Shaped geometry={pcb} color="#141a20" roughness={0.5} clearcoat={0.4} />
      {[
        [0.0162, 0.0019, 24],
        [0.0026, -0.0087, 4],
      ].map(([len, y, n]) => (
        <Box key={y} size={[0.0045, len, 0.00125]} position={[-0.0377, y, 0]} radius={0} color="#ffffff" map={tiled(goldFingers('v'), 1, n)} metalness={0.9} roughness={0.3} />
      ))}
      <Chip size={[0.0115, 0.0115, 0.0011]} position={[-0.023, 0, 0.0006]} mark="PBL-E26" sub="2341 TW" />
      {/* Label sticker over the NAND packages */}
      <Box size={[0.037, 0.019, 0.0011]} position={[0.0115, 0, 0.0006 + 0.00055]} color="#0f0f11" roughness={0.6} />
      <Face size={[0.0368, 0.0188]} position={[0.0115, 0, 0.0017 + 0.00002]} color="#ffffff" map={sticker} roughness={0.55} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Graphics card

const GPU_L = 0.28
const GPU_CX = -0.04
const GPU_FANS = [-0.09, 0, 0.09]

function Gpu() {
  const fans = useFansOn()
  const rgb = useRgbOn()

  // Front plate (faces the floor of the case) with three round fan openings.
  const plate = cachedGeo('gpu-plate', () => {
    const hw = 0.135
    const s = poly([[-hw, 0.008], [hw - 0.012, 0.008], [hw, 0.02], [hw, 0.116], [-hw + 0.016, 0.116], [-hw, 0.1]])
    for (const dx of GPU_FANS) s.holes.push(circle(dx, 0.062, 0.0405))
    return alongY(s, 0.003, 0.0006)
  })
  // Fin stack: one comb outline (teeth along x) extruded across the card height.
  const finStack = cachedGeo('gpu-fins', () => {
    const pts: [number, number][] = []
    const n = 120
    const x0 = -0.13
    const pitch = 0.26 / n
    pts.push([x0, -0.002])
    for (let i = 0; i < n; i++) {
      const x = x0 + i * pitch
      pts.push([x, -0.0165], [x + pitch * 0.35, -0.0165], [x + pitch * 0.35, -0.004], [x + pitch, -0.004])
    }
    pts.push([x0 + 0.26, -0.002])
    return extrude(poly(pts), 0.1, 0, 1)
  })

  const brand = label({
    w: 1024,
    h: 128,
    bg: '#17181b',
    lines: [{ text: 'PBL  VORTEX  8G', size: 64, y: 66, weight: 900, color: '#e4e4e7', x: 40, align: 'left' }],
    accent: { color: '#ef4444', x: 620, y: 58, w: 360, h: 10 },
  })
  const back = label({
    w: 1024,
    h: 384,
    bg: '#232428',
    lines: [{ text: 'PBL', size: 120, y: 190, weight: 900, color: '#3f4147', x: 820 }],
    accent: { color: '#2e3035', x: 60, y: 60, w: 560, h: 264 },
  })

  return (
    <group>
      {/* PCB and gold fingers */}
      <Box size={[GPU_L, 0.0016, 0.105]} position={[GPU_CX, 0, 0.0035 + 0.0525]} radius={0.0004} color="#ffffff" map={smallPcb('#13241a', 9)} roughness={0.5} />
      <Box size={[0.085, 0.0018, 0.008]} position={[0, 0, 0.004]} radius={0} color="#ffffff" map={tiled(goldFingers('u'), 82, 1)} metalness={0.9} roughness={0.3} />

      {/* Backplate: brushed panel with a vented window and printed logo */}
      <Box size={[GPU_L - 0.004, 0.0014, 0.106]} position={[GPU_CX, 0.0027, 0.0575]} radius={0.0005} {...anodized('#25262a')} />
      <Face size={[GPU_L - 0.012, 0.098]} position={[GPU_CX, 0.00346, 0.0575]} rotation={[Math.PI / 2, Math.PI, 0]} color="#ffffff" map={back} metalness={0.8} roughness={0.4} roughnessMap={brushed()} />
      <Face size={[0.12, 0.05]} position={[GPU_CX + 0.04, 0.0036, 0.06]} rotation={[Math.PI / 2, Math.PI, 0]} color="#2a2b30" map={tiled(ventSlots(), 14, 3)} metalness={0.7} roughness={0.45} />

      {/* Heatsink fins behind the fans */}
      <Shaped geometry={finStack} position={[GPU_CX, 0, 0.0605]} {...brushedMetal('#b9bec5', 0.35)} />
      {/* Shroud: front plate, top edge (faces the viewer in the case), end cap */}
      <Shaped geometry={plate} position={[GPU_CX, -0.0335, 0]} color="#1b1c20" metalness={0.35} roughness={0.42} clearcoat={0.35} />
      {GPU_FANS.map((dx) => (
        <mesh key={dx} position={[GPU_CX + dx, -0.0335, 0.062]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.0405, 0.0012, 8, 64]} />
          <Mat color="#6b7280" metalness={0.9} roughness={0.3} />
        </mesh>
      ))}
      <Box size={[GPU_L - 0.01, 0.034, 0.003]} position={[GPU_CX, -0.0175, 0.1165]} color="#1b1c20" metalness={0.35} roughness={0.42} clearcoat={0.35} />
      <Face size={[0.14, 0.0175]} position={[0.005, -0.017, 0.11802]} color="#ffffff" map={brand} metalness={0.5} roughness={0.4} />
      <mesh position={[GPU_CX + 0.035, -0.0305, 0.1183]} geometry={boxGeo([0.19, 0.003, 0.0008], 0.0003)}>
        <RgbMat on={rgb} phase={0.3} />
      </mesh>
      <Box size={[0.003, 0.034, 0.11]} position={[GPU_CX - GPU_L / 2 + 0.0035, -0.0175, 0.062]} color="#1b1c20" metalness={0.35} roughness={0.42} />
      {GPU_FANS.map((dx) => (
        <Fan key={dx} size={0.082} frame={false} spinning={fans} position={[GPU_CX + dx, -0.0245, 0.062]} rotation={[-Math.PI / 2, 0, 0]} />
      ))}

      {/* I/O bracket with display outputs; screws into the case's expansion slots */}
      <group position={[GPU_CX + GPU_L / 2 + 0.00075, -0.016, 0.058]}>
        <Box size={[0.0015, 0.042, 0.122]} radius={0.0004} color="#d4d4d8" metalness={1} roughness={0.32} />
        <Box size={[0.011, 0.042, 0.0015]} position={[-0.0048, 0, 0.0608]} radius={0.0004} color="#d4d4d8" metalness={1} roughness={0.32} />
        {[-0.036, -0.018, 0, 0.02].map((pz, i) => (
          <Box key={pz} size={[0.0012, i === 3 ? 0.0055 : 0.0045, i === 3 ? 0.0145 : 0.0125]} position={[0.0012, 0.004, pz]} radius={0.0003} color="#0a0a0b" roughness={0.6} />
        ))}
        <Face size={[0.04, 0.014]} position={[0.00078, -0.012, 0.02]} rotation={[0, Math.PI / 2, 0]} color="#d4d4d8" map={tiled(perforation(), 9, 2.2)} metalness={1} roughness={0.35} />
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Power supply

function Psu() {
  const side = label({
    w: 1024,
    h: 600,
    bg: '#111113',
    lines: [
      { text: 'PBL', size: 120, y: 160, weight: 900, color: '#f4f4f5', x: 70, align: 'left' },
      { text: 'CORE 850', size: 96, y: 270, weight: 800, color: '#f4f4f5', x: 70, align: 'left' },
      { text: '850 W  ·  ATX 3.0  ·  FULLY MODULAR', size: 34, y: 370, color: '#a1a1aa', x: 72, align: 'left' },
      { text: 'GOLD EFFICIENCY', size: 34, y: 520, weight: 800, color: '#111113', x: 830 },
    ],
    accent: { color: '#d9b04a', x: 660, y: 480, w: 340, h: 80 },
  })
  // Modular panel legend, drawn in panel space: x = world z, y = world y - 0.043.
  const PX = 8000
  const panel = label({
    w: Math.round(0.124 * PX),
    h: Math.round(0.074 * PX),
    bg: '#1c1c1f',
    lines: [
      { text: 'MB 24-PIN', size: 26, y: (0.037 - 0.006) * PX, x: (0.062 + 0.025) * PX, color: '#d4d4d8', weight: 700 },
      { text: 'CPU', size: 26, y: (0.037 - 0.004) * PX, x: (0.062 - 0.035) * PX, color: '#d4d4d8', weight: 700 },
      { text: 'PCIe', size: 26, y: (0.037 + 0.022) * PX, x: (0.062 - 0.035) * PX, color: '#d4d4d8', weight: 700 },
      { text: 'SATA / PERIF', size: 22, y: (0.037 + 0.031) * PX, x: (0.062 + 0.025) * PX, color: '#a1a1aa', weight: 600 },
    ],
    accent: { color: '#0a0a0b', x: (0.062 + 0.006) * PX, y: (0.037 + 0.006) * PX, w: 0.038 * PX, h: 0.016 * PX },
  })
  return (
    <group>
      <Box size={[0.15, 0.086, 0.14]} position={[0, 0.043, 0]} radius={0.003} color="#141416" metalness={0.45} roughness={0.5} clearcoat={0.25} clearcoatRoughness={0.6} />
      <Face size={[0.11, 0.0645]} position={[0.005, 0.043, 0.07002]} color="#ffffff" map={side} roughness={0.5} />
      <Face size={[0.11, 0.0645]} position={[-0.005, 0.043, -0.07002]} rotation={[0, Math.PI, 0]} color="#ffffff" map={side} roughness={0.5} />
      {/* Modular socket panel (front, -x) */}
      <Face size={[0.124, 0.074]} position={[-0.07502, 0.043, 0]} rotation={[0, -Math.PI / 2, 0]} color="#ffffff" map={panel} roughness={0.6} />
      {/* Rear: honeycomb exhaust, AC inlet, rocker switch */}
      <Face size={[0.075, 0.066]} position={[0.07502, 0.043, -0.024]} rotation={[0, Math.PI / 2, 0]} color="#4a4b50" map={tiled(perforation(), 16, 8)} metalness={0.7} roughness={0.4} />
      <Box size={[0.003, 0.018, 0.026]} position={[0.0765, 0.055, 0.042]} radius={0.0012} color="#0b0b0c" roughness={0.6} />
      <Box size={[0.0012, 0.008, 0.012]} position={[0.0779, 0.055, 0.042]} radius={0} color="#2a2a2d" roughness={0.6} />
      <Box size={[0.003, 0.012, 0.008]} position={[0.077, 0.03, 0.045]} radius={0.001} color="#b91c1c" roughness={0.45} />
    </group>
  )
}

export const PROCEDURAL_MODELS: Record<ProceduralModelKey, ComponentType> = {
  motherboard: Motherboard,
  cpu: Cpu,
  cooler: Cooler,
  ram: Ram,
  ssd: Ssd,
  gpu: Gpu,
  psu: Psu,
}
