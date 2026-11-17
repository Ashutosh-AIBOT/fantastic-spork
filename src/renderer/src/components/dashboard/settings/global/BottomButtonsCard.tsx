import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function BottomButtonsCard({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings } = c
  return (
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.4)',
          padding: '18px 20px',
          borderRadius: '10px',
          border: '1px solid rgba(255, 255, 255, 0.07)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '14px', color: '#e2e8f0', fontWeight: 600 }}>
              ⚡ Sidebar Bottom Action Buttons
            </h4>
            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
              Grid automatically adjusts layout based on active buttons
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'rgba(236, 72, 153, 0.15)',
              color: '#fbcfe8',
              border: '1px solid rgba(236, 72, 153, 0.3)'
            }}
          >
            Sidebar Footer Grid
          </span>
        </div>
  
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="settings-row" style={{ opacity: 0.9 }}>
            <span>
              ⚙️ Settings Button
              <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                Permanent anchor — opens this Global Settings Hub
              </span>
            </span>
            <span style={{ fontSize: '11px', color: '#4ade80', fontWeight: 600 }}>Permanent</span>
          </div>
  
          <label className="settings-row">
            <span>🌐 + Website (Add Platform &amp; Custom Web Links)</span>
            <input
              type="checkbox"
              checked={settings.sidebarButtons?.addWebsite ?? false}
              onChange={(e) =>
                onChangeSettings({
                  sidebarButtons: {
                    ...(settings.sidebarButtons ?? {
                      addWebsite: false,
                      newProject: false,
                      newProfile: false,
                      observer: false,
                      profilesHub: false
                    }),
                    addWebsite: e.target.checked
                  }
                })
              }
            />
          </label>
  
          <label className="settings-row">
            <span>📁 + Freelancer Project Card (Create Freelancing Project / Card)</span>
            <input
              type="checkbox"
              checked={settings.sidebarButtons?.newProject ?? false}
              onChange={(e) =>
                onChangeSettings({
                  sidebarButtons: {
                    ...(settings.sidebarButtons ?? {
                      addWebsite: false,
                      newProject: false,
                      newProfile: false,
                      observer: false,
                      profilesHub: false
                    }),
                    newProject: e.target.checked
                  }
                })
              }
            />
          </label>
  
          <label className="settings-row">
            <span>👤 + Profile (Create Profile / Account)</span>
            <input
              type="checkbox"
              checked={settings.sidebarButtons?.newProfile ?? false}
              onChange={(e) =>
                onChangeSettings({
                  sidebarButtons: {
                    ...(settings.sidebarButtons ?? {
                      addWebsite: false,
                      newProject: false,
                      newProfile: false,
                      observer: false,
                      profilesHub: false
                    }),
                    newProfile: e.target.checked
                  }
                })
              }
            />
          </label>
  
          <label className="settings-row">
            <span>🔭 Observer (Live Workspace &amp; Observer View)</span>
            <input
              type="checkbox"
              checked={settings.sidebarButtons?.observer ?? false}
              onChange={(e) =>
                onChangeSettings({
                  sidebarButtons: {
                    ...(settings.sidebarButtons ?? {
                      addWebsite: false,
                      newProject: false,
                      newProfile: false,
                      observer: false,
                      profilesHub: false
                    }),
                    observer: e.target.checked
                  }
                })
              }
            />
          </label>
  
          <label className="settings-row">
            <span>👥 Profiles (Profiles &amp; Accounts Management Hub)</span>
            <input
              type="checkbox"
              checked={settings.sidebarButtons?.profilesHub ?? false}
              onChange={(e) =>
                onChangeSettings({
                  sidebarButtons: {
                    ...(settings.sidebarButtons ?? {
                      addWebsite: false,
                      newProject: false,
                      newProfile: false,
                      observer: false,
                      profilesHub: false
                    }),
                    profilesHub: e.target.checked
                  }
                })
              }
            />
          </label>
  
          <div className="settings-row" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '10px', marginTop: '4px' }}>
            <span>
              📁 Show Project Cards in Profile Menu
              <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                Display the Freelancer Cards section inside the &apos;A&apos; Avatar Profile Menu
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.showProjectCardsInProfileMenu ?? true}
              onChange={(e) =>
                onChangeSettings({
                  showProjectCardsInProfileMenu: e.target.checked
                })
              }
            />
          </div>
        </div>
      </div>
  )
}
