// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { WorldSwitchBar } from '../../src/renderer/src/layout/WorldSwitchBar'
import { useWorld } from '../../src/renderer/src/lib/world'

const ROOT = resolve(__dirname, '../..')

function zValue(css: string, token: string): number {
  const m = css.match(new RegExp(`--z-${token}:\\s*(\\d+)`))
  if (!m) throw new Error(`Missing --z-${token} in tokens.css`)
  return Number(m[1])
}

describe('T-23 overlay stacking order & scrim tokens', () => {
  afterEach(() => {
    useWorld.setState({ switching: false })
  })

  it('orders z-index layers monotonically: sticky < dropdown < drawer < modal < toast < tooltip', () => {
    const tokens = readFileSync(resolve(ROOT, 'src/renderer/src/styles/00-tokens/tokens.css'), 'utf8')
    const order = ['sticky', 'dropdown', 'drawer', 'modal', 'toast', 'tooltip'].map((k) => zValue(tokens, k))
    for (let i = 1; i < order.length; i++) {
      expect(order[i]).toBeGreaterThan(order[i - 1])
    }
  })

  it('uses --z-* and --scrim without raw rgba scrims in overlay and shell stylesheets', () => {
    const files = [
      'src/renderer/src/styles/03-auth-overlays/part-01.css',
      'src/renderer/src/styles/03-auth-overlays/part-02.css',
      'src/renderer/src/styles/03-auth-overlays/part-03.css',
      'src/renderer/src/styles/11-cosmic-browser/part-01.css',
      'src/renderer/src/styles/11-cosmic-browser/part-03.css',
      'src/renderer/src/styles/11-cosmic-browser/part-07.css'
    ]
    for (const rel of files) {
      const css = readFileSync(resolve(ROOT, rel), 'utf8')
      expect(css).not.toMatch(/rgba?\(|hsla?\(|#[0-9a-fA-F]{3,8}\b/)
      expect(css).not.toMatch(/z-index:\s*(?:80|90|100|120|1000|10000|99999)\b/)
    }
  })

  it('renders WorldSwitchBar on the tooltip layer without hex colours', () => {
    useWorld.setState({ switching: true })
    render(<WorldSwitchBar />)
    const bar = screen.getByTestId('world-switching')
    expect(bar.style.zIndex).toBe('var(--z-tooltip)')
    expect(bar.style.background).not.toMatch(/#|rgb/)
  })
})
