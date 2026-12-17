/**
 * Data schema for the simulator.
 *
 * Units are metres (glTF convention) so real models drop in at scale 1.
 * Every position/rotation is LOCAL to its host (the world, the case, or the
 * part the socket/port lives on). Installed parts are rendered as children of
 * their socket, so moving a host (e.g. motherboard bench -> case) carries
 * everything installed on it.
 */

export type Vec3 = [number, number, number]

// ---------------------------------------------------------------- ids

export type PartId = 'motherboard' | 'cpu' | 'cooler' | 'ram-1' | 'ram-2' | 'ssd' | 'gpu' | 'psu'

/** Fixed, non-inventory hosts. */
export type FixedHostId = 'world' | 'case'
export type HostId = FixedHostId | PartId

export type SocketId =
  | 'bench-mat'
  | 'mobo-tray'
  | 'psu-bay'
  | 'cpu-socket'
  | 'cooler-mount'
  | 'dimm-a1'
  | 'dimm-a2'
  | 'dimm-b1'
  | 'dimm-b2'
  | 'm2-1'
  | 'pcie-x16'

export type PortId =
  | 'psu-atx24'
  | 'psu-eps8'
  | 'psu-pcie8'
  | 'case-fpanel'
  | 'mb-atx24'
  | 'mb-eps8'
  | 'mb-fpanel'
  | 'gpu-pcie8'

// ---------------------------------------------------------------- parts

export type PartKind = 'motherboard' | 'cpu' | 'cooler' | 'ram' | 'ssd' | 'gpu' | 'psu'

export type SocketType = 'atx-mount' | 'lga1700' | 'cooler-mount' | 'dimm-ddr5' | 'm2-2280' | 'pcie-x16' | 'atx-psu'

/** Procedural model keys implemented in scene/parts/procedural. */
export type ProceduralModelKey = PartKind

export type ModelSource =
  | { type: 'procedural'; key: ProceduralModelKey }
  /**
   * Drop-in glTF. The model's origin must sit at the part's mating point
   * (e.g. bottom-centre of a CPU, gold-finger centre of a GPU), or be
   * corrected with `offset`/`rotation`.
   */
  | { type: 'gltf'; url: string; scale?: number; offset?: Vec3; rotation?: Vec3 }

export interface InstallMotion {
  /** Where the part starts, relative to the socket frame, before easing home. */
  approach: Vec3
  /** Wait before moving (lets socket mechanisms open first). */
  delayMs?: number
}

export interface PartDef {
  id: PartId
  kind: PartKind
  name: string
  /** Short spec line for the inventory card. */
  spec: string
  /** What it does, in plain language (shown in Inspect + HUD). */
  description: string
  fits: SocketType
  /** Rough bounding size, for camera framing and placeholder ghosts. */
  size: Vec3
  model: ModelSource
  install: InstallMotion
  /** Camera preset to frame when the part is picked from the drawer. */
  camera: CameraPresetId
  /** Label position in part space; defaults to just above the part. */
  labelAt?: Vec3
}

// ---------------------------------------------------------------- rules

/** Declarative state predicates used by socket rules, port rules and guide steps. */
export type Condition =
  | { type: 'installed'; part: PartId; at?: SocketId[] }
  | { type: 'connected'; port: PortId }
  | { type: 'posted' }
  | { type: 'not'; condition: Condition }

export interface Rule {
  when: Condition
  /** block = refuse the action; warn = allow it but explain the consequence. */
  severity: 'block' | 'warn'
  message: string
}

// ---------------------------------------------------------------- sockets

/** Visible fixtures + their procedural mechanism animation. */
export type Mechanism = 'cpu-retention' | 'dimm-latch' | 'pcie-latch' | 'm2-screw' | 'none'

export interface SocketDef {
  id: SocketId
  type: SocketType
  label: string
  host: HostId
  position: Vec3
  rotation?: Vec3
  /** Hit-box / highlight volume in socket-local space, centred on `hitOffset`. */
  hitSize: Vec3
  hitOffset?: Vec3
  mechanism: Mechanism
  /** Best-practice target (e.g. A2/B2). Non-recommended targets highlight amber. */
  recommended?: boolean
  /** Shown when installing into a non-recommended socket. */
  hint?: string
  rules?: Rule[]
}

// ---------------------------------------------------------------- cables

export type ConnectorType = 'atx24' | 'eps8' | 'pcie8' | 'fpanel'

export interface ConnectorSpec {
  label: string
  pins: number
  color: string
  /** Tube radius of the rendered cable bundle. */
  radius: number
  /** Plug housing size, x = width along header, y = height, z = depth out of header. */
  plug: Vec3
}

export interface PortDef {
  id: PortId
  connector: ConnectorType
  /** Cables are dragged from a source to a destination of the same connector type. */
  role: 'source' | 'dest'
  host: HostId
  label: string
  position: Vec3
  /** Unit direction (host-local) the cable leaves the port — shapes the bezier. */
  normal: Vec3
  /** Rotation of the header housing in host space. */
  rotation?: Vec3
  rules?: Rule[]
}

// ---------------------------------------------------------------- camera + guide

export type CameraPresetId = 'overview' | 'tray' | 'cpu' | 'ram' | 'psu' | 'fpanel'

export type CameraPreset =
  | { id: CameraPresetId; label: string; kind: 'fixed'; position: Vec3; target: Vec3 }
  | {
      id: CameraPresetId
      label: string
      kind: 'anchor'
      /** Anchor keys, first one present in the scene wins (e.g. the board wherever it is, else the tray). */
      anchors: AnchorKey[]
      /** Camera offset in the anchor's local frame (follows the board bench -> case). */
      offset: Vec3
      fallback: CameraPresetId
    }

export type AnchorKey = `socket:${SocketId}` | `port:${PortId}` | `part:${PartId}`

export interface GuideStep {
  id: string
  title: string
  /** What to do. */
  what: string
  /** Why it matters / why the order matters. */
  why: string
  camera: CameraPresetId
  /** All must hold for the step to count as done. */
  done: Condition[]
}

// ---------------------------------------------------------------- runtime state shapes

export type InstallPhase = 'seating' | 'locked'

export interface Installation {
  socket: SocketId
  phase: InstallPhase
}

export type PostCode = 'PWR' | 'CPU' | 'DRAM' | 'VGA' | 'BOOT'

export interface PostIssue {
  code: PostCode
  message: string
  fix: string
}

export interface PostResult {
  ok: boolean
  /** Board received power and spun fans (even if POST then failed). */
  powered: boolean
  /** Debug LED left lit, if any. */
  haltedAt: PostCode | null
  issues: PostIssue[]
  notes: string[]
}
