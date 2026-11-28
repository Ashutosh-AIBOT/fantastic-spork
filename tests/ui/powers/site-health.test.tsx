// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SiteList } from '../../../src/cards-collection/freelancer/renderer/add-power/SiteList'
import type { ScrapingSite, ScrapingView } from '../../../src/shared/contracts/collections'

const SITES: ScrapingSite[] = [
  { id: 's-read', name: 'Read Site', host: 'read.com', status: 'pending', on: true, mode: 'daily', ladder: { kind: 'reading', reason: '' } },
  { id: 's-retry', name: 'Retry Site', host: 'retry.com', status: 'pending', on: false, mode: 'weekly', ladder: { kind: 'retrying', round: 2, reason: 'HTTP 500' } },
  { id: 's-sess', name: 'Session Site', host: 'sess.com', status: 'pending', on: true, mode: 'daily', ladder: { kind: 'needs-session', reason: 'HTTP 403' } },
  { id: 's-rep', name: 'Replaced Site', host: 'rep.com', status: 'pending', on: false, mode: 'daily', ladder: { kind: 'replaced', by: 'alt-site', reason: 'Moved' } },
  { id: 's-rem', name: 'Removed Site', host: 'rem.com', status: 'pending', on: false, mode: 'weekly', ladder: { kind: 'removed', reason: 'Dead' } }
]

const VIEW: ScrapingView = { projectId: 'global', overrides: {}, groups: {}, domains: { 1: { on: 2, total: 5 } } }

describe('Add Power SiteList mode & health pills', () => {
  afterEach(cleanup)

  it('shows mode and health pills, filters Needs attention, and switched-off retrying row stays off and toggles on', async () => {
    const onToggle = vi.fn()
    const api = { sites: vi.fn().mockResolvedValue({ ok: true, value: SITES }) } as any

    render(<SiteList api={api} domain={1} view={VIEW} busy={false} onToggle={onToggle} />)

    await waitFor(() => expect(screen.getByTestId('mode-s-read')).toBeTruthy())

    expect(screen.getByTestId('mode-s-read').textContent).toBe('Daily')
    expect(screen.getByTestId('health-s-read').textContent).toBe('Reading')

    expect(screen.getByTestId('mode-s-retry').textContent).toBe('Weekly')
    expect(screen.getByTestId('health-s-retry').textContent).toBe('Retrying 2 of 3')
    expect(screen.getByTestId('health-s-retry').getAttribute('title')).toBe('HTTP 500')

    expect(screen.getByTestId('health-s-sess').textContent).toBe('Needs session')
    expect(screen.getByTestId('health-s-rep').textContent).toBe('Replaced by alt-site')
    expect(screen.getByTestId('health-s-rem').textContent).toBe('Removed')

    // Switched off wins: retrying row is off, clicking its switch toggles it on without mutating health pill
    const retrySwitch = screen.getByLabelText('Retry Site follow')
    expect(retrySwitch.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(retrySwitch)
    expect(onToggle).toHaveBeenCalledWith('s:s-retry', true)
    expect(screen.getByTestId('health-s-retry').textContent).toBe('Retrying 2 of 3')

    // Needs attention filter hides 'reading' rows and keeps retrying/needs-session/replaced/removed
    fireEvent.click(screen.getByTestId('filter-attention'))
    expect(screen.queryByTestId('site-s-read')).toBeNull()
    expect(screen.getByTestId('site-s-retry')).toBeTruthy()
    expect(screen.getByTestId('site-s-sess')).toBeTruthy()
    expect(screen.getByTestId('site-s-rep')).toBeTruthy()
    expect(screen.getByTestId('site-s-rem')).toBeTruthy()
  })
})
