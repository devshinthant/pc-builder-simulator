import { CAMERA_ORDER, CAMERA_PRESETS } from '../data/cameraPresets'
import { useStore } from '../store'
import { Button, Panel } from './ui'

export function TopBar() {
  const requestCamera = useStore((s) => s.requestCamera)
  const active = useStore((s) => s.camera.preset)
  const showLabels = useStore((s) => s.showLabels)
  const toggleLabels = useStore((s) => s.toggleLabels)
  const resetBuild = useStore((s) => s.resetBuild)

  return (
    <div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-4">
      <Panel className="px-3 py-2">
        <h1 className="text-sm font-semibold tracking-tight">PC Build Lab</h1>
        <p className="text-[11px] text-zinc-400">Hands-on desktop assembly trainer</p>
      </Panel>

      <Panel className="flex flex-wrap items-center justify-center gap-1 p-1.5">
        <span className="px-1.5 text-[10px] uppercase tracking-wider text-zinc-500">Camera</span>
        {CAMERA_ORDER.map((id) => (
          <Button key={id} variant={active === id ? 'primary' : 'ghost'} onClick={() => requestCamera(id)}>
            {CAMERA_PRESETS[id].label}
          </Button>
        ))}
      </Panel>

      <Panel className="flex items-center gap-1 p-1.5">
        <Button onClick={toggleLabels} aria-pressed={showLabels}>
          Labels {showLabels ? 'on' : 'off'}
        </Button>
        <Button variant="danger" onClick={resetBuild}>
          Reset build
        </Button>
      </Panel>
    </div>
  )
}
