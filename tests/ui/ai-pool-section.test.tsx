// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AiPoolSection, capacityLine, untilLabel } from '../../src/renderer/src/components/ai-settings'
import type { AiPoolView } from '../../src/shared/ai-pool'
import { installFakeApi } from '../contract/fake-api'

type Api = { collections: Record<string, ReturnType<typeof vi.fn>> }
const NOW = Date.UTC(2026, 10, 27, 10, 0, 0)
const stats = (id: string, label: string, state: 'ready' | 'cooling' | 'drained', until: number | null) => ({ id, label, fingerprint: `…${id}`, rpm: 40, state, until, budgetLeft: 40, inFlight: 0, usedToday: 3, lastError: null })
const VIEW: AiPoolView = {
  mode: 'cloud', warnedMultiAccount: false, local: null, lastAnswer: null,
  keys: [{ id: 'global', label: 'Main key (AI settings)', fingerprint: '…1111', rpm: 40, maxConcurrent: 4, enabled: true, source: 'global' }],
  stats: { keys: [stats('global', 'Main key (AI settings)', 'ready', null)], capacityRpm: 40, ready: 1, cooling: 0, drained: 0, invalid: 0, backgroundShare: 0.7, backgroundToday: 0, backgroundDailyCap: null }
}
const api = (): Api['collections'] => (window as unknown as { api: Api }).api.collections

beforeEach(() => {
  installFakeApi()
  const c = api()
  c.aiPoolView = vi.fn(async () => ({ ok: true, value: VIEW }))
  c.aiPoolAdd = vi.fn(async () => ({ ok: true, value: VIEW.keys[0] }))
  c.aiPoolSetMode = vi.fn(async () => ({ ok: true, value: 'hybrid' }))
  c.aiPoolAcknowledge = vi.fn(async () => ({ ok: true, value: true }))
})
afterEach(cleanup)

describe('Settings → AI: mode and NVIDIA keys', () => {
  it('shows the mode with ✓ and the capacity; switching the mode saves it', async () => {
    await act(async () => { render(<AiPoolSection />) })
    expect(screen.getByRole('radio', { name: /Cloud/ }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByTestId('ai-pool-capacity').textContent).toBe('1 key · 40 requests/min · 1 ready')
    await act(async () => { fireEvent.click(screen.getByRole('radio', { name: /Hybrid/ })) })
    expect(api().aiPoolSetMode).toHaveBeenCalledWith({ mode: 'hybrid' })
  })

  it('a second key first shows the several-accounts warning; after "I understand" it is added and the field is cleared', async () => {
    await act(async () => { render(<AiPoolSection />) })
    fireEvent.change(screen.getByLabelText('Key name'), { target: { value: 'Account 2' } })
    fireEvent.change(screen.getByLabelText('NVIDIA key'), { target: { value: 'nvapi-SECRET-value-222222222222' } })
    await act(async () => { fireEvent.click(screen.getByText('Add key')) })
    expect(screen.getByTestId('ai-pool-warning')).toBeTruthy()
    expect(api().aiPoolAdd).not.toHaveBeenCalled()
    await act(async () => { fireEvent.click(screen.getByText('I understand, add it')) })
    expect(api().aiPoolAcknowledge).toHaveBeenCalled()
    expect(api().aiPoolAdd).toHaveBeenCalledWith({ label: 'Account 2', value: 'nvapi-SECRET-value-222222222222', rpm: 40 })
    expect((screen.getByLabelText('NVIDIA key') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('NVIDIA key') as HTMLInputElement).type).toBe('password')
    expect(document.body.textContent).not.toContain('SECRET')
  })

  it('the main key has no Remove (it is changed in the AI settings)', async () => {
    await act(async () => { render(<AiPoolSection />) })
    expect(screen.getByTestId('ai-pool-key-global').textContent).not.toContain('Remove')
  })

  it('labels: capacity with cooling and no-credit keys; countdowns', () => {
    const v: AiPoolView = { ...VIEW, keys: [...VIEW.keys, { ...VIEW.keys[0]!, id: 'a', source: 'pool' }, { ...VIEW.keys[0]!, id: 'b', source: 'pool' }], stats: { ...VIEW.stats, capacityRpm: 120, ready: 1, cooling: 1, drained: 1 } }
    expect(capacityLine(v)).toBe('3 keys · 120 requests/min · 1 ready · 1 cooling · 1 no credit')
    expect(untilLabel(NOW + 12_000, NOW)).toBe('in 12 s')
    expect(untilLabel(null, NOW)).toBe('')
  })
})
