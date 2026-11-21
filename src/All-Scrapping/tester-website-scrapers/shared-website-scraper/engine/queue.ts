export type Priority = 'manual' | 'scheduled'
/** How many different websites are read at the same moment (8 gave about 21 a minute; 50 made lookups time out on this machine, so 16 is the safe level). Each website is still read at most once every 2 s, so more parallel sites never means more load on one site. */
export const PARALLEL_SITES = 16

/** Runs jobs a few at a time: a manual run goes before scheduled ones. Per-host politeness is in the fetcher; this only caps how many sites run at once. */
export function createRunQueue<J>(run: (job: J) => Promise<void>, maxConcurrent = PARALLEL_SITES) {
  const manual: J[] = []
  const scheduled: J[] = []
  let active = 0
  let stopped = false
  let waiters: Array<() => void> = []
  const settle = (): void => { if (active === 0 && manual.length + scheduled.length === 0) { const w = waiters; waiters = []; w.forEach((f) => f()) } }
  const pump = (): void => {
    while (!stopped && active < maxConcurrent) {
      const job = manual.shift() ?? scheduled.shift()
      if (job === undefined) break
      active++
      void run(job).catch(() => undefined).finally(() => { active--; pump(); settle() })
    }
    settle()
  }
  return {
    enqueue(job: J, priority: Priority = 'scheduled'): void { (priority === 'manual' ? manual : scheduled).push(job); pump() },
    size: (): number => manual.length + scheduled.length + active,
    /** Resolves when nothing is waiting or running. */
    idle: (): Promise<void> => new Promise((resolve) => { if (active === 0 && manual.length + scheduled.length === 0) resolve(); else waiters.push(resolve) }),
    /** Drop everything that has not started (app quit). Running jobs finish. */
    stop(): void { stopped = true; manual.length = 0; scheduled.length = 0; settle() }
  }
}
