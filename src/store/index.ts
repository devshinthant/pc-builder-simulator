import { useMemo } from 'react'
import { create } from 'zustand'
import type { BuildState } from '../logic/rules'
import { createBuildSlice, type BuildSlice } from './buildSlice'
import { createCableSlice, type CableSlice } from './cableSlice'
import { createUiSlice, type UiSlice } from './uiSlice'

export type Store = BuildSlice & CableSlice & UiSlice

export const useStore = create<Store>()((...a) => ({
  ...createBuildSlice(...a),
  ...createCableSlice(...a),
  ...createUiSlice(...a),
}))

/** Project the store onto the rules engine's input (for use inside actions). */
export const buildState = (s: Store): BuildState => ({
  installed: s.installed,
  connections: s.connections,
  posted: s.power.status === 'done' && !!s.power.result?.ok,
})

/** Reactive BuildState for components; stable identity until one of its inputs changes. */
export function useBuildState(): BuildState {
  const installed = useStore((s) => s.installed)
  const connections = useStore((s) => s.connections)
  const posted = useStore((s) => s.power.status === 'done' && !!s.power.result?.ok)
  return useMemo(() => ({ installed, connections, posted }), [installed, connections, posted])
}

// Dev-only handle for debugging from the browser console (stripped from production builds).
if (import.meta.env.DEV) (window as unknown as { __store: typeof useStore }).__store = useStore
