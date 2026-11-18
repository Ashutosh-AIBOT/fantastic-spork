// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { HOME_PATH } from '../../src/shared/cosmos'

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }) })
afterEach(cleanup)
const openPage = (id: string): void => { fireEvent.click(screen.getByTestId('observatory-btn')); fireEvent.click(screen.getByTestId(`observatory-${id}`)) }

describe('Observatory dropdown', () => {
  it('sits after Planet and before Home / Working Space, with the three pages', () => {
    const { container } = render(<CosmosPath />)
    const order = [...container.querySelectorAll('[data-testid="cosmos-planet"],[data-testid="observatory-btn"],[data-testid="nav-mode-btn"]')].map((e) => e.getAttribute('data-testid'))
    expect(order).toEqual(['cosmos-planet', 'observatory-btn', 'nav-mode-btn'])
    fireEvent.click(screen.getByTestId('observatory-btn'))
    expect(screen.getAllByRole('menuitem').map((b) => b.textContent)).toEqual(['📊 Planet Stats', '👥 Planet People', '📈 Planet Growth'])
  })
  it('Earth stats, people and growth open in a window and close with Escape', () => {
    render(<CosmosPath />)
    openPage('stats')
    expect(screen.getByRole('dialog', { name: /Planet Stats of Earth/ })).toBeTruthy()
    expect(screen.getByText('12,756 km')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    openPage('people')
    expect(screen.getByText(/About 8.2 billion people/)).toBeTruthy()
    expect(screen.getByText('India')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    openPage('growth')
    expect(screen.getByRole('img', { name: /World population/ })).toBeTruthy()
  })
  it('another planet shows its own stats and an honest empty people / growth page', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('cosmos-planet')); fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Mars/.test(b.textContent ?? ''))!)
    openPage('people')
    expect(screen.getByText(/No people live on Mars/)).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    openPage('growth')
    expect(screen.getByText('No data yet for this planet.')).toBeTruthy()
  })
  it('a planet with no data yet says so; no planet chosen means no Observatory button', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('cosmos-star-system')); fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Alpha Centauri/.test(b.textContent ?? ''))!)
    openPage('stats')
    expect(screen.getByText('No data yet for this planet.')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByTestId('cosmos-star-system')); fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Sirius/.test(b.textContent ?? ''))!)
    expect(screen.queryByTestId('observatory-btn')).toBeNull()
  })
})
