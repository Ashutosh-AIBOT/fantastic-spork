import React, { useState } from 'react'
import { placeName } from '../../../../../shared/cosmos'
import { useCanLive, useCosmos, useObservatory } from '../../../lib/cosmos'
import { usePersonOn } from '../../../lib/people'
import { PersonHomePage } from '../../person-home'
import { CreateAccount } from './CreateAccount'

/**
 * The whole Home screen for now. Where life is not possible it says Coming soon. Where it is and nobody has an account yet it welcomes the
 * new person to create one. Otherwise it is the plain Home text.
 */
export function HomeMessage(): React.JSX.Element {
  const path = useCosmos((s) => s.path)
  const canLive = useCanLive()
  const view = useObservatory((s) => s.view)
  const person = usePersonOn(path.planet)
  const [creating, setCreating] = useState(false)
  if (!canLive) {
    return (
      <div className="home-message" role="status" data-testid="home-message">
        <div className="home-message-icon" aria-hidden>🔭</div>
        <h2>Coming soon</h2>
        <p>{placeName(path)} has nothing here yet. Cards and working spaces live where people can live, under Planet People.</p>
      </div>
    )
  }
  if ((view === 'people' || view === 'voidplans') && !person) {
    return (
      <div className="home-message" role="status" data-testid="home-message">
        <div className="home-message-icon" aria-hidden>👤</div>
        <h2>Welcome to {placeName(path)}</h2>
        <p>Create your account to start. Your Home, working spaces and cards will belong to you.</p>
        <button type="button" data-testid="welcome-create" onClick={() => setCreating(true)}>Create your account</button>
        {creating ? <CreateAccount onClose={() => setCreating(false)} /> : null}
      </div>
    )
  }
  if (view === 'voidplans' && person) return <PersonHomePage id={person.id} name={person.name} />
  return (
    <div className="home-message" role="status" data-testid="home-message">
      <div className="home-message-icon" aria-hidden>🏠</div>
      <h2>Home is coming soon</h2>
      <p>For now Home is a plain browser. Use + to open a new tab, or choose Working Space to work with your cards.</p>
    </div>
  )
}
