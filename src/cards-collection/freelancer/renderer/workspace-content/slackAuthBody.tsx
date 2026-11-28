import React from 'react'
import NavIcon from '../nav-icons'

import type { ContentData } from './use-workspace-content'

/** Picks what the centre shows for the current selection. */


export function slackAuthBody(d: ContentData): React.ReactNode {
  const { project, targetProfile, authBusyApp, authError, handleStartCardAppLogin } = d
  let body: React.ReactNode
    body = (
      <div className="ws-agent" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <div className="ws-agent-empty" style={{ maxWidth: 440, padding: 24, textAlign: 'center' }}>
          <span className="ws-agent-empty-icon" style={{ display: 'inline-flex', padding: 12, background: 'color-mix(in srgb, var(--warning) 15%, transparent)', borderRadius: 16 }}>
            <NavIcon name="slack" />
          </span>
          <h3 style={{ margin: '14px 0 6px', fontSize: 18, color: 'var(--text)', fontWeight: 650 }}>
            Slack Workspace
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Sign in with Google OAuth in Chrome to connect this project card to your Slack workspace.
          </p>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 18 }}>
            Associated Profile: <strong style={{ color: 'var(--text-secondary)' }}>{targetProfile?.displayName}</strong>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              disabled={authBusyApp === 'slack'}
              onClick={() => void handleStartCardAppLogin(project.id, targetProfile?.id, 'slack')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '9px 20px',
                fontSize: 13,
                fontWeight: 650,
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--accent) 30%, var(--text) 10%)',
                border: '1px solid var(--accent)',
                color: 'var(--text)',
                cursor: 'pointer',
                width: '100%',
                maxWidth: 270
              }}
            >
              <span style={{ fontSize: 15 }}>🌐</span>
              <span>{authBusyApp === 'slack' ? 'Opening Chrome for Google OAuth…' : 'Sign in with Google for Slack'}</span>
            </button>
          </div>
          {authBusyApp === 'slack' && (
            <p style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 12 }}>
              Finish Google sign-in in Chrome popup, then return here.
            </p>
          )}
          {authError && authBusyApp === 'slack' && (
            <p style={{ color: 'var(--danger)', fontSize: 12, marginTop: 12 }}>{authError}</p>
          )}
        </div>
      </div>
    )
  return body
}
