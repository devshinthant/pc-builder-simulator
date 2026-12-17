import type { ConnectorSpec, ConnectorType, HostId, PortDef, PortId, Rule } from '../types/schema'
import { MB_TOP } from './dimensions'

/** Cables are colour-coded for teaching clarity (real cables are usually all black). */
export const CONNECTORS: Record<ConnectorType, ConnectorSpec> = {
  atx24: { label: '24-pin ATX', pins: 24, color: '#e4e4e7', radius: 0.0065, plug: [0.052, 0.01, 0.014] },
  eps8: { label: '8-pin CPU EPS', pins: 8, color: '#f59e0b', radius: 0.0042, plug: [0.019, 0.009, 0.014] },
  pcie8: { label: '8-pin PCIe', pins: 8, color: '#ef4444', radius: 0.0042, plug: [0.019, 0.009, 0.014] },
  fpanel: { label: 'Front-panel I/O', pins: 9, color: '#a855f7', radius: 0.0018, plug: [0.012, 0.005, 0.008] },
}

const boardMounted: Rule = {
  when: { type: 'installed', part: 'motherboard', at: ['mobo-tray'] },
  severity: 'block',
  message: 'Mount the motherboard in the case before routing power cables to it.',
}

/** PSU modular sockets sit on its front face (-x); the plug's +z points out of that face. */
const PSU_FACE = { rotation: [0, -Math.PI / 2, 0] as [number, number, number], normal: [-1, 0, 0] as [number, number, number] }

export const PORTS: Record<PortId, PortDef> = {
  'psu-atx24': {
    id: 'psu-atx24',
    connector: 'atx24',
    role: 'source',
    host: 'psu',
    label: 'PSU · 24-pin',
    position: [-0.075, 0.058, 0.025],
    ...PSU_FACE,
  },
  'psu-eps8': {
    id: 'psu-eps8',
    connector: 'eps8',
    role: 'source',
    host: 'psu',
    label: 'PSU · CPU',
    position: [-0.075, 0.058, -0.035],
    ...PSU_FACE,
  },
  'psu-pcie8': {
    id: 'psu-pcie8',
    connector: 'pcie8',
    role: 'source',
    host: 'psu',
    label: 'PSU · PCIe',
    position: [-0.075, 0.03, -0.035],
    ...PSU_FACE,
  },
  'case-fpanel': {
    id: 'case-fpanel',
    connector: 'fpanel',
    role: 'source',
    host: 'case',
    label: 'Case front-panel leads',
    position: [-0.19, 0.118, -0.06],
    rotation: [0, Math.PI / 2, 0],
    normal: [1, 0, 0],
  },
  'mb-atx24': {
    id: 'mb-atx24',
    connector: 'atx24',
    role: 'dest',
    host: 'motherboard',
    label: '24-pin ATX header',
    position: [-0.108, 0.02, MB_TOP],
    rotation: [0, 0, Math.PI / 2],
    normal: [-0.7, 0, 0.7],
    rules: [boardMounted],
  },
  'mb-eps8': {
    id: 'mb-eps8',
    connector: 'eps8',
    role: 'dest',
    host: 'motherboard',
    label: 'CPU EPS 8-pin header',
    position: [-0.02, 0.142, MB_TOP],
    normal: [0, 0.7, 0.7],
    rules: [boardMounted],
  },
  'mb-fpanel': {
    id: 'mb-fpanel',
    connector: 'fpanel',
    role: 'dest',
    host: 'motherboard',
    label: 'Front-panel header (PWR_SW)',
    position: [0.075, -0.142, MB_TOP],
    normal: [0, -0.6, 0.8],
    rules: [
      boardMounted,
      {
        when: { type: 'not', condition: { type: 'installed', part: 'gpu' } },
        severity: 'warn',
        message:
          'Connected, but it was fiddly: the GPU now overhangs the bottom edge of the board. Wire the front-panel header before the GPU next time.',
      },
    ],
  },
  'gpu-pcie8': {
    id: 'gpu-pcie8',
    connector: 'pcie8',
    role: 'dest',
    host: 'gpu',
    label: 'GPU 8-pin power',
    position: [-0.1, -0.012, 0.118],
    normal: [0, 0, 1],
  },
}

export const portsOnHost = (host: HostId): PortDef[] => Object.values(PORTS).filter((p) => p.host === host)
