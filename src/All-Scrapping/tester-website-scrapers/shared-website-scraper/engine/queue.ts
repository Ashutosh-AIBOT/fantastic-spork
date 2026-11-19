export type Priority = 'manual' | 'scheduled'

/** Runs jobs a few at a time: a manual run goes before scheduled ones. Per-host politeness is in the fetcher; this only caps how many sites run at once. */
export function createRunQueue<J>(run: (job: J) => Promise<void>, maxConcurrent = 4) {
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
