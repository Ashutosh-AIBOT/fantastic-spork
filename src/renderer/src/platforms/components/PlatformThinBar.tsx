import React from 'react'
import { AppIcon } from '../../components/AppIcon'
import { GearIcon } from '../../components/common/ShellIcons'
import type { PlatformId } from '../../../../shared/platforms/platform-contract'

export interface PlatformThinBarProps {
  platform: PlatformId
  workspaceName: string
  subtitle?: string
  isConnected?: boolean
  channelCount?: number
  onOpenControl: () => void
  onReauthenticate: () => void
  reauthTitle?: string
}

export const PlatformThinBar: React.FC<PlatformThinBarProps> = ({
  platform,
  workspaceName,
  subtitle,
  isConnected = true,
  channelCount = 0,
  onOpenControl,
  onReauthenticate,
  reauthTitle
}) => {
  const iconAppId = platform === 'teams' ? 'teams' : platform === 'whatsapp' ? 'whatsapp' : 'slack'
  const defaultReauthTitle =
    platform === 'teams'
      ? 'Re-open Microsoft login flow'
      : platform === 'whatsapp'
        ? 'Refresh or reconnect WhatsApp session'
        : 'Re-open Slack login flow'

  return (
    <div className="platform-thin-bar">
      <div className="platform-thin-bar-left">
        <AppIcon appId={iconAppId} size={14} />
        <span className="platform-thin-bar-title">{workspaceName}</span>
        {subtitle && (
          <span className="platform-thin-bar-subtitle">
            &middot; {subtitle}
          </span>
        )}
        <span className={`platform-thin-bar-status ${isConnected ? 'is-connected' : 'is-offline'}`}>
          <span className="platform-thin-bar-dot" />
          {isConnected ? 'Connected' : 'Offline'}
        </span>
      </div>

      <div className="platform-thin-bar-actions">
        <button
          type="button"
          className="platform-thin-bar-control-btn"
          onClick={onOpenControl}
          title={`Configure ${workspaceName} permissions and scraping`}
        >
          <span className="platform-thin-bar-control-label">
            <GearIcon size={12} /> Control
          </span>
          {channelCount > 0 && (
            <span className="platform-thin-bar-count">{channelCount}</span>
          )}
        </button>

        <button
          type="button"
          className="platform-thin-bar-reauth-btn"
          onClick={onReauthenticate}
          title={reauthTitle || defaultReauthTitle}
        >
          Re-authenticate
        </button>
      </div>
    </div>
  )
}
