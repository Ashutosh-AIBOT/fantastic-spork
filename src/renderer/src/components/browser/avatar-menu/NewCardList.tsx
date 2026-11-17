import React, { useState } from 'react'
import { CARD_TYPES } from '../../../../../shared/card-types'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { Chip } from './MenuItem'

/** "+ New Card": a small button that opens a two-column list of every card type; each opens the create-card window with that type chosen. */
export function NewCardList({ onNewFreelancer, close }: { onNewFreelancer?: () => void; close: () => void }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="avatar-chips"><Chip icon="➕" label={`New Card ${open ? '▴' : '▾'}`} onClick={() => setOpen((o) => !o)} testId="menu-new-card" /></div>
      {open ? (
        <div className="avatar-type-grid" data-testid="menu-new-card-list">
          {onNewFreelancer ? <Chip icon="📁" label="+ Freelancer Project Card" onClick={() => { close(); onNewFreelancer() }} testId="menu-new-freelancer" /> : null}
          {CARD_TYPES.filter((t) => t.id !== 'freelance').map((t) => (
            <Chip key={t.id} icon="" label={`+ ${t.label}`} onClick={() => { close(); useCreateCardUi.getState().open(t.id) }} testId={`menu-new-${t.id}`} />
          ))}
        </div>
      ) : null}
    </>
  )
}
