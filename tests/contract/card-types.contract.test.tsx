// @vitest-environment jsdom
import React from 'react'
import { describe } from 'vitest'
import { CARD_TYPES } from '../../src/shared/card-types'
import { describeCardContract } from './card-contract'
import { renderL12Card } from './l12-helper'
import { ProjectCardRows } from '../../src/renderer/src/components/project-card'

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
      renderTabs: () => <ProjectCardRows projectId={cardId} selected active="dashboard" onSelect={() => undefined} scope={[]} />
    })
  }
})
