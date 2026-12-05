/** Isolated Xomni Voice types & IPC contracts (Local Whisper STT + Groq text-gen LLM with NVIDIA NIM fallback + Edge/Kokoro/Piper TTS). */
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
  turnId?: string
  cardId?: string
  cardLabel?: string
  aiName?: string
  voice?: string
  history?: Array<{ role: 'user' | 'assistant'; content: string }>
  mode?: 'normal' | 'goals' | 'system'
}

export interface XomniVoiceTurnRes {
  transcript: string
  language: string
  reply: string
  llmProvider: 'groq' | 'nvidia-nim'
  sttProvider: 'groq' | 'local-whisper'
  ttsProvider: 'edge-tts' | 'kokoro' | 'piper' | 'none'
  audioBase64?: string
  audioMime?: string
}

export type XomniVoiceStreamEvent =
  | { turnId: string; type: 'stt'; transcript: string; language: string; sttProvider: 'groq' | 'local-whisper' }
  | { turnId: string; type: 'delta'; text: string }
  | { turnId: string; type: 'audio'; seq: number; text: string; audioBase64: string; audioMime: string; ttsProvider: 'edge-tts' | 'kokoro' | 'piper' | 'none' }
  | { turnId: string; type: 'done'; result: XomniVoiceTurnRes }
  | { turnId: string; type: 'error'; error: string }
  | { turnId: string; type: 'device'; device: { id: string; kind: string; label: string } }

export interface XomniVoiceGreetReq {
  cardId?: string
  cardLabel?: string
  level?: string
  voice?: string
}

export interface XomniVoiceGreetRes {
  text: string
  audioBase64?: string
  audioMime?: string
}

export const XomniVoiceChannels = {
  ConfigGet: 'xomni-voice:config-get',
  ConfigSave: 'xomni-voice:config-save',
  Turn: 'xomni-voice:turn',
  TurnStream: 'xomni-voice:turn-stream',
  TurnAbort: 'xomni-voice:turn-abort',
  TurnCheck: 'xomni-voice:turn-check',
  StreamEvent: 'xomni-voice:stream-event',
  Greet: 'xomni-voice:greet',
  AudioOutputs: 'xomni-voice:audio-outputs',
  AudioSetOutput: 'xomni-voice:audio-set-output',
  ModelsStatus: 'xomni-voice:models-status',
  ModelsDownload: 'xomni-voice:models-download',
  DownloadProgress: 'xomni-voice:download-progress'
} as const
