import type { StateCreator } from 'zustand'
import { runPost } from '../logic/post'
import type { CameraPresetId, PartId, PostResult } from '../types/schema'
import { buildState, type Store } from './index'

export type ToastTone = 'info' | 'success' | 'warn' | 'error'
export interface Toast {
  id: number
  text: string
  tone: ToastTone
}

export type PowerStatus = 'off' | 'booting' | 'done'
const BOOT_MS = 2400

export interface UiSlice {
  toasts: Toast[]
  inspect: PartId | null
  camera: { preset: CameraPresetId; nonce: number }
  showLabels: boolean
  power: { status: PowerStatus; result: PostResult | null; run: number }
  toast: (text: string, tone?: ToastTone) => void
  dismissToast: (id: number) => void
  openInspect: (part: PartId) => void
  closeInspect: () => void
  requestCamera: (preset: CameraPresetId) => void
  toggleLabels: () => void
  powerOn: () => void
  /** Any build change invalidates a previous POST. */
  resetPower: () => void
  resetBuild: () => void
}

let toastSeq = 0

export const createUiSlice: StateCreator<Store, [], [], UiSlice> = (set, get) => ({
  toasts: [],
  inspect: null,
  camera: { preset: 'overview', nonce: 0 },
  showLabels: true,
  power: { status: 'off', result: null, run: 0 },

  toast: (text, tone = 'info') => set({ toasts: [...get().toasts.slice(-3), { id: ++toastSeq, text, tone }] }),
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  openInspect: (part) => set({ inspect: part }),
  closeInspect: () => set({ inspect: null }),
  requestCamera: (preset) => set({ camera: { preset, nonce: get().camera.nonce + 1 } }),
  toggleLabels: () => set({ showLabels: !get().showLabels }),

  powerOn: () => {
    const run = get().power.run + 1
    set({ power: { status: 'booting', result: runPost(buildState(get())), run }, selected: null, held: null })
    setTimeout(() => {
      const p = get().power
      if (p.run === run && p.status === 'booting') set({ power: { ...p, status: 'done' } })
    }, BOOT_MS)
  },
  resetPower: () => {
    const p = get().power
    if (p.status !== 'off') set({ power: { status: 'off', result: null, run: p.run + 1 } })
  },
  resetBuild: () => {
    get().resetPower()
    set({ installed: {}, connections: {}, selected: null, held: null, hoveredSocket: null, hoveredPort: null })
    get().requestCamera('overview')
  },
})
