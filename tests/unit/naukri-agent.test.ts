import { describe, expect, it, vi } from 'vitest'
import { createNaukriAgent, applyCandidates, DEFAULT_SETTINGS } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/naukri'
import type { NaukriJobView, NaukriPerson, NaukriSettings, NaukriState } from '../../src/shared/ipc-contract'

const job = (o: Partial<NaukriJobView>): NaukriJobView => ({ key: o.title ?? 'k', title: 'x', company: 'Acme', location: 'Pune', remote: false, experience: '0-2 Yrs', skills: ['Python'], url: 'https://www.naukri.com/j', postedText: 'Just now', salaryText: null, snippet: 'About', firstSeen: '', lastSeen: '', score: 80, reasons: ['Title has python'], appliedAt: null, ...o })
const settings: NaukriSettings = { ...DEFAULT_SETTINGS, searches: ['python'], dailyApplyCap: 3 }
const state = (jobs: NaukriJobView[], o: Partial<NaukriState> = {}): NaukriState => ({ settings, jobs, runs: [{ at: '', trigger: 'manual', durationMs: 1, searches: [], scanned: 9, fresh: 4, blocked: null, newTitles: [] }], stats: { scrapedToday: 4, scrapedTotal: 50, appliedToday: 1, appliedTotal: 6 }, applyLog: [], running: false, progress: null, nextRunAt: null, profileReady: true, ...o })
const jobs = [job({ title: 'Python Intern', score: 95, experience: '0-1 Yrs' }), job({ title: 'AI Engineer', score: 85 }), job({ title: 'Senior ML Lead', score: 90, experience: '5-9 Yrs' }), job({ title: 'Data Analyst', score: 50 }), job({ title: 'Applied Already', score: 99, appliedAt: 'x' })]
const me: NaukriPerson = { name: 'Asha Rao', headline: 'Data Scientist', email: 'a@b.co', phone: '', summary: 'Python analyst.', skills: ['Python', 'SQL'], education: ['B.Tech, 2026'], experienceYears: 0, resumes: [{ file: 'a.pdf', role: 'Data Scientist' }], answers: { 'notice period': 'Immediate' }, updatedAt: null }
const make = (o: Partial<Parameters<typeof createNaukriAgent>[0]> = {}) => {
  const setAnswer = vi.fn(async () => me); const run = vi.fn(async () => undefined); const saveSettings = vi.fn(async (p: Partial<NaukriSettings>) => ({ ...settings, ...p }))
  return { run, saveSettings, setAnswer, agent: createNaukriAgent({ state: async () => state(jobs), run, saveSettings, years: async () => 0, person: async () => me, setAnswer: setAnswer as never, ...o }) }
}

describe('who to apply to', () => {
  it('skips applied, weak and too-senior jobs for a fresher, best first', () => {
    expect(applyCandidates(state(jobs), 0).map((j) => j.title)).toEqual(['Python Intern', 'AI Engineer'])
  })
})

describe('naukri agent', () => {
  it('answers the numbers', async () => {
    const r = await make().agent('how many jobs today?')
    expect(r.reply).toMatch(/found 4 new jobs \(50 in total\).*applied to 1 today and 6 in total/s); expect(r.usedAi).toBe(false)
  })
  it('recommends what to apply to with the cap and years', async () => {
    const r = (await make().agent('which jobs should I apply to?')).reply
    expect(r).toMatch(/0 years/); expect(r).toMatch(/2 saved jobs are good/); expect(r).toMatch(/apply to 2 today \(your daily cap is 3, 1 used\)/); expect(r).toMatch(/1\. Python Intern/)
    expect(r).not.toMatch(/Senior ML Lead|Applied Already/)
  })
  it('reads a job by number', async () => {
    const r = (await make().agent('details 1')).reply
    expect(r).toMatch(/Applied Already|Senior ML Lead/); expect(r).toMatch(/naukri\.com/)
    expect((await make().agent('details 99')).reply).toMatch(/no job number 99/)
  })
  it('runs a search and changes the schedule', async () => {
    const m = make(); expect((await m.agent('run now')).reply).toMatch(/Read 9 jobs.*4 new/); expect(m.run).toHaveBeenCalled()
    expect((await m.agent('run every 2 hours')).reply).toMatch(/every 120 minutes/); expect(m.saveSettings).toHaveBeenCalledWith({ enabled: true, everyMinutes: 120 })
    expect((await m.agent('turn the schedule off')).reply).toBe('Schedule is off.'); expect(m.saveSettings).toHaveBeenCalledWith({ enabled: false })
  })
  it('stops and says so when Naukri shows a check', async () => {
    const m = make({ state: async () => state(jobs, { runs: [{ at: '', trigger: 'manual', durationMs: 1, searches: [], scanned: 0, fresh: 0, blocked: 'check on page 1', newTitles: [] }] }) })
    expect((await m.agent('scrape now')).reply).toMatch(/showed a check/)
  })
  it('uses the person\'s AI for other questions, with the data in the prompt; falls back to help', async () => {
    const ask = vi.fn(async () => 'Focus on AI roles.')
    const r = await make({ ask }).agent('what kind of roles suit me?')
    expect(r).toEqual({ reply: 'Focus on AI roles.', usedAi: true })
    const sys = (ask.mock.calls[0] as unknown as [Array<{ content: string }>])[0][0].content
    expect(sys).toMatch(/0 years/); expect(sys).toMatch(/Python Intern/); expect(sys).toMatch(/never invent/)
    expect((await make().agent('tell me a joke')).reply).toMatch(/I can tell you today/)
    expect((await make({ ask: async () => { throw new Error('x') } }).agent('tell me a joke')).reply).toMatch(/I can tell you today/)
  })
  it('tells about the person from the resumes and the saved answers', async () => {
    const r = (await make().agent('tell me about myself')).reply
    expect(r).toMatch(/Asha Rao — Data Scientist/); expect(r).toMatch(/Skills: Python, SQL/); expect(r).toMatch(/notice period = Immediate/); expect(r).toMatch(/0 years/)
  })
  it('remembers an answer the person tells it', async () => {
    const m = make(); expect((await m.agent('my notice period is 30 days')).reply).toMatch(/Saved: notice period = 30 days/)
    expect(m.setAnswer).toHaveBeenCalledWith('notice period', '30 days')
    await m.agent('remember expected ctc is 4 LPA'); expect(m.setAnswer).toHaveBeenCalledWith('expected ctc', '4 LPA')
  })
  it('gives the AI the person and the resume text', async () => {
    const ask = vi.fn(async () => 'ok'); await make({ ask, resumeText: async () => 'RESUME TEXT HERE' }).agent('what should I say about my projects?')
    const sys = (ask.mock.calls[0] as unknown as [Array<{ content: string }>])[0][0].content
    expect(sys).toMatch(/Asha Rao/); expect(sys).toMatch(/RESUME TEXT HERE/); expect(sys).toMatch(/never invent/)
  })
  it('starts and stops auto apply, with the limits spelled out; shows its status', async () => {
    const auto = { status: vi.fn(async () => ({ queue: ['a', 'b'], nextAt: '2026-11-18T12:07:00Z', stopped: null })), reset: vi.fn(async () => undefined) }
    const m = make({ auto })
    const r = (await m.agent('start auto apply')).reply
    expect(m.saveSettings).toHaveBeenCalledWith({ autoApply: true, applyEnabled: true }); expect(auto.reset).toHaveBeenCalled()
    expect(r).toMatch(/6-9 minutes apart/); expect(r).toMatch(/at most 5 an hour and 3 a day/)
    expect((await m.agent('stop auto apply')).reply).toBe('Auto apply is off.'); expect(m.saveSettings).toHaveBeenCalledWith({ autoApply: false })
    expect((await make({ auto, state: async () => state(jobs, { settings: { ...settings, autoApply: true } }) }).agent('auto apply status')).reply).toMatch(/2 job\(s\) waiting/)
    expect((await make({ auto: { ...auto, status: async () => ({ queue: [], nextAt: null, stopped: 'Naukri showed a check' }) }, state: async () => state(jobs, { settings: { ...settings, autoApply: true } }) }).agent('auto apply status')).reply).toMatch(/stopped: Naukri showed a check/)
  })
  it('tells what was applied, and points to the Apply button for one job', async () => {
    const log = [{ at: '', key: 'k', title: 'AI Intern', company: 'Acme', state: 'applied', detail: 'sent' }, { at: '', key: 'k2', title: 'X', company: 'Y', state: 'skipped-questions', detail: 'asked' }]
    expect((await make({ state: async () => state(jobs, { applyLog: log }) }).agent('what did you apply to?')).reply).toMatch(/1 applied today, 6 in total.*Latest: AI Intern at Acme/s)
    expect((await make().agent('apply to job 1')).reply).toMatch(/Job 1 is .* Open Naukri Jobs.*Apply…/)
    expect((await make().agent('apply to job 99')).reply).toMatch(/no job number 99/)
  })
})
