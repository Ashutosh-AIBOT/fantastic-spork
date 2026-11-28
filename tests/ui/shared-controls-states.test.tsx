// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

function SampleControls(): React.JSX.Element {
  return (
    <form className="page" data-testid="sample-controls">
      <button type="button" className="btn btn-primary">Save</button>
      <button type="button" className="btn btn-secondary">Cancel</button>
      <button type="button" className="btn btn-ghost">Reset</button>
      <button type="button" className="btn btn-danger">Delete</button>
      <button type="button" className="btn btn-primary" disabled>Disabled</button>
      <button type="button" className="btn btn-primary" aria-busy="true">Saving</button>
      <button type="button" className="btn btn-ghost btn-icon" aria-pressed="true" aria-label="Pin">P</button>

      <label className="field-label" htmlFor="ctrl-in">Name</label>
      <input id="ctrl-in" className="input" defaultValue="Test" />
      <input className="input" aria-invalid="true" aria-label="Invalid field" defaultValue="" />
      <input className="input" disabled aria-label="Disabled field" defaultValue="Readonly" />

      <select className="select" aria-label="Choice" defaultValue="a">
        <option value="a">Alpha</option>
        <option value="b">Beta</option>
      </select>

      <div className="search-wrap">
        <input type="search" className="search-input" aria-label="Search items" placeholder="Search..." />
        <button type="button" className="search-clear" aria-label="Clear search">x</button>
      </div>

      <input type="checkbox" className="checkbox" aria-label="Check on" defaultChecked />
      <input type="checkbox" className="checkbox" aria-label="Check disabled" disabled />

      <input type="checkbox" role="switch" className="toggle" aria-label="Switch on" defaultChecked />
      <input type="checkbox" role="switch" className="toggle" aria-label="Switch disabled" disabled />
    </form>
  )
}

describe('T-25 shared controls & states', () => {
  it('renders buttons, icon button, input, select, search, checkbox, toggle and states without inline styles', () => {
    const { container } = render(<SampleControls />)
    expect(screen.getByRole('button', { name: 'Save' }).className).toContain('btn-primary')
    expect(screen.getByRole('button', { name: 'Disabled' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Saving' }).getAttribute('aria-busy')).toBe('true')
    expect(screen.getByRole('button', { name: 'Pin' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByLabelText('Invalid field').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('combobox', { name: 'Choice' }).className).toContain('select')
    expect(screen.getByRole('searchbox', { name: 'Search items' }).className).toContain('search-input')
    expect(screen.getByRole('checkbox', { name: 'Check on' }).className).toContain('checkbox')
    expect(screen.getByRole('switch', { name: 'Switch on' }).className).toContain('toggle')
    for (const el of container.querySelectorAll('*')) {
      expect(el.getAttribute('style')).toBeNull()
    }
  })

  it('02-components control stylesheets use semantic tokens only', () => {
    const root = resolve(__dirname, '../../src/renderer/src/styles/02-components')
    for (const f of ['button.css', 'input.css', 'controls.css']) {
      const css = readFileSync(resolve(root, f), 'utf8')
      expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/)
    }
  })
})
