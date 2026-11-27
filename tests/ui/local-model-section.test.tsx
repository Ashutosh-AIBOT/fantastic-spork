// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalModelSection, WorkFolderSection } from '../../src/renderer/src/components/ai-settings'
import type { LocalAiView } from '../../src/shared/ai-pool'
import { installFakeApi } from '../contract/fake-api'

type Api = { collections: Record<string, ReturnType<typeof vi.fn>> }
const api = (): Api['collections'] => (window as unknown as { api: Api }).api.collections
const base: LocalAiView = {
  state: 'not-installed', chosen: 'tiny', runtimeInstalled: false, diskMb: 0, freeMemMb: 1600, installing: null, pid: null, lastUsedAt: null, lastError: null, allowOnBattery: false, folder: '/home/x/Desktop/Cosmic-Work/40-models',
  models: [
    { id: 'tiny', label: 'Qwen2.5 0.5B (Tiny)', sizeMb: 469, ramMb: 750, licence: 'Apache-2.0', can: 'short answers', installed: false, fits: true },
    { id: 'small', label: 'Qwen2.5 1.5B (Small)', sizeMb: 1066, ramMb: 1500, licence: 'Apache-2.0', can: 'better answers', installed: false, fits: false }
  ]
}

beforeEach(() => {
  installFakeApi()
  api().localAiStatus = vi.fn(async () => ({ ok: true, value: base }))
  const downloading = { ...base, installing: { what: 'Qwen2.5 0.5B (Tiny)', done: 104857600, total: 491400032 } }
  api().localAiInstall = vi.fn(async () => { api().localAiStatus = vi.fn(async () => ({ ok: true, value: downloading })); return { ok: true, value: downloading } })
  api().workFolderGet = vi.fn(async () => ({ ok: true, value: { root: '/home/x/Desktop/Cosmic-Work', exists: false, dirs: [{ dir: '00-inbox', about: 'Things to sort', exists: false }] } }))
  api().workFolderCreate = vi.fn(async () => ({ ok: true, value: { root: '/home/x/Desktop/Cosmic-Work', exists: true, dirs: [{ dir: '00-inbox', about: 'Things to sort', exists: true }] } }))
})
afterEach(cleanup)

describe('Settings → AI → Local model', () => {
  it('not installed: says so, offers Download with the size; Small is greyed out on this laptop', async () => {
    await act(async () => { render(<LocalModelSection />) })
    expect(screen.getByTestId('local-model-state').textContent).toMatch(/^not installed · Qwen2.5 0.5B \(Tiny\) · 1600 MB memory free/)
    expect((screen.getAllByRole('radio')[1] as HTMLInputElement).disabled).toBe(true)
    await act(async () => { fireEvent.click(screen.getByText('Download Qwen2.5 0.5B (Tiny) (469 MB)')) })
    expect(api().localAiInstall).toHaveBeenCalledWith({ model: 'tiny' })
    expect(screen.getByTestId('local-model-progress').textContent).toMatch(/21%/)
  })
})

describe('Settings → Work folder', () => {
  it('shows where it is and creates the folders only on click', async () => {
    await act(async () => { render(<WorkFolderSection />) })
    expect(screen.getByTestId('work-folder').textContent).toContain('(not created yet)')
    expect(api().workFolderCreate).not.toHaveBeenCalled()
    await act(async () => { fireEvent.click(screen.getByText('Create the folders')) })
    expect(screen.getByTestId('work-folder').textContent).toContain('00-inbox — Things to sort ✓')
  })
})
