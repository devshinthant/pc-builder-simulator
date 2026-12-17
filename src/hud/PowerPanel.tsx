import type { PostCode } from '../types/schema'
import { useStore } from '../store'
import { Button, Panel } from './ui'

const LEDS: { code: PostCode; color: string }[] = [
  { code: 'CPU', color: 'bg-rose-500' },
  { code: 'DRAM', color: 'bg-amber-400' },
  { code: 'VGA', color: 'bg-zinc-100' },
  { code: 'BOOT', color: 'bg-emerald-400' },
]

export function PowerPanel() {
  const power = useStore((s) => s.power)
  const powerOn = useStore((s) => s.powerOn)
  const resetPower = useStore((s) => s.resetPower)
  const r = power.result
  // An unpowered board shows its (non-)result immediately: nothing to wait for.
  const settled = power.status === 'done' || (power.status === 'booting' && r && !r.powered)

  return (
    <Panel className="space-y-2 p-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Power / POST</h2>
        <div className="flex gap-1.5" aria-label="Debug LEDs">
          {LEDS.map((l) => {
            const lit = settled && r?.haltedAt === l.code
            return (
              <div key={l.code} className="flex flex-col items-center gap-0.5">
                <span className={`size-2 rounded-full ${lit ? `${l.color} shadow-[0_0_8px_currentColor]` : 'bg-zinc-700'} ${power.status === 'booting' && r?.powered ? 'animate-pulse' : ''}`} />
                <span className="text-[8px] text-zinc-500">{l.code}</span>
              </div>
            )
          })}
        </div>
      </div>

      {power.status === 'off' ? (
        <Button variant="go" className="w-full py-2 text-sm" onClick={powerOn}>
          ⏻ Power On
        </Button>
      ) : !settled ? (
        <div className="rounded-md bg-sky-500/10 p-2 text-xs text-sky-200">Fans spinning up… running POST</div>
      ) : (
        <div className="space-y-2">
          {r?.ok ? (
            <div className="rounded-md bg-emerald-500/15 p-2 text-xs text-emerald-200 ring-1 ring-emerald-500/30">POST passed. Booting to firmware setup.</div>
          ) : (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-rose-200">{r?.powered ? `POST halted at ${r.haltedAt}` : 'No power'}</div>
              <ul className="max-h-40 space-y-1.5 overflow-y-auto">
                {r?.issues.map((i, n) => (
                  <li key={n} className="rounded-md bg-rose-500/10 p-2 ring-1 ring-rose-500/20">
                    <div className="text-[11px] text-rose-100">
                      <span className="mr-1 rounded bg-rose-500/30 px-1 text-[9px] font-semibold">{i.code}</span>
                      {i.message}
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-400">Fix: {i.fix}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {r?.notes.map((n, i) => (
            <div key={i} className="rounded-md bg-white/5 p-2 text-[11px] text-zinc-300">
              ℹ {n}
            </div>
          ))}
          <Button className="w-full" onClick={resetPower}>
            Power off
          </Button>
        </div>
      )}
    </Panel>
  )
}
