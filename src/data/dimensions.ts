/** Shared physical dimensions (metres). Procedural meshes and socket metadata both read these. */

export const CASE = {
  /** World position of the case origin (bottom-centre). Front faces -x, open side faces +z. */
  position: [0.22, 0, 0] as [number, number, number],
  length: 0.45, // x
  height: 0.46, // y
  width: 0.21, // z
  wall: 0.006,
  shroudHeight: 0.1,
}

export const MB = {
  width: 0.244, // x (rear I/O edge at +x)
  height: 0.305, // y
  thickness: 0.0016,
  /** Board centre in case space, sitting on 8 mm standoffs. */
  trayPosition: [0.083, 0.2775, -0.087] as [number, number, number],
}

export const MB_TOP = MB.thickness

export const CPU_SOCKET = { x: 0.015, y: 0.065 }
/** CPU seat height above the PCB, and IHS top. */
export const CPU_SEAT_Z = 0.0038 // top of the socket body (pin field)
export const CPU_TOP_Z = CPU_SEAT_Z + 0.0015 + 0.0025

export const DIMM_X = { a1: -0.045, a2: -0.054, b1: -0.063, b2: -0.072 }
export const DIMM_Y = 0.06
export const DIMM_LENGTH = 0.14

export const PCIE = { x: 0.03, y: -0.015, length: 0.089 }
export const M2 = { x: -0.01, y: -0.06, length: 0.08 }

/** Motherboard mounting holes relative to the board centre (shared by the board and the case's standoffs). */
export const STANDOFFS: [number, number][] = [
  [-0.112, 0.14], [0.02, 0.14], [0.112, 0.14],
  [-0.112, 0.02], [0.02, 0.02], [0.112, 0.02],
  [-0.112, -0.14], [0.02, -0.14], [0.112, -0.14],
]
