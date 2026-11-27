// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CosmosPath, HomeMessage } from '../../src/renderer/src/components/browser/nav-mode'
import { useCosmos, useObservatory, homeTabTitle } from '../../src/renderer/src/lib/cosmos'
import { usePeople } from '../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../src/shared/cosmos'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'

const created = { people: [{ id: 'p1', name: 'Asha Rao', planetId: 'earth', createdAt: '' }], activeId: 'p1' }
const create = vi.fn()
beforeEach(() => {
  localStorage.clear()
  useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 }); useObservatory.setState({ view: 'people' })
  usePeople.setState({ people: [], activeId: null, loaded: true })
  create.mockReset().mockResolvedValue({ ok: true, value: created })
  ;(window as unknown as { api: unknown }).api = { people: { list: vi.fn(), create, setActive: vi.fn() } }
})
afterEach(cleanup)

const pickPlanet = (name: RegExp): void => { fireEvent.click(screen.getByTestId('cosmos-planet')); fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => name.test(b.textContent ?? ''))!) }

describe('People and accounts (D8/D9)', () => {
  it('a new member sees D8 Earthly Being but no D9 Identity/Workspace, and the welcome page', () => {
    render(<><CosmosPath /><HomeMessage /></>)
    expect(screen.getByTestId('people-btn').textContent).toContain('Earthly Being')
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
    expect(screen.getByText(/Welcome to Earth/)).toBeTruthy()
    expect(homeTabTitle()).toBe('Create account')
  })
  it('D8 Earthly Being sits after D7 Observatory and before D9 Identity once there is an account', () => {
    usePeople.setState({ ...created, loaded: true })
    const { container } = render(<CosmosPath />)
    const order = [...container.querySelectorAll('[data-testid="observatory-btn"],[data-testid="people-btn"],[data-testid="nav-mode-btn"]')].map((e) => e.getAttribute('data-testid'))
    expect(order).toEqual(['observatory-btn', 'people-btn', 'nav-mode-btn'])
    expect(screen.getByTestId('people-btn').textContent).toContain('Earthly Being')
    expect(screen.getByTestId('nav-mode-btn').textContent).toContain('Asha Rao')
  })
  it('creating an account on Earth asks for a name (nothing pre-filled), then shows Home / Working Space', async () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('people-btn')); fireEvent.click(screen.getByTestId('people-create'))
    const input = screen.getByLabelText('Your name') as HTMLInputElement
    expect(input.value).toBe('')
    expect((screen.getByTestId('create-account-submit') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(input, { target: { value: 'Asha Rao' } })
    await act(async () => { fireEvent.click(screen.getByTestId('create-account-submit')) })
    expect(create).toHaveBeenCalledWith('Asha Rao', 'earth', undefined)
    await waitFor(() => expect(screen.getByTestId('nav-mode-btn')).toBeTruthy())
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('an error from main is shown in the window', async () => {
    create.mockResolvedValue({ ok: false, error: 'This name already has an account on this planet.' })
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('people-btn')); fireEvent.click(screen.getByTestId('people-create'))
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Asha' } })
    await act(async () => { fireEvent.click(screen.getByTestId('create-account-submit')) })
    expect((await screen.findByRole('alert')).textContent).toMatch(/already has an account/)
  })
  it('on Mars the window explains why and sends the person to Earth', () => {
    render(<CosmosPath />)
    pickPlanet(/Mars/)
    fireEvent.click(screen.getByTestId('cosmos-celestial'))
    fireEvent.click(screen.getByTestId('cosmos-open-observatory'))
    expect(screen.queryByTestId('people-btn')).toBeNull() // D8 waits for a place
    fireEvent.click(screen.getByTestId('observatory-btn')); fireEvent.click(screen.getByTestId('observatory-people'))
    fireEvent.click(screen.getByTestId('people-btn')); fireEvent.click(screen.getByTestId('people-create'))
    expect(screen.getByText(/Life is not possible on Mars \/ Mangal yet/)).toBeTruthy()
    expect(screen.getByText(/no liquid water/)).toBeTruthy()
    expect(screen.getByText(/create your account on Earth/i)).toBeTruthy()
    expect(screen.queryByLabelText('Your name')).toBeNull()
    fireEvent.click(screen.getByTestId('go-to-earth'))
    expect(useCosmos.getState().path).toEqual(HOME_PATH)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('the welcome button opens the same create window', () => {
    render(<HomeMessage />)
    fireEvent.click(screen.getByTestId('welcome-create'))
    expect(screen.getByTestId('create-account-form')).toBeTruthy()
  })
})
