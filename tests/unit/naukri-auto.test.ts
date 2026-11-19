import { describe, expect, it, vi } from 'vitest'
import { createAutoRunner, draftAnswers, inQuietHours, nextGapMs, pickOption, pickRound, fillScript } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/naukri'
import { DEFAULT_SETTINGS } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/naukri'
import type { NaukriJobView, NaukriPerson, NaukriSettings, NaukriState } from '../../src/shared/ipc-contract'

const job = (o: Partial<NaukriJobView>): NaukriJobView => ({ key: o.title ?? 'k', title: 'x', company: 'Acme', location: 'Pune', remote: false, experience: '0-2 Yrs', skills: [], url: 'u', postedText: 'Just now', salaryText: null, snippet: '', firstSeen: '', lastSeen: '', score: 80, reasons: [], appliedAt: null, ...o })
const me: NaukriPerson = { name: 'Asha Rao', headline: '', email: 'a@b.co', phone: '+91 99999 99999', summary: '', skills: [], education: [], experienceYears: 0, resumes: [], answers: { 'notice period': 'Immediate', 'expected ctc': '4 LPA', 'willing to relocate': 'Yes' }, updatedAt: null }
const stateOf = (jobs: NaukriJobView[], s: Partial<NaukriSettings> = {}): NaukriState => ({ settings: { ...DEFAULT_SETTINGS, applyEnabled: true, autoApply: true, ...s }, jobs, runs: [], stats: { scrapedToday: 0, scrapedTotal: 0, appliedToday: 0, appliedTotal: 0 }, applyLog: [], running: false, progress: null, nextRunAt: null, profileReady: true })

describe('answers to Naukri questions', () => {
  it('uses saved answers first, then profile facts, never invents', async () => {
    const d = await draftAnswers([{ label: 'What is your notice period?', type: 'text', options: [] }, { label: 'Expected CTC (in LPA)', type: 'text', options: [] }, { label: 'Total years of experience', type: 'text', options: [] }, { label: 'Email', type: 'text', options: [] }, { label: 'Why do you want this job?', type: 'textarea', options: [] }], me)
    expect(d.map((x) => [x.value, x.source])).toEqual([['Immediate', 'saved'], ['4 LPA', 'saved'], ['0', 'profile'], ['a@b.co', 'profile'], [null, 'missing']])
  })
  it('maps an answer to one of the offered options; an answer that fits none is not used', async () => {
    const d = await draftAnswers([{ label: 'Willing to relocate?', type: 'radio', options: ['Yes', 'No'] }, { label: 'Notice period', type: 'select', options: ['15 days', '30 days'] }], me)
    expect(d.map((x) => [x.value, x.source])).toEqual([['Yes', 'saved'], [null, 'missing']])
    expect(pickOption('Immediate joiner', ['Immediate', 'Serving'])).toBe('Immediate')
  })
  it('asks the person\'s AI only for what is left, and treats UNKNOWN as missing', async () => {
    const ask = vi.fn(async (l: string) => (/why/i.test(l) ? 'I enjoy applied ML.' : 'UNKNOWN'))
    const d = await draftAnswers([{ label: 'Why this job?', type: 'text', options: [] }, { label: 'Favourite colour', type: 'text', options: [] }, { label: 'Notice period', type: 'text', options: [] }], me, ask)
    expect(d.map((x) => [x.value, x.source])).toEqual([['I enjoy applied ML.', 'ai'], [null, 'missing'], ['Immediate', 'saved']]); expect(ask).toHaveBeenCalledTimes(2)
  })
  it('the fill script has only the known answers and never presses a button', async () => {
    const s = fillScript(await draftAnswers([{ label: 'Notice period', type: 'text', options: [] }, { label: 'Why?', type: 'text', options: [] }], me))
    expect(s).toMatch(/Immediate/); expect(s).not.toMatch(/Why\?/); expect(s).not.toMatch(/\.click\(\)[^}]*submit/i)
  })
})

describe('the round and the gaps', () => {
  const jobs = [job({ title: 'AI Intern', score: 95 }), job({ title: 'Python Dev', score: 85, company: 'Skip Corp' }), job({ title: 'Senior Lead', score: 90, experience: '6-9 Yrs' }), job({ title: 'ML Trainee', score: 70 }), job({ title: 'Data Role', score: 50 }), job({ title: 'Marketing Intern', score: 75 }), job({ title: 'Done', score: 99, appliedAt: 'x' })]
  it('picks the best fits for 0 years, skipping applied, tried, weak, too senior and skip lists', () => {
    const c = { ...DEFAULT_SETTINGS, picksPerRound: 3, skipCompanies: ['skip corp'], skipWords: ['marketing'] }
    expect(pickRound(stateOf(jobs), 0, new Set(), c).map((j) => j.title)).toEqual(['AI Intern', 'ML Trainee'])
    expect(pickRound(stateOf(jobs), 0, new Set(['AI Intern']), { ...c, skipCompanies: [] }).map((j) => j.title)).toEqual(['Python Dev', 'ML Trainee'])
  })
  it('the gap is random between the two limits (6-9 minutes by default)', () => {
    expect(nextGapMs({ gapMinMinutes: 6, gapMaxMinutes: 9 }, () => 0)).toBe(6 * 60_000); expect(nextGapMs({ gapMinMinutes: 6, gapMaxMinutes: 9 }, () => 1)).toBe(9 * 60_000); expect(nextGapMs({ gapMinMinutes: 6, gapMaxMinutes: 9 }, () => 0.5)).toBe(7.5 * 60_000)
  })
  it('quiet hours wrap past midnight and are off by default', () => {
    expect(inQuietHours({ quietEnabled: true, quietFrom: 23, quietTo: 7 }, 2)).toBe(true); expect(inQuietHours({ quietEnabled: true, quietFrom: 23, quietTo: 7 }, 12)).toBe(false)
    expect(inQuietHours({ quietEnabled: false, quietFrom: 23, quietTo: 7 }, 2)).toBe(false)
  })
})

describe('auto mode', () => {
  const mk = (jobs: NaukriJobView[], s: Partial<NaukriSettings> = {}, apply: (k: string) => { state: string; detail: string } = () => ({ state: 'applied', detail: 'sent' })) => {
    let t = new Date(2026, 10, 18, 12, 0, 0).getTime(); const mem: Record<string, string> = {}; const calls: string[] = []; let hour = 0; let today = 0
    const r = createAutoRunner({ state: async () => stateOf(jobs, { picksPerRound: 3, ...s }), years: async () => 0, room: async () => ({ today, lastHour: hour, alreadyApplied: false, settings: stateOf([]).settings }),
      applyOne: async (k) => { calls.push(k); const res = apply(k); if (res.state === 'applied') { hour += 1; today += 1 } return res }, io: { read: async (k) => mem[k] ?? null, write: async (k, x) => { mem[k] = x } }, now: () => t, rand: () => 0 })
    return { r, calls, advance: (min: number) => { t += min * 60_000 }, setHour: (n: number) => { hour = n } }
  }
  const jobs = ['A', 'B', 'C', 'D'].map((x, i) => job({ title: x, score: 90 - i }))
  it('does nothing when off', async () => { const m = mk(jobs, { autoApply: false }); expect(await m.r.tick()).toBe('off'); expect(m.calls).toEqual([]) })
  it('picks a round, applies one by one with the gap between, then waits for the next round', async () => {
    const m = mk(jobs)
    expect(await m.r.tick()).toBe('round'); expect(await m.r.tick()).toBe('tried'); expect(m.calls).toEqual(['A'])
    expect(await m.r.tick()).toBe('waiting'); m.advance(5); expect(await m.r.tick()).toBe('waiting'); m.advance(1); expect(await m.r.tick()).toBe('tried'); expect(m.calls).toEqual(['A', 'B'])
    m.advance(6); expect(await m.r.tick()).toBe('tried'); expect(m.calls).toEqual(['A', 'B', 'C']); m.advance(6); expect(await m.r.tick()).toBe('idle')
    m.advance(60); expect(await m.r.tick()).toBe('round'); expect(await m.r.tick()).toBe('tried'); expect(m.calls[3]).toBe('D')
  })
  it('respects the hourly limit and waits', async () => {
    const m = mk(jobs, { maxPerHour: 1 }); await m.r.tick(); await m.r.tick(); m.advance(7); m.setHour(1)
    expect(await m.r.tick()).toBe('limit'); expect(m.calls).toEqual(['A'])
  })
  it('stops everything at a check or lost sign-in, until reset', async () => {
    const m = mk(jobs, {}, () => ({ state: 'check', detail: 'Naukri showed a check' }))
    await m.r.tick(); expect(await m.r.tick()).toBe('stopped'); expect((await m.r.status()).stopped).toMatch(/check/); m.advance(10); expect(await m.r.tick()).toBe('stopped'); expect(m.calls).toEqual(['A'])
    await m.r.reset(); expect((await m.r.status()).stopped).toBeNull(); expect(await m.r.tick()).toBe('round')
  })
  it('does not apply in quiet hours', async () => {
    const m = mk(jobs, { quietEnabled: true, quietFrom: 11, quietTo: 13 }); expect(await m.r.tick()).toBe('quiet')
  })
})
