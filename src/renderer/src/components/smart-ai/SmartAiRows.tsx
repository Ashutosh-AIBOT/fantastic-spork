import React, { useMemo, useState } from 'react'
import { CARD_TYPES } from '../../../../shared/card-types'
import { useDashboardStore } from '../../hooks/useDashboard'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { useCreateCardUi } from '../../lib/create-card-ui'
import { personCards } from './person/way-cards'
import { SMART_ROWS, PAGE_KEY, slugOfCard } from './smart-pages'

const EMPTY_ITEMS: never[] = []
const cardTypeIcon = new Map(CARD_TYPES.map((t) => [t.id, t.label.split(' ')[0] || '📁']))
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

/** The rows of a Smart AI card in the card sidebar, with collapsible dropdown sections and an Add Cards flow under Ways to earn. */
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
  const [cardsCollapsed, setCardsCollapsed] = useState(false)

  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const personSlug = slugOfCard(projectId) ?? 'ashutosh'
  const addedCards = useMemo(
    () => personCards(entries.map((e) => e.project), personSlug),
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
                      onClick={() => onSelect(projectId, key)}
                    >
                      <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{r.icon}</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                    </button>
                  )
                })}

                {isWaysGroup ? (
                  <div style={{ display: 'grid', gap: 2, marginTop: 4 }}>
                    {addedCards.length > 0 ? (
                      <>
                        <button
                          type="button"
                          data-testid="smart-added-cards-toggle"
                          aria-expanded={!cardsCollapsed}
                          onClick={() => setCardsCollapsed((c) => !c)}
                          style={{
                            ...groupBtnStyle,
                            background: 'rgba(139, 92, 246, 0.08)',
                            borderColor: 'rgba(139, 92, 246, 0.2)',
                            color: '#c4b5fd'
                          }}
                        >
                          <span>Added cards ({addedCards.length})</span>
                          <span aria-hidden style={{ fontSize: 10 }}>{cardsCollapsed ? '▸' : '▾'}</span>
                        </button>
                        {!cardsCollapsed
                          ? addedCards.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                data-testid={`smart-added-card-${c.id}`}
                                className="basic-project-tab-btn"
                                onClick={() => selectProjectFromNavbar(c.id, c.profileId)}
                                title={c.name}
                              >
                                <span style={{ fontSize: 12, lineHeight: 1 }} aria-hidden>
                                  {cardTypeIcon.get(c.cardType ?? 'freelance') ?? '📁'}
                                </span>
                                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {c.name}
                                </span>
                              </button>
                            ))
                          : null}
                      </>
                    ) : null}

                    <button
                      type="button"
                      data-testid="smart-add-cards-btn"
                      className="basic-project-tab-btn"
                      onClick={() => useCreateCardUi.getState().open('freelance')}
                      style={{
                        marginTop: 2,
                        color: '#a78bfa',
                        border: '1px dashed rgba(139, 92, 246, 0.35)',
                        background: 'rgba(139, 92, 246, 0.06)'
                      }}
                    >
                      <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>➕</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                        {addedCards.length > 0 ? 'Add more card' : 'Add cards'}
                      </span>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
