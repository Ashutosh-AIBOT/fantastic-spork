import React from 'react'
import { placeName } from '../../../../../shared/cosmos'
import { useCosmos, useOnEarth } from '../../../lib/cosmos'

/** The whole Home screen for now. Away from Earth it says Coming soon: cards, profiles and working spaces belong to Earth › Planet People. */
export function HomeMessage(): React.JSX.Element {
  const path = useCosmos((s) => s.path)
  const onEarth = useOnEarth()
  if (!onEarth) {
    return (
      <div className="home-message" role="status" data-testid="home-message">
        <div className="home-message-icon" aria-hidden>🔭</div>
        <h2>Coming soon</h2>
        <p>{placeName(path)} has nothing here yet. Cards and working spaces live on Earth, under Planet People.</p>
      </div>
    )
  }
  return (
    <div className="home-message" role="status" data-testid="home-message">
      <div className="home-message-icon" aria-hidden>🏠</div>
      <h2>Home is coming soon</h2>
      <p>For now Home is a plain browser. Use + to open a new tab, or choose Working Space to work with your cards.</p>
    </div>
  )
}
