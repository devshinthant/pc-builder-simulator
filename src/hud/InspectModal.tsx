import { Bounds, Center, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { PARTS } from '../data/parts'
import { PartPreview } from '../scene/parts/PartModel'
import { useStore } from '../store'
import { Button } from './ui'
import { configureRenderer, StudioEnvironment } from '../scene/Studio'

/** Close-up 360° viewer in its own canvas so it never disturbs the build scene. */
export function InspectModal() {
  const id = useStore((s) => s.inspect)
  const close = useStore((s) => s.closeInspect)
  const select = useStore((s) => s.select)
  const installed = useStore((s) => (id ? !!s.installed[id] : false))
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (id) closeBtn.current?.focus()
  }, [id])

  if (!id) return null
  const def = PARTS[id]

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Inspect ${def.name}`} onClick={close}>
      <div className="flex h-[min(640px,90vh)] w-[min(960px,95vw)] overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="relative flex-1 bg-gradient-to-b from-zinc-800 to-zinc-950">
          <Canvas camera={{ position: [0.25, 0.18, 0.35], fov: 35, near: 0.005, far: 10 }} dpr={[1, 2]} onCreated={configureRenderer}>
            <hemisphereLight intensity={0.3} groundColor="#222" />
            <directionalLight position={[1, 2, 1.5]} intensity={2} color="#fff6ea" />
            <StudioEnvironment intensity={1.1} />
            <Bounds fit clip observe margin={1.6}>
              <Center>
                <PartPreview def={def} />
              </Center>
            </Bounds>
            <OrbitControls makeDefault autoRotate autoRotateSpeed={1.2} enablePan={false} />
          </Canvas>
          <p className="absolute bottom-3 left-3 text-[11px] text-zinc-400">Drag to rotate 360°, scroll to zoom</p>
        </div>
        <aside className="flex w-80 flex-col gap-3 p-5">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-500">Inspect</div>
            <h2 className="text-lg font-semibold">{def.name}</h2>
            <div className="text-xs text-zinc-400">{def.spec}</div>
          </div>
          <p className="text-sm leading-relaxed text-zinc-300">{def.description}</p>
          <div className="mt-auto flex gap-2">
            {!installed && (
              <Button
                variant="primary"
                onClick={() => {
                  close()
                  select(id)
                }}
              >
                Pick up to install
              </Button>
            )}
            <Button ref={closeBtn} onClick={close}>
              Close
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}
