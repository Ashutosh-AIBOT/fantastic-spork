// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode/CosmosPath'
import { DropdownCardHeader, DropdownRowContent } from '../../src/renderer/src/components/dropdown'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { hasBlockingOverlay } from '../../src/renderer/src/lib/overlay-detect'
import { HOME_PATH } from '../../src/shared/cosmos'

beforeEach(() => { useCosmos.getState().setPath(HOME_PATH) })
afterEach(cleanup)

const menu = (): HTMLElement => document.querySelector('.cosmic-navbar-dropdown-menu') as HTMLElement

describe('P18: the top-bar level dropdown, better-looking with the same order', () => {
  it('Star systems: card header (L4 chip, name, type), heading with the count, rows, then Create - no search for 5', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('cosmos-star-system'))
    const m = menu()
    const order = Array.from(m.children).map((c) => (c.classList.contains('cosmic-dd-card') ? 'card' : c.classList.contains('cosmic-dd-section') ? 'section' : c.classList.contains('cosmic-dd-create') ? 'create' : c.querySelector('.cosmic-dd-row') ? 'row' : 'other'))
    expect(order[0]).toBe('card')
    expect(order[1]).toBe('section')
    expect(order.filter((o) => o === 'row')).toHaveLength(5)
    expect(order.at(-1)).toBe('create')
    expect(m.querySelector('.cosmic-dd-chip')?.textContent).toBe('L4')
    expect(m.querySelector('.cosmic-dd-section')?.textContent).toBe('Star Systems · 5')
    expect(m.querySelector('.cosmic-dd-search')).toBeNull()
    // jsdom gives every element 0x0; give the open menu its real size, as the overlay tests do
    m.getBoundingClientRect = () => ({ width: 320, height: 300, top: 40, left: 0, right: 320, bottom: 340, x: 0, y: 40, toJSON: () => ({}) })
    expect(hasBlockingOverlay(document, { innerWidth: 1400, innerHeight: 900 })).toBe(true) // a live dashboard is hidden while it is open
  })

  it('10 celestial bodies get a search box that filters as you type', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('cosmos-planet'))
    const box = menu().querySelector('.cosmic-dd-search') as HTMLInputElement
    expect(box).toBeTruthy()
    fireEvent.change(box, { target: { value: 'mar' } })
    const names = Array.from(menu().querySelectorAll('.cosmic-dd-row-name')).map((n) => n.textContent)
    expect(names.length).toBeGreaterThan(0)
    expect(names.every((n) => /mar/i.test(n ?? ''))).toBe(true)
    fireEvent.change(box, { target: { value: 'zzzz' } })
    expect(menu().textContent).toContain('Nothing matches.')
  })

  it('a row shows its full text on hover; the header ticks the open card and keeps its test id', () => {
    render(<>
      <DropdownRowContent icon="✨" name="Alpha Centauri" subtitle="Rigil Kentaurus (Alpha Centauri A), Toliman (Alpha Centauri B), Proxima" />
      <DropdownCardHeader testId="h" level="L4" icon="💫" name="Orion Spur" type="Spiral Arm" selected onOpen={() => undefined} />
    </>)
    expect(document.querySelector('.cosmic-dd-row')?.getAttribute('title')).toContain('Proxima')
    expect(screen.getByTestId('h').getAttribute('aria-current')).toBe('true')
    expect(screen.getByTestId('h').textContent).toContain('✓')
  })
})
