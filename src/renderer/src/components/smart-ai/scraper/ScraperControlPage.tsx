import React, { useEffect, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { SYSTEM_ID, type FamilyId } from '../../../../../shared/scraper-control'
import { FamilyCard } from './FamilyCard'
import { useControl } from './use-control'

/** Scraper Controller → Control: one switch per family for this profile, who it may read from, and when its agent learns. */
export function ScraperControlPage(): React.JSX.Element {
  const { personId, view, set, error } = useControl()
  const [people, setPeople] = useState<Array<{ id: string; name: string }>>([])
  const [times, setTimes] = useState(''); const [budget, setBudget] = useState('')
  const [last, setLast] = useState<{ agent?: string; tokens?: number } | null>(null)
  useEffect(() => { void window.api?.collections?.deskList?.({ personId, limit: 1 }).then((r) => { if (r?.ok) setLast(r.value.last) }).catch(() => undefined) }, [personId, view?.control.learning.agent])
  useEffect(() => { void window.api?.people?.list?.().then((r) => { if (r?.ok) setPeople(r.value.people.map((p) => ({ id: p.id, name: p.name }))) }).catch(() => undefined) }, [])
  useEffect(() => { if (view) { setTimes(view.control.learning.times.join(', ')); setBudget(String(view.control.learning.tokenBudget)) } }, [view?.control.learning.times.join(','), view?.control.learning.tokenBudget])
  const sources = [...people.filter((p) => p.id !== personId), ...(personId === SYSTEM_ID ? [] : [{ id: SYSTEM_ID, name: 'WorldEScrapers (the scrapers\' own profile)' }])]
  return (
    <div data-testid="scraper-control" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="Scraper Controller" subtitle="Switch on only what helps this profile's goals. Nothing is read for you until a switch is on." />
      {error ? <p role="alert" className="u-muted">{error}</p> : null}
      {view?.families.map((f) => <FamilyCard key={f.id} f={f} onToggle={(on) => void set({ families: { [f.id as FamilyId]: on } })} />)}
      <section className="xs-sec" aria-label="Access" data-testid="sc-grants">
        <h3>Read from other profiles</h3>
        <p className="u-muted">If you tick a profile, your agent may check, filter and keep what that profile's switched-on scrapers found, but only what matters to your goals. Untick to stop; what was kept stays.</p>
        {sources.map((p) => <label key={p.id} className="rc-check"><input type="checkbox" checked={view?.control.grants.includes(p.id) ?? false} data-testid={`sc-grant-${p.id}`} onChange={(e) => void set({ grants: e.target.checked ? [...(view?.control.grants ?? []), p.id] : (view?.control.grants ?? []).filter((x) => x !== p.id) })} /> {p.name}</label>)}
      </section>
      {view ? <section className="xs-sec" aria-label="Learning">
        <h3>When the agent learns</h3>
        <p className="u-muted">At these times the agent goes through what was collected since the last time, keeps what is important, and writes it to the Knowledge Desk. It stops when the day's token budget is used.</p>
        <div className="xs-bar"><input aria-label="Learning times" data-testid="sc-times" className="rc-select rc-grow" value={times} onChange={(e) => setTimes(e.target.value)} placeholder="07:30, 11:30, 15:30" /><input aria-label="Token budget" data-testid="sc-budget" className="rc-select" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} />
          <button type="button" className="cx-mode" data-testid="sc-save-learning" onClick={() => void set({ learning: { times: times.split(/[,\s]+/).filter(Boolean), tokenBudget: Number(budget) } })}>Save</button></div>
        <label className="xs-row"><input type="checkbox" data-testid="sc-agent" checked={view.control.learning.agent} onChange={(e) => void set({ learning: { agent: e.target.checked } })} /> Let the agent judge the best items (uses tokens, up to the budget; off = rules only, no tokens)</label>
        <p className="u-muted" data-testid="sc-tokens">{last ? `Last learning: ${last.agent === 'used' ? `agent used about ${last.tokens} tokens` : last.agent === 'budget' ? 'agent skipped: the day\'s budget is used' : last.agent === 'invalid' || last.agent === 'error' ? 'agent gave no usable answer, rules kept' : 'rules only, 0 tokens'}.` : 'Not learned yet.'}</p>
      </section> : null}
    </div>
  )
}
