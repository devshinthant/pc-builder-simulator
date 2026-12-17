/**
 * Procedural canvas textures: PCB traces and silkscreen, brushed metal, wood,
 * perforated mesh, cable braid and printed labels. Generated once on first use,
 * so the app ships no image assets and needs no network fetches.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { CPU_SOCKET, DIMM_X, DIMM_Y, M2, MB, PCIE, STANDOFFS } from '../data/dimensions'

type Ctx = CanvasRenderingContext2D

const cache = new Map<string, Texture>()

function once<T extends Texture>(key: string, make: () => T): T {
  let t = cache.get(key)
  if (!t) cache.set(key, (t = make()))
  return t as T
}

function canvas(w: number, h: number, draw: (g: Ctx, w: number, h: number) => void, { srgb = true, tile = false } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new CanvasTexture(c)
  if (srgb) t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  if (tile) t.wrapS = t.wrapT = RepeatWrapping
  return t
}

/** A tiling texture with its own repeat; clones share the canvas, only the transform differs. */
export function tiled(base: Texture, rx: number, ry: number): Texture {
  return once(`${base.uuid}:${rx.toFixed(3)}:${ry.toFixed(3)}`, () => {
    const t = base.clone()
    t.repeat.set(rx, ry)
    t.needsUpdate = true
    return t
  })
}

/** Deterministic PRNG so textures look identical on every load. */
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function text(g: Ctx, s: string, x: number, y: number, size: number, { color = '#e8e8e8', weight = 600, align = 'center' as CanvasTextAlign, rotate = 0, font = 'ui-sans-serif, system-ui, sans-serif' } = {}) {
  g.save()
  g.translate(x, y)
  g.rotate(rotate)
  g.fillStyle = color
  g.font = `${weight} ${size}px ${font}`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillText(s, 0, 0)
  g.restore()
}

function noise(g: Ctx, w: number, h: number, amount: number, seed = 1) {
  const r = rng(seed)
  const img = g.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  g.putImageData(img, 0, 0)
}

// ---------------------------------------------------------------------------
// Motherboard PCB

const PX_PER_M = 4200
const PCB_W = Math.round(MB.width * PX_PER_M)
const PCB_H = Math.round(MB.height * PX_PER_M)
const bx = (x: number) => (x + MB.width / 2) * PX_PER_M
const by = (y: number) => (MB.height / 2 - y) * PX_PER_M
const mm = (v: number) => v * PX_PER_M

/** Draws the same layout twice: once in colour, once as a height map for bump shading. */
function drawPcb(g: Ctx, w: number, h: number, bump: boolean) {
  const r = rng(7)
  g.fillStyle = bump ? '#808080' : '#141a17'
  g.fillRect(0, 0, w, h)
  if (!bump) noise(g, w, h, 6, 3)

  const trace = bump ? '#a0a0a0' : 'rgba(64, 92, 78, 0.55)'
  const copper = bump ? '#b0b0b0' : '#7d6a3e'
  const silk = bump ? '#c8c8c8' : 'rgba(225, 228, 226, 0.88)'

  // Random-walk signal traces with 45° bends.
  g.lineCap = 'round'
  g.lineJoin = 'round'
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
  for (let i = 0; i < 420; i++) {
    let x = r() * w
    let y = r() * h
    let d = Math.floor(r() * 4) * 2
    g.strokeStyle = trace
    g.lineWidth = 1 + r() * 2
    g.beginPath()
    g.moveTo(x, y)
    for (let s = 0; s < 4; s++) {
      const len = 20 + r() * 110
      const [dx, dy] = dirs[d]
      x += dx * len
      y += dy * len
      g.lineTo(x, y)
      d = (d + (r() < 0.5 ? 1 : 7)) % 8
    }
    g.stroke()
    g.fillStyle = copper
    g.beginPath()
    g.arc(x, y, 2.2, 0, Math.PI * 2)
    g.fill()
  }

  // Memory bus: dense parallel traces from the CPU socket to the DIMM slots.
  g.strokeStyle = trace
  g.lineWidth = 1.4
  for (let i = 0; i < 34; i++) {
    const y0 = by(CPU_SOCKET.y + 0.022 - i * 0.0013)
    const y1 = by(DIMM_Y + 0.05 - i * 0.003)
    g.beginPath()
    g.moveTo(bx(CPU_SOCKET.x - 0.024), y0)
    g.lineTo(bx(CPU_SOCKET.x - 0.036), y0)
    g.lineTo(bx(DIMM_X.a1 + 0.006), y1)
    g.lineTo(bx(DIMM_X.b2 - 0.004), y1)
    g.stroke()
  }
  // PCIe lanes down to the x16 slot.
  for (let i = 0; i < 20; i++) {
    const x = bx(PCIE.x - 0.02 + i * 0.0018)
    g.beginPath()
    g.moveTo(bx(CPU_SOCKET.x - 0.012 + i * 0.0012), by(CPU_SOCKET.y - 0.028))
    g.lineTo(x, by(PCIE.y + 0.02))
    g.lineTo(x, by(PCIE.y + 0.006))
    g.stroke()
  }

  // Vias.
  g.fillStyle = copper
  for (let i = 0; i < 900; i++) {
    g.beginPath()
    g.arc(r() * w, r() * h, 1.6, 0, Math.PI * 2)
    g.fill()
  }

  // Mounting holes: plated rings.
  for (const [x, y] of STANDOFFS) {
    g.fillStyle = bump ? '#c0c0c0' : '#b9b9b4'
    g.beginPath()
    g.arc(bx(x), by(y), mm(0.0045), 0, Math.PI * 2)
    g.fill()
    g.fillStyle = bump ? '#303030' : '#0a0a0a'
    g.beginPath()
    g.arc(bx(x), by(y), mm(0.0019), 0, Math.PI * 2)
    g.fill()
  }

  // Silkscreen outlines and legends.
  g.strokeStyle = silk
  g.lineWidth = 2
  const box = (x: number, y: number, bw: number, bh: number) => g.strokeRect(bx(x - bw / 2), by(y + bh / 2), mm(bw), mm(bh))
  box(CPU_SOCKET.x, CPU_SOCKET.y, 0.054, 0.06)
  box(M2.x, M2.y, M2.length + 0.008, 0.026)
  for (const x of Object.values(DIMM_X)) box(x, DIMM_Y, 0.008, 0.146)

  const S = 30
  ;(['a1', 'a2', 'b1', 'b2'] as const).forEach((k) => text(g, `DDR5_${k.toUpperCase()}`, bx(DIMM_X[k]), by(DIMM_Y + 0.082), S * 0.62, { color: silk, rotate: -Math.PI / 2, align: 'left' }))
  text(g, 'CPU_PWR1', bx(-0.02), by(0.1305), S * 0.7, { color: silk })
  text(g, 'ATX_PWR1', bx(-0.097), by(0.02), S * 0.8, { color: silk, rotate: -Math.PI / 2 })
  text(g, 'PCIEX16_1', bx(PCIE.x - 0.03), by(PCIE.y - 0.01), S * 0.8, { color: silk, align: 'left' })
  text(g, 'M.2_1  PCIe 4.0 x4', bx(M2.x - 0.044), by(M2.y - 0.016), S * 0.75, { color: silk, align: 'left' })
  text(g, 'F_PANEL', bx(0.075), by(-0.131), S * 0.75, { color: silk })
  text(g, 'CPU_FAN', bx(0.068), by(0.0895), S * 0.6, { color: silk })
  text(g, 'SATA6G_1-4', bx(-0.106), by(-0.06), S * 0.6, { color: silk, rotate: -Math.PI / 2 })
  text(g, 'BIOS', bx(-0.06), by(-0.122), S * 0.7, { color: silk })
  text(g, 'CLR_CMOS', bx(-0.03), by(-0.126), S * 0.6, { color: silk })
  ;['CPU', 'DRAM', 'VGA', 'BOOT'].forEach((s, i) => text(g, s, bx(-0.087), by(0.105 - i * 0.008), S * 0.55, { color: silk, align: 'left' }))
  text(g, 'PBL  X1', bx(0.068), by(-0.042), S * 1.9, { color: silk, weight: 800 })
  text(g, 'ATX  ·  DDR5  ·  PCIe 4.0', bx(0.068), by(-0.054), S * 0.6, { color: silk, weight: 500 })

  // Audio section isolation line.
  g.setLineDash([10, 6])
  g.beginPath()
  g.moveTo(bx(0.092), by(-0.152))
  g.lineTo(bx(0.092), by(-0.09))
  g.lineTo(bx(0.122), by(-0.09))
  g.stroke()
  g.setLineDash([])

  // Small SMD parts scattered across the board.
  for (let i = 0; i < 520; i++) {
    const x = r() * w
    const y = r() * h
    const big = r() < 0.15
    g.fillStyle = bump ? '#b8b8b8' : r() < 0.5 ? '#3a3a38' : '#8c7a55'
    g.fillRect(x, y, big ? 9 : 5, big ? 5 : 3)
  }
}

export function pcbMaps() {
  return {
    map: once('pcb', () => canvas(PCB_W, PCB_H, (g, w, h) => drawPcb(g, w, h, false))),
    bump: once('pcb-bump', () => canvas(PCB_W, PCB_H, (g, w, h) => drawPcb(g, w, h, true), { srgb: false })),
  }
}

/** Generic small PCB (GPU, SSD, RAM, CPU substrate): traces and parts in a given solder-mask colour. */
export function smallPcb(color: string, seed = 11) {
  return once(`spcb:${color}:${seed}`, () =>
    canvas(512, 256, (g, w, h) => {
      const r = rng(seed)
      g.fillStyle = color
      g.fillRect(0, 0, w, h)
      noise(g, w, h, 8, seed)
      g.strokeStyle = 'rgba(255,255,255,0.08)'
      g.lineWidth = 1.5
      for (let i = 0; i < 140; i++) {
        let x = r() * w
        let y = r() * h
        g.beginPath()
        g.moveTo(x, y)
        for (let s = 0; s < 3; s++) {
          if (s % 2) x += (r() - 0.5) * 120
          else y += (r() - 0.5) * 60
          g.lineTo(x, y)
        }
        g.stroke()
      }
      for (let i = 0; i < 160; i++) {
        g.fillStyle = r() < 0.5 ? '#2c2c2a' : '#9c8a62'
        g.fillRect(r() * w, r() * h, 5, 3)
      }
    }),
  )
}

// ---------------------------------------------------------------------------
// Surfaces

/** Horizontal brushed-metal streaks, used as roughness + bump. */
export function brushed() {
  return once('brushed', () =>
    canvas(
      512,
      512,
      (g, w, h) => {
        const r = rng(5)
        g.fillStyle = '#d8d8d8'
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 2600; i++) {
          const v = 170 + Math.floor(r() * 85)
          g.fillStyle = `rgba(${v},${v},${v},0.5)`
          g.fillRect(r() * w - 80, r() * h, 60 + r() * 260, 1)
        }
      },
      { srgb: false, tile: true },
    ),
  )
}

/** Oak workbench top: planks with flowing grain and a few knots. */
export function wood() {
  return once('wood', () =>
    canvas(
      1024,
      1024,
      (g, w, h) => {
        const r = rng(21)
        const img = g.createImageData(w, h)
        const d = img.data
        const planks = 6
        const ph = h / planks
        const tones = Array.from({ length: planks }, () => {
          const v = r() * 18
          return [168 + v, 134 + v * 0.85, 98 + v * 0.7]
        })
        const phases = Array.from({ length: planks }, () => r() * 100)
        const knots = Array.from({ length: 5 }, () => [r() * w, r() * h, 10 + r() * 16])
        for (let y = 0; y < h; y++) {
          const p = Math.floor(y / ph)
          const [cr, cg, cb] = tones[p]
          for (let x = 0; x < w; x++) {
            let warp = Math.sin(x * 0.006 + phases[p]) * 9 + Math.sin(x * 0.021 + phases[p] * 2) * 3
            for (const [kx, ky, kr] of knots) {
              const dist = Math.hypot(x - kx, y - ky)
              if (dist < kr * 4) warp += ((kr * 4 - dist) / (kr * 4)) * 12 * Math.sign(y - ky)
            }
            const yy = y + warp
            const grain = 0.5 * Math.sin(yy * 0.21 + Math.sin(x * 0.0017 + p) * 2.5) + 0.3 * Math.sin(yy * 0.57 + 1.3 + x * 0.0009) + 0.2 * Math.sin(yy * 1.9 + x * 0.003)
            const fine = Math.sin(yy * 3.1 + Math.sin(x * 0.05) * 0.8)
            const k = 0.9 + grain * 0.07 + fine * 0.018
            const seam = y % ph < 2 ? 0.55 : 1
            const i = (y * w + x) * 4
            d[i] = cr * k * seam
            d[i + 1] = cg * k * seam
            d[i + 2] = cb * k * seam
            d[i + 3] = 255
          }
        }
        g.putImageData(img, 0, 0)
        noise(g, w, h, 10, 4)
      },
      { tile: true },
    ),
  )
}

/** Blue-grey ESD mat with a printed grid, ruler edge and legend. */
export function esdMat() {
  return once('esd', () =>
    canvas(1024, 1024, (g, w, h) => {
      g.fillStyle = '#3f5f7d'
      g.fillRect(0, 0, w, h)
      noise(g, w, h, 14, 9)
      g.strokeStyle = 'rgba(210,225,240,0.16)'
      g.lineWidth = 1.5
      for (let i = 1; i < 16; i++) {
        g.beginPath()
        g.moveTo((i * w) / 16, 0)
        g.lineTo((i * w) / 16, h)
        g.moveTo(0, (i * h) / 16)
        g.lineTo(w, (i * h) / 16)
        g.stroke()
      }
      g.strokeStyle = 'rgba(230,240,250,0.55)'
      for (let i = 0; i < 80; i++) {
        const len = i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 10
        g.beginPath()
        g.moveTo((i * w) / 80, 0)
        g.lineTo((i * w) / 80, len)
        g.stroke()
      }
      g.fillStyle = 'rgba(240,245,250,0.7)'
      g.beginPath()
      g.arc(w - 90, h - 90, 46, 0, Math.PI * 2)
      g.lineWidth = 6
      g.strokeStyle = 'rgba(240,245,250,0.7)'
      g.stroke()
      text(g, 'ESD', w - 90, h - 90, 30, { color: 'rgba(240,245,250,0.8)', weight: 800 })
      text(g, 'ANTI-STATIC WORK SURFACE', 40, h - 60, 30, { color: 'rgba(240,245,250,0.55)', weight: 700, align: 'left' })
      text(g, '10⁶–10⁹ Ω · GROUND BEFORE USE', 40, h - 24, 20, { color: 'rgba(240,245,250,0.4)', weight: 500, align: 'left' })
    }),
  )
}

/** Staggered round holes. White = solid, black = hole; use as an alphaMap with alphaTest. */
export function perforation() {
  return once('perf', () =>
    canvas(
      64,
      112,
      (g, w, h) => {
        g.fillStyle = '#fff'
        g.fillRect(0, 0, w, h)
        g.fillStyle = '#000'
        for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) {
          g.beginPath()
          g.arc(x, y, 23, 0, Math.PI * 2)
          g.fill()
        }
      },
      { srgb: false, tile: true },
    ),
  )
}

/** Long vent slots (PSU shroud, GPU backplate). White = solid, black = slot. */
export function ventSlots() {
  return once('vents', () =>
    canvas(
      64,
      64,
      (g, w, h) => {
        g.fillStyle = '#fff'
        g.fillRect(0, 0, w, h)
        g.fillStyle = '#000'
        g.beginPath()
        g.roundRect(8, 22, w - 16, 20, 10)
        g.fill()
      },
      { srgb: false, tile: true },
    ),
  )
}

/** Woven cable sleeve, multiplied over the cable colour and reused as bump. */
export function braid() {
  return once('braid', () =>
    canvas(
      64,
      64,
      (g, w, h) => {
        g.fillStyle = '#9a9a9a'
        g.fillRect(0, 0, w, h)
        for (let i = -4; i < 8; i++) {
          for (const dir of [1, -1]) {
            const grad = g.createLinearGradient(0, 0, 8, 8)
            grad.addColorStop(0, '#8a8a8a')
            grad.addColorStop(0.5, '#ffffff')
            grad.addColorStop(1, '#8a8a8a')
            g.strokeStyle = grad
            g.lineWidth = 6
            g.beginPath()
            g.moveTo(i * 16, dir > 0 ? 0 : h)
            g.lineTo(i * 16 + w, dir > 0 ? h : 0)
            g.stroke()
          }
        }
      },
      { srgb: false, tile: true },
    ),
  )
}

/** Gold contact pads in a grid (LGA socket field). */
export function pinField() {
  return once('pins', () =>
    canvas(512, 512, (g, w, h) => {
      g.fillStyle = '#2a2622'
      g.fillRect(0, 0, w, h)
      const n = 48
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          // Keep-out window in the middle like a real LGA socket.
          if (i > 16 && i < 31 && j > 13 && j < 34) continue
          g.fillStyle = (i + j) % 2 ? '#d6b25a' : '#c9a14a'
          g.beginPath()
          g.arc((i + 0.5) * (w / n), (j + 0.5) * (h / n), 3.2, 0, Math.PI * 2)
          g.fill()
        }
      }
    }),
  )
}

/** One gold contact per tile; `axis` says which UV axis the contacts repeat along. */
export function goldFingers(axis: 'u' | 'v') {
  return once(`fingers:${axis}`, () =>
    canvas(
      32,
      32,
      (g, w, h) => {
        g.fillStyle = '#1f4d32'
        g.fillRect(0, 0, w, h)
        const grad = g.createLinearGradient(0, 0, axis === 'u' ? w : 0, axis === 'v' ? h : 0)
        grad.addColorStop(0, '#b88a2a')
        grad.addColorStop(0.5, '#f4d27a')
        grad.addColorStop(1, '#b88a2a')
        g.fillStyle = grad
        if (axis === 'u') g.fillRect(4, 0, w - 8, h)
        else g.fillRect(0, 4, w, h - 8)
      },
      { tile: true },
    ),
  )
}

// ---------------------------------------------------------------------------
// Printed labels

export interface LabelLine {
  text: string
  size: number
  y: number
  weight?: number
  color?: string
  x?: number
  align?: CanvasTextAlign
  mono?: boolean
}

export interface LabelSpec {
  w: number
  h: number
  bg: string
  fg?: string
  lines: LabelLine[]
  barcode?: [number, number, number, number]
  accent?: { color: string; x: number; y: number; w: number; h: number }
  grain?: boolean
}

/** A printed sticker / laser etch / silkscreen block. Cached by its full spec. */
export function label(spec: LabelSpec) {
  return once(`label:${JSON.stringify(spec)}`, () =>
    canvas(spec.w, spec.h, (g, w, h) => {
      g.fillStyle = spec.bg
      g.fillRect(0, 0, w, h)
      if (spec.grain) noise(g, w, h, 10, 2)
      if (spec.accent) {
        g.fillStyle = spec.accent.color
        g.fillRect(spec.accent.x, spec.accent.y, spec.accent.w, spec.accent.h)
      }
      for (const l of spec.lines) {
        text(g, l.text, l.x ?? w / 2, l.y, l.size, {
          color: l.color ?? spec.fg ?? '#fff',
          weight: l.weight ?? 600,
          align: l.align ?? 'center',
          font: l.mono ? 'ui-monospace, Menlo, monospace' : undefined,
        })
      }
      if (spec.barcode) {
        const [x, y, bw, bh] = spec.barcode
        const r = rng(13)
        g.fillStyle = spec.fg ?? '#000'
        for (let cx = x; cx < x + bw; ) {
          const lw = 1 + Math.floor(r() * 4)
          if (r() > 0.4) g.fillRect(cx, y, lw, bh)
          cx += lw + 1
        }
      }
    }),
  )
}

/** Black package with a faint laser-etched part number. */
export function chip(mark: string, sub = '') {
  return label({
    w: 256,
    h: 256,
    bg: '#161616',
    grain: true,
    lines: [
      { text: mark, size: 40, y: 110, color: '#6b6b6b', weight: 700, mono: true },
      { text: sub, size: 26, y: 160, color: '#555', weight: 500, mono: true },
    ],
  })
}
