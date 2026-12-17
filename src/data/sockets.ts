import type { HostId, PartId, Rule, SocketDef, SocketId } from '../types/schema'
import { CPU_SOCKET, CPU_TOP_Z, DIMM_LENGTH, DIMM_X, DIMM_Y, M2, MB, MB_TOP, PCIE } from './dimensions'

const DUAL_CHANNEL_HINT =
  'With two sticks, use A2 + B2 (2nd and 4th slot from the CPU). That pair is the board’s dual-channel configuration and has the cleanest signal path.'

/** Warn (not block) when the board goes into the case before its bench prep is done. */
const prepFirst = (part: PartId, what: string): Rule => ({
  when: { type: 'installed', part },
  severity: 'warn',
  message: `Mounted without the ${what}: it’s much harder to fit inside the case, with less light and less room. Prep the board on the mat first next time.`,
})

const dimm = (id: SocketId, label: string, x: number, recommended: boolean): SocketDef => ({
  id,
  type: 'dimm-ddr5',
  label,
  host: 'motherboard',
  position: [x, DIMM_Y, MB_TOP],
  hitSize: [0.008, DIMM_LENGTH + 0.004, 0.045],
  hitOffset: [0, 0, 0.022],
  mechanism: 'dimm-latch',
  recommended,
  hint: recommended ? undefined : DUAL_CHANNEL_HINT,
})

export const SOCKETS: Record<SocketId, SocketDef> = {
  'bench-mat': {
    id: 'bench-mat',
    type: 'atx-mount',
    label: 'Anti-static mat (prep area)',
    host: 'world',
    position: [-0.33, 0.004, 0.06],
    rotation: [-Math.PI / 2, 0, 0],
    hitSize: [MB.width, MB.height, 0.02],
    hitOffset: [0, 0, 0.01],
    mechanism: 'none',
    recommended: true,
  },
  'mobo-tray': {
    id: 'mobo-tray',
    type: 'atx-mount',
    label: 'Motherboard tray (standoffs)',
    host: 'case',
    position: MB.trayPosition,
    hitSize: [MB.width, MB.height, 0.02],
    hitOffset: [0, 0, 0.01],
    mechanism: 'none',
    recommended: true,
    // Both RAM rules share a message; checkRules de-duplicates it.
    rules: [prepFirst('cpu', 'CPU'), prepFirst('ram-1', 'RAM'), prepFirst('ram-2', 'RAM'), prepFirst('ssd', 'M.2 SSD')],
  },
  'psu-bay': {
    id: 'psu-bay',
    type: 'atx-psu',
    label: 'PSU bay (under shroud)',
    host: 'case',
    position: [0.14, 0.006, 0],
    hitSize: [0.15, 0.086, 0.14],
    hitOffset: [0, 0.043, 0],
    mechanism: 'none',
    recommended: true,
  },
  'cpu-socket': {
    id: 'cpu-socket',
    type: 'lga1700',
    label: 'CPU socket (LGA1700)',
    host: 'motherboard',
    position: [CPU_SOCKET.x, CPU_SOCKET.y, MB_TOP],
    hitSize: [0.05, 0.06, 0.014],
    hitOffset: [0, 0, 0.007],
    mechanism: 'cpu-retention',
    recommended: true,
  },
  'cooler-mount': {
    id: 'cooler-mount',
    type: 'cooler-mount',
    label: 'Cooler mount',
    host: 'motherboard',
    position: [CPU_SOCKET.x, CPU_SOCKET.y, MB_TOP + CPU_TOP_Z],
    hitSize: [0.075, 0.12, 0.16],
    hitOffset: [0.012, 0, 0.08],
    mechanism: 'none',
    recommended: true,
    rules: [
      {
        when: { type: 'installed', part: 'cpu' },
        severity: 'block',
        message: 'Install the CPU first: the cooler mounts on top of it and presses onto its heat spreader.',
      },
    ],
  },
  'dimm-a1': dimm('dimm-a1', 'DIMM A1', DIMM_X.a1, false),
  'dimm-a2': dimm('dimm-a2', 'DIMM A2', DIMM_X.a2, true),
  'dimm-b1': dimm('dimm-b1', 'DIMM B1', DIMM_X.b1, false),
  'dimm-b2': dimm('dimm-b2', 'DIMM B2', DIMM_X.b2, true),
  'm2-1': {
    id: 'm2-1',
    type: 'm2-2280',
    label: 'M.2 slot (PCIe 4.0 x4)',
    host: 'motherboard',
    position: [M2.x, M2.y, MB_TOP],
    hitSize: [M2.length + 0.01, 0.028, 0.012],
    hitOffset: [0, 0, 0.006],
    mechanism: 'm2-screw',
    recommended: true,
  },
  'pcie-x16': {
    id: 'pcie-x16',
    type: 'pcie-x16',
    label: 'PCIe x16 slot',
    host: 'motherboard',
    position: [PCIE.x, PCIE.y, MB_TOP],
    hitSize: [PCIE.length + 0.006, 0.012, 0.03],
    hitOffset: [0, 0, 0.015],
    mechanism: 'pcie-latch',
    recommended: true,
    rules: [
      {
        when: { type: 'installed', part: 'motherboard', at: ['mobo-tray'] },
        severity: 'block',
        message:
          'Mount the motherboard in the case first. The GPU bracket screws into the case’s expansion slots, and a heavy card would strain the slot on a loose board.',
      },
    ],
  },
}

export const socketsOnHost = (host: HostId): SocketDef[] => Object.values(SOCKETS).filter((s) => s.host === host)
