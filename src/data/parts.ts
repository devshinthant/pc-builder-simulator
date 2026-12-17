import type { PartDef, PartId } from '../types/schema'

const ram = (id: 'ram-1' | 'ram-2', n: number): PartDef => ({
  id,
  kind: 'ram',
  name: `RAM stick ${n}`,
  spec: '16 GB DDR5-6000',
  description:
    'Fast, short-term working memory for running programs. Two matched sticks in the A2 + B2 slots run in dual-channel mode, doubling the width of the memory bus. The notch is off-centre, so a stick only fits one way round.',
  fits: 'dimm-ddr5',
  size: [0.007, 0.133, 0.037],
  model: { type: 'procedural', key: 'ram' },
  install: { approach: [0, 0, 0.07], delayMs: 250 },
  camera: 'ram',
  labelAt: [0, -0.075, 0.03],
})

export const PARTS: Record<PartId, PartDef> = {
  motherboard: {
    id: 'motherboard',
    kind: 'motherboard',
    name: 'Motherboard',
    spec: 'ATX · LGA1700 · DDR5 · M.2',
    description:
      'The backbone every component plugs into. It carries power and data between the CPU, memory, storage and expansion cards. Prep it on the anti-static mat first: the CPU, RAM and M.2 drive are far easier to fit with the board lying flat.',
    fits: 'atx-mount',
    size: [0.244, 0.305, 0.03],
    model: { type: 'procedural', key: 'motherboard' },
    install: { approach: [0, 0, 0.18] },
    camera: 'overview',
    labelAt: [-0.07, -0.13, 0.01],
  },
  cpu: {
    id: 'cpu',
    kind: 'cpu',
    name: 'CPU',
    spec: 'LGA1700 · 8 cores · no iGPU',
    description:
      'The processor executes every program instruction. LGA sockets put the fragile pins in the socket, not the chip: line up the gold triangle with the socket mark, lower it straight in without pressing, and let the retention bracket apply the clamping force.',
    fits: 'lga1700',
    size: [0.0375, 0.045, 0.0055],
    model: { type: 'procedural', key: 'cpu' },
    install: { approach: [0, 0, 0.05], delayMs: 450 },
    camera: 'cpu',
  },
  cooler: {
    id: 'cooler',
    kind: 'cooler',
    name: 'CPU Cooler',
    spec: 'Tower · 4 heat-pipes · 120 mm fan',
    description:
      'Draws heat off the CPU through copper heat-pipes into an aluminium fin stack, where the fan blows it toward the rear exhaust. Thermal paste between the CPU and cooler base fills microscopic air gaps. A CPU without a cooler overheats and shuts down within seconds.',
    fits: 'cooler-mount',
    size: [0.065, 0.12, 0.155],
    model: { type: 'procedural', key: 'cooler' },
    install: { approach: [0, 0, 0.12] },
    camera: 'tray',
    labelAt: [0.04, 0, 0.165],
  },
  'ram-1': ram('ram-1', 1),
  'ram-2': ram('ram-2', 2),
  ssd: {
    id: 'ssd',
    kind: 'ssd',
    name: 'M.2 NVMe SSD',
    spec: '1 TB · M.2 2280 · PCIe 4.0',
    description:
      'Fast storage for the operating system and your files. It plugs straight into the M.2 slot with no cables and talks to the CPU over PCIe lanes. Slide it in at an angle, press it flat, then secure the end with the standoff screw.',
    fits: 'm2-2280',
    size: [0.08, 0.022, 0.0035],
    model: { type: 'procedural', key: 'ssd' },
    install: { approach: [-0.03, 0, 0.02] },
    camera: 'tray',
  },
  gpu: {
    id: 'gpu',
    kind: 'gpu',
    name: 'Graphics Card',
    spec: 'PCIe 4.0 x16 · 2-slot · 8-pin',
    description:
      'Renders graphics and drives your monitors. It goes in the top PCIe x16 slot, which is wired straight to the CPU. It draws more than the 75 W the slot supplies, so it also needs an 8-pin PCIe power cable from the PSU.',
    fits: 'pcie-x16',
    size: [0.28, 0.04, 0.12],
    model: { type: 'procedural', key: 'gpu' },
    install: { approach: [0, 0, 0.1], delayMs: 250 },
    camera: 'tray',
  },
  psu: {
    id: 'psu',
    kind: 'psu',
    name: 'Power Supply',
    spec: '850 W · ATX 3.0 · fully modular',
    description:
      'Converts AC from the wall into the steady 12 V, 5 V and 3.3 V DC every component runs on. Because it is modular, you plug in only the cables you need, which keeps the build tidy and airflow clear.',
    fits: 'atx-psu',
    size: [0.15, 0.086, 0.14],
    model: { type: 'procedural', key: 'psu' },
    install: { approach: [0, 0, 0.25] },
    camera: 'psu',
    labelAt: [0, 0.1, 0.07],
  },
}

/** Inventory display order, which is also the recommended build order. */
export const PART_ORDER: PartId[] = ['motherboard', 'cpu', 'ram-1', 'ram-2', 'ssd', 'cooler', 'psu', 'gpu']
