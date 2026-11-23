import React from 'react'
import { SMART_ROWS, PAGE_KEY } from './smart-pages'

/** The rows of a Smart AI card in the card sidebar, grouped like the old profile Home. Pages and Xomni hide the native page; a live tab shows it. */
export function SmartAiRows({ projectId, selected, active, onSelect }: { projectId: string; selected: boolean; active: string | null | undefined; onSelect: (projectId: string, tab: string) => void }): React.JSX.Element {
  const groups = [...new Set(SMART_ROWS.map((r) => r.group))]
  const keyOf = (r: (typeof SMART_ROWS)[number]): string => (r.kind === 'xomni' ? 'xomni' : r.kind === 'tab' ? `c:preset:${r.id}` : r.id === 'dashboard' ? 'dashboard' : `${PAGE_KEY}${r.id}`)
  return (
    <div data-testid="smart-ai-rows">
      {groups.map((g) => (
        <div key={g} style={{ display: 'grid', gap: 1, marginTop: 4 }}>
          <small style={{ color: '#8b8fa8', letterSpacing: '.14em', textTransform: 'uppercase', padding: '4px 8px 2px', fontSize: 10 }}>{g}</small>
          {SMART_ROWS.filter((r) => r.group === g).map((r) => {
            const key = keyOf(r); const on = selected && (key === 'dashboard' ? (!active || active === 'dashboard') : key === 'xomni' ? (active === 'xomni' || active === 'ai') : active === key)
            return (
              <button key={r.id} type="button" data-testid={`smart-row-${r.id}`} className={`basic-project-tab-btn${on ? ' is-active' : ''}`} onClick={() => onSelect(projectId, key)}>
                <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{r.icon}</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
