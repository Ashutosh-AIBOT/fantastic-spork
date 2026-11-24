import React from 'react'
import { CARD_TYPES } from '../../../../../shared/card-types'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { selectProjectFromNavbar } from '../../../layout/navbar-project'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { cardsForWay, defaultCardTypeForWay } from './way-cards'
import { card, muted } from './ui'

const EMPTY_ITEMS: never[] = []
const typeMeta = new Map(CARD_TYPES.map((t) => [t.id, t]))

/** Displays all project cards belonging to the active person for one Way to Earn, plus an "+ Add Card" button. */
export function WayProjectCards({ personId, wayId }: { personId: string; wayId: string }): React.JSX.Element {
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const projects = React.useMemo(() => entries.map((e) => e.project), [entries])
  const { matchingCards, relatedTypes } = React.useMemo(
    () => cardsForWay(projects, personId, wayId),
    [projects, personId, wayId]
  )

  const openAddCard = (): void => {
    useCreateCardUi.getState().open(defaultCardTypeForWay(wayId))
  }

  return (
    <section style={card} data-testid={`way-cards-${wayId}`}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 17 }}>Project Cards ({matchingCards.length})</h3>
          <p style={{ margin: '4px 0 0', fontSize: 12.5, color: muted }}>
            Only cards related to this section are shown here.
          </p>
        </div>
        <button
          type="button"
          data-testid={`way-add-card-${wayId}`}
          onClick={openAddCard}
          style={{
            padding: '8px 16px',
            borderRadius: 10,
            border: '1px solid rgba(139, 92, 246, 0.5)',
            background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.28), rgba(59, 130, 246, 0.22))',
            color: '#f8fafc',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          + Add Card
        </button>
      </div>

      {matchingCards.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {matchingCards.map((p) => {
            const meta = typeMeta.get(p.cardType ?? 'freelance')
            const accent = meta?.accent ?? '139, 92, 246'
            return (
              <div
                key={p.id}
                data-testid={`way-card-item-${p.id}`}
                style={{
                  padding: '14px 16px',
                  borderRadius: 12,
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: `1px solid rgba(${accent}, 0.35)`,
                  display: 'grid',
                  gap: 10
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 99,
                      background: `rgba(${accent}, 0.16)`,
                      color: `rgb(${accent})`,
                      border: `1px solid rgba(${accent}, 0.3)`
                    }}
                  >
                    {meta?.label ?? '📁 Project Card'}
                  </span>
                  {p.workflowStatus ? (
                    <span style={{ fontSize: 11, color: '#94a3b8', textTransform: 'capitalize' }}>
                      {p.workflowStatus}
                    </span>
                  ) : null}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>{p.name}</div>
                <button
                  type="button"
                  onClick={() => selectProjectFromNavbar(p.id, p.profileId)}
                  style={{
                    justifySelf: 'start',
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.14)',
                    background: 'rgba(255,255,255,0.06)',
                    color: '#e2e8f0',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Open Card →
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <div
          style={{
            padding: '16px 18px',
            borderRadius: 12,
            border: '1px dashed rgba(255,255,255,0.14)',
            color: muted,
            fontSize: 13,
            display: 'grid',
            gap: 8
          }}
        >
          <span>No project cards created for this section yet. Click <strong>+ Add Card</strong> to create one.</span>
          {relatedTypes.length > 0 ? (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
              {relatedTypes.map((t) => (
                <span
                  key={t.id}
                  style={{
                    fontSize: 11,
                    padding: '2px 8px',
                    borderRadius: 99,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: '#94a3b8'
                  }}
                >
                  {t.label}{t.ready ? '' : ' (Soon)'}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
