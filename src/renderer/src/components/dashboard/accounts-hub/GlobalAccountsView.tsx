import React from 'react'
import { profileDisplayLabel } from '../../../../../shared/types'


import type { AccountsManagementModalCtx } from './useAccountsHub'

export function GlobalAccountsView({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element {
  const { globalProfiles } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '17px', color: '#f8fafc', fontWeight: 600 }}>
            Global Accounts &amp; Connected Platforms
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
            Master overview of all connected company accounts, Slack integrations, and global credentials.
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
          {globalProfiles.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: '13px', fontStyle: 'italic', padding: '20px' }}>
              No global company accounts connected yet.
            </div>
          ) : (
            globalProfiles.map((profile) => (
              <div
                key={profile.id}
                style={{
                  background: 'rgba(15, 23, 42, 0.45)',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  borderRadius: '10px',
                  padding: '16px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: profile.avatarColor || '#3b82f6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 600,
                        fontSize: '13px',
                        color: '#fff'
                      }}
                    >
                      {profile.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14px', color: '#f8fafc' }}>
                        {profileDisplayLabel(profile)}
                      </div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>{profile.displayName}</div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: profile.googleAuthStatus === 'signed-in' ? 'rgba(74, 222, 128, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                      color: profile.googleAuthStatus === 'signed-in' ? '#4ade80' : '#f59e0b'
                    }}
                  >
                    {profile.googleAuthStatus === 'signed-in' ? 'Connected' : 'Login needed'}
                  </span>
                </div>

                {/* Platforms Pill List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
                    <span style={{ color: '#cbd5e1' }}>💬 Slack Workspace</span>
                    <span style={{ color: profile.apps.slack.sessionStatus === 'signed-in' ? '#4ade80' : '#64748b' }}>
                      {profile.apps.slack.sessionStatus === 'signed-in' ? 'Active Session' : 'Not Connected'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
                    <span style={{ color: '#cbd5e1' }}>👥 Teams Workspace</span>
                    <span style={{ color: profile.apps.teams.sessionStatus === 'signed-in' ? '#4ade80' : '#64748b' }}>
                      {profile.apps.teams.sessionStatus === 'signed-in' ? 'Active Session' : 'Not Connected'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
                    <span style={{ color: '#cbd5e1' }}>📱 WhatsApp</span>
                    <span style={{ color: profile.apps.whatsapp.sessionStatus === 'signed-in' ? '#4ade80' : '#64748b' }}>
                      {profile.apps.whatsapp.sessionStatus === 'signed-in' ? 'Active' : 'Not Connected'}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  )
}
