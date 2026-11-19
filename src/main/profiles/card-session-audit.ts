import { session as electronSession, webContents, type Cookie, type Session } from 'electron'
import { log } from '../logging'
import { cardSessions, googleAccountsIn, googleSourceOf, partitionForCardWeb, type CardRef } from './card-web-sync'
import { isGoogleCookieDomain, syncGoogleCookiesBetween } from './google-session-sync'

export interface AuditCheck { name: string; ok: boolean; detail: string }

const same = (a: Cookie, b?: Cookie): boolean => Boolean(b) && a.value === b!.value && (a.hostOnly ?? false) === (b!.hostOnly ?? false) && a.secure === b!.secure && a.httpOnly === b!.httpOnly && (a.sameSite ?? '') === (b!.sameSite ?? '') && (a.session ? Boolean(b!.session) : Math.round(a.expirationDate ?? 0) === Math.round(b!.expirationDate ?? 0))
const key = (c: Cookie): string => `${c.name}|${c.domain ?? ''}|${c.path ?? '/'}`
const googleOf = async (s: Session): Promise<Map<string, Cookie>> => new Map((await s.cookies.get({})).filter((c) => isGoogleCookieDomain(c.domain ?? '')).map((c) => [key(c), c]))

/** Which cookies of `from` are missing or different in `to` (Google cookies only, by name; values are never logged). */
async function difference(from: Session, to: Session): Promise<string[]> {
  const have = await googleOf(to); const bad: string[] = []
  for (const [k, c] of await googleOf(from)) if (!same(c, have.get(k))) bad.push(k.split('|')[0])
  return bad
}

/**
 * Self-test of the copy with the real session engine: a few Google-looking cookies of every kind (domain, host-only, session, expiring, HttpOnly, SameSite) are put in a
 * stand-in profile, copied into stand-in card sessions the way a real card is seeded, and every cookie must arrive exactly as it was, nothing may be copied twice, and a change
 * made in a card tab must reach the profile. Uses in-memory sessions only, touches no real data.
 */
export async function auditCopyEngine(): Promise<AuditCheck[]> {
  const profile = electronSession.fromPartition('audit-profile'); const cards = ['audit-web', 'audit-slack', 'audit-teams', 'audit-whatsapp']
  const soon = Math.floor(Date.now() / 1000) + 3600 * 24 * 300
  const put = (name: string, value: string, o: Partial<Parameters<Session['cookies']['set']>[0]>): Promise<void> => profile.cookies.set({ url: 'https://accounts.google.com/', name, value, secure: true, ...o })
  const checks: AuditCheck[] = []
  try {
    await put('SID', 'v-sid', { domain: '.google.com', path: '/', httpOnly: true, sameSite: 'no_restriction', expirationDate: soon })
    await put('__Secure-1PSID', 'v-psid', { domain: '.google.com', path: '/', httpOnly: true, sameSite: 'no_restriction', expirationDate: soon })
    await put('NID', 'v-nid', { domain: '.google.com', path: '/', httpOnly: true, sameSite: 'lax' })
    await put('__Host-GAPS', 'v-gaps', { path: '/', httpOnly: true, sameSite: 'lax', expirationDate: soon })
    await put('LSOLH', 'v-lsolh', { path: '/_/bscframe', httpOnly: true, sameSite: 'strict', expirationDate: soon })
    const first = await Promise.all(cards.map((c) => syncGoogleCookiesBetween('audit-profile', c)))
    checks.push({ name: 'every card session receives every Google cookie', ok: first.every((n) => n === 5), detail: `copied ${first.join(', ')} of 5 into each of ${cards.length} sessions` })
    for (const c of cards) { const bad = await difference(profile, electronSession.fromPartition(c)); checks.push({ name: `${c}: cookies arrive exactly as they are`, ok: bad.length === 0, detail: bad.length ? `different or missing: ${bad.join(', ')}` : 'value, domain/host-only, path, flags and expiry identical' }) }
    const again = await Promise.all(cards.map((c) => syncGoogleCookiesBetween('audit-profile', c)))
    checks.push({ name: 'a second copy changes nothing (no endless copying)', ok: again.every((n) => n === 0), detail: `changed ${again.join(', ')}` })
    await electronSession.fromPartition(cards[0]).cookies.set({ url: 'https://accounts.google.com/', name: 'SID', value: 'v-sid-refreshed', domain: '.google.com', path: '/', secure: true, httpOnly: true, sameSite: 'no_restriction', expirationDate: soon })
    const back = await syncGoogleCookiesBetween(cards[0], 'audit-profile')
    checks.push({ name: 'a login or refresh made in a card tab reaches the profile', ok: back >= 1 && (await googleOf(profile)).get('SID|.google.com|/')?.value === 'v-sid-refreshed', detail: `${back} cookie(s) copied back` })
  } catch (err) { checks.push({ name: 'copy engine ran', ok: false, detail: String(err).slice(0, 160) }) } finally {
    for (const s of ['audit-profile', ...cards]) await electronSession.fromPartition(s).clearStorageData({ storages: ['cookies'] }).catch(() => undefined)
  }
  return checks
}

/** For each real card: does its web session (and each platform session) hold the profile's Google login, and which open tabs use which of the card's sessions? Counts and host names only. */
export async function auditCards(cards: CardRef[]): Promise<AuditCheck[]> {
  const out: AuditCheck[] = []; const known = new Map<Session, string>()
  for (const c of cards) for (const p of cardSessions(c.id)) known.set(electronSession.fromPartition(p), p)
  for (const c of cards.filter((x) => x.profileId)) {
    const src = electronSession.fromPartition(await googleSourceOf(c.profileId!)); const have = (await googleOf(src)).size
    if (have === 0) { out.push({ name: `card ${c.id}: profile Google login`, ok: false, detail: `the profile ${c.profileId} has no Google login yet (sign in to Google in the profile)` }); continue }
    for (const p of cardSessions(c.id)) { const bad = await difference(src, electronSession.fromPartition(p)); out.push({ name: `card ${c.id}: ${p.split('-').pop()} session has the profile's Google login`, ok: bad.length === 0, detail: bad.length ? `${bad.length} of ${have} cookies different or missing` : `${have} cookies identical` }) }
    const accounts = await googleAccountsIn(partitionForCardWeb(c.id)); out.push({ name: `card ${c.id}: Google accepts the web session`, ok: (accounts ?? 0) > 0, detail: accounts === null ? 'Google could not be asked' : `Google lists ${accounts} account(s)` })
  }
  const tabs = webContents.getAllWebContents().filter((w) => /^https?:/.test(w.getURL()))
  for (const w of tabs) { const p = known.get(w.session); let host = ''; try { host = new URL(w.getURL()).hostname } catch { /* none */ } out.push({ name: `open tab ${host}`, ok: Boolean(p), detail: p ? `uses the card session ${p}` : 'uses a session that belongs to no card (profile-level or utility tab)' }) }
  return out
}

/** Every check, for the screen: the copy engine's self-test, then each card and open tab. */
export async function runSessionAudit(cards: CardRef[]): Promise<AuditCheck[]> {
  return [...(await auditCopyEngine()), ...(await auditCards(cards))]
}

/** Log the self-test (always) and, when cards are given, the card audit. */
export async function logSessionAudit(cards?: CardRef[]): Promise<void> {
  const copy = await auditCopyEngine(); const bad = copy.filter((c) => !c.ok)
  log[bad.length ? 'warn' : 'info']('session copy self-test', { ok: bad.length === 0, checks: copy.length, failed: bad })
  if (cards) for (const c of await auditCards(cards)) log[c.ok ? 'info' : 'warn']('card session audit', c)
}
