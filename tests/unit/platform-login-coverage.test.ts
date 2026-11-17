import { describe, expect, it } from 'vitest'
import { PlatformBackendRegistry } from '../../src/main/platforms/registry'
import { APP_IDS } from '../../src/shared/types'

/** The core login shell finds each platform's login through the backend registry; every AppId must have one. */
describe('every platform supplies a login', () => {
  const registry = PlatformBackendRegistry.getInstance()

  it.each([...APP_IDS])('%s has a registered adapter with login and card login', (id) => {
    expect(registry.has(id)).toBe(true)
    const login = registry.get(id).login
    expect(login, `${id} adapter has no login`).toBeDefined()
    expect(typeof login!.authenticate).toBe('function')
    expect(login!.busyStatus).toBeTruthy()
    expect(login!.card).toBeDefined()
    expect(['chrome', 'embed']).toContain(login!.card.via)
    expect(login!.card.progress).toBeTruthy()
  })
})
