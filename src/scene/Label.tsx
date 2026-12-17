import { Html } from '@react-three/drei'
import type { ReactNode } from 'react'
import type { Vec3 } from '../types/schema'

const TONES = {
  part: 'bg-zinc-900/85 text-zinc-100 ring-zinc-600',
  ok: 'bg-emerald-950/90 text-emerald-200 ring-emerald-500',
  warn: 'bg-amber-950/90 text-amber-200 ring-amber-500',
  bad: 'bg-rose-950/90 text-rose-200 ring-rose-500',
  info: 'bg-sky-950/90 text-sky-200 ring-sky-500',
}

/** Screen-space DOM label pinned to a 3D point. Kept below the HUD's z-index. */
export function Label({ position, tone = 'part', children }: { position?: Vec3; tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 select-none ${TONES[tone]}`}>{children}</div>
    </Html>
  )
}
