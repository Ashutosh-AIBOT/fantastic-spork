import React, { useState } from 'react'
import type { ScraperRun } from '../../../../shared/contracts/ipc'
import { clock } from './format'

const MARK: Record<string, string> = { ok: '✅', empty: '◻️', error: '❌', blocked: '⛔' }

/** Every read of this website (the last 50), newest first: when, what happened, how it was read, items, new items, time and the reason. */
export function LogsTab({ runs }: { runs: ScraperRun[] }): React.JSX.Element {
  const [only, setOnly] = useState('all')
  const shown = runs.filter((r) => only === 'all' || (only === 'bad' ? r.outcome !== 'ok' : r.outcome === only))
  const copy = (): void => { void navigator.clipboard?.writeText(shown.map((r) => `${new Date(r.at).toISOString()}\t${r.outcome}\t${r.rung ?? '-'}\t${r.items}\t${r.newItems}\t${r.durationMs}ms\t${r.reason ?? ''}`).join('\n')).catch(() => undefined) }
  return (
    <div className="nk-tab" data-testid="wc-logs">
      <h3 className="nk-h3">🕷️ Logs <small>({runs.length})</small></h3>
      <div className="powers-toolbar">
        <select aria-label="Show" value={only} onChange={(e) => setOnly(e.target.value)}><option value="all">All reads</option><option value="ok">Worked</option><option value="bad">Not worked</option><option value="blocked">Blocked</option></select>
        <button type="button" onClick={copy}>Copy</button>
      </div>
      {shown.length === 0 ? <p className="nk-empty">{runs.length === 0 ? 'No reads yet. Switch it on or press Run now.' : 'Nothing matches.'}</p> : (
        <ol className="nk-logs">{shown.map((r) => (
          <li key={r.at} data-testid="wc-log-row">
            <div className="nk-log-head"><b>{MARK[r.outcome]} {clock(r.at)}</b><span>{r.rung ?? 'no rung'}</span><span>{r.items} read · {r.newItems} new</span><span>{(r.durationMs / 1000).toFixed(1)} s</span></div>
            {r.reason ? <p className={r.outcome === 'ok' ? 'nk-note' : 'nk-error'}>{r.reason}</p> : null}
          </li>))}
        </ol>)}
    </div>
  )
}
