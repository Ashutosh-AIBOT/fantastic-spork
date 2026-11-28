import React, { useCallback, useEffect, useState } from 'react'
import type { ToolboxView, ToolKey } from '../../../../shared/toolbox'

const PAGES: Array<{ tab: string; icon: string; title: string }> = [{ tab: 'card-toolbox-apis', icon: '🔌', title: 'Free APIs page' }, { tab: 'card-toolbox-mcp', icon: '🧩', title: 'MCP servers page' }, { tab: 'card-toolbox-connectors', icon: '🐙', title: 'Connectors page' }]
const ROWS: Array<{ key: ToolKey; icon: string; title: string; hint: (v: ToolboxView) => string }> = [
  { key: 'findApi', icon: '🔌', title: 'Free APIs', hint: (v) => `${v.apis.toLocaleString('en-US')} public APIs to find` },
  { key: 'findMcp', icon: '🧩', title: 'MCP servers', hint: (v) => `${v.mcps.toLocaleString('en-US')} servers to find (never installed)` },
  { key: 'connector', icon: '🐙', title: 'GitHub connector', hint: () => 'read-only; writes need your approval' },
  { key: 'web', icon: '🌐', title: 'Web search', hint: () => 'needs your own Brave or Tavily key; private names are removed' },
  { key: 'agents', icon: '🪽', title: 'Ask Hermes', hint: () => 'Xomni may ask Hermes one read-only question (ACP)' },
  { key: 'deep', icon: '🔬', title: 'Deep research', hint: () => 'Deep and Timeline answers (cloud AI)' }
]
const openKey = (id: string): string => `cosmic:toolbox-open:${id}`

/** The "Toolbox" dropdown of a card sidebar: every tool Xomni of this card may use, each with its own on/off switch. */
export function ToolboxDropdown({ cardKey, onOpen, active }: { cardKey: string; onOpen?: (tab: string) => void; active?: string | null }): React.JSX.Element {
  const [view, setView] = useState<ToolboxView | null>(null)
  const [open, setOpen] = useState<boolean>(() => { try { return localStorage.getItem(openKey(cardKey)) === '1' } catch { return false } })
  const load = useCallback(() => { void window.api?.collections?.toolboxView?.(cardKey).then((r) => { if (r?.ok) setView(r.value) }).catch(() => undefined) }, [cardKey])
  useEffect(load, [load])
  const toggleOpen = (): void => { setOpen((o) => { try { localStorage.setItem(openKey(cardKey), o ? '0' : '1') } catch { /* not saved */ } return !o }) }
  const [busy, setBusy] = useState(false); const [note, setNote] = useState('')
  const refresh = (): void => { setBusy(true); setNote(''); void window.api.collections.toolboxRefresh().then((r) => { setNote(r.ok ? (r.value.errors.length ? r.value.errors.join(' · ') : 'Lists updated.') : r.error); load() }).finally(() => setBusy(false)) }
  const flip = (key: ToolKey, on: boolean): void => { void window.api.collections.toolboxSet({ cardKey, key, on }).then((r) => { if (r.ok) setView(r.value) }) }
  const onCount = view ? ROWS.filter((r) => view.tools.find((t) => t.key === r.key)?.on).length : 0
  return (
    <div data-testid="toolbox-dropdown" className="toolbox-footer">
      <button type="button" data-testid="toolbox-toggle" aria-expanded={open} onClick={toggleOpen} className="side-group toolbox-footer-toggle">
        <span>🧰 Toolbox{view ? ` · ${onCount}/${ROWS.length} on` : ''}</span><span aria-hidden className="side-chevron">{open ? '▾' : '▸'}</span>
      </button>
      {open && view ? (
        <div className="toolbox-list">
          {!view.enabled ? <div data-testid="toolbox-master-off" className="toolbox-warn">The whole Toolbox is switched off in Settings → Agent Toolbox.</div> : null}
          {ROWS.map((r) => {
            const t = view.tools.find((x) => x.key === r.key); const on = Boolean(t?.on)
            return (
              <div key={r.key} data-testid={`toolbox-row-${r.key}`} className={`toolbox-row${on ? ' is-on' : ''}`}>
                <span aria-hidden className="toolbox-row-icon">{r.icon}</span>
                <span className="toolbox-row-text">
                  <span className="toolbox-row-title">{r.title}</span>
                  <span className="toolbox-row-hint">{r.hint(view)}</span>
                </span>
                <button type="button" role="switch" aria-checked={on} aria-label={`${r.title} ${on ? 'on' : 'off'}`} data-testid={`toolbox-switch-${r.key}`} disabled={!view.enabled} onClick={() => flip(r.key, !on)}
                  className={`toolbox-switch${on ? ' is-on' : ''}`}>
                  <span className="toolbox-switch-knob" />
                </button>
              </div>
            )
          })}
          {onOpen ? PAGES.map((p) => (
            <button key={p.tab} type="button" data-testid={`toolbox-page-${p.tab}`} aria-current={active === p.tab ? 'page' : undefined} className={`side-row${active === p.tab ? ' is-active' : ''}`} onClick={() => onOpen(p.tab)}><span aria-hidden>{p.icon}</span><span className="side-item-label-muted">{p.title}</span></button>
          )) : null}
          <div className="toolbox-actions">
            <button type="button" data-testid="toolbox-refresh" disabled={busy} onClick={refresh} className="toolbox-refresh-btn">{busy ? 'Updating…' : view.apis + view.mcps === 0 ? 'Download the lists' : 'Update the lists'}</button>
            <span data-testid="toolbox-note" className="toolbox-note">{note}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
