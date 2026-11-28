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
import { card, muted } from '../smart-ai/person/ui'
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
        <header style={{ ...card, background: 'color-mix(in srgb, var(--accent) 10%, var(--surface-1))', border: `1px solid color-mix(in srgb, var(--accent) 36%, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>
              {meta.icon} {titlePrefix}: {currentName}
            </h1>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
              {level === 'system' && system?.stars?.length ? `Stars: ${system.stars.join(', ')} · ` : ''}
              {level === 'galaxy' && galaxy?.type ? `${galaxy.type} · ` : ''}
              {childItems.length} items inside {currentName}.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setTab('xomni')} style={{ padding: '8px 16px', borderRadius: 10, border: `1px solid color-mix(in srgb, var(--accent) 50%, transparent)`, background: `color-mix(in srgb, var(--accent) 22%, transparent)`, color: 'var(--text)', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
              🤖 Open {level === 'void' ? 'Void AI' : `${currentName} Xomni`}
            </button>
            <button type="button" onClick={() => { hideVoid(); closeSpecial() }} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid var(--border-strong)', background: 'var(--surface-2)', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
              ↩️ Exit
            </button>
          </div>
        </header>

        {fieldEntries.length > 0 ? (
          <section style={card} data-testid="cosmos-custom-fields">
            <h3 style={{ margin: 0, fontSize: 15 }}>Custom Fields</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
              {fieldEntries.map(([k, v]) => (
                <div key={k} style={{ padding: 10, borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, color: muted, textTransform: 'uppercase' }}>{k}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{v || '—'}</div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === 'health' || activeTab === 'dashboard' ? (
          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>💗 {level === 'void' || level === 'void_instance' ? `${currentName} Health` : `${currentName} Health`}</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5 }}>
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
                <div key={h.label} style={{ padding: 12, borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>{h.value}</div>
                  <div style={{ fontSize: 12, color: muted }}>{h.label}</div>
                </div>
              ))}
            </div>
          </section>
        ) : (activeTab === 'details' || activeTab === 'about') && about ? (
          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>{about.title}</h3>
            {about.summary.map((line, i) => <p key={i} style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5 }}>{line}</p>)}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              {about.highlights.map((h) => (
                <div key={h.label} style={{ padding: 12, borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>{h.value}</div>
                  <div style={{ fontSize: 12, color: muted }}>{h.label}</div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>Inside {currentName} ({childItems.length})</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
              {childItems.map((item) => (
                <div key={item.id} style={{ padding: 14, borderRadius: 12, background: 'var(--surface-2)', border: `1px solid color-mix(in srgb, var(--accent) 30%, transparent)`, display: 'grid', gap: 8 }}>
                  <strong style={{ fontSize: 16, color: 'var(--text)' }}>{item.icon ?? meta.icon} {item.name}</strong>
                  {item.kind ? <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>L6 · {item.kind}</div> : null}
                  {item.note ? <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.note}</div> : null}
                  {item.moons?.length ? <div style={{ fontSize: 11.5, color: muted }}>Moons: {item.moons.join(', ')}</div> : null}
                  {item.life ? (
                    <div style={{ fontSize: 11.5, color: item.life.possible ? 'var(--success)' : muted }}>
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
                    style={{ justifySelf: 'start', padding: '6px 12px', borderRadius: 8, border: `1px solid color-mix(in srgb, var(--accent) 45%, transparent)`, background: `color-mix(in srgb, var(--accent) 18%, transparent)`, color: 'var(--text)', fontSize: 12, fontWeight: 700, cursor: item.ready === false ? 'not-allowed' : 'pointer', opacity: item.ready === false ? 0.5 : 1 }}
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
