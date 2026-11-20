import React from 'react'
import { DomainAbout } from '../components/country/DomainAbout'
import { domainByNumber } from '../../../shared/knowledge-domains'
import { useDomainPick } from '../lib/domain-pick'
import { useDomainUi } from '../lib/domain-ui'
import { ModalShell } from './ModalShell'

/** The domain pages, over the whole app: all about the chosen domain (or all domains), and a second page that is coming soon. Mount once in the app. */
export function DomainHost(): React.JSX.Element | null {
  const { page, close } = useDomainUi()
  const filter = useDomainPick((s) => s.filter)
  if (!page) return null
  const name = domainByNumber(filter)?.name ?? 'All Domains'
  return (
    <ModalShell title={page === 'about' ? 'About the domain' : `More about ${name}`} icon="🌍" subtitle={name} label={`${name} ${page}`} wide onClose={close}>
      {page === 'about' ? <DomainAbout domain={filter} /> : <section data-testid="domain-more" style={{ padding: 24, display: 'grid', gap: 8 }}><h3 style={{ margin: 0 }}>🔜 Coming soon</h3><p style={{ margin: 0, color: '#94a3b8' }}>This page is for what comes next about {name}. For now everything is in About.</p></section>}
    </ModalShell>
  )
}
