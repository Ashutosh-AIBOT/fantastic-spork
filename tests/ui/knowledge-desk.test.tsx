// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardCommonPage, isCommonTab, withCommonRows } from '../../src/renderer/src/components/smart-ai'
import { localDay } from '../../src/shared/report-centre'
import type { DeskItem } from '../../src/shared/desk'

const item = (n: number, o: Partial<DeskItem> = {}): DeskItem => ({ id: `i${n}`, kind: 'important', title: `Item ${n}`, summary: `Summary ${n}`, url: `https://x.com/${n}`, source: 'remoteok', addedBy: 'learning', reason: `matches your goals: python ${n}`, score: 70, addedAt: Date.now(), day: localDay(Date.now()), ...o })
const list = vi.fn(); const hist = vi.fn(); const learn = vi.fn()
beforeEach(() => {
  list.mockReset().mockResolvedValue({ ok: true, value: { items: [item(1), item(2, { kind: 'news' })], last: { personId: 'p', at: Date.now(), read: 212, kept: 9, byKind: { news: 5, important: 3, critical: 1 } } } })
  hist.mockReset().mockResolvedValue({ ok: true, value: [{ day: localDay(Date.now()), counts: { news: 5, important: 3, critical: 1 } }, { day: '2026-11-20', counts: { news: 1, important: 0, critical: 0 } }] })
  learn.mockReset().mockResolvedValue({ ok: true, value: {} })
  Object.assign(window, { api: { collections: { deskList: list, deskHistory: hist, deskLearnNow: learn }, people: { data: async () => ({ ok: true, value: { values: {}, entries: [] } }) } } })
})
afterEach(cleanup)

describe('Knowledge Desk', () => {
  it('is a sidebar dropdown on every card: Today news, Important info, Critical learning, History', () => {
    const g = withCommonRows([{ id: 'start', title: 'Start', items: [] }], 'x', () => undefined, 0, 'p').find((x) => x.id === 'knowledge-desk')!
    expect(g.title).toMatch(/Knowledge Desk/); expect(g.items.map((i) => i.label)).toEqual(['Today news', 'Important info', 'Critical learning', 'History']); expect(g.items.every((i) => isCommonTab(i.id))).toBe(true)
  })
  it('Today news: the day, the last learning in words, each item with why it was kept, who added it and when; Learn now', async () => {
    render(<CardCommonPage tab="card-desk-news" />)
    await screen.findByText('Item 1')
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ kind: 'news', day: localDay(Date.now()) }))
    expect(screen.getByTestId('desk-last').textContent).toContain('read 212 items, kept 9 (3 important, 1 critical, 5 news)')
    expect(screen.getByTestId('desk-item-i1').textContent).toMatch(/Why kept: matches your goals: python 1/); expect(screen.getByTestId('desk-item-i1').textContent).toMatch(/by learning/)
    fireEvent.click(screen.getByTestId('desk-learn')); await waitFor(() => expect(learn).toHaveBeenCalled())
  })
  it('yesterday and an older day go to the query; an empty day says what to expect', async () => {
    render(<CardCommonPage tab="card-desk-news" />)
    await screen.findByText('Item 1')
    fireEvent.click(screen.getByTestId('desk-yesterday')); await waitFor(() => expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ day: localDay(Date.now() - 86_400_000) })))
    list.mockResolvedValue({ ok: true, value: { items: [], last: null } }); fireEvent.change(await screen.findByTestId('desk-older'), { target: { value: '2026-11-20' } })
    await waitFor(() => expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ day: '2026-11-20' }))); expect((await screen.findByTestId('desk-empty')).textContent).toMatch(/learning times/)
  })
  it('Important info lists everything (no day), searchable and paged', async () => {
    list.mockResolvedValue({ ok: true, value: { items: Array.from({ length: 30 }, (_, i) => item(i + 1)), last: null } })
    render(<CardCommonPage tab="card-desk-important" />)
    await screen.findByText('Item 1'); expect(list).toHaveBeenCalledWith(expect.objectContaining({ kind: 'important', day: undefined }))
    expect(screen.getByTestId('desk-list').children).toHaveLength(25); fireEvent.click(screen.getByTestId('desk-next')); expect(screen.getByTestId('desk-list').children).toHaveLength(5)
    fireEvent.change(screen.getByTestId('desk-text'), { target: { value: 'Item 7' } }); expect(screen.getByTestId('desk-list').children).toHaveLength(1)
  })
  it('History: every day with counts; opening a day shows what was added then', async () => {
    render(<CardCommonPage tab="card-desk-history" />)
    const d = await screen.findByTestId('dh-2026-11-20'); expect(d.textContent).toContain('1 news')
    fireEvent.click(d.querySelector('button')!); await waitFor(() => expect(list).toHaveBeenCalledWith(expect.objectContaining({ day: '2026-11-20' }))); expect(await screen.findByTestId('dh-items')).toBeTruthy()
  })
  it('an agent note with no web link still shows, without a link', async () => {
    list.mockResolvedValue({ ok: true, value: { items: [item(9, { url: 'cosmic://agent/hermes/abc', title: 'Hermes note' })], last: null } })
    render(<CardCommonPage tab="card-desk-critical" />); const row = await screen.findByTestId('desk-item-i9'); expect(row.querySelector('a')).toBeNull(); expect(row.textContent).toContain('Hermes note')
  })
})

import { KeepButton } from '../../src/renderer/src/components/agents/KeepButton'
describe('keep an answer you liked', () => {
  it('sends it to Important info with this chat as its address, then says kept (and again if it was already there)', async () => {
    const add = vi.fn().mockResolvedValueOnce({ ok: true, value: {} }).mockResolvedValueOnce({ ok: false, error: 'Already kept.' })
    Object.assign(window, { api: { collections: { deskAdd: add } } })
    render(<KeepButton cardId="vp-thiago-card-profilehome" msgId={7} text={'## Plan\n- **Do** the thing'} />)
    fireEvent.click(screen.getByTestId('keep-answer'))
    await waitFor(() => expect(screen.getByTestId('keep-answer').textContent).toBe('📌 Kept'))
    expect(add).toHaveBeenCalledWith({ personId: 'vp-person-thiago', item: expect.objectContaining({ kind: 'important', url: 'cosmic://chat/vp-thiago-card-profilehome/7', title: 'Plan Do the thing', source: 'chat' }) })
    cleanup(); render(<KeepButton cardId="c" msgId={1} text="x answer" />); fireEvent.click(screen.getByTestId('keep-answer')); await waitFor(() => expect(screen.getByTestId('keep-answer').textContent).toBe('📌 Already kept'))
  })
})
