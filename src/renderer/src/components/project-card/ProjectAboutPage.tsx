import React from 'react'
import { cardLabel } from '../../../../shared/card-label'
import { CARD_TYPES } from '../../../../shared/card-types'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { useProfileStore } from '../../hooks/useProfiles'

/** About of an L12 Project card (the passport above it gives id, path, agents and keys): what the card is, whose it is, what it holds. */
export function ProjectAboutPage({ project }: { project: DashboardProject | null | undefined }): React.JSX.Element {
  const profile = useProfileStore((s) => s.profiles.find((p) => p.id === project?.profileId))
  if (!project) return <div className="u-muted s-7f6d90da">This card is not loaded yet.</div>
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
    <section data-testid="project-about" className="s-9d12884b">
      <div className="u-card s-d7263132">
        <strong className="s-b39dc149">📁 {cardLabel(project) || project.name}</strong>
        <dl className="s-2878ea8f">
          {rows.map(([k, v]) => <React.Fragment key={k}><dt className="u-muted">{k}</dt><dd className="s-2a0ca835">{v}</dd></React.Fragment>)}
        </dl>
      </div>
    </section>
  )
}
