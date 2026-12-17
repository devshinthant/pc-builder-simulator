import { DoubleSide, LatheGeometry, Vector2 } from 'three'
import { SOCKETS } from '../data/sockets'
import { Label } from './Label'
import { Box, Shaped } from './materials'
import { bentPipe, cachedGeo } from './shapes'
import { esdMat, wood } from './textures'

const MAT = SOCKETS['bench-mat'].position
const TOP_Y = 0

/** Fluted screwdriver handle, revolved around +y from the ferrule (y = 0) to the butt. */
const handleGeo = () =>
  cachedGeo('driver-handle', () => {
    const pts = [[0.0001, 0], [0.0045, 0], [0.006, 0.006], [0.0092, 0.016], [0.0098, 0.06], [0.0094, 0.08], [0.0075, 0.088], [0.0001, 0.09]]
    return new LatheGeometry(
      pts.map(([r, y]) => new Vector2(r, y)),
      14,
    )
  })

const bowlGeo = () =>
  cachedGeo('parts-bowl', () => {
    const pts = [[0.0001, 0.001], [0.03, 0.001], [0.038, 0.006], [0.042, 0.014], [0.0435, 0.0145], [0.041, 0.0135], [0.036, 0.007], [0.029, 0.0028], [0.0001, 0.0028]]
    return new LatheGeometry(
      pts.map(([r, y]) => new Vector2(r, y)),
      48,
    )
  })

export function Workbench() {
  const snap: [number, number, number] = [MAT[0] - 0.18, TOP_Y + 0.003, MAT[2] - 0.17]
  return (
    <group>
      <Box size={[1.7, 0.04, 0.85]} position={[0, TOP_Y - 0.02, 0]} radius={0.006} color="#ffffff" map={wood()} roughness={0.62} bumpMap={wood()} bumpScale={0.00015} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Box key={`${sx}${sz}`} size={[0.05, 0.75, 0.05]} position={[sx * 0.8, -0.415, sz * 0.38]} radius={0.004} color="#5b4532" roughness={0.7} />))}
      <Box size={[1.55, 0.06, 0.02]} position={[0, -0.07, -0.38]} radius={0.003} color="#5b4532" roughness={0.7} />

      {/* Anti-static mat (prep area) with its grounding snap and lead running off the back edge */}
      <Box size={[0.4, 0.003, 0.38]} position={[MAT[0], TOP_Y + 0.0015, MAT[2]]} radius={0.0012} color="#ffffff" map={esdMat()} roughness={0.85} />
      <mesh position={snap} castShadow>
        <cylinderGeometry args={[0.0055, 0.0055, 0.003, 24]} />
        <meshStandardMaterial color="#d4d4d8" metalness={1} roughness={0.25} />
      </mesh>
      <Shaped
        geometry={cachedGeo('esd-lead', () =>
          bentPipe(
            [
              [snap[0], snap[1] + 0.003, snap[2]],
              [snap[0] - 0.02, TOP_Y + 0.006, snap[2] - 0.04],
              [snap[0] - 0.02, TOP_Y + 0.004, -0.41],
              [snap[0] - 0.02, TOP_Y - 0.1, -0.43],
            ],
            0.0022,
            0.02,
          ),
        )}
        color="#16a34a"
        roughness={0.5}
      />
      <Label position={[MAT[0] - 0.14, 0.006, MAT[2] + 0.21]} tone="info">
        Anti-static mat
      </Label>

      {/* Screwdriver lying on the bench */}
      <group position={[-0.05, 0.0098, 0.3]} rotation={[0, 0.4, Math.PI / 2]}>
        <Shaped geometry={handleGeo()} color="#c81e1e" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.2} />
        <mesh position={[0, -0.003, 0]} castShadow>
          <cylinderGeometry args={[0.0048, 0.0042, 0.006, 20]} />
          <meshStandardMaterial color="#c9ccd1" metalness={1} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.046, 0]} castShadow>
          <cylinderGeometry args={[0.0028, 0.0028, 0.08, 16]} />
          <meshStandardMaterial color="#d4d4d8" metalness={1} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.0895, 0]} castShadow>
          <coneGeometry args={[0.0028, 0.007, 4]} />
          <meshStandardMaterial color="#27272a" metalness={1} roughness={0.35} />
        </mesh>
      </group>

      {/* Magnetic parts bowl with spare screws */}
      <group position={[0.09, TOP_Y, 0.31]}>
        <Shaped geometry={bowlGeo()} color="#b7bcc4" metalness={1} roughness={0.3} side={DoubleSide} />
        {[
          [0.006, 0.004, 0.3],
          [-0.012, -0.006, 1.4],
          [0.014, -0.012, 2.2],
          [-0.004, 0.016, 0.9],
        ].map(([x, z, a], i) => (
          <group key={i} position={[x, 0.0057, z]} rotation={[0, a, Math.PI / 2]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.0028, 0.0028, 0.0012, 16]} />
              <meshStandardMaterial color="#3f3f46" metalness={1} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.0035, 0]} castShadow>
              <cylinderGeometry args={[0.0015, 0.0015, 0.006, 10]} />
              <meshStandardMaterial color="#52525b" metalness={1} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      <mesh position={[0, -0.79, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#141418" roughness={1} />
      </mesh>
    </group>
  )
}
