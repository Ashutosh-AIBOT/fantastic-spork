import { renderClipVideo, type ClipScene } from '../content-creation/video-render'
import type { CostGuard } from './cost-guard'

export interface TtsSynthesisResult {
  engine: 'elevenlabs_free' | 'local_piper' | 'text_only'
  charsUsed: number
  note: string
}

/** Shared MediaToolkit for Content, YouTube, Podcast, Social & Courses under free-first CostGuard limits. */
export class MediaToolkit {
  constructor(private readonly costGuard: CostGuard) {}

  async renderClip(opts: {
    outDir: string
    slug: string
    format?: 'short' | 'landscape'
    scenes: readonly ClipScene[]
    signal?: AbortSignal
  }): Promise<{ path: string; durationSec: number; format: 'short' | 'landscape' }> {
    return renderClipVideo(opts)
  }

  planVoiceover(cardId: string, text: string, opts?: { elevenLabsConfigured?: boolean; now?: number }): TtsSynthesisResult {
    const chars = text.trim().length
    if (!opts?.elevenLabsConfigured) {
      return { engine: 'local_piper', charsUsed: 0, note: 'Using Tier 0 local TTS ($0).' }
    }
    const check = this.costGuard.checkBeforeSpend(cardId, 'elevenlabs', chars, 'daily', opts.now)
    if (!check.allowed) {
      return { engine: 'local_piper', charsUsed: 0, note: `${check.reason ?? 'Quota reached'} Fell back to Tier 0 local TTS.` }
    }
    this.costGuard.recordUsage(cardId, 'elevenlabs', chars, 'daily', opts.now)
    return {
      engine: 'elevenlabs_free',
      charsUsed: chars,
      note: check.warn80 ? `ElevenLabs free quota >=80% used (${check.remaining} chars left).` : `ElevenLabs free quota used (${chars} chars).`
    }
  }
}
