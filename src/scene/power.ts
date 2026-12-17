import { useStore } from '../store'

/** Fans spin whenever the board actually received power (even if POST then halts). */
export const useFansOn = () => useStore((s) => s.power.status !== 'off' && !!s.power.result?.powered)

/** RGB only lights on a successful POST. */
export const useRgbOn = () => useStore((s) => s.power.status === 'done' && !!s.power.result?.ok)
