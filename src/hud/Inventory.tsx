import type { PointerEvent } from 'react'
import { PART_ORDER, PARTS } from '../data/parts'
import { SOCKETS } from '../data/sockets'
import { useStore } from '../store'
import type { PartId } from '../types/schema'
import { Button, Panel } from './ui'

export function Inventory() {
  return (
    <Panel className="flex max-h-full w-72 flex-col overflow-hidden">
      <header className="border-b border-white/10 px-3 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Parts drawer</h2>
        <p className="mt-0.5 text-[11px] text-zinc-500">Click to pick up, or drag onto a glowing socket.</p>
      </header>
      <ul className="flex-1 space-y-1.5 overflow-y-auto p-2">
        {PART_ORDER.map((id) => (
          <PartCard key={id} id={id} />
        ))}
      </ul>
    </Panel>
  )
}

function PartCard({ id }: { id: PartId }) {
  const def = PARTS[id]
  const inst = useStore((s) => s.installed[id])
  const selected = useStore((s) => s.selected === id)
  const startDrag = useStore((s) => s.startDrag)
  const openInspect = useStore((s) => s.openInspect)
  const remove = useStore((s) => s.remove)
  const requestCamera = useStore((s) => s.requestCamera)

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault() // no text selection while dragging into the canvas
    startDrag(id)
    if (!inst) requestCamera(def.camera)
  }
  const stop = (e: PointerEvent) => e.stopPropagation()

  return (
    <li
      onPointerDown={onPointerDown}
      className={`cursor-grab rounded-lg p-2 ring-1 transition-colors select-none active:cursor-grabbing ${
        selected ? 'bg-sky-500/15 ring-sky-400' : 'bg-white/[0.03] ring-white/10 hover:bg-white/[0.06]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[13px] font-medium">{def.name}</div>
          <div className="text-[11px] text-zinc-400">{def.spec}</div>
        </div>
        <span
          className={`shrink-0 rounded-full px-1.5 py-px text-[10px] ${
            !inst ? 'bg-zinc-700/60 text-zinc-300' : inst.phase === 'seating' ? 'bg-amber-500/20 text-amber-200' : 'bg-emerald-500/20 text-emerald-200'
          }`}
        >
          {!inst ? 'In drawer' : inst.phase === 'seating' ? 'Seating…' : 'Installed'}
        </span>
      </div>
      {inst && <div className="mt-1 text-[11px] text-zinc-500">{SOCKETS[inst.socket].label}</div>}
      <div className="mt-1.5 flex gap-1" onPointerDown={stop}>
        <Button onClick={() => openInspect(id)}>Inspect</Button>
        {inst && (
          <Button variant="danger" onClick={() => remove(id)}>
            Remove
          </Button>
        )}
      </div>
    </li>
  )
}
