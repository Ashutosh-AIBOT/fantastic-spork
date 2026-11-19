import React, { useEffect, useState } from 'react'
import type { ScrapingLink } from '../../../../shared/contracts/collections'
import type { ScopeApi } from './scope-api'

/** Every link a website has in the sources: name, address, what it is for and its section. */
export function LinkList({ api, siteId }: { api: ScopeApi; siteId: string }): React.JSX.Element {
  const [links, setLinks] = useState<ScrapingLink[] | null>(null)
  useEffect(() => { api.links(siteId).then((r) => setLinks(r.ok ? r.value : [])).catch(() => setLinks([])) }, [api, siteId])
  if (!links) return <small className="powers-reason" role="status">Loading links…</small>
  return (
    <ul className="powers-links" data-testid={`links-${siteId}`}>
      {links.slice(0, 100).map((l, i) => <li key={`${l.url}-${i}`}><a href={l.url} target="_blank" rel="noreferrer noopener">{l.india ? '🇮🇳 ' : ''}{l.name}</a> <small className="powers-reason">{l.section}{l.use ? ` · ${l.use}` : ''}</small></li>)}
      {links.length > 100 ? <li><small className="powers-reason">…and {links.length - 100} more in the sources file</small></li> : null}
    </ul>
  )
}
