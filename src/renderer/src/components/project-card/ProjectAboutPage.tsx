import React from 'react'
import { cardLabel } from '../../../../shared/card-label'
import { CARD_TYPES } from '../../../../shared/card-types'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { useProfileStore } from '../../hooks/useProfiles'
import { card, muted } from '../smart-ai'

/** About of an L12 Project card (the passport above it gives id, path, agents and keys): what the card is, whose it is, what it holds. */
export function ProjectAboutPage({ project }: { project: DashboardProject | null | undefined }): React.JSX.Element {
  const profile = useProfileStore((s) => s.profiles.find((p) => p.id === project?.profileId))
  if (!project) return <div style={{ padding: 22, color: muted }}>This card is not loaded yet.</div>
  const type = CARD_TYPES.find((t) => t.id === (project.cardType ?? 'freelance'))?.label ?? 'Project card'
  const rows: Array<[string, React.ReactNode]> = [
    ['Card', cardLabel(project) || project.name],
    ['Type', `L12 · ${type}`],
    ['Profile', profile ? profile.customName || profile.displayName : project.profileId],
    ['Client', project.clientName || '—'],
    ['Team', project.teamName || '—'],
    ['Sources', project.sources?.length ? project.sources.map((s) => `${s.platform} · ${s.workspaceName}`).join(', ') : 'none yet'],
    ['Created', project.createdAt ? new Date(project.createdAt).toLocaleString() : '—']
  ]
  return (
    <section data-testid="project-about" style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 14, alignContent: 'start' }}>
      <div style={{ ...card, display: 'grid', gap: 8 }}>
        <strong style={{ fontSize: 20 }}>📁 {cardLabel(project) || project.name}</strong>
        <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '6px 16px', fontSize: 13 }}>
          {rows.map(([k, v]) => <React.Fragment key={k}><dt style={{ color: muted }}>{k}</dt><dd style={{ margin: 0 }}>{v}</dd></React.Fragment>)}
        </dl>
      </div>
    </section>
  )
}
