// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { NewCardDomainField, assignNewCardDomain } from '../../src/cards-collection/freelancer/renderer/NewCardDomainField'
import { useDomainPick } from '../../src/renderer/src/lib/domain-pick'

afterEach(() => { cleanup(); useDomainPick.setState({ byCard: {}, filter: null }) })

describe('optional domain of a new card', () => {
  it('defaults to All Domains and offers the 101 domains', () => {
    let v: number | null = null
    render(<NewCardDomainField value={v} onChange={(d) => { v = d }} />)
    const sel = screen.getByTestId('new-card-domain') as HTMLSelectElement
    expect(sel.value).toBe('')
    expect(sel.querySelectorAll('option')).toHaveLength(102)
    fireEvent.change(sel, { target: { value: '3' } })
    expect(v).toBe(3)
  })
  it('stores a chosen domain for the new card and nothing for All Domains', () => {
    assignNewCardDomain('k1', 3); assignNewCardDomain('k2', null)
    expect(useDomainPick.getState().byCard).toEqual({ k1: 3 })
  })
})
