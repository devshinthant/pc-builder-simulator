import type { StateCreator } from 'zustand'
import { PARTS } from '../data/parts'
import { SOCKETS } from '../data/sockets'
import { assessInstall, assessRemove } from '../logic/rules'
import type { Installation, PartId, SocketId } from '../types/schema'
import { buildState, type Store } from './index'

export interface BuildSlice {
  installed: Partial<Record<PartId, Installation>>
  /** Part being placed (from inventory) or moved (already installed). */
  selected: PartId | null
  /** True while a part is being dragged from the inventory drawer. */
  dragging: boolean
  hoveredSocket: SocketId | null
  select: (part: PartId | null) => void
  startDrag: (part: PartId) => void
  endDrag: () => void
  setHoveredSocket: (socket: SocketId | null) => void
  install: (part: PartId, socket: SocketId) => void
  markLocked: (part: PartId) => void
  remove: (part: PartId) => void
}

export const createBuildSlice: StateCreator<Store, [], [], BuildSlice> = (set, get) => ({
  installed: {},
  selected: null,
  dragging: false,
  hoveredSocket: null,

  select: (part) => set({ selected: part, held: null, hoveredSocket: null }),
  startDrag: (part) => set({ selected: part, held: null, dragging: true }),
  endDrag: () => set({ dragging: false }),
  setHoveredSocket: (socket) => set({ hoveredSocket: socket }),

  install: (part, socket) => {
    const s = get()
    const verdict = assessInstall(part, socket, buildState(s))
    if (!verdict) return
    if (verdict.level === 'blocked') {
      s.toast(verdict.messages[0], 'error')
      return
    }
    set({
      installed: { ...s.installed, [part]: { socket, phase: 'seating' } },
      selected: null,
      hoveredSocket: null,
    })
    s.resetPower()
    if (verdict.messages.length) verdict.messages.forEach((m) => s.toast(m, 'warn'))
    else s.toast(`${PARTS[part].name} → ${SOCKETS[socket].label}`, 'success')
  },

  markLocked: (part) => {
    const inst = get().installed[part]
    if (inst?.phase === 'seating') set({ installed: { ...get().installed, [part]: { ...inst, phase: 'locked' } } })
  },

  remove: (part) => {
    const s = get()
    const reason = assessRemove(part, buildState(s))
    if (reason) {
      s.toast(reason, 'error')
      return
    }
    const installed = { ...s.installed }
    delete installed[part]
    set({ installed, selected: null })
    s.resetPower()
    s.toast(`${PARTS[part].name} returned to the parts drawer`, 'info')
  },
})
