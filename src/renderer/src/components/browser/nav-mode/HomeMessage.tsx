import React from 'react'

/** The whole Home screen for now. */
export function HomeMessage(): React.JSX.Element {
  return (
    <div className="home-message" role="status" data-testid="home-message">
      <div className="home-message-icon" aria-hidden>🏠</div>
      <h2>Home is coming soon</h2>
      <p>For now Home is a plain browser. Use + to open a new tab, or choose Working Space to work with your cards.</p>
    </div>
  )
}
