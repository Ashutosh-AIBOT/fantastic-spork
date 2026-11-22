import { beforeEach, describe, expect, it, vi } from 'vitest'
import { log } from '../../src/main/logging'

beforeEach(() => { log.clear() })

describe('repeated log lines', () => {
  it('the same line again within a minute is one line with a count, keeping its id and sending its new text to the live tail', () => {
    const seen: string[] = []; const off = log.subscribe((e) => seen.push(`${e.id}|${e.message}`))
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    for (let i = 0; i < 1800; i++) log.project('sys-001-x', 'info', 'sync', 'sync failed: Workspace not connected', undefined, 'Card X')
    spy.mockRestore(); off()
    const list = log.getRecent(); expect(list).toHaveLength(1); expect(list[0]!.message).toBe('sync failed: Workspace not connected ×1,800')
    expect(seen).toHaveLength(1800); expect(new Set(seen.map((s) => s.split('|')[0])).size).toBe(1); expect(seen.at(-1)).toContain('×1,800')
  })
  it('a different message, level, category or card starts a new line, and the lines of each card stay apart', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    log.project('a', 'info', 'sync', 'same'); log.project('a', 'info', 'sync', 'same'); log.project('b', 'info', 'sync', 'same'); log.project('a', 'warn', 'sync', 'same'); log.project('a', 'info', 'sync', 'other')
    spy.mockRestore()
    expect(log.getRecent().map((e) => [e.projectId, e.level, e.message])).toEqual([['a', 'info', 'same ×2'], ['b', 'info', 'same'], ['a', 'warn', 'same'], ['a', 'info', 'other']])
    expect(log.getProjectLogs('a')).toHaveLength(3); expect(log.getProjectLogs('b')).toHaveLength(1)
  })
})

describe('logs by scope', () => {
  it('the log of one card, of one user or person (a card id prefix) and the global log are separate views of the same lines', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    log.project('sys-1000-life-story', 'info', 'sync', 'a'); log.project('sys-1001-life-story', 'info', 'sync', 'b'); log.project('sys-2000-company-overview', 'info', 'sync', 'c'); log.info('global line')
    spy.mockRestore()
    expect(log.getRecent().length).toBe(4)
    expect(log.getRecent({ projectPrefix: 'sys-1' }).map((e) => e.message)).toEqual(['a', 'b']); expect(log.getRecent({ projectPrefix: 'sys-2000-' }).map((e) => e.message)).toEqual(['c'])
    expect(log.getRecent({ projectId: 'sys-1001-life-story' }).map((e) => e.message)).toEqual(['b']); expect(log.getRecent({ projectPrefix: 'sys-9' })).toEqual([])
  })
})
