// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CompanyButton, NavModeButton } from '../../src/renderer/src/components/browser/nav-mode'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'

beforeEach(() => { localStorage.clear(); useNavMode.setState({ mode: 'company' }) })
afterEach(cleanup)

describe('My Companies', () => {
  it('is the third choice of the Home / Working Space dropdown and can be chosen', () => {
    render(<NavModeButton />)
    fireEvent.click(screen.getByTestId('nav-mode-btn'))
    const items = screen.getAllByRole('menuitemradio').map((b) => b.textContent!)
    expect(items).toHaveLength(4); expect(items[0]).toContain('Home'); expect(items[1]).toContain('Working Space'); expect(items[2]).toContain('User Company'); expect(items[3]).toContain('Observer Xomni')
    fireEvent.click(screen.getByTestId('nav-mode-companies'))
    expect(useNavMode.getState().mode).toBe('companies'); expect(screen.getByTestId('nav-mode-btn').textContent).toContain('User Company')
  })
  it('in My Companies the company dropdown says Company, not Working Space', () => {
    useNavMode.setState({ mode: 'companies' })
    render(<CompanyButton companies={[]} activeCompany={null} onSelectCompany={() => undefined} onCreateCompany={async () => undefined} />)
    expect(screen.getByTestId('company-btn').textContent).toContain('No company')
    fireEvent.click(screen.getByTestId('company-btn')); expect(screen.getByTestId('company-add-btn').textContent).toContain('New Company')
  })
  it('in Working Space the words stay as they were', () => {
    render(<CompanyButton companies={[]} activeCompany={null} onSelectCompany={() => undefined} onCreateCompany={async () => undefined} />)
    expect(screen.getByTestId('company-btn').textContent).toContain('No working space')
  })
})
