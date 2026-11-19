import React, { useMemo, useState } from 'react'
import type { SystemCardInfo } from '../../../../shared/system'
import { FollowingFeed } from '../add-power/FollowingFeed'
import { cardScope } from '../add-power/scope-api'
import { SiteList } from '../add-power/SiteList'
import { useScraping } from '../add-power/use-scraping'
import { ReadControl } from './ReadControl'

type Tab = 'dashboard' | 'agent' | 'websites'
const TABS: ReadonlyArray<{ id: Tab; label: string }> = [{ id: 'dashboard', label: '📊 Dashboard' }, { id: 'agent', label: '🤖 Agent' }, { id: 'websites', label: '⚡ Add Power' }]

/** One system card: a fixed Dashboard and Agent, and its websites (on by default, each with its own switch). It cannot be renamed, moved or deleted. */
export function SystemCardPage({ card, onBack }: { card: SystemCardInfo; onBack: () => void }): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('dashboard')
  const api = useMemo(() => cardScope(card.id), [card.id])
  const scraping = useScraping(api)
  return (
    <section className="powers-page" data-testid="system-card-page" aria-label={card.name}>
      <nav className="powers-crumbs" aria-label="Where you are"><button type="button" onClick={onBack}>‹ Cards</button><span aria-hidden> › </span><span>{card.name}</span></nav>
      <header><h3 style={{ margin: 0 }}>{card.name}</h3><p className="powers-hint">A system card: {card.sites} websites of "{card.section}" in {card.domainName}. Its Dashboard and Agent are fixed.</p></header>
      <nav className="powers-crumbs" aria-label="Card tabs">{TABS.map((t) => <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}</nav>
      {tab === 'dashboard' ? <FollowingFeed projectId={card.id} refreshKey={scraping.view?.overrides} show="feed" /> : null}
      {tab === 'agent' ? <FollowingFeed projectId={card.id} refreshKey={scraping.view?.overrides} show="ask" /> : null}
      {tab === 'websites' ? (
        <>
          <ReadControl api={api} domain={card.domain} refreshKey={scraping.view?.overrides} />
          <SiteList api={api} domain={card.domain} view={scraping.view} busy={scraping.busy} onToggle={(k, on) => void scraping.toggle(k, on)} />
        </>
      ) : null}
    </section>
  )
}
