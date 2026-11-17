// Labels and small formatters for the card dashboard.
import type { DashboardAttentionItem, InsightMood, InsightStatus } from '../../../../../shared/dashboard-contract'

export const STATUS_LABEL: Record<InsightStatus, string> = {
  'on-track': 'On track',
  'at-risk': 'At risk',
  blocked: 'Blocked',
  'waiting-on-client': 'Waiting on client'
}
export const STATUS_TONE: Record<InsightStatus, string> = {
  'on-track': 'good',
  'at-risk': 'warn',
  blocked: 'danger',
  'waiting-on-client': 'warn'
}
export const MOOD_LABEL: Record<InsightMood, string> = {
  good: 'Good',
  neutral: 'Neutral',
  tense: 'Tense'
}
export const MOOD_TONE: Record<InsightMood, string> = {
  good: 'good',
  neutral: 'neutral',
  tense: 'danger'
}
export const KIND_LABEL: Record<DashboardAttentionItem['kind'], string> = {
  'needs-reply': 'Reply',
  question: 'Question',
  blocker: 'Blocker',
  risk: 'Risk',
  requirement: 'Requirement',
  decision: 'Decision',
  commitment: 'Commitment',
  file: 'File',
  status: 'Status'
}

export function age(iso: string | null | undefined): string {
  if (!iso) return '—'
  const ms = new Date(iso).getTime()
  if (!Number.isFinite(ms)) return '—'
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000))
  if (diffSec < 15) return 'just now'
  if (diffSec < 60) return `${diffSec}s ago`
  const mins = Math.round(diffSec / 60)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

/** Short age for the waiting sub-line: "16d", "4h", "12m". */
export function compactAge(iso: string | null | undefined): string {
  if (!iso) return ''
  const ms = new Date(iso).getTime()
  if (!Number.isFinite(ms)) return ''
  const mins = Math.max(0, Math.round((Date.now() - ms) / 60_000))
  if (mins < 60) return `${mins}m`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.round(hours / 24)}d`
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

/** Sort timestamp; missing or invalid dates sink to the bottom. */
export function isoMs(iso: string | null | undefined): number {
  if (!iso) return 0
  const ms = new Date(iso).getTime()
  return Number.isFinite(ms) ? ms : 0
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

export const COURT_LABEL = {
  you: 'Ball in your court',
  client: 'Ball in client’s court'
} as const
export const COURT_RULE = {
  you: 'Rule: the client sent the newest message in the last 14 days.',
  client: 'Rule: our team replied after the client’s newest message.'
} as const

export function duration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return '—'
  if (seconds < 60) return `${Math.round(seconds)}s`
  const mins = Math.round(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  const rest = mins % 60
  if (hours < 24) return rest ? `${hours}h ${rest}m` : `${hours}h`
  const days = Math.floor(hours / 24)
  return `${days}d ${hours % 24}h`
}

export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/** 400ms count-up; instantly final under prefers-reduced-motion. */
