// Card-level state of the workspace sidebar: look, layout, auth flags, scrape action, resize.
import { useJobLayout } from '../../../../renderer/src/lib/use-job-layout'
import { useRef, useMemo, useState, useEffect } from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { AppSettings } from '../../../../shared/ipc-contract'
import { layoutItemsFor, type BaseAppLayoutKey } from '../../../../shared/base-app-presets'
import { useSidebarLayout } from '../use-sidebar-layout'
import { useProfileStore } from '../../../../renderer/src/hooks/useProfiles'
import { useDashboardStore } from '../../../../renderer/src/hooks/useDashboard'



import type { WorkspaceSidebarProps } from './sidebar-props'
export function useSidebarCardState({ projectId = '', sources = [], view, nav, channels, onOpenGroup, onSelect, onToggleSection, onToggleInfoGroup, onToggleConnector, onToggleCollapse, onResize, onOpenAdd, sidebarLook: propSidebarLook, baseAppLayout: propBaseAppLayout }: WorkspaceSidebarProps) {
  const collapsed = nav.collapsed
  const asideRef = useRef<HTMLElement>(null)
  const { layout } = useSidebarLayout(projectId)
  const profiles = useProfileStore((s) => s.profiles)
  const jobLayout = useJobLayout(); const [appLook, setAppLook] = useState<'minimal' | 'ancient' | 'new-cosmic' | 'basic'>('ancient')
  const [baseAppLayout, setBaseAppLayout] = useState<BaseAppLayoutKey>(propBaseAppLayout ?? 'extended')
  const [cardSlackAuth, setCardSlackAuth] = useState<boolean>(false)
  const [cardAuth, setCardAuth] = useState<{
    slack: boolean
    teams: boolean
    whatsapp: boolean
  }>({
    slack: false,
    teams: false,
    whatsapp: false
  })
  const [scrapingWorkspaceId, setScrapingWorkspaceId] = useState<string | null>(null)
  const snapshot = useDashboardStore((s) => s.snapshot)
  const syncSource = useDashboardStore((s) => s.syncSource)
  const upsertProject = useDashboardStore((s) => s.upsertProject)

  const handleScrapeWorkspace = async (
    targetProfileId: string,
    teamId: string,
    teamName: string,
    role: 'client' | 'ours'
  ) => {
    if (!projectId || scrapingWorkspaceId) return
    setScrapingWorkspaceId(teamId)
    try {
      const currentProject = snapshot?.projects?.find((p) => p.project.id === projectId)?.project
      let targetSourceId: string | undefined

      // Check if this workspace already exists in project sources
      const existingSources = (currentProject?.sources ?? sources ?? []) as DashboardProject['sources']
      const foundSource = existingSources?.find(
        (s) => s.workspaceId === teamId && (s.profileId === targetProfileId || !s.profileId)
      )

      if (foundSource) {
        targetSourceId = foundSource.id
      } else if (currentProject) {
        // Auto-attach workspace to project sources
        targetSourceId = `src-browser-${Date.now().toString(36)}`
        const now = new Date().toISOString()
        const newSource = {
          id: targetSourceId,
          kind: 'browser' as const,
          platform: 'slack',
          profileId: targetProfileId,
          workspaceId: teamId,
          workspaceName: teamName,
          channels: [],
          role,
          backfillDays: 7 as const,
          enabled: true,
          status: 'connected' as const,
          selectionMode: 'include' as const,
          createdAt: now,
          updatedAt: now
        }
        await upsertProject({
          ...currentProject,
          sources: [...(existingSources ?? []), newSource]
        })
      }

      // A newly attached source has no reviewed channel selection. Do not
      // scrape it from here; the card's Settings → Sources picker owns that.
      if (!foundSource || !foundSource.channelsReviewedAt) return
      await syncSource({ projectId, sourceId: targetSourceId })
    } catch (err) {
      console.error('Failed to scrape workspace:', err)
    } finally {
      setScrapingWorkspaceId(null)
    }
  }

  useEffect(() => {
    let cancelled = false
    if (!projectId) return

    const checkAll = () => {
      if (typeof window === 'undefined' || !window.api) return
      Promise.all([
        window.api?.dashboard?.checkCardAuth?.({ projectId, appId: 'slack' }).catch(() => false),
        window.api?.dashboard?.checkCardAuth?.({ projectId, appId: 'teams' }).catch(() => false),
        window.api?.dashboard?.checkCardAuth?.({ projectId, appId: 'whatsapp' }).catch(() => false)
      ])
        .then(([slackAuth, teamsAuth, whatsappAuth]) => {
          if (!cancelled && typeof window !== 'undefined') {
            setCardSlackAuth(Boolean(slackAuth))
            setCardAuth({
              slack: Boolean(slackAuth),
              teams: Boolean(teamsAuth),
              whatsapp: Boolean(whatsappAuth)
            })
          }
        })
        .catch(() => {
          if (!cancelled && typeof window !== 'undefined') {
            setCardSlackAuth(false)
            setCardAuth({ slack: false, teams: false, whatsapp: false })
          }
        })
    }

    checkAll()
    const timer = setInterval(checkAll, 5000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [projectId, sources])

  useEffect(() => {
    if (propBaseAppLayout) {
      setBaseAppLayout(propBaseAppLayout)
    }
  }, [propBaseAppLayout])

  useEffect(() => {
    void window.api?.app?.getSettings?.().then((s) => {
      if (s?.sidebarLook) setAppLook(s.sidebarLook)
      if (s?.baseAppLayout) setBaseAppLayout(s.baseAppLayout)
    })
    const unsub = window.api?.app?.onSettingsChanged?.((s) => {
      if (s?.sidebarLook) setAppLook(s.sidebarLook)
      if (s?.baseAppLayout) setBaseAppLayout(s.baseAppLayout)
    })
    const handleCustom = (e: Event): void => {
      const s = (e as CustomEvent<AppSettings>).detail
      if (s?.sidebarLook) setAppLook(s.sidebarLook)
      if (s?.baseAppLayout) setBaseAppLayout(s.baseAppLayout)
    }
    window.addEventListener('orbit:settings-changed', handleCustom)
    return () => {
      unsub?.()
      window.removeEventListener('orbit:settings-changed', handleCustom)
    }
  }, [])
  const baseItems = useMemo(() => layoutItemsFor(baseAppLayout, snapshot?.projects?.find((p) => p.project.id === projectId)?.project.cardType, jobLayout), [baseAppLayout, snapshot, projectId, jobLayout])

  const isMinimal =
    layout.mode === 'minimal' ||
    propSidebarLook === 'minimal' ||
    propSidebarLook === 'basic' ||
    appLook === 'minimal' ||
    appLook === 'basic'
  const isAddHidden = layout.custom.hideAddButton ?? true
  const [globalAccountsOpen, setGlobalAccountsOpen] = useState(true)
  const [socialsDropdownOpen, setSocialsDropdownOpen] = useState(false)

  // Filter connected social media accounts with active session tokens or authenticated cookies.
  // Note: Only the internal stub AgentWork source is excluded; team and client social accounts are included.
  return { projectId, sources, view, nav, channels, onOpenGroup, onSelect, onToggleSection, onToggleInfoGroup, onToggleConnector, onToggleCollapse, onResize, onOpenAdd, propSidebarLook, propBaseAppLayout, collapsed, asideRef, layout, profiles, appLook, setAppLook, baseAppLayout, setBaseAppLayout, cardSlackAuth, setCardSlackAuth, cardAuth, setCardAuth, scrapingWorkspaceId, setScrapingWorkspaceId, snapshot, syncSource, upsertProject, handleScrapeWorkspace, baseItems, isMinimal, isAddHidden, globalAccountsOpen, setGlobalAccountsOpen, socialsDropdownOpen, setSocialsDropdownOpen }
}

export type SidebarCardState = ReturnType<typeof useSidebarCardState>
