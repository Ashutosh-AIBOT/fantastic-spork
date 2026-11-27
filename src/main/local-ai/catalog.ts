/**
 * What the local model needs (plan v4 §T): one pinned llama.cpp CPU build and small quantised models. Every file is
 * pinned to an exact URL and SHA-256; a file that doesn't match is deleted and nothing is installed.
 * Pinned 2026-11-27 from public metadata (GitHub release asset digest; Hugging Face LFS sha256).
 */

export interface RuntimeArtifact {
  tag: string
  url: string
  sha256: string
  size: number
  /** Folder inside the archive, and the server binary in it. */
  dir: string
  bin: string
}

export interface ModelArtifact {
  id: LocalModelId
  label: string
  file: string
  url: string
  sha256: string
  size: number
  /** RAM in use while answering (model + 4k context), MB. */
  ramMb: number
  licence: string
  can: string
}

export type LocalModelId = 'tiny' | 'small'

/** llama.cpp b12292 (published 2026-11-11), Linux x64 CPU build. MIT licence. */
export const RUNTIME: RuntimeArtifact = {
  tag: 'b12292',
  url: 'https://github.com/ggml-org/llama.cpp/releases/download/b12292/llama-b12292-bin-ubuntu-x64.tar.gz',
  sha256: 'ffaf53f17a4601493e6ffb5869c9f0c7d400bb7e124fe0096eee3b65a5862568',
  size: 23_283_641,
  dir: 'llama-b12292',
  bin: 'llama-server'
}

const HF = (repo: string, rev: string, file: string): string => `https://huggingface.co/${repo}/resolve/${rev}/${file}`

export const MODELS: Readonly<Record<LocalModelId, ModelArtifact>> = {
  tiny: {
    id: 'tiny',
    label: 'Qwen2.5 0.5B (Tiny)',
    file: 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
    url: HF('Qwen/Qwen2.5-0.5B-Instruct-GGUF', '9217f5db79a29953eb74d5343926648285ec7e67', 'qwen2.5-0.5b-instruct-q4_k_m.gguf'),
    sha256: '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db',
    size: 491_400_032,
    ramMb: 750,
    licence: 'Apache-2.0',
    can: 'short answers and summaries from the evidence it is given; weak at long reasoning'
  },
  small: {
    id: 'small',
    label: 'Qwen2.5 1.5B (Small)',
    file: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
    url: HF('Qwen/Qwen2.5-1.5B-Instruct-GGUF', '91cad51170dc346986eccefdc2dd33a9da36ead9', 'qwen2.5-1.5b-instruct-q4_k_m.gguf'),
    sha256: '6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e',
    size: 1_117_320_736,
    ramMb: 1500,
    licence: 'Apache-2.0',
    can: 'better answers and summaries; needs about 2.5 GB of free memory'
  }
}

/** Free memory needed on top of the model before it may start. */
export const RAM_HEADROOM_MB = 400
/** "Small" is offered only when this much memory is free. */
export const SMALL_NEEDS_FREE_MB = 2500
/** Stopped after this long without a request. */
export const IDLE_STOP_MS = 5 * 60_000
/** Half the laptop's 8 threads; context 4k; replies ≤ 512 tokens by default. */
export const THREADS = 4
export const CONTEXT_TOKENS = 4096
export const DEFAULT_MAX_TOKENS = 512
