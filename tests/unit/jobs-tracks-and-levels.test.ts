import { describe, expect, it } from 'vitest'
import { jobLevel } from '../../src/shared/system/job-levels'
import { jobQualityScore, matchJobTracks } from '../../src/shared/system/job-tracks'
import { cleanJobText, extractJobContext } from '../../src/All-Scrapping/jobs-scrapper/shared-job-readers/job-extract'

describe('jobLevel with experience detail fallback', () => {
  it('prefers explicit title seniority first', () => {
    expect(jobLevel('Senior AI Engineer', '1-2 years')).toBe(4)
    expect(jobLevel('AI Intern', '3+ years')).toBe(1)
    expect(jobLevel('Staff ML Engineer')).toBe(5)
    expect(jobLevel('Engineering Manager')).toBe(6)
  })

  it('infers level from experience-years in description when title omits seniority', () => {
    expect(jobLevel('AI Engineer', '0-1 yr fresher welcome')).toBe(1)
    expect(jobLevel('Python Backend Developer', '1-2 years of experience with FastAPI')).toBe(2)
    expect(jobLevel('Software Engineer', '3-4 years building distributed APIs')).toBe(3)
    expect(jobLevel('RAG Developer', '5+ years in production LLM systems')).toBe(4)
    expect(jobLevel('AI Systems Engineer', '8+ years architecture experience')).toBe(5)
  })
})

describe('matchJobTracks across all 7 priority groups + Cybersecurity', () => {
  const cases: Array<[string, string, string]> = [
    ['Generative AI Engineer', '', 'ai-genai'],
    ['Agentic AI Engineer', '', 'ai-genai'],
    ['Prompt Engineer', '', 'ai-genai'],
    ['RAG Application Developer', '', 'rag-llm'],
    ['AI Platform Engineer', '', 'rag-llm'],
    ['Machine Learning Engineer', '', 'ml-ds'],
    ['Data Scientist', '', 'ml-ds'],
    ['AI Full-Stack Developer', '', 'fullstack'],
    ['React.js Developer', '', 'fullstack'],
    ['Python Backend Developer', '', 'backend-python'],
    ['FastAPI Developer', '', 'backend-python'],
    ['Software Development Engineer', '', 'sde'],
    ['Cloud Application Developer', '', 'cloud-automation'],
    ['Workflow Automation Engineer', '', 'cloud-automation'],
    ['Security Engineer (AppSec)', '', 'cybersecurity'],
    ['SOC Analyst', '', 'cybersecurity']
  ]

  it.each(cases)('maps %s to track %s', (title, snippet, expected) => {
    const m = matchJobTracks({ title, snippet })
    expect(m.tracks).toContain(expected)
    if (expected !== 'cybersecurity') {
      expect(m.isTargetRole).toBe(true)
    }
  })

  it('matches context skills for generic Software Engineer titles', () => {
    const m = matchJobTracks({
      title: 'Software Engineer',
      snippet: 'Build multi-agent RAG workflows using LangChain and Python',
      skills: ['LLM', 'RAG', 'Python']
    })
    expect(m.tracks).toContain('ai-genai')
    expect(m.tracks).toContain('sde')
    expect(m.isTargetRole).toBe(true)
  })

  it('flags non-target sales/HR roles as noise', () => {
    const m = matchJobTracks({ title: 'Senior Account Executive' })
    expect(m.isTargetRole).toBe(false)
    expect(m.isNoise).toBe(true)
  })
})

describe('jobQualityScore and extractJobContext', () => {
  it('ranks Fresher and Junior target roles well above Senior/Staff and noise roles', () => {
    const now = Date.parse('2026-11-28T12:00:00Z')
    const fresherScore = jobQualityScore(
      {
        title: 'AI Engineer',
        snippet: '0-1 years experience with LangChain and RAG',
        experience: '0-1 years',
        remote: true,
        salaryText: '$110k',
        publishedAt: '2026-11-28T10:00:00Z'
      },
      { track: 'ai-genai', now }
    )
    const seniorScore = jobQualityScore(
      {
        title: 'Senior Generative AI Engineer',
        snippet: '5+ years experience with LangChain and RAG',
        experience: '5+ years',
        remote: true,
        salaryText: '$190k',
        publishedAt: '2026-11-28T10:00:00Z'
      },
      { track: 'ai-genai', now }
    )
    const noiseScore = jobQualityScore(
      {
        title: 'Account Executive',
        snippet: 'Enterprise SaaS sales',
        publishedAt: '2026-11-28T10:00:00Z'
      },
      { track: 'ai-genai', now }
    )
    expect(fresherScore).toBeGreaterThan(seniorScore)
    expect(seniorScore).toBeGreaterThan(noiseScore)
  })

  it('cleans HTML and extracts experience + skills', () => {
    const clean = cleanJobText('<p>Seeking&nbsp;<b>Python</b> &amp; FastAPI dev with 1-2 years experience in LLM &amp; RAG.</p>')
    expect(clean).toBe('Seeking Python & FastAPI dev with 1-2 years experience in LLM & RAG.')
    const ctx = extractJobContext(clean)
    expect(ctx.experience).toBe('1-2 years')
    expect(ctx.skills).toEqual(expect.arrayContaining(['Python', 'FastAPI', 'LLM', 'RAG']))
  })
})
