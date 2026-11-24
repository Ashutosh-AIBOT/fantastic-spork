import React, { useMemo } from 'react'
import { CARD_TYPES } from '../../../../../shared/card-types'
import type { ProjectCardType } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { selectProjectFromNavbar } from '../../../layout/navbar-project'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { cardsOfType } from './way-cards'
import { card, muted } from './ui'

const EMPTY_ITEMS: never[] = []
const typeMeta = new Map(CARD_TYPES.map((t) => [t.id, t]))

/** Rich, accent-themed hub page for one CardType, displaying only created cards of that exact type for the active person. */
export function CardTypePage({
  personId,
  cardTypeId
}: {
  personId: string
  cardTypeId: string
}): React.JSX.Element {
  const meta = typeMeta.get(cardTypeId as ProjectCardType)
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const cards = useMemo(
    () => (meta ? cardsOfType(entries.map((e) => e.project), personId, meta.id) : []),
    [entries, personId, meta]
  )

  if (!meta) {
    return <p style={{ color: muted }}>Unknown card type.</p>
  }

  const accent = meta.accent
  const openCreate = (): void => {
    useCreateCardUi.getState().open(meta.ready ? meta.id : 'freelance')
  }

  return (
    <div data-testid={`card-type-page-${meta.id}`} style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header
        style={{
          ...card,
          background: `linear-gradient(135deg, rgba(${accent}, 0.16), rgba(15, 23, 42, 0.85))`,
          border: `1px solid rgba(${accent}, 0.35)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'grid', gap: 6, maxWidth: 760 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.8vw, 32px)', fontWeight: 800 }}>
              {meta.label}
            </h1>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 99,
                background: meta.ready ? `rgba(${accent}, 0.2)` : 'rgba(255,255,255,0.06)',
                color: meta.ready ? `rgb(${accent})` : '#94a3b8',
                border: meta.ready ? `1px solid rgba(${accent}, 0.4)` : '1px solid rgba(255,255,255,0.1)'
              }}
            >
              {meta.ready ? 'Ready' : 'Coming soon'}
            </span>
          </div>
          <p style={{ margin: 0, color: '#cbd5e1', fontSize: 13.5, lineHeight: 1.5 }}>{meta.description}</p>
        </div>
        <button
          type="button"
          data-testid={`card-type-add-${meta.id}`}
          onClick={openCreate}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: `1px solid rgba(${accent}, 0.55)`,
            background: `rgba(${accent}, 0.24)`,
            color: '#f8fafc',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          + Add Card
        </button>
      </header>

      <section style={card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Created Cards ({cards.length})</h3>
        </div>

        {cards.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 14 }}>
            {cards.map((p) => (
              <div
                key={p.id}
                data-testid={`card-type-item-${p.id}`}
                style={{
                  padding: '16px 18px',
                  borderRadius: 12,
                  background: 'rgba(15, 23, 42, 0.72)',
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
                    {meta.label}
                  </span>
                  {p.workflowStatus ? (
                    <span style={{ fontSize: 11, color: '#94a3b8', textTransform: 'capitalize' }}>
                      {p.workflowStatus}
                    </span>
                  ) : null}
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>{p.name}</div>
                <button
                  type="button"
                  onClick={() => selectProjectFromNavbar(p.id, p.profileId)}
                  style={{
                    justifySelf: 'start',
                    padding: '7px 14px',
                    borderRadius: 8,
                    border: `1px solid rgba(${accent}, 0.4)`,
                    background: `rgba(${accent}, 0.14)`,
                    color: '#f8fafc',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Open Card →
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: '24px 20px',
              borderRadius: 12,
              border: '1px dashed rgba(255,255,255,0.14)',
              textAlign: 'center',
              color: muted,
              display: 'grid',
              gap: 10,
              justifyItems: 'center'
            }}
          >
            <div style={{ fontSize: 14, color: '#cbd5e1', fontWeight: 600 }}>
              No {meta.label.replace(/^[^\s]+\s*/, '')} cards created yet.
            </div>
            <div style={{ fontSize: 12.5 }}>
              Click <strong>+ Add Card</strong> to create a card for your profile.
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
