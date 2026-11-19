// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CardDefaultsTab } from '../../src/cards-collection/freelancer/renderer/settings/global/CardDefaultsTab'

afterEach(cleanup)
const ctx = { settings: {}, onChangeSettings: vi.fn() } as never

describe('Check Google sessions', () => {
  it('shows each check with its detail and says how many need attention', async () => {
    const auditSessions = vi.fn(async () => ({ ok: true as const, value: [
      { name: 'every card session receives every Google cookie', ok: true, detail: 'copied 5, 5 of 5' },
      { name: 'card c1: web session has the profile\'s Google login', ok: true, detail: '12 cookies identical' },
      { name: 'card c1: Google accepts the web session', ok: false, detail: 'Google lists 0 account(s)' },
      { name: 'open tab naukri.com', ok: true, detail: 'uses the card session persist:card-c1-web' }] }))
    ;(window as unknown as { api: unknown }).api = { collections: { auditSessions } }
    render(<CardDefaultsTab c={ctx} />)
    await act(async () => { fireEvent.click(screen.getByText('Check Google sessions')) })
    await waitFor(() => expect(screen.getByText('1 of 4 checks need attention')).toBeTruthy())
    expect(auditSessions).toHaveBeenCalledOnce(); expect(screen.getByText(/12 cookies identical/)).toBeTruthy(); expect(screen.getByText(/Google lists 0 account/)).toBeTruthy(); expect(screen.getByText(/uses the card session persist:card-c1-web/)).toBeTruthy()
  })
  it('says all passed, and shows an error when the check cannot run', async () => {
    ;(window as unknown as { api: unknown }).api = { collections: { auditSessions: vi.fn(async () => ({ ok: true as const, value: [{ name: 'a', ok: true, detail: 'fine' }] })) } }
    render(<CardDefaultsTab c={ctx} />); await act(async () => { fireEvent.click(screen.getByText('Check Google sessions')) }); await waitFor(() => screen.getByText('All 1 checks passed'))
    cleanup(); ;(window as unknown as { api: unknown }).api = { collections: { auditSessions: vi.fn(async () => ({ ok: false as const, error: 'boom' })) } }
    render(<CardDefaultsTab c={ctx} />); await act(async () => { fireEvent.click(screen.getByText('Check Google sessions')) }); await waitFor(() => screen.getByText('boom'))
  })
})
