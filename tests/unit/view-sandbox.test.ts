// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

const switches = new Set<string>()
vi.mock('electron', () => ({ app: { commandLine: { hasSwitch: (n: string) => switches.has(n), appendSwitch: (n: string) => switches.add(n) }, disableHardwareAcceleration: () => undefined } }))

describe('viewSandbox', () => {
  it('asks for the renderer sandbox only when Chromium runs with its sandbox on (a sandboxed view never starts its page under --no-sandbox)', async () => {
    const { viewSandbox, applyChromiumSwitches } = await import('../../src/main/chromium-switches')
    expect(viewSandbox()).toBe(true)
    applyChromiumSwitches({ commandLine: { appendSwitch: (n: string) => switches.add(n) }, disableHardwareAcceleration: () => undefined, on: () => undefined } as never)
    expect(viewSandbox()).toBe(false)
  })
})
