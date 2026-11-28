import React, { useMemo, useState } from 'react'
import { DEFAULT_RULE, tri, type Rule } from '../../../../../shared/scraping'
import type { ScrapingSite } from '../../../../../shared/contracts/collections'
import { GroupDomains } from '../../add-power/GroupDomains'
import { SiteList } from '../../add-power/SiteList'
import { globalScope } from '../../add-power/scope-api'
import { TriSwitch } from '../../add-power/TriSwitch'
import { nodeAt } from '../../add-power/tree-model'
import { ContactSetting } from './ContactSetting'
import { ReaderCandidates } from './ReaderCandidates'
import { ScheduleChip } from './ScheduleChip'
import { ScheduleMachine } from './ScheduleMachine'
import { useScraping } from '../../add-power/use-scraping'

const ago = (t: number | null): string => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }
const at = (t: number): string => new Date(t).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })

/** Global Settings → Domain scrapers: which websites the app reads at all (all, a domain, a group, or single sites), and how each one is doing. */
export function DomainScrapersTab(): React.JSX.Element {
  const api = useMemo(globalScope, [])
  const s = useScraping(api)
  const [group, setGroup] = useState<string | null>(null)
  const [domain, setDomain] = useState<number | null>(null)
  const [tick, setTick] = useState(0)
  const [running, setRunning] = useState<string | null>(null)
  const groups = (nodeAt(['domains-scrapper'])?.c ?? []).filter((c) => /^\d\d-/.test(c.n))
  const node = group ? groups.find((g) => g.n === group) : undefined
  const dom = domain !== null ? node?.c?.find((c) => Number(c.pw?.slice(7)) === domain) : undefined
  const total = Object.values(s.view?.groups ?? {}).reduce((a, c) => ({ on: a.on + c.on, total: a.total + c.total }), { on: 0, total: 0 })
  const runNow = async (id: string): Promise<void> => { setRunning(id); try { await window.api.websiteScrapers.run(id) } finally { setRunning(null); setTick((n) => n + 1) } }
  const sched = s.view?.schedules ?? {}
  const setRule = async (key: string, rule: Rule | null): Promise<void> => { await window.api.websiteScrapers.setRule(key, rule); s.reload(); setTick((n) => n + 1) }
  const groupRule = (g: number): { rule: Rule; own: boolean } => ({ rule: sched[`g:${String(g).padStart(2, '0')}`] ?? sched['*'] ?? DEFAULT_RULE, own: Boolean(sched[`g:${String(g).padStart(2, '0')}`]) })
  const domainRule = (g: number, d: number): { rule: Rule; from: 'default' | 'group' | 'domain'; own: boolean } => {
    const gk = `g:${String(g).padStart(2, '0')}`; const dk = `d:${String(d).padStart(3, '0')}`
    const r = sched[dk] ? { rule: sched[dk], from: 'domain' as const } : sched[gk] ? { rule: sched[gk], from: 'group' as const } : { rule: sched['*'] ?? DEFAULT_RULE, from: 'default' as const }
    return { ...r, own: Boolean(sched[dk]) }
  }
  const extra = (site: ScrapingSite): React.ReactNode => site.run ? (
    <small className="powers-reason" data-testid={`run-${site.id}`}>
      {site.run.running ? 'Reading now…' : `Last read ${ago(site.run.at)} · ${site.run.items} items · ${site.run.health}`}{site.on ? ` · next ${at(site.run.nextRunAt)}` : ''}
      {site.run.reason && site.run.health !== 'healthy' ? ` · ${site.run.reason}` : ''}{' '}
      {site.rule ? <ScheduleChip label={site.id} rule={site.rule} from={site.rule.from} own={site.rule.from === 'site'} onSave={(r) => setRule(`s:${site.id}`, r)} /> : null}{' '}
      <button type="button" className="powers-open" disabled={running === site.id || site.run.running} onClick={() => void runNow(site.id)}>{running === site.id ? 'Reading…' : 'Run now'}</button>
    </small>
  ) : null
  return (
    <section className="powers-page" data-testid="domain-scrapers-tab" aria-label="Domain scrapers">
      <header>
        <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text)' }}>🕸️ Domain scrapers</h3>
        <p className="powers-hint">Switch on what the app reads in the background: all of it, a group, a domain or single websites. Each website is read about once a day to start (more when it has news often, less when it does not), politely (robots.txt, one request every 2 seconds per site). Nothing is read until you switch it on. Cards then follow what they need in Add Power.</p>
      </header>
      <div className="powers-root"><span aria-hidden>🕸️</span><b>{total.on} of {total.total} websites on</b>{s.view?.paused ? <span className="powers-pill powers-pill--warn">All reading is paused</span> : null}
        <button type="button" data-testid="pause-all" onClick={() => void window.api.websiteScrapers.pauseAll(!s.view?.paused).then(() => s.reload())}>{s.view?.paused ? 'Resume reading' : 'Pause all reading'}</button></div>
      <ContactSetting onChange={() => setTick((n) => n + 1)} />
      <ScheduleMachine rule={sched['*'] ?? DEFAULT_RULE} own={Boolean(sched['*'])} refreshKey={`${tick}${JSON.stringify(sched)}${s.view?.paused}`} onSave={(r) => setRule('*', r)} />
      <ReaderCandidates refreshKey={`${tick}${JSON.stringify(s.view?.overrides)}`} />
      {s.error ? <div className="powers-error" role="alert">{s.error}</div> : null}
      <nav className="powers-crumbs" aria-label="Where you are">
        <button type="button" onClick={() => { setGroup(null); setDomain(null) }}>Groups</button>
        {node ? <><span aria-hidden> › </span><button type="button" onClick={() => setDomain(null)}>{node.n.replace(/^\d+-/, '').replace(/-/g, ' ')}</button></> : null}
        {dom ? <><span aria-hidden> › </span><span>{dom.n.replace(/^\d+-/, '').replace(/-/g, ' ')}</span></> : null}
      </nav>
      {!node ? (
        <ul className="powers-list" data-testid="scraper-groups">
          {groups.map((g, i) => (
            <li key={g.n} className="powers-row" data-testid={`group-${i + 1}`}>
              <span className="powers-icon" aria-hidden>📁</span>
              <span className="powers-name"><button type="button" className="powers-open" onClick={() => setGroup(g.n)}><b>{g.n.replace(/^\d+-/, '').replace(/-/g, ' ')}</b> ▸</button></span>
              <ScheduleChip label={`g${i + 1}`} rule={groupRule(i + 1).rule} from="group" own={groupRule(i + 1).own} onSave={(r) => setRule(`g:${String(i + 1).padStart(2, '0')}`, r)} />
              <span className="powers-count">{s.view?.groups[i + 1] ? `${s.view.groups[i + 1].on} of ${s.view.groups[i + 1].total}` : ''}</span>
              <TriSwitch state={tri(s.view?.groups[i + 1])} label={`${g.n} websites`} disabled={s.busy} onChange={(on) => void s.toggle(`g:${String(i + 1).padStart(2, '0')}`, on)} />
            </li>
          ))}
        </ul>
      ) : domain === null ? (
        <GroupDomains node={node} group={groups.indexOf(node) + 1} view={s.view} busy={s.busy} extra={(n) => { const r = domainRule(groups.indexOf(node) + 1, n); return <ScheduleChip label={`d${n}`} rule={r.rule} from={r.from} own={r.own} onSave={(x) => setRule(`d:${String(n).padStart(3, '0')}`, x)} /> }} onOpen={(n) => setDomain(Number(n.slice(0, 3)))} onToggle={(k, on) => void s.toggle(k, on)} />
      ) : (
        <SiteList api={api} domain={domain} view={s.view} busy={s.busy} extra={extra} refreshKey={tick} onToggle={(k, on) => void s.toggle(k, on)} />
      )}
    </section>
  )
}
