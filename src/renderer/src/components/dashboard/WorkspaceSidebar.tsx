import type React from 'react'
import { Fragment } from 'react'
import { useWorkspaceSidebarData, type WorkspaceSidebarProps } from './workspace-sidebar/use-workspace-sidebar-data'
import { Row, Chevron } from './workspace-sidebar/parts'
import { InfoSection } from './workspace-sidebar/InfoSection'
import { SlackSection } from './workspace-sidebar/SlackSection'
import { XomniSection } from './workspace-sidebar/XomniSection'
import { RowsSection } from './workspace-sidebar/RowsSection'
import NavIcon from './nav-icons'
import { NAV_WIDTH_DEFAULT, NAV_WIDTH_MAX, NAV_WIDTH_MIN, railSectionSelection } from './workspace-nav'

export type { WorkspaceSidebarProps }

export default function WorkspaceSidebar(props: WorkspaceSidebarProps): React.JSX.Element {
  const d = useWorkspaceSidebarData(props)
  const { nav, onSelect, onOpenGroup, onToggleCollapse, onToggleSection, onResize, startResize, onResizeKey, collapsed, asideRef, activeSections, onOpenAdd, isAddHidden } = d
  return (
    <aside
      ref={asideRef}
      className={`ws-nav${collapsed ? ' is-collapsed' : ''}`}
      aria-label="Workspace navigation"
    >
      <div className="ws-nav-collapse">
        <button
          type="button"
          className="ws-nav-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <span aria-hidden>{collapsed ? '»' : '«'}</span>
        </button>
      </div>

      <nav className="ws-nav-list">
        <Row
          fixed
          icon="dashboard"
          label="Dashboard"
          title="Dashboard"
          active={nav.openGroup === 'dash'}
          onClick={() => onOpenGroup('dash')}
        />

        {activeSections.map((section) => {
          const sectionOpen = nav.openSections.includes(section.key)
          const rail = railSectionSelection(nav, section.key)
          // A closed section that owns what the centre shows keeps the accent
          // marker, so the active body always has a visible home.
          const holding = !sectionOpen && nav.openGroup === section.key
          return (
            <Fragment key={section.key}>
              {/* Collapsed rail: the whole section is one icon that restores
                  its last picked row. Hidden while expanded. */}
              <Row
                railOnly
                icon={section.icon}
                label={section.label}
                title={section.label}
                active={nav.openGroup === section.key}
                onClick={() => {
                  if (rail) onSelect(rail)
                  else onOpenGroup(section.key)
                }}
              />

              <button
                type="button"
                className={`ws-nav-section${sectionOpen ? ' is-open' : ''}${holding ? ' is-holding' : ''}`}
                aria-expanded={sectionOpen}
                onClick={() => onToggleSection(section.key)}
              >
                <span className="ws-nav-label">{section.label}</span>
                <Chevron open={sectionOpen} />
              </button>

              {sectionOpen &&
                (section.key === 'info' ? <InfoSection d={d} section={section} />
                : section.key === 'slack' ? <SlackSection d={d} section={section} />
                : section.key === 'xomni' ? <XomniSection d={d} section={section} />
                : <RowsSection d={d} section={section} />)}
            </Fragment>
          )
        })}
      </nav>

      <div
        className="ws-nav-footer"
        style={{
          display: collapsed ? 'flex' : 'grid',
          flexDirection: collapsed ? 'column' : undefined,
          gridTemplateColumns: !collapsed ? (onOpenAdd && !isAddHidden ? '1fr 1fr' : '1fr') : undefined,
          gap: 6,
          padding: collapsed ? '8px 6px' : '8px 10px',
          alignItems: 'center',
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        {onOpenAdd && !isAddHidden && (
          <button
            type="button"
            className="ws-nav-item ws-nav-add-btn"
            onClick={onOpenAdd}
            title="Add platform, workspace, or link to this card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              background: 'color-mix(in srgb, var(--accent) 18%, rgba(255, 255, 255, 0.05))',
              border: '1px solid color-mix(in srgb, var(--accent) 55%, transparent)',
              borderRadius: 7,
              padding: collapsed ? 0 : '0 8px',
              width: '100%',
              height: 34,
              fontSize: '12px',
              fontWeight: 650,
              color: '#fff',
              cursor: 'pointer',
              boxShadow: '0 2px 5px rgba(0, 0, 0, 0.2)',
              transition: 'all 0.15s ease',
              minWidth: 0,
              overflow: 'hidden'
            }}
          >
            <span style={{ fontSize: '13px', flexShrink: 0 }}>➕</span>
            {!collapsed && (
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                + Add
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          className={`ws-nav-item ws-nav-fixed${nav.openGroup === 'settings' ? ' is-active' : ''}`}
          onClick={() => onOpenGroup('settings')}
          title="Project Card Settings"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            background: nav.openGroup === 'settings' ? 'color-mix(in srgb, var(--accent) 25%, transparent)' : 'rgba(255, 255, 255, 0.04)',
            border: nav.openGroup === 'settings' ? '1px solid var(--accent)' : '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 7,
            padding: collapsed ? 0 : '0 8px',
            width: '100%',
            height: 34,
            fontSize: '12px',
            fontWeight: 600,
            color: nav.openGroup === 'settings' ? '#fff' : 'var(--text-faint, #94a3b8)',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            minWidth: 0,
            overflow: 'hidden'
          }}
        >
          <span className="ws-nav-glyph" style={{ display: 'inline-flex' }}>
            <NavIcon name="settings" />
          </span>
          {!collapsed && (
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Settings
            </span>
          )}
        </button>
      </div>

      {!collapsed && (
        <div
          className="ws-nav-resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuenow={nav.width}
          aria-valuemin={NAV_WIDTH_MIN}
          aria-valuemax={NAV_WIDTH_MAX}
          tabIndex={0}
          title="Drag to resize · double-click to reset"
          onPointerDown={startResize}
          onKeyDown={onResizeKey}
          onDoubleClick={() => onResize(NAV_WIDTH_DEFAULT)}
        />
      )}
    </aside>
  )
}
