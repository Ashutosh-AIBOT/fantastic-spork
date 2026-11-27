// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BasicSidebarProjectTree } from '../../src/cards-collection/freelancer/renderer/BasicSidebarProjectTree'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'

const entry = (project: Record<string, unknown>) => ({ project: { teamId: 'T', appId: 'slack', tokenSource: 'oauth', monitors: [], workflowStatus: 'active', createdAt: '2026-01-01T00:00:00Z', ...project }, sources: [], syncState: 'idle', summary: '', newMessageCount: 0, totalMessageCount: 0, completion: 0, pace: 'on-track', mood: { state: 'neutral', signal: '' }, extractedDates: {}, effectiveDates: { startDate: null, endDate: null }, perChannel: [], lastUpdatedAt: '2026-01-01T00:00:00Z' })
const sites = [{ id: 'a', name: 'Alpha Journal', host: 'a.org', status: 'pending', on: true, url: 'https://a.org/news' }, { id: 'b', name: 'Beta Weekly', host: 'b.org', status: 'pending', on: true, url: 'https://b.org' }, { id: 'c', name: 'Gamma Off', host: 'c.org', status: 'pending', on: false, url: 'https://c.org' }]

beforeEach(() => {
  class RO { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn() }
  ;(window as any).ResizeObserver = RO; (global as any).ResizeObserver = RO
  ;(window as any).api = {
    app: { getSettings: vi.fn().mockResolvedValue({}), onSettingsChanged: vi.fn().mockReturnValue(() => undefined) },
    dashboard: { onScrapeEvent: vi.fn().mockReturnValue(() => undefined) },
    profiles: { setEmbedVisible: vi.fn().mockResolvedValue(undefined), clearCardSlackEmbed: vi.fn().mockResolvedValue(undefined) },
    collections: { scrapingSites: vi.fn(async () => ({ ok: true, value: sites })) }
  }
})
afterEach(cleanup)

describe('Domain Scrapper card tabs', () => {
  it('shows START, SMART AI (Xomni) and OUR SCOPE with only the websites that are on, with no chat apps or AI tools', async () => {
    useDashboardStore.setState({ snapshot: { projects: [entry({ id: 'sys-003-news', system: true, cardType: 'domain_scraper', name: 'Physics · News', clientName: 'Physics', profileId: 'sys-pr-01-003', companyId: 'sys-co-01' })], pinnedOrder: [], manualTokens: [], syncIntervalSeconds: 60, teamWorkspace: null, updatedAt: '' } as any, cosmicSelectedCardId: 'sys-003-news', basicActiveTab: 'dashboard' })
    render(<BasicSidebarProjectTree />)
    expect(await screen.findByText('Alpha Journal')).toBeTruthy(); expect(screen.getByText('Beta Weekly')).toBeTruthy()
    expect(screen.getByText('Dashboard')).toBeTruthy(); expect(screen.getByText('Xomni')).toBeTruthy()
    expect(screen.getByText('Our Scope · Websites & apps (2)')).toBeTruthy()
    for (const gone of ['Gamma Off', 'Slack', 'Microsoft Teams', 'WhatsApp', 'Claude', 'ChatGPT', 'AgentWork']) expect(screen.queryByText(gone), gone).toBeNull()
  })
  it('a Freelancer card keeps Slack, Teams, WhatsApp, Claude, ChatGPT and AgentWork', async () => {
    useDashboardStore.setState({ snapshot: { projects: [entry({ id: 'proj-1', name: 'Client work', clientName: 'Acme', profileId: 'prof-1' })], pinnedOrder: [], manualTokens: [], syncIntervalSeconds: 60, teamWorkspace: null, updatedAt: '' } as any, cosmicSelectedCardId: 'proj-1', basicActiveTab: 'dashboard' })
    render(<BasicSidebarProjectTree baseAppLayout="extended" />)
    await waitFor(() => expect(screen.getByText('Claude')).toBeTruthy())
    for (const kept of ['Slack', 'Microsoft Teams', 'WhatsApp', 'Claude', 'ChatGPT', 'AgentWork']) expect(screen.getAllByText(kept).length, kept).toBeGreaterThan(0)
    expect(screen.queryByText('Alpha Journal')).toBeNull()
  })
})
