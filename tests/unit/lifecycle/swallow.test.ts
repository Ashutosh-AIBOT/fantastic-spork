import { describe, expect, it, vi } from 'vitest'

const debug = vi.hoisted(() => vi.fn())
vi.mock('../../../src/main/logging', () => ({ log: { debug } }))

describe('ignoreError', () => {
  it('logs the place and the message at debug level, and returns nothing', async () => {
    const { ignoreError } = await import('../../../src/main/lifecycle/swallow')
    expect(ignoreError('card-session.slack-cookies')(new Error('cookie jar closed'))).toBeUndefined()
    expect(debug).toHaveBeenCalledWith('ignored error in card-session.slack-cookies', { error: 'cookie jar closed' })
  })
  it('accepts anything that was thrown', async () => {
    const { ignoreError } = await import('../../../src/main/lifecycle/swallow')
    ignoreError('x')('plain string'); ignoreError('x')(undefined); ignoreError('x')({ code: 1 })
    expect(debug).toHaveBeenCalledTimes(3)
    expect(debug.mock.calls.map((c) => (c[1] as { error: string }).error)).toEqual(['plain string', 'undefined', '[object Object]'])
  })
  it('never throws even when logging fails', async () => {
    debug.mockImplementation(() => { throw new Error('disk full') })
    const { ignoreError } = await import('../../../src/main/lifecycle/swallow')
    expect(() => ignoreError('x')(new Error('a'))).not.toThrow()
  })
})
