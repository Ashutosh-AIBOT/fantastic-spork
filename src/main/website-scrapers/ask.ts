import type { ScraperRun, ScraperSiteDetail } from '../../shared/contracts/ipc'

/** The person's AI for an answer; with a project id the key of that card is used first, then the global key. */
export type SiteChat = (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, projectId?: string) => Promise<string | null>
export interface SiteItem { title: string; url: string; publishedAt: string | null; fetchedAt: string; snippet: string; metric?: { label: string; value: string }; rank?: number; tag?: string }
export interface AskCtx {
  message: string
  detail: ScraperSiteDetail; items: readonly SiteItem[]; runs: readonly ScraperRun[]
  /** Actions the agent may take on this website (the same ones the control page has). */
  act: { runNow: () => Promise<void>; setOn: (on: boolean) => Promise<void>; setTimes: (n: number) => Promise<void> }
  chat?: SiteChat; now?: number
}

const ago = (t: number | null | undefined, now: number): string => { if (!t) return 'never'; const m = Math.round((now - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }
const when = (t: number, now: number): string => { const m = Math.round((t - now) / 60000); return m <= 0 ? 'due now' : m < 60 ? `in ${m} min` : m < 1440 ? `in ${Math.round(m / 60)} h` : `in ${Math.round(m / 1440)} d` }
const list = (items: readonly SiteItem[], n: number): string => items.slice(0, n).map((i) => `• ${i.rank ? `#${i.rank} ` : ''}${i.title}${i.metric ? ` — ${i.metric.value} ${i.metric.label}` : ''}${i.tag ? ` [${i.tag}]` : ''} (${(i.publishedAt ?? i.fetchedAt).slice(0, 10)}) ${i.url}`).join('\n')

/** What is known about the website, as plain lines: numbers, health, schedule, the last reads and the newest items. The only things the agent may speak from. */
export function factsOf(c: Pick<AskCtx, 'detail' | 'items' | 'runs'>, now: number): string {
  const d = c.detail; const s = d.stats
  return [`Website: ${d.name} (${d.host}), ${d.on ? 'switched on' : 'switched off'}${d.running ? ', being read now' : ''}.`,
    d.reason ? `It is NOT read: ${d.reason}` : d.note ? `What it gives: ${d.note}.` : '',
    `Health: ${d.health.health}${d.health.reason ? ` (${d.health.reason})` : ''}. Stored items: ${s?.total ?? d.itemCount}. New today: ${s?.new7d[0] ?? 0}; new in 7 days: ${(s?.new7d ?? []).reduce((a, b) => a + b, 0)}.`,
    `Last read ${ago(d.lastRun?.at, now)}${d.lastRun ? ` (${d.lastRun.outcome}, ${d.lastRun.items} items, ${d.lastRun.newItems} new${d.lastRun.reason ? `, ${d.lastRun.reason}` : ''})` : ''}. Next read ${d.on ? when(d.nextRunAt, now) : 'none (off)'}. Reads a day: ${d.rule.timesPerDay}${d.adaptive ? ' (adapts to how often it has news)' : ' (rule set by the owner)'}.`,
    d.learned.feedUrl ? `It is read through its feed ${d.learned.feedUrl}.` : d.learned.noFeed ? 'It has no feed; its page is read.' : 'It has not been read yet.',
    `Last reads:\n${c.runs.slice(0, 5).map((r) => `- ${ago(r.at, now)}: ${r.outcome}, ${r.items} items, ${r.newItems} new${r.reason ? `, ${r.reason}` : ''}`).join('\n') || '- none'}`,
    `Newest items:\n${list(c.items, 15) || '- none'}`].filter(Boolean).join('\n')
}

/** The answer without an AI: what is new, how it is doing (why it failed), when it is read next, how many; and the actions. */
function plain(c: AskCtx, now: number): string {
  const q = c.message.toLowerCase(); const d = c.detail
  if (d.reason) return `${d.name} is not read. ${d.reason}`
  if (/\b(trend|trending|top|most viewed|most searched|rank|ranking|popular|hot)\b/.test(q) && c.items.some((i) => i.rank)) {
    const tags = [...new Set(c.items.filter((i) => i.rank).map((i) => i.tag ?? ''))]
    return tags.map((t) => `${t ? `Top in ${t}` : 'Top'} (newest list):\n${list(c.items.filter((i) => (i.tag ?? '') === t && i.rank).sort((a, b) => (b.publishedAt ?? b.fetchedAt).slice(0, 10).localeCompare((a.publishedAt ?? a.fetchedAt).slice(0, 10)) || (a.rank ?? 0) - (b.rank ?? 0)).slice(0, 10), 10)}`).join('\n\n')
  }
  if (/\b(new|latest|recent|news|today|what('| i)s up)\b/.test(q)) return c.items.length ? `The newest from ${d.name}:\n${list(c.items, 8)}` : `Nothing stored from ${d.name} yet.${d.on ? '' : ' It is switched off.'}`
  if (/\b(fail|why|error|block|broken|health|problem|log)\b/.test(q)) return `${d.name} is ${d.health.health}${d.health.reason ? `: ${d.health.reason}` : ''}.\n${c.runs.slice(0, 5).map((r) => `- ${ago(r.at, now)}: ${r.outcome}${r.reason ? ` (${r.reason})` : ''}`).join('\n') || 'It has not been read yet.'}`
  if (/\b(when|next|schedule|often|how many times)\b/.test(q)) return `${d.name} is read ${d.rule.timesPerDay} a day${d.adaptive ? ' (it adapts to how often the website has news)' : ''}; next ${d.on ? when(d.nextRunAt, now) : 'never, it is off'}. Last ${ago(d.lastRun?.at, now)}.`
  if (/\b(how many|total|count|stored)\b/.test(q)) return `${d.name}: ${d.stats?.total ?? d.itemCount} stored, ${d.stats?.new7d[0] ?? 0} new today, ${(d.stats?.new7d ?? []).reduce((a, b) => a + b, 0)} in the last 7 days.`
  return `I can tell what is new, how ${d.name} is doing and why a read failed, when it is read next, and how many items are stored. I can also read it now, turn it on or off, or set how many times a day. What would you like?`
}

const COMMANDS: Array<[RegExp, (c: AskCtx, m: RegExpMatchArray) => Promise<string>]> = [
  [/^\s*(please\s+)?(read|run|scrape|refresh|check)\b.*\bnow\b|^\s*(please\s+)?(read|scrape|refresh)\s+(it|this|the site|the website)\s*$/i, async (c) => { await c.act.runNow(); return `Reading ${c.detail.name} now. Ask again in a minute to see what came in.` }],
  [/\b(turn|switch)\s+(it\s+|this\s+)?on\b|^\s*(enable|start reading)\b/i, async (c) => { await c.act.setOn(true); return `${c.detail.name} is switched on: the scheduler will read it.` }],
  [/\b(turn|switch)\s+(it\s+|this\s+)?off\b|^\s*(disable|stop reading)\b/i, async (c) => { await c.act.setOn(false); return `${c.detail.name} is switched off. What was stored stays until the daily clean-up.` }],
  [/\b(\d{1,2})\s*(times|x)\s*(a|per)\s*day\b/i, async (c, m) => { const n = Math.min(24, Math.max(1, Number(m[1]))); await c.act.setTimes(n); return `${c.detail.name} will be read ${n} a day (your rule for this website).` }]
]

/** Answers a question about one website from what is stored. Actions (read now, on/off, times a day) are done and said. With an AI it answers from the facts only; without one, or when it fails, the plain answers are used. */
export async function askSite(c: AskCtx): Promise<string> {
  const now = c.now ?? Date.now(); const text = c.message.trim()
  if (!text) return 'Ask me something about this website.'
  for (const [re, run] of COMMANDS) { const m = re.exec(text); if (m) return run(c, m) }
  if (c.chat) {
    try {
      const out = await c.chat([
        { role: 'system', content: `You are the agent of one website that the app reads for the owner. Answer ONLY from the facts below; if they do not say, say you do not know. Be short and plain. Give links of items when you mention them. Never invent items, dates or numbers.\n\n${factsOf(c, now)}` },
        { role: 'user', content: text.slice(0, 1000) }])
      if (out && out.trim()) return out.trim()
    } catch { /* the plain answer below */ }
  }
  return plain(c, now)
}
