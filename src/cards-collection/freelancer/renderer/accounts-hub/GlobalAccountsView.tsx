import React from 'react'
import { profileDisplayLabel } from '../../../../shared/types'


import type { AccountsManagementModalCtx } from './useAccountsHub'

export function GlobalAccountsView({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element {
  const { globalProfiles } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: 600 }}>
            Global Accounts &amp; Connected Platforms
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            Master overview of all connected company accounts, Slack integrations, and global credentials.
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
          {globalProfiles.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic', padding: '20px' }}>
              No global company accounts connected yet.
            </div>
          ) : (
            globalProfiles.map((profile) => (
              <div
                key={profile.id}
                style={{
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border)',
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
                        background: profile.avatarColor || 'var(--info)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 600,
                        fontSize: '13px',
                        color: 'var(--text)'
                      }}
                    >
                      {profile.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text)' }}>
                        {profileDisplayLabel(profile)}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{profile.displayName}</div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: profile.googleAuthStatus === 'signed-in' ? 'color-mix(in srgb, var(--success) 15%, transparent)' : 'color-mix(in srgb, var(--warning) 15%, transparent)',
                      color: profile.googleAuthStatus === 'signed-in' ? 'var(--success)' : 'var(--warning)'
                    }}
                  >
                    {profile.googleAuthStatus === 'signed-in' ? 'Connected' : 'Login needed'}
                  </span>
                </div>

                {/* Platforms Pill List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--surface-2)', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>💬 Slack Workspace</span>
                    <span style={{ color: profile.apps.slack.sessionStatus === 'signed-in' ? 'var(--success)' : 'var(--text-muted)' }}>
                      {profile.apps.slack.sessionStatus === 'signed-in' ? 'Active Session' : 'Not Connected'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--surface-2)', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>👥 Teams Workspace</span>
                    <span style={{ color: profile.apps.teams.sessionStatus === 'signed-in' ? 'var(--success)' : 'var(--text-muted)' }}>
                      {profile.apps.teams.sessionStatus === 'signed-in' ? 'Active Session' : 'Not Connected'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--surface-2)', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>📱 WhatsApp</span>
                    <span style={{ color: profile.apps.whatsapp.sessionStatus === 'signed-in' ? 'var(--success)' : 'var(--text-muted)' }}>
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
