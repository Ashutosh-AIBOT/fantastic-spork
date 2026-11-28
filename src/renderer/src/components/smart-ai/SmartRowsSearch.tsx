import React from 'react'
import { matchesQuery } from '../../lib/cards/sidebar-memory'
import { COMPUTER_GROUPS } from './computer-rows'

export interface SearchHit { id: string; icon: string; title: string; where: string; pick: () => void }

/** P17 search inside Profile Home: one list of matching rows from every section (pages, agents, laptop, profile cards). */
export function SmartRowsSearch({ hits, query }: { hits: readonly SearchHit[]; query: string }): React.JSX.Element {
  const found = hits.filter((h) => matchesQuery(`${h.title} ${h.where}`, query))
  if (found.length === 0) return <span style={{ fontSize: 12, color: 'var(--text-muted)', padding: '2px 4px' }}>Nothing in this card matches.</span>
  return (
    <div data-testid="smart-search-results" style={{ display: 'grid', gap: 2 }}>
      {found.map((h) => (
        <button key={h.id} type="button" data-testid={`smart-search-${h.id}`} className="basic-project-tab-btn" onClick={h.pick}>
          <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{h.icon}</span>
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.title}</span>
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{h.where}</span>
        </button>
      ))}
    </div>
  )
}

/** The laptop rows as search hits (Profile Home only); a web-tab row shows its page, the others hide it. */
export function computerHits(projectId: string, onSelect: (projectId: string, key: string) => void): SearchHit[] {
  return COMPUTER_GROUPS.flatMap((g) => g.items.map((i) => ({
    id: i.id, icon: i.icon, title: i.title, where: g.label.replace(/^\S+\s/, ''),
    pick: () => { void window.api?.profiles?.setEmbedVisible?.(Boolean(i.embed)); onSelect(projectId, i.key) }
  })))
}
