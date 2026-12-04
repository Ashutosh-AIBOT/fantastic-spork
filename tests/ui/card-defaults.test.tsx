// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CardDefaultsTab } from '../../src/cards-collection/freelancer/renderer/settings/global/CardDefaultsTab'
import { GLOBAL_NAV_ITEMS } from '../../src/cards-collection/freelancer/renderer/global-settings-nav'

afterEach(cleanup)
const ctx = (settings: Record<string, unknown>, onChangeSettings = vi.fn()) => ({ settings, onChangeSettings }) as never

describe('Global Settings → Card Defaults', () => {
  it('has its own button in the Global Settings sidebar', () => {
    expect(GLOBAL_NAV_ITEMS.find((i) => i.key === 'card-defaults')).toMatchObject({ label: 'Card Defaults', icon: '🃏' })
  })
  it('shows a section per card type with the five options and a preview of the tabs', () => {
    render(<CardDefaultsTab c={ctx({ jobCardLayout: 'standard', baseAppLayout: 'extended' })} />)
    const job = screen.getByLabelText('Auto Job Apply layout') as HTMLSelectElement
    expect([...job.options].map((o) => o.value)).toEqual(['none', 'standard', 'extended', 'full', 'focus'])
    expect(job.value).toBe('standard')
    const tabs = screen.getByLabelText('Auto Job Apply tabs').textContent ?? ''
    expect(tabs).toMatch(/Dashboard/); expect(tabs).toMatch(/Agent/); expect(tabs).toMatch(/Naukri/); expect(tabs).toMatch(/Indeed/); expect(tabs).not.toMatch(/Foundit/)
    expect((screen.getByLabelText('Freelancer Coding Project layout') as HTMLSelectElement).options).toHaveLength(5)
  })
  it('choosing an option saves it; the default is Option 2', () => {
    const save = vi.fn(); render(<CardDefaultsTab c={ctx({}, save)} />)
    expect((screen.getByLabelText('Auto Job Apply layout') as HTMLSelectElement).value).toBe('extended')
    fireEvent.change(screen.getByLabelText('Auto Job Apply layout'), { target: { value: 'focus' } }); expect(save).toHaveBeenCalledWith({ jobCardLayout: 'focus' })
    fireEvent.change(screen.getByLabelText('Freelancer Coding Project layout'), { target: { value: 'none' } }); expect(save).toHaveBeenCalledWith({ baseAppLayout: 'none' })
  })
})
