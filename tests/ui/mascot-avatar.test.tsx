// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MascotAvatar } from '../../src/renderer/src/components/smart-ai/mascot/MascotAvatar'
import { MASCOT_PACKS, type MascotExpression } from '../../src/renderer/src/components/smart-ai/mascot/mascot-packs'

afterEach(cleanup)

const ALL_EXPRESSIONS: readonly MascotExpression[] = ['idle', 'happy', 'thinking', 'excited', 'sad', 'surprised', 'sleepy', 'error', 'searching', 'offline']

describe('MascotAvatar: generated art for the purple pack, a drawn SVG face for every other pack', () => {
  it('renders every pack and every expression without crashing, tagging both on the element', () => {
    for (const pack of MASCOT_PACKS) {
      for (const expression of ALL_EXPRESSIONS) {
        const { unmount } = render(<MascotAvatar pack={pack.id} expression={expression} />)
        const el = screen.getByTestId('mascot-avatar')
        expect(el.getAttribute('data-pack')).toBe(pack.id)
        expect(el.getAttribute('data-expression')).toBe(expression)
        unmount()
      }
    }
  })

  it('defaults to the purple pack and idle expression when nothing is given', () => {
    render(<MascotAvatar />)
    const el = screen.getByTestId('mascot-avatar')
    expect(el.getAttribute('data-pack')).toBe('purple')
    expect(el.getAttribute('data-expression')).toBe('idle')
  })

  it('purple is the one real generated image per expression; every other pack stays a drawn SVG', () => {
    render(<MascotAvatar pack="purple" expression="searching" />)
    expect(screen.getByTestId('mascot-avatar').tagName).toBe('IMG')
    cleanup()
    render(<MascotAvatar pack="teal" expression="searching" />)
    expect(screen.getByTestId('mascot-avatar').tagName).toBe('svg')
  })
})
