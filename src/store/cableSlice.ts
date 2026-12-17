import type { StateCreator } from 'zustand'
import { CONNECTORS, PORTS } from '../data/ports'
import { assessConnect, sourceFor } from '../logic/rules'
import type { PortId } from '../types/schema'
import { buildState, type Store } from './index'

export interface CableSlice {
  /** source port -> destination port */
  connections: Partial<Record<PortId, PortId>>
  /** Source port whose cable is currently in hand. */
  held: PortId | null
  hoveredPort: PortId | null
  pickPort: (port: PortId) => void
  cancelCable: () => void
  setHoveredPort: (port: PortId | null) => void
}

export const createCableSlice: StateCreator<Store, [], [], CableSlice> = (set, get) => {
  /** Unplug the cable fed by `source` and put it back in hand. */
  const pickUp = (source: PortId) => {
    const connections = { ...get().connections }
    delete connections[source]
    set({ connections, held: source, selected: null })
    get().resetPower()
  }

  return {
    connections: {},
    held: null,
    hoveredPort: null,

    setHoveredPort: (port) => set({ hoveredPort: port }),
    cancelCable: () => set({ held: null }),

    pickPort: (port) => {
      const s = get()
      const def = PORTS[port]

      if (!s.held) {
        if (def.role === 'source') {
          if (s.connections[port]) pickUp(port)
          else set({ held: port, selected: null })
          return
        }
        const feeding = sourceFor(port, buildState(s))
        if (feeding) pickUp(feeding)
        else s.toast(`Start from the cable’s source: the PSU socket or the case leads for the ${CONNECTORS[def.connector].label}.`, 'info')
        return
      }

      if (port === s.held) return set({ held: null })
      if (def.role === 'source') return set({ held: port })

      const verdict = assessConnect(s.held, port, buildState(s))
      if (!verdict.ok) {
        s.toast(verdict.messages[0], 'error')
        return
      }
      set({ connections: { ...s.connections, [s.held]: port }, held: null })
      s.resetPower()
      if (verdict.messages.length) verdict.messages.forEach((m) => s.toast(m, 'warn'))
      else s.toast(`${CONNECTORS[def.connector].label} connected (click it again to unplug)`, 'success')
    },
  }
}
