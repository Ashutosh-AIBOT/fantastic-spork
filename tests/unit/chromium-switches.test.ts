import { describe, expect, it, vi } from 'vitest'
import { applyChromiumSwitches } from '../../src/main/chromium-switches'

const fakeApp = () => ({ disableHardwareAcceleration: vi.fn(), commandLine: { appendSwitch: vi.fn() }, on: vi.fn() })
const flagsOf = (app: ReturnType<typeof fakeApp>): string[] => app.commandLine.appendSwitch.mock.calls.map((c) => c[0] as string)

describe('chromium switches: graphics card when available, software as the fallback', () => {
  it('default: the graphics card is used, the view-visibility switches stay', () => {
    const app = fakeApp(); applyChromiumSwitches(app as never, {}, () => false)
    expect(app.disableHardwareAcceleration).not.toHaveBeenCalled()
    expect(flagsOf(app)).not.toContain('disable-gpu')
    expect(flagsOf(app)).toContain('disable-backgrounding-occluded-windows')
  })
  it('COSMIC_GPU=0 forces software drawing', () => {
    const app = fakeApp(); applyChromiumSwitches(app as never, { COSMIC_GPU: '0' }, () => false)
    expect(app.disableHardwareAcceleration).toHaveBeenCalled()
    expect(flagsOf(app)).toContain('disable-gpu')
  })
  it('after a graphics crash (marker) the next start uses software drawing', () => {
    const app = fakeApp(); applyChromiumSwitches(app as never, {}, () => true)
    expect(app.disableHardwareAcceleration).toHaveBeenCalled()
  })
})
