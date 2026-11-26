import React, { useMemo, useState } from 'react'
import { CARD_TYPES } from '../../../../shared/card-types'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useCreateCardUi } from '../../lib/create-card-ui'
import { cardCountsByType, personCards } from './person/way-cards'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { cardLabel } from '../../../../shared/card-label'
import { isProfileHomeId } from '../../../../shared/profile-home'
import { ProfileComputerDropdowns } from './ProfileComputerDropdowns'
import { SMART_ROWS, PAGE_KEY, slugOfCard } from './smart-pages'
import { useCardBadges } from './card-common/card-common'
import { useCollapsedGroups } from '../../lib/cards/sidebar-memory'
import { computerHits, SmartRowsSearch } from './SmartRowsSearch'

const EMPTY_ITEMS: never[] = []
const USER_CARD_TYPES = CARD_TYPES.filter((t) => !t.system)
const groupSlug = (g: string): string => g.toLowerCase().replace(/[^a-z0-9]+/g, '-')

const groupBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  background: 'rgba(255,255,255,0.03)',
  border: '1px solid rgba(255,255,255,0.06)',
  borderRadius: 6,
  color: '#94a3b8',
  letterSpacing: '.12em',
  textTransform: 'uppercase',
  padding: '5px 8px',
  fontSize: 10,
  fontWeight: 700,
  cursor: 'pointer',
  textAlign: 'left'
}

/** The rows of a Smart AI card in the card sidebar, with collapsible sections and all 31 card types directly under Ways to earn. */
export function SmartAiRows({
  projectId,
  selected,
  active,
  onSelect
}: {
  projectId: string
  selected: boolean
  active: string | null | undefined
  onSelect: (projectId: string, tab: string) => void
}): React.JSX.Element {
  const [collapsed, toggleGroup] = useCollapsedGroups(projectId)
  const [query, setQuery] = useState('')

  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const personSlug = slugOfCard(projectId) ?? 'ashutosh'
  const profileId = entries.find((e) => e.project.id === projectId)?.project.profileId
  const counts = useMemo(
    () => cardCountsByType(entries.map((e) => e.project), personSlug, profileId),
    [entries, personSlug, profileId]
  )
  const hubCards = useMemo(
    () => personCards(entries.map((e) => e.project), personSlug, profileId),
    [entries, personSlug, profileId]
  )

  const groups = [...new Set(SMART_ROWS.map((r) => r.group))]
  const badges = useCardBadges()
  const badgeOf = (id: string): number => (id === 'card-permissions' ? badges.pending : id === 'card-schedules' ? badges.failedJobs : id === 'card-logs' ? badges.errorsToday : 0)
  const keyOf = (r: (typeof SMART_ROWS)[number]): string =>
    r.kind === 'xomni' ? 'xomni' : r.kind === 'tab' ? `c:preset:${r.id}` : r.id === 'dashboard' ? 'dashboard' : `${PAGE_KEY}${r.id}`


  return (
    <div data-testid="smart-ai-rows" style={{ display: 'grid', gap: 4 }}>
      <input aria-label="Search this card" data-testid="smart-ai-search" placeholder="Search this card…" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQuery('') }}
        style={{ width: '100%', boxSizing: 'border-box', padding: '5px 8px', fontSize: 12, borderRadius: 6, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: '#e2e8f0' }} />
      {query.trim() ? <SmartRowsSearch query={query} hits={[
        ...SMART_ROWS.map((r) => ({ id: r.id, icon: r.icon, title: r.title, where: r.group, pick: () => { void window.api?.profiles?.setEmbedVisible?.(r.kind === 'tab'); onSelect(projectId, keyOf(r)) } })),
        ...(isProfileHomeId(projectId) ? computerHits(projectId, onSelect) : []),
        ...hubCards.map((hc) => ({ id: `card-${hc.id}`, icon: '📁', title: cardLabel(hc) || hc.name, where: 'Profile card', pick: () => selectProjectFromNavbar(hc.id, hc.profileId) }))
      ]} /> : groups.map((g) => {
        const computerBeforeLogs = g === 'Keys & access' && isProfileHomeId(projectId) ? (
          <ProfileComputerDropdowns key="computer" projectId={projectId} selected={selected} active={active} groupBtnStyle={groupBtnStyle} onSelect={onSelect} />
        ) : null
        const isOpen = !collapsed[g]
        const isWaysGroup = g === 'Individual Profile cards'
        const isHubGroup = g === 'Profile cards hub'
        return (
          <React.Fragment key={g}>
          {computerBeforeLogs}
          <div style={{ display: 'grid', gap: 2, marginTop: 2 }}>
            <button
              type="button"
              data-testid={`smart-group-${groupSlug(g)}`}
              aria-expanded={isOpen}
              onClick={() => toggleGroup(g)}
              style={groupBtnStyle}
            >
              <span>{g}</span>
              <span aria-hidden style={{ fontSize: 10, opacity: 0.8 }}>{isOpen ? '▾' : '▸'}</span>
            </button>

            {isOpen ? (
              <div style={{ display: 'grid', gap: 1, paddingLeft: 2 }}>
                {isWaysGroup ? (
                  <>
                    {USER_CARD_TYPES.map((t) => {
                      const typeKey = `${PAGE_KEY}cardtype:${t.id}`
                      const isTypeOn = selected && active === typeKey
                      const count = counts.get(t.id) ?? 0
                      const [icon, ...rest] = t.label.split(' ')
                      const name = rest.join(' ') || t.label
                      return (
                        <button
                          key={t.id}
                          type="button"
                          data-testid={`smart-cardtype-${t.id}`}
                          className={`basic-project-tab-btn${isTypeOn ? ' is-active' : ''}`}
                          onClick={() => onSelect(projectId, typeKey)}
                          title={t.description}
                        >
                          <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{icon}</span>
                          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {name}
                          </span>
                          {count > 0 ? (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: '1px 6px',
                                borderRadius: 99,
                                background: `rgba(${t.accent}, 0.2)`,
                                color: `rgb(${t.accent})`
                              }}
                            >
                              {count}
                            </span>
                          ) : null}
                        </button>
                      )
                    })}

                    <button
                      type="button"
                      data-testid="smart-add-cards-btn"
                      className="basic-project-tab-btn"
                      onClick={() => useCreateCardUi.getState().open('freelance')}
                      style={{
                        marginTop: 4,
                        color: '#a78bfa',
                        border: '1px dashed rgba(139, 92, 246, 0.35)',
                        background: 'rgba(139, 92, 246, 0.06)'
                      }}
                    >
                      <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>➕</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                        Add cards
                      </span>
                    </button>
                  </>
                ) : isHubGroup ? (
                  <>
                    <button
                      type="button"
                      data-testid="smart-row-profile-cards-hub"
                      className={`basic-project-tab-btn${selected && active === `${PAGE_KEY}profile-cards-hub` ? ' is-active' : ''}`}
                      onClick={() => onSelect(projectId, `${PAGE_KEY}profile-cards-hub`)}
                    >
                      <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>🗂️</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>All Profile Cards</span>
                      {hubCards.length > 0 ? (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 99, background: 'rgba(139, 92, 246, 0.2)', color: '#c4b5fd' }}>
                          {hubCards.length}
                        </span>
                      ) : null}
                    </button>
                    {hubCards.map((hc) => (
                      <button
                        key={hc.id}
                        type="button"
                        data-testid={`smart-hub-card-${hc.id}`}
                        className="basic-project-tab-btn"
                        onClick={() => selectProjectFromNavbar(hc.id, hc.profileId)}
                      >
                        <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>📁</span>
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {cardLabel(hc) || hc.name}
                        </span>
                      </button>
                    ))}
                  </>
                ) : (
                  SMART_ROWS.filter((r) => r.group === g).map((r) => {
                    const key = keyOf(r)
                    const on =
                      selected &&
                      (key === 'dashboard'
                        ? !active || active === 'dashboard'
                        : key === 'xomni'
                          ? active === 'xomni' || active === 'ai'
                          : active === key)
                    return (
                      <button
                        key={r.id}
                        type="button"
                        data-testid={`smart-row-${r.id}`}
                        className={`basic-project-tab-btn${on ? ' is-active' : ''}`}
                        onClick={() => {
                          if (r.kind === 'tab') {
                            void window.api?.profiles?.setEmbedVisible?.(true)
                          } else {
                            void window.api?.profiles?.setEmbedVisible?.(false)
                            void window.api?.profiles?.clearCardSlackEmbed?.()
                          }
                          onSelect(projectId, key)
                        }}
                      >
                        <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{r.icon}</span>
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                        {badgeOf(r.id) > 0 ? <span data-testid={`smart-row-${r.id}-badge`} style={{ fontSize: 10, fontWeight: 700, minWidth: 16, textAlign: 'center', padding: '1px 5px', borderRadius: 99, background: 'rgba(239,68,68,.22)', color: '#fca5a5' }}>{badgeOf(r.id)}</span> : null}
                      </button>
                    )
                  })
                )}
              </div>
            ) : null}
          </div>
          </React.Fragment>
        )
      })}
    </div>
  )
}
