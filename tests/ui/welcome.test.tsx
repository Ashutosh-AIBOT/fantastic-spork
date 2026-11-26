// @vitest-environment jsdom
import React, { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WelcomePage, stepOf, useWelcomeUi } from '../../src/renderer/src/components/welcome'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { usePeople } from '../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../src/shared/cosmos'
import type { Company } from '../../src/shared/company-contract'
import type { Profile } from '../../src/shared/types'

const company = (name: string): Company => ({ id: 'c1', name, createdAt: '', updatedAt: '' })
const profile = (accountScope: string): Profile => ({ id: 'p1', displayName: 'x', accountScope } as unknown as Profile)
const person = { id: 'u1', name: 'Asha', planetId: 'earth', createdAt: '' }
const none = { placeConfirmed: false, profileDone: false, tail: null } as const
const goTo = (...ids: string[]): void => { for (const id of ids) fireEvent.click(screen.getByTestId(`welcome-pick-${id}`)) }

const api = {
  people: { list: vi.fn(), create: vi.fn(), setActive: vi.fn() },
  company: { create: vi.fn(), list: vi.fn() },
  dashboard: { getAiSettings: vi.fn(), saveAiSettings: vi.fn() }
}
const handle = vi.fn(async () => undefined)
const loadProfiles = vi.fn(async () => undefined)
let profiles: Profile[] = []
const upsert = vi.fn(async () => undefined)
const syncNow = vi.fn(async () => undefined)

function Harness({ initial = [] as Company[] }: { initial?: Company[] }): React.JSX.Element {
  const [companies, setCompanies] = useState<Company[]>(initial)
  const [active, setActive] = useState<Company | null>(null)
  return <WelcomePage companies={companies} profiles={profiles} activeCompany={active} setActiveCompany={setActive} setCompanies={setCompanies} handleCreateAndAuthProfile={handle} loadProfiles={loadProfiles} />
}

beforeEach(() => {
  localStorage.clear(); profiles = []
  useCosmos.setState({ path: HOME_PATH })
  useWelcomeUi.setState({ ...none, place: {} })
  usePeople.setState({ people: [], activeId: null, loaded: true })
  api.people.create.mockReset().mockResolvedValue({ ok: true, value: { people: [person], activeId: 'u1' } })
  api.company.create.mockReset().mockImplementation(async (name: string) => company(name))
  api.company.list.mockReset().mockResolvedValue([])
  api.dashboard.getAiSettings.mockReset().mockResolvedValue({ global: { hasKey: false } })
  api.dashboard.saveAiSettings.mockReset().mockResolvedValue(undefined)
  handle.mockClear(); loadProfiles.mockClear(); upsert.mockClear(); syncNow.mockClear()
  useDashboardStore.setState({ upsertProject: upsert, syncNow } as never)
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
    expect(stepOf({ hasPerson: true, companies: [company('A')], profiles: [profile('individual')], ui: { ...none, tail: 'card' } })).toBe('card')
  })
})

describe('Welcome page', () => {
  it('numbers the steps and starts exactly under the top bar', () => {
    const bar = document.createElement('div'); bar.className = 'cosmic-topbar'
    bar.getBoundingClientRect = () => ({ bottom: 118 }) as DOMRect
    document.body.appendChild(bar)
    render(<Harness />)
    expect(screen.getByTestId('welcome-stepline').textContent).toBe('Step 1 of 7')
    expect(screen.getByTestId('welcome-page').style.top).toBe('118px')
    bar.remove()
  })
  it('shows nothing to a returning member', () => {
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true }); profiles = [profile('individual')]
    render(<Harness initial={[company('Acme')]} />)
    expect(screen.queryByTestId('welcome-page')).toBeNull()
  })
  it('starts with only the five galaxies and nothing chosen or hinted', () => {
    render(<Harness />)
    for (const id of ['milky-way', 'andromeda', 'triangulum', 'whirlpool', 'pinwheel']) expect(screen.getByTestId(`welcome-pick-${id}`)).toBeTruthy()
    expect(screen.queryByTestId('welcome-level-arm')).toBeNull()
    expect(screen.queryByTestId('welcome-level-system')).toBeNull()
    expect(screen.queryByTestId('welcome-level-planet')).toBeNull()
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0)
    expect(screen.queryByRole('img', { name: 'You are here' })).toBeNull()
    expect(screen.getByTestId('welcome-journey').textContent).toBe('Your journey starts here.')
    expect((screen.getByTestId('welcome-place-next') as HTMLButtonElement).disabled).toBe(true)
  })
  it('each choice opens the next map with only what is charted, and changing a level clears the ones below', () => {
    render(<Harness />)
    goTo('milky-way')
    expect(screen.getByTestId('welcome-level-arm').textContent).toContain('6 charted')
    goTo('orion-spur')
    expect(screen.getByTestId('welcome-level-system').textContent).toContain('5 charted')
    goTo('solar-system')
    expect(screen.getByTestId('welcome-level-planet').textContent).toContain('10 charted')
    expect(screen.getByTestId('welcome-journey').textContent).toBe('Milky Way  ›  Orion Spur (Orion Arm)  ›  Solar System')
    goTo('perseus')
    expect(screen.queryByTestId('welcome-level-system')?.textContent).toContain('No star systems are charted in Perseus Arm yet.')
    expect(screen.queryByTestId('welcome-level-planet')).toBeNull()
  })
  it('says honestly when nothing is charted: a galaxy without arms and a system without planets', () => {
    render(<Harness />)
    goTo('andromeda')
    expect(screen.getByTestId('welcome-level-arm').textContent).toContain('No spiral arms are charted for Andromeda Galaxy (M31) yet.')
    goTo('milky-way', 'orion-spur', 'sirius')
    expect(screen.getByTestId('welcome-level-planet').textContent).toContain('No planets are confirmed in Sirius System yet.')
    expect((screen.getByTestId('welcome-place-next') as HTMLButtonElement).disabled).toBe(true)
  })
  it('a planet without life explains why; Go to Earth selects Earth; Continue sets the path and opens the identity step', () => {
    render(<Harness />)
    goTo('milky-way', 'orion-spur', 'solar-system', 'mars')
    expect(screen.getByTestId('welcome-no-life').textContent).toMatch(/Life is not possible on Mars \/ Mangal yet.*no liquid water.*create your identity on Earth/s)
    expect((screen.getByTestId('welcome-place-next') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByTestId('welcome-go-earth'))
    expect(screen.getByTestId('welcome-pick-earth').getAttribute('aria-checked')).toBe('true')
    const next = screen.getByTestId('welcome-place-next') as HTMLButtonElement
    expect(next.disabled).toBe(false)
    fireEvent.click(next)
    expect(useCosmos.getState().path).toEqual(HOME_PATH)
    expect(screen.getByTestId('welcome-identity')).toBeTruthy()
  })
  it('walks the whole flow: identity, working space, profile, AI key, ready', async () => {
    render(<Harness />)
    goTo('milky-way', 'orion-spur', 'solar-system', 'earth')
    fireEvent.click(screen.getByTestId('welcome-place-next'))
    const name = screen.getByLabelText('Your name') as HTMLInputElement
    expect(name.value).toBe('')
    expect((screen.getByTestId('welcome-identity-submit') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(name, { target: { value: 'Asha' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-identity-submit')) })
    expect(api.people.create).toHaveBeenCalledWith('Asha', 'earth', undefined)

    await screen.findByTestId('welcome-workspace')
    fireEvent.change(screen.getByLabelText('Working space name'), { target: { value: 'Orbit Studio' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-workspace-submit')) })
    expect(api.company.create).toHaveBeenCalledWith('Orbit Studio')

    await screen.findByTestId('welcome-profile')
    expect(screen.getByTestId('welcome-profile').textContent).toContain('Orbit Studio')
    fireEvent.click(screen.getByTestId('welcome-kind-both'))
    fireEvent.change(screen.getByLabelText('Google email'), { target: { value: 'asha@example.com' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-profile-submit')) })
    expect(handle).toHaveBeenCalledWith('Asha', 'asha@example.com', 'both')

    await screen.findByTestId('welcome-ai')
    fireEvent.click(screen.getByTestId('welcome-ai-next'))
    expect(screen.getByTestId('welcome-stepline').textContent).toBe('Step 6 of 7')
    expect(screen.getByTestId('welcome-card-step')).toBeTruthy()
    expect(screen.getByTestId('welcome-card-skip')).toBeTruthy()
    fireEvent.click(screen.getByTestId('welcome-card-skip'))
    expect(screen.getByTestId('welcome-stepline').textContent).toBe('Step 7 of 7')
    expect(screen.getByTestId('welcome-current-workspace').textContent).toBe('Orbit Studio is your current working space.')
    fireEvent.click(screen.getByTestId('welcome-finish'))
    await waitFor(() => expect(screen.queryByTestId('welcome-page')).toBeNull())
  })
  it('the profile step has no skip button, names the profile after the person by default, and a typed name wins', async () => {
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true })
    render(<Harness initial={[company('Acme')]} />)
    await screen.findByTestId('welcome-profile')
    expect(screen.queryByText(/skip/i)).toBeNull()
    expect((screen.getByLabelText('Profile name') as HTMLInputElement).placeholder).toBe('Asha')
    fireEvent.change(screen.getByLabelText('Google email'), { target: { value: 'a@example.com' } })
    fireEvent.change(screen.getByLabelText('Profile name'), { target: { value: 'Studio Lead' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-profile-submit')) })
    expect(handle).toHaveBeenCalledWith('Studio Lead', 'a@example.com', 'individual')
  })
  it('the AI step has no skip wording and says when a key already exists', async () => {
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true })
    useWelcomeUi.setState({ profileDone: true, tail: 'ai' })
    api.dashboard.getAiSettings.mockResolvedValue({ global: { hasKey: true } })
    render(<Harness initial={[company('Acme')]} />)
    expect(await screen.findByTestId('welcome-ai-set')).toBeTruthy()
    expect(screen.queryByText(/skip/i)).toBeNull()
    expect(screen.getByTestId('welcome-ai-next').textContent).toBe('Continue')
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
    goTo('milky-way', 'orion-spur', 'solar-system', 'earth')
    fireEvent.click(screen.getByTestId('welcome-place-next'))
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Asha' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-identity-submit')) })
    expect((await screen.findByRole('alert')).textContent).toMatch(/already has an account/)
    expect(screen.getByTestId('welcome-identity')).toBeTruthy()
  })
  it('step 6 adds the first card in the current profile (name and optional domain), then step 7 is Ready', async () => {
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true })
    useWelcomeUi.setState({ profileDone: true, tail: 'card' })
    profiles = [profile('observer'), { ...profile('individual'), id: 'p9', customName: 'Studio Lead' } as Profile]
    render(<Harness initial={[company('Acme')]} />)
    expect(screen.getByTestId('welcome-card-step').textContent).toContain('Studio Lead')
    const select = screen.getByTestId('card-type-select') as HTMLSelectElement
    expect(select.value).toBe('freelance')
    expect(select.options.length).toBeGreaterThan(20)
    expect([...select.options].filter((o) => !o.disabled).map((o) => o.value)).toEqual(['freelance', 'auto_job_apply'])
    const submit = screen.getByTestId('welcome-card-submit') as HTMLButtonElement
    expect(submit.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Card name'), { target: { value: 'Acme Redesign' } })
    fireEvent.change(screen.getByLabelText('Domain'), { target: { value: '31' } })
    await act(async () => { fireEvent.click(submit) })
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ name: 'Acme Redesign', clientName: 'Acme Redesign', profileId: 'p9', cardType: 'freelance' }))
    expect(syncNow).toHaveBeenCalled()
    expect(screen.getByTestId('welcome-stepline').textContent).toBe('Step 7 of 7')
    expect(screen.getByTestId('welcome-done')).toBeTruthy()
  })
  it('an error while creating the card is shown and the page stays on step 6', async () => {
    upsert.mockRejectedValueOnce(new Error('Disk full'))
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true })
    useWelcomeUi.setState({ profileDone: true, tail: 'card' })
    profiles = [{ ...profile('individual'), id: 'p9' } as Profile]
    render(<Harness initial={[company('Acme')]} />)
    fireEvent.change(screen.getByLabelText('Card name'), { target: { value: 'X' } })
    await act(async () => { fireEvent.click(screen.getByTestId('welcome-card-submit')) })
    expect((await screen.findByRole('alert')).textContent).toBe('Disk full')
    expect(screen.getByTestId('welcome-card-step')).toBeTruthy()
  })
})
