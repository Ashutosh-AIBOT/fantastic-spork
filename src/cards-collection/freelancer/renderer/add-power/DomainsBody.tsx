import React, { useMemo, useState } from 'react'
import type { PowerRow as Row } from '../../../../shared/contracts/collections'
import { PowerRow } from './PowerRow'

/** The 100 domains, arranged by their own group, with a search box. Each has a switch. */
export function DomainsBody({ rows, saving, onToggle }: { rows: readonly Row[]; saving: string | null; onToggle: (id: string, on: boolean) => void }): React.JSX.Element {
  const [q, setQ] = useState('')
  const groups = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const out = new Map<string, Row[]>()
    for (const r of rows) if (words.every((w) => `${r.name} ${r.section ?? ''}`.toLowerCase().includes(w))) out.set(r.section ?? 'Other', [...(out.get(r.section ?? 'Other') ?? []), r])
    return [...out.entries()]
  }, [rows, q])
  const on = rows.filter((r) => r.state !== 'not-added').length
  return (
    <div data-testid="domains-body">
      <div className="powers-toolbar"><input aria-label="Search domains" placeholder="Search the 100 domains" value={q} onChange={(e) => setQ(e.target.value)} /><span className="powers-count">{on} of {rows.length} on</span></div>
      {groups.length === 0 ? <p className="powers-empty">No domain matches.</p> : null}
      {groups.map(([name, list]) => (
        <section key={name} className="powers-subsection"><h6>{name} <span className="powers-count">{list.length}</span></h6>
          <ul className="powers-list">{list.map((r) => <PowerRow key={r.id} row={r} saving={saving === r.id} meta={`${r.count ?? 0} public sources`} onToggle={(v) => onToggle(r.id, v)} />)}</ul>
        </section>
      ))}
    </div>
  )
}
