/** Isolated Xomni Voice types & IPC contracts (Groq STT/LLM with Local Whisper + NVIDIA NIM fallback + Edge/Piper TTS). */
export type VoiceLlmModel = 'llama-3.1-8b-instant' | 'llama-3.3-70b-versatile'
export type VoiceLang = 'auto' | 'en' | 'hi'

export interface XomniVoiceConfigView {
  groqConfigured: boolean
  groqKeyMask: string | null
  groqModel: VoiceLlmModel
  language: VoiceLang
  autoSpeak: boolean
}

export interface XomniVoiceConfigSave {
  groqApiKey?: string
  groqModel?: VoiceLlmModel
  language?: VoiceLang
  autoSpeak?: boolean
}

export interface XomniVoiceTurnReq {
  audioBase64: string
  mimeType: string
  cardId?: string
  cardLabel?: string
  history?: Array<{ role: 'user' | 'assistant'; content: string }>
}

export interface XomniVoiceTurnRes {
  transcript: string
  language: string
  reply: string
  llmProvider: 'groq' | 'nvidia-nim'
  sttProvider: 'groq' | 'local-whisper'
  ttsProvider: 'edge-tts' | 'piper' | 'none'
  audioBase64?: string
  audioMime?: string
}

export const XomniVoiceChannels = {
  ConfigGet: 'xomni-voice:config-get',
  ConfigSave: 'xomni-voice:config-save',
  Turn: 'xomni-voice:turn'
} as const
