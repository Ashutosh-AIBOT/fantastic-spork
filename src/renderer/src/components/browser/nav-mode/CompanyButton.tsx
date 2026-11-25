import React, { useState } from 'react'
import type { Company } from '../../../../../shared/company-contract'
import { useNavMode } from '../../../lib/nav-mode'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownItem } from '../../dropdown'
import { NewWorkspaceWindow } from './NewWorkspaceWindow'

/** Second navbar button (Company mode): Workspace Card at top, then choose the company/working space. */
export function CompanyButton({ companies, activeCompany, onSelectCompany, onCreateCompany }: { companies: Company[]; activeCompany: Company | null; onSelectCompany: (company: Company) => void; onCreateCompany?: (name: string) => Promise<void> }): React.JSX.Element {
  const noun = useNavMode((s) => (s.mode === 'companies' ? 'Company' : 'Working Space'))
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const [creating, setCreating] = useState(false)
  const current = activeCompany ?? companies[0] ?? null
  const cardLabel = `${noun === 'Company' ? 'Company Card' : 'Workspace Card'}${current ? `: ${current.name}` : ''}`
  return (
    <Dropdown testId="company-btn" ariaLabel={`${noun} selector`} title="Choose working space" infoLevel={7} icon="🏢" label={current?.name ?? `No ${noun.toLowerCase()}`} active={Boolean(current)}
      after={creating && onCreateCompany ? <NewWorkspaceWindow noun={noun} onCreate={onCreateCompany} onClose={() => setCreating(false)} /> : null}>
      {(close) => (
        <>
          <DropdownItem
            radio={false}
            selected={specialKind === 'workspace'}
            testId="company-workspace-card-open"
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openWorkspaceCard('overview')
              close()
            }}
          >
            🗂️ {cardLabel}
          </DropdownItem>
          {companies.length === 0 ? <div className="cosmic-navbar-dropdown-empty">{`No ${noun.toLowerCase()} yet. Create one from the account menu.`}</div> : null}
          {companies.map((c) => (
            <DropdownItem key={c.id} selected={c.id === current?.id} onSelect={() => { useSpecialCardUi.getState().closeSpecialCard(); onSelectCompany(c); close() }}>🏢 {c.name}</DropdownItem>
          ))}
          {onCreateCompany ? (
            <div className="cosmic-navbar-dropdown-footer">
              <button type="button" role="menuitem" className="cosmic-navbar-dropdown-item cosmic-navbar-add-card" data-testid="company-add-btn" onClick={() => { close(); setCreating(true) }}><span>➕ New {noun}</span></button>
            </div>
          ) : null}
        </>
      )}
    </Dropdown>
  )
}
