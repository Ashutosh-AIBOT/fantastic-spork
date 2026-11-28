import React, { useCallback, useEffect, useState } from 'react'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { SourcePanel } from './SourcePanel'
import type { ConnectorsView, ToolboxEntry, ToolboxView, ToolKey } from '../../../../shared/toolbox'

const box: React.CSSProperties = { padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 12, alignContent: 'start', color: 'var(--text)' }

/** On/off for one tool in the card on screen, shown at the top of each Toolbox page. */
function CardSwitch({ cardKey, tool, label }: { cardKey: string; tool: ToolKey; label: string }): React.JSX.Element {
  const [view, setView] = useState<ToolboxView | null>(null)
  useEffect(() => { void window.api?.collections?.toolboxView?.(cardKey).then((r) => { if (r?.ok) setView(r.value) }).catch(() => undefined) }, [cardKey])
  const on = Boolean(view?.tools.find((t) => t.key === tool)?.on)
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
      <input type="checkbox" role="switch" className="toggle" data-testid="toolbox-page-switch" checked={on} disabled={!view?.enabled} onChange={() => void window.api.collections.toolboxSet({ cardKey, key: tool, on: !on }).then((r) => { if (r.ok) setView(r.value) })} />
      {label}: <b>{on ? 'on for this card' : 'off for this card'}</b>{view && !view.enabled ? ' (the whole Toolbox is switched off)' : ''}
    </label>
  )
}

/** A searchable page of one list: the free public APIs or the MCP servers. Links open in the browser; nothing is installed or called from here. */
export function ToolboxListPage({ kind }: { kind: 'api' | 'mcp' | 'connector' }): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx)
  const [q, setQ] = useState(''); const [category, setCategory] = useState(''); const [auth, setAuth] = useState(''); const [official, setOfficial] = useState(false); const [runs, setRuns] = useState(''); const [https, setHttps] = useState(false)
  const [rows, setRows] = useState<ToolboxEntry[]>([]); const [total, setTotal] = useState(0); const [cats, setCats] = useState<Array<{ name: string; count: number }>>([]); const [at, setAt] = useState(0); const [more, setMore] = useState(false)
  const PAGE = 50
  const req = useCallback((offset: number) => ({ kind, query: q, category: category || undefined, auth: auth || undefined, official: official || undefined, runs: runs || undefined, https: https || undefined, offset, limit: PAGE }), [kind, q, category, auth, official, runs, https])
  const run = useCallback(() => { void window.api.collections.toolboxSearch(req(0)).then((r) => { if (r.ok) { setRows(r.value.results); setTotal(r.value.total); setCats(r.value.categories); setAt(r.value.indexedAt) } }) }, [req])
  useEffect(() => { const t = setTimeout(run, 150); return () => clearTimeout(t) }, [run])
  const showMore = (): void => { setMore(true); void window.api.collections.toolboxSearch(req(rows.length)).then((r) => { if (r.ok) setRows((x) => [...x, ...r.value.results]) }).finally(() => setMore(false)) }
  const authOptions = kind === 'api' ? [['', 'Any sign-in'], ['none', 'No key needed'], ['apiKey', 'API key'], ['OAuth', 'OAuth']] : kind === 'connector' ? [['', 'Any sign-in'], ['no_auth', 'No sign-in needed'], ['api_key', 'API key'], ['oauth2', 'OAuth']] : []
  return (
    <div data-testid={`toolbox-page-${kind}`} style={box}>
      <h2 style={{ margin: 0, fontFamily: 'var(--font-title)' }}>{kind === 'api' ? '🔌 Free APIs' : kind === 'mcp' ? '🧩 MCP servers' : '🐙 Connector services'} · {ctx.label}</h2>
      {kind === 'connector' ? null : <CardSwitch cardKey={ctx.cardId} tool={kind === 'api' ? 'findApi' : 'findMcp'} label={kind === 'api' ? 'Xomni may look up free APIs' : 'Xomni may look up MCP servers'} />}
      <SourcePanel name={kind === 'api' ? 'public-apis' : kind === 'mcp' ? 'awesome-mcp-servers' : 'open-connector'} onChanged={run} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <input aria-label="Search the list" data-testid="toolbox-search" className="input" placeholder={kind === 'api' ? 'weather, cats, currency…' : kind === 'mcp' ? 'files, github, database…' : 'slack, stripe, notion…'} value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: '1 1 220px', width: 'auto' }} />
        <select aria-label="Category" data-testid="toolbox-category" className="select" value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 'auto' }}><option value="">All categories ({cats.reduce((n, c) => n + c.count, 0).toLocaleString('en-IN')})</option>{cats.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}</select>
        {authOptions.length ? <select aria-label="Sign-in" data-testid="toolbox-auth" className="select" value={auth} onChange={(e) => setAuth(e.target.value)} style={{ width: 'auto' }}>{authOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : null}
        {kind === 'api' ? <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}><input type="checkbox" className="checkbox" checked={https} onChange={(e) => setHttps(e.target.checked)} /> https only</label> : null}
        {kind === 'mcp' ? <><label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}><input type="checkbox" className="checkbox" data-testid="toolbox-official" checked={official} onChange={(e) => setOfficial(e.target.checked)} /> official only</label><select aria-label="Runs" className="select" value={runs} onChange={(e) => setRuns(e.target.value)} style={{ width: 'auto' }}><option value="">Runs anywhere</option><option value="local">Runs locally</option><option value="cloud">Cloud</option></select></> : null}
      </div>
      <div data-testid="toolbox-count" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{at ? `${total.toLocaleString('en-IN')} found · showing ${rows.length.toLocaleString('en-IN')} · list downloaded ${new Date(at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}` : 'The list is empty: use "Download and check" above, then "Approve and use".'}</div>
      <div style={{ display: 'grid', gap: 6 }}>
        {rows.map((r) => (
          <div key={r.id} data-testid="toolbox-entry" style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-1)' }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}><a href={r.link} target="_blank" rel="noreferrer" style={{ fontWeight: 700, color: 'var(--accent-text)' }}>{r.name}</a><span className="chip">{r.category}</span>
              {kind === 'connector' ? <><span className="chip">{r.actions ?? 0} actions ({r.reads ?? 0} read)</span>{r.id === 'github' ? <span className="badge badge-success">built in · usable</span> : <span className="chip">{Array.isArray(r.auth) ? r.auth.join(' / ') : 'listed'}</span>}</> : kind === 'api' ? <><span className="chip">{r.auth === 'none' ? 'no key needed' : `auth: ${r.auth}`}</span><span className="chip">{r.https ? 'https' : 'http'}</span></> : <>{r.official ? <span className="chip">official</span> : null}{(r.languages ?? []).map((l) => <span key={l} className="chip">{l}</span>)}{(r.scope ?? []).map((l) => <span key={l} className="chip">{l}</span>)}</>}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.description}</div>
          </div>
        ))}
      </div>
      {rows.length < total ? <button type="button" className="btn btn-secondary btn-sm" data-testid="toolbox-more" disabled={more} onClick={showMore} style={{ justifySelf: 'start' }}>{more ? 'Loading…' : `Show more (${(total - rows.length).toLocaleString('en-IN')} left)`}</button> : null}
    </div>
  )
}

/** The connectors page: GitHub (read-only pilot), what each action may do, and whether it can run yet. */
export function ToolboxConnectorsPage(): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx); const [v, setV] = useState<ConnectorsView | null>(null); const [tok, setTok] = useState(''); const [msg, setMsg] = useState('')
  const [gw, setGw] = useState(''); const gate = (action: 'status' | 'start' | 'stop' | 'build'): void => { setGw(action === 'status' ? '' : 'Working…'); void window.api.collections.toolboxGateway({ action }).then((r) => { if (r.ok) { setV((x) => (x ? { ...x, gateway: r.value } : x)); setGw(action === 'status' ? '' : 'Done.') } else setGw(r.error) }) }
  const saveToken = (clear = false): void => { void window.api.collections.toolboxToken(clear ? { clear: true } : { token: tok }).then((r) => { setMsg(r.ok ? (clear ? 'Token removed.' : 'Token saved (encrypted, this computer only).') : r.error); if (r.ok) { setTok(''); setV((x) => (x ? { ...x, tokenSaved: r.value.tokenSaved } : x)) } }) }
  useEffect(() => { void window.api?.collections?.toolboxConnectors?.().then((r) => { if (r?.ok) setV(r.value) }).catch(() => undefined) }, [])
  return (
    <>
    <div data-testid="toolbox-page-connectors" style={{ ...box, flex: '0 0 auto' }}>
      <h2 style={{ margin: 0, fontFamily: 'var(--font-title)' }}>🐙 Connectors · {ctx.label}</h2>
      <CardSwitch cardKey={ctx.cardId} tool="connector" label="Xomni may use the GitHub connector" />
      {v ? (
        <>
          <div data-testid="connector-status" style={{ fontSize: 13 }}>
            Gateway: <b>{v.installed ? 'built in' : 'not installed yet'}</b> · GitHub token: <b>{v.tokenSaved ? 'saved (encrypted)' : 'not saved'}</b>
            <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Built into the app: it talks only to api.github.com, reads only, and nothing is installed.</div>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); saveToken() }} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="password" autoComplete="off" aria-label="GitHub token" data-testid="github-token" className="input" placeholder="GitHub token (read access)" value={tok} onChange={(e) => setTok(e.target.value)} style={{ flex: '1 1 260px', width: 'auto' }} />
            <button type="submit" className="btn btn-primary btn-sm" data-testid="github-token-save" disabled={tok.trim().length < 8}>Save token</button>
            {v.tokenSaved ? <button type="button" className="btn btn-secondary btn-sm" data-testid="github-token-clear" onClick={() => saveToken(true)}>Remove token</button> : null}
            <span data-testid="github-token-msg" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{msg}</span>
          </form>
          <div data-testid="gateway-box" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 12, padding: '6px 8px', border: '1px solid var(--border)', borderRadius: 8 }}>
            <b>Other services (open-connector, local Docker):</b>
            <span data-testid="gateway-state">{v.gateway?.running ? 'running on 127.0.0.1:3000' : v.gateway?.image ? 'ready, starts when a call needs it' : 'image not built yet'}</span>
            {v.gateway?.image ? (v.gateway.running ? <button type="button" className="btn btn-secondary btn-sm" data-testid="gateway-stop" onClick={() => gate('stop')}>Stop</button> : <button type="button" className="btn btn-secondary btn-sm" data-testid="gateway-start" onClick={() => gate('start')}>Start now</button>) : <button type="button" className="btn btn-secondary btn-sm" data-testid="gateway-build" onClick={() => gate('build')}>Build from the approved download</button>}
            <span data-testid="gateway-msg" style={{ color: 'var(--text-muted)' }}>{gw}</span>
            <span style={{ color: 'var(--text-muted)', width: '100%' }}>Reads of any listed service run; anything that changes something is refused. Add a service's credentials in its own console at http://127.0.0.1:3000 (admin token: the gateway.tokens.json file in toolbox-sources/gateway-data).</span>
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            {v.actions.map((a) => (
              <div key={`${a.provider}.${a.operation}`} style={{ display: 'flex', gap: 8, fontSize: 12, padding: '6px 10px', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border)' }}>
                <span style={{ flex: 1 }}>{a.provider} · {a.operation.replace(/_/g, ' ')}</span><span className={`badge ${a.read ? 'badge-success' : 'badge-warning'}`}>{a.read ? 'read — allowed' : 'write — needs your approval'}</span>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
    <ToolboxListPage kind="connector" />
    </>
  )
}
