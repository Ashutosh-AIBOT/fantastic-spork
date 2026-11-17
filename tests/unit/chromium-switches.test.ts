import { describe, expect, it, vi } from 'vitest'
import { applyChromiumSwitches } from '../../src/main/chromium-switches'

function fakeApp() {
  const switches = new Map<string, string | undefined>()
  const app = {
    disableHardwareAcceleration: vi.fn(),
    commandLine: { appendSwitch: (k: string, v?: string) => void switches.set(k, v) }
  }
  return { app: app as never, switches, disable: app.disableHardwareAcceleration }
}

describe('applyChromiumSwitches', () => {
  it('keeps software rendering and the old switches', () => {
    const { app, switches, disable } = fakeApp()
    applyChromiumSwitches(app)
    expect(disable).toHaveBeenCalledTimes(1)
    for (const k of ['disable-gpu', 'no-sandbox', 'disable-dev-shm-usage', 'disable-gpu-compositing']) expect(switches.has(k)).toBe(true)
  })
  it('stops Chromium from treating embedded site views as hidden (blank tabs)', () => {
    const { app, switches } = fakeApp()
    applyChromiumSwitches(app)
    expect(switches.has('disable-renderer-backgrounding')).toBe(true)
    expect(switches.has('disable-backgrounding-occluded-windows')).toBe(true)
    expect(switches.get('disable-features')).toContain('CalculateNativeWinOcclusion')
  })
})
