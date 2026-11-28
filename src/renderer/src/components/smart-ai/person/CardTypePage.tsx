import React, { useMemo, useState } from 'react'
import { CARD_TYPES } from '../../../../../shared/card-types'
import type { ProjectCardType } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { useProfileStore } from '../../../hooks/useProfiles'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { CardTypeTile } from './CardTypeTile'
import { cardsOfType } from './way-cards'

const EMPTY_ITEMS: never[] = []
const typeMeta = new Map(CARD_TYPES.map((t) => [t.id, t]))

/** Rich, systematic hub page for one CardType, displaying KPIs, search, and detailed project card tiles. */
export function CardTypePage({
  personId,
  profileId,
  cardTypeId
}: {
  personId: string
  profileId?: string
  cardTypeId: string
}): React.JSX.Element {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'configured' | 'setup'>('all')

  const meta = typeMeta.get(cardTypeId as ProjectCardType)
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const profiles = useProfileStore((s) => s.profiles)
  const profileMap = useMemo(() => new Map(profiles.map((pr) => [pr.id, pr.displayName])), [profiles])

  const cards = useMemo(
    () => (meta ? cardsOfType(entries.map((e) => e.project), personId, meta.id, profileId) : []),
    [entries, personId, meta, profileId]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return cards.filter((p) => {
      const configured = Object.values(p.powers ?? {}).some((pw) => pw?.enabled) || (p.sources?.length ?? 0) > 0
      if (statusFilter === 'configured' && !configured) return false
      if (statusFilter === 'setup' && configured) return false
      if (!q) return true
      const profName = (profileMap.get(p.profileId) ?? '').toLowerCase()
      return p.name.toLowerCase().includes(q) || p.clientName.toLowerCase().includes(q) || profName.includes(q)
    })
  }, [cards, query, statusFilter, profileMap])

  if (!meta) return <p className="u-muted">Unknown card type.</p>

  const [icon, ...rest] = meta.label.split(' ')
  const cleanTitle = rest.join(' ') || meta.label
  const totalSources = cards.reduce((sum, c) => sum + (c.sources?.length ?? 0), 0)
  const totalPowers = cards.reduce((sum, c) => sum + Object.values(c.powers ?? {}).filter((pw) => pw?.enabled).length, 0)

  return (
    <div data-testid={`card-type-page-${meta.id}`} className="s-549cf686">
      <header
        className="u-card u-wash-accent u-bd-accent-soft s-0951cbab"
      >
        <div className="page-header s-f87cc095">
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" /></svg>
          </span>
          <div className="s-616d605a">
            <div className="s-892a0227">
              <h1 data-testid="page-title" className="s-febf4dca">
                {cleanTitle}
              </h1>
              <span
                className={[(meta.ready ? 'u-wash-accent' : 'u-hover'), (meta.ready ? 'u-accent' : 'u-muted'), (meta.ready ? 'u-bd-accent-soft' : 'u-bd')].filter(Boolean).join(' ')} style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99 }}
              >
                {meta.ready ? 'Ready' : 'Coming soon'}
              </span>
            </div>
            <p className="u-sec s-804e4303">{meta.description}</p>
          </div>

          <button
            type="button"
            data-testid={`card-type-add-${meta.id}`}
            onClick={() => useCreateCardUi.getState().open(meta.ready ? meta.id : 'freelance')}
            className="u-bd-accent-soft u-wash-accent u-text actions s-0d35d23e"
          >
            + Add Card
          </button>
        </div>

        <div className="s-f4e72545">
          {[
            { label: 'Created Cards', value: String(cards.length) },
            { label: 'Active Powers', value: String(totalPowers) },
            { label: 'Connected Sources', value: String(totalSources) }
          ].map((stat) => (
            <div
              key={stat.label}
              className="u-s2 u-bd s-42ca8452"
            >
              <div className="u-muted s-338ea2e9">{stat.label}</div>
              <div className="u-text s-d86b8613">{stat.value}</div>
            </div>
          ))}
        </div>
      </header>

      <section className="u-card">
        <div className="s-8d8349a1">
          <h3 className="s-a270944d">
            Project Cards ({filtered.length}{filtered.length !== cards.length ? ` of ${cards.length}` : ''})
          </h3>
          {cards.length > 0 ? (
            <div className="s-2feaef2d">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cards or profiles…"
                className="u-bd u-s2 u-text s-fb5fcc9a"
              />
              {(['all', 'configured', 'setup'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={[(statusFilter === f ? 'u-bd-accent-soft' : 'u-bd'), (statusFilter === f ? 'u-wash-accent' : 'u-s1'), (statusFilter === f ? 'u-text' : 'u-muted')].filter(Boolean).join(' ')} style={{ padding: '6px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize' }}
                >
                  {f}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {filtered.length > 0 ? (
          <div className="s-cd2631e9">
            {filtered.map((p, idx) => (
              <CardTypeTile
                key={p.id}
                project={p}
                index={idx}
                icon={icon}
                cleanTitle={cleanTitle}
                accent={meta.accent}
                profileName={profileMap.get(p.profileId) ?? p.profileId}
              />
            ))}
          </div>
        ) : (
          <div
            className="u-bd-dashed u-muted s-26638c61"
          >
            <div className="u-sec s-ed2cbf26">
              {cards.length === 0 ? `No ${cleanTitle} cards created yet.` : 'No cards match your filter.'}
            </div>
            <div className="s-9a27cea0">
              {cards.length === 0 ? 'Click + Add Card above to create one in your profile.' : 'Try clearing the search or filter.'}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
