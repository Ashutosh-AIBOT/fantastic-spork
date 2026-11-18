// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NewCardWindow } from '../../src/renderer/src/components/cards/NewCardWindow'
import { normalizeAppSettings } from '../../src/main/app-settings'
import { DEFAULT_APP_SETTINGS } from '../../src/shared/ipc-contract'

vi.mock('../../src/renderer/src/hooks/useProfiles', () => ({ useProfileStore: (s: any) => s({ profiles: [{ id: 'p1', displayName: 'Priya', accountScope: 'individual', apps: {}, customLinks: [] }] }) }))
vi.mock('../../src/renderer/src/hooks/useDashboard', () => ({ useDashboardStore: (s: any) => s({ upsertProject: vi.fn(), syncNow: vi.fn() }) }))

describe('Add Website and linked-account entry points are gone', () => {
  it('the create-card window has no linked accounts section or Add Accounts button', () => {
    const { container } = render(<NewCardWindow profiles={[{ id: 'p1', displayName: 'Priya', accountScope: 'individual', apps: {} } as never]} activeProfileId="p1" onClose={vi.fn()} onCreated={vi.fn()} />)
    expect(container.querySelector('.new-project-linked-accounts-section')).toBeNull()
    expect(screen.queryByText(/Add Accounts/i)).toBeNull()
  })
  it('the settings that switched those buttons on no longer exist and old saved values are ignored', () => {
    const next = normalizeAppSettings({ ...DEFAULT_APP_SETTINGS, showTopbarAddWebsite: true, showNewProjectLinkedAccounts: true, sidebarButtons: { addWebsite: true } } as never) as unknown as Record<string, unknown>
    expect(next).not.toHaveProperty('showTopbarAddWebsite')
    expect(next).not.toHaveProperty('showNewProjectLinkedAccounts')
    expect(next.sidebarButtons).not.toHaveProperty('addWebsite')
    expect(DEFAULT_APP_SETTINGS).not.toHaveProperty('showTopbarAddWebsite')
  })
})
