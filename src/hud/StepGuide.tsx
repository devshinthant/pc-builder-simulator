import { useMemo } from 'react'
import { STEPS } from '../data/steps'
import { holds } from '../logic/rules'
import { useBuildState, useStore } from '../store'
import { Button, Panel } from './ui'

export function StepGuide() {
  const bs = useBuildState()
  const requestCamera = useStore((s) => s.requestCamera)
  const done = useMemo(() => STEPS.map((st) => st.done.every((c) => holds(c, bs))), [bs])
  const currentIdx = done.indexOf(false)
  const current = currentIdx >= 0 ? STEPS[currentIdx] : null
  const completed = done.filter(Boolean).length

  return (
    <Panel className="flex min-h-0 flex-col overflow-hidden">
      <header className="border-b border-white/10 px-3 py-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Guided build</h2>
          <span className="text-[11px] text-zinc-400">
            {completed}/{STEPS.length}
          </span>
        </div>
        <div className="mt-1.5 h-1 overflow-hidden rounded bg-white/10">
          <div className="h-full bg-emerald-400 transition-all duration-500" style={{ width: `${(completed / STEPS.length) * 100}%` }} />
        </div>
      </header>

      {current ? (
        <div className="space-y-2 px-3 py-3">
          <div className="text-[11px] font-medium text-sky-300">Step {currentIdx + 1}</div>
          <h3 className="text-sm font-semibold leading-snug">{current.title}</h3>
          <p className="text-xs leading-relaxed text-zinc-300">{current.what}</p>
          <div className="rounded-md bg-amber-500/10 p-2 ring-1 ring-amber-500/20">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">Why it matters</div>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-100/90">{current.why}</p>
          </div>
          <Button onClick={() => requestCamera(current.camera)}>Show me</Button>
        </div>
      ) : (
        <div className="px-3 py-3 text-sm text-emerald-300">Build complete and POST passed. 🎉</div>
      )}

      <ol className="min-h-0 flex-1 space-y-0.5 overflow-y-auto border-t border-white/10 px-2 py-2">
        {STEPS.map((st, i) => (
          <li key={st.id} className={`flex gap-2 rounded px-1.5 py-1 text-[11px] ${i === currentIdx ? 'bg-sky-500/10 text-sky-100' : done[i] ? 'text-zinc-500' : 'text-zinc-400'}`}>
            <span className={`w-4 shrink-0 text-center ${done[i] ? 'text-emerald-400' : ''}`}>{done[i] ? '✓' : i + 1}</span>
            <span className={done[i] ? 'line-through decoration-zinc-600' : ''}>{st.title}</span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}
