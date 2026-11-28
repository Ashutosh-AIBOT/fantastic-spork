import React from 'react'
import { CardCommonPage, isCommonTab } from '../smart-ai'
import type { CosmosItem } from '../../../../shared/cosmos'
import { UNIVERSE, aboutPage, hasInfo } from '../../../../shared/cosmos-info'
import { useCosmos } from '../../lib/cosmos'
import {
  getMergedArms,
  getMergedCelestials,
  getMergedGalaxies,
  getMergedSystems,
  getMergedVoids,
  useCelestialStore
} from '../../lib/celestial-store'
import type { CosmosLevel } from '../../lib/special-card-ui'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { useVoidUi } from '../../lib/void-ui'
import { CardXomniView } from '../cards/CardShell'
import { LiveAgentTabView } from '../cards/LiveAgentTabView'
import { VoidScopePage } from './VoidScopePage'
import { COSMOS_LEVEL_META } from './cosmos-pages'

interface CosmosCardContentProps {
  overrideLevel?: CosmosLevel
  overrideTab?: string
  onNavigateTab?: (tab: string) => void
}

/** Main content area for L1–L5 Cards: The Void, Void Instance, Galaxy, Spiral Arm, and Star System. */
export function CosmosCardContent({ overrideLevel, overrideTab, onNavigateTab }: CosmosCardContentProps = {}): React.JSX.Element {
  const storeLevel = useSpecialCardUi((s) => s.cosmosLevel)
  const storeTab = useSpecialCardUi((s) => s.activeTab)
  const storeSetTab = useSpecialCardUi((s) => s.setSpecialTab)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)
  const level = overrideLevel ?? storeLevel
  const activeTab = overrideTab ?? storeTab
  const setTab = onNavigateTab ?? storeSetTab
  const openCosmos = useSpecialCardUi((s) => s.openCosmosCard)
  const openPlanet = useSpecialCardUi((s) => s.openPlanetCard)
  const { path, pick } = useCosmos()
  const voidCurrent = useVoidUi((s) => s.current)
  const pickVoid = useVoidUi((s) => s.pick)
  const hideVoid = useVoidUi((s) => s.hide)
  const entities = useCelestialStore((s) => s.entities)

  const voids = getMergedVoids(entities)
  const galaxiesList = getMergedGalaxies(voidCurrent, entities)
  const armsList = getMergedArms(path.galaxy, entities)
  const systemsList = getMergedSystems(path.arm, entities)
  const celestialsList = getMergedCelestials(path.system, entities)

  const voidObj = voids.find((v) => v.id === voidCurrent)
  const galaxy = galaxiesList.find((g) => g.id === path.galaxy)
  const arm = armsList.find((a) => a.id === path.arm)
  const system = systemsList.find((s) => s.id === path.system)

  const currentName =
    level === 'void'
      ? 'The Void'
      : level === 'void_instance'
        ? voidObj?.name ?? 'Void'
        : level === 'galaxy'
          ? galaxy?.name ?? 'Galaxy'
          : level === 'arm'
            ? arm?.name ?? 'Spiral Arm'
            : system?.name ?? 'Star System'

  const currentFields =
    level === 'void_instance'
      ? voidObj?.entity?.customFields
      : level === 'galaxy'
        ? (galaxy as { customFields?: Record<string, string> } | undefined)?.customFields
        : level === 'arm'
          ? (arm as { customFields?: Record<string, string> } | undefined)?.customFields
          : level === 'system'
            ? (system as { customFields?: Record<string, string> } | undefined)?.customFields
            : undefined
  const fieldEntries = currentFields ? Object.entries(currentFields) : []

  const meta = COSMOS_LEVEL_META[level]
  const titlePrefix = level === 'void' ? 'L1' : `${meta.cardLevel} · ${meta.label}`
  const infoScope =
    level === 'void' || level === 'void_instance'
      ? UNIVERSE
      : level === 'galaxy'
        ? path.galaxy
        : level === 'arm'
          ? path.arm
          : path.system
  const about = aboutPage(hasInfo(infoScope) ? infoScope : UNIVERSE)

  const childItems: Array<CosmosItem & { next: 'void_instance' | 'galaxy' | 'arm' | 'system' | 'planet'; ready?: boolean; kind?: string }> =
    level === 'void'
      ? voids.map((v) => ({ id: v.id, name: v.name, icon: '◉', note: v.note, ready: v.ready, next: 'void_instance' as const }))
      : level === 'void_instance'
        ? galaxiesList.map((g) => ({ ...g, next: 'galaxy' as const }))
        : level === 'galaxy'
          ? armsList.map((a) => ({ ...a, next: 'arm' as const }))
          : level === 'arm'
            ? systemsList.map((s) => ({ ...s, next: 'system' as const }))
            : celestialsList.map((p) => ({ ...p, next: 'planet' as const }))

  if (isCommonTab(activeTab)) return <CardCommonPage tab={activeTab} />
  if (activeTab.startsWith('void-page:')) {
    const targetVoidId = activeTab.slice('void-page:'.length)
    return (
      <VoidScopePage
        targetVoidId={targetVoidId}
        targetVoid={voids.find((v) => v.id === targetVoidId)}
        targetGalaxies={getMergedGalaxies(targetVoidId, entities)}
        accent={meta.accent}
        onOpenL2={() => { pickVoid(targetVoidId, true); openCosmos('void_instance', 'overview') }}
        onOpenGalaxy={(gId) => { pickVoid(targetVoidId, true); pick('galaxy', gId); openCosmos('galaxy', 'overview') }}
        onBack={() => setTab('overview')}
      />
    )
  }

  const uniqueCardId =
    level === 'void'
      ? 'l1:void'
      : level === 'void_instance'
        ? `l2:${voidCurrent}`
        : level === 'galaxy'
          ? `l3:${path.galaxy}`
          : level === 'arm'
            ? `l4:${path.arm}`
            : `l5:${path.system}`

  if (activeTab === 'hermes' || activeTab === 'paperclip' || activeTab === 'openclaw') {
    return <LiveAgentTabView agent={activeTab} cardId={uniqueCardId} entityName={currentName} />
  }

  if (activeTab === 'xomni') {
    const aiTitle = level === 'void' ? 'Void AI' : `${currentName} Xomni`
    return (
      <CardXomniView
        testId={`cosmos-xomni-${level}`}
        level={meta.cardLevel}
        id={uniqueCardId}
        title={aiTitle}
        hint={`Ask about ${currentName} and everything inside it.`}
        suggestions={[`What is inside ${currentName}?`, 'Summarize all worlds and systems here']}
      />
    )
  }

  return (
    <section className="ws-content is-bare" data-testid={`cosmos-card-${level}`} style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
      <div style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
        <header className="u-card u-wash-accent u-bd-accent-soft page-header" style={{ flexWrap: 'wrap', gap: 16 }}>
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg>
          </span>
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>
              {titlePrefix}: {currentName}
            </h1>
            <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>
              {level === 'system' && system?.stars?.length ? `Stars: ${system.stars.join(', ')} · ` : ''}
              {level === 'galaxy' && galaxy?.type ? `${galaxy.type} · ` : ''}
              {childItems.length} items inside {currentName}.
            </p>
          </div>
          <div className="actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text" style={{ padding: '8px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
              Open {level === 'void' ? 'Void AI' : `${currentName} Xomni`}
            </button>
            <button type="button" onClick={() => { hideVoid(); closeSpecial() }} className="u-bd-strong u-s2 u-sec" style={{ padding: '8px 14px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
              ↩️ Exit
            </button>
          </div>
        </header>

        {fieldEntries.length > 0 ? (
          <section className="u-card" data-testid="cosmos-custom-fields">
            <h3 style={{ margin: 0, fontSize: 15 }}>Custom Fields</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
              {fieldEntries.map(([k, v]) => (
                <div key={k} className="u-s2 u-bd" style={{ padding: 10, borderRadius: 8 }}>
                  <div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>{k}</div>
                  <div className="u-text" style={{ fontSize: 14, fontWeight: 700 }}>{v || '—'}</div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === 'health' || activeTab === 'dashboard' ? (
          <section className="u-card">
            <h3 style={{ margin: 0, fontSize: 17 }}>💗 {level === 'void' || level === 'void_instance' ? `${currentName} Health` : `${currentName} Health`}</h3>
            <p className="u-sec" style={{ margin: 0, fontSize: 13.5 }}>
              {level === 'system'
                ? `Live status for ${currentName}: ${celestialsList.length} celestial body(s) tracked.`
                : level === 'arm'
                  ? `Live status for ${currentName}: ${systemsList.length} star system(s) tracked.`
                  : level === 'galaxy'
                    ? `Live status for ${currentName}: ${armsList.length} spiral arm(s) tracked.`
                    : `Live status across ${galaxiesList.length} galaxy(s) inside ${currentName}.`}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              {[
                { label: level === 'galaxy' ? 'Galaxy Type' : level === 'arm' ? 'Parent Galaxy' : level === 'system' ? 'Stars' : 'Void Status', value: level === 'galaxy' ? (galaxy?.type ?? 'Spiral Galaxy') : level === 'arm' ? (galaxy?.name ?? 'Galaxy') : level === 'system' ? (system?.stars?.join(', ') || 'Sun') : 'Active · Ready' },
                ...(level === 'void' || level === 'void_instance' ? [{ label: 'Galaxies', value: String(galaxiesList.length) }] : []),
                ...(level === 'void' || level === 'void_instance' || level === 'galaxy' ? [{ label: 'Spiral Arms', value: String(armsList.length) }] : []),
                ...(level !== 'system' ? [{ label: 'Star Systems', value: String(systemsList.length) }] : [{ label: 'Celestial Bodies', value: String(celestialsList.length) }])
              ].map((h) => (
                <div key={h.label} className="u-s2 u-bd" style={{ padding: 12, borderRadius: 10 }}>
                  <div className="u-text" style={{ fontSize: 18, fontWeight: 800 }}>{h.value}</div>
                  <div className="u-muted" style={{ fontSize: 12 }}>{h.label}</div>
                </div>
              ))}
            </div>
          </section>
        ) : (activeTab === 'details' || activeTab === 'about') && about ? (
          <section className="u-card">
            <h3 style={{ margin: 0, fontSize: 17 }}>{about.title}</h3>
            {about.summary.map((line, i) => <p key={i} className="u-sec" style={{ margin: 0, fontSize: 13.5 }}>{line}</p>)}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              {about.highlights.map((h) => (
                <div key={h.label} className="u-s2 u-bd" style={{ padding: 12, borderRadius: 10 }}>
                  <div className="u-text" style={{ fontSize: 18, fontWeight: 800 }}>{h.value}</div>
                  <div className="u-muted" style={{ fontSize: 12 }}>{h.label}</div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="u-card">
            <h3 style={{ margin: 0, fontSize: 17 }}>Inside {currentName} ({childItems.length})</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
              {childItems.map((item) => (
                <div key={item.id} className="u-s2 u-bd-accent-soft" style={{ padding: 14, borderRadius: 12, display: 'grid', gap: 8 }}>
                  <strong className="u-text" style={{ fontSize: 16 }}>{item.icon ?? meta.icon} {item.name}</strong>
                  {item.kind ? <div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>L6 · {item.kind}</div> : null}
                  {item.note ? <div className="u-sec" style={{ fontSize: 12 }}>{item.note}</div> : null}
                  {item.moons?.length ? <div className="u-muted" style={{ fontSize: 11.5 }}>Moons: {item.moons.join(', ')}</div> : null}
                  {item.life ? (
                    <div className={[(item.life.possible ? 'u-ok' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 11.5 }}>
                      {item.life.possible ? '✓ Life supported' : item.life.reason}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    disabled={item.ready === false}
                    onClick={() => {
                      if (item.ready === false) return
                      if (item.next === 'planet') {
                        pick('planet', item.id)
                        openPlanet('dashboard')
                      } else if (item.next === 'void_instance') {
                        pickVoid(item.id, true)
                        openCosmos('void_instance', 'overview')
                      } else {
                        pick(item.next, item.id)
                        openCosmos(item.next, 'overview')
                      }
                    }}
                    className="u-bd-accent-soft u-wash-accent u-text" style={{ justifySelf: 'start', padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: item.ready === false ? 'not-allowed' : 'pointer', opacity: item.ready === false ? 0.5 : 1 }}
                  >
                    {item.ready === false ? 'Coming soon' : `Open ${item.next === 'planet' ? 'L6 Card' : `${item.name} Card`} →`}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </section>
  )
}
