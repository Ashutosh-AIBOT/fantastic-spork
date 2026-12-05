// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAutoSystemDayChat } from '../../src/renderer/src/components/agents/use-auto-system-day-chat'
import { convKey, getConv, saveConv, sysDayId } from '../../src/renderer/src/lib/chats/conversations'

afterEach(() => { localStorage.clear(); vi.restoreAllMocks() })

describe('useAutoSystemDayChat', () => {
  it('creates today\'s sys- chat from the ready plan when none exists yet', async () => {
    Object.assign(window, { api: { collections: { systemModeCardPlanGet: vi.fn(async () => ({ ok: true, value: { date: sysDayId().replace('sys-', ''), summary: 'Yesterday: shipped X.\n```json\n[{"title":"Do Y","minutes":30,"priority":1}]\n```', tasks: [] } })), onSystemModeCardPlansReady: vi.fn(() => () => undefined) } } })
    renderHook(() => useAutoSystemDayChat('scope-1|proj-demo', 'proj-demo'))
    await waitFor(() => { expect(getConv(convKey('scope-1|proj-demo', sysDayId()), sysDayId())).toBeTruthy() })
  })

  it('does nothing when today\'s chat already exists', async () => {
    const getPlan = vi.fn(async () => ({ ok: true, value: { date: '2099-01-01', summary: 'x', tasks: [] } }))
    Object.assign(window, { api: { collections: { systemModeCardPlanGet: getPlan, onSystemModeCardPlansReady: vi.fn(() => () => undefined) } } })
    const k = convKey('scope-1|proj-demo', sysDayId())
    saveConv(k, sysDayId(), [{ id: 1, mine: false, text: 'already here' }], Date.now(), 'system')
    renderHook(() => useAutoSystemDayChat('scope-1|proj-demo', 'proj-demo'))
    await new Promise((r) => setTimeout(r, 10))
    expect(getPlan).not.toHaveBeenCalled()
  })
})
