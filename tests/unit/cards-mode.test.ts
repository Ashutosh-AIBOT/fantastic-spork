// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

async function fresh() { vi.resetModules(); return (await import('../../src/renderer/src/lib/cards-mode')).useCardsMode }
beforeEach(() => localStorage.clear())

describe('cards mode store', () => {
  it('defaults to individual', async () => { expect((await fresh()).getState().mode).toBe('individual') })
  it('persists the choice and restores it', async () => {
    const s = await fresh(); s.getState().setMode('hub')
    expect(localStorage.getItem('cosmic:cards-mode')).toBe('hub')
    expect((await fresh()).getState().mode).toBe('hub')
  })
  it('falls back to individual on a bad stored value', async () => {
    localStorage.setItem('cosmic:cards-mode', 'nonsense')
    expect((await fresh()).getState().mode).toBe('individual')
  })
})
