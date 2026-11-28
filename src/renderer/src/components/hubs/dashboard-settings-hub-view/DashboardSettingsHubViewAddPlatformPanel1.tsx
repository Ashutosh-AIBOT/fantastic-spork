import React from 'react'
import type { DashboardSettingsHubViewCtx } from './useDashboardSettingsHubView'
import { RuleControl, SettingCardRow } from './parts'

export function DashboardSettingsHubViewAddPlatformPanel1({ c }: { c: DashboardSettingsHubViewCtx }): React.JSX.Element | null {
  const { onClose, onResetProjectRules, activeCategory, setActiveCategory, currentProject, isCurrentHidden, handleToggleCurrentVisibility, handleUpdatePlatformRule, handleUpdateComponentCardRule, navCategories } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel u-text s-8ccc9ef8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashboard-settings-title"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <header
            className="u-bb u-dyn-bg s-4440212b"
          >
            <div className="s-442e685e">
              <div
                className="u-wash-warn u-bd-warn-soft s-889523f9"
              >
                <span>📁</span>
              </div>
              <div>
                <div className="s-f265ed37">
                  <h2
                    id="dashboard-settings-title"
                    className="u-text s-77c79271"
                  >
                    {currentProject?.name || currentProject?.teamName || 'Dashboard Settings'}
                  </h2>
                  {currentProject?.clientName && (
                    <span
                      className="u-info u-wash-info u-bd-info-soft s-be76b0f9"
                    >
                      {currentProject.clientName}
                    </span>
                  )}
                  <span
                    className="u-ok u-wash-ok u-bd-ok-soft s-be76b0f9"
                  >
                    Dashboard Settings
                  </span>
                </div>
                <p className="u-muted s-c9824e02">
                  Configure visible cards, chat activity streams, and autonomous agents for this dashboard
                </p>
              </div>
            </div>
    
            <div className="s-f265ed37">
              {currentProject?.dashboardRules && (
                <button
                  type="button"
                  onClick={() => onResetProjectRules?.(currentProject.id)}
                  className="u-bg-border u-bd u-sec s-15ac8a9a"
                  title="Reset dashboard overrides to global defaults"
                >
                  Reset to Defaults
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Dashboard Settings"
                title="Close Dashboard Settings"
                className="u-clear u-bd u-muted s-c964cdc9"
              >
                ✕ Close
              </button>
            </div>
          </header>
    
          {/* Modal Body */}
          <div className="s-21d43fdd">
            {/* Inner Sidebar */}
            <aside
              className="u-br u-s1 s-4310027d"
            >
              <div
                className="u-muted s-6f71203e"
              >
                Settings Categories
              </div>
    
              {navCategories.map((cat) => {
                const isSelected = activeCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`category-tab-${cat.id}`}
                    onClick={() => setActiveCategory(cat.id)}
                    className={['u-dyn-bd', (isSelected ? 'u-wash-info' : 'u-clear'), (isSelected ? 'u-info' : 'u-sec')].filter(Boolean).join(' ')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 12px', borderRadius: '8px', '--dyn-bd': isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent', cursor: 'pointer', fontSize: '13px', fontWeight: isSelected ? 600 : 400, textAlign: 'left', transition: 'all 0.15s ease' }}
                  >
                    <div className="s-f265ed37">
                      <span className="s-7da4e821">{cat.icon}</span>
                      <div>
                        <div className="s-2b51aca6">{cat.label}</div>
                        <div className="u-muted s-94ab4a5e">{cat.sub}</div>
                      </div>
                    </div>
                    <span
                      className={['u-bg-border', (isSelected ? 'u-info' : 'u-muted')].filter(Boolean).join(' ')} style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}
                    >
                      {cat.count}
                    </span>
                  </button>
                )
              })}
            </aside>
    
            {/* Right Panel */}
            <main
              className="u-bg s-d5b26fee"
            >
              {!currentProject ? (
                <div
                  className="u-muted s-2e40afa8"
                >
                  No active project dashboard selected.
                </div>
              ) : (
                <>
                  {/* CATEGORY 1: CARDS */}
                  {activeCategory === 'cards' && (
                    <div className="s-89dbb6c2">
                      <header>
                        <h3 className="u-text s-b88fd976">
                          <span>📁</span> Dashboard Cards &amp; Modules
                        </h3>
                        <p className="u-muted s-e18c7910">
                          Choose which analytical cards and modules render on this dashboard view.
                        </p>
                      </header>
    
                      <div className="s-a4aea48c">
                        <SettingCardRow
                          icon="📜"
                          title="Activity Stream & Timeline Feed"
                          description="Displays real-time platform events, messages, and timeline updates."
                          action={
                            <RuleControl
                              value={currentProject.dashboardRules?.cards?.activityFeed ?? 'inherit'}
                              onChange={(val) => handleUpdateComponentCardRule('activityFeed', val)}
                              testId="card-rule-activityFeed"
                            />
                          }
                        />
                        <SettingCardRow
                          icon="⚠️"
                          title="Attention & Urgent Blockers"
                          description="Highlights urgent client questions, blockers, and overdue replies."
                          action={
                            <RuleControl
                              value={currentProject.dashboardRules?.cards?.attention ?? 'inherit'}
                              onChange={(val) => handleUpdateComponentCardRule('attention', val)}
                              testId="card-rule-attention"
                            />
                          }
                        />
                        <SettingCardRow
                          icon="💎"
                          title="Decision Vault & Milestones"
                          description="Logs confirmed agreements, client sign-offs, and critical decisions."
                          action={
                            <RuleControl
                              value={currentProject.dashboardRules?.cards?.decisionVault ?? 'inherit'}
                              onChange={(val) => handleUpdateComponentCardRule('decisionVault', val)}
                              testId="card-rule-decisionVault"
                            />
                          }
                        />
                        <SettingCardRow
                          icon="📬"
                          title="Client Inquiries & Tasks"
                          description="Tracks pending client requests, deliverables, and outstanding queries."
                          action={
                            <RuleControl
                              value={currentProject.dashboardRules?.cards?.clientAsk ?? 'inherit'}
                              onChange={(val) => handleUpdateComponentCardRule('clientAsk', val)}
                              testId="card-rule-clientAsk"
                            />
                          }
                        />
                      </div>
                    </div>
                  )}
    
                  {/* CATEGORY 2: CHATS & STREAMS */}
                  {activeCategory === 'chats' && (
                    <div className="s-89dbb6c2">
                      <header>
                        <h3 className="u-text s-b88fd976">
                          <span>💬</span> Chat Activity Streams
                        </h3>
                        <p className="u-muted s-e18c7910">
                          Control which connected platform chat feeds stream into this dashboard.
                        </p>
                      </header>
    
                      <div className="s-a4aea48c">
                        <SettingCardRow
                          icon="💬"
                          iconBg="color-mix(in srgb, var(--accent) 25%, transparent)"
                          iconBorder="color-mix(in srgb, var(--accent) 50%, transparent)"
                          title="Slack Stream Ingestion"
                          description="Stream messages, threads, and alerts from connected Slack channels."
                          action={
                            <RuleControl
                              value={currentProject.dashboardRules?.platforms?.slack ?? 'inherit'}
                              onChange={(val) => handleUpdatePlatformRule('slack', val)}
                              testId="platform-rule-slack"
                            />
                          }
                        />
                        <SettingCardRow
                          icon="👥"
                          iconBg="color-mix(in srgb, var(--accent) 25%, transparent)"
                          iconBorder="color-mix(in srgb, var(--accent) 50%, transparent)"
                          title="Microsoft Teams Ingestion"
                          description="Stream team announcements, group chats, and direct messages."
                          action={
                            <RuleControl
                              value={currentProject.dashboardRules?.platforms?.teams ?? 'inherit'}
                              onChange={(val) => handleUpdatePlatformRule('teams', val)}
                              testId="platform-rule-teams"
                            />
                          }
                        />
                        <SettingCardRow
                          icon="📱"
                          iconBg="color-mix(in srgb, var(--success) 25%, transparent)"
                          iconBorder="color-mix(in srgb, var(--success) 50%, transparent)"
                          title="WhatsApp Web Ingestion"
                          description="Stream client WhatsApp group messages, media notifications, and chats."
                          action={
                            <RuleControl
                              value={currentProject.dashboardRules?.platforms?.whatsapp ?? 'inherit'}
                              onChange={(val) => handleUpdatePlatformRule('whatsapp', val)}
                              testId="platform-rule-whatsapp"
                            />
                          }
                        />
                      </div>
                    </div>
                  )}
    
                  {/* CATEGORY 3: COPILOTS & AGENTS */}
                  {activeCategory === 'agents' && (
                    <div className="s-89dbb6c2">
                      <header>
                        <h3 className="u-text s-b88fd976">
                          <span>🤖</span> Copilots &amp; Autonomous Agents
                        </h3>
                        <p className="u-muted s-e18c7910">
                          Configure autonomous execution controls, digests, and drafting assistants.
                        </p>
                      </header>
    
                      <div className="s-a4aea48c">
                        <SettingCardRow
                          icon="🤖"
                          title="Autonomous Agent Cockpit"
                          description="Display autonomous agent status, execution controls, and real-time logs."
                          action={
                            <RuleControl
                              value={currentProject.dashboardRules?.cards?.agentControl ?? 'inherit'}
                              onChange={(val) => handleUpdateComponentCardRule('agentControl', val)}
                              testId="card-rule-agentControl"
                            />
                          }
                        />
                        <SettingCardRow
                          icon="🧠"
                          title="Supervisor AI Digest"
                          description="Synthesize daily communication threads into actionable executive summaries."
                          action={
                            <div
                              className="u-wash-ok u-bd-ok-soft u-ok s-76275edb"
                            >
                              Active Copilot
                            </div>
                          }
                        />
                        <SettingCardRow
                          icon="✍️"
                          title="Response Drafting Assistant"
                          description="Proactively generate contextual response suggestions for inbound client inquiries."
                          action={
                            <div
                              className="u-wash-info u-bd-info-soft u-info s-76275edb"
                            >
                              Enabled
                            </div>
                          }
                        />
                      </div>
                    </div>
                  )}
    
                  {/* CATEGORY 4: GENERAL RULES */}
                  {activeCategory === 'rules' && (
                    <div className="s-89dbb6c2">
                      <header>
                        <h3 className="u-text s-b88fd976">
                          <span>⚙️</span> Card Rules &amp; Visibility Overrides
                        </h3>
                        <p className="u-muted s-e18c7910">
                          Manage visibility and overrides for this specific project card across all views.
                        </p>
                      </header>
    
                      <div className="s-a4aea48c">
                        <SettingCardRow
                          title="Card Visibility in Dashboard Grid"
                          description={
                            isCurrentHidden
                              ? 'This card is currently excluded from the main dashboard grid.'
                              : 'This card is actively displayed in the project dashboard grid.'
                          }
                          action={
                            <button
                              type="button"
                              data-testid={`toggle-card-visibility-${currentProject.id}`}
                              onClick={handleToggleCurrentVisibility}
                              aria-label="Toggle Card Visibility on Dashboard"
                              className={['u-bd-0', (!isCurrentHidden ? 'u-bg-ok' : 'u-s2')].filter(Boolean).join(' ')} style={{ width: '48px', height: '26px', borderRadius: '13px', cursor: 'pointer', padding: '3px', display: 'flex', alignItems: 'center', transition: 'background 0.2s ease', flexShrink: 0 }}
                            >
                              <div
                                className="u-dyn-bg u-sh-sm" style={{ width: '20px', height: '20px', borderRadius: '50%', '--dyn-bg': 'var(--accent-label)', transform: !isCurrentHidden ? 'translateX(22px)' : 'translateX(0)', transition: 'transform 0.2s ease' }}
                              />
                            </button>
                          }
                        />
                        <SettingCardRow
                          title="Reset Rules to Global Defaults"
                          description="Revert all platform and card overrides for this project to follow global workspace defaults."
                          action={
                            <button
                              type="button"
                              onClick={() => onResetProjectRules?.(currentProject.id)}
                              className="u-bg-border u-bd u-sec s-90b0c555"
                            >
                              Reset Card to Global
                            </button>
                          }
                        />
                      </div>
                    </div>
                  )}
                </>
              )}
            </main>
          </div>
        </div>
    </>
  )
}
