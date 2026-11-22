import { profileDisplayLabel } from '../../../../shared/types'

import type { AccountsManagementModalCtx } from './useAccountsHub'
import { PagedRows } from '../../../../renderer/src/components/PagedRows'

export function AccountsHubNav({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element | null {
  const { globalProfiles, individualProfiles, activeSection, setActiveSection, selectedProfileId, setSelectedProfileId, profilesDropdownExpanded, setProfilesDropdownExpanded, allProjects } = c
  return (
    <>
      <aside
        style={{
          width: '280px',
          borderRight: '1px solid var(--border)',
          background: 'var(--surface)',
          padding: '16px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          overflowY: 'auto'
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 650, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 4px' }}>
          Navigation &amp; Scopes
        </div>
        {/* 1. Observer Mode */}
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
      
        {/* 2. Global Accounts (Non-dropdown, all connected accounts) */}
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
      
        {/* 3. Individual Accounts (Collapsible dropdown) */}
        <div style={{ marginTop: '6px' }}>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginTop: '4px', paddingLeft: '8px' }}>
              {individualProfiles.length === 0 ? (
                <div style={{ fontSize: '11.5px', color: '#64748b', padding: '6px 10px', fontStyle: 'italic' }}>
                  No individual profiles
                </div>
              ) : (
                <PagedRows items={individualProfiles} from="first" pageSize={40}>{(profile) => {
                  const isSelected = activeSection === 'individual' && selectedProfileId === profile.id
                  const isSigned = profile.googleAuthStatus === 'signed-in'
                  const pProjects = allProjects.filter((p) => p.profileId === profile.id)
      
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => {
                        setActiveSection('individual')
                        setSelectedProfileId(profile.id)
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '7px 10px',
                        borderRadius: '6px',
                        background: isSelected ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                        color: isSelected ? '#60a5fa' : '#cbd5e1',
                        border: isSelected ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                        cursor: 'pointer',
                        fontSize: '12.5px',
                        fontWeight: isSelected ? 600 : 400,
                        textAlign: 'left',
                        transition: 'all 0.12s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <span
                          style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            background: isSigned ? '#4ade80' : '#f59e0b',
                            flexShrink: 0
                          }}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {profileDisplayLabel(profile)}
                        </span>
                      </div>
                      <span style={{ fontSize: '10.5px', color: '#64748b' }}>
                        {pProjects.length} cards
                      </span>
                    </button>
                  )
                }}</PagedRows>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
