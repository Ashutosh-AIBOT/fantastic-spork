// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HubsModal } from '../../../src/hubs/ui'

const hub = { id: 'h1', companyId: 'co', name: 'Launch', createdBy: 'o', memberCardIds: ['c1'], createdAt: 'n' }
const member = (over = {}) => ({ cardId: 'c1', cardName: 'Alpha', profileId: 'p1', profileName: 'Priya', powers: [{ id: 'slack', name: 'Slack', state: 'ok' }], grant: null, present: true, ...over })
const view = (m = [member()]) => ({ hub, members: m, tasks: [] })
const ok = <T,>(value: T) => Promise.resolve({ ok: true as const, value })
let api: Record<string, ReturnType<typeof vi.fn>>

beforeEach(() => {
  api = {
    list: vi.fn(() => ok([hub])), candidates: vi.fn(() => ok([{ cardId: 'c1', cardName: 'Alpha', profileId: 'p1', profileName: 'Priya', member: true }, { cardId: 'c2', cardName: 'Beta', profileId: 'p2', profileName: 'Sam', member: false }])),
    view: vi.fn(() => ok(view())), create: vi.fn(() => ok(hub)), addMember: vi.fn(() => ok(view())), removeMember: vi.fn(() => ok(view([]))),
    setGrant: vi.fn(() => ok(view([member({ grant: 'ask' })]))), delete: vi.fn(() => ok(true)), activity: vi.fn(() => ok([]))
  }
  ;(window as any).api = { hubs: api }
})
afterEach(cleanup)
const open = (props = {}) => render(<HubsModal open onClose={() => undefined} companyId="co" {...props} />)

describe('Hubs window', () => {
  it('says what is missing when the working space has no hubs', async () => {
    api.list.mockReturnValue(ok([]))
    open()
    expect(await screen.findByText(/No hubs yet/)).toBeTruthy()
  })
  it('opens a hub and shows members with their power pills', async () => {
    open()
    fireEvent.click(await screen.findByText('Launch'))
    expect(await screen.findByText('Alpha')).toBeTruthy()
    expect(screen.getByText('Slack')).toBeTruthy()
    expect(screen.getByText(/Priya/)).toBeTruthy()
  })
  it('creates a hub from cards grouped by profile', async () => {
    open()
    fireEvent.click(await screen.findByText('+ New hub'))
    expect(await screen.findByText('Priya')).toBeTruthy()
    expect(screen.getByText('Sam')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Hub name'), { target: { value: 'Launch' } })
    fireEvent.click(screen.getByLabelText(/Beta/))
    fireEvent.click(screen.getByText('Create hub'))
    await waitFor(() => expect(api.create).toHaveBeenCalledWith({ companyId: 'co', name: 'Launch', cardIds: ['c2'] }))
  })
  it('changes a permission; the default is nothing', async () => {
    open()
    fireEvent.click(await screen.findByText('Launch'))
    fireEvent.click(await screen.findByText('Permissions'))
    const select = (await screen.findByLabelText('Permission for Alpha')) as HTMLSelectElement
    expect(select.value).toBe('')
    fireEvent.change(select, { target: { value: 'ask' } })
    await waitFor(() => expect(api.setGrant).toHaveBeenCalledWith({ hubId: 'h1', cardId: 'c1', level: 'ask' }))
  })
  it('is honest about the tasks list and the Hub agent', async () => {
    open()
    fireEvent.click(await screen.findByText('Launch'))
    fireEvent.click(await screen.findByText('Shared tasks'))
    expect(await screen.findByText(/No shared tasks yet/)).toBeTruthy()
    fireEvent.click(screen.getByText('Hub agent'))
    expect(screen.getByText(/not built yet/)).toBeTruthy()
  })
  it('shows a removed card plainly', async () => {
    api.view.mockReturnValue(ok(view([member({ present: false, cardName: 'Card removed', profileName: '' })])))
    open()
    fireEvent.click(await screen.findByText('Launch'))
    expect(await screen.findByText(/no longer exists/)).toBeTruthy()
  })
  it('the Observer can look but not change', async () => {
    open({ readOnly: true })
    expect(await screen.findByText(/Observer can look/)).toBeTruthy()
    expect(screen.queryByText('+ New hub')).toBeNull()
    fireEvent.click(await screen.findByText('Launch'))
    await screen.findByText('Alpha')
    expect(screen.queryByText('Remove')).toBeNull()
    expect(screen.queryByText('Delete hub')).toBeNull()
  })
  it('shows an error from main instead of failing silently', async () => {
    api.list.mockReturnValue(Promise.resolve({ ok: false as const, error: 'Boom' }))
    open()
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})
