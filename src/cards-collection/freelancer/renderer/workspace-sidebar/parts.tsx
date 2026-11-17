import type React from 'react'
import type { CardView } from '../card-view'
import NavIcon from '../nav-icons'
import { detailMeta } from '../guide-model'
import { detailKeyOf, guideSectionOf, isDetailId, isGuideId, type SelectionId } from '../workspace-nav'



/** Real counts only — a row with nothing in it is dimmed, never given a badge. */
export function rowCount(view: CardView, id: SelectionId): number | undefined {
  if (isDetailId(id)) return detailMeta(view.rightSidebar, detailKeyOf(id)).count
  if (!isGuideId(id)) return undefined
  const l = view.leftSidebar
  switch (guideSectionOf(id)) {
    case 2:
      return l.requirements.length
    case 3:
      return (
        l.scopeDeliverables.inScope.length +
        l.scopeDeliverables.outOfScope.length +
        l.scopeDeliverables.deliverables.length
      )
    case 4:
      return l.decisions.length
    case 5:
      return l.commitments.length
    case 6:
      return l.files.length
    case 7:
      return l.peopleChannels.people.length
    default:
      return undefined
  }
}

export function Chevron({ open }: { open: boolean }): React.JSX.Element {
  return (
    <svg
      className={`ws-nav-chevron${open ? ' is-open' : ''}`}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9.5l6 6 6-6" />
    </svg>
  )
}

interface RowProps {
  label: string
  active: boolean
  onClick: () => void
  icon?: string
  count?: number
  disabled?: boolean
  title?: string
  railOnly?: boolean
  /** Dashboard and Settings live in both the rail and the expanded panel. */
  fixed?: boolean
  leaf?: boolean
  /** A short real-state word after the label — 'synced', never a count. */
  tag?: string
}

/** One selectable line: a top-level row with an icon, or a leaf under a
 * Project info sub-group (no icon, indented). */
export function Row({
  label,
  active,
  onClick,
  icon,
  count,
  disabled,
  title,
  railOnly,
  fixed,
  leaf,
  tag
}: RowProps): React.JSX.Element {
  const cls = [
    leaf ? 'ws-nav-subitem' : 'ws-nav-item',
    active ? ' is-active' : '',
    count === 0 ? ' is-empty' : '',
    railOnly ? ' ws-nav-railonly' : '',
    fixed ? ' ws-nav-fixed' : ''
  ].join('')
  return (
    <button
      type="button"
      className={cls}
      aria-disabled={disabled || undefined}
      title={title ?? label}
      aria-label={label}
      aria-current={active ? 'true' : undefined}
      onClick={disabled ? undefined : onClick}
    >
      {icon && (
        <span className="ws-nav-icon">
          <NavIcon name={icon} />
        </span>
      )}
      <span className="ws-nav-label">{label}</span>
      {tag && <span className="ws-nav-tag">{tag}</span>}
      {typeof count === 'number' && <span className="ws-nav-count">{count}</span>}
    </button>
  )
}

