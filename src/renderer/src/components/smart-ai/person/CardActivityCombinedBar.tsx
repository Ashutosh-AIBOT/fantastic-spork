import React from 'react'
import type { ActivityKind, CardActivitySummary } from '../../../../../shared/card-activity'
import type { CardLevelId } from '../../../../../shared/card-levels'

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
    <div data-testid="activity-combined-controls" className="s-d7263132">
      <div className="s-2ecae081">
        {LEVELS.map((lv) => (
          <button key={lv} type="button" data-testid={`level-${lv}`} onClick={() => onToggleLevel(lv)} className={['u-ghost', (levels.includes(lv) ? 'u-bdc-info' : '')].filter(Boolean).join(' ')} style={{ padding: '2px 7px', fontSize: 11 }}>{lv}</button>
        ))}
      </div>
      <div className="s-5f35d868">
        <label className="s-957b2af2">From <input aria-label="From date" type="date" value={from} onChange={(e) => onFrom(e.target.value)} className="u-input s-a529c48b" /></label>
        <label className="s-957b2af2">To <input aria-label="To date" type="date" value={to} onChange={(e) => onTo(e.target.value)} className="u-input s-a529c48b" /></label>
        <button type="button" data-testid="export-jsonl-btn" onClick={() => onExport('jsonl')} className="u-ghost s-0c035041">Export JSONL</button>
        <button type="button" data-testid="export-csv-btn" onClick={() => onExport('csv')} className="u-ghost s-0c035041">Export CSV</button>
      </div>
      <div data-testid="combined-card-picks" className="s-454c221e">
        {cards.map((c) => (
          <label key={c.cardId} className="s-e2e6e6dc">
            <input type="checkbox" checked={selectedCards.includes(c.cardId)} onChange={() => onToggleCard(c.cardId)} />
            <span>{c.cardId}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
