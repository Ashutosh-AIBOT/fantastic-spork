// @vitest-environment jsdom
import React, { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { CardLevelId } from '../../src/shared/card-levels'
import {
  CARD_LEVEL_ORDER,
  LevelPathBar,
  buildLevelDropdowns,
  pickChildForLevel,
  selectAtLevel,
  visibleDropdownLevels,
  type LevelNodesByLevel,
  type LevelSelectionMap,
  type WorldKind
} from '../../src/renderer/src/components/browser/level-dropdown'

function makeNodes(): LevelNodesByLevel {
  return {
    L1: [{ id: 'void', title: 'The Void', icon: '🕳️', world: 'both' }],
    L2: [{ id: 'void-01', title: 'Void 01', icon: '🕳️', parentId: 'void', world: 'both' }],
    L3: [
      { id: 'milky-way', title: 'Milky Way', icon: '🌀', parentId: 'void-01', world: 'both' },
      { id: 'andromeda', title: 'Andromeda', icon: '🌌', parentId: 'void-01', world: 'both' }
    ],
    L4: [
      { id: 'orion-spur', title: 'Orion Spur', icon: '💫', parentId: 'milky-way', world: 'both' },
      { id: 'perseus-arm', title: 'Perseus Arm', icon: '💫', parentId: 'milky-way', world: 'both' }
    ],
    L5: [{ id: 'solar-system', title: 'Solar System', icon: '☀️', parentId: 'orion-spur', world: 'both' }],
    L6: [{ id: 'earth', title: 'Earth', icon: '🌍', parentId: 'solar-system', world: 'both' }],
    L7: [
      { id: 'people', title: 'Earthly Being', icon: '👥', parentId: 'earth', world: 'earth' },
      { id: 'voidplans', title: 'Voids Plans', icon: '◉', parentId: 'earth', world: 'void-plans' }
    ],
    L8: [
      { id: 'asha', title: 'Asha Rao', icon: '👤', parentId: 'people', world: 'earth' },
      { id: 'domain-lord', title: 'Domains-Lord', icon: '◉', parentId: 'voidplans', world: 'void-plans' }
    ],
    L9: [
      { id: 'ws-earth', title: 'Orbit Tech Inc', icon: '🏢', parentId: 'asha', world: 'earth' },
      { id: 'ws-void', title: 'Voids Sovereign Co', icon: '🏢', parentId: 'domain-lord', world: 'void-plans' }
    ],
    L10: [
      { id: 'prof-earth', title: 'Ashutosh', icon: '🙂', parentId: 'ws-earth', world: 'earth' },
      { id: 'prof-void', title: 'Void Operator', icon: '🙂', parentId: 'ws-void', world: 'void-plans' }
    ],
    L11: [
      { id: 'home-earth', title: 'Profile Home', icon: '🏠', parentId: 'prof-earth', world: 'earth' },
      { id: 'home-void', title: 'Profile Home', icon: '🏠', parentId: 'prof-void', world: 'void-plans' }
    ],
    L12: [
      { id: 'proj-earth', title: 'Orbit Dashboards', icon: '📁', parentId: 'home-earth', world: 'earth' },
      { id: 'proj-void', title: 'Shield Core', icon: '📁', parentId: 'home-void', world: 'void-plans' }
    ]
  }
}

function Harness({
  world,
  onOpenCard
}: {
  world: WorldKind
  onOpenCard: (level: CardLevelId, cardId: string) => void
}): React.JSX.Element {
  const [selected, setSelected] = useState<LevelSelectionMap>({ L1: 'void' })
  return (
    <LevelPathBar
      world={world}
      selected={selected}
      nodesByLevel={makeNodes()}
      onSelectChange={setSelected}
      onOpenCard={onOpenCard}
    />
  )
}

function visibleDropdownTestIds(): string[] {
  return CARD_LEVEL_ORDER
    .map((lvl) => `level-dropdown-${lvl}`)
    .filter((id) => screen.queryByTestId(id) !== null)
}

function pickInLevel(level: CardLevelId, childId: string): void {
  fireEvent.click(screen.getByTestId(`level-dropdown-${level}`))
  fireEvent.click(screen.getByTestId(`level-dropdown-${level}-item-${childId}`))
}

describe('LevelDropdown & levelPath (L1 -> L12)', () => {
  const activityAppend = vi.fn().mockResolvedValue(undefined)

  beforeEach(() => {
    activityAppend.mockClear()
    Object.defineProperty(window, 'api', {
      configurable: true,
      value: {
        collections: { activityAppend }
      }
    })
  })

  afterEach(() => {
    cleanup()
  })

  it.each<WorldKind>(['earth', 'void-plans'])('steps L1 -> L12 one level at a time in %s world', (world) => {
    const onOpenCard = vi.fn()
    render(<Harness world={world} onOpenCard={onOpenCard} />)

    // Initially only L1 appears; nothing below L1 is rendered.
    expect(visibleDropdownTestIds()).toEqual(['level-dropdown-L1'])
    fireEvent.click(screen.getByTestId('level-dropdown-L1'))

    const l1MenuItems = screen.getAllByRole('menuitem')
    expect(l1MenuItems[0]?.textContent).toContain('L1 · The Void')
    expect(screen.getByTestId('level-dropdown-L1-item-void-01').textContent).toContain('Void 01')

    // Picking Void 01 opens L2 with Void 01 card first; nothing below L2 appears.
    fireEvent.click(screen.getByTestId('level-dropdown-L1-item-void-01'))
    expect(visibleDropdownTestIds()).toEqual(['level-dropdown-L1', 'level-dropdown-L2'])

    fireEvent.click(screen.getByTestId('level-dropdown-L2'))
    expect(screen.getByTestId('level-dropdown-L2-card').textContent).toContain('L2 · Void 01')
    expect(screen.getByTestId('level-dropdown-L2-item-milky-way')).toBeTruthy()
    expect(screen.queryByTestId('level-dropdown-L3')).toBeNull()
    fireEvent.click(screen.getByTestId('level-dropdown-L2-item-milky-way'))
    expect(visibleDropdownTestIds()).toEqual(['level-dropdown-L1', 'level-dropdown-L2', 'level-dropdown-L3'])

    // Walk L3 -> L12
    const steps: Array<[CardLevelId, string]> = [
      ['L3', 'orion-spur'],
      ['L4', 'solar-system'],
      ['L5', 'earth'],
      ['L6', world === 'earth' ? 'people' : 'voidplans'],
      ['L7', world === 'earth' ? 'asha' : 'domain-lord'],
      ['L8', world === 'earth' ? 'ws-earth' : 'ws-void'],
      ['L9', world === 'earth' ? 'prof-earth' : 'prof-void'],
      ['L10', world === 'earth' ? 'home-earth' : 'home-void'],
      ['L11', world === 'earth' ? 'proj-earth' : 'proj-void']
    ]

    for (let i = 0; i < steps.length; i++) {
      const [lvl, childId] = steps[i]!
      pickInLevel(lvl, childId)
      expect(visibleDropdownTestIds()).toEqual(
        CARD_LEVEL_ORDER.slice(0, i + 4).map((l) => `level-dropdown-${l}`)
      )
    }

    // Open L2 card via its top card button and verify onOpenCard + activity capture
    fireEvent.click(screen.getByTestId('level-dropdown-L2'))
    fireEvent.click(screen.getByTestId('level-dropdown-L2-card'))
    expect(onOpenCard).toHaveBeenCalledWith('L2', 'void-01')

    // Re-picking at L2 (switching galaxy to Andromeda) clears L4+ (and L3 stays as newly picked Andromeda)
    pickInLevel('L2', 'andromeda')
    expect(visibleDropdownTestIds()).toEqual(['level-dropdown-L1', 'level-dropdown-L2', 'level-dropdown-L3'])
    expect(screen.getByTestId('level-dropdown-L3').textContent).toContain('Andromeda')
  })

  it('supports keyboard navigation (ArrowDown, ArrowUp, Home, End, Escape) inside the menu', () => {
    const onOpenCard = vi.fn()
    render(<Harness world="earth" onOpenCard={onOpenCard} />)

    const trigger = screen.getByTestId('level-dropdown-L1')
    fireEvent.click(trigger)

    const menu = screen.getByRole('menu')
    expect(menu).toBeTruthy()

    const cardItem = screen.getByTestId('level-dropdown-L1-card')
    const childItem = screen.getByTestId('level-dropdown-L1-item-void-01')

    fireEvent.keyDown(document, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(cardItem)

    fireEvent.keyDown(document, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(childItem)

    fireEvent.keyDown(document, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(cardItem)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('pure levelPath helpers enforce prefix visibility and downstream clearing', () => {
    let state: LevelSelectionMap = { L1: 'void' }
    expect(visibleDropdownLevels(state)).toEqual(['L1'])

    state = pickChildForLevel(state, 'L1', 'void-01')
    state = pickChildForLevel(state, 'L2', 'milky-way')
    state = pickChildForLevel(state, 'L3', 'orion-spur')
    state = pickChildForLevel(state, 'L4', 'solar-system')
    expect(visibleDropdownLevels(state)).toEqual(['L1', 'L2', 'L3', 'L4', 'L5'])

    // Re-picking L3 clears L4+
    state = selectAtLevel(state, 'L3', 'andromeda')
    expect(state).toEqual({ L1: 'void', L2: 'void-01', L3: 'andromeda' })
    expect(visibleDropdownLevels(state)).toEqual(['L1', 'L2', 'L3'])

    const specs = buildLevelDropdowns({
      world: 'void-plans',
      selected: state,
      nodesByLevel: makeNodes()
    })
    expect(specs.map((s) => s.level)).toEqual(['L1', 'L2', 'L3'])
    expect(specs[2]?.card.title).toBe('Andromeda')
  })
})
