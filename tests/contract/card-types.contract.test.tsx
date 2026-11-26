// @vitest-environment jsdom
import { describe } from 'vitest'
import { CARD_TYPES } from '../../src/shared/card-types'
import { describeCardContract } from './card-contract'
import { renderL12Card } from './l12-helper'

const USER_TYPES = CARD_TYPES.filter((t) => !t.system)

describe(`Card Contract Kit — All ${USER_TYPES.length} Project Card Types`, () => {
  for (const t of USER_TYPES) {
    const cardId = `vp-ashutosh-card-${t.id}-1`
    describeCardContract({
      level: 'L12',
      cardId,
      view: { specialKind: null, selectedCardId: cardId },
      label: t.label,
      render: () => renderL12Card(cardId, t.label, t.id),
      knownFailure: 'L12 DashboardPage renders KpiTiles without sidebar Overview/About/Xomni tabs directly inside DashboardPage'
    })
  }
})
