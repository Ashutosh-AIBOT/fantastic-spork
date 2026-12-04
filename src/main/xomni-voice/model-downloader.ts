import { execFile } from 'node:child_process'
import { createWriteStream, existsSync, mkdirSync, unlinkSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export interface VoiceModelStatus {
  ready: boolean
  installed: string[]
  missing: string[]
  dir: string
}

export interface VoiceDownloadProgress {
  step: string
  pct: number
  done?: boolean
  error?: string
}

const ARCHIVE_SPECS = [
  {
    id: 'whisper-small',
    label: 'Whisper Small STT (359 MB)',
    url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.tar.bz2',
    check: (dir: string) => existsSync(join(dir, 'sherpa-onnx-whisper-small', 'small-encoder.int8.onnx'))
  },
  {
    id: 'kokoro',
    label: 'Kokoro Multilingual TTS (384 MB)',
    url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2',
    check: (dir: string) => existsSync(join(dir, 'kokoro-multi-lang-v1_0', 'model.onnx'))
  }
] as const

const SMART_TURN_URL = 'https://huggingface.co/pipecat-ai/smart-turn-v3/resolve/main/smart-turn-v3.2-cpu.onnx'

/** Cross-platform voice models directory (uses existing Linux XDG dir if present, else ~/.cosmic/voice-models on Windows/Linux). */
export function resolveVoiceModelsDir(): string {
  const custom = process.env.COSMIC_VOICE_MODELS_DIR?.trim()
  if (custom) return custom
  const linuxXdg = join(homedir(), '.local', 'share', 'cosmic-voice-models')
  if (existsSync(linuxXdg)) return linuxXdg
  return join(homedir(), '.cosmic', 'voice-models')
}

export function getVoiceModelsStatus(): VoiceModelStatus {
  const dir = resolveVoiceModelsDir()
  const installed: string[] = []
  const missing: string[] = []
  for (const spec of ARCHIVE_SPECS) {
    if (spec.check(dir)) installed.push(spec.id)
    else missing.push(spec.id)
  }
  const hasTurn = existsSync(join(dir, 'smart-turn', 'smart-turn-v3.2-cpu.onnx'))
  if (hasTurn) installed.push('smart-turn')
  else missing.push('smart-turn')
  return { ready: missing.length === 0, installed, missing, dir }
}

async function downloadFile(url: string, dest: string, label: string, onProgress: (p: VoiceDownloadProgress) => void): Promise<void> {
  const res = await fetch(url, { redirect: 'follow' })
  if (!res.ok || !res.body) throw new Error(`Failed to download ${label} (${res.status})`)
  const total = Number(res.headers.get('content-length') || 0)
  let received = 0
  const nodeStream = Readable.fromWeb(res.body as never)
  nodeStream.on('data', (chunk: Buffer) => {
    received += chunk.length
    const pct = total > 0 ? Math.min(99, Math.round((received / total) * 100)) : 0
    onProgress({ step: `Downloading ${label}…`, pct })
  })
  await pipeline(nodeStream, createWriteStream(dest))
}

/** Downloads and extracts offline voice models cross-platform (Windows 10/11 + Linux). */
export async function downloadVoiceModels(onProgress: (p: VoiceDownloadProgress) => void): Promise<VoiceModelStatus> {
  const dir = resolveVoiceModelsDir()
  mkdirSync(dir, { recursive: true })

  for (const spec of ARCHIVE_SPECS) {
    if (spec.check(dir)) continue
    const archivePath = join(dir, `${spec.id}.tar.bz2`)
    try {
      await downloadFile(spec.url, archivePath, spec.label, onProgress)
      onProgress({ step: `Extracting ${spec.label}…`, pct: 99 })
      await execFileAsync('tar', ['-xjf', archivePath, '-C', dir], { timeout: 300_000 })
    } finally {
      try { unlinkSync(archivePath) } catch { /* ignore */ }
    }
  }

  const turnDir = join(dir, 'smart-turn')
  const turnFile = join(turnDir, 'smart-turn-v3.2-cpu.onnx')
  if (!existsSync(turnFile)) {
    mkdirSync(turnDir, { recursive: true })
    await downloadFile(SMART_TURN_URL, turnFile, 'Smart-Turn v3.2 (8 MB)', onProgress)
  }

  const status = getVoiceModelsStatus()
  onProgress({ step: status.ready ? 'All local voice models ready!' : 'Setup incomplete.', pct: 100, done: true })
  return status
}
