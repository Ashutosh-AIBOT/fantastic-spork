import React, { useCallback, useEffect, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'

interface VaultSkillView {
  id: string
  originCardId: string
  originLayer: string
  cardType: string
  domain: string
  cue: string
  lesson: string
  evidence: string
  verifiedRuns: number
  retired: boolean
}

interface GateView {
  passed: boolean
  checks: Record<string, boolean>
  reasons: string[]
}

/** Xomni Workspace -> Skills & Evolution: 5-Gate Promotion Bar, Local > Inherited precedence, and Preserved Vault. */
export function WorkspaceSkillsPage(): React.JSX.Element {
  const ctx = useCurrentCard((s) => s.ctx)
  const cardId = ctx.cardId
  const level = ctx.level
  const [vault, setVault] = useState<VaultSkillView[]>([])
  const [focus, setFocus] = useState<{ rolling7dAvg: number; rolling30dAvg: number; trend: string; priorities: string[] } | null>(null)
  const [localRules, setLocalRules] = useState('')
  const [inherited, setInherited] = useState('')
  const [cue, setCue] = useState('')
  const [lesson, setLesson] = useState('')
  const [evidence, setEvidence] = useState('')
  const [verifiedRuns, setVerifiedRuns] = useState(1)
  const [targetLayer, setTargetLayer] = useState('L11')
  const [gate, setGate] = useState<GateView | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const col = window.api?.collections
    if (!col) return
    const [vRes, fRes, gRes, iRes] = await Promise.all([
      col.skillsVaultList?.({ includeRetired: true }),
      col.skillsFocusSummary?.({ cardId }),
      col.xomniFileRead?.({ cardId, filename: 'guardrails.md' }),
      col.xomniFileRead?.({ cardId, filename: 'inherited-skills.md' })
    ])
    if (vRes?.ok && Array.isArray(vRes.value)) setVault(vRes.value as VaultSkillView[])
    if (fRes?.ok && fRes.value) setFocus(fRes.value as never)
    if (gRes?.ok) setLocalRules(gRes.value.content)
    if (iRes?.ok) setInherited(iRes.value.content)
  }, [cardId])

  useEffect(() => { void refresh() }, [refresh])

  const candidatePayload = {
    originCardId: cardId,
    originLayer: level === 'app' ? 'L11' : level,
    parentCardId: `profile-home:${(ctx as { profileId?: string }).profileId ?? 'default'}`,
    cardType: 'freelance',
    domain: 'general',
    cue,
    lesson,
    evidence,
    trajectoryClosed: true,
    fellBack: false,
    verifiedRuns
  }

  const checkGate = async (): Promise<void> => {
    const r = await window.api?.collections?.skillsEvaluateCandidate?.({ candidate: candidatePayload, targetLayer })
    if (r?.ok) setGate(r.value as GateView)
  }

  const proposeToParent = async (): Promise<void> => {
    const r = await window.api?.collections?.skillsProposeToParent?.({ candidate: candidatePayload, targetLayer })
    if (!r?.ok) { setStatusMsg(r?.error ?? 'Failed to propose skill'); return }
    const out = r.value as { accepted: boolean; gate: GateView; askedChildren?: Array<{ cardName: string; accepted: boolean }> }
    setGate(out.gate)
    setStatusMsg(out.accepted
      ? `Saved to Persistent Vault & asked ${out.askedChildren?.length ?? 0} matching child card(s).`
      : `Blocked by 5-Gate Bar: ${out.gate.reasons.join(' ')}`)
    if (out.accepted) { setCue(''); setLesson(''); setEvidence(''); void refresh() }
  }

  const retireSkill = async (skillId: string): Promise<void> => {
    await window.api?.collections?.skillsRetireInherited?.({ skillId })
    void refresh()
  }

  return (
    <div data-testid="workspace-skills" className="u-text xs-page">
      <PageHeader icon={<span aria-hidden>🧬</span>} title="Skills & Evolution" subtitle={`Card ${cardId} (${level}) · Local Card Rules always override Inherited Parent Skills.`} />

      <section className="rc-card" style={{ marginBottom: 16 }}>
        <h3>5-Gate Promotion Bar (Child → Parent)</h3>
        <p className="u-muted">A skill is only saved to the Persistent Vault & shared by the parent agent after passing all 5 gates: Cue/Lesson/Evidence, Closed Trajectory, Non-Triviality, No Fallback, and Verified Runs.</p>
        <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
          <input className="rc-input" placeholder="Cue (when should this skill trigger?)" value={cue} onChange={(e) => setCue(e.target.value)} />
          <input className="rc-input" placeholder="Lesson (what exact rule/steps worked?)" value={lesson} onChange={(e) => setLesson(e.target.value)} />
          <input className="rc-input" placeholder="Evidence (test/build/log proof)" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <label>Verified runs: <input type="number" min={0} max={99} value={verifiedRuns} onChange={(e) => setVerifiedRuns(Number(e.target.value) || 0)} style={{ width: 64 }} /></label>
            <label>Target layer:
              <select className="rc-select" value={targetLayer} onChange={(e) => setTargetLayer(e.target.value)}>
                <option value="L11">L11 Profile Home</option>
                <option value="L10">L10 Profile</option>
                <option value="L9">L9 Workspace</option>
                <option value="L8">L8 Identity (domain-general only)</option>
              </select>
            </label>
            <button type="button" className="cx-mode" onClick={() => void checkGate()}>Check 5-Gate Bar</button>
            <button type="button" className="cx-mode on" onClick={() => void proposeToParent()}>Propose to Parent Agent</button>
          </div>
          {statusMsg ? <p className="u-muted">{statusMsg}</p> : null}
          {gate ? (
            <div className="u-muted" style={{ fontSize: 12 }}>
              Status: <b>{gate.passed ? 'PASSED' : 'BLOCKED'}</b> · {Object.entries(gate.checks).map(([k, v]) => `${k}: ${v ? '✓' : '✗'}`).join(' · ')}
              {gate.reasons.length > 0 ? <div>{gate.reasons.join(' | ')}</div> : null}
            </div>
          ) : null}
        </div>
      </section>

      <section className="rc-card" style={{ marginBottom: 16 }}>
        <h3>Rule Precedence & Focus ({focus ? `7d avg ${focus.rolling7dAvg} · 30d avg ${focus.rolling30dAvg} · ${focus.trend}` : 'no focus data yet'})</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <b>1. Local Card Rules (Highest Precedence)</b>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, maxHeight: 160, overflow: 'auto' }}>{localRules}</pre>
          </div>
          <div>
            <b>2. Inherited Parent Skills (Overridable)</b>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, maxHeight: 160, overflow: 'auto' }}>{inherited}</pre>
          </div>
        </div>
      </section>

      <section className="rc-card">
        <h3>Preserved Skills Vault ({vault.length})</h3>
        <p className="u-muted">Validated skills persist here even after source child cards are deleted, seeding future similar cards.</p>
        {vault.length === 0 ? <p className="u-muted">No vaulted skills yet.</p> : (
          <ul className="rc-list">
            {vault.map((s) => (
              <li key={s.id} className="rc-ws">
                <span aria-hidden>{s.retired ? '🗄️' : '⚡'}</span>
                <span className="rc-main">
                  <b>{s.id}</b> ({s.cardType}/{s.domain}) · from {s.originLayer} · {s.verifiedRuns} runs {s.retired ? '· RETIRED' : ''}
                  <small className="u-muted" style={{ display: 'block' }}>Cue: {s.cue} → {s.lesson}</small>
                </span>
                {!s.retired ? <button type="button" className="cx-mode" onClick={() => void retireSkill(s.id)}>Retire</button> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
