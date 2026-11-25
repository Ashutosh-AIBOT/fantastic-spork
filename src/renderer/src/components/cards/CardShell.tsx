import React, { useState } from 'react'
import { BASE_CARD_LEVELS, type CardLevelId } from '../../../../shared/card-levels'
import type { AgentAnswer, AgentScope } from '../../../../shared/contracts/collections'
import { AnswerSources, RecentChats, ScopeAgentChat } from '../agents'
import type { EngineType } from '../agents/engine-themes'
import { AgentBridgePanel } from '../smart-ai/AgentBridgePanel'

const KEY = 'cosmic:smart-ai-panels'
const read = (): { l: boolean; r: boolean } => {
  try {
    return { l: true, r: true, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as object) }
  } catch {
    return { l: true, r: true }
  }
}
const toggleBtn: React.CSSProperties = {
  border: 0,
  borderRadius: 7,
  background: 'transparent',
  color: '#94a3b8',
  width: 26,
  height: 26,
  fontSize: 18,
  cursor: 'pointer'
}

interface CardXomniViewProps {
  testId: string
  level?: CardLevelId
  scope?: AgentScope
  id: string
  title: string
  hint: string
  suggestions: string[]
  initialEngine?: EngineType
}

/** Shared 3-column Smart AI view used across all L1–L10 cards (isolated RecentChats + New chat, multi-engine ScopeAgentChat, scoped MCP Bridge & Sources). */
export function CardXomniView({
  testId,
  level,
  scope,
  id,
  title,
  hint,
  suggestions,
  initialEngine = 'xomni'
}: CardXomniViewProps): React.JSX.Element {
  const resolvedScope: AgentScope = scope ?? (level ? BASE_CARD_LEVELS[level].agentScope : 'planet')
  const [panels, setPanels] = useState(read)
  const [session, setSession] = useState(0)
  const [seed, setSeed] = useState<AgentAnswer | null>(null)
  const [active, setActive] = useState<AgentAnswer | null>(null)
  const [version, setVersion] = useState(0)

  const set = (p: Partial<{ l: boolean; r: boolean }>): void =>
    setPanels((cur) => {
      const next = { ...cur, ...p }
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* convenience */ }
      return next
    })

  const openPast = (n: number): void => {
    void window.api.collections.agentTrace(n).then((r) => {
      if (r.ok) {
        setSeed({ ...r.value.detail, question: r.value.row.question })
        setSession((x) => x + 1)
      }
    })
  }

  return (
    <section
      className="ws-content is-bare"
      aria-label={title}
      data-testid={testId}
      style={{
        flex: '1 1 0%',
        minHeight: 0,
        display: 'grid',
        gridTemplateColumns: `${panels.l ? '250px' : '40px'} minmax(0, 1fr) ${panels.r ? '320px' : '40px'}`,
        height: '100%'
      }}
    >
      <aside
        aria-label="This card's chats"
        data-testid="card-xomni-left"
        style={{ borderRight: '1px solid rgba(255,255,255,.08)', padding: 8, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        <button type="button" style={toggleBtn} aria-label={panels.l ? 'Minimise the chats' : 'Open the chats'} data-testid="toggle-left" onClick={() => set({ l: !panels.l })}>
          {panels.l ? '‹' : '›'}
        </button>
        {panels.l ? (
          <>
            <button
              type="button"
              className="cosmic-btn-secondary"
              data-testid="new-chat"
              style={{ margin: '6px 0 10px' }}
              onClick={() => { setSession((n) => n + 1); setSeed(null); setActive(null) }}
            >
              + New chat
            </button>
            <div className="cx-sec" style={{ fontSize: 12, color: '#94a3b8', margin: '4px 4px' }}>This card's chats</div>
            <RecentChats scope={resolvedScope} id={id} version={version} onOpen={openPast} />
          </>
        ) : null}
      </aside>

      <div style={{ minWidth: 0, minHeight: 0, height: '100%' }}>
        <ScopeAgentChat
          key={`${resolvedScope}|${id}|${session}`}
          session={String(session)}
          seed={seed}
          scope={resolvedScope}
          id={id}
          title={title}
          hint={hint}
          suggestions={suggestions}
          initialEngine={initialEngine}
          onActive={(a) => { setActive(a); if (a) setVersion((v) => v + 1) }}
        />
      </div>

      <aside
        aria-label="Sources"
        data-testid="card-xomni-right"
        style={{ borderLeft: '1px solid rgba(255,255,255,.08)', padding: 8, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: panels.r ? 'stretch' : 'center' }}
      >
        <button type="button" style={toggleBtn} aria-label={panels.r ? 'Minimise the sources' : 'Open the sources'} data-testid="toggle-right" onClick={() => set({ r: !panels.r })}>
          {panels.r ? '›' : '‹'}
        </button>
        {!panels.r ? (
          <button
            type="button"
            onClick={() => set({ r: true })}
            title="Open A2A Bridge & Sources"
            style={{ border: 0, background: 'rgba(56,189,248,0.12)', color: '#38bdf8', fontSize: 10, fontWeight: 600, borderRadius: 6, padding: '6px 3px', cursor: 'pointer', writingMode: 'vertical-rl', textOrientation: 'mixed', marginTop: 10, letterSpacing: '0.05em' }}
          >
            ‹ BRIDGE
          </button>
        ) : null}
        {panels.r ? (
          <>
            <AgentBridgePanel level={level} scope={resolvedScope} entityId={id} entityTitle={title} />
            <AnswerSources answer={active} />
          </>
        ) : null}
      </aside>
    </section>
  )
}
