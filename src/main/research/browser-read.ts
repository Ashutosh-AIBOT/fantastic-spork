import { sanitizeDataNote } from '../knowledge/research-gate'
import { extractText, pageDate, type Page } from './read-page'
import { assertPublic } from './ssrf'

export type EscalationReason = 'http-403' | 'http-blocked' | 'empty-body' | 'spa-shell'

export interface EscalationCheck {
  escalate: boolean
  reason?: EscalationReason
}

export interface BrowserReadResult extends Page {
  via: 'playwright' | 'stagehand'
  sanitizedNote: string
}

export interface BrowserPageHandle {
  goto: (url: string, opts?: { waitUntil?: string; timeout?: number }) => Promise<void>
  content: () => Promise<string>
  title?: () => Promise<string>
  evaluate?: <T>(fn: () => T) => Promise<T>
  close: () => Promise<void>
}

export interface BrowserContextHandle {
  newPage: () => Promise<BrowserPageHandle>
  close: () => Promise<void>
}

export interface BrowserHandle {
  newContext: (opts?: Record<string, unknown>) => Promise<BrowserContextHandle>
  close: () => Promise<void>
}

export interface BrowserReadDeps {
  resolve: (host: string) => Promise<string[]>
  now?: () => number
  timeoutMs?: number
  /** Optional Stagehand/MCP extractor (preferred when present). */
  stagehandExtract?: (url: string, signal?: AbortSignal) => Promise<{ title: string; text: string; sourceDate?: number | null } | null>
  /** Optional Playwright launcher override (for tests or custom browser pools). */
  launchBrowser?: () => Promise<BrowserHandle>
}

const SPA_SHELL_RE = /(<div\s+id=["'](?:root|app|__next|__nuxt)["'][^>]*>\s*<\/div>|enable\s+javascript|you\s+need\s+to\s+enable\s+javascript|loading\.\.\.)/i

/** Determines whether an HTTP fetch result failed or returned an empty/SPA shell needing browser escalation. */
export function needsBrowserEscalation(input: { status?: number; html?: string; extractedText?: string; error?: string }): EscalationCheck {
  if (input.status === 403 || input.status === 401) return { escalate: true, reason: 'http-403' }
  if (input.status === 429 || input.status === 503) return { escalate: true, reason: 'http-blocked' }
  if (input.error && /\b(403|401|429|503)\b/.test(input.error)) {
    return { escalate: true, reason: /\b403|401\b/.test(input.error) ? 'http-403' : 'http-blocked' }
  }
  const text = (input.extractedText ?? '').trim()
  const html = (input.html ?? '').trim()
  if (!text && !html) return { escalate: true, reason: 'empty-body' }
  if (text.length < 120 && (SPA_SHELL_RE.test(html) || html.length > 1500)) {
    return { escalate: true, reason: 'spa-shell' }
  }
  if (text.length < 40) return { escalate: true, reason: 'empty-body' }
  return { escalate: false }
}

async function defaultLaunchPlaywright(): Promise<BrowserHandle> {
  const modName = 'playwright'
  const pw = (await import(/* @vite-ignore */ modName)) as {
    chromium?: { launch: (o: Record<string, unknown>) => Promise<BrowserHandle> }
  }
  if (!pw?.chromium?.launch) throw new Error('Playwright chromium launcher is unavailable.')
  return pw.chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
}

/**
 * Isolated Chromium/Playwright (or Stagehand) escalation for public URLs when HTTP fetch returns 403/empty/SPA.
 * Enforces SSRF public-IP check, ephemeral incognito context, timeout, and DATA_NOTE sanitization.
 */
export async function browserReadPage(url: string, deps: BrowserReadDeps, signal?: AbortSignal): Promise<BrowserReadResult> {
  const now = deps.now ?? Date.now
  const u = await assertPublic(url, deps.resolve)
  if (signal?.aborted) throw new Error('aborted')

  if (deps.stagehandExtract) {
    const sh = await deps.stagehandExtract(u.href, signal)
    if (sh && sh.text.trim().length > 0) {
      const safeTitle = sanitizeDataNote(sh.title, 300)
      const safeText = sanitizeDataNote(sh.text, 40_000)
      return {
        url: u.href,
        title: safeTitle,
        text: safeText,
        sourceDate: sh.sourceDate ?? null,
        fetchedAt: now(),
        bytes: safeText.length,
        truncated: false,
        via: 'stagehand',
        sanitizedNote: `[DATA_NOTE] ${safeTitle}\n${safeText}`
      }
    }
  }

  const launch = deps.launchBrowser ?? defaultLaunchPlaywright
  const browser = await launch()
  let context: BrowserContextHandle | null = null
  let page: BrowserPageHandle | null = null

  try {
    context = await browser.newContext({ javaScriptEnabled: true, ignoreHTTPSErrors: false })
    page = await context.newPage()
    const timeout = deps.timeoutMs ?? 20_000
    await page.goto(u.href, { waitUntil: 'domcontentloaded', timeout })
    if (signal?.aborted) throw new Error('aborted')
    const html = await page.content()
    const extracted = extractText(html)
    const pageTitle = extracted.title || (page.title ? await page.title() : '')
    const safeTitle = sanitizeDataNote(pageTitle, 300)
    const safeText = sanitizeDataNote(extracted.text, 40_000)
    if (!safeText) throw new Error('Browser escalation returned empty page content.')
    return {
      url: u.href,
      title: safeTitle,
      text: safeText,
      sourceDate: pageDate(html),
      fetchedAt: now(),
      bytes: html.length,
      truncated: safeText.length >= 40_000,
      via: 'playwright',
      sanitizedNote: `[DATA_NOTE] ${safeTitle}\n${safeText}`
    }
  } finally {
    await page?.close().catch(() => undefined)
    await context?.close().catch(() => undefined)
    await browser.close().catch(() => undefined)
  }
}
