import React from 'react'
import type { CategoryCatalogItem, MalwareFinding } from '../../../../../shared/laptop'
import { card, ghost, muted, primary } from './ui'

export interface ThreatCategoriesGridProps {
  categories: readonly CategoryCatalogItem[]
  findings: readonly MalwareFinding[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onScanCategory: (id: string) => void
  onAskAi?: (id: string) => void
  lastScannedAt?: number | null
}

export function ThreatCategoriesGrid({
  categories,
  findings,
  selectedId,
  onSelect,
  onScanCategory,
  onAskAi,
  lastScannedAt
}: ThreatCategoriesGridProps): React.JSX.Element {
  const selected = selectedId ? categories.find((c) => c.id === selectedId) ?? null : null

  if (selected) {
    const catFindings = findings.filter((f) => f.categoryId === selected.id)
    const hasActionable = catFindings.some((f) => f.level === 'HIGH' || f.level === 'CRITICAL' || f.level === 'CHECK')
    return (
      <section data-testid={`category-subpage-${selected.id}`} style={{ ...card, display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" style={ghost} onClick={() => onSelect(null)}>← All 20 Categories</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" style={primary} data-testid={`scan-category-${selected.id}`} onClick={() => onScanCategory(selected.id)}>
              Scan this category (L2)
            </button>
            <button type="button" style={ghost} disabled={!hasActionable || !onAskAi} data-testid={`ask-ai-category-${selected.id}`} onClick={() => onAskAi?.(selected.id)}>
              Ask AI about this category
            </button>
          </div>
        </div>
        <h2 style={{ margin: 0 }}>{selected.num}. {selected.title}</h2>
        <div style={{ color: muted, fontSize: 13 }}>Level: {selected.threatLevel} · Tools: {selected.tools.map((t) => `${t.name} (${t.installed ? 'installed' : 'missing'})`).join(', ')}</div>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {selected.threatTypes.map((tt) => <li key={tt}>{tt}</li>)}
        </ul>
        <div data-testid="category-findings-table">
          {catFindings.length === 0 ? <p style={{ color: muted }}>No findings in this category.</p> : catFindings.map((f) => (
            <div key={f.id} style={{ padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <strong>[{f.level}]</strong> {f.summary} {f.path ? <code style={{ color: muted }}>{f.path}</code> : null}
            </div>
          ))}
        </div>
      </section>
    )
  }

  return (
    <div data-testid="threat-categories-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
      {categories.map((c) => {
        const installedCount = c.tools.filter((t) => t.installed).length
        const openCount = findings.filter((f) => f.categoryId === c.id).length
        return (
          <button
            key={c.id}
            type="button"
            data-testid={`category-tile-${c.id}`}
            onClick={() => onSelect(c.id)}
            style={{ ...card, textAlign: 'left', display: 'grid', gap: 6, cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>{c.num}. {c.title}</strong>
              <span style={{ color: muted, fontSize: 12 }}>{c.threatLevel}</span>
            </div>
            <div style={{ fontSize: 12, color: muted }}>
              {installedCount === 0 ? `Not covered — install ${c.tools[0]?.name ?? 'scanner'}` : `${installedCount}/${c.tools.length} tools installed`}
            </div>
            <div style={{ fontSize: 12, color: muted }}>
              Open: {openCount} · Last scan: {lastScannedAt ? new Date(lastScannedAt).toLocaleDateString() : 'Never'}
            </div>
          </button>
        )
      })}
    </div>
  )
}
