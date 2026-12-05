import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('node:child_process', () => ({
  execFile: vi.fn(
    (_cmd: string, args: string[], _opts: unknown, cb: (err: Error | null, stdout: string, stderr: string) => void) => {
      // Fakes `tar -xjf <archive> -C <dir>`: write out the one file each spec's check() looks for.
      const dir = args[3]
      const archive = String(args[1])
      if (archive.includes('whisper-small')) {
        mkdirSync(join(dir, 'sherpa-onnx-whisper-small'), { recursive: true })
        writeFileSync(join(dir, 'sherpa-onnx-whisper-small', 'small-encoder.int8.onnx'), 'fake')
      } else if (archive.includes('kokoro')) {
        mkdirSync(join(dir, 'kokoro-multi-lang-v1_0'), { recursive: true })
        writeFileSync(join(dir, 'kokoro-multi-lang-v1_0', 'model.onnx'), 'fake')
      }
      cb(null, '', '')
    }
  )
}))

const { getVoiceModelsStatus, downloadVoiceModels, resolveVoiceModelsDir } = await import(
  '../../src/main/xomni-voice/model-downloader'
)

function fakeFetchResponse(bytes: string): Response {
  return new Response(new TextEncoder().encode(bytes), {
    status: 200,
    headers: { 'content-length': String(bytes.length) }
  })
}

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  vi.restoreAllMocks()
  delete process.env.COSMIC_VOICE_MODELS_DIR
  vi.mocked(execFile).mockClear()
})

describe('resolveVoiceModelsDir', () => {
  it('honors COSMIC_VOICE_MODELS_DIR as an override, for both Windows and Linux installs', () => {
    process.env.COSMIC_VOICE_MODELS_DIR = '/custom/voice/dir'
    expect(resolveVoiceModelsDir()).toBe('/custom/voice/dir')
  })
})

describe('getVoiceModelsStatus', () => {
  it('reports missing when nothing is installed, and ready once all three are present', () => {
    const dir = mkdtempSync(join(tmpdir(), 'voice-models-'))
    temps.push(dir)
    process.env.COSMIC_VOICE_MODELS_DIR = dir

    const before = getVoiceModelsStatus()
    expect(before.ready).toBe(false)
    expect(before.missing).toEqual(['whisper-small', 'kokoro', 'smart-turn'])

    mkdirSync(join(dir, 'sherpa-onnx-whisper-small'), { recursive: true })
    writeFileSync(join(dir, 'sherpa-onnx-whisper-small', 'small-encoder.int8.onnx'), 'x')
    mkdirSync(join(dir, 'kokoro-multi-lang-v1_0'), { recursive: true })
    writeFileSync(join(dir, 'kokoro-multi-lang-v1_0', 'model.onnx'), 'x')
    mkdirSync(join(dir, 'smart-turn'), { recursive: true })
    writeFileSync(join(dir, 'smart-turn', 'smart-turn-v3.2-cpu.onnx'), 'x')

    const after = getVoiceModelsStatus()
    expect(after.ready).toBe(true)
    expect(after.missing).toEqual([])
  })
})

describe('downloadVoiceModels', () => {
  it('downloads and extracts every missing archive, fetches smart-turn directly, and reports progress to completion', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'voice-models-dl-'))
    temps.push(dir)
    process.env.COSMIC_VOICE_MODELS_DIR = dir

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url: unknown) => {
      const u = String(url)
      if (u.includes('whisper-small')) return fakeFetchResponse('whisper-archive-bytes')
      if (u.includes('kokoro')) return fakeFetchResponse('kokoro-archive-bytes')
      if (u.includes('smart-turn')) return fakeFetchResponse('smart-turn-onnx-bytes')
      throw new Error(`unexpected fetch ${u}`)
    })

    const steps: Array<{ step: string; pct: number; done?: boolean }> = []
    const status = await downloadVoiceModels((p) => steps.push(p))

    expect(status.ready).toBe(true)
    expect(status.missing).toEqual([])
    expect(existsSync(join(dir, 'smart-turn', 'smart-turn-v3.2-cpu.onnx'))).toBe(true)
    expect(steps.some((s) => s.step.includes('Whisper'))).toBe(true)
    expect(steps.some((s) => s.step.includes('Kokoro'))).toBe(true)
    expect(steps.some((s) => s.step.includes('Smart-Turn'))).toBe(true)
    expect(steps.at(-1)).toMatchObject({ pct: 100, done: true })
    expect(vi.mocked(execFile)).toHaveBeenCalledTimes(2)
  })

  it('skips re-downloading an archive that is already installed', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'voice-models-partial-'))
    temps.push(dir)
    process.env.COSMIC_VOICE_MODELS_DIR = dir
    mkdirSync(join(dir, 'sherpa-onnx-whisper-small'), { recursive: true })
    writeFileSync(join(dir, 'sherpa-onnx-whisper-small', 'small-encoder.int8.onnx'), 'already-here')

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url: unknown) => {
      const u = String(url)
      if (u.includes('kokoro')) return fakeFetchResponse('kokoro-archive-bytes')
      if (u.includes('smart-turn')) return fakeFetchResponse('smart-turn-onnx-bytes')
      throw new Error(`unexpected fetch ${u}`)
    })

    const status = await downloadVoiceModels(() => undefined)
    expect(status.ready).toBe(true)
    expect(fetchSpy.mock.calls.some((c) => String(c[0]).includes('whisper-small'))).toBe(false)
    expect(vi.mocked(execFile)).toHaveBeenCalledTimes(1)
  })
})
