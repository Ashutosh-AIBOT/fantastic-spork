import React from 'react'

const AGENT_META: Record<'hermes' | 'paperclip' | 'openclaw', { icon: string; name: string; role: string }> = {
  hermes: { icon: '🪽', name: 'Hermes', role: 'Fast autonomous research & messaging agent scoped to this card.' },
  paperclip: { icon: '📎', name: 'Paperclip', role: 'Task orchestration, checklists & execution pipelines scoped to this card.' },
  openclaw: { icon: '🦞', name: 'OpenClaw', role: 'Browser & system automation agent scoped to this card.' }
}

/** Dedicated Smart AI agent view (Hermes / Paperclip / OpenClaw) rendered inside any L1–L10 card. */
export function SmartAiAgentPanel({
  agent,
  levelLabel,
  entityName,
  accent: _accent,
  onBack
}: {
  agent: 'hermes' | 'paperclip' | 'openclaw'
  levelLabel: string
  entityName: string
  accent?: string
  onBack?: () => void
}): React.JSX.Element {
  const meta = AGENT_META[agent]
  return (
    <section
      className="ws-content is-bare"
      data-testid={`smart-ai-agent-${agent}`}
      style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}
    >
      <div style={{ width: 'min(1200px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
        <header
          className="card"
          data-tint="clay"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-title)', fontSize: 24, fontWeight: 700, color: 'var(--text)' }}>
              {meta.icon} {meta.name} · {entityName}
            </h1>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
              {levelLabel} Smart AI — {meta.role}
            </p>
          </div>
          {onBack ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onBack}
            >
              ↩️ Back
            </button>
          ) : null}
        </header>
        <div
          className="card"
          style={{
            display: 'grid',
            gap: 8
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>
            {meta.icon} {meta.name} Context: {entityName}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {meta.role} Open <strong>Xomni</strong> in this card to chat directly or coordinate {meta.name} across child items under {entityName}.
          </div>
        </div>
      </div>
    </section>
  )
}
