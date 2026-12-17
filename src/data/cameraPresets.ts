import type { CameraPreset, CameraPresetId } from '../types/schema'

/**
 * Anchor presets follow their target wherever it is: the CPU preset frames the
 * socket on the bench mat or in the case, because the offset is in the anchor's local frame.
 */
export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  overview: { id: 'overview', label: 'Overview', kind: 'fixed', position: [-0.04, 0.72, 1.34], target: [-0.04, 0.13, 0] },
  tray: { id: 'tray', label: 'Motherboard Tray', kind: 'anchor', anchors: ['part:motherboard', 'socket:mobo-tray'], offset: [0, -0.02, 0.62], fallback: 'overview' },
  cpu: { id: 'cpu', label: 'CPU Socket', kind: 'anchor', anchors: ['socket:cpu-socket'], offset: [0.03, -0.11, 0.3], fallback: 'tray' },
  ram: { id: 'ram', label: 'RAM Slots', kind: 'anchor', anchors: ['socket:dimm-a2'], offset: [0.07, -0.12, 0.3], fallback: 'tray' },
  psu: { id: 'psu', label: 'PSU Shroud', kind: 'anchor', anchors: ['socket:psu-bay'], offset: [-0.16, 0.16, 0.42], fallback: 'overview' },
  fpanel: { id: 'fpanel', label: 'Front Panel Headers', kind: 'anchor', anchors: ['port:mb-fpanel'], offset: [-0.06, -0.12, 0.3], fallback: 'tray' },
}

export const CAMERA_ORDER: CameraPresetId[] = ['overview', 'tray', 'cpu', 'ram', 'psu', 'fpanel']
