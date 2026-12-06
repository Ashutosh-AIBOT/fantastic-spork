// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FormattedAnswer } from '../../src/renderer/src/components/agents/FormattedAnswer'

afterEach(cleanup)

describe('FormattedAnswer: tables, code, todos and collapsible process sections', () => {
  it('renders a GFM table as a real <table> with header and rows, not literal pipe text', () => {
    render(<FormattedAnswer text={'| Routine | Last run | Result |\n|---|---|---|\n| Backup | Today | OK |'} />)
    const table = screen.getByRole('table')
    expect(table.querySelectorAll('th')).toHaveLength(3)
    expect(table.textContent).toContain('Backup')
    expect(screen.queryByText('|---|---|---|')).toBeNull()
  })

  it('renders a fenced code block as <pre><code>, not a literal ``` line', () => {
    render(<FormattedAnswer text={'```ts\nconst x = 1\n```'} />)
    expect(screen.queryByText('```ts')).toBeNull()
    const code = document.querySelector('pre.pa-code-block code')
    expect(code?.textContent).toBe('const x = 1')
  })

  it('renders a todo checkbox line as a real checkbox, checked state reflecting [x]', () => {
    render(<FormattedAnswer text={'- [ ] Call the vet\n- [x] Buy groceries'} />)
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[]
    expect(boxes[0]!.checked).toBe(false)
    expect(boxes[1]!.checked).toBe(true)
  })

  it('a labelled process section (Reasoning:) starts collapsed and expands on click', () => {
    render(<FormattedAnswer text={'Reasoning:\nchecking the data now\nSo the answer is 42.'} />)
    expect(screen.queryByText('checking the data now')).toBeNull()
    fireEvent.click(screen.getByText('Reasoning:'))
    expect(screen.getByText('checking the data now')).toBeTruthy()
  })

  it('a "Show all" toggle expands every section at once, and flips to "Collapse all"', () => {
    render(<FormattedAnswer text={'Reasoning:\nfirst step\n\nBrowser search:\nsearched the web'} />)
    fireEvent.click(screen.getByText('Show all'))
    expect(screen.getByText('first step')).toBeTruthy()
    expect(screen.getByText('searched the web')).toBeTruthy()
    fireEvent.click(screen.getByText('Collapse all'))
    expect(screen.queryByText('first step')).toBeNull()
  })

  it('an ordinary paragraph ending in a colon ("Note:") is never swallowed into a collapsible section', () => {
    render(<FormattedAnswer text={'Note: remember to check this later.'} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText(/Note: remember to check this later\./)).toBeTruthy()
  })
})
