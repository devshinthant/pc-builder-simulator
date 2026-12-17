import type { ComponentProps, ReactNode } from 'react'

export function Panel({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`pointer-events-auto rounded-xl bg-zinc-900/85 ring-1 ring-white/10 backdrop-blur shadow-xl ${className}`}>{children}</section>
}

const VARIANTS = {
  primary: 'bg-sky-500 text-zinc-950 hover:bg-sky-400',
  ghost: 'bg-white/5 text-zinc-200 hover:bg-white/10 ring-1 ring-white/10',
  danger: 'bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 ring-1 ring-rose-500/40',
  go: 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400',
}

export function Button({ variant = 'ghost', className = '', ...props }: ComponentProps<'button'> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded bg-white/10 px-1 py-px font-mono text-[10px] text-zinc-300">{children}</kbd>
}
