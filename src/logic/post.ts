import type { PartId, PortId, PostCode, PostIssue, PostResult } from '../types/schema'
import { holds, isPortConnected, type BuildState } from './rules'

const ORDER: PostCode[] = ['PWR', 'CPU', 'DRAM', 'VGA', 'BOOT']

/** Simulates power-on + POST. Pure: same build state, same result. */
export function runPost(s: BuildState): PostResult {
  const issues: PostIssue[] = []
  const notes: string[] = []
  const has = (part: PartId) => !!s.installed[part]
  const plugged = (port: PortId) => isPortConnected(port, s)

  // PWR — nothing happens at all if any of these fail.
  if (!has('psu')) issues.push({ code: 'PWR', message: 'Nothing happens: no power supply is installed.', fix: 'Install the PSU in the bay under the shroud.' })
  if (!holds({ type: 'installed', part: 'motherboard', at: ['mobo-tray'] }, s))
    issues.push({ code: 'PWR', message: 'The motherboard isn’t mounted in the case.', fix: 'Move the motherboard onto the tray standoffs.' })
  if (!plugged('mb-atx24'))
    issues.push({ code: 'PWR', message: 'No main power: the 24-pin ATX cable isn’t connected.', fix: 'Route the PSU 24-pin cable to the header on the board’s front edge.' })
  if (!plugged('mb-fpanel'))
    issues.push({ code: 'PWR', message: 'Pressing the case power button does nothing: PWR_SW isn’t wired to the board.', fix: 'Connect the front-panel leads to the header on the bottom edge.' })

  // CPU
  if (!has('cpu')) issues.push({ code: 'CPU', message: 'CPU LED stays lit: no processor detected.', fix: 'Seat the CPU in the LGA1700 socket.' })
  else if (!plugged('mb-eps8'))
    issues.push({ code: 'CPU', message: 'CPU LED stays lit: the CPU has no dedicated 12 V power.', fix: 'Connect the 8-pin EPS cable at the top-left of the board.' })
  if (has('cpu') && !has('cooler'))
    issues.push({ code: 'CPU', message: 'Fans spin, then the system shuts off: the CPU hit its thermal limit with no cooler.', fix: 'Mount the CPU cooler.' })

  // DRAM
  const sticks = (['ram-1', 'ram-2'] as const).filter((r) => has(r))
  if (sticks.length === 0) issues.push({ code: 'DRAM', message: 'DRAM LED stays lit: no memory detected.', fix: 'Install RAM, ideally two sticks in A2 + B2.' })

  // VGA
  if (!has('gpu')) issues.push({ code: 'VGA', message: 'VGA LED stays lit: no display output, and this CPU has no integrated graphics.', fix: 'Install the GPU in the PCIe x16 slot.' })
  else if (!plugged('gpu-pcie8'))
    issues.push({ code: 'VGA', message: 'VGA LED stays lit: the GPU has no auxiliary power.', fix: 'Connect the 8-pin PCIe cable to the GPU.' })

  // BOOT
  if (!has('ssd')) issues.push({ code: 'BOOT', message: 'BOOT LED stays lit: no bootable drive found.', fix: 'Install the M.2 NVMe SSD.' })

  // Memory channel notes (advice, not failures).
  const slots = sticks.map((r) => s.installed[r]!.socket)
  if (slots.length === 1) notes.push('Single RAM stick: running single-channel. Add a second stick in the other channel for double the bandwidth.')
  if (slots.length === 2) {
    const channels = new Set(slots.map((sl) => (sl.startsWith('dimm-a') ? 'A' : 'B')))
    if (channels.size === 1) notes.push(`Both sticks are on channel ${[...channels][0]}, so memory runs single-channel at about half the bandwidth. Use A2 + B2.`)
    else if (!(slots.includes('dimm-a2') && slots.includes('dimm-b2'))) notes.push('Dual-channel is active, but A2 + B2 is the board’s preferred pair for stability at high memory speeds.')
    else notes.push('Dual-channel memory active (A2 + B2).')
  }

  const haltedAt = ORDER.find((code) => issues.some((i) => i.code === code)) ?? null
  return { ok: issues.length === 0, powered: haltedAt !== 'PWR', haltedAt, issues, notes }
}
