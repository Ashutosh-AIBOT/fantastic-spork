// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ToolboxDropdown } from '../../src/renderer/src/components/toolbox'

const view = (on: Record<string, boolean>, enabled = true) => ({ enabled, apis: 1523, mcps: 2210, tools: ['findApi', 'findMcp', 'connector', 'web', 'deep'].map((key) => ({ key, on: on[key] ?? false, inherited: true })) })
afterEach(cleanup)
describe('Toolbox dropdown', () => {
  it('lists the tools with list sizes, flips a switch for this card, and keeps its open state', async () => {
    try { localStorage.clear() } catch { /* none */ }
    const state = { findApi: true, findMcp: true, connector: false, web: false, deep: true }
    const set = vi.fn(async (r: { key: string; on: boolean }) => { (state as Record<string, boolean>)[r.key] = r.on; return { ok: true, value: view(state) } })
    ;(window as unknown as { api: unknown }).api = { collections: { toolboxView: async () => ({ ok: true, value: view(state) }), toolboxSet: set } }
    const a = render(<ToolboxDropdown cardKey="card1" />)
    await waitFor(() => expect(screen.getByTestId('toolbox-toggle').textContent).toContain('3/6 on'))
    fireEvent.click(screen.getByTestId('toolbox-toggle'))
    expect(screen.getByTestId('toolbox-row-findApi').textContent).toContain('1,523'); expect(screen.getByTestId('toolbox-row-findMcp').textContent).toContain('2,210')
    fireEvent.click(screen.getByTestId('toolbox-switch-connector'))
    await waitFor(() => expect(screen.getByTestId('toolbox-switch-connector').getAttribute('aria-checked')).toBe('true'))
    expect(set).toHaveBeenCalledWith({ cardKey: 'card1', key: 'connector', on: true })
    a.unmount(); render(<ToolboxDropdown cardKey="card1" />); await waitFor(() => expect(screen.getByTestId('toolbox-row-findApi')).toBeTruthy())
  })
  it('switches are disabled with a note when the master switch is off', async () => {
    try { localStorage.setItem('cosmic:toolbox-open:c2', '1') } catch { /* none */ }
    ;(window as unknown as { api: unknown }).api = { collections: { toolboxView: async () => ({ ok: true, value: view({}, false) }), toolboxSet: vi.fn() } }
    render(<ToolboxDropdown cardKey="c2" />)
    expect(await screen.findByTestId('toolbox-master-off')).toBeTruthy(); expect((screen.getByTestId('toolbox-switch-findApi') as HTMLButtonElement).disabled).toBe(true)
  })
})
