import React from 'react'
import type { CategoryCatalogItem, MalwareFinding } from '../../../../../shared/laptop'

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
      <section data-testid={`category-subpage-${selected.id}`} className="u-card s-ef57bf5f">
        <div className="s-55c0ab4c">
          <button type="button" className="u-ghost" onClick={() => onSelect(null)}>← All 20 Categories</button>
          <div className="s-b9b7b537">
            <button type="button" className="u-primary" data-testid={`scan-category-${selected.id}`} onClick={() => onScanCategory(selected.id)}>
              Scan this category (L2)
            </button>
            <button type="button" className="u-ghost" disabled={!hasActionable || !onAskAi} data-testid={`ask-ai-category-${selected.id}`} onClick={() => onAskAi?.(selected.id)}>
              Ask AI about this category
            </button>
          </div>
        </div>
        <h2 className="s-2a0ca835">{selected.num}. {selected.title}</h2>
        <div className="u-muted s-a5418807">Level: {selected.threatLevel} · Tools: {selected.tools.map((t) => `${t.name} (${t.installed ? 'installed' : 'missing'})`).join(', ')}</div>
        <ul className="s-d0e39840">
          {selected.threatTypes.map((tt) => <li key={tt}>{tt}</li>)}
        </ul>
        <div data-testid="category-findings-table">
          {catFindings.length === 0 ? <p className="u-muted">No findings in this category.</p> : catFindings.map((f) => (
            <div key={f.id} className="u-bb s-f47e0704">
              <strong>[{f.level}]</strong> {f.summary} {f.path ? <code className="u-muted">{f.path}</code> : null}
            </div>
          ))}
        </div>
      </section>
    )
  }

  return (
    <div data-testid="threat-categories-grid" className="s-6bb76e8e">
      {categories.map((c) => {
        const installedCount = c.tools.filter((t) => t.installed).length
        const openCount = findings.filter((f) => f.categoryId === c.id).length
        return (
          <button
            key={c.id}
            type="button"
            data-testid={`category-tile-${c.id}`}
            onClick={() => onSelect(c.id)}
            className="u-card s-cc96fdd1"
          >
            <div className="s-d69bb3ff">
              <strong>{c.num}. {c.title}</strong>
              <span className="u-muted s-11fcdc57">{c.threatLevel}</span>
            </div>
            <div className="u-muted s-11fcdc57">
              {installedCount === 0 ? `Not covered — install ${c.tools[0]?.name ?? 'scanner'}` : `${installedCount}/${c.tools.length} tools installed`}
            </div>
            <div className="u-muted s-11fcdc57">
              Open: {openCount} · Last scan: {lastScannedAt ? new Date(lastScannedAt).toLocaleDateString() : 'Never'}
            </div>
          </button>
        )
      })}
    </div>
  )
}
