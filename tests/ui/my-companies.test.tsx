// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CompanyButton, NavModeButton } from '../../src/renderer/src/components/browser/nav-mode'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'

beforeEach(() => { localStorage.clear(); useNavMode.setState({ mode: 'company' }) })
afterEach(cleanup)

describe('My Companies', () => {
  it('lists L8 Identity Card and Workspaces / Companies (L9), switching to companies mode when picking a vp-mc workspace', () => {
    const vpCompany = { id: 'vp-mc-1', name: 'User Co', createdAt: '', updatedAt: '' }
    render(<NavModeButton companies={[vpCompany]} />)
    fireEvent.click(screen.getByTestId('nav-mode-btn'))
    expect(screen.getByTestId('nav-mode-identity-card').textContent).toMatch(/^L8.*Identity card/)
    fireEvent.click(screen.getByTestId('nav-mode-workspace-vp-mc-1'))
    expect(useNavMode.getState().mode).toBe('companies')
  })
  it('in My Companies the company dropdown says Company, not Workspace', () => {
    useNavMode.setState({ mode: 'companies' })
    render(<CompanyButton companies={[]} activeCompany={null} onSelectCompany={() => undefined} onCreateCompany={async () => undefined} />)
    expect(screen.getByTestId('company-btn').textContent).toContain('No company')
    fireEvent.click(screen.getByTestId('company-btn')); { const h = screen.getByTestId('company-workspace-card-open').textContent ?? ''; expect(h).toMatch(/^L9.*Company card/); expect(h).not.toContain('Workspace') }
  })
  it('in Workspace mode the wording uses Workspace', () => {
    render(<CompanyButton companies={[]} activeCompany={null} onSelectCompany={() => undefined} onCreateCompany={async () => undefined} />)
    expect(screen.getByTestId('company-btn').textContent).toContain('No workspace')
  })
})
