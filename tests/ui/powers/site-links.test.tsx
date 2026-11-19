// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SiteList } from '../../../src/cards-collection/freelancer/renderer/add-power/SiteList'

afterEach(() => cleanup())
const api: any = {
  view: vi.fn(), toggle: vi.fn(), sites: vi.fn(async () => ({ ok: true, value: [{ id: 'hindu', name: 'The Hindu', host: 'thehindu.com', status: 'pending', on: false, links: 2, india: true }, { id: 'plain', name: 'Plain', host: 'plain.org', status: 'pending', on: false, links: 1, india: false }] })),
  links: vi.fn(async () => ({ ok: true, value: [{ name: 'The Hindu Science', url: 'https://thehindu.com/sci-tech/', use: 'Science news', section: 'News', india: true }, { name: 'The Hindu Home', url: 'https://thehindu.com', use: '', section: 'News', india: false }] }))
}

describe('a website row', () => {
  it('shows the India flag and how many links it has, and lists them on click', async () => {
    render(<SiteList api={api} domain={3} view={null} busy={false} onToggle={() => undefined} />)
    const row = await screen.findByTestId('site-hindu')
    expect(row.textContent).toContain('🇮🇳'); expect(screen.getByTestId('site-plain').textContent).not.toContain('🇮🇳')
    fireEvent.click(screen.getByRole('button', { name: '2 links' }))
    expect(await screen.findByRole('link', { name: /The Hindu Science/ })).toBeTruthy()
    expect(screen.getByTestId('links-hindu').textContent).toContain('Science news')
    expect(api.links).toHaveBeenCalledWith('hindu')
  })
})
