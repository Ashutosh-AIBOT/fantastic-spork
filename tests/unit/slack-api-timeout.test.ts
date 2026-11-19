import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTeamInfo } from '../../src/All-Scrapping/suites-collection/full-control/slack/main/api/slack-api-client'
import { FetchTimeoutError } from '../../src/main/network/fetch-with-timeout'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('Slack API calls are bounded', () => {
  it('a Slack request that never answers ends with a timeout error after 30 s instead of hanging forever', async () => {
    vi.stubGlobal('fetch', (_u: string, init?: RequestInit) => new Promise((_r, reject) => {
      init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
    }))
    const p = getTeamInfo('xoxb-FAKEFAKEFAKE0000')
    const assertion = expect(p).rejects.toBeInstanceOf(FetchTimeoutError)
    await vi.advanceTimersByTimeAsync(30_000)
    await assertion
  })
  it('a normal answer still works', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ ok: true, team: { id: 'T1', name: 'Acme' } })))
    await expect(getTeamInfo('xoxb-FAKEFAKEFAKE0000')).resolves.toMatchObject({ id: 'T1' })
  })
})
