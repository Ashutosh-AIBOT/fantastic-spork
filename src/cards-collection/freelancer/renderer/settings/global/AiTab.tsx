import React from 'react'
import AiSettingsForm from '../../AiSettingsForm'
import type { SettingsCtx } from './use-settings-state'

export function AiTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { globalConfig, nvidiaStatus } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#f8fafc' }}>
            Global AI & NVIDIA NIM
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
            One global API key and default models for cards that do not specify individual overrides.
          </p>
        </header>

        <div
          style={{
            background: 'rgba(15, 23, 42, 0.4)',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid rgba(255, 255, 255, 0.06)'
          }}
        >
          <AiSettingsForm />

          <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <h5 style={{ margin: '0 0 10px', fontSize: '13px', color: '#cbd5e1' }}>Usage Overview</h5>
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
            <p style={{ fontSize: '12px', color: '#94a3b8', margin: '8px 0 0' }}>
              Status: <span style={{ color: '#4ade80' }}>{nvidiaStatus}</span>
              {globalConfig?.nvidia.apiKeyMask ? ` (${globalConfig.nvidia.apiKeyMask})` : ''}
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
