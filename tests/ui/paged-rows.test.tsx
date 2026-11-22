// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { PagedRows } from '../../src/renderer/src/components/PagedRows'

afterEach(cleanup)
const items = Array.from({ length: 250 }, (_, i) => `line ${i + 1}`)
const rows = (): string[] => screen.queryAllByTestId('row').map((r) => r.textContent ?? '')

describe('PagedRows', () => {
  it('draws only one page, the newest first, and moves between older and newer pages', () => {
    render(<PagedRows items={items} pageSize={100}>{(t) => <div data-testid="row">{t}</div>}</PagedRows>)
    expect(rows()).toHaveLength(50); expect(rows()[0]).toBe('line 201'); expect(rows().at(-1)).toBe('line 250'); expect(screen.getByTestId('paged-rows-page').textContent).toBe('Page 3 of 3 · 250 entries')
    fireEvent.click(screen.getByText('← Older')); expect(rows()).toHaveLength(100); expect(rows()[0]).toBe('line 101')
    fireEvent.click(screen.getByText('← Older')); expect(rows()[0]).toBe('line 1'); expect((screen.getByText('← Older') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByText('Newest')); expect(rows()[0]).toBe('line 201')
  })
  it('follows new entries while on the newest page, and shows no pager for a short list', () => {
    const { rerender } = render(<PagedRows items={items} pageSize={100}>{(t) => <div data-testid="row">{t}</div>}</PagedRows>)
    rerender(<PagedRows items={[...items, ...Array.from({ length: 60 }, (_, i) => `new ${i + 1}`)]} pageSize={100}>{(t) => <div data-testid="row">{t}</div>}</PagedRows>)
    expect(screen.getByTestId('paged-rows-page').textContent).toBe('Page 4 of 4 · 310 entries'); expect(rows().at(-1)).toBe('new 60')
    cleanup(); render(<PagedRows items={['a', 'b']}>{(t) => <div data-testid="row">{t}</div>}</PagedRows>); expect(screen.queryByTestId('paged-rows-nav')).toBeNull(); expect(rows()).toEqual(['a', 'b'])
  })
  it('a list of cards opens on its first page and says Previous / Next', () => {
    render(<PagedRows items={items} pageSize={100} from="first">{(t) => <div data-testid="row">{t}</div>}</PagedRows>)
    expect(rows()[0]).toBe('line 1'); expect(rows()).toHaveLength(100); expect(screen.getByTestId('paged-rows-page').textContent).toBe('Page 1 of 3 · 250 items')
    fireEvent.click(screen.getByText('Next →')); fireEvent.click(screen.getByText('Next →')); expect(rows()[0]).toBe('line 201'); expect((screen.getByText('Next →') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByText('← Previous')); expect(rows()[0]).toBe('line 101')
  })
})
