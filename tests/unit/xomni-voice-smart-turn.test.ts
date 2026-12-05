import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { DeskStore } from '../../src/main/knowledge-desk/store'
import { extractWhisperMel80x800, predictTurnComplete } from '../../src/main/xomni-voice/smart-turn'
import { buildVoiceCardContext } from '../../src/main/xomni-voice/voice-context'
import { ASHUTOSH_ID } from '../../src/voidsplan'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
})

function makeSilentWav16k(seconds = 0.6): Buffer {
  const samples = Math.floor(16000 * seconds)
  const buf = Buffer.alloc(44 + samples * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(16000, 24); buf.writeUInt32LE(32000, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(samples * 2, 40)
  return buf
}

describe('smart-turn & voice-context', () => {
  it('runs smart-turn-v3.2-cpu.onnx inference cleanly', async () => {
    const res = await predictTurnComplete(makeSilentWav16k(0.6))
    expect(typeof res.complete).toBe('boolean')
    expect(res.probability).toBeGreaterThanOrEqual(0)
    expect(res.probability).toBeLessThanOrEqual(1)
  })

  it('injects Knowledge Desk news & reports into buildVoiceCardContext', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'vc-desk-'))
    temps.push(dir)
    const desk = new DeskStore(dir)
    desk.add(ASHUTOSH_ID, { kind: 'news', title: '2.5h Ireland News Digest', summary: 'Tech sector updates collected automatically.', url: 'https://example.com', source: 'world-news', reason: '2.5h research', score: 80 }, 'agent')
    const ctx = await buildVoiceCardContext(dir, 'profile-home:ashutosh', 'Tell me today news and report')
    expect(ctx).toContain('2.5h Ireland News Digest')
  })

  it('yields the event loop while extracting mel features so other timers can run during inference', async () => {
    const order: string[] = []
    const timer = setTimeout(() => order.push('timer'), 0)
    const pcm = new Float32Array(16000 * 8) // 8s of silence -> the full 800-frame MAX_FRAMES budget
    const resultPromise = extractWhisperMel80x800(pcm).then(() => order.push('extract'))
    await resultPromise
    clearTimeout(timer)
    // With a fully synchronous implementation, 'extract' always finishes before a 0ms timer gets a turn.
    // After adding setImmediate yields inside the frame loop, the timer gets scheduled in between.
    expect(order).toContain('timer')
  })
})
