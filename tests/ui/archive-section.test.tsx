// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ArchiveSection, packState } from '../../src/renderer/src/components/ai-settings'
import type { ArchiveView } from '../../src/shared/knowledge'
import { installFakeApi } from '../contract/fake-api'

type Api = { collections: Record<string, ReturnType<typeof vi.fn>> }
const api = (): Api['collections'] => (window as unknown as { api: Api }).api.collections
const pack = { id: 'bbc:2025-01:0:1', source: 'bbc', month: '2025-01', kind: 'items', items: 120, bytes: 1048576, repo: 'yamiclaws/cosmic-archive-1', uploadedAt: 1, verifiedAt: 2, removedLocalAt: null, createdAt: 1 }
const VIEW: ArchiveView = { settings: { account: 'yamiclaws', repo: 'yamiclaws/cosmic-archive-1', keepDays: 365, allowPublic: false }, candidates: [{ source: 'cnn', month: '2025-02', items: 40 }], packs: [pack] }

beforeEach(() => {
  installFakeApi()
  api().archiveView = vi.fn(async () => ({ ok: true, value: VIEW }))
  api().archiveBuild = vi.fn(async () => ({ ok: true, value: ['cnn:2025-02:0:1'] }))
  api().archiveRemoveLocal = vi.fn(async () => ({ ok: true, value: 120 }))
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('Settings → Archive', () => {
  it('shows the private repo, what can be archived and each pack\'s state; every step is a click', async () => {
    await act(async () => { render(<ArchiveSection />) })
    expect(screen.getByTestId('archive').textContent).toMatch(/Repo yamiclaws\/cosmic-archive-1/)
    await act(async () => { fireEvent.click(screen.getByText('Seal')) })
    expect(api().archiveBuild).toHaveBeenCalledWith({ source: 'cnn', month: '2025-02' })
    expect(screen.getByTestId('archive-packs').textContent).toMatch(/uploaded and verified/)
  })
  it('removing from the laptop asks first', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await act(async () => { render(<ArchiveSection />) })
    await act(async () => { fireEvent.click(screen.getByText('Remove from laptop')) })
    expect(confirm).toHaveBeenCalled()
    expect(api().archiveRemoveLocal).not.toHaveBeenCalled()
  })
  it('pack states', () => {
    expect(packState({ ...pack, uploadedAt: null, verifiedAt: null })).toBe('sealed, waiting to upload')
    expect(packState({ ...pack, removedLocalAt: 3 })).toBe('in the archive only (restorable)')
  })
})
