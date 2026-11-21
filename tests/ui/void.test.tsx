// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { CosmosInfoHost } from '../../src/renderer/src/components/cosmos-info'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { useInfoClass } from '../../src/renderer/src/lib/cosmos-info'
import { useObserverUi } from '../../src/renderer/src/lib/observer-ui'
import { useVoidUi } from '../../src/renderer/src/lib/void-ui'
import { HOME_PATH } from '../../src/shared/cosmos'

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }); useVoidUi.setState({ open: false, current: 'v1' }); useObserverUi.setState({ open: false }) })
afterEach(cleanup)

describe('The Void', () => {
  it('is the first dropdown: The Void (Absolute) on top, then Void 01 (chosen), Void 02 and Void 03 (coming soon)', () => {
    const { container } = render(<CosmosPath />)
    expect(container.querySelector('.cosmic-navbar-selector-container')?.getAttribute('data-info-level')).toBe('0')
    expect(screen.getByTestId('void-btn').textContent).toBe(''); expect(screen.getByTestId('void-btn').getAttribute('title')).toBe('Void 01')
    fireEvent.click(screen.getByTestId('void-btn'))
    expect(screen.getAllByRole('menuitem')[0]!.textContent).toContain('The Void')
    expect(screen.getAllByRole('menuitemradio').map((b) => b.textContent)).toEqual(['◉ Void 01 · our universe✓', '◉ Void 02 · coming soon', '◉ Void 03 · coming soon'])
    expect((screen.getByTestId('void-v2') as HTMLButtonElement).disabled).toBe(true)
  })
  it('The Void opens one page that is only the full-screen artwork (no round logo); every other dropdown hides; Esc returns', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    fireEvent.click(screen.getByTestId('void-btn')); fireEvent.click(screen.getByTestId('void-absolute'))
    const page = screen.getByTestId('void-page')
    expect(page.querySelectorAll('img').length).toBe(0); expect(page.textContent).toBe(''); expect(page.style.backgroundImage).toContain('url(')
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-0')
    expect(screen.getByTestId('void-btn').getAttribute('title')).toBe('The Void')
    fireEvent.keyDown(window, { key: 'Escape' }); expect(screen.queryByTestId('void-page')).toBeNull()
  })
  it('Void 01 brings our universe back, and another page replaces the Void page', () => {
    render(<CosmosInfoHost />)
    act(() => useVoidUi.getState().show()); expect(screen.getByTestId('void-page')).toBeTruthy()
    act(() => useVoidUi.getState().pick('v2')); expect(screen.getByTestId('void-page')).toBeTruthy()
    act(() => useVoidUi.getState().pick('v1')); expect(screen.queryByTestId('void-page')).toBeNull()
    act(() => useVoidUi.getState().show()); act(() => useObserverUi.getState().show())
    expect(useVoidUi.getState().open).toBe(false)
  })
})
