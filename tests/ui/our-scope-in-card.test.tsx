// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosCardRows } from '../../src/renderer/src/components/cosmos-card/CosmosCardRows'
import { CardCommonPage } from '../../src/renderer/src/components/smart-ai'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { useVoidUi } from '../../src/renderer/src/lib/void-ui'
import { installFakeApi } from '../contract/fake-api'

beforeEach(() => {
  installFakeApi()
  useVoidUi.setState({ current: 'v1' })
  useCosmos.getState().setPath({ galaxy: 'milky-way', arm: '', system: '', planet: '' })
  useSpecialCardUi.setState({ activeKind: 'cosmos', cosmosLevel: 'galaxy', activeTab: 'overview' })
})
afterEach(cleanup)

describe('P13: OUR SCOPE opens a child inside the card; only "Open this card" moves the top bar', () => {
  it('a galaxy\'s arm opens as a page inside the galaxy, the path stays; Open this card picks it', async () => {
    render(<CosmosCardRows />)
    const child = document.querySelector('[data-testid^="cosmos-child-"]') as HTMLButtonElement
    expect(child).toBeTruthy()
    const armId = child.getAttribute('data-testid')!.slice('cosmos-child-'.length)
    fireEvent.click(child)
    expect(useSpecialCardUi.getState().activeTab).toBe('card-child')
    expect(useSpecialCardUi.getState().cosmosLevel).toBe('galaxy')
    expect(useCosmos.getState().path.arm).toBe('')
    cleanup()
    render(<CardCommonPage tab="card-child" />)
    expect(screen.getByTestId('child-card-page').textContent).toContain('L4 · Spiral Arm')
    await act(async () => { fireEvent.click(screen.getByTestId('child-open-card')) })
    expect(useCosmos.getState().path.arm).toBe(armId)
    expect(useSpecialCardUi.getState().cosmosLevel).toBe('arm')
  })
})

describe('P17 health of a child card', () => {
  it('is read from its own recent log: errors first, then quiet for over a week, else active', async () => {
    const { childHealth } = await import('../../src/renderer/src/components/smart-ai/card-common/ChildCardPage')
    const now = Date.parse('2026-11-27T12:00:00Z')
    expect(childHealth([], now).state).toBe('new')
    expect(childHealth([{ t: now - 1000, kind: 'click' }] as never, now).state).toBe('ok')
    expect(childHealth([{ t: now - 9 * 86_400_000, kind: 'click' }] as never, now)).toMatchObject({ state: 'idle', idleDays: 9 })
    expect(childHealth([{ t: now, kind: 'click' }, { t: now, kind: 'log', outcome: 'error' }] as never, now)).toMatchObject({ state: 'error', errors: 1 })
  })
})
