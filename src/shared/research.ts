import type { AnswerMode } from './answer-modes'

/** One dated entry of a Timeline answer. `eventAt` is when it happened (null when no date is known); `sourceDate` is the date the source gives; `fetchedAt` is when we read it. All epoch ms. */
export interface TimelineEntry { dateLabel: string; eventAt: number | null; event: string; source: string; url: string; sourceDate: number | null; fetchedAt: number }

/** One step of a research job: what ran (never the values of its arguments), when, and how it went. */
export interface ResearchStep { n: number; action: string; argKeys: string[]; startedAt: number; endedAt: number; ok: boolean; note: string; bytes?: number }

export type ResearchState = 'queued' | 'running' | 'done' | 'partial' | 'cancelled' | 'interrupted' | 'failed'

export interface ResearchJob {
  id: string; question: string; mode: AnswerMode; budgetSec: number; state: ResearchState
  startedAt: number; endedAt?: number; steps: ResearchStep[]
  answer?: string; timeline?: TimelineEntry[]; partialReason?: string
}
