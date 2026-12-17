import { PARTS } from '../data/parts'
import { PORTS } from '../data/ports'
import { SOCKETS } from '../data/sockets'
import type { Condition, HostId, Installation, PartId, PortId, Rule, SocketId } from '../types/schema'

/** The slice of state the rules engine reads. */
export interface BuildState {
  installed: Partial<Record<PartId, Installation>>
  /** source port -> destination port */
  connections: Partial<Record<PortId, PortId>>
  posted: boolean
}

export function holds(c: Condition, s: BuildState): boolean {
  switch (c.type) {
    case 'installed': {
      const inst = s.installed[c.part]
      return !!inst && (!c.at || c.at.includes(inst.socket))
    }
    case 'connected':
      return isPortConnected(c.port, s)
    case 'posted':
      return s.posted
    case 'not':
      return !holds(c.condition, s)
  }
}

export interface RuleOutcome {
  blocked: string | null
  warnings: string[]
}

export function checkRules(rules: Rule[] | undefined, s: BuildState): RuleOutcome {
  const failed = (rules ?? []).filter((r) => !holds(r.when, s))
  const block = failed.find((r) => r.severity === 'block')
  const warnings = [...new Set(failed.filter((r) => r.severity === 'warn').map((r) => r.message))]
  return { blocked: block?.message ?? null, warnings }
}

// ------------------------------------------------------------------ topology

export function isHostPresent(host: HostId, s: BuildState): boolean {
  return host === 'world' || host === 'case' || !!s.installed[host]
}

export function occupantOf(socket: SocketId, s: Pick<BuildState, 'installed'>): PartId | null {
  for (const [part, inst] of Object.entries(s.installed)) if (inst?.socket === socket) return part as PartId
  return null
}

/** Parts installed directly on `host`. */
export function childrenOf(host: PartId, s: BuildState): PartId[] {
  return (Object.keys(s.installed) as PartId[]).filter((p) => SOCKETS[s.installed[p]!.socket].host === host)
}

export function isPortConnected(port: PortId, s: BuildState): boolean {
  return PORTS[port].role === 'source' ? !!s.connections[port] : Object.values(s.connections).includes(port)
}

/** The source port feeding a destination, if any. */
export function sourceFor(dest: PortId, s: BuildState): PortId | null {
  const hit = Object.entries(s.connections).find(([, d]) => d === dest)
  return hit ? (hit[0] as PortId) : null
}

/** Any cable plugged into this part or anything installed on it. */
function hasCablesInSubtree(part: PartId, s: BuildState): boolean {
  const own = Object.values(PORTS).some((p) => p.host === part && isPortConnected(p.id, s))
  return own || childrenOf(part, s).some((c) => hasCablesInSubtree(c, s))
}

// ------------------------------------------------------------------ install

export type TargetLevel = 'recommended' | 'allowed' | 'blocked'

export interface InstallAssessment {
  level: TargetLevel
  /** Block reason, or warnings to surface on install. */
  messages: string[]
}

/** null = this socket is not a target for this part at all (wrong type, or where it already is). */
export function assessInstall(partId: PartId, socketId: SocketId, s: BuildState): InstallAssessment | null {
  const part = PARTS[partId]
  const socket = SOCKETS[socketId]
  if (socket.type !== part.fits || s.installed[partId]?.socket === socketId) return null
  if (!isHostPresent(socket.host, s)) return null

  const occupant = occupantOf(socketId, s)
  if (occupant) return { level: 'blocked', messages: [`${socket.label} already holds the ${PARTS[occupant].name}.`] }

  if (s.installed[partId] && hasCablesInSubtree(partId, s)) {
    return { level: 'blocked', messages: [`Unplug the cables attached to the ${part.name} before moving it.`] }
  }

  const { blocked, warnings } = checkRules(socket.rules, s)
  if (blocked) return { level: 'blocked', messages: [blocked] }
  if (!socket.recommended && socket.hint) warnings.push(socket.hint)
  return { level: warnings.length ? 'allowed' : 'recommended', messages: warnings }
}

export function assessRemove(partId: PartId, s: BuildState): string | null {
  if (!s.installed[partId]) return 'Not installed.'
  const kids = childrenOf(partId, s)
  if (kids.length) return `Remove the ${kids.map((k) => PARTS[k].name).join(', ')} first.`
  if (hasCablesInSubtree(partId, s)) return `Unplug the cables attached to the ${PARTS[partId].name} first.`
  return null
}

// ------------------------------------------------------------------ cables

export interface ConnectAssessment {
  ok: boolean
  messages: string[]
}

export function assessConnect(source: PortId, dest: PortId, s: BuildState): ConnectAssessment {
  const from = PORTS[source]
  const to = PORTS[dest]
  if (to.role !== 'dest') return { ok: false, messages: ['Cables run from a source (PSU or case) to a header.'] }
  if (from.connector !== to.connector) {
    return { ok: false, messages: [`A ${connectorName(from.connector)} plug won’t fit the ${to.label}. The connectors are keyed so they only fit their matching header.`] }
  }
  const existing = sourceFor(dest, s)
  if (existing && existing !== source) return { ok: false, messages: [`${to.label} is already connected.`] }
  const { blocked, warnings } = checkRules(to.rules, s)
  if (blocked) return { ok: false, messages: [blocked] }
  return { ok: true, messages: warnings }
}

const connectorName = (c: string) => ({ atx24: '24-pin ATX', eps8: '8-pin EPS', pcie8: '8-pin PCIe', fpanel: 'front-panel' })[c] ?? c
