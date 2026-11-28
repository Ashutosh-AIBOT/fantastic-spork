import { describe, expect, it, vi } from 'vitest'
import { applyChromiumSwitches } from '../../src/main/chromium-switches'

const fakeApp = () => ({ disableHardwareAcceleration: vi.fn(), commandLine: { appendSwitch: vi.fn() } })

describe('chromium switches: GPU is off by default, on with COSMIC_GPU=1', () => {
  it('default: software rendering', () => {
    const app = fakeApp(); applyChromiumSwitches(app as never, {})
    expect(app.disableHardwareAcceleration).toHaveBeenCalled()
    expect(app.commandLine.appendSwitch).toHaveBeenCalledWith('disable-gpu')
  })
  it('COSMIC_GPU=1: GPU on, the view-visibility switches stay', () => {
    const app = fakeApp(); applyChromiumSwitches(app as never, { COSMIC_GPU: '1' })
    expect(app.disableHardwareAcceleration).not.toHaveBeenCalled()
    const flags = app.commandLine.appendSwitch.mock.calls.map((c) => c[0])
    expect(flags).not.toContain('disable-gpu')
    expect(flags).toContain('disable-backgrounding-occluded-windows')
  })
})
