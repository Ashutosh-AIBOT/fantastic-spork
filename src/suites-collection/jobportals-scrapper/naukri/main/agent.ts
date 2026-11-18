import type { NaukriAgentTurn, NaukriSettings, NaukriState } from '../../../../shared/ipc-contract'
import { HELP, applyAnswer, detailAnswer, statsAnswer } from './agent-answers'

export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string }
export interface NaukriAgentDeps {
  state: () => Promise<NaukriState>
  run: () => Promise<unknown>
  saveSettings: (p: Partial<NaukriSettings>) => Promise<NaukriSettings>
  /** The person's AI (their own key). Null/absent: the agent answers from the saved jobs alone. */
  ask?: (messages: ChatMessage[]) => Promise<string | null>
  /** Years of experience from the profile (0 = fresher). */
  years: () => Promise<number>
}

const num = (t: string, d: number): number => { const m = /\b(\d{1,3})\b/.exec(t); return m ? Number(m[1]) : d }

/** The Naukri agent of one card: reads the saved jobs, answers, runs a search and changes the schedule. It never applies and never opens Naukri on its own. */
export function createNaukriAgent(d: NaukriAgentDeps) {
  return async function reply(message: string, history: NaukriAgentTurn[] = []): Promise<{ reply: string; usedAi: boolean }> {
    const t = message.trim().toLowerCase()
    const ok = (reply: string) => ({ reply, usedAi: false })
    if (!t) return ok(HELP)
    const every = /every\s+(\d+)\s*(min|hour|h\b)/.exec(t)
    if (/schedule/.test(t) && /\b(off|stop|disable)\b/.test(t)) { await d.saveSettings({ enabled: false }); return ok('Schedule is off.') }
    if (every || (/schedule/.test(t) && /\bon\b|enable|start/.test(t))) {
      const minutes = every ? Number(every[1]) * (every[2].startsWith('m') ? 1 : 60) : undefined
      const s = await d.saveSettings({ enabled: true, ...(minutes ? { everyMinutes: minutes } : {}) }); return ok(`Schedule is on, every ${s.everyMinutes} minutes.`)
    }
    if (/\b(run|scrape|search|fetch|refresh)\b.*\b(now|again)\b|^(run|scrape) /.test(t)) {
      await d.run(); const st = await d.state(); const l = st.runs[0]
      return ok(l?.blocked ? `Naukri showed a check: ${l.blocked}. Open it in the tab, solve it, then ask again.` : `Done. Read ${l?.scanned ?? 0} jobs that fit you, ${l?.fresh ?? 0} new. ${statsAnswer(st)}`)
    }
    const st = await d.state(); const years = await d.years()
    if (/\b(detail|details|read|about|open)\b/.test(t) && /\d/.test(t)) return ok(detailAnswer(st, num(t, 1)))
    if (/(how many|today|total|stats|numbers|scraped|applied)/.test(t) && !/\b(apply|should)\b/.test(t)) return ok(statsAnswer(st))
    if (/\b(apply|best|top|recommend|should i|which)\b/.test(t)) return ok(applyAnswer(st, years, Math.min(15, num(t, 5))))
    const ai = d.ask ? await d.ask(prompt(st, years, history, message)).catch(() => null) : null
    return ai ? { reply: ai, usedAi: true } : ok(HELP)
  }
}

function prompt(st: NaukriState, years: number, history: NaukriAgentTurn[], message: string): ChatMessage[] {
  const jobs = [...st.jobs].sort((a, b) => b.score - a.score).slice(0, 25).map((j, i) => `${i + 1}. ${j.title} | ${j.company} | ${j.experience ?? '?'} | ${j.location} | fit ${j.score} | ${j.postedText ?? '?'}${j.appliedAt ? ' | APPLIED' : ''}`).join('\n')
  const system = `You are the Naukri job agent inside the person's app. They have ${years} years of experience. Answer only from the data below; never invent jobs, numbers or links. You cannot apply for them; they apply themselves. Be short and concrete.\nStats: ${JSON.stringify(st.stats)}\nDaily apply cap: ${st.settings.dailyApplyCap}\nBest saved jobs:\n${jobs || '(none yet)'}`
  return [{ role: 'system', content: system }, ...history.slice(-8).map((h): ChatMessage => ({ role: h.role === 'agent' ? 'assistant' : 'user', content: h.text })), { role: 'user', content: message }]
}
