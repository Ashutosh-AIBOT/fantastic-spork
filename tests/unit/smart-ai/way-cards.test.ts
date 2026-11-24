import { describe, expect, it } from 'vitest'
import type { DashboardProject } from '../../../src/shared/dashboard-contract'
import { cardCountsByType, cardsForWay, cardsOfType, defaultCardTypeForWay } from '../../../src/renderer/src/components/smart-ai/person/way-cards'

const makeCard = (overrides: Partial<DashboardProject> & { id: string; name: string }): DashboardProject => ({
  clientName: overrides.name,
  profileId: 'vp-ashutosh-pr-freelancer-1',
  teamId: `pending-${overrides.id}`,
  teamName: overrides.name,
  appId: 'slack',
  tokenSource: 'oauth',
  sourcePreference: 'browser_only',
  sources: [],
  monitors: [],
  powers: {},
  cardType: 'freelance',
  createdAt: '2026-11-24T00:00:00.000Z',
  ...overrides
})

const SAMPLE_PROJECTS: DashboardProject[] = [
  makeCard({ id: 'vp-ashutosh-card-freelancer-1', name: 'Freelancer Card 01', cardType: 'freelance' }),
  makeCard({ id: 'proj-custom-free', name: 'Ashutosh-Freelancer-card01', cardType: 'freelance', profileId: 'custom-p1' }),
  makeCard({ id: 'vp-ashutosh-card-content-1', name: 'Content Card 01', cardType: 'content_creation', profileId: 'vp-ashutosh-pr-content-1' }),
  makeCard({ id: 'proj-job-1', name: 'Job Apply 01', cardType: 'auto_job_apply', profileId: 'custom-p1' }),
  makeCard({ id: 'vp-ashutosh-card-profilehome', name: 'Profile Home', cardType: 'smart_ai' }),
  makeCard({ id: 'sys-001', name: 'Domain Scraper', cardType: 'domain_scraper' }),
  makeCard({ id: 'vp-thiago-card-freelancer-1', name: 'Thiago Freelancer 01', cardType: 'freelance', profileId: 'vp-thiago-pr-freelancer-1' }),
  makeCard({ id: 'vp-ashutosh-card-removed', name: 'Old Card', cardType: 'freelance', workflowStatus: 'removed' })
]

describe('cardsForWay', () => {
  it('returns ONLY freelancer cards for Ashutosh when wayId is freelancer', () => {
    const res = cardsForWay(SAMPLE_PROJECTS, 'vp-person-ashutosh', 'freelancer')
    expect(res.matchingCards.map((c) => c.id)).toEqual([
      'vp-ashutosh-card-freelancer-1',
      'proj-custom-free'
    ])
  })

  it('returns ONLY content creation cards for Ashutosh when wayId is content', () => {
    const res = cardsForWay(SAMPLE_PROJECTS, 'vp-person-ashutosh', 'content')
    expect(res.matchingCards.map((c) => c.id)).toEqual(['vp-ashutosh-card-content-1'])
  })

  it('returns ONLY auto_job_apply cards for company worker', () => {
    const res = cardsForWay(SAMPLE_PROJECTS, 'vp-person-ashutosh', 'company')
    expect(res.matchingCards.map((c) => c.id)).toEqual(['proj-job-1'])
    expect(defaultCardTypeForWay('company')).toBe('auto_job_apply')
  })

  it('isolates Thiago cards from Ashutosh cards', () => {
    const res = cardsForWay(SAMPLE_PROJECTS, 'vp-person-thiago', 'freelancer')
    expect(res.matchingCards.map((c) => c.id)).toEqual(['vp-thiago-card-freelancer-1'])
  })

  it('never leaks system cards (smart_ai, domain_scraper) or removed cards', () => {
    for (const way of ['company', 'content', 'social', 'trader', 'freelancer', 'business', 'more']) {
      const res = cardsForWay(SAMPLE_PROJECTS, 'vp-person-ashutosh', way)
      const ids = res.matchingCards.map((c) => c.id)
      expect(ids).not.toContain('vp-ashutosh-card-profilehome')
      expect(ids).not.toContain('sys-001')
      expect(ids).not.toContain('vp-ashutosh-card-removed')
    }
  })

  it('cardsOfType and cardCountsByType return exact counts and cards per CardType', () => {
    const free = cardsOfType(SAMPLE_PROJECTS, 'vp-person-ashutosh', 'freelance')
    expect(free.map((c) => c.id)).toEqual(['vp-ashutosh-card-freelancer-1', 'proj-custom-free'])
    const counts = cardCountsByType(SAMPLE_PROJECTS, 'vp-person-ashutosh')
    expect(counts.get('freelance')).toBe(2)
    expect(counts.get('content_creation')).toBe(1)
    expect(counts.get('auto_job_apply')).toBe(1)
    expect(counts.get('smart_ai')).toBeUndefined()
  })
})
