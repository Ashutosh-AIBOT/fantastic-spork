import React from 'react'
import { armsOf, galaxies, lifeOf, planetsOf, systemsOf, type CosmosItem } from '../../../../shared/cosmos'
import { useCosmos } from '../../lib/cosmos'
import { useWelcomeUi } from './use-welcome'

function Choices({ title, items, value, onPick }: { title: string; items: readonly CosmosItem[]; value: string; onPick: (id: string) => void }): React.JSX.Element | null {
  if (items.length === 0) return null
  return (
    <section className="welcome-level" aria-label={title}>
      <h4>{title}</h4>
      <div className="welcome-choices" role="radiogroup" aria-label={title}>
        {items.map((i) => (
          <button key={i.id} type="button" role="radio" aria-checked={i.id === value} className={`welcome-choice${i.id === value ? ' is-picked' : ''}`} data-testid={`welcome-pick-${i.id}`} onClick={() => onPick(i.id)}>
            <span className="welcome-choice-icon" aria-hidden="true">{i.icon}</span>
            <span><b>{i.name}</b>{i.stars?.length ? <small>{i.stars.join(', ')}</small> : null}</span>
            {i.ours ? <span className="welcome-you" role="img" aria-label="You are here" title="You are here">●</span> : null}
          </button>
        ))}
      </div>
    </section>
  )
}

/** Step 1: choose where you are. Each choice opens the next list below it, from the real names in the data. A planet where life is not possible says why. */
export function PlaceStep(): React.JSX.Element {
  const { path, pick, goHome } = useCosmos()
  const set = useWelcomeUi((s) => s.set)
  const planets = planetsOf(path.system)
  const planet = planets.find((p) => p.id === path.planet)
  const life = lifeOf(path.planet)
  const complete = Boolean(planet)
  return (
    <div className="welcome-card is-wide" data-testid="welcome-place">
      <h2>Where are you?</h2>
      <p className="welcome-lead">Choose your galaxy, then each place inside it, down to your planet.</p>
      <div className="welcome-levels">
      <Choices title="Galaxy" items={galaxies()} value={path.galaxy} onPick={(id) => pick('galaxy', id)} />
      <Choices title="Spiral Arm" items={armsOf(path.galaxy)} value={path.arm} onPick={(id) => pick('arm', id)} />
      <Choices title="Star System" items={systemsOf(path.arm)} value={path.system} onPick={(id) => pick('system', id)} />
      <Choices title="Planet" items={planets} value={path.planet} onPick={(id) => pick('planet', id)} />
      </div>
      {!complete ? <p className="welcome-note" role="status">Nothing real is listed below this choice yet. Pick another place to continue.</p> : null}
      {complete && !life.possible ? (
        <div className="welcome-note is-warn" role="alert" data-testid="welcome-no-life">
          <b>Life is not possible on {planet?.name} yet</b>
          <p>{life.reason}</p>
          <p>You can create your identity on Earth, the only world where life is possible for now. When a settlement is established on {planet?.name} and life becomes possible, come back and start here.</p>
          <button type="button" className="welcome-secondary" data-testid="welcome-go-earth" onClick={goHome}>Go to Earth</button>
        </div>
      ) : null}
      <div className="welcome-actions">
        <button type="button" className="welcome-primary" data-testid="welcome-place-next" disabled={!complete || !life.possible} onClick={() => set({ placeConfirmed: true })}>Continue</button>
      </div>
    </div>
  )
}
