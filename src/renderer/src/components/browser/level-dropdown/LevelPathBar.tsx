import React from 'react'
import type { CardLevelId } from '../../../../../shared/card-levels'
import { LevelDropdown } from './LevelDropdown'
import {
  buildLevelDropdowns,
  pickChildForLevel,
  type LevelNodesByLevel,
  type LevelSelectionMap,
  type WorldKind
} from './levelPath'

export interface LevelPathBarProps {
  world: WorldKind
  selected: LevelSelectionMap
  nodesByLevel: LevelNodesByLevel
  onSelectChange: (next: LevelSelectionMap) => void
  onOpenCard: (level: CardLevelId, cardId: string) => void
}

/** Renders the unified L1 -> L12 LevelDropdown chain for either Earthly Being or Voids Plans. */
export function LevelPathBar({
  world,
  selected,
  nodesByLevel,
  onSelectChange,
  onOpenCard
}: LevelPathBarProps): React.JSX.Element {
  const specs = buildLevelDropdowns({ world, selected, nodesByLevel })
  return (
    <>
      {specs.map((spec, idx) => (
        <LevelDropdown
          key={spec.level}
          level={spec.level}
          card={spec.card}
          sections={spec.sections}
          selectedChildId={spec.selectedChildId}
          infoLevel={idx}
          onOpenCard={(cardId) => onOpenCard(spec.level, cardId)}
          onPickChild={(childId) => onSelectChange(pickChildForLevel(selected, spec.level, childId))}
        />
      ))}
    </>
  )
}
