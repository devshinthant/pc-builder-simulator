import { CameraControls } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { CAMERA_PRESETS } from '../data/cameraPresets'
import { useStore } from '../store'
import type { CameraPresetId } from '../types/schema'
import { getAnchor } from './anchors'

function focus(controls: CameraControls, id: CameraPresetId, depth = 0): void {
  const preset = CAMERA_PRESETS[id]
  if (preset.kind === 'fixed') {
    void controls.setLookAt(...preset.position, ...preset.target, true)
    return
  }
  const anchor = preset.anchors.map(getAnchor).find(Boolean)
  if (!anchor) {
    if (depth < 4) focus(controls, preset.fallback, depth + 1)
    return
  }
  anchor.updateWorldMatrix(true, false)
  const target = anchor.getWorldPosition(new Vector3())
  const pos = anchor.localToWorld(new Vector3(...preset.offset))
  void controls.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, true)
}

/** Orbit/zoom plus smooth transitions to named presets requested via the store. */
export function CameraRig() {
  const ref = useRef<CameraControls>(null)
  const request = useStore((s) => s.camera)

  useEffect(() => {
    if (ref.current) focus(ref.current, request.preset)
  }, [request])

  return <CameraControls ref={ref} makeDefault minDistance={0.06} maxDistance={2.4} maxPolarAngle={Math.PI * 0.56} smoothTime={0.4} dollySpeed={0.5} />
}
