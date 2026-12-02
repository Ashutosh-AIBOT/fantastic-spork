import React from 'react'
import { CARD_TYPES } from '../../../../../shared/card-types'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { selectProjectFromNavbar } from '../../../layout/navbar-project'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { cardsForWay, defaultCardTypeForWay } from './way-cards'

const EMPTY_ITEMS: never[] = []
const typeMeta = new Map(CARD_TYPES.map((t) => [t.id, t]))

/** Displays all project cards belonging to the active person for one Way to Earn, plus an "+ Add Card" button. */
export function WayProjectCards({ personId, profileId, wayId }: { personId: string; profileId?: string; wayId: string }): React.JSX.Element {
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  const projects = React.useMemo(() => entries.map((e) => e.project), [entries])
  const { matchingCards, relatedTypes } = React.useMemo(
    () => cardsForWay(projects, personId, wayId, profileId),
    [projects, personId, wayId, profileId]
  )

  const openAddCard = (): void => {
    useCreateCardUi.getState().open(defaultCardTypeForWay(wayId))
  }

  return (
    <section className="u-card" data-testid={`way-cards-${wayId}`}>
      <div className="s-8d8349a1">
        <div>
          <h3 className="s-a270944d">Project Cards ({matchingCards.length})</h3>
          <p className="u-muted s-c748afed">
            Only cards related to this section are shown here.
          </p>
        </div>
        <button
          type="button"
          data-testid={`way-add-card-${wayId}`}
          onClick={openAddCard}
          className="u-bd-accent-soft u-bg-accent u-text s-58bde966"
        >
          + Add Card
        </button>
      </div>

      {matchingCards.length > 0 ? (
        <div className="s-4da68dfc">
          {matchingCards.map((p) => {
            const meta = typeMeta.get(p.cardType ?? 'freelance')
            return (
              <div
                key={p.id}
                data-testid={`way-card-item-${p.id}`}
                className="u-s2 u-bd-accent-soft s-524d8d90"
              >
                <div className="s-22305827">
                  <span
                    className="u-wash-accent u-accent u-bd-accent-soft s-b8086823"
                  >
                    {meta?.label ?? '📁 Project Card'}
                  </span>
                  {p.workflowStatus ? (
                    <span className="u-muted s-7e46d905">
                      {p.workflowStatus}
                    </span>
                  ) : null}
                </div>
                <div className="u-text s-9451727f">{p.name}</div>
                <button
                  type="button"
                  onClick={() => selectProjectFromNavbar(p.id, p.profileId)}
                  className="u-bd-strong u-hover u-text s-89fb9e33"
                >
                  Open Card →
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <div
          className="u-bd-dashed u-muted s-76d81736"
        >
          <span>No project cards created for this section yet. Click <strong>+ Add Card</strong> to create one.</span>
          {relatedTypes.length > 0 ? (
            <div className="s-c222aa4e">
              {relatedTypes.map((t) => (
                <span
                  key={t.id}
                  className="u-s1 u-bd u-muted s-8b082830"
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
