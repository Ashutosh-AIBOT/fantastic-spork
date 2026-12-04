import React, { useState } from 'react'
import { saveCustomAiName } from '../../../../shared/card-ai-names'
import type { CardLevelId } from '../../../../shared/card-levels'
import { resolveRolePolicy } from '../../../../shared/card-roles'
import type { AgentScope } from '../../../../shared/contracts/collections'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { AiModeBar } from '../ai-settings'
import { EngineSwitcher } from '../agents/EngineSwitcher'
import { FormatChips } from '../agents/FormatChips'
import { ModeBar } from '../agents/ModeBar'
import { ModeExtras } from '../agents/ModeSwitch'
import { useAiMode, useAnswerMode } from '../agents/use-answer-mode'
import { useCardChatControls } from '../agents/use-card-chat-controls'
import { readEngine, saveEngine } from '../agents/engine-chat'
import { useCardAiName } from '../xomni-voice/useCardAiName'
import { RightSidebarAudio } from './RightSidebarAudio'
import { RightSidebarComputerUse } from './RightSidebarComputerUse'
import { RightSidebarWebCompanion } from './RightSidebarWebCompanion'

/** Collapsible Chat Controls & Modes section at the top of the Right Sidebar (keeps bottom chat composer clean). */
export function RightSidebarControls({
  scope,
  id,
  title,
  profileId,
  level,
  cardType
}: {
  scope: AgentScope
  id: string
  title?: string
  profileId?: string
  level?: CardLevelId | 'app'
  cardType?: string
}): React.JSX.Element {
  const [open, setOpen] = useState(true)
  const [renaming, setRenaming] = useState(false)
  const [draftName, setDraftName] = useState('')
  const card = useCurrentCard((st) => st.ctx)
  const effectiveId = card.cardId === 'app' ? id : card.cardId
  const effectiveLevel = level ?? card.level
  const effectiveCardType = cardType ?? card.cardType
  const canUseCua = resolveRolePolicy({
    id: effectiveId,
    level: (effectiveLevel === 'app' ? 'L11' : effectiveLevel) as CardLevelId,
    cardType: effectiveCardType
  }).canUseComputerUse
  const aiName = useCardAiName(effectiveId, effectiveLevel)
  const entry = useCardChatControls((s) => s.byId[id])
  const setEntry = useCardChatControls((s) => s.setEntry)
  const [chosen, setChosen] = useAnswerMode(scope, id)
  const aiMode = useAiMode(entry?.msgCount ?? 0)
  const engine = entry?.engine ?? readEngine(id, 'xomni')
  const mode = entry?.mode ?? 'normal'

  return (
    <div data-testid="right-sidebar-controls" style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 10, marginBottom: 10, background: 'rgba(255,255,255,0.025)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'transparent', border: 'none', color: 'var(--text)', cursor: 'pointer', padding: '2px 0', fontSize: 12, fontWeight: 600 }}
        >
          <span>🎛️ {aiName} · Controls</span>
          <span className="u-muted">{open ? '▾' : '▸'}</span>
        </button>
        <button
          type="button"
          title={`Rename ${aiName}`}
          onClick={() => { setDraftName(aiName); setRenaming((v) => !v) }}
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border-subtle)', borderRadius: 6, color: 'var(--text-muted)', cursor: 'pointer', fontSize: 10.5, padding: '1px 6px' }}
        >
          ✎
        </button>
      </div>
      {renaming ? (
        <form
          onSubmit={(e) => { e.preventDefault(); saveCustomAiName(effectiveId, draftName); setRenaming(false) }}
          style={{ display: 'flex', gap: 4, marginTop: 6 }}
        >
          <input value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="AI name…" style={{ flex: 1, fontSize: 11, padding: '3px 7px', borderRadius: 6, border: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.25)', color: 'var(--text)' }} />
          <button type="submit" style={{ fontSize: 10.5, padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border-strong)', background: 'rgba(217,119,87,0.2)', color: 'var(--text)', cursor: 'pointer' }}>Save</button>
        </form>
      ) : null}
      {open ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 9 }}>
            <EngineSwitcher
              currentEngine={engine}
              primaryName={aiName}
              onSelectEngine={(e) => {
                saveEngine(id, e)
                setEntry(id, { engine: e })
                if (effectiveLevel === 'L12' && (e === 'xomni' || e === 'hermes' || e === 'openclaw')) {
                  const ctrl = e === 'hermes' ? 'Hermes' : e === 'openclaw' ? 'OpenClaw' : 'Xomni'
                  void window.api?.collections?.freelancerGoalsHandover?.({ cardId: effectiveId, controller: ctrl }).then(() => {
                    window.dispatchEvent(new CustomEvent('cosmic:freelancer-controller-sync', { detail: { cardId: effectiveId, controller: ctrl } }))
                  }).catch(() => undefined)
                }
              }}
            />
            {engine === 'xomni' ? <AiModeBar refreshKey={entry?.msgCount ?? 0} /> : null}
            {engine === 'xomni' ? (
              <ModeBar mode={chosen.mode} budgetSec={chosen.budgetSec} aiMode={aiMode} onChange={(m) => setChosen({ mode: m, budgetSec: null })} />
            ) : null}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              <FormatChips id={id} />
            </div>
            <ModeExtras mode={mode} onQuick={entry?.onQuick} />
          </div>
          <RightSidebarAudio />
          <RightSidebarWebCompanion scope={scope} id={id} title={title} profileId={profileId} />
          {canUseCua ? <RightSidebarComputerUse id={id} title={title} level={effectiveLevel} cardType={effectiveCardType} /> : null}
        </div>
      ) : null}
    </div>
  )
}
