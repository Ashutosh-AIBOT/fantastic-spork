import React from 'react'


import type { AccountsManagementModalCtx } from './useAccountsHub'

export function ObserverView({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element {
  const { onClose, onOpenObserver } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', justifyContent: 'center', minHeight: '360px', textAlign: 'center' }}>
        <span style={{ fontSize: '48px', opacity: 0.8 }}>🔭</span>
        <div>
          <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text)', fontWeight: 600 }}>
            Observer Mode Streams
          </h3>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)', maxWidth: '420px' }}>
            Observer streams are kept clean and active in the background. Live activity feeds and surveillance channels will populate here.
          </p>
          {onOpenObserver && (
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                onClose()
                onOpenObserver()
              }}
              style={{ marginTop: '16px', fontSize: '13px', padding: '8px 18px' }}
            >
              🔭 Open Dedicated Observer Canvas
            </button>
          )}
        </div>
      </div>
    </>
  )
}
