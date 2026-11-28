import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src/renderer/src/styles/17-nav-mode.css'), 'utf8')

describe('the three sizes of the top bar dropdowns', () => {
  it('colours the pin by size: grey for icons, orange for fitted, green for full', () => {
    for (const m of ['compact', 'fit', 'full']) expect(css).toContain(`.navbar-pin-btn[data-mode="${m}"]`)
    expect(css).toMatch(/data-mode="fit"\][^{]*\{[^}]*var\(--warning\)/)
    expect(css).toMatch(/data-mode="full"\][^{]*\{[^}]*var\(--success\)/)
  })
  it('full size keeps whole names (a wide label limit and bigger text) and fitted is tighter', () => {
    expect(css).toMatch(/is-nav-full:not\(\.is-compact\) \.cosmic-navbar-selector-label\s*\{\s*max-width:\s*200px/)
    expect(css).toMatch(/is-nav-full:not\(\.is-compact\) \.cosmic-navbar-selector-btn\s*\{[^}]*font-size:\s*12\.5px/)
    expect(css).toMatch(/is-nav-fit:not\(\.is-compact\) \.cosmic-navbar-selector-label\s*\{\s*max-width:\s*100px/)
  })
  it('never lets a dropdown be narrower than its button, so neighbours do not overlap', () => {
    expect(css).toMatch(/:not\(\.is-compact\) \.cosmos-level\s*\{\s*min-width:\s*44px/)
    expect(css).toMatch(/\.cosmic-navbar-selector-container:not\(\.cosmos-level\)\s*\{\s*min-width:\s*64px/)
    expect(css).toMatch(/is-nav-full:not\(\.is-compact\) \.cosmic-navbar-selector-container:not\(\.cosmos-level\)\s*\{\s*min-width:\s*96px/)
  })
  it('in full size the tabs give way first but keep room for a couple of tabs', () => {
    expect(css).toMatch(/cosmic-tabs-scroll-area\s*\{\s*flex-shrink:\s*6;\s*min-width:\s*200px/)
  })
  it('compact breadcrumb buttons stay 28px circles with visible tooltip overflow (no 280px pill expansion)', () => {
    expect(css).toMatch(/\.is-compact \.cosmic-navbar-selector-btn\s*\{[^}]*width:\s*28px;[^}]*height:\s*28px;[^}]*overflow:\s*visible/)
    expect(css).not.toMatch(/\.is-compact[\s\S]*max-width:\s*280px/)
  })
})
