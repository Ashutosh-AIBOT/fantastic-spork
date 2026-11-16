/** Owns timers and cleanup callbacks so quit, card delete and suite destroy can stop everything. */
export class Disposables {
  private readonly items = new Set<() => void>()
  private disposed = false

  /** Register a cleanup. Returns a function that runs it now and forgets it. If already disposed it runs at once. */
  add(cleanup: () => void): () => void {
    if (this.disposed) { cleanup(); return () => undefined }
    let done = false
    const run = (): void => { if (done) return; done = true; this.items.delete(run); cleanup() }
    this.items.add(run)
    return run
  }

  interval(fn: () => void, ms: number): () => void {
    const id = setInterval(fn, ms)
    return this.add(() => clearInterval(id))
  }

  timeout(fn: () => void, ms: number): () => void {
    const id = setTimeout(() => { remove(); fn() }, ms)
    const remove = this.add(() => clearTimeout(id))
    return remove
  }

  get size(): number { return this.items.size }

  /** Run every cleanup once. One failing cleanup never stops the others. Safe to call again. */
  dispose(): void {
    this.disposed = true
    for (const run of [...this.items]) {
      try { run() } catch { /* keep disposing */ }
    }
    this.items.clear()
  }
}
