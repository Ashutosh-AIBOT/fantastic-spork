// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentKeyPanel } from '../../../src/All-Scrapping/suites-collection/full-control/slack/renderer/AgentKeyPanel'
import { keyOverview } from '../../../src/All-Scrapping/suites-collection/full-control/slack/renderer/key-view'

const ai = (over: any = {}) => ({ global: { hasKey: true, apiKeyMask: '••••glob' }, project: null, ...over })
let tabKeysList: ReturnType<typeof vi.fn>, tabKeySet: ReturnType<typeof vi.fn>, getAiSettings: ReturnType<typeof vi.fn>
beforeEach(() => {
  tabKeysList = vi.fn().mockResolvedValue({ ok: true, value: [] })
  tabKeySet = vi.fn().mockResolvedValue({ ok: true, value: [] })
  getAiSettings = vi.fn().mockResolvedValue(ai())
  ;(window as any).api = { collections: { tabKeysList, tabKeySet }, dashboard: { getAiSettings } }
})
afterEach(cleanup)
const mount = () => render(<AgentKeyPanel projectId="p1" tabId="tabA" tabLabel="Slack: Acme" />)

describe('keyOverview', () => {
  it('names the level in use in priority order', () => {
    expect(keyOverview({ tabMask: '••••t', cardMask: '••••c', globalMask: '••••g' }).inUse).toBe('tab')
    expect(keyOverview({ tabMask: null, cardMask: '••••c', globalMask: '••••g' }).inUseLabel).toBe('This project card')
    expect(keyOverview({ tabMask: null, cardMask: null, globalMask: '••••g' }).inUse).toBe('global')
    expect(keyOverview({ tabMask: null, cardMask: null, globalMask: null })).toMatchObject({ inUse: 'none', inUseLabel: 'Not configured' })
  })
})

describe('Agent API key page', () => {
  it('shows the three levels and that the global key is in use when nothing else is set', async () => {
    mount()
    expect((await screen.findByTestId('key-in-use')).textContent).toContain('Global settings')
    expect(screen.getByTestId('key-level-global').textContent).toContain('••••glob')
    expect(screen.getByTestId('key-level-tab').textContent).toContain('not set')
    expect(getAiSettings).toHaveBeenCalledWith({ projectId: 'p1' })
  })
  it('a card key beats global, but only when the card does not use the global key', async () => {
    getAiSettings.mockResolvedValue(ai({ project: { hasKey: true, useGlobal: false, apiKeyMask: '••••card' } }))
    mount(); expect((await screen.findByTestId('key-in-use')).textContent).toContain('project card')
    cleanup(); getAiSettings.mockResolvedValue(ai({ project: { hasKey: true, useGlobal: true, apiKeyMask: '••••card' } }))
    mount(); expect((await screen.findByTestId('key-in-use')).textContent).toContain('Global settings')
  })
  it('a tab key beats both and offers Remove', async () => {
    tabKeysList.mockResolvedValue({ ok: true, value: [{ tabId: 'tabA', mask: '••••tab1', updatedAt: 'x' }, { tabId: 'other', mask: '••••oth', updatedAt: 'x' }] })
    mount()
    expect((await screen.findByTestId('key-in-use')).textContent).toContain('This tab')
    expect(screen.getByTestId('key-level-tab').textContent).toContain('••••tab1')
    expect(screen.getByText('Remove tab key')).toBeTruthy()
  })
  it('says not configured when no level has a key', async () => {
    getAiSettings.mockResolvedValue(ai({ global: { hasKey: false, apiKeyMask: null } }))
    mount(); expect((await screen.findByTestId('key-in-use')).textContent).toContain('Not configured')
  })
  it('saving sends the key for this tab, clears the field, reloads and confirms', async () => {
    mount(); const input = await screen.findByLabelText('Key for this tab only') as HTMLInputElement
    expect(input.type).toBe('password')
    expect((screen.getByText('Save key') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(input, { target: { value: 'nvapi-FAKEFAKE0000abcd' } })
    tabKeysList.mockResolvedValue({ ok: true, value: [{ tabId: 'tabA', mask: '••••abcd', updatedAt: 'x' }] })
    fireEvent.click(screen.getByText('Save key'))
    expect(tabKeySet).toHaveBeenCalledWith({ projectId: 'p1', tabId: 'tabA', key: 'nvapi-FAKEFAKE0000abcd' })
    expect(await screen.findByText(/This tab now uses its own key/)).toBeTruthy()
    expect(input.value).toBe(''); expect(screen.getByTestId('key-in-use').textContent).toContain('This tab')
    expect(document.body.textContent).not.toContain('FAKEFAKE0000')
  })
  it('removing sends null', async () => {
    tabKeysList.mockResolvedValue({ ok: true, value: [{ tabId: 'tabA', mask: '••••tab1', updatedAt: 'x' }] })
    mount(); fireEvent.click(await screen.findByText('Remove tab key'))
    await waitFor(() => expect(tabKeySet).toHaveBeenCalledWith({ projectId: 'p1', tabId: 'tabA', key: null }))
  })
  it('a failed save shows why and keeps what was typed', async () => {
    tabKeySet.mockResolvedValue({ ok: false, error: 'Secure storage is not available on this machine, so the key was not saved.' })
    mount(); const input = await screen.findByLabelText('Key for this tab only') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'k' } }); fireEvent.click(screen.getByText('Save key'))
    expect((await screen.findByRole('alert')).textContent).toContain('Secure storage')
    expect(input.value).toBe('k')
  })
  it('a failed load shows the reason', async () => {
    tabKeysList.mockResolvedValue({ ok: false, error: 'This project no longer exists.' })
    mount(); expect((await screen.findByRole('alert')).textContent).toContain('no longer exists')
  })
})
