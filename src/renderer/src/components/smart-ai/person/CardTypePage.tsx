import React, { useMemo, useState } from 'react'
import { CARD_TYPES } from '../../../../../shared/card-types'
import type { ProjectCardType } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { useProfileStore } from '../../../hooks/useProfiles'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { CardTypeTile } from './CardTypeTile'
import { cardsOfType } from './way-cards'
import { card, muted } from './ui'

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

  if (!meta) return <p style={{ color: muted }}>Unknown card type.</p>

  const [icon, ...rest] = meta.label.split(' ')
  const cleanTitle = rest.join(' ') || meta.label
  const totalSources = cards.reduce((sum, c) => sum + (c.sources?.length ?? 0), 0)
  const totalPowers = cards.reduce((sum, c) => sum + Object.values(c.powers ?? {}).filter((pw) => pw?.enabled).length, 0)

  return (
    <div data-testid={`card-type-page-${meta.id}`} style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header
        style={{
          ...card,
          background: 'color-mix(in srgb, var(--accent) 10%, var(--surface-1))',
          border: `1px solid color-mix(in srgb, var(--accent) 35%, transparent)`,
          display: 'grid',
          gap: 16
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, maxWidth: 820 }}>
            <div
              aria-hidden
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                display: 'grid',
                placeItems: 'center',
                fontSize: 26,
                background: `color-mix(in srgb, var(--accent) 18%, transparent)`,
                border: `1px solid color-mix(in srgb, var(--accent) 40%, transparent)`,
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              {icon}
            </div>
            <div style={{ display: 'grid', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>
                  {cleanTitle}
                </h1>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: 99,
                    background: meta.ready ? `color-mix(in srgb, var(--accent) 20%, transparent)` : 'var(--hover)',
                    color: meta.ready ? 'var(--accent-label)' : 'var(--text-muted)',
                    border: meta.ready ? `1px solid color-mix(in srgb, var(--accent) 40%, transparent)` : '1px solid var(--border)'
                  }}
                >
                  {meta.ready ? 'Ready' : 'Coming soon'}
                </span>
              </div>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.5 }}>{meta.description}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid={`card-type-add-${meta.id}`}
            onClick={() => useCreateCardUi.getState().open(meta.ready ? meta.id : 'freelance')}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: `1px solid color-mix(in srgb, var(--accent) 60%, transparent)`,
              background: `color-mix(in srgb, var(--accent) 26%, transparent)`,
              color: 'var(--text)',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            + Add Card
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {[
            { label: 'Created Cards', value: String(cards.length) },
            { label: 'Active Powers', value: String(totalPowers) },
            { label: 'Connected Sources', value: String(totalSources) }
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)'
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{stat.label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', marginTop: 2 }}>{stat.value}</div>
            </div>
          ))}
        </div>
      </header>

      <section style={card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>
            Project Cards ({filtered.length}{filtered.length !== cards.length ? ` of ${cards.length}` : ''})
          </h3>
          {cards.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cards or profiles…"
                style={{
                  padding: '7px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                  fontSize: 12.5,
                  minWidth: 200
                }}
              />
              {(['all', 'configured', 'setup'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: statusFilter === f ? `1px solid color-mix(in srgb, var(--accent) 55%, transparent)` : '1px solid var(--border)',
                    background: statusFilter === f ? `color-mix(in srgb, var(--accent) 20%, transparent)` : 'var(--surface-1)',
                    color: statusFilter === f ? 'var(--text)' : 'var(--text-muted)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    textTransform: 'capitalize'
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {filtered.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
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
            style={{
              padding: '28px 20px',
              borderRadius: 12,
              border: '1px dashed var(--border-strong)',
              textAlign: 'center',
              color: muted,
              display: 'grid',
              gap: 10,
              justifyItems: 'center'
            }}
          >
            <div style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 600 }}>
              {cards.length === 0 ? `No ${cleanTitle} cards created yet.` : 'No cards match your filter.'}
            </div>
            <div style={{ fontSize: 12.5 }}>
              {cards.length === 0 ? 'Click + Add Card above to create one in your profile.' : 'Try clearing the search or filter.'}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
