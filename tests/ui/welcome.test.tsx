// @vitest-environment jsdom
import React, { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WelcomePage, stepOf, useWelcomeUi } from '../../src/renderer/src/components/welcome'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { usePeople } from '../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../src/shared/cosmos'
import type { Company } from '../../src/shared/company-contract'
import type { Profile } from '../../src/shared/types'

const company = (name: string): Company => ({ id: 'c1', name, createdAt: '', updatedAt: '' })
const profile = (accountScope: string): Profile => ({ id: 'p1', displayName: 'x', accountScope } as unknown as Profile)
const person = { id: 'u1', name: 'Asha', planetId: 'earth', createdAt: '' }
const none = { placeConfirmed: false, profileDone: false, tail: null } as const

const api = {
  people: { list: vi.fn(), create: vi.fn(), setActive: vi.fn() },
  company: { create: vi.fn(), list: vi.fn() },
  dashboard: { getAiSettings: vi.fn(), saveAiSettings: vi.fn() }
}
const handle = vi.fn(async () => undefined)
const loadProfiles = vi.fn(async () => undefined)
let profiles: Profile[] = []

function Harness({ initial = [] as Company[] }: { initial?: Company[] }): React.JSX.Element {
  const [companies, setCompanies] = useState<Company[]>(initial)
  const [active, setActive] = useState<Company | null>(null)
  return <WelcomePage companies={companies} profiles={profiles} activeCompany={active} setActiveCompany={setActive} setCompanies={setCompanies} handleCreateAndAuthProfile={handle} loadProfiles={loadProfiles} />
}

beforeEach(() => {
  localStorage.clear(); profiles = []
  useCosmos.setState({ path: HOME_PATH })
  useWelcomeUi.setState({ ...none })
  usePeople.setState({ people: [], activeId: null, loaded: true })
  api.people.create.mockReset().mockResolvedValue({ ok: true, value: { people: [person], activeId: 'u1' } })
  api.company.create.mockReset().mockImplementation(async (name: string) => company(name))
  api.company.list.mockReset().mockResolvedValue([])
  api.dashboard.getAiSettings.mockReset().mockResolvedValue({ global: { hasKey: false } })
  api.dashboard.saveAiSettings.mockReset().mockResolvedValue(undefined)
  handle.mockClear(); loadProfiles.mockClear()
  ;(window as unknown as { api: unknown }).api = api
})
afterEach(cleanup)

describe('stepOf (worked out from what exists)', () => {
  it('goes place → identity → workspace → profile → finished, resuming where it stopped', () => {
    expect(stepOf({ hasPerson: false, companies: [], profiles: [], ui: none })).toBe('place')
    expect(stepOf({ hasPerson: false, companies: [], profiles: [], ui: { ...none, placeConfirmed: true } })).toBe('identity')
    expect(stepOf({ hasPerson: true, companies: [], profiles: [], ui: none })).toBe('workspace')
    expect(stepOf({ hasPerson: true, companies: [company('A')], profiles: [profile('observer')], ui: none })).toBe('profile')
    expect(stepOf({ hasPerson: true, companies: [company('A')], profiles: [profile('observer')], ui: { ...none, profileDone: true } })).toBe('finished')
    expect(stepOf({ hasPerson: true, companies: [company('A')], profiles: [profile('observer'), profile('individual')], ui: none })).toBe('finished')
    expect(stepOf({ hasPerson: true, companies: [company('A')], profiles: [profile('individual')], ui: { ...none, tail: 'ai' } })).toBe('ai')
  })
})

describe('Welcome page', () => {
  it('shows nothing to a returning member', () => {
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true }); profiles = [profile('individual')]
    render(<Harness initial={[company('Acme')]} />)
    expect(screen.queryByTestId('welcome-page')).toBeNull()
  })
  it('place step lists the real galaxies, then each level below the choice', () => {
    render(<Harness />)
    expect(screen.getByTestId('welcome-place')).toBeTruthy()
    for (const id of ['milky-way', 'andromeda', 'triangulum', 'whirlpool', 'pinwheel']) expect(screen.getByTestId(`welcome-pick-${id}`)).toBeTruthy()
    expect(screen.getByTestId('welcome-pick-orion-spur')).toBeTruthy()
    expect(screen.getByTestId('welcome-pick-solar-system')).toBeTruthy()
    expect(screen.getByTestId('welcome-pick-earth')).toBeTruthy()
    expect(screen.getAllByRole('img', { name: 'You are here' }).length).toBe(4)
    fireEvent.click(screen.getByTestId('welcome-pick-andromeda'))
    expect(screen.queryByTestId('welcome-pick-orion-spur')).toBeNull()
    expect(screen.getByText(/Nothing real is listed below/)).toBeTruthy()
    expect((screen.getByTestId('welcome-place-next') as HTMLButtonElement).disabled).toBe(true)
  })
  it('a planet without life explains why and Go to Earth brings the person home', () => {
    render(<Harness />)
    fireEvent.click(screen.getByTestId('welcome-pick-mars'))
    expect(screen.getByTestId('welcome-no-life').textContent).toMatch(/Life is not possible on Mars yet.*no liquid water.*create your identity on Earth/s)
    expect((screen.getByTestId('welcome-place-next') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByTestId('welcome-go-earth'))
    expect(useCosmos.getState().path).toEqual(HOME_PATH)
    expect((screen.getByTestId('welcome-place-next') as HTMLButtonElement).disabled).toBe(false)
  })
  it('walks the whole flow: identity, working space, profile, AI key, ready', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByTestId('welcome-place-next'))
    const name = screen.getByLabelText('Your name') as HTMLInputElement
    expect(name.value).toBe('')
    expect((screen.getByTestId('welcome-identity-submit') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(name, { target: { value: 'Asha' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-identity-submit')) })
    expect(api.people.create).toHaveBeenCalledWith('Asha', 'earth')

    await screen.findByTestId('welcome-workspace')
    fireEvent.change(screen.getByLabelText('Working space name'), { target: { value: 'Orbit Studio' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-workspace-submit')) })
    expect(api.company.create).toHaveBeenCalledWith('Orbit Studio')

    await screen.findByTestId('welcome-profile')
    expect(screen.getByTestId('welcome-profile').textContent).toContain('Orbit Studio')
    fireEvent.click(screen.getByTestId('welcome-kind-both'))
    fireEvent.change(screen.getByLabelText('Google email'), { target: { value: 'asha@example.com' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-profile-submit')) })
    expect(handle).toHaveBeenCalledWith('', 'asha@example.com', 'both')

    await screen.findByTestId('welcome-ai')
    fireEvent.click(screen.getByTestId('welcome-ai-skip'))
    expect(screen.getByTestId('welcome-current-workspace').textContent).toBe('Orbit Studio is your current working space.')
    fireEvent.click(screen.getByTestId('welcome-finish'))
    await waitFor(() => expect(screen.queryByTestId('welcome-page')).toBeNull())
  })
  it('the profile can be skipped, and the AI step says when a key already exists', async () => {
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true })
    api.dashboard.getAiSettings.mockResolvedValue({ global: { hasKey: true } })
    render(<Harness initial={[company('Acme')]} />)
    await screen.findByTestId('welcome-profile')
    fireEvent.click(screen.getByTestId('welcome-profile-skip'))
    expect(await screen.findByTestId('welcome-ai-set')).toBeTruthy()
    expect(handle).not.toHaveBeenCalled()
  })
  it('resumes at the working space step when a person exists but no working space', async () => {
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true })
    render(<Harness />)
    expect(await screen.findByTestId('welcome-workspace')).toBeTruthy()
    expect(screen.getByTestId('welcome-rail-workspace').className).toContain('is-current')
    expect(screen.getByTestId('welcome-rail-place').className).toContain('is-done')
  })
  it('an error from main is shown and nothing moves on', async () => {
    api.people.create.mockResolvedValue({ ok: false, error: 'This name already has an account on this planet.' })
    render(<Harness />)
    fireEvent.click(screen.getByTestId('welcome-place-next'))
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Asha' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-identity-submit')) })
    expect((await screen.findByRole('alert')).textContent).toMatch(/already has an account/)
    expect(screen.getByTestId('welcome-identity')).toBeTruthy()
  })
})
