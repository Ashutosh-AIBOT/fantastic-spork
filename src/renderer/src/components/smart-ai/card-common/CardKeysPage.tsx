import React, { useCallback, useEffect, useState } from 'react'
import type { KeyGrant, KeyView } from '../../../../../shared/card-keys'
import type { CardContext } from '../../../lib/activity/capture'

const when = (iso: string | null): string => (iso ? new Date(iso).toLocaleString() : 'never')
const AGENTS = ['openclaw', 'hermes', 'claude'] as const

/**
 * KEYS & ACCESS (P16): add a key once, give this card (and, if wanted, the cards inside it) the right to use it.
 * The value is typed once and never shown again — only its last 4 characters.
 */
export function CardKeysPage({ ctx }: { ctx: CardContext }): React.JSX.Element {
  const [keys, setKeys] = useState<KeyView[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [label, setLabel] = useState(''); const [service, setService] = useState(''); const [value, setValue] = useState(''); const [children, setChildren] = useState(true)
  const api = window.api?.collections
  const path = ctx.path?.map((p) => ({ level: p.level, id: p.id, name: p.name }))
  const grant = (includeChildren: boolean): KeyGrant | null => (path?.length ? { cardId: ctx.cardId, cardPath: path, includeChildren, agents: ['any'] } : null)

  const load = useCallback(async (): Promise<void> => {
    if (!path?.length) { setKeys([]); return }
    const r = await api?.keysList?.({ path })
    if (r?.ok) setKeys(r.value); else if (r) setErr(r.error)
  }, [api, ctx.cardId])
  useEffect(() => { void load() }, [load])

  const run = async (p: Promise<{ ok: boolean; error?: string } | undefined> | undefined): Promise<boolean> => {
    const r = await p
    if (r && !r.ok) { setErr(r.error ?? 'Failed.'); return false }
    setErr(null); await load(); return true
  }
  const add = async (): Promise<void> => {
    const g = grant(children)
    if (!g) return
    if (await run(api?.keysAdd?.({ label, service, value, grant: g }))) { setLabel(''); setService('') }
    setValue('') // the typed value never stays on screen, saved or not
  }
  const replace = async (k: KeyView): Promise<void> => {
    const v = window.prompt(`New value for "${k.label}" (it replaces the old one; agents must be approved again):`)
    if (v) await run(api?.keysReplace?.({ id: k.id, value: v }))
  }
  const revoke = async (k: KeyView): Promise<void> => { if (window.confirm(`Stop ${ctx.label} from using "${k.label}"? The key stays for other cards.`)) await run(api?.keysRevoke?.({ id: k.id, cardId: ctx.cardId })) }
  const remove = async (k: KeyView): Promise<void> => { if (window.confirm(`Delete the key "${k.label}" everywhere? Every card loses it.`)) await run(api?.keysRemove?.({ id: k.id })) }
  const reveal = (k: KeyView, agent: string, allowed: boolean): void => { void run(api?.keysReveal?.({ id: k.id, agent, allowed })) }

  return (
    <div data-testid="card-keys-page" style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 14, alignContent: 'start' }}>
      <header className="page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 10a4 4 0 1 0-3.5 4L21 14v3h-3v3h-3" /></svg>
        </span>
        <div style={{ flex: '1 1 0', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>Keys &amp; access · {ctx.label}</h1>
          <p className="u-muted" style={{ margin: '2px 0 0', fontSize: 13 }}>Keys are encrypted by your computer's key store and never shown again. Agents use them through the app; the first time an agent uses a key you approve it in Permissions.</p>
        </div>
      </header>
      {err ? <div role="alert" className="u-bad">{err}</div> : null}
      {!path?.length ? <div className="u-muted">Open this card once from the top bar so its place is known, then add keys here.</div> : (
        <section className="u-card">
          <strong>Add a key</strong>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input aria-label="Key name" placeholder="Name (e.g. OpenAI for this card)" value={label} onChange={(e) => setLabel(e.target.value)} className="u-input" style={{ width: 230 }} />
            <input aria-label="Service" placeholder="Service (e.g. api.openai.com)" value={service} onChange={(e) => setService(e.target.value)} className="u-input" style={{ width: 200 }} />
            <input aria-label="Key value" type="password" autoComplete="off" placeholder="Paste the key" value={value} onChange={(e) => setValue(e.target.value)} className="u-input" style={{ width: 230 }} />
            <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={children} onChange={(e) => setChildren(e.target.checked)} /> also the cards inside it</label>
            <button type="button" className="u-primary" data-testid="keys-add" onClick={() => void add()}>Save key</button>
          </div>
        </section>
      )}
      <section className="u-card" data-testid="keys-list">
        <strong>Keys this card can use ({keys.length})</strong>
        {keys.length === 0 ? <span className="u-muted">None yet.</span> : null}
        {keys.map((k) => {
          const own = k.grants.some((g) => g.cardId === ctx.cardId)
          return (
            <div key={k.id} data-testid={`key-${k.id}`} className="u-bd" style={{ display: 'grid', gap: 6, padding: '10px 12px', borderRadius: 10 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <span><strong>{k.label}</strong> <span className="u-muted">· {k.service || 'any service'} · <code>{k.fingerprint}</code>{k.inheritedFrom ? ` · inherited from ${k.inheritedFrom}` : ''}</span></span>
                <span className="u-muted" style={{ fontSize: 12 }}>last used {when(k.lastUsedAt)}{k.lastUsedBy ? ` by ${k.lastUsedBy}` : ''}</span>
              </span>
              <span className="u-muted" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 12 }}>
                approved agents: {k.approvedAgents.length ? k.approvedAgents.join(', ') : 'none yet'} ·
                {AGENTS.map((a) => (
                  <label key={a} title="Let this agent receive the key itself (normally the app uses it for them)" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <input type="checkbox" checked={k.revealTo.includes(a)} onChange={(e) => reveal(k, a, e.target.checked)} /> give to {a}
                  </label>
                ))}
              </span>
              <span style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="u-ghost" onClick={() => void replace(k)}>Replace value</button>
                {own ? <button type="button" className="u-ghost" data-testid={`key-revoke-${k.id}`} onClick={() => void revoke(k)}>Stop this card using it</button> : null}
                <button type="button" className="u-ghost" onClick={() => void remove(k)}>Delete key</button>
              </span>
            </div>
          )
        })}
      </section>
    </div>
  )
}
