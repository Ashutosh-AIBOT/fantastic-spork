// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp', setAsDefaultProtocolClient: () => undefined }, WebContentsView: class {}, session: {}, BrowserWindow: class {}, ipcMain: { handle: () => undefined }, Menu: {}, shell: {}, nativeTheme: {}, screen: {} }))
vi.mock('../../../src/main/profiles/browser-view-manager', () => ({
  BrowserViewManager: class {
    views = new Map<string, any>(); activeKey: string | null = null; secondaryKey: string | null = null; cardEmbedKey: string | null = null; calls: Array<[string, string]> = []
    async activateCardWebEmbed(projectId: string, profileId: string, linkId: string): Promise<void> { this.calls.push([projectId, profileId]); this.views.set(`card:link:${projectId}:${linkId}`, view()) }
    clearCardSlackEmbed(): void { /* hide only */ }
    setEmbedVisible(): void { /* hide only */ }
  }
}))
const view = () => ({ webContents: { isDestroyed: () => false, close: vi.fn() } })
const win = { contentView: { children: [] as unknown[], removeChildView: vi.fn() } } as any

describe('light website tabs of system cards', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  it('keeps one system page alive, copies no Google sign-in, and closes the page when the tab is left', async () => {
    const { LightBrowserViewManager } = await import('../../../src/main/system/light-views')
    const m = new LightBrowserViewManager() as any
    await m.activateCardWebEmbed('sys-003-news', 'sys-pr-01-003', 'site:a', 'https://a.org', win, {})
    await m.activateCardWebEmbed('sys-003-news', 'sys-pr-01-003', 'site:b', 'https://b.org', win, {})
    expect(m.calls.every(([, profile]: [string, string]) => profile === '')).toBe(true)
    expect([...m.views.keys()]).toEqual(['card:link:sys-003-news:site:b'])
    m.clearCardSlackEmbed(win)
    expect(m.views.size).toBe(1) // hidden first: a redraw may show it again at once
    vi.advanceTimersByTime(16_000)
    expect(m.views.size).toBe(0)
  })
  it('does not close a page that is shown again after being hidden', async () => {
    const { LightBrowserViewManager } = await import('../../../src/main/system/light-views')
    const m = new LightBrowserViewManager() as any
    await m.activateCardWebEmbed('sys-003-news', 'x', 'site:a', 'https://a.org', win, {})
    m.clearCardSlackEmbed(win)
    await m.activateCardWebEmbed('sys-003-news', 'x', 'site:a', 'https://a.org', win, {})
    vi.advanceTimersByTime(60_000)
    expect(m.views.size).toBe(1)
  })
  it('leaves the pages of other cards alone', async () => {
    const { LightBrowserViewManager } = await import('../../../src/main/system/light-views')
    const m = new LightBrowserViewManager() as any
    await m.activateCardWebEmbed('proj-1', 'prof-1', 'claude', 'https://claude.ai', win, {})
    await m.activateCardWebEmbed('sys-003-news', 'x', 'site:a', 'https://a.org', win, {})
    m.clearCardSlackEmbed(win); vi.advanceTimersByTime(16_000)
    expect([...m.views.keys()]).toEqual(['card:link:proj-1:claude'])
    expect(m.calls[0]).toEqual(['proj-1', 'prof-1'])
  })
})
