// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { EmbedSnapshot } from '../../src/renderer/src/layout/EmbedSnapshot'
import { hasBlockingOverlay } from '../../src/renderer/src/lib/overlay-detect'

afterEach(cleanup)

describe('EmbedSnapshot', () => {
  it('shows the picture of the hidden page exactly over its area and removes it when the page is shown again; it is never an overlay itself', () => {
    let push: (s: unknown) => void = () => undefined
    ;(window as any).api = { collections: { onEmbedSnapshot: (cb: (s: unknown) => void) => { push = cb; return () => undefined } } }
    render(<EmbedSnapshot />)
    expect(screen.queryByTestId('embed-snapshot')).toBeNull()
    act(() => push({ image: 'AAAA', bounds: { x: 390, y: 147, width: 1482, height: 889 } }))
    const img = screen.getByTestId('embed-snapshot') as HTMLImageElement
    expect(img.style.left).toBe('390px'); expect(img.style.top).toBe('147px'); expect(img.style.width).toBe('1482px'); expect(img.style.pointerEvents).toBe('none')
    expect(hasBlockingOverlay(document, { innerWidth: 1920, innerHeight: 1036 })).toBe(false)
    act(() => push(null))
    expect(screen.queryByTestId('embed-snapshot')).toBeNull()
  })
})
