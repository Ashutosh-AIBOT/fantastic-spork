import { DEFAULT_DASHBOARD_LOGS } from './parts'
import { DEFAULT_CHAT_LOGS } from './parts'
// State and derived values of AgentWorkingHubModal. The blocks only draw.
import { useState, useMemo, useEffect } from 'react'
import type { AgentChannelType, AgentTriggerType } from '../../../../../shared/agent-audit-types'
import { AgentWorkingHubModalProps } from './parts'

export function useAgentWorkingHubModal(props: AgentWorkingHubModalProps) {
  const {
  open,
  onClose,
  projectName = 'Active Project',
  projectClient,
  platform = 'slack',
  agentName,
  agentModel = 'Nemotron 3.5',
  logs = DEFAULT_CHAT_LOGS,
  dashboardLogs = DEFAULT_DASHBOARD_LOGS
} = props
  const isDashboard = platform === 'dashboard'
  const effectiveAgentName = agentName || (isDashboard ? 'Dashboard Analytical Copilot' : `${platform.toUpperCase()} Agent`)

  const [chatFilterType, setChatFilterType] = useState<'all' | AgentTriggerType | AgentChannelType>('all')
  const [dashFilterType, setDashFilterType] = useState<'all' | 'blockers' | 'decisions' | 'tasks' | 'timeline'>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')

  const [expandedLogId, setExpandedLogId] = useState<string | null>(() => {
    return isDashboard ? (dashboardLogs[0]?.id || null) : (logs[0]?.id || null)
  })

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const filteredChatLogs = useMemo(() => {
    return logs.filter((log) => {
      if (chatFilterType === 'auto_reply' && log.triggerType !== 'auto_reply') return false
      if (chatFilterType === 'manual_send' && log.triggerType !== 'manual_send') return false
      if (chatFilterType === 'dm' && log.channelType !== 'dm') return false
      if (chatFilterType === 'channel' && log.channelType !== 'channel') return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const textMatch = log.inboundText.toLowerCase().includes(q)
        const replyMatch = log.agentReply.toLowerCase().includes(q)
        const senderMatch = log.sender.toLowerCase().includes(q)
        const chMatch = log.channelName.toLowerCase().includes(q)
        if (!textMatch && !replyMatch && !senderMatch && !chMatch) return false
      }
      return true
    })
  }, [logs, chatFilterType, searchQuery])

  const filteredDashboardLogs = useMemo(() => {
    return dashboardLogs.filter((log) => {
      if (dashFilterType !== 'all' && log.category !== dashFilterType) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const summaryMatch = log.computedOutput.summary.toLowerCase().includes(q)
        const itemsMatch = log.computedOutput.extractedItems.some((item) => item.toLowerCase().includes(q))
        const triggerMatch = log.trigger.toLowerCase().includes(q)
        if (!summaryMatch && !itemsMatch && !triggerMatch) return false
      }
      return true
    })
  }, [dashboardLogs, dashFilterType, searchQuery])

  useEffect(() => {
    if (isDashboard) {
      if (!filteredDashboardLogs.some((l) => l.id === expandedLogId)) {
        setExpandedLogId(filteredDashboardLogs[0]?.id || null)
      }
    } else {
      if (!filteredChatLogs.some((l) => l.id === expandedLogId)) {
        setExpandedLogId(filteredChatLogs[0]?.id || null)
      }
    }
  }, [isDashboard, filteredDashboardLogs, filteredChatLogs, expandedLogId])


  const chatFilters = [
    { key: 'all' as const, label: 'All Executions', icon: '📋', count: logs.length },
    { key: 'auto_reply' as const, label: 'Real-Time Auto-Replies', icon: '⚡', count: logs.filter((l) => l.triggerType === 'auto_reply').length },
    { key: 'manual_send' as const, label: 'Manual Dispatches', icon: '👤', count: logs.filter((l) => l.triggerType === 'manual_send').length },
    { key: 'dm' as const, label: 'Direct Messages (DMs)', icon: '🔒', count: logs.filter((l) => l.channelType === 'dm').length },
    { key: 'channel' as const, label: 'Public Channels', icon: '📢', count: logs.filter((l) => l.channelType === 'channel').length }
  ]

  const dashFilters = [
    { key: 'all' as const, label: 'All Analytical Runs', icon: '📋', count: dashboardLogs.length },
    { key: 'blockers' as const, label: 'Blockers & Attention', icon: '⚠️', count: dashboardLogs.filter((l) => l.category === 'blockers').length },
    { key: 'decisions' as const, label: 'Confirmed Decisions', icon: '💎', count: dashboardLogs.filter((l) => l.category === 'decisions').length },
    { key: 'tasks' as const, label: 'Client Inquiries & Asks', icon: '📬', count: dashboardLogs.filter((l) => l.category === 'tasks').length }
  ]

  return { open, onClose, projectName, projectClient, platform, agentName, agentModel, logs, dashboardLogs, chatFilterType, setChatFilterType, dashFilterType, setDashFilterType, searchQuery, setSearchQuery, expandedLogId, setExpandedLogId, isDashboard, effectiveAgentName, filteredChatLogs, filteredDashboardLogs, chatFilters, dashFilters }
}

export type AgentWorkingHubModalCtx = ReturnType<typeof useAgentWorkingHubModal>
