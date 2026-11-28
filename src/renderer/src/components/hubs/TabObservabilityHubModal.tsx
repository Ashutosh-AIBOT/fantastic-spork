import React, { useState, useEffect, useMemo } from 'react'
import { SuiteFactsPanel } from './tab-observability/SuiteFactsPanel'
import { TabApisSection } from './tab-observability/TabApisSection'
import { TabStorageSection } from './tab-observability/TabStorageSection'
import { TabSecurityRadarSection } from './tab-observability/TabSecurityRadarSection'
import { suiteIcon, suiteName, suiteShortName } from '../../../../shared/suites'
import type { ProjectSource } from '../../../../shared/dashboard-contract'
import type { TabObservabilityScope } from '../../../../shared/tab-observability-types'

export interface TabObservabilityHubModalProps {
  open?: boolean
  initialTab?: 'apis' | 'storage' | 'security'
  scope?: TabObservabilityScope
  onClose: () => void
  platform?: string | null
  currentUrl?: string
  tabTitle?: string
  partitionKey?: string
  projectName?: string | null
  companyName?: string | null
  connectionStatus?: string | null
  scheduleIntervalMinutes?: number | null
  projectSources?: ProjectSource[]
  projectCardId?: string | null
}

export const TabObservabilityHubModal: React.FC<TabObservabilityHubModalProps> = ({
  open = true,
  initialTab = 'apis',
  scope = 'tab',
  onClose,
  platform,
  currentUrl,
  tabTitle,
  partitionKey,
  projectName,
  companyName,
  connectionStatus,
  scheduleIntervalMinutes,
  projectSources,
  projectCardId
}) => {
  const [activeCategory, setActiveCategory] = useState<'apis' | 'storage' | 'security'>(initialTab)
  const [selectedSourcePlatform, setSelectedSourcePlatform] = useState<string>('all')
  useEffect(() => {
    setActiveCategory(initialTab)
  }, [initialTab])
  const availableSources = useMemo(() => {
    if (!projectSources || projectSources.length === 0) {
      if (platform) {
        const p = platform.toLowerCase()
        const icon = suiteIcon(p, '🌐')
        const label = suiteName(p, p.toUpperCase())
        const partKey = partitionKey || `persist:${p}`
        return [{ platform: p, label, icon, partitionKey: partKey }]
      }
      return [
        {
          platform: 'slack',
          label: suiteName('slack'),
          icon: suiteIcon('slack'),
          partitionKey: projectCardId ? `persist:card-${projectCardId}-slack` : 'persist:slack'
        },
        {
          platform: 'whatsapp',
          label: suiteName('whatsapp'),
          icon: suiteIcon('whatsapp'),
          partitionKey: projectCardId ? `persist:card-${projectCardId}-whatsapp` : 'persist:whatsapp'
        },
        {
          platform: 'teams',
          label: suiteShortName('teams'),
          icon: suiteIcon('teams'),
          partitionKey: projectCardId ? `persist:card-${projectCardId}-teams` : 'persist:teams'
        }
      ]
    }
    const seen = new Set<string>()
    const list: { platform: string; label: string; icon: string; partitionKey: string }[] = []
    for (const src of projectSources) {
      const p = (src.platform || 'slack').toLowerCase()
      if (!seen.has(p)) {
        seen.add(p)
        const icon = suiteIcon(p, '🌐')
        const label = suiteName(p, p.toUpperCase())
        const partKey = projectCardId
          ? `persist:card-${projectCardId}-${p}`
          : (partitionKey || `persist:${p}`)
        list.push({ platform: p, label, icon, partitionKey: partKey })
      }
    }
    return list
  }, [projectSources, platform, partitionKey, projectCardId])

  if (!open) return null
  const isProjectScope = scope === 'project'
  const resolvedPlatform = (platform || 'web').toLowerCase()
  const platformIcon = suiteIcon(resolvedPlatform, '🌐')
  const platformLabel = suiteName(resolvedPlatform, 'Web Platform')

  // Determine active section parameters based on scope and source switcher
  const activeSectionPlatform = isProjectScope
    ? selectedSourcePlatform === 'all'
      ? availableSources[0]?.platform || 'web'
      : selectedSourcePlatform
    : platform

  const activeSectionPartitionKey = isProjectScope
    ? selectedSourcePlatform === 'all'
      ? availableSources[0]?.partitionKey || partitionKey
      : availableSources.find((s) => s.platform === selectedSourcePlatform)?.partitionKey || partitionKey
    : partitionKey

  const activeSectionPartitionKeys = isProjectScope
    ? selectedSourcePlatform === 'all'
      ? availableSources.map((s) => s.partitionKey).filter(Boolean)
      : activeSectionPartitionKey
        ? [activeSectionPartitionKey]
        : undefined
    : partitionKey
      ? [partitionKey]
      : undefined

  const activeSectionTitle = isProjectScope
    ? selectedSourcePlatform === 'all'
      ? `${projectName || 'Project'} (All Sources)`
      : `${projectName || 'Project'} · ${availableSources.find((s) => s.platform === selectedSourcePlatform)?.label || selectedSourcePlatform}`
    : tabTitle

  const navCategories = [
    {
      id: 'apis' as const,
      label: 'All APIs & cURL',
      icon: '🌐',
      description: 'Live endpoints, curl & test runner'
    },
    {
      id: 'storage' as const,
      label: 'Storage & Caches',
      icon: '🍪',
      description: 'Cookies, tokens & hit counters'
    },
    {
      id: 'security' as const,
      label: 'Observability & Ban Risk',
      icon: '🛡️',
      description: '4-factor radar & pacing metrics'
    }
  ]

  return (
    <div
      className="add-platform-backdrop u-s2 s-2d558878"
      data-testid="tab-observability-hub-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className="add-platform-panel accounts-hub-panel u-text u-bg u-bd u-sh-lg s-234a4c63"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tab-observability-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <header
          className="u-bb u-s1 s-c9dd3491"
        >
          <div className="s-b264e9d1">
            <div
              className={[(isProjectScope ? 'u-wash-accent' : 'u-wash-info'), (isProjectScope ? 'u-bd-accent-soft' : 'u-bd-info-soft')].filter(Boolean).join(' ')} style={{ width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}
            >
              <span>{isProjectScope ? '📁' : platformIcon}</span>
            </div>
            <div>
              <div className="s-ca8dfae5">
                <h2
                  id="tab-observability-title"
                  className="u-text s-21f95433"
                >
                  {isProjectScope
                    ? `📁 ${projectName || 'Project'} · Project Observability & Developer Hub`
                    : `${platformIcon} ${tabTitle || platformLabel} · Active Tab Observability & Network`}
                </h2>
                {isProjectScope ? (
                  <>
                    <span
                      className="u-accent u-wash-accent u-bd-accent-soft s-26d15055"
                    >
                      PROJECT LEVEL
                    </span>
                    {projectName && (
                      <span
                        className="u-info u-wash-info u-bd-info-soft s-7b23ad46"
                      >
                        📁 {projectName}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span
                      className="u-info u-wash-info u-bd-info-soft s-26d15055"
                    >
                      {platformLabel}
                    </span>
                    {projectName && (
                      <span
                        className="u-accent u-wash-accent u-bd-accent-soft s-7b23ad46"
                      >
                        📁 {projectName}
                      </span>
                    )}
                  </>
                )}
              </div>
              <p className="u-muted s-a38f8568">
                {isProjectScope
                  ? 'Multiplatform developer observability across all sources configured on this project card'
                  : 'Live API endpoints, cURL generation, cookies, and bot detection for this active webview'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-tab-observability-btn"
            onClick={onClose}
            aria-label="Close Tab Observability Hub"
            title="Close"
            className="u-clear u-bd u-muted s-28554f6c"
          >
            ×
          </button>
        </header>

        {/* Multiplatform Source Switcher Pills (Project Scope Only) */}
        {isProjectScope && (
          <div
            data-testid="project-multiplatform-switcher"
            className="u-s1 u-bb s-fd32b06c"
          >
            <span
              className="u-muted s-5cd70272"
            >
              Project Sources:
            </span>
            <button
              type="button"
              data-testid="source-pill-all"
              onClick={() => setSelectedSourcePlatform('all')}
              className={`toh-source-pill${selectedSourcePlatform === 'all' ? ' is-selected' : ''}`}
            >
              <span>🌐</span>
              <span>All Project Sources</span>
            </button>
            {availableSources.map((src) => {
              const isSelected = selectedSourcePlatform === src.platform
              return (
                <button
                  key={src.platform}
                  type="button"
                  data-testid={`source-pill-${src.platform}`}
                  onClick={() => setSelectedSourcePlatform(src.platform)}
                  className={`toh-source-pill${isSelected ? ' is-selected' : ''}`}
                >
                  <span>{src.icon}</span>
                  <span>{src.label}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Modal Body: Left Navigation Sidebar + Content Area */}
        <div className="s-21d43fdd">
          {/* Left Navigation Sidebar */}
          <aside
            className="u-br u-s1 s-98c87dfd"
          >
            <div
              className="u-muted s-6f71203e"
            >
              Observability Tools
            </div>

            {navCategories.map((cat) => {
              const isSelected = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`category-tab-${cat.id}`}
                  onClick={() => setActiveCategory(cat.id)}
                  className={['u-dyn-bd', (isSelected ? 'u-wash-info' : 'u-clear'), (isSelected ? 'u-info' : 'u-sec')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, '--dyn-bd': isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent', cursor: 'pointer', fontSize: 13, fontWeight: isSelected ? 650 : 500, textAlign: 'left', transition: 'all 0.12s ease' }}
                >
                  <span className="s-7da4e821">{cat.icon}</span>
                  <div className="s-e2cc18db">
                    <span>{cat.label}</span>
                    <span className={[(isSelected ? 'u-info' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: 10, fontWeight: 400 }}>
                      {cat.description}
                    </span>
                  </div>
                </button>
              )
            })}

            {isProjectScope ? (
              <div
                className="u-s1 u-bd u-muted s-a1c91abc"
              >
                <div>📁 Project: <strong className="u-sec">{projectName || 'Active Project Card'}</strong></div>
                {companyName && (
                  <div className="u-muted s-1759175a">🏢 Company: {companyName}</div>
                )}
                <div className="u-muted s-0b2e1c47">
                  Sources: {availableSources.map((s) => s.label).join(', ') || 'Slack, WhatsApp, Teams'}
                </div>
              </div>
            ) : (
              companyName && (
                <div
                  className="u-s1 u-bd u-muted s-a1c91abc"
                >
                  <div>🏢 Working Space: <strong className="u-sec">{companyName}</strong></div>
                  {partitionKey && (
                    <div className="u-muted s-88df970f">
                      Partition: {partitionKey}
                    </div>
                  )}
                </div>
              )
            )}
          </aside>

          {/* Right Main Content Area */}
          <main
            className="u-bg s-573a9645"
          >
            <SuiteFactsPanel suiteId={scope === 'project' ? null : platform} slot={activeCategory} projectId={projectCardId} />
            <div className="s-ed0bf28a">
            {activeCategory === 'apis' && (
              <TabApisSection
                platform={activeSectionPlatform}
                currentUrl={currentUrl}
                partitionKey={activeSectionPartitionKey}
                partitionKeys={activeSectionPartitionKeys}
                tabTitle={activeSectionTitle}
              />
            )}

            {activeCategory === 'storage' && (
              <TabStorageSection
                platform={activeSectionPlatform}
                currentUrl={currentUrl}
                partitionKey={activeSectionPartitionKey}
                partitionKeys={activeSectionPartitionKeys}
                tabTitle={activeSectionTitle}
              />
            )}

            {activeCategory === 'security' && (
              <TabSecurityRadarSection
                platform={activeSectionPlatform}
                currentUrl={currentUrl}
                partitionKey={activeSectionPartitionKey}
                partitionKeys={activeSectionPartitionKeys}
                tabTitle={activeSectionTitle}
                connectionStatus={connectionStatus}
                scheduleIntervalMinutes={scheduleIntervalMinutes}
              />
            )}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
