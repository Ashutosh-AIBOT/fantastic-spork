import React from 'react'
import type { AddPlatformPageCtx } from './useAddPlatformState'

export function ObserverSection(_props: { c: AddPlatformPageCtx }): React.JSX.Element {
  return (
    <>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <span style={{ fontSize: '28px' }}>🔭</span>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#f8fafc' }}>
              Observer View &amp; Workspace Streams
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: '#94a3b8' }}>
              Monitor global incoming channel activity across team workspaces and client profiles.
            </p>
          </div>
        </div>

        <div
          style={{
            background: 'rgba(15, 23, 42, 0.5)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '8px',
            padding: '24px',
            textAlign: 'center',
            color: '#94a3b8',
            marginTop: '20px'
          }}
        >
          <p style={{ margin: 0, fontSize: '14px', color: '#e2e8f0' }}>
            Observer Mode is active. All streams are routed to live workspace observers.
          </p>
          <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#64748b' }}>
            To configure platform connections, select <b>Global Accounts</b> or an <b>Individual Profile Card</b> from the left navigation.
          </p>
        </div>
      </div>
    </>
  )
}
