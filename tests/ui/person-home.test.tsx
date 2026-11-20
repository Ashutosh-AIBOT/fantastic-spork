// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { PersonHomePage } from '../../src/renderer/src/components/person-home'
import { ASHUTOSH_ID } from '../../src/shared/persons'

afterEach(cleanup)
describe('PersonHomePage', () => {
  it('shows Ashutosh with the goal, 5 stages, the 13 sections and "Not provided yet" for what he has not told', () => {
    render(<PersonHomePage id={ASHUTOSH_ID} name="Ashutosh" />)
    expect(screen.getByTestId('person-name').textContent).toBe('Ashutosh')
    expect(screen.getByTestId('person-goal').textContent).toContain('Become the Top 1 human on Earth.')
    expect(screen.getByTestId('person-stages').children).toHaveLength(5)
    expect(document.querySelectorAll('[data-testid^="person-section-"]')).toHaveLength(13)
    expect(screen.getByTestId('person-section-presence').textContent).toContain('Profile 7 of 7')
    expect(screen.getByTestId('person-section-identity').textContent).toContain('Ashutosh')
    expect(screen.getAllByText('Not provided yet').length).toBeGreaterThan(30)
    expect(screen.getByTestId('person-toc').querySelectorAll('button')).toHaveLength(13)
  })
})
