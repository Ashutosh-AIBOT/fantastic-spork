// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SuiteFactsPanel } from '../../src/renderer/src/components/hubs/tab-observability/SuiteFactsPanel'

afterEach(cleanup)

describe('one Observability page: the suite facts live inside it', () => {
  it('shows the Slack suite facts inside the page for APIs and Storage', () => {
    const { rerender } = render(<SuiteFactsPanel suiteId="slack" slot="apis" projectId="p1" />)
    const panel = screen.getByTestId('suite-facts-panel')
    expect(panel.textContent).toMatch(/About the Slack suite/); expect(panel.textContent).toMatch(/the calls it makes/)
    expect(screen.getByText('auth.test')).toBeTruthy(); expect(screen.getByText('chat.postMessage')).toBeTruthy()
    rerender(<SuiteFactsPanel suiteId="slack" slot="storage" projectId="p1" />)
    expect(screen.getByTestId('suite-facts-panel').textContent).toMatch(/what it keeps/)
  })
  it('is open by default and can be folded', () => {
    render(<SuiteFactsPanel suiteId="slack" slot="apis" />)
    expect((screen.getByTestId('suite-facts-panel') as HTMLDetailsElement).open).toBe(true)
  })
  it('shows nothing for a tab without a suite, an unknown suite, or the whole-project view', () => {
    const a = render(<SuiteFactsPanel suiteId={null} slot="apis" />); expect(a.container.innerHTML).toBe(''); a.unmount()
    const b = render(<SuiteFactsPanel suiteId="not-a-suite" slot="security" />); expect(b.container.innerHTML).toBe('')
    b.unmount(); const c = render(<SuiteFactsPanel suiteId="naukri" slot="apis" />); expect(c.container.innerHTML).toBe('')
  })
})
