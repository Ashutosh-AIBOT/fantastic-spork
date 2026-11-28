import React, { useState } from 'react'

export type BorderState = 'reading' | 'waiting_for_user' | 'paused' | 'challenge' | 'idle'

interface LiveSessionBorderProps {
  state: BorderState
  visible: boolean
  borderStyle?: 'thin' | 'glow'
  onPause?: () => void
  onResume?: () => void
  onStop?: () => void
  onBackToDashboard?: () => void
  statusText?: string
  snippets?: Array<{ sender: string; snippet: string; channelName?: string; ts: string }>
}

const STATE_COLORS: Record<BorderState, { border: string; shadow: string; label: string }> = {
  reading: {
    border: 'var(--success)',
    shadow: '0 0 12px color-mix(in srgb, var(--success) 45%, transparent)',
    label: 'Scraping Active'
  },
  waiting_for_user: {
    border: 'var(--warning)',
    shadow: '0 0 12px color-mix(in srgb, var(--warning) 45%, transparent)',
    label: 'Waiting for You (User Active)'
  },
  paused: {
    border: 'var(--text-muted)',
    shadow: 'none',
    label: 'Scraping Paused'
  },
  challenge: {
    border: 'var(--danger)',
    shadow: '0 0 14px color-mix(in srgb, var(--danger) 55%, transparent)',
    label: 'Action Required (Captcha/Login)'
  },
  idle: {
    border: 'transparent',
    shadow: 'none',
    label: 'Idle'
  }
}

export const LiveSessionBorder: React.FC<LiveSessionBorderProps> = ({
  state,
  visible,
  borderStyle = 'thin',
  onPause,
  onResume,
  onStop,
  onBackToDashboard,
  statusText,
  snippets = []
}) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [showLiveFeed, setShowLiveFeed] = useState(false)

  if (!visible || state === 'idle') return null

  const colorCfg = STATE_COLORS[state]

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 1000,
        border: `3px solid ${colorCfg.border}`,
        boxShadow: borderStyle === 'glow' ? colorCfg.shadow : 'none',
        transition: 'border-color 0.3s ease, box-shadow 0.3s ease'
      }}
    >
      {/* Slim Top Control Strip */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          pointerEvents: 'auto',
          background: isExpanded ? 'var(--surface-1)' : colorCfg.border,
          borderBottom: isExpanded ? `1px solid ${colorCfg.border}` : 'none',
          boxShadow: isExpanded ? '0 4px 20px var(--scrim)' : 'none',
          backdropFilter: isExpanded ? 'blur(8px)' : 'none',
          height: isExpanded ? 'auto' : '6px',
          minHeight: isExpanded ? '36px' : '6px',
          cursor: isExpanded ? 'default' : 'pointer',
          transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
        onClick={() => {
          if (!isExpanded) setIsExpanded(true)
        }}
        title={!isExpanded ? 'Click to expand Scraping Control Strip' : undefined}
      >
        {/* Expanded Controls Header */}
        {isExpanded && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 14px',
              fontSize: '12px',
              color: 'var(--text)'
            }}
          >
            {/* Status indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: colorCfg.border,
                  boxShadow: `0 0 6px ${colorCfg.border}`
                }}
              />
              <span style={{ fontWeight: 600 }}>{colorCfg.label}:</span>
              <span style={{ color: 'var(--text-secondary)' }}>
                {statusText || 'Scraping messages in real-time…'}
              </span>
            </div>

            {/* Actions & Toggles */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setShowLiveFeed((v) => !v)}
                style={{
                  background: showLiveFeed ? 'color-mix(in srgb, var(--accent) 30%, transparent)' : 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: 'var(--text)',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '11px'
                }}
              >
                {showLiveFeed ? 'Hide Live Feed' : 'Live Feed'}
              </button>

              {state === 'reading' && onPause && (
                <button
                  type="button"
                  onClick={onPause}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: 'var(--text)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '11px'
                  }}
                >
                  ⏸ Pause
                </button>
              )}

              {state === 'paused' && onResume && (
                <button
                  type="button"
                  onClick={onResume}
                  style={{
                    background: 'color-mix(in srgb, var(--success) 20%, transparent)',
                    border: '1px solid var(--success)',
                    color: 'var(--success)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '11px'
                  }}
                >
                  ▶ Resume
                </button>
              )}

              {onBackToDashboard && (
                <button
                  type="button"
                  onClick={onBackToDashboard}
                  style={{
                    background: 'color-mix(in srgb, var(--accent) 25%, transparent)',
                    border: '1px solid var(--accent)',
                    color: '#c7d2fe',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 500
                  }}
                  title="Return to Dashboard view"
                >
                  ← Dashboard
                </button>
              )}
              {onStop && (
                <button
                  type="button"
                  onClick={onStop}
                  style={{
                    background: 'color-mix(in srgb, var(--danger) 20%, transparent)',
                    border: '1px solid var(--danger)',
                    color: 'var(--danger)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '11px'
                  }}
                >
                  ⏹ Stop
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  padding: '2px 6px',
                  cursor: 'pointer',
                  fontSize: '13px'
                }}
                title="Collapse strip"
              >
                ▲
              </button>
            </div>
          </div>
        )}

        {/* Live Feed Snippets Dropdown */}
        {isExpanded && showLiveFeed && (
          <div
            style={{
              maxHeight: '160px',
              overflowY: 'auto',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              background: 'rgba(2, 6, 23, 0.9)',
              padding: '8px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            {snippets.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '11px', textAlign: 'center' }}>
                Listening for messages...
              </div>
            ) : (
              snippets.slice(-10).map((s, idx) => (
                <div
                  key={idx}
                  style={{
                    fontSize: '11px',
                    display: 'flex',
                    gap: '6px',
                    alignItems: 'baseline'
                  }}
                >
                  <span style={{ color: 'var(--accent-text)', fontWeight: 600 }}>
                    #{s.channelName || 'channel'}:
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>{s.sender}</span>
                  <span style={{ color: 'var(--text)', flex: 1 }}>{s.snippet}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}

