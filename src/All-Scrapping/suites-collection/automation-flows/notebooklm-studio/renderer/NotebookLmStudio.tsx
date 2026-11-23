import React, { useEffect, useState } from 'react'
import { progressOf } from '../shared/plan'
import { NotebookForm } from './NotebookForm'
import { OutputsTab } from './OutputsTab'
import { PromptsTab } from './PromptsTab'
import { QueueTab } from './QueueTab'
import { SourcesTab } from './SourcesTab'
import { NL_CSS } from './style'
import { useStudio } from './store'

type Tab = 'sources' | 'outputs' | 'prompts' | 'queue' | 'notebook'
const TABS: ReadonlyArray<[Tab, string]> = [['sources', 'Sources'], ['outputs', 'Outputs'], ['prompts', 'Chat prompts'], ['queue', 'Queue'], ['notebook', 'Notebook']]
const HOME = 'https://notebooklm.google.com'

/** The NotebookLM production desk of one content card: notebooks on the left; for the chosen one, its sources, the outputs NotebookLM can make with their instructions, chat prompts for scripts and posts, and the production queue. The app prepares and opens; you press Generate in NotebookLM. */
export function NotebookLmStudio({ projectId, projectName, onOpenUrl, onClose }: { projectId: string; projectName: string; onOpenUrl?: (url: string) => void; onClose?: () => void }): React.JSX.Element {
  const { data, selected, load, select, addNotebook } = useStudio(); const [tab, setTab] = useState<Tab>('sources'); const [name, setName] = useState('')
  useEffect(() => { load(projectId) }, [projectId, load])
  const nb = data.notebooks.find((n) => n.id === selected) ?? null
  const open = (url: string): void => onOpenUrl?.(url)
  return (
    <div className="nl" data-testid="notebooklm-studio">
      <style>{NL_CSS}</style>
      <aside className="nl-side" aria-label="Notebooks">
        <div className="nl-brand"><span aria-hidden style={{ fontSize: 22 }}>📓</span><span>NotebookLM Studio<small>{projectName}</small></span></div>
        {data.notebooks.map((n) => <button key={n.id} type="button" data-testid="notebook" className={`nl-nb${n.id === selected ? ' on' : ''}`} onClick={() => select(n.id)}><span>{n.name}</span><small>{progressOf(data.jobs.filter((j) => j.notebookId === n.id)).total} · {n.sources.length}</small></button>)}
        <form onSubmit={(e) => { e.preventDefault(); addNotebook({ name }); setName(''); setTab('notebook') }} style={{ display: 'grid', gap: 6, marginTop: 8 }}><input aria-label="New notebook name" placeholder="New notebook name" value={name} onChange={(e) => setName(e.target.value)} /><button type="submit" className="nl-btn primary">+ New notebook</button></form>
        <p className="nl-empty" style={{ padding: '8px 4px', fontSize: 12 }}>Counts: outputs · sources</p>
      </aside>
      <section className="nl-main">
        <header className="nl-head"><div className="grow"><h2>{nb ? nb.name : 'NotebookLM Studio'}</h2>{nb?.topic ? <small className="nl-empty">{nb.topic}</small> : null}</div>
          <button type="button" className="nl-btn primary" data-testid="open-notebooklm" onClick={() => open(nb?.url || HOME)}>{nb?.url ? 'Open this notebook' : 'Open NotebookLM'}</button>{onClose ? <button type="button" className="nl-btn" onClick={onClose}>Close</button> : null}</header>
        {nb ? (
          <>
            <nav className="nl-tabs" role="tablist" aria-label="Studio">{TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={`nl-tab${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</nav>
            <div className="nl-body">
              {tab === 'sources' ? <SourcesTab nb={nb} /> : tab === 'outputs' ? <OutputsTab nb={nb} onQueued={() => setTab('queue')} /> : tab === 'prompts' ? <PromptsTab nb={nb} /> : tab === 'queue' ? <QueueTab nb={nb} onOpen={open} /> : <NotebookForm nb={nb} />}
            </div>
          </>
        ) : <div className="nl-body"><section className="nl-box"><h3>Start with a notebook</h3><p className="nl-sub">One notebook for each topic you make content about. Add its sources, choose the outputs, and follow the queue in NotebookLM. Name your first notebook on the left.</p></section></div>}
      </section>
    </div>
  )
}
