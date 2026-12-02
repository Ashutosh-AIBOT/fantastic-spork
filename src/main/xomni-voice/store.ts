import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { VoiceLang, VoiceLlmModel, XomniVoiceConfigSave, XomniVoiceConfigView } from '../../shared/xomni-voice'
import { atomicWriteFileSync } from '../storage/atomic-write'

interface StoredVoiceConfig {
  groqApiKey?: string
  groqModel: VoiceLlmModel
  language: VoiceLang
  autoSpeak: boolean
}

const DEFAULT_CFG: StoredVoiceConfig = { groqModel: 'llama-3.1-8b-instant', language: 'auto', autoSpeak: true }
const maskKey = (k: string | undefined): string | null => (!k ? null : k.length <= 8 ? '••••' : `${k.slice(0, 4)}••••${k.slice(-4)}`)

export class XomniVoiceStore {
  private readonly file: string
  constructor(userData: string) { this.file = join(userData, 'xomni-voice.json') }

  readRaw(): StoredVoiceConfig {
    if (!existsSync(this.file)) return { ...DEFAULT_CFG }
    try {
      const raw = JSON.parse(readFileSync(this.file, 'utf8')) as Partial<StoredVoiceConfig>
      return {
        ...(typeof raw.groqApiKey === 'string' && raw.groqApiKey.trim() ? { groqApiKey: raw.groqApiKey.trim() } : {}),
        groqModel: raw.groqModel === 'llama-3.3-70b-versatile' ? 'llama-3.3-70b-versatile' : 'llama-3.1-8b-instant',
        language: raw.language === 'en' || raw.language === 'hi' ? raw.language : 'auto',
        autoSpeak: raw.autoSpeak !== false
      }
    } catch { return { ...DEFAULT_CFG } }
  }

  getView(): XomniVoiceConfigView {
    const r = this.readRaw()
    return { groqConfigured: Boolean(r.groqApiKey), groqKeyMask: maskKey(r.groqApiKey), groqModel: r.groqModel, language: r.language, autoSpeak: r.autoSpeak }
  }

  save(patch: XomniVoiceConfigSave): XomniVoiceConfigView {
    const cur = this.readRaw()
    const next: StoredVoiceConfig = {
      groqModel: patch.groqModel === 'llama-3.3-70b-versatile' ? 'llama-3.3-70b-versatile' : patch.groqModel === 'llama-3.1-8b-instant' ? 'llama-3.1-8b-instant' : cur.groqModel,
      language: patch.language === 'en' || patch.language === 'hi' || patch.language === 'auto' ? patch.language : cur.language,
      autoSpeak: typeof patch.autoSpeak === 'boolean' ? patch.autoSpeak : cur.autoSpeak,
      ...(patch.groqApiKey !== undefined ? (patch.groqApiKey.trim() ? { groqApiKey: patch.groqApiKey.trim().slice(0, 512) } : {}) : cur.groqApiKey ? { groqApiKey: cur.groqApiKey } : {})
    }
    mkdirSync(dirname(this.file), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.file, JSON.stringify(next, null, 2), { mode: 0o600 })
    return this.getView()
  }
}
