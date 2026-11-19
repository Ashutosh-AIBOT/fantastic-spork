import type { Cookie, Session } from 'electron'
import { log } from '../logging'

const keyOf = (c: Pick<Cookie, 'name' | 'domain' | 'path'>): string => `${c.name}|${c.domain ?? ''}|${c.path ?? '/'}`
const stampOf = (c: Pick<Cookie, 'value' | 'expirationDate'>): string => `${c.value}|${c.expirationDate ?? ''}`

/** What a session already holds, by name, domain and path: used to skip a cookie that is already the same. */
export async function cookieIndex(ses: Session): Promise<Map<string, string>> {
  return new Map((await ses.cookies.get({})).map((c) => [keyOf(c), stampOf(c)]))
}

/**
 * Put one cookie into a session exactly as it is (same value, expiry, flags). Returns false when the destination already has it, so copying in both directions
 * settles after one round and never loops. A host-only cookie stays host-only; a domain cookie keeps its domain.
 */
export async function copyCookie(dst: Session, cookie: Cookie, have: ReadonlyMap<string, string>): Promise<boolean> {
  if (have.get(keyOf(cookie)) === stampOf(cookie)) return false
  const host = (cookie.domain ?? '').replace(/^\./, '')
  const details = {
    url: `${cookie.secure ? 'https' : 'http'}://${host}${cookie.path || '/'}`, name: cookie.name, value: cookie.value, path: cookie.path || '/',
    secure: Boolean(cookie.secure), httpOnly: Boolean(cookie.httpOnly),
    expirationDate: !cookie.session && (cookie.expirationDate ?? 0) > 0 ? cookie.expirationDate : undefined,
    sameSite: (cookie.sameSite as 'no_restriction' | 'lax' | 'strict' | 'unspecified') ?? 'no_restriction'
  }
  try { await dst.cookies.set({ ...details, domain: cookie.domain?.startsWith('.') ? cookie.domain : undefined }); return true } catch {
    try { await dst.cookies.set(details); return true } catch (err) { log.warn('google-session-sync: skipped cookie', { name: cookie.name, domain: cookie.domain, err: String(err) }); return false }
  }
}
