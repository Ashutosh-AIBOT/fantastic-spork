// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SystemPick } from '../../src/renderer/src/components/SystemPick'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'

afterEach(cleanup)
describe('SystemPick (the main area of the system world with no card open)', () => {
  it('says to choose a card and how many there are, and has none of the older Client projects page', () => {
    useDashboardStore.setState({ snapshot: { projects: Array.from({ length: 1784 }, (_, i) => ({ project: { id: `sys-${i}` } })) } as never })
    render(<SystemPick />)
    expect(screen.getByRole('status').textContent).toContain('1,784 cards are in this view'); expect(screen.queryByText(/Add Project|Sync all|Client projects|Global setup/)).toBeNull()
    cleanup(); useDashboardStore.setState({ snapshot: { projects: [{ project: { id: 'x' } }] } as never }); render(<SystemPick />); expect(screen.getByRole('status').textContent).toContain('1 card is in this view')
  })
})
