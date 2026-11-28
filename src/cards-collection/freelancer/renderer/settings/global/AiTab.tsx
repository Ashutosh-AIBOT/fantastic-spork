import React from 'react'
import AiSettingsForm from '../../AiSettingsForm'
import type { SettingsCtx } from './use-settings-state'

export function AiTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { globalConfig, nvidiaStatus } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text)' }}>
            Global AI & NVIDIA NIM
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            One global API key and default models for cards that do not specify individual overrides.
          </p>
        </header>

        <div
          style={{
            background: 'var(--surface-1)',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid var(--border)'
          }}
        >
          <AiSettingsForm />

          <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
            <h5 style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-secondary)' }}>Usage Overview</h5>
            <div className="global-config-usage">
              <div>
                <b>{globalConfig?.usage.projects ?? 0}</b>
                <span>projects</span>
              </div>
              <div>
                <b>{globalConfig?.usage.usingGlobalAi ?? 0}</b>
                <span>using global NVIDIA</span>
              </div>
              <div>
                <b>{globalConfig?.usage.usingGlobalOurSlack ?? 0}</b>
                <span>using global Our Slack</span>
              </div>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '8px 0 0' }}>
              Status: <span style={{ color: 'var(--success)' }}>{nvidiaStatus}</span>
              {globalConfig?.nvidia.apiKeyMask ? ` (${globalConfig.nvidia.apiKeyMask})` : ''}
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
