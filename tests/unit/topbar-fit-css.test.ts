import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src/renderer/src/styles/17-nav-mode.css'), 'utf8')

describe('the top bar fits on one line without a scroller', () => {
  it('lets the pinned dropdown group and each dropdown shrink, with labels cut by an ellipsis', () => {
    expect(css).toMatch(/\.cosmic-navbar-selectors-group:not\(\.is-compact\)\s*\{[^}]*flex:\s*0 1 auto;[^}]*min-width:\s*0/)
    expect(css).toMatch(/\.cosmic-navbar-selector-container\s*\{[^}]*flex:\s*0 1 auto;[^}]*min-width:\s*0/)
    expect(css).toMatch(/\.cosmic-navbar-selector-label\s*\{[^}]*min-width:\s*0/)
  })
  it('never adds a scrollbar to the group and keeps the window controls from shrinking', () => {
    const group = css.match(/\.cosmic-navbar-selectors-group:not\(\.is-compact\)\s*\{[^}]*\}/)?.[0] ?? ''
    expect(group).not.toMatch(/overflow-x:\s*(auto|scroll)/)
    expect(css).toMatch(/\.cosmic-tabs-locked-controls\s*\{[^}]*flex:\s*none/)
  })
  it('shrinks the four place dropdowns (galaxy to planet) before the ones people switch often', () => {
    expect(css).toMatch(/\.cosmos-level\s*\{\s*flex-shrink:\s*10/)
    expect(css).toMatch(/:not\(\.cosmos-level\)\s*\{\s*flex-shrink:\s*1/)
    expect(css).toMatch(/:not\(\.cosmos-level\) \.cosmic-navbar-selector-btn\s*\{\s*min-width:\s*64px/)
  })
})
