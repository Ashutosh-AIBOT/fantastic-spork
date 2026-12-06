import { describe, expect, it, vi, afterEach } from 'vitest'

vi.mock('edge-tts-universal', () => ({
  Communicate: vi.fn().mockImplementation(function () {
    return {
      stream: async function* () {
        yield { type: 'audio', data: Buffer.from([1, 2]) }
        yield { type: 'audio', data: Buffer.from([3, 4]) }
      }
    }
  })
}))
vi.mock('../../src/main/xomni-voice/sherpa-engine', () => ({
  sherpaKokoroSynthesize: vi.fn(async () => ({ provider: 'kokoro' as const, audioBase64: 'a2Q=', audioMime: 'audio/wav' }))
}))

import { synthesizeEdgeWs } from '../../src/main/xomni-voice/edge-ws-tts'
import { Communicate } from 'edge-tts-universal'
import { sherpaKokoroSynthesize } from '../../src/main/xomni-voice/sherpa-engine'

afterEach(() => vi.clearAllMocks())

describe('synthesizeEdgeWs', () => {
  it('concatenates streamed audio chunks from edge-tts-universal with no disk I/O', async () => {
    const res = await synthesizeEdgeWs('Hello there, friend.', 'en')
    expect(res.provider).toBe('edge-tts')
    expect(Buffer.from(res.audioBase64 ?? '', 'base64')).toEqual(Buffer.from([1, 2, 3, 4]))
    expect(res.audioMime).toBe('audio/mpeg')
  })

  it('returns none without calling Communicate for empty/whitespace text', async () => {
    const res = await synthesizeEdgeWs('   ', 'en')
    expect(res.provider).toBe('none')
    expect(Communicate).not.toHaveBeenCalled()
  })

  it('returns none immediately when already aborted, without calling Communicate', async () => {
    const ac = new AbortController()
    ac.abort()
    const res = await synthesizeEdgeWs('Hello there.', 'en', ac.signal)
    expect(res.provider).toBe('none')
    expect(Communicate).not.toHaveBeenCalled()
  })

  it('falls back to Kokoro when the stream throws', async () => {
    vi.mocked(Communicate).mockImplementationOnce(function () {
      return { stream: async function* () { throw new Error('ws failed') } }
    } as never)
    const res = await synthesizeEdgeWs('Hello there, friend.', 'en')
    expect(res.provider).toBe('kokoro')
    expect(sherpaKokoroSynthesize).toHaveBeenCalledWith('Hello there, friend.', 3)
  })

  it('falls back to Kokoro when edge-tts hangs forever — no data, no error, ever', async () => {
    vi.useFakeTimers()
    const closed = vi.fn()
    vi.mocked(Communicate).mockImplementationOnce(function () {
      return {
        stream: () => ({
          [Symbol.asyncIterator]() { return this },
          next: () => new Promise(() => undefined), // never resolves — simulates a stalled websocket
          return: closed
        })
      }
    } as never)
    const resultPromise = synthesizeEdgeWs('Hello there, friend.', 'en')
    await vi.advanceTimersByTimeAsync(4100)
    const res = await resultPromise
    expect(res.provider).toBe('kokoro')
    expect(closed).toHaveBeenCalled() // the stalled connection must be closed, not leaked
    vi.useRealTimers()
  })

  it('stops consuming the stream and skips Kokoro once aborted mid-stream', async () => {
    const ac = new AbortController()
    vi.mocked(Communicate).mockImplementationOnce(function () {
      return {
        stream: async function* () {
          yield { type: 'audio', data: Buffer.from([1]) }
          ac.abort()
          yield { type: 'audio', data: Buffer.from([2]) }
        }
      }
    } as never)
    const res = await synthesizeEdgeWs('Hello there, friend.', 'en', ac.signal)
    expect(res.provider).toBe('none')
    expect(sherpaKokoroSynthesize).not.toHaveBeenCalled()
  })
})
