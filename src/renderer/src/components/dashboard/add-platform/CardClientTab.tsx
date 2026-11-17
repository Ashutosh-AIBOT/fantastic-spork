import React from 'react'
import type { AddPlatformPageCtx } from './useAddPlatformState'


export function CardClientTab({ c }: { c: AddPlatformPageCtx }): React.JSX.Element | null {
  const { cardItemPlatform, setCardItemPlatform, cardItemName, setCardItemName, cardItemUrl, setCardItemUrl, busy, handleAddCardSource, cardTab } = c
  return (
    <>
      {cardTab === 'client' && (
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '8px',
            padding: '20px'
          }}
        >
          <h4 style={{ margin: '0 0 4px', fontSize: '14.5px', color: '#f8fafc' }}>
            Add to Client Accounts (External Client Workspaces)
          </h4>
          <p style={{ margin: '0 0 16px', fontSize: '12.5px', color: '#94a3b8' }}>
            Add client portal links, client Slack/Teams workspaces, or communication channels to this card.
          </p>
      
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '540px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                Platform
              </label>
              <select
                value={cardItemPlatform}
                onChange={(e) => setCardItemPlatform(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  background: '#0a0f1d',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '6px',
                  fontSize: '12.5px'
                }}
              >
                <option value="slack">Slack</option>
                <option value="teams">Microsoft Teams</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="upwork">Upwork</option>
                <option value="discord">Discord</option>
                <option value="custom">Web Link / Custom</option>
              </select>
            </div>
      
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                Client Account / Channel Name
              </label>
              <input
                type="text"
                value={cardItemName}
                onChange={(e) => setCardItemName(e.target.value)}
                placeholder="e.g. Acme Client Slack, #feedback"
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  background: '#0a0f1d',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '6px',
                  fontSize: '12.5px'
                }}
              />
            </div>
      
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                URL or Portal Link (optional)
              </label>
              <input
                type="url"
                value={cardItemUrl}
                onChange={(e) => setCardItemUrl(e.target.value)}
                placeholder="https://..."
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  background: '#0a0f1d',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '6px',
                  fontSize: '12.5px'
                }}
              />
            </div>
      
            <button
              type="button"
              className="btn primary btn-sm"
              style={{ padding: '8px 16px', marginTop: '6px', alignSelf: 'flex-start' }}
              disabled={busy || !cardItemName.trim()}
              onClick={() => handleAddCardSource('client')}
            >
              {busy ? 'Saving…' : 'Add to Client Accounts'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
