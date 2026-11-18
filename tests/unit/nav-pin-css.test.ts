import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src/renderer/src/styles/17-nav-mode.css'), 'utf8')

describe('the three sizes of the top bar dropdowns', () => {
  it('colours the pin by size: grey for icons, orange for fitted, green for full', () => {
    for (const m of ['compact', 'fit', 'full']) expect(css).toContain(`.navbar-pin-btn[data-mode="${m}"]`)
    expect(css).toMatch(/data-mode="fit"\][^{]*\{[^}]*242, 139, 80/)
    expect(css).toMatch(/data-mode="full"\][^{]*\{[^}]*129, 201, 149/)
  })
  it('full size keeps whole names (a wide label limit and bigger text) and fitted is tighter', () => {
    expect(css).toMatch(/is-nav-full:not\(\.is-compact\) \.cosmic-navbar-selector-label\s*\{\s*max-width:\s*200px/)
    expect(css).toMatch(/is-nav-full:not\(\.is-compact\) \.cosmic-navbar-selector-btn\s*\{[^}]*font-size:\s*12\.5px/)
    expect(css).toMatch(/is-nav-fit:not\(\.is-compact\) \.cosmic-navbar-selector-label\s*\{\s*max-width:\s*100px/)
  })
})
