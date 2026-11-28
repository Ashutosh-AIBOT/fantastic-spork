// State and derived values of RightTabActionSidebar. The blocks only draw.
import React, { useState, useRef, useCallback, useEffect } from 'react'
import { formatShortModelName } from '../../../../../cards-collection/freelancer/renderer'
import { RightTabActionSidebarProps } from './parts'
import { AppIcon } from '../../../components/AppIcon'
import { wrapSlot } from '../../../lib/use-suite-slots'
import { APP_IDS } from '../../../../../shared/types'
import { suiteShortName } from '../../../../../shared/suites'

export function useRightTabActionSidebar(props: RightTabActionSidebarProps) {
  const {
  open,
  onClose,
  onToggleOpen,
  currentUrl,
  activeTabTitle,
  platformControl,
  onReauthenticate,
  companyName,
  profileName,
  projectName,
  projectClient,
  projectDescription,
  platform,
  connectionStatus = 'Connected',
  cardType,
  initialWidth = 330,
  onWidthChange,
  agentName,
  agentModel,
  agentWriteEnabled = true,
  isSplitMode: _isSplitMode = false,
  onToggleSplitView: _onToggleSplitView,
  defaultView = 'tab',
  isDashboard = false,
  onOpenDashboardSettings,
  onOpenDashboardEdit,
  onOpenProjectSettings,
  onOpenAgentPrompt,
  onOpenAgentWorking,
  onOpenProjectObservability,
  onOpenProjectCardLogs,
  onOpenTabObservability,
  suitePower,
  onOpenAddPower
} = props
  /** True when this tab's suite exists but the card has not added its power: only information is shown. */
  const locked = !isDashboard && Boolean(suitePower) && suitePower?.allowed === false
  const [width, setWidth] = useState(initialWidth)
  const [activeView, setActiveView] = useState<'tab' | 'agent'>(defaultView)

  const suite = suitePower
  // One Observability page for every tab; the suite's own facts are shown inside it (SuiteFactsPanel), not in a separate page.
  const triggerTabObservability = (tab: 'apis' | 'storage' | 'security'): void => onOpenTabObservability?.(tab, 'tab')
  const slotControl = platformControl ? { ...platformControl, onClick: wrapSlot(suite, 'controlPage', platformControl.onClick) ?? platformControl.onClick } : platformControl

  useEffect(() => {
    setActiveView(defaultView)
  }, [defaultView])

  const isDragging = useRef(false)
  const startX = useRef(0)
  const startWidth = useRef(initialWidth)

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault()
    isDragging.current = true
    startX.current = e.clientX
    startWidth.current = width

    const handlePointerMove = (ev: PointerEvent) => {
      if (!isDragging.current) return
      const delta = startX.current - ev.clientX
      const newWidth = Math.max(260, Math.min(640, startWidth.current + delta))
      setWidth(newWidth)
      onWidthChange?.(newWidth)
    }

    const handlePointerUp = () => {
      isDragging.current = false
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
  }, [width, onWidthChange])

  const domain = currentUrl ? currentUrl.replace(/^https?:\/\//i, '').split('/')[0] : ''
  const resolvedPlatform = (platform || (isDashboard ? 'dashboard' : 'web')).toLowerCase()
  const platformLabel = isDashboard
    ? 'Dashboard Analytics'
    : suiteShortName(resolvedPlatform, 'Web Platform')
  /** The tab's own logo: the app's brand mark for Slack, Teams and WhatsApp, a globe for any other website. */
  const logoApp = APP_IDS.find((a) => a === resolvedPlatform)
  const platformIcon: React.ReactNode = isDashboard ? '📊' : logoApp ? <AppIcon appId={logoApp} size={16} /> : '🌐'
  const resolvedAgentTitle = agentName || (isDashboard ? 'Dashboard Analytical Copilot' : `${platformLabel} Agent`)
  const resolvedShortModel = formatShortModelName(agentModel || 'nvidia/nemotron-3.5')

  const actionBtnStyle = (bg: string, border: string): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '12px 14px',
    background: bg,
    border: `1px solid ${border}`,
    borderRadius: 8,
    cursor: 'pointer',
    textAlign: 'left',
    color: 'var(--text)',
    transition: 'all var(--dur-fast) var(--ease)'
  })

  const railBtnStyle: React.CSSProperties = {
    width: 32,
    height: 32,
    borderRadius: 8,
    background: 'transparent',
    border: '1px solid transparent',
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    fontSize: 16
  }

  const infoBoxStyle: React.CSSProperties = {
    background: 'var(--surface-2)',
    border: '1px solid var(--border)',
    borderRadius: 6,
    padding: '8px 10px'
  }

  const headerBtnStyle: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    padding: '4px 6px',
    borderRadius: 4,
    fontSize: 14,
    lineHeight: 1
  }

  const agentBtnBaseStyle: React.CSSProperties = {
    width: '100%',
    padding: '9px 14px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 12.5,
    fontWeight: 650,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    transition: 'all var(--dur-fast) var(--ease)'
  }

  const footerBtnStyle = (bg: string, border: string): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    padding: '9px 12px',
    background: bg,
    border: `1px solid ${border}`,
    borderRadius: 8,
    cursor: 'pointer',
    textAlign: 'left',
    color: 'var(--text)',
    transition: 'all var(--dur-fast) var(--ease)'
  })

  // Collapsed Mode: 44px Slim Vertical Rail (Symmetrical to Left Sidebar Rail)

  // Expanded Mode: Dual-Panel Drawer (Current Tab / Current Agent)
  return { locked, suitePower, onOpenAddPower, isSplitMode: _isSplitMode, onToggleSplitView: _onToggleSplitView, open, onClose, onToggleOpen, currentUrl, activeTabTitle, platformControl: slotControl, onReauthenticate, companyName, profileName, projectName, projectClient, projectDescription, platform, connectionStatus, cardType, initialWidth, onWidthChange, agentName, agentModel, agentWriteEnabled, _isSplitMode, _onToggleSplitView, defaultView, isDashboard, onOpenDashboardSettings, onOpenDashboardEdit, onOpenProjectSettings, onOpenAgentPrompt: wrapSlot(suite, 'agentPrompt', onOpenAgentPrompt), onOpenAgentWorking: wrapSlot(suite, 'agentWorking', onOpenAgentWorking), onOpenProjectObservability, onOpenProjectCardLogs, onOpenTabObservability, width, setWidth, activeView, setActiveView, triggerTabObservability, isDragging, startX, startWidth, handlePointerDown, domain, resolvedPlatform, platformLabel, platformIcon, resolvedAgentTitle, resolvedShortModel, actionBtnStyle, railBtnStyle, infoBoxStyle, headerBtnStyle, agentBtnBaseStyle, footerBtnStyle }
}

export type RightTabActionSidebarCtx = ReturnType<typeof useRightTabActionSidebar>
