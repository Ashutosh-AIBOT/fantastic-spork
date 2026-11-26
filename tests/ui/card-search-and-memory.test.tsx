// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LevelCardSidebar, type SidebarGroup } from '../../src/renderer/src/components/cards/LevelCardSidebar'
import { SmartAiRows } from '../../src/renderer/src/components/smart-ai/SmartAiRows'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import { matchesQuery } from '../../src/renderer/src/lib/cards/sidebar-memory'
import { installFakeApi } from '../contract/fake-api'

const clicks: string[] = []
const row = (id: string, label: string) => ({ id, icon: '•', label, testId: `r-${id}`, onClick: () => clicks.push(id) })
const groups: SidebarGroup[] = [
  { id: 'start', title: 'Start', items: [row('dashboard', 'Dashboard'), row('about', 'About')] },
  { id: 'our-scope', title: 'Our scope', items: [row('india', 'India'), row('japan', 'Japan')] }
]

beforeEach(() => { installFakeApi(); localStorage.clear(); clicks.length = 0; useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth' } }) })
afterEach(cleanup)

describe('P17: search inside a card and remembered folds', () => {
  it('typing shows only matching rows across groups; Enter opens the first; no match says so', () => {
    render(<LevelCardSidebar testId="t" groups={groups} />)
    fireEvent.change(screen.getByTestId('t-search'), { target: { value: 'ind' } })
    expect(screen.queryByTestId('r-india')).toBeTruthy()
    expect(screen.queryByTestId('r-japan')).toBeNull()
    expect(screen.queryByTestId('r-dashboard')).toBeNull()
    fireEvent.keyDown(screen.getByTestId('t-search'), { key: 'Enter' })
    expect(clicks).toEqual(['india'])
    fireEvent.change(screen.getByTestId('t-search'), { target: { value: 'zzz' } })
    expect(screen.getByText('Nothing in this card matches.')).toBeTruthy()
  })

  it('a folded group stays folded for that card after a reload, and not for another card', () => {
    const { unmount } = render(<LevelCardSidebar testId="t" groups={groups} />)
    fireEvent.click(screen.getByTestId('level-group-our-scope'))
    expect(screen.queryByTestId('r-india')).toBeNull()
    unmount()
    render(<LevelCardSidebar testId="t" groups={groups} />)
    expect(screen.queryByTestId('r-india')).toBeNull()
    cleanup()
    useCurrentCard.setState({ ctx: { cardId: 'L6:mars', level: 'L6', label: 'Mars' } })
    render(<LevelCardSidebar testId="t" groups={groups} />)
    expect(screen.queryByTestId('r-india')).toBeTruthy()
  })

  it('Profile Home search finds pages and laptop rows in one list', () => {
    const picked: string[] = []
    ;(window as unknown as { api: { profiles: Record<string, unknown> } }).api.profiles.setEmbedVisible = vi.fn()
    render(<SmartAiRows projectId="vp-ashutosh-card-profilehome" selected active="dashboard" onSelect={(_, k) => picked.push(k)} />)
    fireEvent.change(screen.getByTestId('smart-ai-search'), { target: { value: 'tool' } })
    fireEvent.click(screen.getByTestId('smart-search-computer-toolkit'))
    expect(picked).toEqual(['c:page:computer-toolkit'])
    fireEvent.change(screen.getByTestId('smart-ai-search'), { target: { value: 'permis' } })
    expect(screen.getByTestId('smart-search-card-permissions')).toBeTruthy()
  })

  it('matching ignores case and accents and needs every word', () => {
    expect(matchesQuery('Café Résumé', 'cafe res')).toBe(true)
    expect(matchesQuery('Schedules & checks', 'check sched')).toBe(true)
    expect(matchesQuery('Schedules & checks', 'check logs')).toBe(false)
  })
})
