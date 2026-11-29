import React, { useCallback, useEffect, useState } from 'react'
import type { LaneAct, LaneBranch, LaneState, LaneTicket } from '../../../../../shared/agent-lane'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'

const LABEL: Record<LaneTicket['status'], string> = { proposed: 'waiting for you', approved: 'approved', rejected: 'rejected', running: 'running…', committed: 'committed, ready to review', dropped: 'dropped' }
const copy = (t: string): void => { void navigator.clipboard?.writeText(t) }
const wt = (b: LaneBranch, tickets: LaneTicket[]): string => `~/.cosmic/agent-lane/worktree/${tickets.find((t) => t.branch === b.branch)?.id ?? ''}`
const CD = 'cd ~/Desktop/Orbit-Dashboards/Cosmic-Browser'

/**
 * The agent lane, for the owner: the kill switch (off by default), tickets to approve, and the agent branches to review.
 * Nothing here merges, pushes or deletes: the page only hands over the commands to run yourself.
 */
export function AgentLanePage(): React.JSX.Element {
  const [s, setS] = useState<LaneState | null>(null); const [err, setErr] = useState('')
  const [title, setTitle] = useState(''); const [why, setWhy] = useState('')
  const load = useCallback(() => { void window.api?.collections?.agentLaneState?.().then((r) => { if (r?.ok) setS(r.value); else if (r) setErr(r.error) }).catch(() => undefined) }, [])
  useEffect(load, [load])
  const running = s?.tickets.some((t) => t.status === 'running')
  useEffect(() => { if (!running) return; const t = setInterval(load, 5000); return () => clearInterval(t) }, [running, load])
  const act = (a: LaneAct): void => { setErr(''); void window.api.collections.agentLaneAct(a).then((r) => { if (r.ok) { setS(r.value); if (a.action === 'propose') { setTitle(''); setWhy('') } } else setErr(r.error) }).catch((e) => setErr(String(e))) }
  if (!s) return <div data-testid="agent-lane" className="u-text xs-page"><PageHeader icon={<LayersIcon size={20} />} title="Agent lane" /><p className="u-muted">Loading…</p></div>
  return (
    <div data-testid="agent-lane" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="Agent lane · code improvements you approve" />
      <section className="xs-sec">
        <p className="u-muted">An agent may improve this app's code only on its own branch, in its own folder. Every change must pass typecheck and all tests before it is committed. <b>It never merges, pushes or restarts the app: you merge it yourself.</b></p>
        {!s.available ? <p role="alert" data-testid="lane-unavailable">{s.reason}</p> : null}
        <label className="xs-bar"><input type="checkbox" role="switch" className="toggle" data-testid="lane-switch" checked={s.enabled} disabled={!s.available} onChange={() => act({ action: 'enable', on: !s.enabled })} /> The agent lane is <b>{s.enabled ? 'on' : 'off'}</b>{s.failStreak ? ` · ${s.failStreak} failed ticket(s) in a row (it switches itself off after 3)` : ''}</label>
        {err ? <p role="alert" data-testid="lane-error">{err}</p> : null}
      </section>
      <section className="xs-sec" aria-label="Tickets">
        <h3>Tickets (you approve each one; at most {s.maxPerDay} a day)</h3>
        <form className="xs-bar" onSubmit={(e) => { e.preventDefault(); act({ action: 'propose', title, why }) }}>
          <input className="input" aria-label="Ticket title" data-testid="lane-title" placeholder="What should change?" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="input" aria-label="Ticket reason" data-testid="lane-why" placeholder="Why (what is wrong today?)" value={why} onChange={(e) => setWhy(e.target.value)} />
          <button type="submit" className="btn btn-primary btn-sm" data-testid="lane-propose" disabled={!title.trim() || !why.trim()}>Propose</button>
        </form>
        {s.tickets.length === 0 ? <p className="u-muted">No tickets yet.</p> : null}
        {s.tickets.map((t) => (
          <div key={t.id} className="xs-kpi" data-testid="lane-ticket">
            <b>{t.id} · {t.title}</b><span className="u-muted">{t.why}</span>
            <span data-testid="lane-ticket-status">{LABEL[t.status]}</span>
            {t.note ? <span className="u-muted">{t.note}</span> : null}
            <span className="pa-actions">
              {t.status === 'proposed' ? <><button type="button" className="pa-info-btn" data-testid="lane-approve" onClick={() => act({ action: 'approve', id: t.id })}>Approve</button><button type="button" className="pa-info-btn" data-testid="lane-reject" onClick={() => act({ action: 'reject', id: t.id })}>Reject</button></> : null}
              {t.status === 'approved' ? <button type="button" className="pa-info-btn" data-testid="lane-run" disabled={!s.enabled} title={s.enabled ? 'Start the agent on this ticket' : 'Switch the lane on first'} onClick={() => act({ action: 'run', id: t.id })}>Run</button> : null}
            </span>
          </div>
        ))}
      </section>
      <section className="xs-sec" aria-label="Branches">
        <h3>Agent branches to review (at most {s.maxBranches} unmerged)</h3>
        {s.branches.length === 0 ? <p className="u-muted">No agent branches yet.</p> : null}
        {s.branches.map((b) => (
          <div key={b.branch} className="xs-kpi" data-testid="lane-branch">
            <b>{b.branch}</b><span className="u-muted">{b.subject}</span>
            <span>{b.ahead === 0 ? 'already merged' : `${b.ahead} commit(s) not merged`} · {b.stat || 'no changes'}</span>
            <details><summary>{b.files.length} file(s)</summary><ul>{b.files.map((f) => <li key={f}>{f}</li>)}</ul></details>
            <span className="pa-actions">
              <button type="button" className="pa-info-btn" data-testid="lane-copy-review" onClick={() => copy(`${CD} && git diff main...${b.branch}`)}>Copy review command</button>
              <button type="button" className="pa-info-btn" data-testid="lane-copy-merge" disabled={b.ahead === 0} onClick={() => copy(`${CD} && git checkout main && git merge --no-ff ${b.branch}`)}>Copy merge command</button>
              <button type="button" className="pa-info-btn" data-testid="lane-copy-discard" onClick={() => copy(`${CD} && git worktree remove --force ${wt(b, s.tickets)}; git branch -D ${b.branch}`)}>Copy discard command</button>
            </span>
          </div>
        ))}
      </section>
    </div>
  )
}
