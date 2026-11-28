import React, { useMemo, useState } from 'react'
import { CARD_TYPES } from '../../../../../shared/card-types'
import type { ProjectCardType } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { useProfileStore } from '../../../hooks/useProfiles'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { CardTypeTile } from './CardTypeTile'
import { card, muted } from './ui'
import { personCards } from './way-cards'

const EMPTY_ITEMS: never[] = []
const typeMeta = new Map(CARD_TYPES.map((t) => [t.id, t]))

/** Hub page listing all active project cards belonging to the current profile across all 31 types. */
export function ProfileCardsHubPage({
  personId,
  profileId
}: {
  personId: string
  profileId?: string
}): React.JSX.Element {
  const [query, setQuery] = useState('')
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const profiles = useProfileStore((s) => s.profiles)
  const profileMap = useMemo(() => new Map(profiles.map((pr) => [pr.id, pr.customName || pr.displayName])), [profiles])

  const cards = useMemo(
    () => personCards(entries.map((e) => e.project), personId, profileId),
    [entries, personId, profileId]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return cards
    return cards.filter((p) => {
      const meta = typeMeta.get((p.cardType ?? 'freelance') as ProjectCardType)
      return p.name.toLowerCase().includes(q) || p.clientName.toLowerCase().includes(q) || (meta?.label.toLowerCase().includes(q) ?? false)
    })
  }, [cards, query])

  return (
    <div data-testid="profile-cards-hub-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 32px)', fontWeight: 800 }}>
            🗂️ Profile cards hub
          </h1>
          <p style={{ margin: '4px 0 0', color: muted }}>
            All {cards.length} active project card{cards.length === 1 ? '' : 's'} under this profile.
          </p>
        </div>
        <button
          type="button"
          data-testid="hub-add-card-btn"
          onClick={() => useCreateCardUi.getState().open('freelance')}
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid color-mix(in srgb, var(--accent) 45%, transparent)',
            background: 'color-mix(in srgb, var(--accent) 14%, transparent)',
            color: 'var(--accent-label)',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          ➕ Add card
        </button>
      </header>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter profile cards..."
        style={{
          padding: '8px 12px',
          borderRadius: 8,
          border: '1px solid var(--border)',
          background: 'var(--surface-1)',
          color: 'var(--text)',
          fontSize: 13
        }}
      />

      {filtered.length === 0 ? (
        <div style={{ ...card, padding: 24, color: muted }}>
          No project cards yet under this profile. Click <strong>➕ Add card</strong> to create one.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
          {filtered.map((p, idx) => {
            const meta = typeMeta.get((p.cardType ?? 'freelance') as ProjectCardType)
            const [icon = '📁', ...rest] = (meta?.label ?? '📁 Project').split(' ')
            return (
              <CardTypeTile
                key={p.id}
                project={p}
                index={idx}
                icon={icon}
                cleanTitle={rest.join(' ') || 'Project'}
                accent={meta?.accent ?? '139, 92, 246'}
                profileName={profileMap.get(p.profileId) ?? 'Profile'}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
