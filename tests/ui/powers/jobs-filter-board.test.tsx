// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NewestBoard } from '../../../src/cards-collection/freelancer/renderer/system/NewestBoard'
import type { ScraperItem } from '../../../src/shared/contracts/ipc/website-scrapers-api'

afterEach(() => cleanup())

const NOW = Date.parse('2026-11-28T12:00:00Z')

const mkJob = (overrides: Partial<ScraperItem>): ScraperItem => ({
  title: 'Software Engineer',
  url: 'https://example.com/job/1',
  company: 'Acme AI',
  publishedAt: '2026-11-28T11:00:00Z',
  fetchedAt: '2026-11-28T11:05:00Z',
  snippet: '',
  ...overrides
})

const ITEMS: Record<string, ScraperItem[]> = {
  'jb-gh-acme': [
    mkJob({
      title: 'Generative AI Engineer',
      url: 'https://example.com/genai',
      experience: '0-1 years',
      remote: true,
      salaryText: '$120k',
      skills: ['LLM', 'RAG', 'Python'],
      snippet: '0-1 years experience building agentic RAG pipelines with LangChain.'
    }),
    mkJob({
      title: 'Junior AppSec Engineer',
      url: 'https://example.com/sec',
      experience: '1-2 years',
      remote: false,
      skills: ['AppSec', 'Cybersecurity'],
      snippet: '1-2 years in OWASP and threat modeling.'
    }),
    mkJob({
      title: 'Account Executive',
      url: 'https://example.com/sales',
      snippet: '0-1 years B2B SaaS quota carrying sales rep.'
    }),
    mkJob({
      title: 'Senior AI Architect',
      url: 'https://example.com/senior-ai',
      experience: '8+ years',
      snippet: '8+ years leading enterprise LLM architecture.'
    })
  ]
}

describe('NewestBoard + JobFilterBar', () => {
  it('defaults to Fresher & Junior, filters by Target Roles, Cybersecurity, Remote only, and description search', () => {
    render(<NewestBoard items={ITEMS} names={{ 'jb-gh-acme': 'Acme' }} now={NOW} />)

    expect(screen.getByText('Generative AI Engineer')).toBeTruthy()
    expect(screen.getByText('Junior AppSec Engineer')).toBeTruthy()
    expect(screen.getByText('Account Executive')).toBeTruthy()
    expect(screen.queryByText('Senior AI Architect')).toBeNull()

    fireEvent.click(screen.getByTestId('job-filter-fresher-junior'))
    expect(screen.getByText('Senior AI Architect')).toBeTruthy()
    fireEvent.click(screen.getByTestId('job-filter-fresher-junior'))
    expect(screen.queryByText('Senior AI Architect')).toBeNull()

    fireEvent.click(screen.getByTestId('track-target-roles'))
    expect(screen.getByText('Generative AI Engineer')).toBeTruthy()
    expect(screen.queryByText('Account Executive')).toBeNull()

    fireEvent.click(screen.getByTestId('track-cybersecurity'))
    expect(screen.getByText('Junior AppSec Engineer')).toBeTruthy()
    expect(screen.queryByText('Generative AI Engineer')).toBeNull()

    fireEvent.click(screen.getByTestId('track-all'))
    fireEvent.click(screen.getByTestId('job-filter-remote'))
    expect(screen.getByText('Generative AI Engineer')).toBeTruthy()
    expect(screen.queryByText('Junior AppSec Engineer')).toBeNull()

    fireEvent.click(screen.getByTestId('job-filter-remote'))
    fireEvent.change(screen.getByTestId('job-filter-query'), { target: { value: 'LangChain' } })
    expect(screen.getByText('Generative AI Engineer')).toBeTruthy()
    expect(screen.queryByText('Junior AppSec Engineer')).toBeNull()
  })

  it('respects Level 1 (Intern and Fresher) inferred from experience detail', () => {
    render(<NewestBoard items={ITEMS} names={{ 'jb-gh-acme': 'Acme' }} now={NOW} level={1} />)
    expect(screen.getByText('Generative AI Engineer')).toBeTruthy()
    expect(screen.queryByText('Junior AppSec Engineer')).toBeNull()
  })
})
