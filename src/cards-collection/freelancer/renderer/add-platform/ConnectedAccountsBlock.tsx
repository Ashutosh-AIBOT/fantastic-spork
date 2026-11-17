import React from 'react'
import { useProfileStore } from '../../../../renderer/src/hooks/useProfiles'
import type { AddPlatformPageCtx } from './useAddPlatformState'


export function ConnectedAccountsBlock({ c }: { c: AddPlatformPageCtx }): React.JSX.Element | null {
  const { profiles, selectedProfileId, setFeedbackMsg } = c
  return (
    <>
      <section className="add-section add-section-custom" style={{ marginTop: '28px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div>
            <h4 className="add-section-title" style={{ fontSize: '15px', color: '#f8fafc', margin: 0 }}>
              Manage Added Websites &amp; Custom Links ({profiles.find((p) => p.id === selectedProfileId)?.customLinks?.length || 0})
            </h4>
            <p className="add-section-sub" style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0 0' }}>
              Unhide, hide, or remove website links from your sidebar.
            </p>
          </div>
        </div>
      
        {(() => {
          const targetProf = profiles.find((p) => p.id === selectedProfileId)
          if (!targetProf) return null
          const links = targetProf.customLinks || []
      
          if (links.length === 0) {
            return (
              <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '12.5px', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                No custom websites added to this profile yet.
              </div>
            )
          }
      
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {links.map((link) => {
                const isHidden = !!link.hiddenInSidebar
                return (
                  <div
                    key={link.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      background: 'rgba(15, 23, 42, 0.5)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: '6px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <span style={{ fontSize: '16px' }}>🌐</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>
                          {link.name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748b', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '420px' }}>
                          {link.url}
                        </div>
                      </div>
                    </div>
      
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: isHidden ? 'rgba(239, 68, 68, 0.15)' : 'rgba(74, 222, 128, 0.15)',
                          color: isHidden ? '#f87171' : '#4ade80'
                        }}
                      >
                        {isHidden ? '🚫 Hidden in sidebar' : '👁 Visible in sidebar'}
                      </span>
      
                      <button
                        type="button"
                        className="btn ghost btn-sm"
                        style={{ fontSize: '11.5px', padding: '4px 10px' }}
                        onClick={async () => {
                          try {
                            const updated = await window.api.profiles.setLinkHiddenInSidebar(targetProf.id, link.id, !isHidden)
                            useProfileStore.setState((prev) => ({
                              profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
                            }))
                            setFeedbackMsg({
                              text: `${link.name} is now ${!isHidden ? 'hidden from' : 'visible in'} sidebar!`,
                              error: false
                            })
                          } catch (err: any) {
                            setFeedbackMsg({ text: err.message || 'Failed to update visibility', error: true })
                          }
                        }}
                      >
                        {isHidden ? '👁 Unhide' : '🚫 Hide'}
                      </button>
      
                      <button
                        type="button"
                        className="btn ghost btn-sm"
                        style={{ fontSize: '11.5px', padding: '4px 10px', color: '#f87171' }}
                        onClick={async () => {
                          try {
                            const updated = await window.api.profiles.removeCustomLink(targetProf.id, link.id)
                            useProfileStore.setState((prev) => ({
                              profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
                            }))
                            setFeedbackMsg({ text: `Removed ${link.name}!`, error: false })
                          } catch (err: any) {
                            setFeedbackMsg({ text: err.message || 'Failed to remove link', error: true })
                          }
                        }}
                      >
                        ✕ Remove
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })()}
      </section>
    </>
  )
}
