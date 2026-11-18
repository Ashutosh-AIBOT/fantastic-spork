import React, { useEffect, useLayoutEffect, useState } from 'react'
import { INFO_FOOTNOTE, aboutPage, healthPage, tocOf, type InfoPage } from '../../../../shared/cosmos-info'
import { useCosmosInfo } from '../../lib/cosmos-info'
import { AboutPage } from './AboutPage'
import { HealthPage } from './HealthPage'

const TABS: ReadonlyArray<{ id: InfoPage; icon: string; name: string }> = [{ id: 'about', icon: '🌌', name: 'Cosmos · About' }, { id: 'health', icon: '💓', name: 'Universe Health' }]

/** The Universe page, full screen under the top bar. While it is open the top bar's dropdowns are hidden (see `is-info` in the top bar). Esc or Close returns. Mount once in the app. */
export function CosmosInfoHost(): React.JSX.Element | null {
  const { page, open, close } = useCosmosInfo()
  const [top, setTop] = useState(112)
  useLayoutEffect(() => {
    if (!page) return undefined
    const bar = document.querySelector('.cosmic-topbar')
    const measure = (): void => { if (bar) setTop(Math.round(bar.getBoundingClientRect().bottom)) }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [page])
  // The native Slack / Teams / WhatsApp views draw above the page: hide them while it is open.
  useEffect(() => {
    if (!page) return undefined
    void window.api?.profiles?.setEmbedVisible?.(false)
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', esc)
    return () => { void window.api?.profiles?.setEmbedVisible?.(true); window.removeEventListener('keydown', esc) }
  }, [page, close])
  if (!page) return null
  const head = page === 'about' ? aboutPage() : healthPage()
  return (
    <div className="info-page" role="dialog" aria-modal="true" aria-label={head.title} data-testid="info-page" style={{ top }}>
      <header className="info-head">
        <div><h2>{head.title}</h2><p>{head.subtitle}</p></div>
        <nav className="info-tabs" aria-label="Universe pages">
          {TABS.map((t) => <button key={t.id} type="button" className={`info-tab${t.id === page ? ' is-current' : ''}`} aria-current={t.id === page ? 'page' : undefined} data-testid={`info-tab-${t.id}`} onClick={() => open(t.id)}><span aria-hidden="true">{t.icon}</span> {t.name}</button>)}
        </nav>
        <button type="button" className="info-close" data-testid="info-close" onClick={close}>Close ✕</button>
      </header>
      <main className="info-scroll">
        <div className="info-layout">
          <nav className="info-toc" aria-label="On this page" data-testid="info-toc">
            <small>On this page</small>
            {tocOf(page).map((t) => <button key={t.id} type="button" onClick={() => document.getElementById(`info-${t.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><span aria-hidden="true">{t.icon}</span> {t.title}</button>)}
          </nav>
          <div className="info-wrap">
            {page === 'about' ? <AboutPage /> : <HealthPage />}
            <p className="info-footnote">{INFO_FOOTNOTE}</p>
          </div>
        </div>
      </main>
    </div>
  )
}
