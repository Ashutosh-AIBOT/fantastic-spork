// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WaysTypeRows } from '../../src/renderer/src/components/smart-ai/WaysTypeRows'
import { moveBefore, orderTypes } from '../../src/renderer/src/lib/cards/pinned-types'
import { CARD_TYPES } from '../../src/shared/card-types'

const types = CARD_TYPES.filter((t) => !t.system)
const [A, B, C] = [types[0]!.id, types[1]!.id, types[2]!.id]
const ids = (): string[] => Array.from(document.querySelectorAll('[data-testid^="smart-cardtype-"]')).map((b) => b.getAttribute('data-testid')!.slice('smart-cardtype-'.length))

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('P17: pin and reorder profile cards; unused ones under More', () => {
  it('shows types in use, hides unused under More, and pinned types come first (remembered per Profile Home)', () => {
    const { unmount } = render(<WaysTypeRows projectId="ph1" selected active="" counts={new Map([[C, 2]])} onSelect={() => undefined} />)
    expect(ids()).toEqual([C, 'more'])
    fireEvent.click(screen.getByTestId('smart-cardtype-more'))
    expect(ids()).toHaveLength(types.length + 1)
    fireEvent.click(screen.getByTestId(`smart-pin-${B}`))
    unmount()
    render(<WaysTypeRows projectId="ph1" selected active="" counts={new Map([[C, 2]])} onSelect={() => undefined} />)
    expect(ids().slice(0, 2)).toEqual([B, C])
    cleanup()
    render(<WaysTypeRows projectId="ph2" selected active="" counts={new Map([[C, 2]])} onSelect={() => undefined} />)
    expect(ids()[0]).toBe(C)
  })

  it('order maths: drag to reorder pinned, never loses a type', () => {
    expect(moveBefore([A, B, C], C, A)).toEqual([C, A, B])
    expect(moveBefore([A, B, C], A, A)).toEqual([A, B, C])
    const o = orderTypes(types, [B, A], (id) => id === C)
    expect(o.pinned.map((t) => t.id)).toEqual([B, A])
    expect(o.pinned.length + o.used.length + o.more.length).toBe(types.length)
  })
})
