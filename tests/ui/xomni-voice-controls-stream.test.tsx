// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const liveVad = { onUtterance: (_blob: Blob): void => undefined, onBargeIn: (): void => undefined }
vi.mock('../../src/renderer/src/components/xomni-voice/useLiveVoiceVad', () => ({
  useLiveVoiceVad: (opts: { onUtterance: (b: Blob) => void; onBargeIn: () => void }) => {
    liveVad.onUtterance = opts.onUtterance
    liveVad.onBargeIn = opts.onBargeIn
    return { live: false, speaking: false, toggleLive: vi.fn(), stopLive: vi.fn() }
  }
}))

import { XomniVoiceControls } from '../../src/renderer/src/components/xomni-voice/XomniVoiceControls'

afterEach(cleanup)

describe('XomniVoiceControls: a superseded turn still resolves its own chat message instead of hanging forever', () => {
  it('a turn aborted by a newer one (live barge-in) still gets a "done"/"error" onStreamUpdate for ITS OWN turnId, not just the new turn', async () => {
    let streamCb: ((ev: unknown) => void) | undefined
    const onStreamUpdate = vi.fn()
    const onTurn = vi.fn()
    const turnStream = vi.fn(async (req: { turnId: string }) => {
      // Turn A's own invoke resolves as aborted; its "done/error" resolution is reported separately via the stream event.
      if (req.turnId.startsWith('A')) return { ok: false, error: 'Turn aborted' }
      return { ok: true, value: { reply: 'Second answer' } }
    })
    Object.assign(window, {
      api: {
        collections: {
          xomniVoiceGet: vi.fn(async () => ({ ok: true, value: { autoSpeak: false } })),
          xomniVoiceAbort: vi.fn(async () => ({ ok: true, value: true })),
          xomniVoiceTurnStream: turnStream,
          onXomniVoiceStream: (cb: (ev: unknown) => void) => { streamCb = cb; return () => { streamCb = undefined } }
        }
      }
    })

    render(
      <XomniVoiceControls
        cardId="c1"
        history={() => []}
        onTurn={onTurn}
        onStreamUpdate={onStreamUpdate}
      />
    )
    await Promise.resolve()

    // Turn A starts (e.g. first utterance picked up by VAD)
    const blobA = new Blob(['a'])
    void liveVad.onUtterance(blobA)
    await Promise.resolve()
    const turnIdA = (onStreamUpdate.mock.calls.find(([, kind]) => kind === 'capturing') ?? [])[0] as string
    expect(turnIdA).toBeTruthy()

    // Barge-in: a second utterance supersedes it before A's own "done/error" stream event arrives
    const blobB = new Blob(['b'])
    void liveVad.onUtterance(blobB)
    await Promise.resolve()

    // Now A's own stream event (main process reporting its abort) arrives, after B is already active
    streamCb?.({ turnId: turnIdA, type: 'error', error: 'Turn aborted' })

    expect(onStreamUpdate).toHaveBeenCalledWith(turnIdA, 'error', 'Stopped.')
    // The stale turn must never be treated as the live answer
    expect(onTurn).not.toHaveBeenCalledWith(expect.objectContaining({ reply: expect.stringContaining('aborted') }))
  })
})
