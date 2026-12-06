import React, { useState } from 'react'
import { saveCustomAiName } from '../../../../shared/card-ai-names'
import type { CardLevelId } from '../../../../shared/card-levels'
import { resolveRolePolicy } from '../../../../shared/card-roles'
import type { AgentScope } from '../../../../shared/contracts/collections'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { AiModeBar } from '../ai-settings'
import { EngineSwitcher, FormatChips, ModeBar, ModeExtras, useAiMode, useAnswerMode, useCardChatControls, readEngine, saveEngine } from '../agents'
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
    <div data-testid="right-sidebar-controls" className="rp-panel">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rp-header-btn"
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 0', fontSize: 12, fontWeight: 600 }}
        >
          <span>🎛️ {aiName} · Controls</span>
          <span className="u-muted">{open ? '▾' : '▸'}</span>
        </button>
        <button
          type="button"
          title={`Rename ${aiName}`}
          onClick={() => { setDraftName(aiName); setRenaming((v) => !v) }}
          className="rp-icon-btn"
          style={{ borderRadius: 6, fontSize: 10.5, padding: '1px 6px' }}
        >
          ✎
        </button>
      </div>
      {renaming ? (
        <form
          onSubmit={(e) => { e.preventDefault(); saveCustomAiName(effectiveId, draftName); setRenaming(false) }}
          style={{ display: 'flex', gap: 4, marginTop: 6 }}
        >
          <input value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="AI name…" className="rp-input-dark" style={{ flex: 1, fontSize: 11, padding: '3px 7px', borderRadius: 6 }} />
          <button type="submit" className="rp-save-btn" style={{ fontSize: 10.5, padding: '2px 8px', borderRadius: 6 }}>Save</button>
        </form>
      ) : null}
      {open ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
          <div className="rp-subpanel" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 11 }}>
            <div className="rp-section-caption">🧠 Engine</div>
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
            {engine === 'xomni' ? (
              <>
                <div className="rp-divider" />
                <div className="rp-section-caption">💬 Answer style</div>
                <AiModeBar refreshKey={entry?.msgCount ?? 0} />
                <ModeBar mode={chosen.mode} budgetSec={chosen.budgetSec} aiMode={aiMode} onChange={(m) => setChosen({ mode: m, budgetSec: null })} />
              </>
            ) : null}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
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
