import { SettingsTab } from './parts'
// State and derived values of ProjectSettingsHubModal. The blocks only draw.
import { useState, useEffect, useMemo, useCallback } from 'react'
import type {
  DashboardProject,
  DashboardScheduleInterval,
  ProjectSource,
  ProjectWorkflowStatus
} from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { ProjectSettingsHubModalProps } from './parts'

export function useProjectSettingsHubModal(props: ProjectSettingsHubModalProps) {
  const {
  open = true,
  project,
  activePlatform,
  onClose,
  onSaved,
  onOpenDashboardRules
} = props
  const [activeTab, setActiveTab] = useState<SettingsTab>('schedules')
  const [workflowStatus, setWorkflowStatus] = useState<ProjectWorkflowStatus>(
    project.workflowStatus || 'active'
  )
  const [projectName, setProjectName] = useState(project.name || '')
  const [clientName, setClientName] = useState(project.clientName || '')
  const [muted, setMuted] = useState(Boolean(project.muted))

  const availablePlatforms = useMemo(() => {
    const list: string[] = []
    if (project.sources && project.sources.length > 0) {
      project.sources.forEach((s) => {
        if (s.platform && !list.includes(s.platform)) list.push(s.platform)
      })
    }
    if (activePlatform && activePlatform !== 'dashboard' && !list.includes(activePlatform)) {
      list.push(activePlatform)
    }
    if (list.length === 0) list.push('slack')
    return list
  }, [project.sources, activePlatform])

  const [selectedPlatform, setSelectedPlatform] = useState<string>(
    (activePlatform && activePlatform !== 'dashboard' && availablePlatforms.includes(activePlatform))
      ? activePlatform
      : availablePlatforms[0] || 'slack'
  )

  const activeSource = useMemo<ProjectSource | null>(() => {
    if (!project.sources || project.sources.length === 0) return null
    const match = project.sources.find((s) => s.platform === selectedPlatform)
    return match || project.sources[0] || null
  }, [project.sources, selectedPlatform])

  const [scheduleEnabled, setScheduleEnabled] = useState<boolean>(
    activeSource?.scheduleEnabled ?? true
  )
  const [scheduleInterval, setScheduleInterval] = useState<DashboardScheduleInterval>(
    activeSource?.scheduleIntervalMinutes ?? 0.5
  )
  const [engineMode, setEngineMode] = useState<'direct_api' | 'browser'>(
    activeSource?.engineMode || 'direct_api'
  )
  const [allowDms, setAllowDms] = useState<'inherit' | 'on' | 'off'>(
    activeSource?.allowDms || 'inherit'
  )
  const [hideFromDashboard, setHideFromDashboard] = useState<boolean>(
    Boolean(project.dashboardRules?.hideFromDashboard)
  )
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setWorkflowStatus(project.workflowStatus || 'active')
    setProjectName(project.name || '')
    setClientName(project.clientName || '')
    setMuted(Boolean(project.muted))
    setScheduleEnabled(activeSource?.scheduleEnabled ?? true)
    setScheduleInterval(activeSource?.scheduleIntervalMinutes ?? 0.5)
    setEngineMode(activeSource?.engineMode || 'direct_api')
    setAllowDms(activeSource?.allowDms || 'inherit')
    setHideFromDashboard(Boolean(project.dashboardRules?.hideFromDashboard))
  }, [project, activeSource])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSave = useCallback(async () => {
    setIsSaving(true)
    try {
      const existingSources = project.sources || []
      let updatedSources: ProjectSource[]

      if (existingSources.length === 0) {
        updatedSources = [
          {
            id: `src-${project.id}-${selectedPlatform}`,
            kind: 'token',
            workspaceId: project.teamId || project.id,
            workspaceName: project.name,
            platform: selectedPlatform as any,
            profileId: project.profileId,
            scheduleEnabled,
            scheduleIntervalMinutes: scheduleInterval,
            engineMode,
            engine: engineMode === 'browser' ? 'browser_dom' : 'direct_api',
            allowDms,
            status: 'connected',
            role: 'client',
            enabled: true,
            backfillDays: 7,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            channels: []
          }
        ]
      } else {
        const hasMatchingPlatform = existingSources.some((s) => s.platform === selectedPlatform)
        if (hasMatchingPlatform) {
          updatedSources = existingSources.map((s) => {
            if (s.platform === selectedPlatform) {
              return {
                ...s,
                scheduleEnabled,
                scheduleIntervalMinutes: scheduleInterval,
                engineMode,
                engine: (engineMode === 'browser' ? 'browser_dom' : 'direct_api') as 'direct_api' | 'browser_dom',
                allowDms,
                updatedAt: new Date().toISOString()
              }
            }
            return s
          })
        } else {
          updatedSources = [
            ...existingSources,
            {
              id: `src-${project.id}-${selectedPlatform}`,
              kind: 'token',
              workspaceId: existingSources[0]?.workspaceId || project.teamId || project.id,
              workspaceName: existingSources[0]?.workspaceName || project.name,
              platform: selectedPlatform as any,
              profileId: project.profileId,
              scheduleEnabled,
              scheduleIntervalMinutes: scheduleInterval,
              engineMode,
              engine: (engineMode === 'browser' ? 'browser_dom' : 'direct_api') as 'direct_api' | 'browser_dom',
              allowDms,
              status: 'connected',
              role: 'client',
              enabled: true,
              backfillDays: 7,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              channels: []
            }
          ]
        }
      }

      const updatedProject: DashboardProject = {
        ...project,
        name: projectName.trim() || project.name,
        clientName: clientName.trim() || project.clientName,
        workflowStatus,
        muted,
        sources: updatedSources.length > 0 ? updatedSources : undefined,
        dashboardRules: {
          ...(project.dashboardRules || {}),
          hideFromDashboard
        }
      }

      await useDashboardStore.getState().upsertProject(updatedProject)
      await useDashboardStore.getState().loadSnapshot()
      onSaved?.()
      onClose()
    } finally {
      setIsSaving(false)
    }
  }, [project, projectName, clientName, workflowStatus, muted, selectedPlatform, scheduleEnabled, scheduleInterval, engineMode, allowDms, hideFromDashboard, onSaved, onClose])

  const channelsList = activeSource?.channels || []

  return { open, project, activePlatform, onClose, onSaved, onOpenDashboardRules, activeTab, setActiveTab, workflowStatus, setWorkflowStatus, projectName, setProjectName, clientName, setClientName, muted, setMuted, selectedPlatform, setSelectedPlatform, scheduleEnabled, setScheduleEnabled, scheduleInterval, setScheduleInterval, engineMode, setEngineMode, allowDms, setAllowDms, hideFromDashboard, setHideFromDashboard, isSaving, setIsSaving, availablePlatforms, activeSource, handleSave, channelsList }
}

export type ProjectSettingsHubModalCtx = ReturnType<typeof useProjectSettingsHubModal>
