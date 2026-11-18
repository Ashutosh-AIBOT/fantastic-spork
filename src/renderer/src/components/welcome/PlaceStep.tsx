import React from 'react'
import { HOME_PATH, armsOf, galaxies, lifeOf, planetsOf, systemsOf, type CosmosItem, type CosmosPath } from '../../../../shared/cosmos'
import { useCosmos } from '../../lib/cosmos'
import { useWelcomeUi } from './use-welcome'

type Level = keyof CosmosPath
const ORDER: readonly Level[] = ['galaxy', 'arm', 'system', 'planet']

function Choices({ title, noun, items, value, emptyText, onPick }: { title: string; noun: string; items: readonly CosmosItem[]; value?: string; emptyText: string; onPick: (id: string) => void }): React.JSX.Element {
  return (
    <section className="welcome-level" aria-label={title} data-testid={`welcome-level-${noun}`}>
      <h4>{title}{items.length > 0 ? <span> · {items.length} charted</span> : null}</h4>
      {items.length === 0 ? (
        <p className="welcome-empty" role="status">{emptyText}</p>
      ) : (
        <div className="welcome-choices" role="radiogroup" aria-label={title}>
          {items.map((i) => (
            <button key={i.id} type="button" role="radio" aria-checked={i.id === value} className={`welcome-choice${i.id === value ? ' is-picked' : ''}`} data-testid={`welcome-pick-${i.id}`} onClick={() => onPick(i.id)}>
              <span className="welcome-choice-icon" aria-hidden="true">{i.icon}</span>
              <span><b>{i.name}</b>{i.stars?.length ? <small>{i.stars.join(', ')}</small> : null}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

/** Step 1, as a game: only the galaxies show at first and nothing is chosen. Each choice opens the next map, with only what is really charted (even if that is nothing). A planet where life is not possible says why. */
export function PlaceStep(): React.JSX.Element {
  const place = useWelcomeUi((s) => s.place)
  const set = useWelcomeUi((s) => s.set)
  const setPath = useCosmos((s) => s.setPath)
  const choose = (level: Level, id: string): void => {
    const keep = ORDER.slice(0, ORDER.indexOf(level)).reduce<Partial<CosmosPath>>((p, k) => ({ ...p, [k]: place[k] }), {})
    set({ place: { ...keep, [level]: id } })
  }
  const galaxy = galaxies().find((g) => g.id === place.galaxy)
  const arms = place.galaxy ? armsOf(place.galaxy) : []
  const arm = arms.find((a) => a.id === place.arm)
  const systems = place.arm ? systemsOf(place.arm) : []
  const system = systems.find((s) => s.id === place.system)
  const planets = place.system ? planetsOf(place.system) : []
  const planet = planets.find((p) => p.id === place.planet)
  const life = planet ? lifeOf(planet.id) : null
  const journey = [galaxy, arm, system, planet].filter((x): x is CosmosItem => Boolean(x))
  return (
    <div className="welcome-card is-wide" data-testid="welcome-place">
      <h2>Find your planet</h2>
      <p className="welcome-lead">Start with a galaxy and zoom in. Each choice opens the next map.</p>
      <p className="welcome-journey" data-testid="welcome-journey" aria-live="polite">{journey.length === 0 ? 'Your journey starts here.' : journey.map((j) => j.name).join('  ›  ')}</p>
      <div className="welcome-levels">
        <Choices title="Galaxy" noun="galaxy" items={galaxies()} value={place.galaxy} emptyText="" onPick={(id) => choose('galaxy', id)} />
        {galaxy ? <Choices title="Spiral Arm" noun="arm" items={arms} value={place.arm} emptyText={`No spiral arms are charted for ${galaxy.name} yet.`} onPick={(id) => choose('arm', id)} /> : null}
        {arm ? <Choices title="Star System" noun="system" items={systems} value={place.system} emptyText={`No star systems are charted in ${arm.name} yet.`} onPick={(id) => choose('system', id)} /> : null}
        {system ? <Choices title="Planet" noun="planet" items={planets} value={place.planet} emptyText={`No planets are confirmed in ${system.name} yet.`} onPick={(id) => choose('planet', id)} /> : null}
      </div>
      {planet && life && !life.possible ? (
        <div className="welcome-note is-warn" role="alert" data-testid="welcome-no-life">
          <b>Life is not possible on {planet.name} yet</b>
          <p>{life.reason}</p>
          <p>You can create your identity on Earth, the only world where life is possible for now. When a settlement is established on {planet.name} and life becomes possible, come back and start here.</p>
          <button type="button" className="welcome-secondary" data-testid="welcome-go-earth" onClick={() => set({ place: { ...HOME_PATH } })}>Go to Earth</button>
        </div>
      ) : null}
      <div className="welcome-actions">
        <button type="button" className="welcome-primary" data-testid="welcome-place-next" disabled={!planet || !life?.possible}
          onClick={() => { if (place.galaxy && place.arm && place.system && place.planet) { setPath({ galaxy: place.galaxy, arm: place.arm, system: place.system, planet: place.planet }); set({ placeConfirmed: true }) } }}>Continue</button>
      </div>
    </div>
  )
}
