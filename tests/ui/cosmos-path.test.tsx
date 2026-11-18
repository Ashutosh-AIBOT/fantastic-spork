// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { HOME_PATH } from '../../src/shared/cosmos'

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }) })
afterEach(cleanup)

const open = (testId: string): string[] => { fireEvent.click(screen.getByTestId(testId)); return screen.getAllByRole('menuitemradio').filter((b) => !b.getAttribute('data-testid')?.startsWith('cosmos-info')).map((b) => b.textContent ?? '') }
const choose = (testId: string, name: RegExp): void => { fireEvent.click(screen.getByTestId(testId)); fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => name.test(b.textContent ?? ''))!) }

describe('Cosmic path dropdowns', () => {
  it('Galaxy shows the 5 real galaxies, the Milky Way with the green dot', () => {
    render(<CosmosPath />)
    const items = open('cosmos-galaxy')
    expect(items).toHaveLength(5)
    expect(items[0]).toMatch(/Milky Way/)
    expect(items[0]).not.toMatch(/You are here|🌍/)
    expect(screen.getAllByTestId('cosmos-you').length).toBeGreaterThan(0)
  })
  it('Spiral Arm shows the 6 arms, the Orion Spur with the green dot', () => {
    render(<CosmosPath />)
    const items = open('cosmos-spiral-arm')
    expect(items.map((i) => i.replace(/^\S+ /, '').replace(/●.*$/, '').replace(/✓/, ''))).toEqual(['Scutum–Centaurus Arm', 'Perseus Arm', 'Sagittarius Arm', 'Norma Arm', 'Outer Arm', 'Orion Spur (Orion Arm)'])
    expect(items[5]).toMatch(/Orion Spur/)
  })
  it('Star System shows the 5 systems and Planet shows all 8 planets of the Solar System', () => {
    render(<CosmosPath />)
    expect(open('cosmos-star-system')).toHaveLength(5)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(open('cosmos-planet')).toHaveLength(8)
  })
  it('picking another system changes the planets; Sirius has none so no Planet button shows', () => {
    render(<CosmosPath />)
    choose('cosmos-star-system', /Barnard's Star/)
    expect(open('cosmos-planet')).toHaveLength(4)
    fireEvent.keyDown(document, { key: 'Escape' })
    choose('cosmos-star-system', /Sirius System/)
    expect(screen.queryByTestId('cosmos-planet')).toBeNull()
  })
  it('Andromeda has nothing real below it: no arm, system or planet button', () => {
    render(<CosmosPath />)
    choose('cosmos-galaxy', /Andromeda/)
    for (const id of ['cosmos-spiral-arm', 'cosmos-star-system', 'cosmos-planet']) expect(screen.queryByTestId(id)).toBeNull()
  })
  it('Home / Working Space shows only on Earth', () => {
    render(<CosmosPath />)
    expect(screen.queryByLabelText(/Working Space|Home/i)).toBeTruthy()
    choose('cosmos-planet', /Mars/)
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
  })
})
