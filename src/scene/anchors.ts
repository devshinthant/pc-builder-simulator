import { useCallback } from 'react'
import type { Object3D } from 'three'
import type { AnchorKey } from '../types/schema'

/**
 * Non-reactive registry of live scene nodes (sockets, ports, parts), so camera
 * presets and cables can read world transforms without prop-drilling refs.
 */
const anchors = new Map<AnchorKey, Object3D>()

export const getAnchor = (key: AnchorKey): Object3D | undefined => anchors.get(key)

export function useAnchor(key: AnchorKey) {
  return useCallback(
    (obj: Object3D | null) => {
      if (!obj) return
      anchors.set(key, obj)
      return () => {
        if (anchors.get(key) === obj) anchors.delete(key)
      }
    },
    [key],
  )
}
