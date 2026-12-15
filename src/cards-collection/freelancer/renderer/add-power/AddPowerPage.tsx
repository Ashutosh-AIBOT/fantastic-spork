import React, { useMemo, useState } from 'react'
import type { PowerRow as Row } from '../../../../shared/contracts/collections'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { FollowingFeed } from './FollowingFeed'
import { FolderView } from './FolderView'
import { PowerTree } from './PowerTree'
import { isBranchLoaded, loadBranch, nodeAt, onCount, ROOT } from './tree-model'
import { usePowers } from './use-powers'
import { cardScope } from './scope-api'
import { useScraping } from './use-scraping'

const START = ['suites-collection', 'full-control']

/**
 * Add Power: the folders of src/All-Scrapping (suites-collection, domains-scrapper, tester-website-scrapers, world-leaders) as a tree, the way they are on the disk,
 * with what is inside the folder you pick. A suite, a domain or a field of leaders has a switch; with it off Xomni tells you it is not added and does nothing there.
 */
export function AddPowerPage({ project }: { project: DashboardProject }): React.JSX.Element {
  const { view, loading, error, saving, reload, toggle } = usePowers(project.id)
  const api = useMemo(() => cardScope(project.id), [project.id])
  const scraping = useScraping(api, reload)
  const [tab, setTab] = useState<'powers' | 'news'>('powers')
  const [path, setPath] = useState<string[]>(START)
  const [open, setOpen] = useState<Set<string>>(new Set(['', 'suites-collection', 'suites-collection/full-control']))
  const [, setTreeTick] = useState(0)
  const rows = useMemo(() => new Map((view?.powers ?? []).map((p): [string, Row] => [p.id, p])), [view])
  const node = nodeAt(path)
  const total = onCount(ROOT, rows)
  // A large top-level branch (jobs/world scrapper) loads its full subtree on first open; the skeleton already shows its folders, and this re-renders once the chunk lands.
  const ensureBranch = (next: string[]): void => { const top = next[0]; if (top && !isBranchLoaded(top)) void loadBranch(top).then(() => setTreeTick((t) => t + 1), () => setTreeTick((t) => t + 1)) }
  const select = (next: string[]): void => { ensureBranch(next); setPath(next); setOpen((o) => new Set([...o, '', ...next.map((_, i) => next.slice(0, i + 1).join('/'))])) }
  const fold = (key: string): void => { ensureBranch(key.split('/').filter(Boolean)); setOpen((o) => { const n = new Set(o); if (n.has(key)) n.delete(key); else n.add(key); return n }) }
  return (
    <section className="ws-settings-section powers-page" aria-label="Add Power">
      <header className="ws-settings-head">
        <h4>Add Power</h4>
        <p>Switch on what this card may use. With a power off, Xomni tells you it is not added and does nothing on that site.</p>
      </header>
      <nav className="powers-crumbs" aria-label="Add Power views">
        <button type="button" aria-pressed={tab === 'powers'} onClick={() => setTab('powers')}>Powers</button>
        <button type="button" aria-pressed={tab === 'news'} onClick={() => setTab('news')}>What's new</button>
      </nav>
      {tab === 'news' ? <FollowingFeed projectId={project.id} refreshKey={scraping.view?.overrides} /> : <>
      <div className="powers-root" data-testid="all-scrapping-banner">
        <span aria-hidden>📁</span><b>All-Scrapping</b><span className="powers-hint">everything that collects information, as it is on the disk</span>
        {total ? <span className="powers-count">{total.on} of {total.total} powers on</span> : null}
      </div>
      {error || scraping.error ? <div className="powers-error" role="alert">{error ?? scraping.error} <button type="button" onClick={reload}>Try again</button></div> : null}
      <div className="powers-layout">
        <PowerTree selected={path.join('/')} open={open} rows={rows} onSelect={select} onToggle={fold} />
        <div className="powers-body">
          {loading && !view ? <p className="powers-empty" role="status">Loading powers…</p> : view ? (
            <>
              {!view.gated ? <p className="powers-note">Powers mode is off for this card, so every site works as before. Your first change here turns it on and keeps the sites you already use switched on.</p>
                : [...rows.values()].filter((p) => p.group !== 'domains' && p.group !== 'world-leaders').every((p) => p.state === 'not-added') ? <p className="powers-note">No powers are on. Xomni will not act on any website until you add one.</p> : null}
              {node ? <FolderView node={node} path={path} rows={rows} saving={saving} projectId={project.id} scraping={scraping} onOpen={select} onToggle={(id, on) => void toggle(id, on)} /> : <p className="powers-empty" role="status">Loading folder…</p>}
            </>
          ) : null}
        </div>
      </div>
      </>}
    </section>
  )
}
