/** True for an address a public page can never be at: loopback, private, link-local (the cloud metadata address included), carrier, multicast, unspecified, unique-local. */
export function isPrivateAddress(ip: string): boolean {
  const a = ip.trim().toLowerCase().replace(/^\[|\]$/g, '')
  const v4 = /^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(a)
  if (v4) { const [p, q] = [Number(v4[1]), Number(v4[2])]; return p === 0 || p === 10 || p === 127 || (p === 100 && q >= 64 && q <= 127) || (p === 169 && q === 254) || (p === 172 && q >= 16 && q <= 31) || (p === 192 && q === 168) || (p === 192 && q === 0) || p >= 224 }
  if (a.includes(':')) return a === '::' || a === '::1' || /^f[cd]/.test(a) || /^fe[89ab]/.test(a) || a.startsWith('ff') || /^::ffff:/.test(a)
  return true // not an address at all: never trust it
}
/** The URL as an object when it is http(s) with a host; null otherwise. */
export function webUrl(url: string): URL | null { try { const u = new URL(url); return /^https?:$/.test(u.protocol) && u.hostname ? u : null } catch { return null } }
/** Throws unless the URL is http(s) and every address its host resolves to is public (a literal address is checked as it is). */
export async function assertPublic(url: string, resolve: (host: string) => Promise<string[]>): Promise<URL> {
  const u = webUrl(url); if (!u) throw new Error('Only http and https links can be read.')
  const host = u.hostname.replace(/^\[|\]$/g, ''); const literal = /^[\d.]+$/.test(host) || host.includes(':')
  const addrs = literal ? [host] : await resolve(host)
  if (!addrs.length || addrs.some(isPrivateAddress)) throw new Error('That address is private or local, so it is not read.')
  return u
}
