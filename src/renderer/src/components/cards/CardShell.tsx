import React, { useState } from 'react'
import { newConvId } from '../../lib/chats/conversations'
import { BASE_CARD_LEVELS, type CardLevelId } from '../../../../shared/card-levels'
import type { AgentAnswer, AgentScope } from '../../../../shared/contracts/collections'
import { CHAT_MODES } from '../../lib/chats/chat-mode'
import { engineSeed, ModeSwitch, RecentChats, ScopeAgentChat, useChatSession, type EngineType } from '../agents'
import { AgentBridgePanel, RightSidebarControls, usePanelResize } from '../smart-ai'

const KEY = 'cosmic:smart-ai-panels'
const read = (): { l: boolean; r: boolean } => {
  try {
    return { l: true, r: true, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as object) }
  } catch {
    return { l: true, r: true }
  }
}
const toggleBtn: React.CSSProperties = {
  width: 26,
  height: 26,
  fontSize: 18,
  cursor: 'pointer'
}
const MODE_ICON: Record<string, string> = { normal: '💬', goals: '🎯', system: '⚙️' }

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
  const { leftW, rightW, startLeftDrag, startRightDrag } = usePanelResize()
  const { mode, setMode, session, setSession, newChat } = useChatSession(resolvedScope, id)
  const [seed, setSeed] = useState<AgentAnswer | null>(null)
  const [, setActive] = useState<AgentAnswer | null>(null)
  const [version, setVersion] = useState(0)
  const [showModes, setShowModes] = useState(false)
  const modeMeta = CHAT_MODES.find((m) => m.id === mode) ?? CHAT_MODES[0]!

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
        setSession(newConvId())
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
        gridTemplateColumns: `${panels.l ? `${leftW}px` : '40px'} minmax(0, 1fr) ${panels.r ? `${rightW}px` : '40px'}`,
        height: '100%'
      }}
    >
      <aside
        aria-label="This card's chats"
        data-testid="card-xomni-left"
        className="u-br s-2be3c7fa"
        style={{ position: 'relative' }}
      >
        {panels.l ? <div role="separator" aria-orientation="vertical" title="Drag to resize left sidebar" onPointerDown={startLeftDrag} style={{ position: 'absolute', top: 0, right: -3, bottom: 0, width: 6, cursor: 'col-resize', zIndex: 10 }} /> : null}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="btn-ghost" style={toggleBtn} aria-label={panels.l ? 'Minimise the chats' : 'Open the chats'} data-testid="toggle-left" onClick={() => set({ l: !panels.l })}>
            {panels.l ? '‹' : '›'}
          </button>
          {panels.l ? (
            <button type="button" className="cosmic-btn-secondary cx-mode-toggle" data-testid="mode-toggle" aria-expanded={showModes} onClick={() => setShowModes((v) => !v)} title="Switch between Chat, Goals and System mode">
              {MODE_ICON[modeMeta.id] ?? '💬'} {modeMeta.label} {showModes ? '▴' : '▾'}
            </button>
          ) : null}
        </div>
        {panels.l && showModes ? <ModeSwitch mode={mode} onChange={(m) => { setMode(m); setShowModes(false) }} /> : null}
        {panels.l ? (
          <>
            <button
              type="button"
              className="cosmic-btn-secondary s-027d4b21"
              data-testid="new-chat"
              onClick={() => { newChat(); setSeed(null); setActive(null) }}
            >
              + New chat
            </button>
            <div className="cx-sec cx-chats-heading s-80bd27e1">🗂️ This card's chats</div>
            <RecentChats scope={resolvedScope} id={id} mode={mode} version={version} onOpen={openPast} activeConv={session} onPickConv={(c) => { setSeed(null); setActive(null); setSession(c) }} onOpenTurn={(t) => { setSeed(engineSeed(t)); setSession(newConvId()) }} />
          </>
        ) : null}
      </aside>

      <div className="s-973eded3">
        <ScopeAgentChat
          key={`${resolvedScope}|${id}|${session}`}
          session={session}
          mode={mode}
          onMode={setMode}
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
        className="u-bl" style={{ position: 'relative', padding: 10, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: panels.r ? 'stretch' : 'center' }}
      >
        {panels.r ? <div role="separator" aria-orientation="vertical" title="Drag to resize right sidebar" onPointerDown={startRightDrag} style={{ position: 'absolute', top: 0, left: -3, bottom: 0, width: 6, cursor: 'col-resize', zIndex: 10 }} /> : null}
        <button type="button" className="btn-ghost" style={toggleBtn} aria-label={panels.r ? 'Minimise the sources' : 'Open the sources'} data-testid="toggle-right" onClick={() => set({ r: !panels.r })}>
          {panels.r ? '›' : '‹'}
        </button>
        {!panels.r ? (
          <button
            type="button"
            onClick={() => set({ r: true })}
            title="Open A2A Bridge & Sources"
            className="u-bd-0 u-wash-info u-info s-aa3b342f"
          >
            ‹ BRIDGE
          </button>
        ) : null}
        {panels.r ? (
          <>
            <RightSidebarControls scope={resolvedScope} id={id} title={title} />
            <AgentBridgePanel level={level} scope={resolvedScope} entityId={id} entityTitle={title} />
          </>
        ) : null}
      </aside>
    </section>
  )
}
