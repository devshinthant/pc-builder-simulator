/**
 * Cached geometry builders for the procedural hardware: bevelled boxes,
 * extruded outlines (fan frames, notched PCBs, heatsink profiles) and bent pipes.
 * Geometries are shared between meshes and live for the whole session.
 */
import { BoxGeometry, BufferGeometry, CurvePath, ExtrudeGeometry, LineCurve3, Matrix4, Path, QuadraticBezierCurve3, Shape, TubeGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Vec3 } from '../types/schema'

const cache = new Map<string, BufferGeometry>()

export function cachedGeo<T extends BufferGeometry>(key: string, make: () => T): T {
  let g = cache.get(key)
  if (!g) cache.set(key, (g = make()))
  return g as T
}

/** Default edge radius: a small bevel that catches highlights without changing the silhouette. */
export const autoRadius = (size: Vec3) => Math.min(Math.min(...size) * 0.22, 0.0022)

export function boxGeo(size: Vec3, radius = autoRadius(size)): BufferGeometry {
  const r = Math.min(radius, Math.min(...size) / 2 - 1e-6)
  const key = `box:${size.map((v) => v.toFixed(5)).join(',')}:${r.toFixed(5)}`
  return cachedGeo(key, () => (r < 0.00012 ? new BoxGeometry(...size) : new RoundedBoxGeometry(size[0], size[1], size[2], 2, r)))
}

/** Rounded rectangle centred on the origin. */
export function roundedRect(w: number, h: number, r: number, into: Shape | Path = new Shape()): Shape | Path {
  const x = -w / 2
  const y = -h / 2
  into.moveTo(x + r, y)
  into.lineTo(x + w - r, y)
  into.quadraticCurveTo(x + w, y, x + w, y + r)
  into.lineTo(x + w, y + h - r)
  into.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  into.lineTo(x + r, y + h)
  into.quadraticCurveTo(x, y + h, x, y + h - r)
  into.lineTo(x, y + r)
  into.quadraticCurveTo(x, y, x + r, y)
  return into
}

export function circle(x: number, y: number, r: number): Path {
  const p = new Path()
  p.absarc(x, y, r, 0, Math.PI * 2, true)
  return p
}

export function poly(points: [number, number][]): Shape {
  const s = new Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return s
}

/** Extrude along +z and centre the result on z = 0 (bevel included). */
export function extrude(shape: Shape, depth: number, bevel = 0, curveSegments = 24): ExtrudeGeometry {
  const core = Math.max(depth - bevel * 2, depth * 0.1)
  const g = new ExtrudeGeometry(shape, {
    depth: core,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments,
  })
  g.translate(0, 0, -core / 2)
  return g
}

/** An outline drawn in the board's (y, z) plane, extruded along x and centred on x = 0. */
export function alongX(shape: Shape, thickness: number, bevel = 0): ExtrudeGeometry {
  const g = extrude(shape, thickness, bevel)
  g.applyMatrix4(new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)))
  return g
}

/** An outline drawn in the (x, z) plane, extruded along y and centred on y = 0. */
export function alongY(shape: Shape, thickness: number, bevel = 0): ExtrudeGeometry {
  const g = extrude(shape, thickness, bevel)
  g.applyMatrix4(new Matrix4().makeBasis(new Vector3(1, 0, 0), new Vector3(0, 0, 1), new Vector3(0, -1, 0)))
  return g
}

/** A pipe through corner points, with each corner rounded to `bend` radius. */
export function bentPipe(points: Vec3[], radius: number, bend: number, segments = 64): TubeGeometry {
  const pts = points.map((p) => new Vector3(...p))
  const path = new CurvePath<Vector3>()
  let from = pts[0]
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]
    const inDir = p.clone().sub(pts[i - 1]).normalize()
    const outDir = pts[i + 1].clone().sub(p).normalize()
    const a = p.clone().addScaledVector(inDir, -bend)
    const b = p.clone().addScaledVector(outDir, bend)
    path.add(new LineCurve3(from, a))
    path.add(new QuadraticBezierCurve3(a, p, b))
    from = b
  }
  path.add(new LineCurve3(from, pts[pts.length - 1]))
  return new TubeGeometry(path, segments, radius, 12, false)
}
