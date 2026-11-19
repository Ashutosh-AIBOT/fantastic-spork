import { describe, expect, it } from 'vitest'
import { pickResume, rankJobs, resumeFromFile, scoreJob, experienceRange, type JobItem, type MatchProfile } from '../../../src/All-Scrapping/suites-collection/jobportals-scrapper/shared-jobportal'

const job = (o: Partial<JobItem>): JobItem => ({ title: 'x', url: 'u', publishedAt: null, snippet: '', sourceId: 'n', siteId: 'n', hash: o.title ?? 'h', fetchedAt: '', company: 'c', location: 'Pune', remote: false, salaryText: null, postedAt: null, applyUrl: 'u', ...o })
const me: MatchProfile = { wanted: ['python', 'machine learning', 'genai'], skills: ['Python', 'SQL', 'LangChain'], experienceYears: 2, locations: ['pune', 'bangalore'], remoteOk: true }

describe('resume library', () => {
  const files = ['Ashutosh_CoverLetter_KPMG_v2.pdf', 'Ashutosh_Data_Annotation_Resume.pdf', 'Ashutosh_DataScience_Resume_vk3.pdf', 'Ashutosh_DS_v2.pdf', 'Ashutosh_GenAI_v1.pdf', 'Ashutosh_GEN_v2.pdf', 'Ashutosh_Software_Engineer.pdf', 'Ashutosh_STE_Resume.pdf', 'notes.txt']
  const lib = files.map(resumeFromFile).filter((r) => r !== null)
  it('skips cover letters and non-resume files, tags every resume with a role', () => {
    expect(lib.map((r) => r.role)).toEqual(['Data Annotation', 'Data Scientist', 'Data Scientist', 'GenAI / LLM', 'GenAI / LLM', 'Software Engineer', 'SDET / QA'])
  })
  it('picks the resume that fits the job title', () => {
    expect(pickResume(job({ title: 'GenAI Engineer - LLM' }), lib)?.role).toBe('GenAI / LLM')
    expect(pickResume(job({ title: 'Senior Data Scientist' }), lib)?.role).toBe('Data Scientist')
    expect(pickResume(job({ title: 'QA Automation Tester' }), lib)?.role).toBe('SDET / QA')
    expect(pickResume(job({ title: 'Chartered Accountant' }), lib)).toBeNull()
  })
})

describe('job match', () => {
  it('reads experience ranges', () => { expect(experienceRange('2-6 Yrs')).toEqual([2, 6]); expect(experienceRange('3+ years')).toEqual([3, 3]); expect(experienceRange('Fresher')).toBeNull() })
  it('scores by title, skills, experience, place and freshness, with reasons', () => {
    const r = scoreJob(job({ title: 'Python Developer', skills: ['Python', 'SQL', 'Docker'], experience: '1-3 Yrs', location: 'Pune', postedText: 'Just now' }), me)
    expect(r.score).toBe(40 + 20 + 15 + 10 + 5)
    expect(r.reasons).toHaveLength(5)
  })
  it('does not invent: a job that says nothing scores 0', () => { expect(scoreJob(job({ title: 'Accountant', location: 'Delhi' }), me)).toEqual({ score: 0, reasons: [] }) })
  it('ranks best first and drops weak ones', () => {
    const ranked = rankJobs([job({ title: 'Accountant', location: 'Delhi' }), job({ title: 'Python Developer', skills: ['Python'], experience: '1-3 Yrs' }), job({ title: 'GenAI Engineer', skills: ['Python', 'SQL', 'LangChain'], experience: '0-2 Yrs', postedText: 'Just now' })], me)
    expect(ranked.map((j) => j.title)).toEqual(['GenAI Engineer', 'Python Developer'])
  })
})
