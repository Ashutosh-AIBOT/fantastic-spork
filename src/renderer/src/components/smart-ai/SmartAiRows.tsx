import React, { useEffect, useMemo, useState } from 'react'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useCreateCardUi } from '../../lib/create-card-ui'
import { cardCountsByType, personCards } from './person/way-cards'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { cardLabel } from '../../../../shared/card-label'
import { isProfileHomeId } from '../../../../shared/profile-home'
import { ProfileComputerDropdowns } from './ProfileComputerDropdowns'
import { SETTINGS_EXTRA_ROWS } from './computer-rows'
import { CARDS_GROUP, MIRROR_GROUP, PAGE_KEY, SETTINGS_GROUP, SMART_ROWS, WORKSPACE_GROUP, slugOfCard } from './smart-pages'
import { previewChild } from './card-common/ChildCardPage'
import { useCardBadges } from './card-common/card-common'
import { useCollapsedGroups } from '../../lib/cards/sidebar-memory'
import { computerHits, SmartRowsSearch } from './SmartRowsSearch'
import { WaysTypeRows } from './WaysTypeRows'
import { ToolboxDropdown } from '../toolbox'

const EMPTY_ITEMS: never[] = []
const groupSlug = (g: string): string => g.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

/** The rows of a Smart AI / Profile Home card in the sidebar using the approved T-40 9-group order. */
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
  const [cardLimit, setCardLimit] = useState(10)
  useEffect(() => { setCardLimit(10) }, [projectId])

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

  const groups = [...new Set(SMART_ROWS.map((r) => r.group))].filter((g) => g !== MIRROR_GROUP)
  const badges = useCardBadges()
  const badgeOf = (id: string): number => (id === 'card-permissions' ? badges.pending : id === 'card-schedules' ? badges.failedJobs : id === 'card-logs' ? badges.errorsToday : 0)
  const keyOf = (r: (typeof SMART_ROWS)[number]): string =>
    r.kind === 'xomni' ? 'xomni' : r.kind === 'tab' ? `c:preset:${r.id}` : r.id === 'dashboard' ? 'dashboard' : `${PAGE_KEY}${r.id}`

  const renderRow = (r: (typeof SMART_ROWS)[number]): React.JSX.Element => {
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
        aria-current={on ? 'page' : undefined}
        className={`side-row${on ? ' is-active' : ''}`}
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
        <span className="side-item-icon" aria-hidden>{r.icon}</span>
        <span className="side-item-label">{r.title}</span>
        {badgeOf(r.id) > 0 ? <span data-testid={`smart-row-${r.id}-badge`} className="side-danger-pill">{badgeOf(r.id)}</span> : null}
      </button>
    )
  }

  const visibleHubCards = hubCards.slice(0, cardLimit)
  const remainingCards = Math.max(0, hubCards.length - visibleHubCards.length)

  return (
    <div data-testid="smart-ai-rows" className="side-shell">
      <div className="side-stack side-scroll">
      <input
        aria-label="Search this card"
        data-testid="smart-ai-search"
        placeholder="Search this card…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') setQuery('') }}
        className="side-search"
      />
      {query.trim() ? <SmartRowsSearch query={query} hits={[
        ...SMART_ROWS.map((r) => ({ id: r.id, icon: r.icon, title: r.title, where: r.group, pick: () => { void window.api?.profiles?.setEmbedVisible?.(r.kind === 'tab'); onSelect(projectId, keyOf(r)) } })),
        ...(isProfileHomeId(projectId) ? computerHits(projectId, onSelect) : []),
        ...hubCards.map((hc) => ({ id: `card-${hc.id}`, icon: '📁', title: cardLabel(hc) || hc.name, where: 'Profile card', pick: () => selectProjectFromNavbar(hc.id, hc.profileId) }))
      ]} /> : groups.map((g) => {
        const isSettings = g === SETTINGS_GROUP
        const isCards = g === CARDS_GROUP
        const computerBeforeSettings = isSettings && isProfileHomeId(projectId) ? (
          <ProfileComputerDropdowns key="computer" projectId={projectId} selected={selected} active={active} onSelect={onSelect} />
        ) : null
        const defaultCollapsed = isSettings
        const isOpen = !(collapsed[g] ?? defaultCollapsed)
        return (
          <React.Fragment key={g}>
          {computerBeforeSettings}
          <div className="side-group-block">
            <button
              type="button"
              className="side-group"
              data-testid={`smart-group-${groupSlug(g)}`}
              aria-expanded={isOpen}
              onClick={() => toggleGroup(g, defaultCollapsed)}
            >
              <span>{isCards && hubCards.length > 0 ? `${g} (${hubCards.length})` : g}</span>
              <span aria-hidden className="side-chevron">{isOpen ? '▾' : '▸'}</span>
            </button>

            {isOpen ? (
              <div className="side-items">
                {isCards ? (
                  <>
                    <WaysTypeRows projectId={projectId} selected={selected} active={active} counts={counts} onSelect={onSelect} />
                    <button
                      type="button"
                      data-testid="smart-row-profile-cards-hub"
                      aria-current={selected && active === `${PAGE_KEY}profile-cards-hub` ? 'page' : undefined}
                      className={`side-row${selected && active === `${PAGE_KEY}profile-cards-hub` ? ' is-active' : ''}`}
                      onClick={() => onSelect(projectId, `${PAGE_KEY}profile-cards-hub`)}
                    >
                      <span className="side-item-icon" aria-hidden>🗂️</span>
                      <span className="side-item-label">All Profile Cards</span>
                      {hubCards.length > 0 ? <span className="side-count-pill">{hubCards.length}</span> : null}
                    </button>
                    {visibleHubCards.map((hc) => (
                      <button
                        key={hc.id}
                        type="button"
                        data-testid={`smart-hub-card-${hc.id}`}
                        className="side-row"
                        title={cardLabel(hc) || hc.name}
                        onClick={previewChild((t) => onSelect(projectId, `${PAGE_KEY}${t}`), { cardId: hc.id, level: 'L12', name: cardLabel(hc) || hc.name, icon: '📁', subtitle: 'project card', open: () => selectProjectFromNavbar(hc.id, hc.profileId) })}
                      >
                        <span className="side-item-icon" aria-hidden>📁</span>
                        <span className="side-item-label">{cardLabel(hc) || hc.name}</span>
                      </button>
                    ))}
                    {remainingCards > 0 ? (
                      <button
                        type="button"
                        data-testid="smart-cards-show-more"
                        className="side-row"
                        onClick={() => setCardLimit((n) => n + 10)}
                      >
                        <span className="side-item-icon" aria-hidden>▾</span>
                        <span className="side-item-label-muted">Show more ({remainingCards})</span>
                      </button>
                    ) : null}
                    {SMART_ROWS.filter((r) => r.group === CARDS_GROUP && r.id !== 'profile-cards-hub').map(renderRow)}
                    <button
                      type="button"
                      data-testid="smart-add-cards-btn"
                      className="side-row side-add-cards"
                      onClick={() => useCreateCardUi.getState().open('freelance')}
                    >
                      <span className="side-item-icon" aria-hidden>➕</span>
                      <span className="side-item-label side-item-label-strong">Add cards</span>
                    </button>
                  </>
                ) : (
                  <>
                    {SMART_ROWS.filter((r) => r.group === g).map(renderRow)}
                    {g === WORKSPACE_GROUP ? (badges.workspace ?? []).map((w) => renderRow({ id: w.id, group: WORKSPACE_GROUP, title: w.title, icon: w.icon, kind: 'page' })) : null}
                    {isSettings && isProfileHomeId(projectId) ? SETTINGS_EXTRA_ROWS.map((item) => {
                      const extraActive = selected && active === item.key
                      return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`smart-row-${item.id}`}
                        aria-current={extraActive ? 'page' : undefined}
                        className={`side-row${extraActive ? ' is-active' : ''}`}
                        onClick={() => {
                          void window.api?.profiles?.setEmbedVisible?.(false)
                          void window.api?.profiles?.clearCardSlackEmbed?.()
                          onSelect(projectId, item.key)
                        }}
                      >
                        <span className="side-item-icon" aria-hidden>{item.icon}</span>
                        <span className="side-item-label">{item.title}</span>
                      </button>
                    )}) : null}
                  </>
                )}
              </div>
            ) : null}
          </div>
          </React.Fragment>
        )
      })}
      </div>
      <ToolboxDropdown cardKey={projectId} />
      <div className="toolbox-footer" data-testid="mirror-footer"><button type="button" className="side-group" data-testid="smart-group-orbit-mirror" aria-expanded={!collapsed['orbit-mirror']} onClick={() => toggleGroup('orbit-mirror')}><span>🪞 Orbit Mirror</span><span aria-hidden className="side-chevron">{collapsed['orbit-mirror'] ? '▸' : '▾'}</span></button>{collapsed['orbit-mirror'] ? null : <div className="side-items">{SMART_ROWS.filter((r) => r.group === MIRROR_GROUP).map(renderRow)}</div>}</div>
    </div>
  )
}
