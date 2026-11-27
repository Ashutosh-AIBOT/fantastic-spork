// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { HOME_PATH } from '../../src/shared/cosmos'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }) })
afterEach(cleanup)

const open = (testId: string): string[] => { fireEvent.click(screen.getByTestId(testId)); return screen.queryAllByRole('menuitemradio').filter((b) => !b.getAttribute('data-testid')?.startsWith('cosmos-info')).map((b) => b.textContent ?? '') }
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
    // P18 rows: the icon sits in its own tile, the name in .cosmic-dd-row-name
    const names = Array.from(document.querySelectorAll('[role="menuitemradio"] .cosmic-dd-row-name')).map((n) => (n.textContent ?? '').replace(/●.*$/, ''))
    expect(items).toHaveLength(6)
    expect(names).toEqual(['Scutum–Centaurus Arm', 'Perseus Arm', 'Sagittarius Arm', 'Norma Arm', 'Outer Arm', 'Orion Spur (Orion Arm)'])
    expect(items[5]).toMatch(/Orion Spur/)
  })
  it('Star System shows the 5 systems and Celestial Bodies (D5) shows the 10 Solar System bodies (8 planets + Sun + Moon)', () => {
    render(<CosmosPath />)
    expect(open('cosmos-star-system')).toHaveLength(5)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(open('cosmos-planet')).toHaveLength(10)
  })
  it('picking another system changes the planets; Sirius has none so no D6 Celestial Body button shows', () => {
    render(<CosmosPath />)
    choose('cosmos-star-system', /Barnard's Star/)
    expect(open('cosmos-planet')).toHaveLength(4)
    fireEvent.keyDown(document, { key: 'Escape' })
    choose('cosmos-star-system', /Sirius System/)
    expect(open('cosmos-planet')).toHaveLength(0)
    expect(screen.queryByTestId('cosmos-celestial')).toBeNull()
  })
  it('Andromeda has nothing real below it: no star system, planet or celestial body button', () => {
    render(<CosmosPath />)
    choose('cosmos-galaxy', /Andromeda/)
    expect(open('cosmos-spiral-arm')).toHaveLength(0)
    for (const id of ['cosmos-star-system', 'cosmos-planet', 'cosmos-celestial']) expect(screen.queryByTestId(id)).toBeNull()
  })
  it('D9 Identity / Workspace shows only on Earth once Observatory is opened', () => {
    useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 })
    render(<CosmosPath />)
    expect(screen.getByTestId('nav-mode-btn')).toBeTruthy()
    choose('cosmos-planet', /Mars/)
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
  })
})
