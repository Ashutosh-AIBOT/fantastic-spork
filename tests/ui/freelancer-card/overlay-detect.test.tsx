// @vitest-environment jsdom
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hasBlockingOverlay } from '../../../src/renderer/src/lib/overlay-detect'
import { useTopbarMenuStore, watchDomOverlays } from '../../../src/renderer/src/lib/topbar-menu-store'

const ENV = { innerWidth: 1400, innerHeight: 900 }

function add(html: string, w: number, h: number, attrs: Record<string, string> = {}): HTMLElement {
  const el = document.createElement('div')
  el.innerHTML = html
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  el.getBoundingClientRect = () => ({ width: w, height: h, top: 0, left: 0, right: w, bottom: h, x: 0, y: 0, toJSON: () => ({}) })
  document.body.appendChild(el)
  return el
}

beforeEach(() => {
  document.body.innerHTML = ''
  useTopbarMenuStore.setState({ open: false, overlayOpen: false })
})
afterEach(() => vi.restoreAllMocks())

describe('hasBlockingOverlay', () => {
  it('is false for an ordinary page', () => {
    add('<p>page</p>', 1400, 900)
    expect(hasBlockingOverlay(document, ENV)).toBe(false)
  })

  it('sees an open top-bar dropdown or menu even though it is small, so the page is hidden while it is open', () => {
    for (const cls of ['cosmic-navbar-dropdown-menu', 'cosmic-profile-popover', 'cosmic-colon-popover']) {
      document.body.innerHTML = ''
      add('menu', 260, 300, { class: cls })
      expect(hasBlockingOverlay(document, ENV), cls).toBe(true)
    }
  })

  it('sees the Look dropdown and any floating menu or list (P14), but not an inline list that only uses the role', () => {
    add('look', 220, 200, { class: 'cosmic-look-dropdown-menu' })
    expect(hasBlockingOverlay(document, ENV)).toBe(true)
    for (const role of ['menu', 'listbox']) {
      document.body.innerHTML = ''
      add('floating', 240, 180, { role, style: 'position: absolute; top: 40px' })
      expect(hasBlockingOverlay(document, ENV), role).toBe(true)
    }
    document.body.innerHTML = ''
    add('rail', 240, 400, { role: 'menu', class: 'dash-entry-apps' })
    expect(hasBlockingOverlay(document, ENV)).toBe(false)
  })

  it('sees a real modal dialog', () => {
    add('modal', 800, 600, { role: 'dialog' })
    expect(hasBlockingOverlay(document, ENV)).toBe(true)
  })

  it('sees aria-modal, .modal-overlay and .modal-backdrop', () => {
    for (const attrs of [{ 'aria-modal': 'true' }, { class: 'modal-overlay' }, { class: 'modal-backdrop' }] as Array<Record<string, string>>) {
      document.body.innerHTML = ''
      add('x', 900, 700, attrs)
      expect(hasBlockingOverlay(document, ENV), JSON.stringify(attrs)).toBe(true)
    }
  })

  it('sees a side drawer that covers a quarter of the window', () => {
    add('drawer', 400, 900, { role: 'dialog' })
    expect(hasBlockingOverlay(document, ENV)).toBe(true)
  })

  it('ignores a small toast even when it is marked as a dialog', () => {
    add('toast', 300, 60, { role: 'dialog' })
    expect(hasBlockingOverlay(document, ENV)).toBe(false)
  })

  it('ignores hidden overlays (display none, visibility hidden, opacity 0, zero size)', () => {
    for (const style of ['display:none', 'visibility:hidden', 'opacity:0']) {
      document.body.innerHTML = ''
      add('x', 800, 600, { role: 'dialog', style })
      expect(hasBlockingOverlay(document, ENV), style).toBe(false)
    }
    document.body.innerHTML = ''
    add('x', 0, 0, { role: 'dialog' })
    expect(hasBlockingOverlay(document, ENV)).toBe(false)
  })

  it('a fixed full-window backdrop counts; a fixed sidebar or top bar does not', () => {
    add('backdrop', 1400, 900, { style: 'position: fixed' })
    expect(hasBlockingOverlay(document, ENV)).toBe(true)
    for (const [w, h] of [[280, 900], [1400, 48], [1400, 600]]) {
      document.body.innerHTML = ''
      add('chrome', w, h, { style: 'position: fixed' })
      expect(hasBlockingOverlay(document, ENV), `${w}x${h}`).toBe(false)
    }
  })

  it('data-embed-block always counts, data-embed-ignore never does (also for children)', () => {
    add('tiny', 10, 10, { 'data-embed-block': 'true' })
    expect(hasBlockingOverlay(document, ENV)).toBe(true)
    document.body.innerHTML = ''
    const wrap = add('<div role="dialog" id="inner"></div>', 1000, 800, { 'data-embed-ignore': 'true' })
    const inner = wrap.querySelector('#inner') as HTMLElement
    inner.getBoundingClientRect = () => ({ width: 1000, height: 800, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) })
    expect(hasBlockingOverlay(document, ENV)).toBe(false)
  })

  it('one open overlay is enough when others are hidden', () => {
    add('x', 800, 600, { role: 'dialog', style: 'display:none' })
    add('y', 800, 600, { role: 'dialog' })
    expect(hasBlockingOverlay(document, ENV)).toBe(true)
  })

  it('a zero-size window never reports an overlay', () => {
    add('x', 800, 600, { role: 'dialog' })
    expect(hasBlockingOverlay(document, { innerWidth: 0, innerHeight: 0 })).toBe(false)
  })
})

describe('watchDomOverlays keeps the shared flag current', () => {
  it('flips true when a dialog opens, false when it closes, and clears on stop', async () => {
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1400)
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(900)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => window.setTimeout(() => cb(0), 0) as unknown as number)
    const stop = watchDomOverlays(document)
    await act(async () => { await new Promise((r) => setTimeout(r, 10)) })
    expect(useTopbarMenuStore.getState().overlayOpen).toBe(false)

    const dlg = add('x', 800, 600, { role: 'dialog' })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
    expect(useTopbarMenuStore.getState().overlayOpen).toBe(true)

    dlg.remove()
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
    expect(useTopbarMenuStore.getState().overlayOpen).toBe(false)

    add('y', 800, 600, { role: 'dialog' })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
    stop()
    expect(useTopbarMenuStore.getState().overlayOpen).toBe(false)
  })

  it('while an overlay is open it re-asserts hidden (throttled), and never shows the page itself', async () => {
    const setEmbedVisible = vi.fn()
    ;(window as unknown as { api: unknown }).api = { profiles: { setEmbedVisible } }
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1400)
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(900)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => window.setTimeout(() => cb(0), 0) as unknown as number)
    const stop = watchDomOverlays(document)
    const dlg = add('x', 800, 600, { role: 'dialog' })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
    expect(setEmbedVisible).toHaveBeenCalledWith(false)
    const first = setEmbedVisible.mock.calls.length
    add('more', 10, 10) // another DOM change inside the throttle window
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
    expect(setEmbedVisible.mock.calls.length).toBe(first)
    dlg.remove()
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
    expect(setEmbedVisible).not.toHaveBeenCalledWith(true)
    stop()
    delete (window as unknown as { api?: unknown }).api
  })

  it('the app answer is "a dropdown OR an overlay"', () => {
    const answer = (): boolean => useTopbarMenuStore.getState().open || useTopbarMenuStore.getState().overlayOpen
    expect(answer()).toBe(false)
    useTopbarMenuStore.setState({ overlayOpen: true })
    expect(answer()).toBe(true)
    useTopbarMenuStore.setState({ overlayOpen: false, open: true })
    expect(answer()).toBe(true)
  })
})
