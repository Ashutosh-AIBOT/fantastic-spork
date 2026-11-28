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
    <div data-testid="toolbox-dropdown" style={{ display: 'grid', gap: 2, marginTop: 4 }}>
      <button type="button" data-testid="toolbox-toggle" aria-expanded={open} onClick={toggleOpen}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', height: 30, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-muted)', letterSpacing: '.12em', textTransform: 'uppercase', padding: '0 8px', fontSize: 10, fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
        <span>🧰 Toolbox{view ? ` · ${onCount}/${ROWS.length} on` : ''}</span><span aria-hidden>{open ? '▾' : '▸'}</span>
      </button>
      {open && view ? (
        <div style={{ display: 'grid', gap: 3, paddingLeft: 2 }}>
          {!view.enabled ? <div data-testid="toolbox-master-off" style={{ fontSize: 11, color: 'var(--warning)', padding: '2px 6px' }}>The whole Toolbox is switched off in Settings → Agent Toolbox.</div> : null}
          {ROWS.map((r) => {
            const t = view.tools.find((x) => x.key === r.key); const on = Boolean(t?.on)
            return (
              <div key={r.key} data-testid={`toolbox-row-${r.key}`} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 6px', borderRadius: 6, background: on ? 'var(--accent-soft)' : 'var(--surface-1)', border: '1px solid var(--border)' }}>
                <span aria-hidden style={{ fontSize: 14 }}>{r.icon}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 12, fontWeight: 600, color: on ? 'var(--text)' : 'var(--text-secondary)' }}>{r.title}</span>
                  <span style={{ display: 'block', fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.hint(view)}</span>
                </span>
                <button type="button" role="switch" aria-checked={on} aria-label={`${r.title} ${on ? 'on' : 'off'}`} data-testid={`toolbox-switch-${r.key}`} disabled={!view.enabled} onClick={() => flip(r.key, !on)}
                  style={{ width: 34, height: 18, borderRadius: 99, border: 'none', padding: 2, cursor: view.enabled ? 'pointer' : 'not-allowed', background: on ? 'var(--accent)' : 'var(--text-muted)', display: 'flex', justifyContent: on ? 'flex-end' : 'flex-start', transition: 'background var(--dur-fast) var(--ease)' }}>
                  <span style={{ width: 14, height: 14, borderRadius: '50%', background: 'var(--accent-label)' }} />
                </button>
              </div>
            )
          })}
          {onOpen ? PAGES.map((p) => (
            <button key={p.tab} type="button" data-testid={`toolbox-page-${p.tab}`} className={`basic-project-tab-btn${active === p.tab ? ' is-active' : ''}`} onClick={() => onOpen(p.tab)}><span aria-hidden>{p.icon}</span><span style={{ flex: 1, textAlign: 'left' }}>{p.title}</span></button>
          )) : null}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 6px' }}>
            <button type="button" data-testid="toolbox-refresh" disabled={busy} onClick={refresh} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, border: '1px solid var(--border)', background: 'transparent', color: 'var(--accent-text)', cursor: 'pointer' }}>{busy ? 'Updating…' : view.apis + view.mcps === 0 ? 'Download the lists' : 'Update the lists'}</button>
            <span data-testid="toolbox-note" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{note}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
