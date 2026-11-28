// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SmartAiRows } from '../../src/renderer/src/components/smart-ai'
import { ProtectedItemsPage } from '../../src/renderer/src/components/smart-ai/person/ProtectedItemsPage'
import type { ProtectedItemView, TrashItemView } from '../../src/shared/card-control'

let items: ProtectedItemView[]
let trash: TrashItemView[]
const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const api = {
  protectionList: vi.fn(async () => ok(items)),
  trashList: vi.fn(async () => ok(trash)),
  protectionAdd: vi.fn(async ({ path, reason }: { path: string; reason: string }) => { const i = { path, reason, addedAt: '2026-11-26T10:00:00Z', source: 'user' as const }; items = [...items, i]; return ok(i) }),
  protectionRemove: vi.fn(async (path: string) => { const i = items.find((x) => x.path === path)!; items = items.filter((x) => x !== i); return ok(i) }),
  trashRestore: vi.fn(async (id: string) => { const e = trash.find((x) => x.id === id)!; trash = trash.filter((x) => x !== e); return ok(e) }),
  trashPurge: vi.fn(async (ids: string[]) => { const gone = trash.filter((x) => ids.includes(x.id)); trash = trash.filter((x) => !ids.includes(x.id)); return ok(gone) })
}

beforeEach(() => {
  items = [{ path: '/home/u/.ssh', reason: 'SSH keys', addedAt: '', source: 'default' }]
  trash = [{ id: 't1', originalPath: '/home/u/Desktop/old-repo', trashedAt: '2026-11-26T10:00:00Z', reason: 'backed up', by: 'card', purgeAfter: '2026-12-03T10:00:00Z' }]
  Object.values(api).forEach((f) => f.mockClear())
  ;(window as unknown as { api: unknown }).api = { collections: api, profiles: { setEmbedVisible: vi.fn(), clearCardSlackEmbed: vi.fn() } }
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('Protected Items page', () => {
  it('is in the Maintenance dropdown of Profile Home', () => {
    const picked: string[] = []
    render(<SmartAiRows projectId="vp-ashutosh-card-profilehome" selected active="dashboard" onSelect={(_, k) => picked.push(k)} />)
    fireEvent.click(screen.getByTestId('smart-group-maintenance'))
    fireEvent.click(screen.getByTestId('smart-row-protected-items'))
    expect(picked).toEqual(['c:page:protected-items'])
  })

  it('protects a path with a reason, and shows the always-protected ones apart', async () => {
    render(<ProtectedItemsPage />)
    await act(async () => undefined)
    expect(screen.getByTestId('protected-defaults').textContent).toContain('/home/u/.ssh')
    fireEvent.change(screen.getByTestId('protect-path'), { target: { value: '/home/u/Desktop/thesis' } })
    fireEvent.change(screen.getByTestId('protect-reason'), { target: { value: 'never delete' } })
    await act(async () => { fireEvent.click(screen.getByTestId('protect-add')) })
    expect(api.protectionAdd).toHaveBeenCalledWith({ path: '/home/u/Desktop/thesis', reason: 'never delete' })
    expect(screen.getByTestId('protected-mine').textContent).toContain('/home/u/Desktop/thesis')
  })

  it('unprotects only after the folder name is typed exactly', async () => {
    items.push({ path: '/home/u/Desktop/thesis', reason: 'x', addedAt: '2026-11-26T10:00:00Z', source: 'user' })
    render(<ProtectedItemsPage />)
    await act(async () => undefined)
    vi.spyOn(window, 'prompt').mockReturnValueOnce('thesi')
    await act(async () => { fireEvent.click(screen.getByTestId('unprotect-thesis')) })
    expect(api.protectionRemove).not.toHaveBeenCalled()
    vi.spyOn(window, 'prompt').mockReturnValueOnce('thesis')
    await act(async () => { fireEvent.click(screen.getByTestId('unprotect-thesis')) })
    expect(api.protectionRemove).toHaveBeenCalledWith('/home/u/Desktop/thesis')
  })

  it('restores from the trash, and deletes for good only after typing DELETE', async () => {
    render(<ProtectedItemsPage />)
    await act(async () => undefined)
    vi.spyOn(window, 'prompt').mockReturnValueOnce('delete')
    await act(async () => { fireEvent.click(screen.getByTestId('purge-t1')) })
    expect(api.trashPurge).not.toHaveBeenCalled()
    await act(async () => { fireEvent.click(screen.getByTestId('restore-t1')) })
    expect(api.trashRestore).toHaveBeenCalledWith('t1')
    expect(screen.getByTestId('trash-list').textContent).not.toContain('old-repo')
  })
})
