// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLiveVoiceVad } from '../../src/renderer/src/components/xomni-voice/useLiveVoiceVad'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.doUnmock('@ricky0123/vad-web') })

/** Forces the fallback (non-MicVAD) path by never resolving the library import in time. */
function mockVadLibraryAlwaysTimesOut(): void {
  vi.doMock('@ricky0123/vad-web', () => ({
    MicVAD: { new: () => new Promise(() => undefined) },
    utils: { encodeWAV: () => new ArrayBuffer(0) }
  }))
}

describe('useLiveVoiceVad (fallback path): a busy/thinking AI must not self-abort on silence', () => {
  it('does NOT call onBargeIn while the AI is "active" if the mic frame is silent — only real speech triggers it', async () => {
    mockVadLibraryAlwaysTimesOut()
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] }))
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })

    let processor: { onaudioprocess?: (ev: { inputBuffer: { getChannelData: (n: number) => Float32Array } } ) => void } = {}
    class FakeAudioContext {
      sampleRate = 48000
      createMediaStreamSource() { return { connect: vi.fn() } }
      createScriptProcessor() {
        processor = { onaudioprocess: undefined }
        return Object.assign(processor, { connect: vi.fn(), disconnect: vi.fn() })
      }
      close() { return Promise.resolve() }
    }
    Object.assign(window, { AudioContext: FakeAudioContext })

    const onBargeIn = vi.fn()
    let aiActive = false
    const { result } = renderHook(() => useLiveVoiceVad({
      isAiActive: () => aiActive,
      onBargeIn,
      onUtterance: () => undefined,
      onError: () => undefined
    }))
    await result.current.toggleLive()
    await waitFor(() => expect(typeof processor.onaudioprocess).toBe('function'))

    const silent = (): Float32Array => new Float32Array(2048) // all zeros: rms = 0, below SPEECH_THRESHOLD
    const loud = (): Float32Array => new Float32Array(2048).fill(0.2) // well above SPEECH_THRESHOLD

    // The AI just became "active" (e.g. it started thinking right after this very turn was sent) —
    // a silent frame here must NOT be treated as the user barging in.
    aiActive = true
    processor.onaudioprocess?.({ inputBuffer: { getChannelData: () => silent() } })
    processor.onaudioprocess?.({ inputBuffer: { getChannelData: () => silent() } })
    expect(onBargeIn).not.toHaveBeenCalled()

    // Only when the mic actually picks up real speech-level sound while the AI is active is it a barge-in.
    processor.onaudioprocess?.({ inputBuffer: { getChannelData: () => loud() } })
    expect(onBargeIn).toHaveBeenCalledTimes(1)

    // Further loud frames in the SAME active window must not re-fire it.
    processor.onaudioprocess?.({ inputBuffer: { getChannelData: () => loud() } })
    expect(onBargeIn).toHaveBeenCalledTimes(1)
  })
})
