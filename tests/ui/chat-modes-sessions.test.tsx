// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useChatSession } from '../../src/renderer/src/components/agents/use-chat-session'
import { convKey, getConv, latestConvId, listConvs, saveConv, summaryOf, sysDayId } from '../../src/renderer/src/lib/chats/conversations'

const k = convKey('card', 'p9')
const user = (text: string, id = 1) => ({ id, mine: true, text })
const bot = (text: string, id = 2) => ({ id, mine: false, text })

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('each mode has its own chats; System has one per day', () => {
  it('chats are listed per mode; a chat saved without a mode is a Chat', () => {
    saveConv(k, 'n1', [user('hello')], 1000)
    saveConv(k, 'g1', [user('earn money')], 2000, 'goals')
    saveConv(k, 'sys-2026-11-28', [user('what ran?'), bot('**Morning routine ran**\nall fine')], 3000, 'system')
    expect(listConvs(k, 'normal').map((c) => c.id)).toEqual(['n1'])
    expect(listConvs(k, 'goals').map((c) => c.id)).toEqual(['g1'])
    expect(listConvs(k, 'system').map((c) => c.id)).toEqual(['sys-2026-11-28'])
    expect(listConvs(k)).toHaveLength(3)
    expect(latestConvId(k, 'goals')).toBe('g1')
  })
  it('a System day: titled by its date, with a one-line summary of how it went', () => {
    saveConv(k, 'sys-2026-11-28', [user('what ran?'), bot('**Morning routine ran**\nall fine')], 3000, 'system')
    const c = getConv(k, 'sys-2026-11-28')!
    expect(c.title).toBe('System · 2026-11-28'); expect(c.summary).toBe('Morning routine ran')
    expect(summaryOf([user('q'), { ...bot('Working…', 3), job: { mode: 'system', status: 'working' } }])).toBe('')
    expect(sysDayId(new Date(2026, 10, 9))).toBe('sys-2026-11-09')
  })
  it('switching mode opens that mode\'s latest chat; System opens today\'s; New chat in System stays on today', () => {
    saveConv(k, 'g1', [user('goal one')], 5000, 'goals')
    const { result } = renderHook(() => useChatSession('card', 'p9'))
    expect(result.current.mode).toBe('normal')
    act(() => result.current.setMode('goals')); expect(result.current.session).toBe('g1')
    act(() => result.current.setMode('system')); expect(result.current.session).toBe(sysDayId())
    act(() => result.current.newChat()); expect(result.current.session).toBe(sysDayId())
    act(() => result.current.setMode('normal')); expect(result.current.session).not.toBe('g1'); expect(result.current.session).not.toBe(sysDayId())
    expect(localStorage.getItem('cosmic:chat-mode:p9')).toBe('normal')
  })
})
