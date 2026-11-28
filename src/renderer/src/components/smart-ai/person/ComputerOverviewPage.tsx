import React, { useEffect, useState } from 'react'
import type { MorningRoutineReport } from '../../../../../shared/laptop-routine'
import type { HealthSnapshot } from '../../../../../shared/laptop'
import type { HostInfo } from '../../../../../shared/laptop-host'

interface Overview {
  health: HealthSnapshot | null
  host: HostInfo | null
  morning: MorningRoutineReport | null
  approvals: number
  protectedCount: number
  trashCount: number
}
const EMPTY: Overview = { health: null, host: null, morning: null, approvals: 0, protectedCount: 0, trashCount: 0 }
const gb = (b: number): string => `${(b / 1e9).toFixed(1)} GB`
const tone = (level: string): string => (level === 'bad' ? 'var(--danger)' : level === 'warn' ? 'var(--warning)' : 'var(--success)')

async function readOverview(): Promise<Overview> {
  const api = window.api?.collections
  if (!api) return EMPTY
  const [status, morning, approvals, prot, trash] = await Promise.all([
    api.laptopStatus?.(), api.laptopMorningReport?.(), api.cardControlApprovals?.(), api.protectionList?.(), api.trashList?.()
  ])
  return {
    health: status?.ok ? status.value.health : null,
    host: status?.ok ? (status.value.host ?? null) : null,
    morning: morning?.ok ? morning.value : null,
    approvals: approvals?.ok ? approvals.value.pending.length : 0,
    protectedCount: prot?.ok ? prot.value.length : 0,
    trashCount: trash?.ok ? trash.value.length : 0
  }
}

function Tile({ label, value, sub, onClick, testId }: { label: string; value: string; sub?: string; onClick?: () => void; testId: string }): React.JSX.Element {
  return (
    <button type="button" data-testid={testId} onClick={onClick} disabled={!onClick} className="u-card u-inherit" style={{ gap: 4, textAlign: 'left', cursor: onClick ? 'pointer' : 'default', font: 'inherit' }}>
      <span className="u-muted" style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>{label}</span>
      <strong style={{ fontSize: 22 }}>{value}</strong>
      {sub ? <span className="u-muted" style={{ fontSize: 12.5 }}>{sub}</span> : null}
    </button>
  )
}

/** One screen for the whole laptop: health, the last morning check, and what is waiting for the person. */
export function ComputerOverviewPage({ go }: { go: (page: string) => void }): React.JSX.Element {
  const [o, setO] = useState<Overview>(EMPTY)
  useEffect(() => {
    let alive = true
    const load = (): void => { void readOverview().then((v) => { if (alive) setO(v) }) }
    load()
    const t = setInterval(load, 10_000)
    return () => { alive = false; clearInterval(t) }
  }, [])

  const h = o.health
  const mem = h && h.memTotal ? Math.round((h.memUsed / h.memTotal) * 100) : null
  const fullest = h?.disks.slice().sort((a, b) => b.pct - a.pct)[0]
  const m = o.morning
  const threats = m ? m.miniScan.counts.critical + m.miniScan.counts.high : null
  return (
    <div data-testid="computer-overview-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header className="page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 20V10M12 20V4M19 20v-7" /></svg>
        </span>
        <div>
          <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>Overview</h1>
          <p className="u-muted" style={{ margin: '2px 0 0', fontSize: 13 }}>{h ? [o.host ? `${o.host.name} (${o.host.arch})` : null, h.host, `up ${Math.floor(h.uptimeSec / 3600)} h`, `${h.cores} cores`, o.host?.primaryPkgManager ? `installs with ${o.host.primaryPkgManager}` : null].filter(Boolean).join(' · ') : 'Reading this laptop…'}</p>
        </div>
      </header>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
        <Tile testId="ov-cpu" label="CPU" value={h?.cpuPct == null ? '…' : `${h.cpuPct}%`} sub={h ? `load ${h.load[0].toFixed(2)}` : undefined} />
        <Tile testId="ov-mem" label="Memory" value={mem == null ? '…' : `${mem}%`} sub={h ? `${gb(h.memUsed)} of ${gb(h.memTotal)}` : undefined} />
        <Tile testId="ov-disk" label="Fullest disk" value={fullest ? `${fullest.pct}%` : '…'} sub={fullest ? `${fullest.mount} · ${gb(fullest.size - fullest.used)} free` : undefined} onClick={() => go('computer-storage')} />
        <Tile testId="ov-threats" label="Last morning scan" value={threats == null ? 'not run' : threats === 0 ? 'clean' : `${threats} high/critical`} sub={m ? `${m.date} · ${m.syncSummary.syncedCount}/${m.syncSummary.totalRepos} repos synced` : 'runs at 07:00'} onClick={() => go('malware-scanner')} />
        <Tile testId="ov-approvals" label="Waiting for you" value={String(o.approvals)} sub="agent actions to approve" onClick={() => go('agent-approvals')} />
        <Tile testId="ov-protected" label="Protected" value={String(o.protectedCount)} sub={`${o.trashCount} item(s) in the trash`} onClick={() => go('protected-items')} />
      </div>
      {h?.notes.length ? (
        <section className="u-card" data-testid="ov-notes">
          <strong>What needs attention</strong>
          {h.notes.map((n, i) => <div key={i} className="u-dyn-fg" style={{ '--dyn-fg': tone(n.level), fontSize: 13 }}>{n.level === 'ok' ? '✓' : n.level === 'bad' ? '✗' : '!'} {n.text}</div>)}
        </section>
      ) : null}
      {m?.requiresUserApproval ? (
        <section className="u-card u-bdc-warn" data-testid="ov-morning-approval">
          <strong>The morning check needs a decision</strong>
          <span className="u-muted" style={{ fontSize: 13 }}>Cleanup proposals, findings or sync conflicts are waiting.</span>
          <span><button type="button" className="u-ghost" onClick={() => go('workshop-sync')}>Open Workshop Sync</button></span>
        </section>
      ) : null}
    </div>
  )
}
