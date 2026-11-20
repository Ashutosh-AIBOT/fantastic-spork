import React, { useState } from 'react'
import type { PowerRow as Row } from '../../../../shared/contracts/collections'
import { useSuiteSlotUi } from '../../../../renderer/src/lib/suite-slots'
import { PowerRow } from './PowerRow'
import { GroupDomains } from './GroupDomains'
import { SiteList } from './SiteList'
import type { TreeNode } from './tree-model'
import type { ScrapingState } from './use-scraping'

const SEARCH_FROM = 25

/** The inside of one folder: what it is for, its files, and its folders. A folder that is a power has a switch; a folder with its own folders opens on click. */
export function FolderView({ node, path, rows, saving, projectId, scraping, onOpen, onToggle }: { node: TreeNode; path: string[]; rows: ReadonlyMap<string, Row>; saving: string | null; projectId: string; scraping: ScrapingState; onOpen: (path: string[]) => void; onToggle: (id: string, on: boolean) => void }): React.JSX.Element {
  const [q, setQ] = useState('')
  const domain = node.pw?.startsWith('domain-') ? Number(node.pw.slice(7)) : null
  const group = path[0] === 'domains-scrapper' && path.length === 2 && /^\d\d-/.test(node.n) ? Number(node.n.slice(0, 2)) : null
  const own = node.pw && domain === null ? rows.get(node.pw) : undefined
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const kids = (node.c ?? []).filter((c) => words.every((w) => `${c.n} ${c.p ?? ''}`.toLowerCase().includes(w)))
  return (
    <div data-testid="folder-view">
      <nav className="powers-crumbs" aria-label="Folder path">
        {['All-Scrapping', ...path].map((name, i) => <React.Fragment key={i}>{i > 0 ? <span aria-hidden> › </span> : null}<button type="button" onClick={() => onOpen(path.slice(0, i))}>{name}</button></React.Fragment>)}
      </nav>
      <h5>📁 {path.length ? node.n : 'All-Scrapping'}</h5>
      {node.p ? <p className="powers-hint">{node.p}</p> : null}
      {own ? <ul className="powers-list"><PowerRow row={own} saving={saving === own.id} meta={node.p} onToggle={(on) => onToggle(own.id, on)} /></ul> : null}
      {node.n === 'tester-website-scrapers' ? <button type="button" data-testid="open-scrapers" onClick={() => useSuiteSlotUi.getState().show({ suiteId: 'jobEngine', slot: 'controlPage', projectId })}>Open scraper control page</button> : null}
      {node.i ? <div className="powers-files" aria-label="What this suite does" data-testid="suite-info">{node.i.provides.map((x) => <span key={x}>✔ {x}</span>)}{node.i.permissions.map((x) => <span key={x}>🔑 {x}</span>)}</div> : null}
      {node.f?.length ? <div className="powers-files" aria-label="Files in this folder">{node.f.map((f) => <span key={f}>📄 {f}</span>)}</div> : null}
      {domain !== null ? <SiteList api={scraping.api} domain={domain} view={scraping.view} busy={scraping.busy} onToggle={(k, on) => void scraping.toggle(k, on)} /> : null}
      {group !== null ? <GroupDomains node={node} group={group} view={scraping.view} busy={scraping.busy} onOpen={(name) => onOpen([...path, name])} onToggle={(k, on) => void scraping.toggle(k, on)} /> : null}
      {node.c?.length && group === null ? (
        <>
          <h6 className="powers-inside">Inside this folder <span className="powers-count">{node.c.length}</span></h6>
          {node.c.length >= SEARCH_FROM ? <div className="powers-toolbar"><input aria-label="Search this folder" placeholder={`Search the ${node.c.length} folders`} value={q} onChange={(e) => setQ(e.target.value)} /></div> : null}
          {kids.length === 0 ? <p className="powers-empty">Nothing matches.</p> : null}
          <ul className="powers-list">
            {kids.map((c) => {
              const row = c.pw ? rows.get(c.pw) : undefined
              return row ? <PowerRow key={c.n} row={row} saving={saving === row.id} meta={c.p} onOpen={c.c ? () => onOpen([...path, c.n]) : undefined} onToggle={(on) => onToggle(row.id, on)} />
                : (
                  <li key={c.n} className="powers-row powers-folder" data-testid={`folder-${c.n}`}>
                    <span className="powers-icon" aria-hidden>{c.c ? '📁' : '📄'}</span>
                    <span className="powers-name"><button type="button" className="powers-open" disabled={!c.c && !c.f} onClick={() => onOpen([...path, c.n])}><b>{c.n}</b></button>{c.p ? <small className="powers-reason">{c.p}</small> : null}</span>
                    <span className="powers-count">{c.c ? `${c.c.length} folder${c.c.length === 1 ? '' : 's'}` : c.f ? `${c.f.length} file${c.f.length === 1 ? '' : 's'}` : ''}</span><span />
                  </li>
                )
            })}
          </ul>
        </>
      ) : null}
    </div>
  )
}
