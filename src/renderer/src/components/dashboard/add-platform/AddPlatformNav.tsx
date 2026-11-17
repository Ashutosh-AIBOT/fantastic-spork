import React from 'react'
import type { AddPlatformPageCtx } from './useAddPlatformState'
import { profileDisplayLabel } from '../../../../../shared/types'




export function AddPlatformNav({ c }: { c: AddPlatformPageCtx }): React.JSX.Element | null {
  const { allProjects, activeSection, setActiveSection, selectedProfileId, setSelectedProfileId, selectedCardId, setSelectedCardId, profilesDropdownExpanded, setProfilesDropdownExpanded, globalProfiles, individualProfiles } = c
  return (
    <>
      <aside
        style={{
          width: '280px',
          borderRight: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(10, 14, 26, 0.65)',
          display: 'flex',
          flexDirection: 'column',
          padding: '16px 12px',
          gap: '6px',
          overflowY: 'auto'
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '4px 10px 8px' }}>
          Navigation &amp; Scopes
        </div>
      
        {/* 1. Observer */}
        <button
          type="button"
          onClick={() => setActiveSection('observer')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '9px 12px',
            borderRadius: '8px',
            background: activeSection === 'observer' ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
            color: activeSection === 'observer' ? '#60a5fa' : '#cbd5e1',
            border: activeSection === 'observer' ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid transparent',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 500,
            textAlign: 'left',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '15px' }}>🔭</span>
            <span>Observer</span>
          </div>
          <span style={{ fontSize: '10px', color: '#64748b', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>
            Streams
          </span>
        </button>
      
        {/* 2. Global Accounts */}
        <button
          type="button"
          onClick={() => setActiveSection('global')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '9px 12px',
            borderRadius: '8px',
            background: activeSection === 'global' ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
            color: activeSection === 'global' ? '#60a5fa' : '#cbd5e1',
            border: activeSection === 'global' ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid transparent',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 500,
            textAlign: 'left',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '15px' }}>🌐</span>
            <span>Global Accounts</span>
          </div>
          <span style={{ fontSize: '10px', color: '#4ade80', background: 'rgba(74, 222, 128, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
            {globalProfiles.length} Connected
          </span>
        </button>
      
        {/* 3. Individual Profiles & Cards */}
        <div style={{ marginTop: '8px' }}>
          <button
            type="button"
            onClick={() => setProfilesDropdownExpanded(!profilesDropdownExpanded)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'transparent',
              color: '#94a3b8',
              border: 'none',
              cursor: 'pointer',
              fontSize: '11.5px',
              fontWeight: 650,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              textAlign: 'left'
            }}
          >
            <span>Individual Profiles ({individualProfiles.length})</span>
            <span style={{ fontSize: '10px', opacity: 0.7, transform: profilesDropdownExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s ease' }}>
              ▸
            </span>
          </button>
      
          {profilesDropdownExpanded && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px', paddingLeft: '4px' }}>
              {individualProfiles.length === 0 ? (
                <div style={{ fontSize: '11.5px', color: '#64748b', padding: '6px 10px', fontStyle: 'italic' }}>
                  No individual profiles
                </div>
              ) : (
                individualProfiles.map((profile) => {
                  const userProjects = allProjects.filter(
                    (p) => p.profileId === profile.id && (p.workflowStatus ?? 'active') !== 'removed'
                  )
                  const isProfileActive = activeSection === 'individual' && selectedProfileId === profile.id
      
                  return (
                    <div key={profile.id} style={{ marginBottom: '6px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('individual')
                          setSelectedProfileId(profile.id)
                          if (userProjects.length > 0 && !userProjects.some((p) => p.id === selectedCardId)) {
                            setSelectedCardId(userProjects[0]!.id)
                          }
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '7px 10px',
                          borderRadius: '6px',
                          background: isProfileActive ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                          color: isProfileActive ? '#60a5fa' : '#cbd5e1',
                          border: isProfileActive ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid transparent',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: isProfileActive ? 600 : 400,
                          textAlign: 'left'
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          👤 {profileDisplayLabel(profile)}
                        </span>
                        <span style={{ fontSize: '10.5px', color: '#64748b' }}>
                          {userProjects.length} cards
                        </span>
                      </button>
      
                      {/* List child project cards directly under this profile */}
                      {isProfileActive && (
                        <div style={{ paddingLeft: '14px', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          {userProjects.length === 0 ? (
                            <div style={{ fontSize: '11px', color: '#64748b', padding: '4px 8px', fontStyle: 'italic' }}>
                              No active cards
                            </div>
                          ) : (
                            userProjects.map((proj) => {
                              const isCardSelected = selectedCardId === proj.id
                              return (
                                <button
                                  key={proj.id}
                                  type="button"
                                  onClick={() => setSelectedCardId(proj.id)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '5px 8px',
                                    borderRadius: '4px',
                                    background: isCardSelected ? 'rgba(99, 102, 241, 0.25)' : 'rgba(255,255,255,0.02)',
                                    color: isCardSelected ? '#a5b4fc' : '#94a3b8',
                                    border: isCardSelected ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent',
                                    cursor: 'pointer',
                                    fontSize: '11.5px',
                                    textAlign: 'left'
                                  }}
                                >
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    📁 {proj.name}
                                  </span>
                                  <span style={{ fontSize: '10px', color: '#64748b' }}>
                                    {proj.sources?.length ?? 0}
                                  </span>
                                </button>
                              )
                            })
                          )}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
