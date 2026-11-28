import React, { useCallback, useEffect, useState } from 'react'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { PagedRows } from '../PagedRows'
import { PageHeader } from '../common/PageHeader'
import { LayersIcon, LinkIcon, PlugIcon } from '../common/ShellIcons'
import { SourcePanel } from './SourcePanel'
import type { ConnectorsView, ToolboxEntry, ToolboxView, ToolKey } from '../../../../shared/toolbox'

const box: React.CSSProperties = { padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 12, alignContent: 'start' }

/** On/off for one tool in the card on screen, shown at the top of each Toolbox page. */
function CardSwitch({ cardKey, tool, label }: { cardKey: string; tool: ToolKey; label: string }): React.JSX.Element {
  const [view, setView] = useState<ToolboxView | null>(null)
  useEffect(() => { void window.api?.collections?.toolboxView?.(cardKey).then((r) => { if (r?.ok) setView(r.value) }).catch(() => undefined) }, [cardKey])
  const on = Boolean(view?.tools.find((t) => t.key === tool)?.on)
  return (
    <label className="s-a2e9f2ab">
      <input type="checkbox" role="switch" className="toggle" data-testid="toolbox-page-switch" checked={on} disabled={!view?.enabled} onChange={() => void window.api.collections.toolboxSet({ cardKey, key: tool, on: !on }).then((r) => { if (r.ok) setView(r.value) })} />
      {label}: <b>{on ? 'on for this card' : 'off for this card'}</b>{view && !view.enabled ? ' (the whole Toolbox is switched off)' : ''}
    </label>
  )
}

/** A searchable page of one list: the free public APIs or the MCP servers. Links open in the browser; nothing is installed or called from here. */
/** `embedded`: shown inside another page's scroll area (the connectors page), so it grows to its content instead of scrolling by itself. */
export function ToolboxListPage({ kind, embedded = false }: { kind: 'api' | 'mcp' | 'connector'; embedded?: boolean }): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx)
  const [q, setQ] = useState(''); const [category, setCategory] = useState(''); const [auth, setAuth] = useState(''); const [official, setOfficial] = useState(false); const [runs, setRuns] = useState(''); const [https, setHttps] = useState(false)
  const [rows, setRows] = useState<ToolboxEntry[]>([]); const [total, setTotal] = useState(0); const [cats, setCats] = useState<Array<{ name: string; count: number }>>([]); const [at, setAt] = useState(0)
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(50)
  const req = useCallback((p: number, limit: number) => ({ kind, query: q, category: category || undefined, auth: auth || undefined, official: official || undefined, runs: runs || undefined, https: https || undefined, offset: (p - 1) * limit, limit }), [kind, q, category, auth, official, runs, https])
  const run = useCallback(() => { void window.api.collections.toolboxSearch(req(page, pageSize)).then((r) => { if (r.ok) { setRows(r.value.results); setTotal(r.value.total); setCats(r.value.categories); setAt(r.value.indexedAt) } }) }, [req, page, pageSize])
  useEffect(() => { const t = setTimeout(run, 150); return () => clearTimeout(t) }, [run])
  const authOptions = kind === 'api' ? [['', 'Any sign-in'], ['none', 'No key needed'], ['apiKey', 'API key'], ['OAuth', 'OAuth']] : kind === 'connector' ? [['', 'Any sign-in'], ['no_auth', 'No sign-in needed'], ['api_key', 'API key'], ['oauth2', 'OAuth']] : []
  const start = total === 0 || rows.length === 0 ? 0 : (page - 1) * pageSize + 1
  const end = rows.length === 0 ? 0 : start + rows.length - 1
  const pageIcon = kind === 'api' ? <PlugIcon size={20} /> : kind === 'mcp' ? <LayersIcon size={20} /> : <LinkIcon size={20} />
  const pageTitle = `${kind === 'api' ? 'Free APIs' : kind === 'mcp' ? 'MCP servers' : 'Connector services'} · ${ctx.label}`
  return (
    <div data-testid={`toolbox-page-${kind}`} className="u-text page-scroll" style={embedded ? { ...box, overflow: 'visible', flex: '0 0 auto' } : box}>
      <PageHeader icon={pageIcon} title={pageTitle} />
      {kind === 'connector' ? null : <CardSwitch cardKey={ctx.cardId} tool={kind === 'api' ? 'findApi' : 'findMcp'} label={kind === 'api' ? 'Xomni may look up free APIs' : 'Xomni may look up MCP servers'} />}
      <SourcePanel name={kind === 'api' ? 'public-apis' : kind === 'mcp' ? 'awesome-mcp-servers' : 'open-connector'} onChanged={run} />
      <div className="s-5f35d868">
        <input aria-label="Search the list" data-testid="toolbox-search" className="input s-9ee47011" placeholder={kind === 'api' ? 'weather, cats, currency…' : kind === 'mcp' ? 'files, github, database…' : 'slack, stripe, notion…'} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
        <select aria-label="Category" data-testid="toolbox-category" className="select s-7e375a99" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }}><option value="">All categories ({cats.reduce((n, c) => n + c.count, 0).toLocaleString('en-IN')})</option>{cats.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}</select>
        {authOptions.length ? <select aria-label="Sign-in" data-testid="toolbox-auth" className="select s-7e375a99" value={auth} onChange={(e) => { setAuth(e.target.value); setPage(1) }}>{authOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : null}
        {kind === 'api' ? <label className="s-924eb07b"><input type="checkbox" className="checkbox" checked={https} onChange={(e) => { setHttps(e.target.checked); setPage(1) }} /> https only</label> : null}
        {kind === 'mcp' ? <><label className="s-924eb07b"><input type="checkbox" className="checkbox" data-testid="toolbox-official" checked={official} onChange={(e) => { setOfficial(e.target.checked); setPage(1) }} /> official only</label><select aria-label="Runs" className="select s-7e375a99" value={runs} onChange={(e) => { setRuns(e.target.value); setPage(1) }}><option value="">Runs anywhere</option><option value="local">Runs locally</option><option value="cloud">Cloud</option></select></> : null}
      </div>
      <div data-testid="toolbox-count" className="u-muted s-a1145300">{at ? `${total.toLocaleString('en-IN')} found · showing ${start}–${end} · list downloaded ${new Date(at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}` : 'The list is empty: use "Download and check" above, then "Approve and use".'}</div>
      <PagedRows items={rows} total={total} page={page} pageSize={pageSize} pageSizes={[25, 50, 100]} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1) }} from="first" wrapClassName="table">
        {(r) => (
          <div key={r.id} data-testid="toolbox-entry" className="list-row s-1457f233">
            <div className="s-533d49e3"><a href={r.link} target="_blank" rel="noreferrer" className="u-accent s-5db75d4d">{r.name}</a><span className="chip">{r.category}</span>
              {kind === 'connector' ? <><span className="chip">{r.actions ?? 0} actions ({r.reads ?? 0} read)</span>{r.id === 'github' ? <span className="badge badge-success">built in · usable</span> : <span className="chip">{Array.isArray(r.auth) ? r.auth.join(' / ') : 'listed'}</span>}</> : kind === 'api' ? <><span className="chip">{r.auth === 'none' ? 'no key needed' : `auth: ${r.auth}`}</span><span className="chip">{r.https ? 'https' : 'http'}</span></> : <>{r.official ? <span className="chip">official</span> : null}{(r.languages ?? []).map((l) => <span key={l} className="chip">{l}</span>)}{(r.scope ?? []).map((l) => <span key={l} className="chip">{l}</span>)}</>}</div>
            <div className="u-muted s-11fcdc57">{r.description}</div>
          </div>
        )}
      </PagedRows>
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
    <div data-testid="toolbox-page-scroll" className="page-scroll" style={{ flex: '1 1 0%', minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
    <div data-testid="toolbox-page-connectors" style={{ ...box, overflow: 'visible', flex: '0 0 auto' }}>
      <PageHeader icon={<LinkIcon size={20} />} title={`Connectors · ${ctx.label}`} />
      <CardSwitch cardKey={ctx.cardId} tool="connector" label="Xomni may use the GitHub connector" />
      {v ? (
        <>
          <div data-testid="connector-status" className="s-a5418807">
            Gateway: <b>{v.installed ? 'built in' : 'not installed yet'}</b> · GitHub token: <b>{v.tokenSaved ? 'saved (encrypted)' : 'not saved'}</b>
            <div className="u-muted s-11fcdc57">Built into the app: it talks only to api.github.com, reads only, and nothing is installed.</div>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); saveToken() }} className="s-5f35d868">
            <input type="password" autoComplete="off" aria-label="GitHub token" data-testid="github-token" className="input s-35f8389f" placeholder="GitHub token (read access)" value={tok} onChange={(e) => setTok(e.target.value)} />
            <button type="submit" className="btn btn-primary btn-sm" data-testid="github-token-save" disabled={tok.trim().length < 8}>Save token</button>
            {v.tokenSaved ? <button type="button" className="btn btn-secondary btn-sm" data-testid="github-token-clear" onClick={() => saveToken(true)}>Remove token</button> : null}
            <span data-testid="github-token-msg" className="u-muted s-a1145300">{msg}</span>
          </form>
          <div data-testid="gateway-box" className="u-bd s-54593d5e">
            <b>Other services (open-connector, local Docker):</b>
            <span data-testid="gateway-state">{v.gateway?.running ? 'running on 127.0.0.1:3000' : v.gateway?.image ? 'ready, starts when a call needs it' : 'image not built yet'}</span>
            {v.gateway?.image ? (v.gateway.running ? <button type="button" className="btn btn-secondary btn-sm" data-testid="gateway-stop" onClick={() => gate('stop')}>Stop</button> : <button type="button" className="btn btn-secondary btn-sm" data-testid="gateway-start" onClick={() => gate('start')}>Start now</button>) : <button type="button" className="btn btn-secondary btn-sm" data-testid="gateway-build" onClick={() => gate('build')}>Build from the approved download</button>}
            <span data-testid="gateway-msg" className="u-muted">{gw}</span>
            <span className="u-muted s-16000cc0">Reads of any listed service run; anything that changes something is refused. Add a service's credentials in its own console at http://127.0.0.1:3000 (admin token: the gateway.tokens.json file in toolbox-sources/gateway-data).</span>
          </div>
          <div className="s-5095f43b">
            {v.actions.map((a) => (
              <div key={`${a.provider}.${a.operation}`} className="u-s1 u-bd s-ef42bf1b">
                <span className="s-634a28be">{a.provider} · {a.operation.replace(/_/g, ' ')}</span><span className={`badge ${a.read ? 'badge-success' : 'badge-warning'}`}>{a.read ? 'read — allowed' : 'write — needs your approval'}</span>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
    <ToolboxListPage kind="connector" embedded />
    </div>
  )
}
