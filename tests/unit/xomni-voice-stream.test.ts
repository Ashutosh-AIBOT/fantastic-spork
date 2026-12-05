import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { XomniVoiceStore } from '../../src/main/xomni-voice/store'
import { buildLiveGreeting, resolveGreetingName } from '../../src/main/xomni-voice/greet'
import { extractReadySentences, runStreamingVoiceTurn } from '../../src/main/xomni-voice/stream-turn'
import { classifySink } from '../../src/main/xomni-voice/audio-devices'
import * as audioDevices from '../../src/main/xomni-voice/audio-devices'
import * as localVoice from '../../src/main/xomni-voice/local-voice'
import type { XomniVoiceStreamEvent } from '../../src/shared/xomni-voice'

vi.mock('../../src/main/xomni-voice/local-voice', () => ({
  localWhisperTranscribe: vi.fn(async () => ({ text: 'Hello Xomni', language: 'en' })),
  synthesizeSpeech: vi.fn(async (text: string) => ({
    provider: 'edge-tts' as const,
    audioBase64: Buffer.from(text).toString('base64'),
    audioMime: 'audio/mpeg'
  }))
}))

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('extractReadySentences', () => {
  it('splits complete English and Hindi sentences while holding incomplete tails', () => {
    const res = extractReadySentences('First sentence is ready. Second sentence too! Incomplete tail')
    expect(res.sentences).toEqual(['First sentence is ready.', 'Second sentence too!'])
    expect(res.rest).toBe('Incomplete tail')
  })
})

describe('runStreamingVoiceTurn', () => {
  it('falls back to NVIDIA NIM and emits ordered edge-tts audio chunks', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-stream-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    const events: XomniVoiceStreamEvent[] = []

    const res = await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't1' },
      (ev) => events.push(ev),
      async () => ({
        chat: async () => ({ content: 'Systems are healthy right now. All cards are running smoothly.' })
      })
    )

    expect(res.llmProvider).toBe('nvidia-nim')
    expect(res.ttsProvider).toBe('edge-tts')
    const audioEvents = events.filter((e): e is Extract<XomniVoiceStreamEvent, { type: 'audio' }> => e.type === 'audio')
    expect(audioEvents.map((e) => e.seq)).toEqual([0, 1])
    expect(events.some((e) => e.type === 'done')).toBe(true)
  })

  it('uses local Whisper STT and local TTS even when groqApiKey is configured (Groq text-gen only)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-groq-llm-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    store.save({ groqApiKey: 'gsk_test_key_123' })

    const sseBody = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Groq text reply works."}}]}\n\ndata: [DONE]\n\n'))
        controller.close()
      }
    })
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(sseBody, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
    )

    const res = await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-groq' },
      () => undefined
    )

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(String(fetchSpy.mock.calls[0]?.[0])).toBe('https://api.groq.com/openai/v1/chat/completions')
    expect(res.sttProvider).toBe('local-whisper')
    expect(res.llmProvider).toBe('groq')
    expect(res.ttsProvider).toBe('edge-tts')
    expect(res.reply).toBe('Groq text reply works.')
  })

  it('injects goal-card routing facts and a fenced-plan instruction into the system prompt in goals mode', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-goals-mode-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    store.save({ groqApiKey: 'gsk_test_key_123' })
    const sseBody = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n'))
        controller.close()
      }
    })
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(sseBody, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
    )
    await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-goals', mode: 'goals' },
      () => undefined
    )
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body)) as { messages: Array<{ role: string; content: string }> }
    const sys = body.messages[0]!.content
    expect(sys).toContain('GOALS MODE')
    expect(sys).toContain('```json')
  })

  it('never speaks a trailing fenced JSON plan block, only the spoken sentence before it', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-fence-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    store.save({ groqApiKey: 'gsk_test_key_123' })
    const synth = vi.mocked(localVoice.synthesizeSpeech)
    synth.mockClear()
    const sseBody = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(
          'data: {"choices":[{"delta":{"content":"Here\'s your plan.\\n\\n"}}]}\n\n' +
          'data: {"choices":[{"delta":{"content":"```json\\n[{\\"title\\":\\"Fix the bug\\",\\"minutes\\":10,\\"priority\\":1}]\\n```"}}]}\n\n' +
          'data: [DONE]\n\n'
        ))
        controller.close()
      }
    })
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(sseBody, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
    )
    const events: XomniVoiceStreamEvent[] = []
    const res = await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-fence', mode: 'goals' },
      (ev) => events.push(ev)
    )
    expect(res.reply).toContain('```json')
    expect(synth.mock.calls).toHaveLength(1)
    expect(synth.mock.calls[0]?.[0]).toBe("Here's your plan.")
    for (const call of synth.mock.calls) expect(String(call[0])).not.toContain('```')
    const audioEvents = events.filter((e): e is Extract<XomniVoiceStreamEvent, { type: 'audio' }> => e.type === 'audio')
    expect(audioEvents).toHaveLength(1)
  })

  it('never hands TTS a sentence the LLM drifted into an unsupported script, even though the displayed text keeps it', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-script-drift-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    store.save({ groqApiKey: 'gsk_test_key_123' })
    const synth = vi.mocked(localVoice.synthesizeSpeech)
    synth.mockClear()
    const sseBody = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(
          'data: {"choices":[{"delta":{"content":"Sab theek hai 你好世界 aur sahi chal raha hai."}}]}\n\n' +
          'data: [DONE]\n\n'
        ))
        controller.close()
      }
    })
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(sseBody, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
    )
    const res = await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-script-drift' },
      () => undefined
    )
    expect(res.reply).toContain('你好世界')
    expect(synth.mock.calls.length).toBeGreaterThan(0)
    for (const call of synth.mock.calls) expect(/[一-鿿؀-ۿ가-힯Ѐ-ӿ]/.test(String(call[0]))).toBe(false)
  })

  it('injects system-status facts into the system prompt in system mode', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-system-mode-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    store.save({ groqApiKey: 'gsk_test_key_123' })
    const sseBody = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n'))
        controller.close()
      }
    })
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(sseBody, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
    )
    await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-system', mode: 'system' },
      () => undefined
    )
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body)) as { messages: Array<{ role: string; content: string }> }
    expect(body.messages[0]!.content).toContain('SYSTEM MODE')
  })

  it('does not add mode-specific text when mode is normal or absent', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-normal-mode-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    store.save({ groqApiKey: 'gsk_test_key_123' })
    const sseBody = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n'))
        controller.close()
      }
    })
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(sseBody, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
    )
    await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-normal' },
      () => undefined
    )
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body)) as { messages: Array<{ role: string; content: string }> }
    expect(body.messages[0]!.content).not.toContain('GOALS MODE')
    expect(body.messages[0]!.content).not.toContain('SYSTEM MODE')
  })

  it('does not finalize a NIM reply if aborted while nim.chat was in flight', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-abort-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    const events: XomniVoiceStreamEvent[] = []
    const ac = new AbortController()
    const synth = vi.mocked(localVoice.synthesizeSpeech)
    synth.mockClear()

    const res = await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-abort' },
      (ev) => events.push(ev),
      async () => ({ chat: async () => { ac.abort(); return { content: 'One. Two. Three. Four.' } } }),
      ac.signal
    )
    expect(res.reply).toBe('')
    expect(events.some((e) => e.type === 'audio')).toBe(false)
  })

  it('falls through to NVIDIA NIM when the Groq stream stalls past the idle timeout', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-stall-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    store.save({ groqApiKey: 'test-key' })
    const events: XomniVoiceStreamEvent[] = []

    const stalledBody = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Hi"}}]}\n\n'))
        // never close, never send [DONE] — simulates a stalled connection
      }
    })
    vi.stubGlobal('fetch', vi.fn(async () => new Response(stalledBody, { status: 200 })))

    const res = await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-stall' },
      (ev) => events.push(ev),
      async () => ({ chat: async () => ({ content: 'Recovered via NIM fallback.' }) })
    )

    expect(res.llmProvider).toBe('nvidia-nim')
    vi.unstubAllGlobals()
  }, 10_000)
})

describe('resolveGreetingName & buildLiveGreeting', () => {
  it('greets Creator in Void and Ashutosh in Profile Home', async () => {
    expect(resolveGreetingName({ level: 'L1', cardId: 'app', cardLabel: 'The Void' })).toBe('Creator')
    expect(resolveGreetingName({ level: 'L11', cardId: 'profile-home:ashutosh', cardLabel: 'Profile Home' })).toBe('Ashutosh')

    const voidGreet = await buildLiveGreeting({ level: 'L1', cardId: 'app' }, false)
    const homeGreet = await buildLiveGreeting({ level: 'L11', cardId: 'profile-home:ashutosh' }, false)
    expect(voidGreet.text).toBe('Hey Creator, how are you?')
    expect(homeGreet.text).toBe('Hey Ashutosh, how are you?')
  })
})

describe('classifySink & voice audio-output switching', () => {
  it('classifies Bluetooth buds vs analog speakers accurately', () => {
    expect(classifySink('bluez_output.BF_E0_22_5C_14_77.1', 'OnePlus Buds')).toBe('buds')
    expect(classifySink('alsa_output.pci-0000_00_1f.3.analog-stereo', 'Built-in Audio Analog Stereo')).toBe('speaker')
  })

  it('switches audio output via voice command without calling LLM', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-switch-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    vi.spyOn(localVoice, 'localWhisperTranscribe').mockResolvedValueOnce({ text: 'Please talk from my buds', language: 'en' })
    const switchSpy = vi.spyOn(audioDevices, 'setAudioOutput').mockResolvedValueOnce({
      switched: true,
      device: { id: 'bluez_output.1', label: '🎧 OnePlus Buds', kind: 'buds', isDefault: true }
    })
    const events: XomniVoiceStreamEvent[] = []
    const res = await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-sw' },
      (ev) => events.push(ev),
      async () => { throw new Error('LLM should not be called for device switch') }
    )
    expect(switchSpy).toHaveBeenCalledWith('buds')
    expect(res.reply).toContain('OnePlus Buds')
    expect(events.some((e) => e.type === 'done')).toBe(true)

    const deviceEv = events.find((e) => e.type === 'device')
    expect(deviceEv).toBeDefined()
    if (deviceEv?.type === 'device') {
      expect(deviceEv.device.id).toBe('bluez_output.1')
      expect(deviceEv.device.kind).toBe('buds')
    }
  })

  it('does not emit a device event when the switch target cannot be found', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-switch-fail-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    vi.spyOn(localVoice, 'localWhisperTranscribe').mockResolvedValueOnce({ text: 'Please talk from my buds', language: 'en' })
    vi.spyOn(audioDevices, 'setAudioOutput').mockResolvedValueOnce({ switched: false })
    const events: XomniVoiceStreamEvent[] = []
    await runStreamingVoiceTurn(
      store,
      { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-sw-fail' },
      (ev) => events.push(ev),
      async () => { throw new Error('LLM should not be called for device switch') }
    )
    expect(events.some((e) => e.type === 'device')).toBe(false)
  })

  it('rejects Whisper [BLANK] and [MUSIC PLAYING] hallucinations without calling LLM', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'xv-blank-'))
    temps.push(dir)
    const store = new XomniVoiceStore(dir)
    vi.spyOn(localVoice, 'localWhisperTranscribe').mockResolvedValueOnce({ text: '[MUSIC PLAYING] [BLANK_AUDIO]', language: 'en' })
    await expect(
      runStreamingVoiceTurn(
        store,
        { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-blank' },
        () => undefined,
        async () => { throw new Error('LLM should not run on silence') }
      )
    ).rejects.toThrow('Could not hear speech')

    vi.spyOn(localVoice, 'localWhisperTranscribe').mockResolvedValueOnce({ text: '(upbeat music', language: 'en' })
    await expect(
      runStreamingVoiceTurn(store, { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-upbeat' }, () => undefined)
    ).rejects.toThrow('Could not hear speech')

    vi.spyOn(localVoice, 'localWhisperTranscribe').mockResolvedValueOnce({ text: '以後都', language: 'zh' })
    await expect(
      runStreamingVoiceTurn(store, { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-zh' }, () => undefined)
    ).rejects.toThrow('Could not hear speech')
  })
})
