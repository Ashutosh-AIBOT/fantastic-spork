// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AiModeBar, answeredByLine } from '../../src/renderer/src/components/ai-settings'
import type { AiPoolView } from '../../src/shared/ai-pool'
import { installFakeApi } from '../contract/fake-api'

type Api = { collections: Record<string, ReturnType<typeof vi.fn>> }
const api = (): Api['collections'] => (window as unknown as { api: Api }).api.collections
const view = (o: Partial<AiPoolView> = {}): AiPoolView => ({
  mode: 'cloud', warnedMultiAccount: true, local: null, lastAnswer: null,
  keys: [{ id: 'global', label: 'Main', fingerprint: '…1', rpm: 40, maxConcurrent: 4, enabled: true, source: 'global' }, { id: 'k2', label: 'Account 2', fingerprint: '…2', rpm: 40, maxConcurrent: 4, enabled: true, source: 'pool' }],
  stats: { keys: [], capacityRpm: 80, ready: 2, cooling: 0, drained: 0, invalid: 0, backgroundShare: 0.7, backgroundToday: 0, backgroundDailyCap: null }, ...o
})

beforeEach(() => { installFakeApi(); api().aiPoolView = vi.fn(async () => ({ ok: true, value: view() })); api().aiPoolSetMode = vi.fn(async () => ({ ok: true, value: 'hybrid' })) })
afterEach(cleanup)

describe('Xomni page: AI mode next to the agents', () => {
  it('shows Cloud ✓ and the capacity; Local is greyed out until downloaded; picking Hybrid saves it', async () => {
    await act(async () => { render(<AiModeBar />) })
    expect(screen.getByTestId('ai-mode-cloud').textContent).toBe('✓ Cloud')
    expect(screen.getByTestId('ai-mode-capacity').textContent).toBe('80/min · 2/2 keys ready')
    expect((screen.getByTestId('ai-mode-local') as HTMLButtonElement).disabled).toBe(true)
    await act(async () => { fireEvent.click(screen.getByTestId('ai-mode-hybrid')) })
    expect(api().aiPoolSetMode).toHaveBeenCalledWith({ mode: 'hybrid' })
  })

  it('says who answered last, so a local answer is never mistaken for NVIDIA', async () => {
    api().aiPoolView = vi.fn(async () => ({ ok: true, value: view({ mode: 'hybrid', local: 'Qwen2.5 0.5B (Tiny)', lastAnswer: { by: 'Local · Qwen2.5 0.5B (Tiny)', ms: 14_200, at: 1 } }) }))
    await act(async () => { render(<AiModeBar />) })
    expect(screen.getByTestId('ai-answered-by').textContent).toBe('· Last answer: Local · Qwen2.5 0.5B (Tiny) · 14.2 s')
    expect((screen.getByTestId('ai-mode-local') as HTMLButtonElement).disabled).toBe(false)
    expect(answeredByLine(view({ lastAnswer: { by: 'NVIDIA · Account 2 · m', ms: 640, at: 1 } }))).toBe('Last answer: NVIDIA · Account 2 · m · 640 ms')
  })
})
