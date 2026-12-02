import React, { useMemo, useState } from 'react'
import { CARD_TYPES } from '../../../../../shared/card-types'
import { trashedCards } from '../../../../../shared/person-cards'
import type { ProjectCardType } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { useProfileStore } from '../../../hooks/useProfiles'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { CardTypeTile } from './CardTypeTile'
import { TrashedCardsSection } from './TrashedCardsSection'
import { personCards } from './way-cards'

const EMPTY_ITEMS: never[] = []
const typeMeta = new Map(CARD_TYPES.map((t) => [t.id, t]))

/** Hub page listing all active project cards and 7-day Trash recovery under the current profile. */
export function ProfileCardsHubPage({
  personId,
  profileId
}: {
  personId: string
  profileId?: string
}): React.JSX.Element {
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'active' | 'trash'>('active')
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const profiles = useProfileStore((s) => s.profiles)
  const profileMap = useMemo(() => new Map(profiles.map((pr) => [pr.id, pr.customName || pr.displayName])), [profiles])

  const projects = useMemo(() => entries.map((e) => e.project), [entries])
  const cards = useMemo(() => personCards(projects, personId, profileId), [projects, personId, profileId])
  const trashed = useMemo(() => trashedCards(projects, personId, profileId), [projects, personId, profileId])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return cards
    return cards.filter((p) => {
      const meta = typeMeta.get((p.cardType ?? 'freelance') as ProjectCardType)
      return p.name.toLowerCase().includes(q) || p.clientName.toLowerCase().includes(q) || (meta?.label.toLowerCase().includes(q) ?? false)
    })
  }, [cards, query])

  return (
    <div data-testid="profile-cards-hub-page" className="s-549cf686">
      <header className="page-header s-a902976e">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" /></svg>
        </span>
        <div className="s-76cb05bf">
          <h1 data-testid="page-title" className="s-febf4dca">
            Profile cards hub
          </h1>
          <p className="u-muted s-dbbc2377">
            All {cards.length} active project card{cards.length === 1 ? '' : 's'} under this profile{trashed.length > 0 ? ` · ${trashed.length} in 7-day Trash` : ''}.
          </p>
        </div>
        <button type="button" data-testid="hub-tab-active" onClick={() => setView('active')} className={`btn btn-sm ${view === 'active' ? 'btn-primary' : 'btn-ghost'}`}>
          Active ({cards.length})
        </button>
        <button type="button" data-testid="hub-tab-trash" onClick={() => setView('trash')} className={`btn btn-sm ${view === 'trash' ? 'btn-primary' : 'btn-ghost'}`}>
          🗑️ Trash ({trashed.length})
        </button>
        <button type="button" data-testid="hub-add-card-btn" onClick={() => useCreateCardUi.getState().open('freelance')} className="btn btn-primary btn-sm">
          + Add card
        </button>
      </header>

      {view === 'trash' ? (
        <TrashedCardsSection trashed={trashed} profileMap={profileMap} />
      ) : (
        <>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter profile cards..." className="u-bd u-s1 u-text s-26f78235" />
          {trashed.length > 0 ? (
            <button type="button" data-testid="hub-trash-banner" onClick={() => setView('trash')} className="u-card u-muted s-22305827" style={{ width: '100%', cursor: 'pointer', textAlign: 'left' }}>
              <span>🗑️ <strong>{trashed.length}</strong> deleted card{trashed.length === 1 ? '' : 's'} in Trash (auto-deletes after 7 days with history preserved)</span>
              <span className="u-accent">Open Trash →</span>
            </button>
          ) : null}
          {filtered.length === 0 ? (
            <div className="u-card u-muted s-ac532f87">No project cards yet under this profile. Click <strong>➕ Add card</strong> to create one.</div>
          ) : (
            <div className="s-a20655ad">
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
        </>
      )}
    </div>
  )
}
