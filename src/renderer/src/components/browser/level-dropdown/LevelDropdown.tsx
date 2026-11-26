import React from 'react'
import type { CardLevelId } from '../../../../../shared/card-levels'
import { ensureActivityCapture } from '../../../lib/activity/use-card-activity'
import { Dropdown, DropdownItem } from '../../dropdown'

export interface LevelDropdownCard {
  id: string
  title: string
  icon: React.ReactNode
  subtitle?: string
  active?: boolean
}

export interface LevelDropdownItem {
  id: string
  title: string
  icon: React.ReactNode
  subtitle?: string
}

export interface LevelDropdownSection {
  title: string
  items: ReadonlyArray<LevelDropdownItem>
  emptyText?: string
}

export interface LevelDropdownProps {
  level: CardLevelId
  card: LevelDropdownCard
  sections: ReadonlyArray<LevelDropdownSection>
  selectedChildId: string | null
  onOpenCard: (cardId: string) => void
  onPickChild: (childId: string, sectionTitle?: string) => void
  testId?: string
  ariaLabel?: string
  pillLabel?: React.ReactNode
  pillIcon?: React.ReactNode
  infoLevel?: number
  containerClass?: string
  buttonClass?: string
  noArrow?: boolean
  locked?: boolean
  badge?: React.ReactNode
  footer?: React.ReactNode
  after?: React.ReactNode
}

/**
 * Unified top-bar dropdown for every level L1..L12:
 * renders the level's own card button first, followed by sections of its children.
 */
export function LevelDropdown({
  level,
  card,
  sections,
  selectedChildId,
  onOpenCard,
  onPickChild,
  testId,
  ariaLabel,
  pillLabel,
  pillIcon,
  infoLevel,
  containerClass = 'cosmos-level',
  buttonClass,
  noArrow,
  locked,
  badge,
  footer,
  after
}: LevelDropdownProps): React.JSX.Element {
  const resolvedTestId = testId ?? `level-dropdown-${level}`
  const resolvedLabel = pillLabel ?? card.title
  const resolvedIcon = pillIcon ?? card.icon

  return (
    <Dropdown
      testId={resolvedTestId}
      ariaLabel={ariaLabel ?? `${level} ${card.title} selector`}
      title={card.title}
      icon={resolvedIcon}
      label={resolvedLabel}
      active={card.active ?? true}
      infoLevel={infoLevel}
      containerClass={containerClass}
      buttonClass={buttonClass}
      noArrow={noArrow}
      locked={locked}
      badge={badge}
      after={after}
    >
      {(close) => (
        <>
          <DropdownItem
            radio={false}
            selected={Boolean(card.active)}
            testId={`${resolvedTestId}-card`}
            onSelect={() => {
              ensureActivityCapture()?.record({
                kind: 'open',
                cardId: card.id,
                level,
                detail: card.title
              })
              onOpenCard(card.id)
              close()
            }}
          >
            {card.icon} {level} · {card.title}
            {card.subtitle ? <small className="nav-mode-hint"> {card.subtitle}</small> : null}
          </DropdownItem>

          {sections.map((section) => (
            <React.Fragment key={section.title}>
              <div className="cosmic-navbar-dropdown-header">{section.title}</div>
              {section.items.length === 0 && section.emptyText ? (
                <div className="cosmic-navbar-dropdown-empty">{section.emptyText}</div>
              ) : null}
              {section.items.map((item) => (
                <DropdownItem
                  key={item.id}
                  testId={`${resolvedTestId}-item-${item.id}`}
                  selected={item.id === selectedChildId}
                  onSelect={() => {
                    onPickChild(item.id, section.title)
                    close()
                  }}
                >
                  {item.icon} {item.title}
                  {item.subtitle ? <small className="nav-mode-hint"> {item.subtitle}</small> : null}
                </DropdownItem>
              ))}
            </React.Fragment>
          ))}

          {footer}
        </>
      )}
    </Dropdown>
  )
}
