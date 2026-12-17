import { Canvas } from '@react-three/fiber'
import { useEffect } from 'react'
import { CAMERA_PRESETS } from './data/cameraPresets'
import { ActionBar } from './hud/ActionBar'
import { InspectModal } from './hud/InspectModal'
import { Inventory } from './hud/Inventory'
import { PowerPanel } from './hud/PowerPanel'
import { StepGuide } from './hud/StepGuide'
import { TopBar } from './hud/TopBar'
import { Scene } from './scene/Scene'
import { configureRenderer } from './scene/Studio'
import { useStore } from './store'

const overview = CAMERA_PRESETS.overview
const start = overview.kind === 'fixed' ? overview.position : ([0, 0.5, 1] as const)

export default function App() {
  const dragging = useStore((s) => s.dragging)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const s = useStore.getState()
      if (s.inspect) s.closeInspect()
      else {
        s.select(null)
        s.cancelCable()
      }
    }
    // Drops that miss every socket just end the drag; the part stays picked up for click-to-place.
    const onUp = () => useStore.getState().dragging && useStore.getState().endDrag()
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <div className={`fixed inset-0 overflow-hidden text-zinc-100 ${dragging ? 'cursor-grabbing' : ''}`}>
      <Canvas shadows="percentage" camera={{ position: [...start], fov: 40, near: 0.01, far: 20 }} dpr={[1, 2]} onCreated={configureRenderer} onPointerMissed={() => useStore.getState().select(null)}>
        <Scene />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 z-30">
        <TopBar />
        <div className="pointer-events-none absolute bottom-4 left-4 top-24 flex">
          <Inventory />
        </div>
        <div className="pointer-events-none absolute bottom-4 right-4 top-24 flex w-80 flex-col gap-3">
          <StepGuide />
          <PowerPanel />
        </div>
        <ActionBar />
        <InspectModal />
      </div>
    </div>
  )
}
