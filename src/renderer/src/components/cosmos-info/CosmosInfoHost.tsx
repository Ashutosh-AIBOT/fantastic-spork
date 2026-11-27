import React, { useEffect, useLayoutEffect, useState } from 'react'
import { INFO_FOOTNOTE, tocOf } from '../../../../shared/cosmos-info'
import { aboutPage, healthPage } from '../../../../shared/cosmos-info'
import { CountryInfoPage } from '../country/CountryInfoPage'
import { TracePage } from '../agents'
import { VoidPage } from '../void'
import { useVoidUi } from '../../lib/void-ui'
import { useCosmosInfo } from '../../lib/cosmos-info'
import { useCountryUi } from '../../lib/country-ui'
import { AboutPage } from './AboutPage'
import { HealthPage } from './HealthPage'

/**
 * The information page (About or Health, about the universe or a galaxy), full screen under the top bar. It has no switch or close buttons:
 * the Information buttons in the Galaxy and Spiral Arm dropdowns switch it, picking an item in those dropdowns or pressing Esc returns to the app.
 * While it is open the dropdowns after the one that opened it are hidden (see `is-info` in the top bar). Mount once in the app.
 */
export function CosmosInfoHost(): React.JSX.Element | null {
  const { scope, page: cosmosPage, close: closeCosmos } = useCosmosInfo()
  const countryPage = useCountryUi((s) => s.page)
  const voidOpen = useVoidUi((s) => s.open)
  // Only information pages (About/Health, a country, the Void) fill the app here. The Observer and Xomni are never a page: they live inside a card.
  const page = cosmosPage ?? countryPage ?? (voidOpen ? 'void' : null)
  const close = (): void => { closeCosmos(); useCountryUi.getState().close(); useVoidUi.getState().hide() }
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
  }, [page])
  // How an answer was made opens from any chat, inside a card too, so it is drawn whether a page is open or not.
  if (!page) return <TracePage />
  if (!cosmosPage) return page === 'void' ? <VoidPage top={top} /> : <CountryInfoPage top={top} />
  const head = cosmosPage === 'about' ? aboutPage(scope) : healthPage(scope)
  return (
    <div className="info-page" role="dialog" aria-modal="true" aria-label={head.title} data-testid="info-page" style={{ top }}>
      <header className="info-head"><div><h2>{head.title}</h2><p>{head.subtitle}</p></div></header>
      <main className="info-scroll">
        <div className="info-layout">
          <nav className="info-toc" aria-label="On this page" data-testid="info-toc">
            <small>On this page</small>
            {tocOf(scope, cosmosPage).map((t) => <button key={t.id} type="button" onClick={() => document.getElementById(`info-${t.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{t.title}</button>)}
          </nav>
          <div className="info-wrap">
            {cosmosPage === 'about' ? <AboutPage scope={scope} /> : <HealthPage scope={scope} />}
            <p className="info-footnote">{INFO_FOOTNOTE}</p>
          </div>
        </div>
      </main>
    </div>
  )
}
