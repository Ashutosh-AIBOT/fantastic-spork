import React from 'react'
import type { ActivityKind, CardActivitySummary } from '../../../../../shared/card-activity'
import type { CardLevelId } from '../../../../../shared/card-levels'
import { ghost, input } from './ui'

const LEVELS: ReadonlyArray<CardLevelId | 'app'> = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'app']

interface Props {
  cards: CardActivitySummary[]
  selectedCards: string[]
  levels: Array<CardLevelId | 'app'>
  from: string
  to: string
  onToggleCard: (id: string) => void
  onToggleLevel: (lv: CardLevelId | 'app') => void
  onFrom: (v: string) => void
  onTo: (v: string) => void
  onExport: (fmt: 'jsonl' | 'csv') => void
}

export const ALL_ACTIVITY_KINDS: ReadonlyArray<[ActivityKind, string]> = [
  ['click', 'Clicks'], ['dblclick', 'Double-clicks'], ['contextmenu', 'Right-clicks'],
  ['dwell', 'Cursor stops'], ['key', 'Keys'], ['edit', 'Edits'],
  ['open', 'Opened'], ['close', 'Left'], ['agent', 'Agent'], ['log', 'Log'], ['error', 'Errors']
]

export function CardActivityCombinedBar({ cards, selectedCards, levels, from, to, onToggleCard, onToggleLevel, onFrom, onTo, onExport }: Props): React.JSX.Element {
  return (
    <div data-testid="activity-combined-controls" style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
        {LEVELS.map((lv) => (
          <button key={lv} type="button" data-testid={`level-${lv}`} onClick={() => onToggleLevel(lv)} style={{ ...ghost, padding: '2px 7px', fontSize: 11, borderColor: levels.includes(lv) ? 'color-mix(in srgb, var(--info) 70%, transparent)' : undefined }}>{lv}</button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ fontSize: 11.5 }}>From <input aria-label="From date" type="date" value={from} onChange={(e) => onFrom(e.target.value)} style={{ ...input, width: 'auto', padding: '3px 6px', fontSize: 11.5 }} /></label>
        <label style={{ fontSize: 11.5 }}>To <input aria-label="To date" type="date" value={to} onChange={(e) => onTo(e.target.value)} style={{ ...input, width: 'auto', padding: '3px 6px', fontSize: 11.5 }} /></label>
        <button type="button" data-testid="export-jsonl-btn" onClick={() => onExport('jsonl')} style={{ ...ghost, padding: '3px 9px', fontSize: 11.5 }}>Export JSONL</button>
        <button type="button" data-testid="export-csv-btn" onClick={() => onExport('csv')} style={{ ...ghost, padding: '3px 9px', fontSize: 11.5 }}>Export CSV</button>
      </div>
      <div data-testid="combined-card-picks" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {cards.map((c) => (
          <label key={c.cardId} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, cursor: 'pointer' }}>
            <input type="checkbox" checked={selectedCards.includes(c.cardId)} onChange={() => onToggleCard(c.cardId)} />
            <span>{c.cardId}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
