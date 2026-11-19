import type { NaukriAgentTurn, NaukriPerson, NaukriSettings, NaukriState } from '../../../../../shared/ipc-contract'
import { HELP, aboutAnswer, applyAnswer, detailAnswer, statsAnswer } from './agent-answers'

export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string }
export interface NaukriAgentDeps {
  state: () => Promise<NaukriState>
  run: () => Promise<unknown>
  saveSettings: (p: Partial<NaukriSettings>) => Promise<NaukriSettings>
  /** The person's AI (their own key). Null/absent: the agent answers from the saved jobs alone. */
  ask?: (messages: ChatMessage[]) => Promise<string | null>
  /** Years of experience from the profile (0 = fresher). */
  years: () => Promise<number>
  /** Who the person is (from the resumes), the answers they saved, and the text of their main resume for the AI. */
  person: () => Promise<NaukriPerson>
  setAnswer: (label: string, value: string | null) => Promise<NaukriPerson>
  resumeText?: () => Promise<string>
  /** Auto mode: where it is, and start it again after a stop. */
  auto?: { status: () => Promise<{ queue: string[]; nextAt: string | null; stopped: string | null }>; reset: () => Promise<void> }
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
    const remember = /^(?:remember|save|set)\s+(?:that\s+)?(?:my\s+)?(.{2,40}?)\s+(?:is|=|:|to)\s+(.+)$/.exec(t) ?? /^my\s+(.{2,40}?)\s+is\s+(.+)$/.exec(t)
    if (remember && !/\b(name|skills?|resume)\b/.test(remember[1])) { await d.setAnswer(remember[1], message.trim().slice(message.toLowerCase().indexOf(remember[2]))); return ok(`Saved: ${remember[1]} = ${remember[2]}. I will use it when Naukri asks.`) }
    if (/\b(about me|about myself|myself|who am i|my (resume|profile|skills|background|answers))\b/.test(t) || /what do you know/.test(t)) return ok(aboutAnswer(await d.person()))
    if (/\bauto\b/.test(t) && /\b(start|turn on|enable|begin)\b/.test(t)) {
      const s = await d.saveSettings({ autoApply: true, applyEnabled: true }); await d.auto?.reset()
      return ok(`Auto apply is on. Each ${s.roundEveryMinutes} minutes I pick up to ${s.picksPerRound} best jobs and apply one by one, ${s.gapMinMinutes}-${s.gapMaxMinutes} minutes apart, at most ${s.maxPerHour} an hour and ${s.dailyApplyCap} a day. I skip a job that asks something I have no answer for, and I stop at any Naukri check. Say "stop auto apply" any time.`)
    }
    if (/\bauto\b/.test(t) && /\b(stop|turn off|disable|pause)\b/.test(t)) { await d.saveSettings({ autoApply: false }); return ok('Auto apply is off.') }
    if (/\b(auto|queue|next)\b.*\b(status|apply|job)\b|what('s| is) next/.test(t) && !/\b(best|top)\b/.test(t)) {
      const a = await d.auto?.status(); const s0 = await d.state()
      return ok(!s0.settings.autoApply ? 'Auto apply is off.' : a?.stopped ? `Auto apply stopped: ${a.stopped}` : `Auto apply is on. ${a?.queue.length ?? 0} job(s) waiting${a?.nextAt ? `, the next at ${new Date(a.nextAt).toLocaleTimeString()}` : ''}.`)
    }
    const st = await d.state(); const years = await d.years()
    if (/(what|which).*(did you apply|have i applied|applied)|apply (log|history)/.test(t)) {
      const sent = st.applyLog.filter((e) => e.state === 'applied')
      return ok(`${st.stats.appliedToday} applied today, ${st.stats.appliedTotal} in total.${sent.length ? `\nLatest: ${sent.slice(0, 5).map((e) => `${e.title} at ${e.company}`).join('; ')}` : ''}${st.applyLog[0] && st.applyLog[0].state !== 'applied' ? `\nLast attempt: ${st.applyLog[0].state} — ${st.applyLog[0].detail}` : ''}`)
    }
    const applyTo = /\bapply\b\s*(?:to|for)?\s*(?:job|number|no\.?|#)?\s*(\d{1,3})\b/.exec(t)
    if (applyTo) { const j = [...st.jobs].sort((x, y) => y.score - x.score)[Number(applyTo[1]) - 1]; return ok(j ? `Job ${applyTo[1]} is ${j.title} at ${j.company}. Open Naukri Jobs, find it and press "Apply…": it opens the job in a window you can watch and I will answer the questions from your resume. Or say "start auto apply" and I will do the best ones for you.` : `I have no job number ${applyTo[1]}.`) }
    if (/\b(detail|details|read|about|open)\b/.test(t) && /\d/.test(t)) return ok(detailAnswer(st, num(t, 1)))
    if (/(how many|today|total|stats|numbers|scraped|applied)/.test(t) && !/\b(apply|should)\b/.test(t)) return ok(statsAnswer(st))
    if (/\b(apply|best|top|recommend|which jobs?)\b/.test(t)) return ok(applyAnswer(st, years, Math.min(15, num(t, 5))))
    const ai = d.ask ? await d.ask(prompt(st, years, history, message, await d.person(), (await d.resumeText?.()) ?? '')).catch(() => null) : null
    return ai ? { reply: ai, usedAi: true } : ok(HELP)
  }
}

function prompt(st: NaukriState, years: number, history: NaukriAgentTurn[], message: string, me: NaukriPerson, resume: string): ChatMessage[] {
  const jobs = [...st.jobs].sort((a, b) => b.score - a.score).slice(0, 25).map((j, i) => `${i + 1}. ${j.title} | ${j.company} | ${j.experience ?? '?'} | ${j.location} | fit ${j.score} | ${j.postedText ?? '?'}${j.appliedAt ? ' | APPLIED' : ''}`).join('\n')
  const system = `You are the Naukri job agent inside the person's app. They have ${years} years of experience. Answer only from the data below; never invent jobs, numbers, links or facts about the person. You cannot apply for them; they apply themselves. Be short and concrete.\nThe person: ${me.name || 'unknown'}; ${me.headline}; skills: ${me.skills.slice(0, 40).join(', ')}; saved answers: ${JSON.stringify(me.answers)}\nTheir resume:\n${resume.slice(0, 5000)}\nStats: ${JSON.stringify(st.stats)}\nDaily apply cap: ${st.settings.dailyApplyCap}\nBest saved jobs:\n${jobs || '(none yet)'}`
  return [{ role: 'system', content: system }, ...history.slice(-8).map((h): ChatMessage => ({ role: h.role === 'agent' ? 'assistant' : 'user', content: h.text })), { role: 'user', content: message }]
}
