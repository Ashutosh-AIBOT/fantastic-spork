export class FetchTimeoutError extends Error {
  constructor(public readonly url: string, public readonly ms: number) {
    super(`Request timed out after ${ms} ms`)
    this.name = 'FetchTimeoutError'
  }
}

export interface FetchWithTimeoutInit extends RequestInit {
  /** Default 15 000 ms. */
  timeoutMs?: number
  fetchImpl?: typeof fetch
}

/**
 * fetch with a hard time limit that also honours the caller's own cancel signal.
 * Timeout rejects with FetchTimeoutError; a caller cancel rejects with the usual AbortError.
 */
export async function fetchWithTimeout(url: string, init: FetchWithTimeoutInit = {}): Promise<Response> {
  const { timeoutMs = 15_000, fetchImpl = fetch, signal: outer, ...rest } = init
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; controller.abort() }, timeoutMs)
  const onOuter = (): void => controller.abort()
  if (outer?.aborted) controller.abort()
  else outer?.addEventListener('abort', onOuter, { once: true })
  try {
    return await fetchImpl(url, { ...rest, signal: controller.signal })
  } catch (err) {
    if (timedOut) throw new FetchTimeoutError(url, timeoutMs)
    throw err
  } finally {
    clearTimeout(timer)
    outer?.removeEventListener('abort', onOuter)
  }
}
