import React, { useCallback, useEffect, useState } from 'react'
import type { AgentScope } from '../../../../shared/contracts/collections'
import { isProfileHomeId } from '../../../../shared/profile-home'
import { useProfileStore } from '../../hooks/useProfiles'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { convKey } from '../../lib/chats/conversations'

/** Per-card "Allow in Web Companion" toggle & port/URL control in the Right Sidebar. */
export function RightSidebarWebCompanion({ scope, id, title, profileId }: { scope: AgentScope; id: string; title?: string; profileId?: string }): React.JSX.Element {
  const card = useCurrentCard((st) => st.ctx)
  const profiles = useProfileStore((s) => s.profiles)
  const key = convKey(scope, id)
  const baseLabel = title?.trim() || (card.label && card.label !== 'Cosmic' ? card.label : id)
  const resolvedProfileId = profileId || (id.startsWith('profile-home-') ? id.slice('profile-home-'.length) : '')
  const matchedProf = resolvedProfileId ? profiles.find((p) => p.id === resolvedProfileId) : undefined
  const profName = matchedProf?.customName || matchedProf?.displayName
  const label = (isProfileHomeId(id) || baseLabel === 'Profile Home') && profName ? profName : baseLabel
  const [allowed, setAllowed] = useState(false)
  const [port, setPort] = useState('47322')
  const [url, setUrl] = useState('http://127.0.0.1:47322')
  const [copied, setCopied] = useState(false)

  const flushMirror = useCallback(async (): Promise<void> => {
    try {
      const raw = JSON.parse(localStorage.getItem(`cosmic:convs:${key}`) ?? '[]') as Array<{ id?: string; title?: string; mode?: string; createdAt?: number; updatedAt?: number; msgs?: unknown[] }>
      const convs = Array.isArray(raw) ? [...raw] : []
      const existingTitles = new Set(convs.map((c) => String(c.title ?? '').toLowerCase()))
      const tracesRes = await window.api?.collections?.agentTraces?.({ scope, id })
      if (tracesRes?.ok && Array.isArray(tracesRes.value)) {
        for (const row of tracesRes.value.slice(0, 25)) {
          const cid = `trace_${row.n}`
          if (convs.some((c) => c.id === cid) || existingTitles.has(row.question.toLowerCase())) continue
          const detailRes = await window.api?.collections?.agentTrace?.(row.n).catch(() => null)
          const ans = detailRes?.ok ? detailRes.value.detail.answer : ''
          convs.push({
            id: cid,
            mode: 'normal',
            title: row.question.length > 48 ? `${row.question.slice(0, 47)}…` : row.question,
            createdAt: row.at,
            updatedAt: row.at,
            msgs: [
              { id: 1, mine: true, text: row.question },
              ...(ans ? [{ id: 2, mine: false, text: ans, ai: 'xomni' }] : [])
            ]
          })
        }
      }
      if (convs.length > 0) await window.api?.collections?.chatMirror?.({ key, convs })
    } catch { /* ignore */ }
  }, [id, key, scope])

  const refresh = useCallback(async () => {
    const r = await window.api?.collections?.webCompanionStatus?.()
    if (r?.ok) {
      setPort(String(r.value.port))
      setUrl(r.value.url)
      const existing = r.value.allowedCards.find((c) => c.key === key)
      const isAllowed = Boolean(existing)
      setAllowed(isAllowed)
      if (existing && existing.label !== label) {
        void window.api?.collections?.webCompanionToggleCard?.({ key, scope, id, label, cardId: card.cardId === 'app' ? undefined : card.cardId, updateOnly: true } as never)
      }
      if (isAllowed) void flushMirror()
    }
  }, [card.cardId, flushMirror, id, key, label, scope])

  useEffect(() => { void refresh() }, [refresh])

  const toggleAllow = async (): Promise<void> => {
    const r = await window.api?.collections?.webCompanionToggleCard?.({
      key,
      scope,
      id,
      label,
      cardId: card.cardId === 'app' ? undefined : card.cardId
    })
    if (r?.ok) {
      setAllowed(r.value.allowed)
      if (r.value.allowed) await flushMirror()
    }
  }

  const savePort = async (): Promise<void> => {
    const n = Number(port)
    if (!Number.isFinite(n) || n < 1024 || n > 65535) return
    const r = await window.api?.collections?.webCompanionSetPort?.(n)
    if (r?.ok) setUrl(r.value.url)
  }

  const copyUrl = (): void => {
    void navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }).catch(() => undefined)
  }

  const pillBtn: React.CSSProperties = { fontSize: 10.5, padding: '3px 9px', borderRadius: 999, border: '1px solid var(--border-strong)', background: 'rgba(255,255,255,0.06)', color: 'var(--text)', cursor: 'pointer', fontWeight: 500, whiteSpace: 'nowrap' }

  return (
    <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 9, display: 'flex', flexDirection: 'column', gap: 7 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: 11 }}>
        <span style={{ fontWeight: 600 }}>🌐 Web Companion</span>
        <button
          type="button"
          onClick={() => void toggleAllow()}
          style={{
            ...pillBtn,
            background: allowed ? 'rgba(34,197,94,0.18)' : 'rgba(217,119,87,0.16)',
            borderColor: allowed ? 'rgba(34,197,94,0.5)' : 'rgba(217,119,87,0.5)',
            color: allowed ? '#86efac' : '#f3a68c',
            fontWeight: 600
          }}
        >
          {allowed ? '✓ Allowed in Localhost' : 'Allow in Localhost'}
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10.5 }}>
        <code style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', padding: '3px 7px', borderRadius: 6, background: 'rgba(0,0,0,0.25)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }} title={url}>{url}</code>
        <button type="button" onClick={() => window.open(url, '_blank', 'noopener,noreferrer')} style={pillBtn} title="Open Web Companion in browser">Open</button>
        <button type="button" onClick={copyUrl} style={pillBtn}>{copied ? 'Copied' : 'Copy'}</button>
        <input aria-label="Web companion port" value={port} onChange={(e) => setPort(e.target.value)} style={{ width: 52, fontSize: 10.5, padding: '3px 6px', borderRadius: 6, border: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.25)', color: 'var(--text)', textAlign: 'center' }} />
        <button type="button" onClick={() => void savePort()} style={pillBtn}>Set</button>
      </div>
    </div>
  )
}
