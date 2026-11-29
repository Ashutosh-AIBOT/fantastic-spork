// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataPlacesList } from '../../src/renderer/src/components/DataPlacesList'

afterEach(cleanup)
describe('Settings → Where my data is (B-17)', () => {
  it('reads the folders only when opened, and shows path, size, files and how long each is kept', async () => {
    const places = vi.fn(async () => ({ ok: true, value: [{ dir: 'desk', label: 'Knowledge Desk', keeps: 'Items kept.', retention: 'For ever', path: '/home/x/.cosmic/desk', exists: true, bytes: 2048, files: 3 }, { dir: 'mirror', label: 'Orbit Mirror', keeps: 'Analyses.', retention: 'Kept', path: '/home/x/.cosmic/mirror', exists: false, bytes: 0, files: 0 }] }))
    Object.assign(window, { api: { collections: { dataPlaces: places } } }); render(<DataPlacesList />); expect(places).not.toHaveBeenCalled()
    const d = screen.getByTestId('data-places') as HTMLDetailsElement; d.open = true; fireEvent(d, new Event('toggle'))
    await waitFor(() => expect(screen.getByTestId('place-desk').textContent).toMatch(/2\.0 KB in 3 files/)); expect(screen.getByTestId('place-desk').textContent).toContain('/home/x/.cosmic/desk')
    expect(screen.getByTestId('place-mirror').textContent).toMatch(/not created yet/)
  })
})
