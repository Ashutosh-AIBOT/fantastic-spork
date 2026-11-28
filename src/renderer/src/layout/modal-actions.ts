import type React from 'react'
import type { AppId, Profile } from '../../../shared/types'
import type { AppSettings } from '../../../shared/ipc-contract'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'
import { applyDocumentTheme, applySidebarDensity, applySidebarWidth } from '../lib/workspace-theme'

export async function updateCardDashboardRules(
  snapshot: any,
  projectId: string,
  buildNext: (current: Record<string, unknown> | undefined) => Record<string, unknown> | undefined,
  toastMsg: string,
  setToast: (msg: string | null) => void
): Promise<void> {
  const project = snapshot?.projects.find((p: any) => p.project.id === projectId)?.project
  if (!project) return
  await useDashboardStore.getState().upsertProject({ ...project, dashboardRules: buildNext(project.dashboardRules) })
  await useDashboardStore.getState().loadSnapshot()
  setToast(toastMsg)
}

export function applySettingsChange(
  patch: Partial<AppSettings>,
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>,
  setSplitSecondary: (split: { profileId: string; appId: AppId } | null) => void
): void {
  void window.api.app.setSettings(patch).then((s) => {
    setSettings(s)
    applyDocumentTheme(s.theme)
    applySidebarDensity(s.sidebarDensity)
    applySidebarWidth(s.sidebarWidth)
    if (!s.splitViewEnabled) setSplitSecondary(null)
    window.dispatchEvent(new CustomEvent('orbit:settings-changed', { detail: s }))
  })
}

export function clearAllProfilesAction(setSettings: React.Dispatch<React.SetStateAction<AppSettings>>): void {
  void window.api.profiles.clearAll().then(async () => {
    useProfileStore.setState({ profiles: [], activeProfileId: null, activeAppId: null })
    setSettings(await window.api.app.getSettings())
  })
}

export function exportProfilesJsonAction(): void {
  void window.api.profiles.exportMetadata().then((list) => {
    const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'cosmic-profiles.json'
    a.click()
  })
}

export function importProfilesJsonAction(setToast: (msg: string | null) => void): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'application/json,.json'
  input.onchange = () => {
    const file = input.files?.[0]
    if (!file) return
    void file.text().then(async (text) => {
      const parsed = JSON.parse(text) as Profile[]
      const list = await window.api.profiles.importMetadata(parsed)
      useProfileStore.setState({ profiles: list })
      setToast(`Imported — ${list.length} profiles total (sessions still need sign-in).`)
    })
  }
  input.click()
}
