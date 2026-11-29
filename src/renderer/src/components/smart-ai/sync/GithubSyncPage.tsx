import React, { useCallback, useEffect, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { REPO_KEYS, RETENTION, reportLine, type RepoKey, type SyncView } from '../../../../../shared/github-sync'

const REPO_TEXT: Record<RepoKey, { title: string; about: string }> = {
  public: { title: 'Public data', about: 'News, company and event items: title, short snippet, link. Public, readable by anyone.' },
  jobs: { title: 'Jobs & leads', about: 'Jobs and leads of all cards in one repo, one file a day. Public.' },
  private: { title: 'Private logs', about: 'Your activity logs, work journal, analyses and kept answers. Private repo, and sealed (encrypted) before they leave.' },
  research: { title: 'Research', about: 'Finished deep-research answers with their question, one file a day. Private repo, sealed. Kept in the app too.' }
}
const MODE_KEY: Record<RepoKey, 'news' | 'jobs' | 'logs' | 'research'> = { public: 'news', jobs: 'jobs', private: 'logs', research: 'research' }
const PRIV = (k: RepoKey): boolean => k === 'private' || k === 'research'
const kb = (n: number): string => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`)

/** Scraper Controller → GitHub & cleaning: what is pushed where, the owner's approval per repo, the rules, and the daily report. Nothing is pushed until a repo is approved here. */
export function GithubSyncPage(): React.JSX.Element {
  const [v, setV] = useState<SyncView | null>(null); const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  const load = useCallback(() => { void window.api?.collections?.githubSyncState?.().then((r) => { if (r?.ok) setV(r.value); else if (r) setMsg(r.error) }).catch(() => undefined) }, [])
  useEffect(() => { load() }, [load])
  const set = async (p: Record<string, unknown>): Promise<void> => { const r = await window.api?.collections?.githubSyncSet?.(p); if (r && !r.ok) setMsg(r.error); load() }
  const run = async (): Promise<void> => { setBusy(true); setMsg(null); const r = await window.api?.collections?.githubSyncRun?.(); setBusy(false); setMsg(r?.ok ? reportLine(r.value) : r?.error ?? null); load() }
  const create = async (k: RepoKey): Promise<void> => { const r = await window.api?.collections?.githubSyncCreateRepo?.(k); setMsg(r?.ok ? (r.value.created ? `Created ${r.value.repo}.` : `${r.value.repo} already exists.`) : r?.error ?? null) }
  const s = v?.settings
  return (
    <div data-testid="github-sync" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="GitHub & cleaning" subtitle="Once a day: push what is old enough, check it arrived, then clean the local raw data. Nothing leaves until you switch it on and approve each repo." />
      {msg ? <p role="status" className="u-muted" data-testid="gs-msg">{msg}</p> : null}
      {s ? <>
        <section className="xs-sec" aria-label="Switch"><label className="sc-head"><input type="checkbox" role="switch" checked={s.enabled} data-testid="gs-enabled" onChange={(e) => void set({ enabled: e.target.checked })} /><b>Daily sync and cleaning</b><span className={`rc-badge ${s.enabled ? 'sc-on' : ''}`}>{s.enabled ? 'ON' : 'OFF'}</span></label>
          <p className="u-muted">Runs after <input aria-label="Daily time" className="rc-select rc-num" defaultValue={s.pushTime} data-testid="gs-time" onBlur={(e) => void set({ pushTime: e.target.value })} /> (a laptop that was off catches up). Each repo lives on its own account (shown on the repo); sign in to each once with <code>gh auth login</code>. The token is read from your GitHub sign-in when needed and is never saved by the app.</p>
          <div className="xs-bar"><button type="button" className="cx-mode" disabled={busy} data-testid="gs-run" onClick={() => void run()}>{busy ? 'Running…' : 'Run now'}</button><span className="u-muted">{v!.pushedFiles} files pushed so far ({kb(v!.pushedBytes)}) · {v!.outbox} waiting in the local outbox</span></div></section>
        {REPO_KEYS.map((k) => (
          <section key={k} className="xs-sec" aria-label={REPO_TEXT[k].title} data-testid={`gs-repo-${k}`}>
            <label className="sc-head"><input type="checkbox" role="switch" checked={s.approved[k]} data-testid={`gs-approve-${k}`} onChange={(e) => void set({ approved: { [k]: e.target.checked } })} /><b>{REPO_TEXT[k].title}</b><span className="rc-badge">{s.accounts[k]}/{s.repos[k]} · {k === 'private' || k === 'research' ? 'private' : 'public'}</span></label>
            <p className="u-muted">{REPO_TEXT[k].about}</p>
            <div className="xs-bar"><label className="rc-check">How: <select className="rc-select" aria-label={`How to push ${k}`} data-testid={`gs-mode-${k}`} value={s.mode[MODE_KEY[k]]} onChange={(e) => void set({ mode: { [MODE_KEY[k]]: e.target.value } })}><option value={PRIV(k) ? 'encrypted' : 'plain'}>{PRIV(k) ? 'Encrypted (only you can read)' : 'Plain (anyone can read)'}</option><option value={PRIV(k) ? 'plain' : 'encrypted'}>{PRIV(k) ? 'Plain text (private repo)' : 'Encrypted'}</option><option value="off">Do not push</option></select></label>
              <button type="button" className="cx-mode" data-testid={`gs-create-${k}`} onClick={() => void create(k)}>Create this repo on GitHub</button></div>
          </section>))}
        <section className="xs-sec" aria-label="Rules"><h3>The rules</h3>
          <ul className="rc-list"><li>Jobs, leads and news that match your goals stay on this laptop {RETENTION.related} days, then go to GitHub. The others go after {RETENTION.other} days.</li><li>Important news and critical learning is pushed at once and kept for all time here too, with the time it was added.</li><li>Logs, analyses and kept chat answers go to the private repo, sealed. Deep research and chats are not pushed raw.</li><li>Local raw data of a day is removed only after every file of that day was read back from GitHub. With no sign-in, no approval or no network, nothing is removed.</li><li>Keys, tokens, passwords, cookies and resumes never leave.</li></ul>
          <label className="rc-check"><input type="checkbox" checked={s.cleanScraperHistory} data-testid="gs-clean" onChange={(e) => void set({ cleanScraperHistory: e.target.checked })} /> Clean the scrapers' old day files after they are on GitHub</label></section>
        <section className="xs-sec" aria-label="Reports" data-testid="gs-reports"><h3>Daily reports</h3>
          {v!.reports.length ? <ul className="rc-list">{v!.reports.map((r) => <li key={r.day} className="rc-task" data-testid={`gs-report-${r.day}`}><span className="rc-badge">{r.day}</span><span>{reportLine(r)}<small className="u-muted"> · {r.note}{r.errors[0] ? ` · ${r.errors[0]}` : ''}{r.waiting[0] ? ` · waiting: ${r.waiting[0].why}` : ''}</small></span></li>)}</ul> : <p className="u-muted">No run yet.</p>}</section>
      </> : <p className="u-muted">Loading…</p>}
    </div>
  )
}
