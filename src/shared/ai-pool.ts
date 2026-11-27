/** Shared (renderer-safe) shapes of the NVIDIA key pool and the AI mode (plan v4 §S). No key values here, ever. */

export type AiPriority = 'interactive' | 'background'
export type AiPoolKeyState = 'ready' | 'cooling' | 'error' | 'drained' | 'invalid'
export type AiMode = 'cloud' | 'hybrid' | 'local'
export const AI_MODES: ReadonlyArray<{ id: AiMode; label: string; hint: string }> = [
  { id: 'cloud', label: 'Cloud', hint: 'NVIDIA keys only' },
  { id: 'hybrid', label: 'Hybrid', hint: 'NVIDIA first, the local model when no key is ready' },
  { id: 'local', label: 'Local', hint: 'only the model on this laptop' }
]

export interface AiPoolKeyStats {
  id: string
  label: string
  /** `…abcd` — never more of the key. */
  fingerprint: string
  rpm: number
  state: AiPoolKeyState
  /** When a cooling / drained key is tried again (epoch ms). */
  until: number | null
  budgetLeft: number
  inFlight: number
  usedToday: number
  lastError: string | null
}

export interface AiPoolStats {
  keys: AiPoolKeyStats[]
  capacityRpm: number
  ready: number
  cooling: number
  drained: number
  invalid: number
  backgroundShare: number
  /** Background requests used today and the daily cap (null: no cap). */
  backgroundToday: number
  backgroundDailyCap: number | null
}

/** One key as the settings list shows it. `source: 'global'` is the key saved in the AI settings (always key 1). */
export interface AiPoolKeyView {
  id: string
  label: string
  fingerprint: string
  rpm: number
  maxConcurrent: number
  enabled: boolean
  source: 'global' | 'pool'
}

export interface AiPoolView { keys: AiPoolKeyView[]; stats: AiPoolStats; mode: AiMode; warnedMultiAccount: boolean; /** The installed local model's name, or null. */ local: string | null; /** Who answered your last AI request, how fast. */ lastAnswer: { by: string; ms: number; at: number } | null }

export type AiPoolResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** Settings → AI → Local model (plan v4 §T). */
export type LocalModelId = 'tiny' | 'small'
export interface LocalModelOption { id: LocalModelId; label: string; sizeMb: number; ramMb: number; licence: string; can: string; installed: boolean; fits: boolean }
export interface LocalAiView {
  state: 'not-installed' | 'stopped' | 'starting' | 'running'
  chosen: LocalModelId
  models: LocalModelOption[]
  runtimeInstalled: boolean
  diskMb: number
  freeMemMb: number
  installing: { what: string; done: number; total: number } | null
  pid: number | null
  lastUsedAt: number | null
  lastError: string | null
  allowOnBattery: boolean
  folder: string
}

/** The Desktop work folder (plan v4 §V). */
export interface WorkFolderView { root: string; exists: boolean; dirs: Array<{ dir: string; about: string; exists: boolean }> }
