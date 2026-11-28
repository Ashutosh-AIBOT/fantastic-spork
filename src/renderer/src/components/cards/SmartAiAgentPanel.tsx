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
  accent = '139, 92, 246',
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
          style={{
            padding: 18,
            borderRadius: 14,
            background: `linear-gradient(135deg, rgba(${accent}, 0.16), rgba(15,23,42,0.9))`,
            border: `1px solid rgba(${accent}, 0.35)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
              {meta.icon} {meta.name} · {entityName}
            </h1>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
              {levelLabel} Smart AI — {meta.role}
            </p>
          </div>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.16)',
                background: 'rgba(15,23,42,0.65)',
                color: 'var(--text-secondary)',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              ↩️ Back
            </button>
          ) : null}
        </header>
        <div
          style={{
            padding: 18,
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'rgba(15,23,42,0.72)',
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
