// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import type { Company } from '../../src/shared/company-contract'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'

const company: Company = { id: 'comp-1', name: 'Orbit Tech Inc', createdAt: '', updatedAt: '' }
const mk = (id: string, accountScope: Profile['accountScope']): Profile => ({
  id, displayName: id, customName: id, avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in',
  muted: false, apps: {} as any, companyId: 'comp-1', accountScope
})
const card = (id: string, profileId: string): DashboardProject => ({
  id, name: `card-${id}`, clientName: 'c', profileId, teamId: 't', appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'freelance', createdAt: ''
} as DashboardProject)

const profiles = [mk('obs', 'observer'), mk('glob', 'global'), mk('indie', 'individual'), mk('glob-empty', 'global')]
const projects = [card('c-obs', 'obs'), card('c-glob', 'glob'), card('c-indie', 'indie')]

function setup() {
  const onSelectProfile = vi.fn(); const onSelectProject = vi.fn()
  render(
    <OmniboxBar
      currentUrl="cosmic://newtab" activeCompany={company} companies={[company]} activeProfile={null} profiles={profiles}
      activeProjectId={null} activeProjectName={null} allProjects={projects}
      onNavigate={vi.fn()} onGoBack={vi.fn()} onGoForward={vi.fn()} onReload={vi.fn()} onSelectCompany={vi.fn()}
      onCreateCompany={vi.fn().mockResolvedValue(undefined)} onSelectProfile={onSelectProfile} onSelectProject={onSelectProject}
      onToggleFullScreen={vi.fn()} onOpenObservability={vi.fn()}
    />
  )
  fireEvent.click(screen.getByRole('button', { name: /profile selector/i }))
  return { onSelectProfile, onSelectProject }
}

describe('Top navbar: picking a profile selects its single card', () => {
  afterEach(cleanup)
  it('Observer profile selects its card', () => {
    const { onSelectProfile, onSelectProject } = setup()
    fireEvent.click(screen.getByText('👤 obs'))
    expect(onSelectProfile).toHaveBeenCalled()
    expect(onSelectProject).toHaveBeenCalledWith('c-obs')
  })
  it('Global profile selects its card', () => {
    const { onSelectProject } = setup()
    fireEvent.click(screen.getByText('👤 glob'))
    expect(onSelectProject).toHaveBeenCalledWith('c-glob')
  })
  it('Independent profile selects no card', () => {
    const { onSelectProfile, onSelectProject } = setup()
    fireEvent.click(screen.getByText('👤 indie'))
    expect(onSelectProfile).toHaveBeenCalled()
    expect(onSelectProject).not.toHaveBeenCalled()
  })
  it('Global profile without a card selects nothing', () => {
    const { onSelectProject } = setup()
    fireEvent.click(screen.getByText('👤 glob-empty'))
    expect(onSelectProject).not.toHaveBeenCalled()
  })
})
