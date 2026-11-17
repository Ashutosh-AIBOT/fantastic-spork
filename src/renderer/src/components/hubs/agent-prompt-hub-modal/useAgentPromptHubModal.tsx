import { DASHBOARD_CARD_TABS } from './parts'
import { DashboardCardTabKey } from './parts'
import { DEFAULT_CARD_PROMPTS } from './parts'
import { CHAT_PERSONAS } from './parts'
import { DASHBOARD_ANALYTICAL_PERSONAS } from './parts'
// State and derived values of AgentPromptHubModal. The blocks only draw.
import { useState, useMemo, useEffect } from 'react'
import type { AgentPlatformType, AgentPromptConfig, CardPromptOverrides } from '../../../../../shared/agent-audit-types'
import { AgentPromptHubModalProps } from './parts'

export function useAgentPromptHubModal(props: AgentPromptHubModalProps) {
  const {
  open,
  onClose,
  projectName = 'Active Project',
  projectClient,
  platform = 'slack',
  agentName,
  agentModel = 'Nemotron 3.5',
  initialSettings,
  onSavePrompt,
  onResetPrompt
} = props
  const isDashboard = platform === 'dashboard'
  const effectiveAgentName = agentName || (isDashboard ? 'Dashboard Analytical Copilot' : `${platform.toUpperCase()} Agent`)

  const personas = isDashboard ? DASHBOARD_ANALYTICAL_PERSONAS : CHAT_PERSONAS

  const [selectedPersonaKey, setSelectedPersonaKey] = useState<string>(() => {
    return initialSettings?.activePersona || (isDashboard ? 'executive_briefing' : 'friendly')
  })

  const [customInstructions, setCustomInstructions] = useState<string>(() => {
    return initialSettings?.customInstructions || (
      isDashboard
        ? 'Synthesize cross-platform discussions into clear executive metrics. Prioritize verified client requests.'
        : 'Prioritize clear timeline updates for client inquiries. Always clarify scope before committing to new requests.'
    )
  })

  const [cardPrompts, setCardPrompts] = useState<CardPromptOverrides>(() => {
    return initialSettings?.cardPrompts || DEFAULT_CARD_PROMPTS
  })

  const [activeCardTab, setActiveCardTab] = useState<DashboardCardTabKey>('global')
  const [ingestCount, setIngestCount] = useState<number>(() => initialSettings?.ingestRecentCount || 20)
  const [lookbackHours, setLookbackHours] = useState<number>(() => initialSettings?.scrapeLimits?.lookbackHours || 24)
  const [maxScrapePerPlatform, setMaxScrapePerPlatform] = useState<number>(() => initialSettings?.scrapeLimits?.maxMessagesPerPlatform || 25)
  const [injectBlockers, setInjectBlockers] = useState<boolean>(() => initialSettings?.injectBlockers ?? true)
  const [injectDeliverables, setInjectDeliverables] = useState<boolean>(() => initialSettings?.injectDeliverables ?? true)
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false)

  // Sync state when initialSettings change or platform switches
  useEffect(() => {
    if (initialSettings) {
      if (initialSettings.activePersona) setSelectedPersonaKey(initialSettings.activePersona)
      if (initialSettings.customInstructions !== undefined) setCustomInstructions(initialSettings.customInstructions)
      if (initialSettings.cardPrompts) setCardPrompts({ ...DEFAULT_CARD_PROMPTS, ...initialSettings.cardPrompts })
      if (initialSettings.ingestRecentCount) setIngestCount(initialSettings.ingestRecentCount)
      if (initialSettings.scrapeLimits?.lookbackHours) setLookbackHours(initialSettings.scrapeLimits.lookbackHours)
      if (initialSettings.scrapeLimits?.maxMessagesPerPlatform) setMaxScrapePerPlatform(initialSettings.scrapeLimits.maxMessagesPerPlatform)
    } else {
      setSelectedPersonaKey(isDashboard ? 'executive_briefing' : 'friendly')
      setCustomInstructions(
        isDashboard
          ? 'Synthesize cross-platform discussions into clear executive metrics. Prioritize verified client requests.'
          : 'Prioritize clear timeline updates for client inquiries. Always clarify scope before committing to new requests.'
      )
      setCardPrompts(DEFAULT_CARD_PROMPTS)
    }
  }, [initialSettings, isDashboard, platform])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const activePersona = useMemo(() => {
    return personas.find((p) => p.key === selectedPersonaKey) || personas[0]
  }, [personas, selectedPersonaKey])

  // Live Assembled Prompt Preview
  const assembledPrompt = useMemo(() => {
    const lines: string[] = []
    lines.push(`[ROLE & TONE: ${activePersona.label.toUpperCase()}]`)
    lines.push(activePersona.baseInstruction)
    lines.push('')

    if (isDashboard) {
      const activeTabMeta = DASHBOARD_CARD_TABS.find((t) => t.key === activeCardTab)
      lines.push(`[TARGET SCOPE: ${activeTabMeta?.label.toUpperCase() || 'GLOBAL'}]`)
      lines.push(activeTabMeta?.targetDesc || '')
      lines.push('')

      if (activeCardTab === 'global') {
        if (customInstructions.trim()) {
          lines.push('[GLOBAL DASHBOARD ANALYSIS INSTRUCTIONS]')
          lines.push(customInstructions.trim())
          lines.push('')
        }
      } else {
        const specificPrompt = cardPrompts[activeCardTab] || DEFAULT_CARD_PROMPTS[activeCardTab] || ''
        lines.push(`[SPECIFIC CARD INSTRUCTIONS: ${activeTabMeta?.label.toUpperCase()}]`)
        lines.push(specificPrompt.trim())
        lines.push('')
        if (customInstructions.trim()) {
          lines.push('[GLOBAL FALLBACK INSTRUCTIONS]')
          lines.push(customInstructions.trim())
          lines.push('')
        }
      }

      lines.push('[PROJECT WORKSPACE CONTEXT]')
      lines.push(`- Project: ${projectName}`)
      if (projectClient) lines.push(`- Client: ${projectClient}`)
      lines.push(`- Scrape Limits: max ${maxScrapePerPlatform} msgs/platform across connected platforms (Slack, Teams, WhatsApp)`)
      lines.push(`- Time Window: Last ${lookbackHours} hours`)
      lines.push('')

      lines.push('[CROSS-PLATFORM INGESTION STREAM (SAMPLE)]')
      lines.push('- [Slack #all-agentwork] Client: "Can we get an ETA on the dashboard settings update?"')
      lines.push('- [WhatsApp Web] Freelancer: "Staging build verified. Will deploy by 16:00 UTC."')
      lines.push('- [Teams #general-dev] Team: "AWS session tokens active for staging sandbox."')
      lines.push('')

      lines.push('[ANALYTICAL TASK]')
      if (activeCardTab === 'attention') {
        lines.push('Analyze the ingested platform messages above and extract urgency items: unanswered queries, blockers, and overdue replies.')
      } else if (activeCardTab === 'decisionVault') {
        lines.push('Extract confirmed decisions, approvals, and agreed milestones from the ingested messages.')
      } else if (activeCardTab === 'clientAsk') {
        lines.push('Extract pending client questions, deliverables, and requests requiring our team response.')
      } else {
        lines.push('Synthesize cross-platform project status metrics, recent timeline events, and overall project health.')
      }
    } else {
      if (customInstructions.trim()) {
        lines.push('[CUSTOM AGENT INSTRUCTIONS]')
        lines.push(customInstructions.trim())
        lines.push('')
      }

      lines.push('[PROJECT CONTEXT]')
      lines.push(`- Project: ${projectName}`)
      if (projectClient) lines.push(`- Client: ${projectClient}`)
      if (injectBlockers) lines.push('- Active Blockers: Waiting on API keys; AWS credentials pending')
      if (injectDeliverables) lines.push('- Milestones: Milestone 1 delivered; Milestone 2 in review')
      lines.push('')

      lines.push(`[RECENT CHANNEL HISTORY (last ${ingestCount} messages)]`)
      lines.push('- Client: "Can we get an ETA on the dashboard settings update?"')
      lines.push('- You: "Working on it right now, will have the build ready shortly."')
      lines.push('- Client: "Sounds great, thanks!"')
      lines.push('')

      lines.push('[TASK / INSTRUCTION]')
      lines.push('Analyze the conversation above and write a polite, context-grounded response.')
    }

    return lines.join('\n')
  }, [
    activePersona,
    isDashboard,
    activeCardTab,
    customInstructions,
    cardPrompts,
    projectName,
    projectClient,
    maxScrapePerPlatform,
    lookbackHours,
    injectBlockers,
    injectDeliverables,
    ingestCount
  ])


  const handleSave = (): void => {
    const config: AgentPromptConfig = {
      projectId: projectName,
      agentName: effectiveAgentName,
      platform: (platform as AgentPlatformType) || 'slack',
      activePersona: selectedPersonaKey,
      customInstructions,
      ingestRecentCount: ingestCount,
      injectBlockers,
      injectDeliverables,
      cardPrompts: isDashboard ? cardPrompts : undefined,
      scrapeLimits: isDashboard
        ? {
            maxMessagesPerPlatform: maxScrapePerPlatform,
            lookbackHours,
            includeDirectMessages: true
          }
        : undefined
    }
    onSavePrompt?.(config)
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2500)
  }

  const handleResetToDefaults = (): void => {
    if (onResetPrompt) {
      onResetPrompt()
    } else {
      setSelectedPersonaKey(isDashboard ? 'executive_briefing' : 'friendly')
      setCustomInstructions(
        isDashboard
          ? 'Synthesize cross-platform discussions into clear executive metrics. Prioritize verified client requests.'
          : 'Prioritize clear timeline updates for client inquiries. Always clarify scope before committing to new requests.'
      )
      setCardPrompts(DEFAULT_CARD_PROMPTS)
    }
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2000)
  }

  const handleUpdateCurrentCardPrompt = (val: string): void => {
    if (activeCardTab === 'global') {
      setCustomInstructions(val)
    } else {
      setCardPrompts((prev) => ({
        ...prev,
        [activeCardTab]: val
      }))
    }
  }

  const currentEditorValue = activeCardTab === 'global' ? customInstructions : (cardPrompts[activeCardTab] ?? '')

  return { open, onClose, projectName, projectClient, platform, agentName, agentModel, initialSettings, onSavePrompt, onResetPrompt, selectedPersonaKey, setSelectedPersonaKey, customInstructions, setCustomInstructions, cardPrompts, setCardPrompts, activeCardTab, setActiveCardTab, ingestCount, setIngestCount, lookbackHours, setLookbackHours, maxScrapePerPlatform, setMaxScrapePerPlatform, injectBlockers, setInjectBlockers, injectDeliverables, setInjectDeliverables, savedSuccess, setSavedSuccess, isDashboard, effectiveAgentName, personas, activePersona, assembledPrompt, handleSave, handleResetToDefaults, handleUpdateCurrentCardPrompt, currentEditorValue }
}

export type AgentPromptHubModalCtx = ReturnType<typeof useAgentPromptHubModal>
