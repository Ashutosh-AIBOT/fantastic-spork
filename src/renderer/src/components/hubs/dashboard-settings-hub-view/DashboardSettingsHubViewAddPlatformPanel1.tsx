import React from 'react'
import type { DashboardSettingsHubViewCtx } from './useDashboardSettingsHubView'
import { RuleControl, SettingCardRow } from './parts'

export function DashboardSettingsHubViewAddPlatformPanel1({ c }: { c: DashboardSettingsHubViewCtx }): React.JSX.Element | null {
  const { onClose, onResetProjectRules, activeCategory, setActiveCategory, currentProject, isCurrentHidden, handleToggleCurrentVisibility, handleUpdatePlatformRule, handleUpdateComponentCardRule, navCategories } = c
  return (
    <>
        <div
          className="add-platform-panel accounts-hub-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashboard-settings-title"
          style={{
            width: 'min(1180px, 96vw)',
            height: 'min(86vh, 760px)',
            maxHeight: 'min(86vh, 760px)',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            color: 'var(--text)',
            userSelect: 'none'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Header */}
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 24px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface-2, var(--surface-1))'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'color-mix(in srgb, var(--warning) 15%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--warning) 30%, transparent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px'
                }}
              >
                <span>📁</span>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h2
                    id="dashboard-settings-title"
                    style={{ margin: 0, fontSize: '17px', fontWeight: 600, color: 'var(--text)' }}
                  >
                    {currentProject?.name || currentProject?.teamName || 'Dashboard Settings'}
                  </h2>
                  {currentProject?.clientName && (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 650,
                        color: 'var(--info)',
                        background: 'color-mix(in srgb, var(--info) 15%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--info) 30%, transparent)',
                        padding: '2px 8px',
                        borderRadius: '4px'
                      }}
                    >
                      {currentProject.clientName}
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 650,
                      color: 'var(--success)',
                      background: 'color-mix(in srgb, var(--success) 12%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--success) 25%, transparent)',
                      padding: '2px 8px',
                      borderRadius: '4px'
                    }}
                  >
                    Dashboard Settings
                  </span>
                </div>
                <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                  Configure visible cards, chat activity streams, and autonomous agents for this dashboard
                </p>
              </div>
            </div>
    
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {currentProject?.dashboardRules && (
                <button
                  type="button"
                  onClick={() => onResetProjectRules?.(currentProject.id)}
                  style={{
                    fontSize: '12px',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    background: 'var(--border)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontWeight: 500,
                    transition: 'all 0.15s ease'
                  }}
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
                style={{
                  fontSize: '13px',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontWeight: 500,
                  transition: 'all 0.15s ease'
                }}
              >
                ✕ Close
              </button>
            </div>
          </header>
    
          {/* Modal Body */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Inner Sidebar */}
            <aside
              style={{
                width: '260px',
                borderRight: '1px solid var(--border)',
                background: 'var(--surface, var(--surface-1))',
                padding: '16px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                overflowY: 'auto'
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 650,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  padding: '0 8px 6px'
                }}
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
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      background: isSelected ? 'color-mix(in srgb, var(--info) 18%, transparent)' : 'transparent',
                      color: isSelected ? 'var(--info)' : 'var(--text-secondary)',
                      border: isSelected ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid transparent',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: isSelected ? 600 : 400,
                      textAlign: 'left',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '16px' }}>{cat.icon}</span>
                      <div>
                        <div style={{ lineHeight: 1.2 }}>{cat.label}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{cat.sub}</div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '10px',
                        color: isSelected ? 'var(--info)' : 'var(--text-muted)',
                        background: 'var(--border)',
                        padding: '2px 6px',
                        borderRadius: '4px'
                      }}
                    >
                      {cat.count}
                    </span>
                  </button>
                )
              })}
            </aside>
    
            {/* Right Panel */}
            <main
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '24px 32px',
                background: 'var(--bg-page, var(--bg))',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px'
              }}
            >
              {!currentProject ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '300px',
                    color: 'var(--text-muted)',
                    fontSize: '14px'
                  }}
                >
                  No active project dashboard selected.
                </div>
              ) : (
                <>
                  {/* CATEGORY 1: CARDS */}
                  {activeCategory === 'cards' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <header>
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>📁</span> Dashboard Cards &amp; Modules
                        </h3>
                        <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                          Choose which analytical cards and modules render on this dashboard view.
                        </p>
                      </header>
    
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <header>
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>💬</span> Chat Activity Streams
                        </h3>
                        <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                          Control which connected platform chat feeds stream into this dashboard.
                        </p>
                      </header>
    
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <header>
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>🤖</span> Copilots &amp; Autonomous Agents
                        </h3>
                        <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                          Configure autonomous execution controls, digests, and drafting assistants.
                        </p>
                      </header>
    
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                background: 'color-mix(in srgb, var(--success) 12%, transparent)',
                                border: '1px solid color-mix(in srgb, var(--success) 25%, transparent)',
                                color: 'var(--success)',
                                fontSize: '12px',
                                fontWeight: 600
                              }}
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
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                background: 'color-mix(in srgb, var(--info) 12%, transparent)',
                                border: '1px solid color-mix(in srgb, var(--info) 25%, transparent)',
                                color: 'var(--info)',
                                fontSize: '12px',
                                fontWeight: 600
                              }}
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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <header>
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>⚙️</span> Card Rules &amp; Visibility Overrides
                        </h3>
                        <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                          Manage visibility and overrides for this specific project card across all views.
                        </p>
                      </header>
    
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
                              style={{
                                width: '48px',
                                height: '26px',
                                borderRadius: '13px',
                                background: !isCurrentHidden ? 'var(--success)' : 'var(--surface-2)',
                                border: 'none',
                                cursor: 'pointer',
                                padding: '3px',
                                display: 'flex',
                                alignItems: 'center',
                                transition: 'background 0.2s ease',
                                flexShrink: 0
                              }}
                            >
                              <div
                                style={{
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  background: 'var(--accent-label)',
                                  boxShadow: 'var(--shadow-sm)',
                                  transform: !isCurrentHidden ? 'translateX(22px)' : 'translateX(0)',
                                  transition: 'transform 0.2s ease'
                                }}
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
                              style={{
                                fontSize: '12px',
                                padding: '7px 16px',
                                borderRadius: '8px',
                                background: 'var(--border)',
                                border: '1px solid var(--border)',
                                color: 'var(--text-secondary)',
                                cursor: 'pointer',
                                fontWeight: 500,
                                flexShrink: 0,
                                transition: 'all 0.15s ease'
                              }}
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
