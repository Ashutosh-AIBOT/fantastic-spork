// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Dropdown,
  DropdownCardHeader,
  DropdownCreate,
  DropdownItem,
  DropdownRowContent,
  DropdownSearch,
  DropdownSection,
  SEARCH_FROM,
  useDropdownFilter
} from '../../src/renderer/src/components/dropdown'
import { WorkspaceDropdown } from '../../src/renderer/src/components/WorkspaceDropdown'
import { CardTypeSelect } from '../../src/renderer/src/components/cards/CardTypeSelect'
import { ProfileAppsList } from '../../src/renderer/src/components/profile-sidebar/ProfileAppsList'
import type { SidebarCtx } from '../../src/renderer/src/components/profile-sidebar/use-profile-sidebar'

afterEach(cleanup)

function FilterHarness({ count }: { count: number }) {
  const items = Array.from({ length: count }, (_, i) => ({ id: `i${i}`, name: `Item ${i + 1}` }))
  const { query, setQuery, shown, searchable } = useDropdownFilter(items, (x) => x.name)
  return (
    <div>
      {searchable ? <DropdownSearch query={query} setQuery={setQuery} placeholder="Filter items" /> : null}
      <ul aria-label="Filtered list">
        {shown.map((x) => (
          <li key={x.id}>{x.name}</li>
        ))}
      </ul>
    </div>
  )
}

describe('T-03 characterization: Dropdown family & selectors', () => {
  it('Dropdown toggles aria-expanded, enforces only-one-open, closes on outside click & Esc, and skips disabled items with arrow keys', () => {
    const onSelect = vi.fn()
    render(
      <div>
        <Dropdown testId="dd-a" ariaLabel="First menu" icon="A" label="First">
          {(close) => (
            <>
              <DropdownItem testId="a-1" selected onSelect={() => { onSelect('a-1'); close() }}>Alpha</DropdownItem>
              <DropdownItem testId="a-2" disabled onSelect={() => onSelect('a-2')}>Beta</DropdownItem>
              <DropdownItem testId="a-3" onSelect={() => { onSelect('a-3'); close() }}>Gamma</DropdownItem>
            </>
          )}
        </Dropdown>
        <Dropdown testId="dd-b" ariaLabel="Second menu" icon="B" label="Second">
          {(close) => (
            <DropdownItem testId="b-1" radio={false} onSelect={() => { onSelect('b-1'); close() }}>Action</DropdownItem>
          )}
        </Dropdown>
        <div data-testid="outside-target">Outside</div>
      </div>
    )

    const btnA = screen.getByTestId('dd-a')
    const btnB = screen.getByTestId('dd-b')
    expect(btnA.getAttribute('aria-expanded')).toBe('false')
    expect(btnA.getAttribute('data-tooltip')).toBe('First')
    expect(btnB.getAttribute('data-tooltip')).toBe('Second')

    fireEvent.click(btnA)
    expect(btnA.getAttribute('aria-expanded')).toBe('true')
    const menuA = screen.getByRole('menu')
    const items = within(menuA).getAllByRole('menuitemradio')
    expect(items.map((el) => el.textContent)).toEqual(['Alpha✓', 'Beta', 'Gamma'])
    expect(items[0]?.getAttribute('aria-checked')).toBe('true')
    expect(items[1]?.hasAttribute('disabled')).toBe(true)

    fireEvent.keyDown(document, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[0])
    fireEvent.keyDown(document, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[2])
    fireEvent.keyDown(document, { key: 'End' })
    expect(document.activeElement).toBe(items[2])
    fireEvent.keyDown(document, { key: 'Home' })
    expect(document.activeElement).toBe(items[0])

    // Opening second dropdown closes the first (only-one-open)
    fireEvent.mouseDown(btnB)
    fireEvent.click(btnB)
    expect(btnA.getAttribute('aria-expanded')).toBe('false')
    expect(btnB.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getAllByRole('menu')).toHaveLength(1)
    expect(within(screen.getByRole('menu')).getByRole('menuitem').textContent).toBe('Action')

    // Escape closes and returns focus to trigger button
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(btnB)

    // Outside click closes
    fireEvent.click(btnA)
    expect(screen.getByRole('menu')).toBeTruthy()
    fireEvent.mouseDown(screen.getByTestId('outside-target'))
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('LevelMenuParts preserve header card aria-current, section count, thresholded search, and create action', () => {
    const onOpen = vi.fn()
    const onCreate = vi.fn()
    render(
      <div>
        <DropdownCardHeader level="L11" icon="H" name="Profile Home" type="Card" selected testId="hdr" onOpen={onOpen} />
        <DropdownSection title="Children" count={4} />
        <DropdownRowContent icon="F" name="Child A" subtitle="Sub A" />
        <DropdownCreate label="New Card" testId="create-btn" onCreate={onCreate} />
      </div>
    )
    const hdr = screen.getByTestId('hdr')
    expect(hdr.getAttribute('role')).toBe('menuitem')
    expect(hdr.getAttribute('aria-current')).toBe('true')
    fireEvent.click(hdr)
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Children · 4')).toBeTruthy()
    expect(screen.getByText('Child A')).toBeTruthy()
    expect(screen.getByText('Sub A')).toBeTruthy()
    fireEvent.click(screen.getByTestId('create-btn'))
    expect(onCreate).toHaveBeenCalledTimes(1)

    cleanup()
    render(<FilterHarness count={SEARCH_FROM - 1} />)
    expect(screen.queryByRole('textbox', { name: 'Filter items' })).toBeNull()

    cleanup()
    render(<FilterHarness count={SEARCH_FROM} />)
    const search = screen.getByRole('textbox', { name: 'Filter items' })
    fireEvent.change(search, { target: { value: 'Item 9' } })
    expect(within(screen.getByRole('list', { name: 'Filtered list' })).getAllByRole('listitem').map((x) => x.textContent)).toEqual(['Item 9'])
  })

  it('WorkspaceDropdown preserves empty note, option order, selected value, and disabled state', () => {
    const onSelect = vi.fn()
    const { rerender } = render(<WorkspaceDropdown pinnedWorkspaces={[]} selectedTeamId={null} onSelect={onSelect} />)
    expect(screen.getByText(/No pinned/)).toBeTruthy()

    rerender(
      <WorkspaceDropdown
        pinnedWorkspaces={[
          { teamId: 't1', teamName: 'Alpha Team', openUrl: 'https://a.slack.com' },
          { teamId: 't2', teamName: 'Beta Team', openUrl: 'https://b.slack.com' }
        ]}
        selectedTeamId="t1"
        onSelect={onSelect}
      />
    )
    const select = screen.getByLabelText('Pinned workspaces') as HTMLSelectElement
    expect(select.value).toBe('t1')
    expect([...select.options].map((o) => o.text)).toEqual(['Open workspace…', 'Alpha Team', 'Beta Team'])
    fireEvent.change(select, { target: { value: 't2' } })
    expect(onSelect).toHaveBeenCalledWith('t2')

    rerender(<WorkspaceDropdown pinnedWorkspaces={[{ teamId: 't1', teamName: 'Alpha Team', openUrl: 'https://a.slack.com' }]} selectedTeamId="t1" disabled onSelect={onSelect} />)
    expect((screen.getByLabelText('Pinned workspaces') as HTMLSelectElement).disabled).toBe(true)
  })

  it('CardTypeSelect keeps ready and coming-soon disabled options and description', () => {
    const onChange = vi.fn()
    render(<CardTypeSelect value="freelance" onChange={onChange} />)
    const select = screen.getByLabelText('Card type') as HTMLSelectElement
    expect(select.value).toBe('freelance')
    const disabledOpts = [...select.options].filter((o) => o.disabled)
    expect(disabledOpts.every((o) => o.text.includes('Coming soon'))).toBe(true)
    expect(screen.getByTestId('card-type-description').textContent?.length).toBeGreaterThan(0)
  })

  it('ProfileAppsList renders platform rows in order with status aria-labels, unread badge, click and right-click split', () => {
    const onSelectApp = vi.fn()
    const onOpenInSplit = vi.fn()
    const profile = {
      id: 'p1',
      displayName: 'Ashutosh',
      avatarColor: '#000',
      createdAt: '',
      googleAuthStatus: 'not-signed-in',
      muted: false,
      apps: {
        slack: { sessionStatus: 'signed-in', availableWorkspaces: [], pinnedWorkspaces: [] },
        teams: { sessionStatus: 'not-signed-in', availableWorkspaces: [], pinnedWorkspaces: [] },
        whatsapp: { sessionStatus: 'not-signed-in', availableWorkspaces: [], pinnedWorkspaces: [] }
      },
      customLinks: []
    }
    const ctx = {
      activeProfileId: 'p1',
      activeAppId: 'slack',
      selectedTeamId: null,
      unreadCounts: { 'p1:slack': 4 },
      onSelect: vi.fn(),
      onSelectApp,
      onOpenInSplit,
      onOpenWorkspace: vi.fn(),
      onPinFromAvailable: vi.fn(),
      onUnpin: vi.fn(),
      activeCustomLinkId: null,
      onSelectCustomLink: vi.fn(),
      baseAppLayout: 'extended',
      showSidebarItemActions: false,
      setAppExpanded: vi.fn(),
      presetToolLinks: [],
      isAppOpen: () => false
    } as unknown as SidebarCtx

    render(<ProfileAppsList c={ctx} profile={profile as unknown as SidebarCtx['profiles'][number]} />)
    const appButtons = screen.getAllByRole('button')
    expect(appButtons.map((b) => b.textContent)).toEqual([
      expect.stringContaining('Slack'),
      expect.stringContaining('Teams'),
      expect.stringContaining('WhatsApp')
    ])
    expect(screen.getByLabelText('Unread').textContent).toBe('4')
    fireEvent.click(appButtons[0]!)
    expect(onSelectApp).toHaveBeenCalledWith('p1', 'slack')
    fireEvent.contextMenu(appButtons[1]!)
    expect(onOpenInSplit).toHaveBeenCalledWith('p1', 'teams')
  })
})
