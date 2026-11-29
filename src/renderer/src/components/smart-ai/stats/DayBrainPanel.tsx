import React, { useCallback, useEffect, useState } from 'react'
import type { DayBrainActReq, DayBrainView } from '../../../../../shared/day-brain'

const ENGINES: Array<[DayBrainView['engine'], string]> = [['hermes', 'Hermes'], ['agy', 'AGY'], ['claude', 'Claude Code'], ['openclaw', 'OpenClaw']]

/** The day brain's switch: off by default. When on, once a day at the chosen time an agent reads the news and drafts the plan (drafts only; you approve in Goals mode). */
export function DayBrainPanel(): React.JSX.Element {
  const [v, setV] = useState<DayBrainView | null>(null); const [err, setErr] = useState('')
  const load = useCallback(() => { void window.api?.collections?.dayBrainState?.().then((r) => { if (r?.ok) setV(r.value) }).catch(() => undefined) }, [])
  useEffect(load, [load])
  useEffect(() => { if (!v?.running) return; const t = setInterval(load, 5000); return () => clearInterval(t) }, [v?.running, load])
  const act = (a: DayBrainActReq): void => { setErr(''); void window.api.collections.dayBrainAct(a).then((r) => { if (r.ok) setV(r.value); else setErr(r.error) }).catch((e) => setErr(String(e))) }
  if (!v) return <section className="xs-sec" data-testid="xs-daybrain" aria-label="Day brain"><h3>Day brain</h3><p className="u-muted">Loading…</p></section>
  return (
    <section className="xs-sec" data-testid="xs-daybrain" aria-label="Day brain">
      <h3>Day brain (automatic morning draft)</h3>
      <p className="u-muted">When on, once a day at the time below (or when the laptop wakes after it), the chosen agent reads the scraped news and drafts today's plan. It only writes drafts: nothing is scheduled or changed until you open <b>Goals</b> and click. It uses {v.maxRunsPerDay} agent runs a day, waits while the laptop is on battery, busy or low on memory, and never retries in a loop.</p>
      <label className="xs-bar"><input type="checkbox" role="switch" className="toggle" data-testid="daybrain-switch" checked={v.enabled} onChange={() => act({ action: 'enable', on: !v.enabled })} /> The day brain is <b>{v.enabled ? 'on' : 'off'}</b></label>
      <div className="xs-bar">
        <label>Time <input type="time" className="input" data-testid="daybrain-time" value={v.time} onChange={(e) => e.target.value && act({ action: 'setTime', time: e.target.value })} /></label>
        <label>Agent <select className="select" data-testid="daybrain-engine" value={v.engine} onChange={(e) => act({ action: 'setEngine', engine: e.target.value as DayBrainView['engine'] })}>{ENGINES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <button type="button" className="pa-info-btn" data-testid="daybrain-run" disabled={v.running} onClick={() => act({ action: 'runNow' })}>{v.running ? 'Running…' : 'Run now'}</button>
      </div>
      <p className="u-muted" data-testid="daybrain-status">Today: {v.runs}/{v.maxRunsPerDay} agent runs used · {v.draft?.text ? 'a draft plan is ready (open Xomni → Goals)' : 'no draft yet'}{v.waiting ? ` · waiting: ${v.waiting}` : ''}</p>
      {v.proposal ? (
        <div className="xs-sec" data-testid="daybrain-proposal" role="group" aria-label="Proposed re-plan">
          <b>Proposed re-plan</b><p className="u-muted">{v.proposal.reason}. Nothing changes until you accept.</p>
          <ol className="rc-list">{v.proposal.tasks.map((t, i) => <li key={`${i}-${t.title}`}>{t.title} · {t.minutes} min</li>)}</ol>
          <div className="xs-bar"><button type="button" className="cx-mode on" data-testid="daybrain-accept" onClick={() => act({ action: 'acceptProposal' })}>Use this plan</button><button type="button" className="cx-mode" data-testid="daybrain-dismiss" onClick={() => act({ action: 'dismissProposal' })}>Keep the morning plan</button></div>
        </div>
      ) : null}
      <div className="xs-bar"><button type="button" className="cx-mode" data-testid="daybrain-cancel" disabled={v.running} onClick={() => { if (window.confirm('Cancel today\'s plan? Open tasks are marked missed (nothing is deleted).')) act({ action: 'cancelToday' }) }}>Cancel today's plan</button></div>
      {v.lastError ? <p role="alert" data-testid="daybrain-error">Last problem: {v.lastError}</p> : null}
      {err ? <p role="alert" data-testid="daybrain-act-error">{err}</p> : null}
    </section>
  )
}
