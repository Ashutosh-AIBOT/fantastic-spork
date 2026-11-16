import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'

const appEvents = new EventEmitter()
vi.mock('electron', () => ({ app: appEvents }))

describe('startDiagnostics', () => {
  it('logs unhandled errors from the target, and stops everything when the app quits', async () => {
    const { startDiagnostics } = await import('../../../src/main/lifecycle/diagnostics')
    const target = new EventEmitter()
    const owner = startDiagnostics(target as never)
    expect(target.listenerCount('uncaughtException')).toBe(1)
    expect(target.listenerCount('unhandledRejection')).toBe(1)
    expect(() => target.emit('unhandledRejection', new Error('lost promise'))).not.toThrow()
    appEvents.emit('will-quit')
    expect(target.listenerCount('uncaughtException')).toBe(0)
    expect(owner.size).toBe(0)
  })
})
