import React from 'react'
import type { ScrapingSite } from '../../../../shared/contracts/collections'

const STATUS: Record<string, string> = { pending: 'Not read yet', custom: 'Own reader', blocked: 'Blocked', tool: 'Tool only' }

function healthText(site: ScrapingSite): string {
  const l = site.ladder
  if (!l) return STATUS[site.status] ?? site.status
  if (l.kind === 'reading') return 'Reading'
  if (l.kind === 'retrying') return `Retrying ${l.round ?? 1} of 3`
  if (l.kind === 'needs-session') return 'Needs session'
  if (l.kind === 'dedicated') return 'Own reader'
  if (l.kind === 'replaced') return l.by ? `Replaced by ${l.by}` : 'Replaced'
  if (l.kind === 'removed') return 'Removed'
  return STATUS[site.status] ?? site.status
}

/** Mode (`Daily`/`Weekly`) and repair-ladder health pills for an Add Power website row. */
export function SiteRowPills({ site }: { site: ScrapingSite }): React.JSX.Element {
  const bad = site.status === 'blocked' || (site.ladder && site.ladder.kind !== 'reading' && site.ladder.kind !== 'dedicated')
  return (
    <>
      <span className="powers-pill" data-testid={`mode-${site.id}`}>{site.mode === 'weekly' ? 'Weekly' : 'Daily'}</span>
      <span className={`powers-pill${bad ? ' powers-pill--bad' : ''}`} data-testid={`health-${site.id}`} title={site.ladder?.reason || site.reason || ''}>{healthText(site)}</span>
    </>
  )
}
