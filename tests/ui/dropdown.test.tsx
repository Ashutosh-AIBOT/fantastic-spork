// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Dropdown, DropdownItem } from '../../src/renderer/src/components/dropdown'

afterEach(cleanup)
const onPick = vi.fn()
const sample = (): void => { render(<div><Dropdown testId="d-btn" ariaLabel="Sample" icon="A" label="One">{(close) => ['one', 'two', 'three'].map((n) => <DropdownItem key={n} testId={`d-${n}`} selected={n === 'one'} pending={n === 'two'} onSelect={() => { onPick(n); close() }}>{n}</DropdownItem>)}</Dropdown><p data-testid="outside">outside</p></div>) }

describe('Dropdown', () => {
  it('is closed at first, opens on click and shows the tick and the pending spinner', () => {
    sample()
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(screen.getByTestId('d-btn'))
    expect(screen.getByRole('menu')).toBeTruthy()
    expect(screen.getByTestId('d-one').textContent).toContain('✓')
    expect(screen.getByTestId('d-two').getAttribute('aria-busy')).toBe('true')
  })
  it('closes after a choice, on Escape and on a click outside', () => {
    sample()
    fireEvent.click(screen.getByTestId('d-btn')); fireEvent.click(screen.getByTestId('d-three'))
    expect(onPick).toHaveBeenCalledWith('three'); expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(screen.getByTestId('d-btn')); fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(screen.getByTestId('d-btn')); fireEvent.mouseDown(screen.getByTestId('outside'))
    expect(screen.queryByRole('menu')).toBeNull()
  })
  it('moves between the choices with the arrow keys and Home / End', () => {
    sample()
    fireEvent.click(screen.getByTestId('d-btn'))
    fireEvent.keyDown(document, { key: 'ArrowDown' }); expect(document.activeElement).toBe(screen.getByTestId('d-one'))
    fireEvent.keyDown(document, { key: 'ArrowDown' }); expect(document.activeElement).toBe(screen.getByTestId('d-two'))
    fireEvent.keyDown(document, { key: 'End' }); expect(document.activeElement).toBe(screen.getByTestId('d-three'))
    fireEvent.keyDown(document, { key: 'ArrowDown' }); expect(document.activeElement).toBe(screen.getByTestId('d-one'))
    fireEvent.keyDown(document, { key: 'ArrowUp' }); expect(document.activeElement).toBe(screen.getByTestId('d-three'))
  })
  it('a locked dropdown does not open', () => {
    render(<Dropdown testId="l-btn" ariaLabel="Locked" icon="A" label="Fixed" locked noArrow>{() => <p>x</p>}</Dropdown>)
    fireEvent.click(screen.getByTestId('l-btn')); expect(screen.queryByRole('menu')).toBeNull()
  })
})
