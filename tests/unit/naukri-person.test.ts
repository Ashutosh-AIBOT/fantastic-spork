import { describe, expect, it } from 'vitest'
import { buildPerson, createPersonStore } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/naukri'

const text = `Asha Rao
Data Scientist · Predictive Analytics
+91 98765 43210   asha@example.com
Summary
Python analyst with hands-on anomaly detection and reporting.
Built ML systems on large datasets.
Technical Skills
  Languages: Python, SQL, Java
  Data Stack: Pandas, NumPy (basics), PostgreSQL
Experience
AI/ML Intern
Projects
Fraud Detection
Education
Some Institute of Technology
B.Tech in Electronics – CGPA 7.5
Extracurricular
Kaggle`
const text2 = `Asha Rao
GenAI Engineer
Summary
LLM apps.
Technical Skills
  GenAI: LangChain, RAG, Python
Experience
x`

describe('person from resumes', () => {
  const p = buildPerson([{ file: 'Asha_DS_v2.pdf', text }, { file: 'Asha_GEN_v2.pdf', text: text2 }, { file: 'cover.pdf', text: 'x' }], 0, { answers: { 'notice period': 'Immediate' } }, '2026-11-18T00:00:00Z')
  it('reads name, headline, contact, summary, education', () => {
    expect(p).toMatchObject({ name: 'Asha Rao', headline: 'Data Scientist · Predictive Analytics', email: 'asha@example.com', experienceYears: 0 })
    expect(p.phone).toBe('+91 98765 43210')
    expect(p.summary).toBe('Python analyst with hands-on anomaly detection and reporting. Built ML systems on large datasets.')
    expect(p.education).toEqual(['Some Institute of Technology', 'B.Tech in Electronics – CGPA 7.5'])
  })
  it('joins skills from every resume without repeats, dropping brackets', () => {
    expect(p.skills).toEqual(['Python', 'SQL', 'Java', 'Pandas', 'NumPy', 'PostgreSQL', 'LangChain', 'RAG'])
  })
  it('tags each resume with its role (cover letters are not resumes) and keeps saved answers', () => {
    expect(p.resumes).toEqual([{ file: 'Asha_DS_v2.pdf', role: 'Data Scientist' }, { file: 'Asha_GEN_v2.pdf', role: 'GenAI / LLM' }])
    expect(p.answers).toEqual({ 'notice period': 'Immediate' })
  })
  it('does not invent: empty text gives an empty profile', () => {
    expect(buildPerson([], 0, { answers: {} }, 'x')).toMatchObject({ name: '', email: '', skills: [], resumes: [] })
  })
})

describe('person store', () => {
  const mem = () => { const m: Record<string, string> = {}; return { m, io: { read: async (k: string) => m[k] ?? null, write: async (k: string, t: string) => { m[k] = t } } } }
  it('builds once, keeps answers across a refresh, removes an answer', async () => {
    const { io, m } = mem(); let reads = 0
    const s = createPersonStore({ io, resumes: async () => { reads += 1; return [{ file: 'Asha_DS_v2.pdf', text }] }, years: async () => 0 })
    expect((await s.get()).name).toBe('Asha Rao'); await s.get(); expect(reads).toBe(1)
    await s.setAnswer('Notice Period!', ' 30 days '); expect((await s.get()).answers).toEqual({ 'notice period': '30 days' })
    await s.refresh(); expect((await s.get()).answers).toEqual({ 'notice period': '30 days' }); expect(reads).toBe(2)
    await s.setAnswer('notice period', null); expect((await s.get()).answers).toEqual({}); expect(JSON.parse(m['naukri/person.json']).name).toBe('Asha Rao')
  })
})
