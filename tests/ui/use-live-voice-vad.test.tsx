// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLiveVoiceVad } from '../../src/renderer/src/components/xomni-voice/useLiveVoiceVad'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.doUnmock('@ricky0123/vad-web') })

describe('useLiveVoiceVad: the losing VAD-init race never leaks a mic stream', () => {
  it('destroys a slow MicVAD.new() that resolves after the 1500ms race was already lost to the fallback path', async () => {
    const destroy = vi.fn()
    vi.doMock('@ricky0123/vad-web', () => ({
      MicVAD: {
        new: () => new Promise((resolve) => {
          setTimeout(() => resolve({ start: vi.fn(), destroy }), 1600) // resolves AFTER the 1500ms race timeout
        })
      },
      utils: { encodeWAV: () => new ArrayBuffer(0) }
    }))

    const stopTrack = vi.fn()
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] }))
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
    class FakeAudioContext {
      sampleRate = 48000
      createMediaStreamSource() { return { connect: vi.fn() } }
      createScriptProcessor() { return { connect: vi.fn(), disconnect: vi.fn() } }
      close() { return Promise.resolve() }
    }
    Object.assign(window, { AudioContext: FakeAudioContext })

    const onError = vi.fn()
    const { result } = renderHook(() => useLiveVoiceVad({
      isAiActive: () => false,
      onBargeIn: () => undefined,
      onUtterance: () => undefined,
      onError
    }))

    const started = await result.current.toggleLive() // loses the race (MicVAD.new takes 1600ms > 1500ms), falls back
    expect(getUserMedia).toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
    expect(started).toBe(true)
    expect(destroy).not.toHaveBeenCalled() // not resolved yet

    await waitFor(() => expect(destroy).toHaveBeenCalledTimes(1), { timeout: 2000 })
  })
})
