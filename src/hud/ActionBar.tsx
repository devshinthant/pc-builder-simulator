import { useEffect } from 'react'
import { PARTS } from '../data/parts'
import { CONNECTORS, PORTS } from '../data/ports'
import { useStore, type Store } from '../store'
import type { Toast } from '../store/uiSlice'
import { Button, Kbd, Panel } from './ui'

const TOAST_TONE: Record<Toast['tone'], string> = {
  info: 'bg-zinc-800 text-zinc-100 ring-zinc-600',
  success: 'bg-emerald-950 text-emerald-100 ring-emerald-600',
  warn: 'bg-amber-950 text-amber-100 ring-amber-600',
  error: 'bg-rose-950 text-rose-100 ring-rose-600',
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useStore((s) => s.dismissToast)
  useEffect(() => {
    const t = setTimeout(() => dismiss(toast.id), toast.tone === 'warn' || toast.tone === 'error' ? 7000 : 3500)
    return () => clearTimeout(t)
  }, [toast, dismiss])
  return (
    <div role="status" className={`pointer-events-auto max-w-lg rounded-lg px-3 py-2 text-xs leading-relaxed shadow-lg ring-1 ${TOAST_TONE[toast.tone]}`} onClick={() => dismiss(toast.id)}>
      {toast.text}
    </div>
  )
}

const cancelAll = (s: Store) => {
  s.select(null)
  s.cancelCable()
}

/** Bottom-centre: toasts plus what the user is currently holding and how to use it. */
export function ActionBar() {
  const toasts = useStore((s) => s.toasts)
  const selected = useStore((s) => s.selected)
  const held = useStore((s) => s.held)
  const installed = useStore((s) => (selected ? !!s.installed[selected] : false))
  const openInspect = useStore((s) => s.openInspect)
  const remove = useStore((s) => s.remove)

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-80">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
      <Panel className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 text-xs">
        {selected ? (
          <>
            <span>
              {installed ? 'Moving' : 'Placing'} <b>{PARTS[selected].name}</b>: click a target
            </span>
            <Legend />
            <Button onClick={() => openInspect(selected)}>Inspect</Button>
            {installed && (
              <Button variant="danger" onClick={() => remove(selected)}>
                Remove
              </Button>
            )}
            <Button onClick={() => cancelAll(useStore.getState())}>
              Cancel <Kbd>Esc</Kbd>
            </Button>
          </>
        ) : held ? (
          <>
            <span>
              Routing <b style={{ color: CONNECTORS[PORTS[held].connector].color }}>{CONNECTORS[PORTS[held].connector].label}</b>: click the matching header
            </span>
            <Legend cable />
            <Button onClick={() => cancelAll(useStore.getState())}>
              Drop cable <Kbd>Esc</Kbd>
            </Button>
          </>
        ) : (
          <span className="text-zinc-400">
            Pick a part from the drawer (or drag it into the scene). Click a glowing PSU socket to route a cable. Click an installed part to move it. Drag to orbit, scroll to zoom.
          </span>
        )}
      </Panel>
    </div>
  )
}

function Legend({ cable = false }: { cable?: boolean }) {
  const items = cable
    ? [
        ['bg-emerald-500', 'fits'],
        ['bg-amber-500', 'same plug, not yet'],
        ['bg-rose-500', 'wrong connector'],
      ]
    : [
        ['bg-emerald-500', 'recommended'],
        ['bg-amber-500', 'works, with caveat'],
        ['bg-rose-500', 'blocked'],
      ]
  return (
    <span className="flex gap-2 text-[11px] text-zinc-400">
      {items.map(([c, t]) => (
        <span key={t} className="flex items-center gap-1">
          <span className={`size-2 rounded-sm ${c}`} />
          {t}
        </span>
      ))}
    </span>
  )
}
