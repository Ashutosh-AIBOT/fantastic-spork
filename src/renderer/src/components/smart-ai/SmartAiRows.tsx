import React, { useMemo, useState } from 'react'
import { CARD_TYPES } from '../../../../shared/card-types'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useCreateCardUi } from '../../lib/create-card-ui'
import { cardCountsByType } from './person/way-cards'
import { SMART_ROWS, PAGE_KEY, slugOfCard } from './smart-pages'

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

/** The rows of a Smart AI card in the card sidebar, with collapsible sections, all 31 card types under More ways, and an Add cards button. */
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
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [moreOpen, setMoreOpen] = useState(true)

  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const personSlug = slugOfCard(projectId) ?? 'ashutosh'
  const counts = useMemo(
    () => cardCountsByType(entries.map((e) => e.project), personSlug),
    [entries, personSlug]
  )

  const groups = [...new Set(SMART_ROWS.map((r) => r.group))]
  const keyOf = (r: (typeof SMART_ROWS)[number]): string =>
    r.kind === 'xomni' ? 'xomni' : r.kind === 'tab' ? `c:preset:${r.id}` : r.id === 'dashboard' ? 'dashboard' : `${PAGE_KEY}${r.id}`

  const toggleGroup = (g: string): void => setCollapsed((prev) => ({ ...prev, [g]: !prev[g] }))

  return (
    <div data-testid="smart-ai-rows" style={{ display: 'grid', gap: 4 }}>
      {groups.map((g) => {
        const isOpen = !collapsed[g]
        const isWaysGroup = g === 'Ways to earn'
        return (
          <div key={g} style={{ display: 'grid', gap: 2, marginTop: 2 }}>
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
                {SMART_ROWS.filter((r) => r.group === g).map((r) => {
                  const key = keyOf(r)
                  const isMore = r.id === 'more'
                  const on =
                    selected &&
                    (key === 'dashboard'
                      ? !active || active === 'dashboard'
                      : key === 'xomni'
                        ? active === 'xomni' || active === 'ai'
                        : active === key)
                  return (
                    <React.Fragment key={r.id}>
                      <button
                        type="button"
                        data-testid={`smart-row-${r.id}`}
                        className={`basic-project-tab-btn${on ? ' is-active' : ''}`}
                        onClick={() => {
                          onSelect(projectId, key)
                          if (isMore) setMoreOpen((v) => !v)
                        }}
                      >
                        <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{r.icon}</span>
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                        {isMore ? (
                          <span aria-hidden style={{ fontSize: 10, opacity: 0.7 }}>{moreOpen ? '▾' : '▸'}</span>
                        ) : null}
                      </button>

                      {isMore && moreOpen ? (
                        <div
                          data-testid="smart-more-card-types"
                          style={{
                            display: 'grid',
                            gap: 1,
                            paddingLeft: 10,
                            marginLeft: 6,
                            borderLeft: '1px solid rgba(255,255,255,0.08)'
                          }}
                        >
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
                                <span style={{ fontSize: 12, lineHeight: 1 }} aria-hidden>{icon}</span>
                                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>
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
                        </div>
                      ) : null}
                    </React.Fragment>
                  )
                })}

                {isWaysGroup ? (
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
                ) : null}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
