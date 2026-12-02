import { createHash } from 'node:crypto'
import { scoreFieldCriteria, type FieldScoreInput, type FieldScoreResult } from './field-criteria'

/**
 * The cleaning gates (plan v4 §E), each with a version so a rule change re-checks only what it touches.
 * G1 Valid — real content, a real address, a sane date; never an error / login / consent page; HTML, hidden text and
 *            control characters stripped (also defends agents against instructions hidden in pages, §K).
 * G2 Same  — the same item again (canonical URL / content hash) becomes a version, the same event on another site
 *            joins its story (SimHash of the title).
 * G3 Noise — boilerplate ("appeared first on…", "read more"), lines a site repeats on every item, too-short text.
 */
export const GATE_V = { G1: 1, G2: 1, G3: 1, G5: 1 } as const

const TRACKING = /^(utm_[a-z]+|fbclid|gclid|mc_cid|mc_eid|ref|ref_src|cmpid|igshid|spm|_hsenc|_hsmi)$/i
const BAD_PAGE = /^(access denied|forbidden|page not found|404|not found|error|sign in|log ?in|login|subscribe to continue|are you a robot|just a moment|attention required|captcha|cookies?( policy| settings)?|enable javascript)\b/i
const BOILER = [
  /\bthe post .{0,200}? appeared first on .{0,120}?[.!]?$/i,
  /\b(read more|continue reading|click here|full story|keep reading)\s*(»|›|…|\.\.\.|→)?\s*$/i,
  /\[\s*(…|\.\.\.)\s*\]\s*$/,
  /^advertisement\s*/i
]

/** A stable address for the same page: no tracking parameters, no fragment, lower-case host, no trailing slash. */
export function canonicalUrl(raw: string): string | null {
  let u: URL
  try { u = new URL(raw.trim()) } catch { return null }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  u.hash = ''
  u.hostname = u.hostname.toLowerCase().replace(/^www\./, '')
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k)
  u.searchParams.sort()
  if (u.pathname.length > 1 && u.pathname.endsWith('/')) u.pathname = u.pathname.replace(/\/+$/, '')
  return u.toString()
}

/** Plain text: no tags, scripts, styles, comments, zero-width / control characters; spaces collapsed. */
export function cleanText(raw: string | null | undefined): string {
  if (!raw) return ''
  return raw
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*(display\s*:\s*none|visibility\s*:\s*hidden|aria-hidden\s*=\s*"true")[^>]*>[\s\S]*?<\/[a-z0-9]+>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[​-‏‪-‮⁠-⁤﻿]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** G3: boilerplate removed from a snippet. */
export function stripBoilerplate(text: string): string {
  let t = text
  for (const re of BOILER) t = t.replace(re, '').trim()
  return t
}

export const hashOf = (s: string): string => createHash('sha256').update(s).digest('hex').slice(0, 32)

/** G1 verdict for an item. */
export function validItem(i: { title: string; url: string }): { ok: true } | { ok: false; reason: string } {
  const title = cleanText(i.title)
  if (title.length < 3) return { ok: false, reason: 'no real title' }
  if (BAD_PAGE.test(title)) return { ok: false, reason: `looks like an error / login / consent page ("${title.slice(0, 40)}")` }
  if (!canonicalUrl(i.url)) return { ok: false, reason: 'not a web address' }
  return { ok: true }
}

const FAR_PAST = Date.UTC(1990, 0, 1)
/** Event time: the site's date when sane (not before 1990, not more than a day in the future), else when we saw it. */
export function publishedOf(raw: string | null | undefined, seenAt: number): { at: number; conf: 'site' | 'fallback' } {
  const t = raw ? Date.parse(raw) : NaN
  if (Number.isFinite(t) && t >= FAR_PAST && t <= seenAt + 86_400_000) return { at: t, conf: 'site' }
  return { at: seenAt, conf: 'fallback' }
}

const STOP = new Set('a an the and or of to in on for at by with from is are was were be been as it its this that these those after over new says said will can how why what who live update updates video watch'.split(' '))
const tokens = (s: string): string[] => cleanText(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w))

/** 64-bit SimHash of a title (word unigrams + bigrams), as 16 hex characters. Near-identical titles differ in few bits. */
export function simhash(title: string): string {
  const w = tokens(title)
  const feats = [...w, ...w.slice(1).map((x, i) => `${w[i]} ${x}`)]
  const v = new Array<number>(64).fill(0)
  for (const f of feats) {
    const h = createHash('md5').update(f).digest()
    for (let b = 0; b < 64; b += 1) v[b]! += (h[b >> 3]! >> (b & 7)) & 1 ? 1 : -1
  }
  let hi = 0n
  for (let b = 0; b < 64; b += 1) if (v[b]! > 0) hi |= 1n << BigInt(b)
  return hi.toString(16).padStart(16, '0')
}

const pop32 = (x: number): number => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24 }
/** Bits that differ between two 16-hex SimHashes (two 32-bit halves: fast, no BigInt). */
export function hamming(a: string, b: string): number {
  return pop32((parseInt(a.slice(0, 8), 16) ^ parseInt(b.slice(0, 8), 16)) >>> 0) + pop32((parseInt(a.slice(8, 16), 16) ^ parseInt(b.slice(8, 16), 16)) >>> 0)
}

/** Titles of the same event: SimHash within 10 bits and at least half the words shared. `aWords` may be passed in when one title is compared with many. */
export function sameStory(a: { title: string; simhash: string }, b: { title: string; simhash: string }, aWords?: ReadonlySet<string>): boolean {
  if (hamming(a.simhash, b.simhash) > 10) return false
  const ta = aWords ?? new Set(tokens(a.title)); const tb = new Set(tokens(b.title))
  let shared = 0; for (const t of ta) if (tb.has(t)) shared++
  return shared / Math.max(1, Math.min(ta.size, tb.size)) >= 0.5
}

/** A metric like "10000+ searches" or "3.9M views" as a number. */
export function metricNumber(value: string | undefined): number | null {
  if (!value) return null
  const m = /([\d.,]+)\s*([kmb])?/i.exec(value.replace(/,/g, ''))
  if (!m) return null
  const n = Number(m[1]); if (!Number.isFinite(n)) return null
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] ?? '').toLowerCase() as 'k' | 'm' | 'b'] ?? 1
  return n * mult
}

/** G5 field-specific domain importance adjustment. */
export function fieldScoreOf(input: FieldScoreInput): FieldScoreResult {
  return scoreFieldCriteria(input)
}

export { tokens as wordsOf }
