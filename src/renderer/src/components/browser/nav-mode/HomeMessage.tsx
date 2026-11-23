import React, { useState } from 'react'
import { placeName } from '../../../../../shared/cosmos'
import { useCanLive, useCosmos, useObservatory } from '../../../lib/cosmos'
import { profileHomeCardId } from '../../../../../shared/profile-home'
import { useOpenCard } from '../../../lib/open-card'
import { usePersonOn } from '../../../lib/people'
import { personById } from '../../../../../voidsplan'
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
  const profileHome = view === 'voidplans' && person ? profileHomeCardId(personById(person.id)?.slug ?? '') : null // the person's special Profile Home card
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
  if (profileHome) return <div className="home-message" role="status" data-testid="home-message"><div className="home-message-icon" aria-hidden>🏠</div><h2>{person!.name}</h2><p>Your pages, your goal, Xomni, Hermes, Paperclip, OpenClaw and the health of this laptop.</p><button type="button" data-testid="profile-home" onClick={() => useOpenCard.getState().open(profileHome)}>Profile Home</button></div>
  return (
    <div className="home-message" role="status" data-testid="home-message">
      <div className="home-message-icon" aria-hidden>🏠</div>
      <h2>Home is coming soon</h2>
      <p>For now Home is a plain browser. Use + to open a new tab, or choose Working Space to work with your cards.</p>
    </div>
  )
}
