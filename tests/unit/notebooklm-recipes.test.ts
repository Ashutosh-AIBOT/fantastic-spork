import { describe, expect, it } from 'vitest'
import { NOTEBOOKLM_ITEM, layoutItemsFor } from '../../src/shared/base-app-presets'
import { briefOf, progressOf, stepsFor } from '../../src/All-Scrapping/suites-collection/automation-flows/notebooklm-studio/shared/plan'
import { CHAT_PROMPTS, fillPrompt } from '../../src/All-Scrapping/suites-collection/automation-flows/notebooklm-studio/shared/prompts'
import { OUTPUTS, defaultOptions, instructionsFor } from '../../src/All-Scrapping/suites-collection/automation-flows/notebooklm-studio/shared/recipes'
import type { Job, Notebook } from '../../src/All-Scrapping/suites-collection/automation-flows/notebooklm-studio/shared/types'

const nb: Notebook = { id: 'n', name: 'AI agents', topic: 'AI agents for small business', audience: 'founders', url: 'https://notebooklm.google.com/notebook/abc', language: 'English', createdAt: 1, sources: [{ id: 's1', kind: 'url', value: 'https://a.test/x', note: '', added: false }, { id: 's2', kind: 'youtube', value: 'https://youtu.be/y', note: 'talk', added: true }, { id: 's3', kind: 'text', value: 'my notes', note: '', added: false }] }
const job = (over: Partial<Job> = {}): Job => ({ id: 'j', notebookId: 'n', output: 'audio', options: {}, instructions: 'Do it', status: 'planned', resultUrl: '', note: '', createdAt: 1, updatedAt: 1, ...over })

describe('NotebookLM recipes', () => {
  it('has a recipe for every output NotebookLM can make, each with a focus choice', () => {
    expect(OUTPUTS.map((o) => o.kind)).toEqual(['audio', 'video', 'mindmap', 'report', 'flashcards', 'quiz', 'infographic', 'slides']); for (const o of OUTPUTS) expect(o.options.some((x) => x.key === 'focus')).toBe(true)
  })
  it('defaults take the first choice of each list and the notebook language', () => {
    expect(defaultOptions('audio', 'Hindi')).toMatchObject({ format: 'Deep Dive', length: 'Default', language: 'Hindi', focus: '' })
  })
  it('instructions say what to make, for whom, in what voice and about what, and only what was filled in', () => {
    const t = instructionsFor('audio', { format: 'Debate', length: 'Longer', language: 'Hindi', audience: 'founders', focus: 'costs' }, 'AI agents')
    expect(t).toContain('Make a debate (Audio Overview) about AI agents.'); for (const l of ['Audience: founders.', 'Language: Hindi.', 'Length: longer.', 'Focus on: costs.']) expect(t).toContain(l)
    const plain = instructionsFor('mindmap', { focus: '' }, ''); expect(plain).toContain('about the sources in this notebook'); expect(plain).not.toContain('Focus on')
    expect(instructionsFor('report', { type: 'Blog post', tone: 'Punchy' }, 'x')).toContain('Make a blog post about x.'); expect(instructionsFor('quiz', { difficulty: 'Hard', count: 'Standard' }, 'x')).toContain('Difficulty: hard.')
  })
  it('chat prompts are filled with the topic', () => { expect(CHAT_PROMPTS.length).toBeGreaterThanOrEqual(12); expect(fillPrompt(CHAT_PROMPTS.find((p) => p.id === 'hooks')!, 'AI agents')).toContain('about AI agents'); expect(fillPrompt(CHAT_PROMPTS[0]!, '')).toContain('the sources') })
  it('a job has the steps to follow with what to copy: the links, then the instructions', () => {
    const s = stepsFor(nb, job()); expect(s).toHaveLength(5); expect(s[0]!.label).toBe('Open the notebook'); expect(s[1]!.copy).toBe('https://a.test/x\nhttps://youtu.be/y'); expect(s[2]!.copy).toBe('Do it'); expect(stepsFor({ ...nb, url: '' }, job())[0]!.label).toContain('Create a new notebook')
  })
  it('the production brief and the progress count the jobs by status', () => {
    const jobs = [job({ status: 'generated', resultUrl: 'https://r.test' }), job({ id: 'k', output: 'video', status: 'planned' })]
    expect(progressOf(jobs)).toEqual({ planned: 1, prepared: 0, generated: 1, published: 0, total: 2 }); const b = briefOf(nb, jobs); expect(b).toContain('# AI agents'); expect(b).toContain('Audio Overview — generated — https://r.test'); expect(b).toContain('Sources (3)')
  })
  it('a Content Creation card has the NotebookLM tab after its layout; other cards do not; the Minimal layout has none', () => {
    const ext = layoutItemsFor('extended', 'content_creation')
    expect(ext.some((i) => i.id === NOTEBOOKLM_ITEM.id)).toBe(true)
    expect(layoutItemsFor('extended', 'freelance').some((i) => i.id === 'notebooklm')).toBe(false)
    expect(layoutItemsFor('none', 'content_creation').some((i) => i.id === 'notebooklm')).toBe(false)
  })
})
