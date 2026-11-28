import { readerUserAgent } from '../../../../shared/scraper-contact'
import type { PoliteHttp } from '../types'
import type { RateLimiter } from './rate-limit'

const MAX_RETRY_AFTER_MS = 60_000
const MAX_BODY = 2_000_000
/** A site may ask for more than the default, never more than this. */
const HARD_MAX_BODY = 25_000_000

/** Retry-After delta-seconds, or an HTTP-date; clamped to [0, 60s]. */
export function retryDelayMs(header: string, now: () => number = Date.now): number {
  const seconds = Number(header)
  const ms = Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : Date.parse(header) - now()
  return Number.isFinite(ms) ? Math.min(Math.max(0, ms), MAX_RETRY_AFTER_MS) : 0
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new Error('aborted')); return }
    const t = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve() }, ms)
    const onAbort = () => { clearTimeout(t); reject(new Error('aborted')) }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export class BodyTooLargeError extends Error {
  constructor() { super('body too large'); this.name = 'BodyTooLargeError' }
}

/** Read at most MAX_BODY bytes; cancel the stream as soon as the limit is passed. */
export async function readLimited(res: Response, max = MAX_BODY, truncate = false): Promise<string> {
  const declared = Number(res.headers.get('content-length'))
  if (!truncate && Number.isFinite(declared) && declared > max) throw new BodyTooLargeError()
  if (!res.body) return ''
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let out = ''
  let bytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    if (bytes > max) { await reader.cancel(); if (truncate) return out + decoder.decode(value.subarray(0, Math.max(0, max - (bytes - value.byteLength)))); throw new BodyTooLargeError() } // a page is read as far as the limit (the headlines are at the top); a feed or an API answer is not cut
    out += decoder.decode(value, { stream: true })
  }
  return out + decoder.decode()
}

/** The raw GET path: rate-limited and bounded, but it never consults robots.txt.
 * createRobots must be given this, not the robots-checked fetcher, to avoid recursion. */
export function createRawFetcher(deps: {
  limiter: RateLimiter
  fetchImpl?: typeof fetch
  now?: () => number
  contact?: string
}): PoliteHttp {
  const fetchImpl = deps.fetchImpl ?? fetch
  const userAgent = readerUserAgent(deps.contact)
  return {
    async get(url, opts = {}) {
      const release = await deps.limiter.take(new URL(url).hostname, opts.signal)
      try {
        let last: unknown
        for (let attempt = 0; attempt < 3; attempt++) {
          if (opts.signal?.aborted) throw new Error('aborted')
          const controller = new AbortController()
          const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000)
          const onAbort = () => controller.abort()
          opts.signal?.addEventListener('abort', onAbort, { once: true })
          try {
            const res = await fetchImpl(url, {
              method: 'GET',
              headers: { 'User-Agent': userAgent, Accept: '*/*', ...opts.headers },
              signal: controller.signal, redirect: 'follow'
            })
            const body = await readLimited(res, Math.min(opts.maxBytes ?? MAX_BODY, HARD_MAX_BODY), opts.truncate === true)
            const retryAfter = res.headers.get('retry-after')
            const blocked = { status: res.status, body: '', finalUrl: res.url, contentType: '' }
            if (res.status === 403 || (res.status === 429 && !retryAfter)) return blocked
            if ((res.status === 429 || res.status === 503) && retryAfter) {
              last = new Error(`HTTP ${res.status}`)
              clearTimeout(timer); opts.signal?.removeEventListener('abort', onAbort)
              if (attempt === 2) return blocked
              await sleep(retryDelayMs(retryAfter, deps.now), opts.signal)
              continue
            }
            if (res.ok) return { status: res.status, body, finalUrl: res.url, contentType: res.headers.get('content-type') ?? '', etag: res.headers.get('etag') ?? undefined, lastModified: res.headers.get('last-modified') ?? undefined }
            // 4xx (except the 429+Retry-After case handled above) is terminal: never retry.
            if (res.status < 500) return blocked
            last = new Error(`HTTP ${res.status}`)
          } catch (e) {
            if (e instanceof BodyTooLargeError) throw e
            if (opts.signal?.aborted) throw e
            last = e
          } finally { clearTimeout(timer); opts.signal?.removeEventListener('abort', onAbort) }
          if (attempt < 2) await sleep(400 * 2 ** attempt, opts.signal)
        }
        throw last instanceof Error ? last : new Error(String(last))
      } finally { release() }
    }
  }
}
