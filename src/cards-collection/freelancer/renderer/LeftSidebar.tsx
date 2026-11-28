import type React from 'react'
import { useMemo } from 'react'
import AccordionSidebar, { SidebarSection } from './AccordionSection'
import type { CardLeftSidebar } from './card-view'

interface LeftSidebarProps {
  data: CardLeftSidebar
  projectId: string
  onSectionChange?: (section: number | null) => void
  onWidthChange?: (width: number) => void
  onCollapseChange?: (collapsed: boolean) => void
}

function formatDate(iso?: string): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return iso
  }
}

function formatDateTime(iso?: string): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return iso
  }
}

function getStatusClass(status: string): string {
  switch (status) {
    case 'done': return 'is-good'
    case 'in-progress': return 'dash-sb-chip-accent'
    case 'pending': return 'is-warn'
    default: return 'is-neutral'
  }
}

function getFileTypeIcon(type: string): string {
  switch (type) {
    case 'pdf': return '📄'
    case 'docx': return '📝'
    case 'link': return '🔗'
    case 'image': return '🖼️'
    default: return '📎'
  }
}

export default function LeftSidebar({
  data,
  projectId,
  onSectionChange,
  onWidthChange,
  onCollapseChange
}: LeftSidebarProps): React.ReactElement {
  const sections = useMemo<SidebarSection[]>(() => [
    {
      number: 1,
      title: 'Start & Timeline',
      hint: data.startTimeline.startDate || data.startTimeline.endDate
        ? `${formatDate(data.startTimeline.startDate)} → ${formatDate(data.startTimeline.endDate)} (${data.startTimeline.dateBadge})`
        : 'Dates not stated in chat',
      content: (
        <div className="dash-sb-stack-lg">
          <div className="dash-sb-stack-xs">
            <span className="dash-sb-label">Project Start</span>
            <span className="dash-sb-text">
              {data.startTimeline.startDate ? formatDate(data.startTimeline.startDate) : '—'}
              <span className="dash-sb-muted"> ({data.startTimeline.dateBadge})</span>
            </span>
          </div>
          <div className="dash-sb-stack-xs dash-sb-divider">
            <span className="dash-sb-label">Due Date</span>
            <span className="dash-sb-text">
              {data.startTimeline.endDate ? formatDate(data.startTimeline.endDate) : '—'}
              <span className="dash-sb-muted"> ({data.startTimeline.dateBadge})</span>
            </span>
          </div>
          {data.startTimeline.milestones.length > 0 ? (
            <div className="dash-sb-divider dash-sb-stack-md">
              <span className="dash-sb-label">Milestones</span>
              <ul className="dash-sb-list dash-sb-stack-sm">
                {data.startTimeline.milestones.map((m, i) => (
                  <li key={i} className="dash-sb-row-card">
                    <span className="dash-sb-flex1 dash-sb-text">{m.label}</span>
                    <span className="dash-sb-muted">{formatDate(m.dateIso)}</span>
                    <span className={`dash-chip ${m.done ? 'is-good' : 'is-warn'}`}>
                      {m.done ? 'Done' : 'Open'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="dash-sb-empty dash-sb-divider">No milestones found in chat</p>
          )}
        </div>
      ),
      isEmpty: !data.startTimeline.startDate && !data.startTimeline.endDate && data.startTimeline.milestones.length === 0
    },
    {
      number: 2,
      title: 'Client Requirements',
      hint: data.requirements.length > 0
        ? `${data.requirements.length} requirement${data.requirements.length !== 1 ? 's' : ''}`
        : 'No requirements found in chat',
      content: (
        <div className="dash-sb-stack-md">
          {data.requirements.length > 0 ? (
            <ul className="dash-sb-list dash-sb-stack-md">
              {data.requirements.map((r, i) => (
                <li key={i} className="dash-sb-card dash-sb-stack-sm">
                  <p className="dash-sb-text-lead">{r.text}</p>
                  <div className="dash-sb-meta">
                    {r.sourceFile && (
                      <span className="dash-chip dash-sb-chip-accent">📄 {r.sourceFile}</span>
                    )}
                    {r.who && <span>by {r.who}</span>}
                    {r.whenIso && <span>{formatDateTime(r.whenIso)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-sb-empty">No client requirements explicitly stated in chat or files</p>
          )}
        </div>
      ),
      isEmpty: data.requirements.length === 0
    },
    {
      number: 3,
      title: 'Scope & Deliverables',
      hint: data.scopeDeliverables.inScope.length + data.scopeDeliverables.outOfScope.length + data.scopeDeliverables.deliverables.length > 0
        ? `${data.scopeDeliverables.inScope.length} in • ${data.scopeDeliverables.outOfScope.length} out • ${data.scopeDeliverables.deliverables.length} deliverable${data.scopeDeliverables.deliverables.length !== 1 ? 's' : ''}`
        : 'Scope not discussed in chat',
      content: (
        <div className="dash-sb-stack-lg">
          {data.scopeDeliverables.inScope.length > 0 ? (
            <div className="dash-sb-stack-sm">
              <span className="dash-sb-label">In Scope</span>
              <ul className="dash-sb-list dash-sb-stack-xs">
                {data.scopeDeliverables.inScope.map((item, i) => (
                  <li key={i} className="dash-sb-row-between dash-sb-text">{item}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="dash-sb-empty">No in-scope items stated</p>
          )}
          {data.scopeDeliverables.outOfScope.length > 0 ? (
            <div className="dash-sb-divider dash-sb-stack-sm">
              <span className="dash-sb-label">Out of Scope</span>
              <ul className="dash-sb-list dash-sb-stack-xs">
                {data.scopeDeliverables.outOfScope.map((item, i) => (
                  <li key={i} className="dash-sb-row-between dash-sb-text">{item}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="dash-sb-empty dash-sb-divider">No out-of-scope items stated</p>
          )}
          {data.scopeDeliverables.deliverables.length > 0 ? (
            <div className="dash-sb-divider dash-sb-stack-sm">
              <span className="dash-sb-label">Deliverables</span>
              <ul className="dash-sb-list dash-sb-stack-sm">
                {data.scopeDeliverables.deliverables.map((d, i) => (
                  <li key={i} className="dash-sb-row-between">
                    <span className="dash-sb-text u-truncate">{d.name}</span>
                    <span className={`dash-chip ${getStatusClass(d.status)}`}>
                      {d.status.replace('-', ' ')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="dash-sb-empty dash-sb-divider">No deliverables listed</p>
          )}
        </div>
      ),
      isEmpty: data.scopeDeliverables.inScope.length === 0 &&
               data.scopeDeliverables.outOfScope.length === 0 &&
               data.scopeDeliverables.deliverables.length === 0
    },
    {
      number: 4,
      title: 'Decisions',
      hint: data.decisions.length > 0
        ? `${data.decisions.length} decision${data.decisions.length !== 1 ? 's' : ''}`
        : 'No decisions recorded in chat',
      content: (
        <div className="dash-sb-stack-md">
          {data.decisions.length > 0 ? (
            <ul className="dash-sb-list dash-sb-stack-md">
              {data.decisions.map((d, i) => (
                <li key={i} className="dash-sb-card dash-sb-stack-xs">
                  <p className="dash-sb-text">{d.what}</p>
                  <div className="dash-sb-meta">
                    {d.who && <span>by {d.who}</span>}
                    {d.whenIso && <span>{formatDateTime(d.whenIso)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-sb-empty">No decisions explicitly agreed in chat</p>
          )}
        </div>
      ),
      isEmpty: data.decisions.length === 0
    },
    {
      number: 5,
      title: 'Commitments',
      hint: data.commitments.length > 0
        ? `${data.commitments.length} commitment${data.commitments.length !== 1 ? 's' : ''}`
        : 'No commitments found in chat',
      content: (
        <div className="dash-sb-stack-md">
          {data.commitments.length > 0 ? (
            <ul className="dash-sb-list dash-sb-stack-md">
              {data.commitments.map((c, i) => (
                <li key={i} className="dash-sb-card dash-sb-stack-xs">
                  <p className="dash-sb-text">{c.what}</p>
                  <div className="dash-sb-meta">
                    {c.who && <span>by {c.who}</span>}
                    {c.dueIso && <span>due {formatDate(c.dueIso)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-sb-empty">No commitments made in chat</p>
          )}
        </div>
      ),
      isEmpty: data.commitments.length === 0
    },
    {
      number: 6,
      title: 'Files & Links',
      hint: data.files.length > 0
        ? `${data.files.length} file${data.files.length !== 1 ? 's' : ''}`
        : 'No files shared in this workspace',
      content: (
        <div className="dash-sb-stack-md">
          {data.files.length > 0 ? (
            <ul className="dash-sb-list dash-sb-stack-md">
              {data.files.map((f, i) => (
                <li key={i} className="dash-sb-card dash-sb-stack-sm">
                  <div className="dash-sb-meta">
                    <span>{getFileTypeIcon(f.type)}</span>
                    <span className="dash-sb-flex1 dash-sb-text">{f.name}</span>
                    <span className="dash-chip is-neutral">{f.type.toUpperCase()}</span>
                  </div>
                  <div className="dash-sb-meta">
                    {f.who && <span>shared by {f.who}</span>}
                    {f.whenIso && <span>{formatDateTime(f.whenIso)}</span>}
                    {f.url && (
                      <a href={f.url} target="_blank" rel="noopener noreferrer" className="u-accent">
                        Open
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-sb-empty">No files or links shared in this workspace</p>
          )}
        </div>
      ),
      isEmpty: data.files.length === 0
    },
    {
      number: 7,
      title: 'People & Channels',
      hint: data.peopleChannels.people.length + data.peopleChannels.channels.length > 0
        ? `${data.peopleChannels.people.length} people • ${data.peopleChannels.channels.length} active channel${data.peopleChannels.channels.length !== 1 ? 's' : ''}${data.peopleChannels.quietChannelCount > 0 ? ` • +${data.peopleChannels.quietChannelCount} quiet` : ''}`
        : 'No people or channels found',
      content: (
        <div className="dash-sb-stack-lg">
          {data.peopleChannels.people.length > 0 ? (
            <div className="dash-sb-stack-sm">
              <span className="dash-sb-label">People</span>
              <ul className="dash-sb-list dash-sb-stack-sm">
                {data.peopleChannels.people.map((p, i) => (
                  <li key={i} className="dash-sb-row-card">
                    <span>{p.side === 'client' ? '👤' : '👥'}</span>
                    <span className="dash-sb-flex1 dash-sb-text">{p.name}</span>
                    {p.role && <span className="dash-sb-muted">{p.role}</span>}
                    <span className={`dash-chip ${p.side === 'client' ? 'is-danger' : 'is-good'}`}>
                      {p.side === 'client' ? 'Client' : 'Us'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="dash-sb-empty">No people identified in chat</p>
          )}

          <div className="dash-sb-divider dash-sb-stack-sm">
            <div className="dash-sb-meta">
              <span className="dash-sb-label">Channels</span>
              {data.peopleChannels.quietChannelCount > 0 && (
                <span className="dash-sb-muted">(+{data.peopleChannels.quietChannelCount} quiet)</span>
              )}
            </div>
            {data.peopleChannels.channels.length > 0 ? (
              <ul className="dash-sb-list dash-sb-stack-xs">
                {data.peopleChannels.channels.map((c, i) => (
                  <li key={i} className="dash-sb-row-between">
                    <span className="dash-sb-text">#{c.channelName}</span>
                    <div className="dash-sb-meta">
                      <span className="dash-sb-muted">{c.messageCount} msgs</span>
                      {c.hasNew && <span className="dash-chip is-good">+{c.hasNew}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dash-sb-empty">No active channels</p>
            )}
            {data.peopleChannels.quietChannelCount > 0 && (
              <p className="dash-sb-empty">+{data.peopleChannels.quietChannelCount} quiet channels (no messages)</p>
            )}
          </div>
        </div>
      ),
      isEmpty: data.peopleChannels.people.length === 0 && data.peopleChannels.channels.length === 0
    }
  ], [data])

  return (
    <AccordionSidebar
      sections={sections}
      sidebarId="left"
      projectId={projectId}
      onSectionChange={onSectionChange}
      onWidthChange={onWidthChange}
      onCollapseChange={onCollapseChange}
    />
  )
}
