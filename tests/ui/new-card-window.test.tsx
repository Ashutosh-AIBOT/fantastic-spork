// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CreateCardHost } from '../../src/renderer/src/layout/CreateCardHost'
import { useCreateCardUi } from '../../src/renderer/src/lib/create-card-ui'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useDomainPick } from '../../src/renderer/src/lib/domain-pick'
import { CARD_TYPES } from '../../src/shared/card-types'
import type { Profile } from '../../src/shared/types'

const prof = (id: string, accountScope: string): Profile => ({ id, displayName: id, customName: id === 'p1' ? 'Priya' : id, accountScope, apps: {} } as unknown as Profile)
const upsert = vi.fn(async () => undefined)
const syncNow = vi.fn(async () => undefined)
const setToast = vi.fn()
const onAddProfile = vi.fn()
const host = (profiles: Profile[], activeProfileId: string | null) => <CreateCardHost profiles={profiles} activeProfileId={activeProfileId} companyName="Acme Studio" isBasicActive={false} setToast={setToast} onAddProfile={onAddProfile} />

beforeEach(() => {
  localStorage.clear(); upsert.mockClear(); syncNow.mockClear(); setToast.mockClear(); onAddProfile.mockClear()
  useCreateCardUi.setState({ type: null }); useDomainPick.setState({ byCard: {}, filter: null })
  useDashboardStore.setState({ upsertProject: upsert, syncNow, snapshot: { projects: [{ project: { id: 'x', profileId: 'p1' } }], manualTokens: [], syncIntervalSeconds: 300 } } as never)
  ;(window as unknown as { api: unknown }).api = { profiles: { setEmbedVisible: vi.fn(), clearActiveApp: vi.fn() } }
})
afterEach(cleanup)

describe('The create-card window', () => {
  it('shows nothing until some add-card button opens it', () => {
    render(host([prof('p1', 'individual')], 'p1'))
    expect(screen.queryByTestId('new-card-window')).toBeNull()
    act(() => useCreateCardUi.getState().open('freelance'))
    expect(screen.getByTestId('new-card-window')).toBeTruthy()
  })
  it('has Freelancing chosen and asks only for a name and an optional domain, in the profile you are in', () => {
    useCreateCardUi.setState({ type: 'freelance' })
    render(host([prof('p1', 'individual')], 'p1'))
    const select = screen.getByTestId('card-type-select') as HTMLSelectElement
    expect(select.value).toBe('freelance')
    const options = [...select.options]
    expect(options).toHaveLength(CARD_TYPES.filter((t) => !t.system).length)
    expect(options.filter((o) => !o.disabled).map((o) => o.value)).toEqual(['freelance', 'auto_job_apply'])
    expect(options.filter((o) => o.disabled).every((o) => /Coming soon/.test(o.textContent ?? ''))).toBe(true)
    expect(screen.getByTestId('card-type-description').textContent).toMatch(/Client communication/)
    expect(screen.getByLabelText('Card name')).toBeTruthy()
    expect(screen.getByTestId('new-card-domain')).toBeTruthy()
    expect(screen.queryByText(/client name/i)).toBeNull()
    expect(screen.queryByText(/select profile owner/i)).toBeNull()
    expect(screen.getByTestId('new-card-where').textContent).toBe('In profile: Priya · Acme Studio')
  })
  it('keeps Create card disabled with a hint until a name is typed, then creates in that profile with the domain', async () => {
    useCreateCardUi.setState({ type: 'freelance' })
    render(host([prof('p1', 'individual')], 'p1'))
    const submit = screen.getByTestId('new-card-submit') as HTMLButtonElement
    expect(submit.disabled).toBe(true)
    expect(screen.getByTestId('new-card-hint').textContent).toMatch(/Type a card name/)
    fireEvent.change(screen.getByLabelText('Card name'), { target: { value: 'Acme Redesign' } })
    fireEvent.change(screen.getByTestId('new-card-domain'), { target: { value: '31' } })
    expect(submit.disabled).toBe(false)
    await act(async () => { fireEvent.click(submit) })
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ name: 'Acme Redesign', clientName: 'Acme Redesign', profileId: 'p1', cardType: 'freelance', powers: {} }))
    const id = (upsert.mock.calls[0] as unknown as [{ id: string }])[0].id
    expect(useDomainPick.getState().byCard[id]).toBe(31)
    expect(syncNow).toHaveBeenCalledWith(id)
    expect(useCreateCardUi.getState().type).toBeNull()
    expect(setToast).toHaveBeenCalledWith('New Project Card created.')
  })
  it('from a Global profile it uses the first Individual profile', async () => {
    useCreateCardUi.setState({ type: 'freelance' })
    render(host([prof('g', 'global'), prof('i1', 'individual')], 'g'))
    fireEvent.change(screen.getByLabelText('Card name'), { target: { value: 'Card' } })
    await act(async () => { fireEvent.click(screen.getByTestId('new-card-submit')) })
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ profileId: 'i1' }))
  })
  it('with no Individual profile it asks for a profile first and offers New Profile', () => {
    useCreateCardUi.setState({ type: 'freelance' })
    render(host([prof('g', 'global'), prof('o', 'observer')], 'g'))
    expect(screen.getByTestId('new-card-no-profile').textContent).toMatch(/Create a profile first/)
    expect(screen.queryByLabelText('Card name')).toBeNull()
    fireEvent.click(screen.getByTestId('new-card-add-profile'))
    expect(onAddProfile).toHaveBeenCalledTimes(1)
    expect(useCreateCardUi.getState().type).toBeNull()
  })
  it('an error from the store is shown and the window stays open', async () => {
    upsert.mockRejectedValueOnce(new Error('Disk full'))
    useCreateCardUi.setState({ type: 'freelance' })
    render(host([prof('p1', 'individual')], 'p1'))
    fireEvent.change(screen.getByLabelText('Card name'), { target: { value: 'Card' } })
    await act(async () => { fireEvent.click(screen.getByTestId('new-card-submit')) })
    expect((await screen.findByRole('alert')).textContent).toBe('Disk full')
    expect(screen.getByTestId('new-card-window')).toBeTruthy()
  })
})
