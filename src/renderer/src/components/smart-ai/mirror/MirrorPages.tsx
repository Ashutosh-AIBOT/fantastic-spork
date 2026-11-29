import React, { useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import type { ImproveStatus } from '../../../../../shared/mirror'
import { AnalysisBody, ImprovementList } from './AnalysisBody'
import { useMirror } from './use-mirror'

/** Orbit Mirror → Today analysis: the latest analysis, the suggested improvements for you, and a way to run it now. */
export function MirrorTodayPage(): React.JSX.Element {
  const { personId, view, day, setDay, reload, error } = useMirror(); const [busy, setBusy] = useState(false); const [hide, setHide] = useState(true); const [err, setErr] = useState<string | null>(null)
  const run = async (agent: boolean): Promise<void> => { setBusy(true); setErr(null); const r = await window.api?.collections?.mirrorRun?.({ personId, agent }); setBusy(false); if (r && !r.ok) setErr(r.error); setDay(null); reload() }
  const mark = async (id: string, status: ImproveStatus): Promise<void> => { const r = await window.api?.collections?.mirrorMark?.({ personId, id, status }); if (r && !r.ok) setErr(r.error); reload() }
  const list = (view?.improvements ?? []).filter((i) => !hide || i.status === 'new' || i.status === 'doing').sort((a, b) => b.addedAt - a.addedAt)
  return (
    <div data-testid="mirror-today" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="Today analysis" subtitle="Orbit Mirror looks at your day: what was used, what broke and when, and what to improve." actions={<><button type="button" className="cx-mode" disabled={busy} data-testid="mi-run" onClick={() => void run(false)}>Analyse now</button><button type="button" className="cx-mode" disabled={busy} data-testid="mi-run-agent" onClick={() => void run(true)}>With the agent</button></>} />
      {error || err ? <p role="alert" className="u-muted">{error ?? err}</p> : null}
      {view && view.days.length > 1 ? <select aria-label="Day" className="rc-select" data-testid="mi-day" value={day ?? view.day ?? ''} onChange={(e) => setDay(e.target.value)}>{view.days.map((d) => <option key={d} value={d}>{d}</option>)}</select> : null}
      {view?.analysis ? <AnalysisBody a={view.analysis} /> : <p className="u-muted" data-testid="mi-none">No day has been analysed yet. It runs by itself after {view?.settings.time ?? '23:30'}; or press "Analyse now".</p>}
      <section className="xs-sec" aria-label="Improvements"><h3>Suggested improvements</h3>
        <label className="rc-check"><input type="checkbox" checked={hide} data-testid="im-hide" onChange={(e) => setHide(e.target.checked)} /> Hide the ones already done or ignored</label>
        {list.length ? <ImprovementList list={list} onMark={(id, s) => void mark(id, s)} /> : <p className="u-muted" data-testid="im-empty">Nothing to do. What is already done is never suggested again.</p>}</section>
    </div>
  )
}

/** Orbit Mirror → History: every analysed day, newest first; open one to read it. */
export function MirrorHistoryPage(): React.JSX.Element {
  const { view, day, setDay, error } = useMirror()
  return (
    <div data-testid="mirror-history" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="History" subtitle="Every analysed day, with what was suggested then." />
      {error ? <p role="alert" className="u-muted">{error}</p> : null}
      {view && view.days.length === 0 ? <p className="u-muted" data-testid="mh-empty">Nothing has been analysed yet.</p> : null}
      <ul className="rc-list">{view?.days.map((d) => <li key={d} data-testid={`mh-${d}`}><button type="button" className="cx-mode" aria-pressed={view.day === d && day === d} onClick={() => setDay(d)}>{d}</button><small className="u-muted"> {view.improvements.filter((i) => i.day === d).length} improvements suggested that day</small></li>)}</ul>
      {day && view?.analysis?.day === day ? <><AnalysisBody a={view.analysis} /><ImprovementList list={view.improvements.filter((i) => i.day === day)} onMark={() => undefined} /></> : null}
    </div>
  )
}
