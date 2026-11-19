import React from 'react'
import { tri } from '../../../../shared/scraping'
import type { ScrapingView } from '../../../../shared/contracts/collections'
import type { TreeNode } from './tree-model'
import { TriSwitch } from './TriSwitch'

/** The domains of one group: a three-state switch each (all, some, none of its websites), the switch on top does the whole group. */
export function GroupDomains({ node, group, view, busy, extra, onOpen, onToggle }: { node: TreeNode; group: number; view: ScrapingView | null; busy: boolean; extra?: (domain: number) => React.ReactNode; onOpen: (name: string) => void; onToggle: (key: string, on: boolean) => void }): React.JSX.Element {
  const all = view?.groups[group]
  return (
    <div data-testid="group-domains">
      <h6 className="powers-inside">Domains <span className="powers-count">{all ? `${all.on} of ${all.total} websites on` : (node.c ?? []).length}</span></h6>
      <div className="powers-toolbar">
        <TriSwitch state={tri(all)} label="All websites of this group" disabled={busy} onChange={(on) => onToggle(`g:${String(group).padStart(2, '0')}`, on)} />
        <span className="powers-hint">Every website of every domain here</span>
      </div>
      <ul className="powers-list">
        {(node.c ?? []).map((c) => {
          const n = Number(c.pw?.slice(7))
          const count = view?.domains[n]
          return (
            <li key={c.n} className="powers-row" data-testid={`domain-${n}`}>
              <span className="powers-icon" aria-hidden>🌐</span>
              <span className="powers-name"><button type="button" className="powers-open" onClick={() => onOpen(c.n)}><b>{c.n.replace(/^\d+-/, '').replace(/-/g, ' ')}</b> ▸</button>{c.p ? <small className="powers-reason">{c.p}</small> : null}{extra?.(n)}</span>
              <span className="powers-count">{count ? `${count.on} of ${count.total}` : ''}</span>
              <TriSwitch state={tri(count)} label={`${c.n} websites`} disabled={busy} onChange={(on) => onToggle(`d:${String(n).padStart(3, '0')}`, on)} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
