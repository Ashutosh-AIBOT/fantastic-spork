import React, { useCallback, useEffect, useState } from 'react'

type Controller = 'Xomni' | 'Hermes' | 'OpenClaw' | 'Antigravity' | 'Claude'
interface GoalStep { id: string; title: string; status: 'pending' | 'in_progress' | 'done' | 'needs_fix'; notes?: string }
interface GoalsState {
  cardId: string
  cardName: string
  workspacePath: string
  requirementsDir: string
  activeController: Controller
  completionPercent: number
  steps: GoalStep[]
  lastVerify?: { testsOk: boolean; browserOk: boolean; screenshotPath?: string; summary: string }
}

const CONTROLLERS: Controller[] = ['Xomni', 'Hermes', 'OpenClaw', 'Antigravity', 'Claude']

/** Freelancer Goals & Seamless Controller Handover panel rendered inside Goals Progress. */
export function FreelancerGoalsPanel({ cardId }: { cardId: string }): React.JSX.Element | null {
  const [items, setItems] = useState<GoalsState[]>([])
  const api = window.api?.collections

  const load = useCallback(async () => {
    const r = await api?.freelancerGoalsGet?.({ cardId })
    if (r?.ok && r.value && typeof r.value === 'object') {
      const v = r.value as { current?: GoalsState | null; all?: GoalsState[] }
      setItems(v.current ? [v.current] : (v.all ?? []))
    }
  }, [api, cardId])

  useEffect(() => {
    void load()
    const t = setInterval(() => void load(), 3000)
    const onSync = (): void => { void load() }
    window.addEventListener('cosmic:freelancer-controller-sync', onSync)
    return () => { clearInterval(t); window.removeEventListener('cosmic:freelancer-controller-sync', onSync) }
  }, [load])

  if (items.length === 0) return null

  return (
    <section className="xs-sec" data-testid="freelancer-goals-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((g) => (
        <div key={g.cardId} className="rp-card" style={{ padding: 10, borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <strong>💻 {g.cardName}</strong> · <span className="rp-pct-text" style={{ fontWeight: 600 }}>{g.completionPercent}% complete</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="rc-badge mg-badge--info">Controller: {g.activeController}</span>
              {CONTROLLERS.map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={g.activeController === c}
                  onClick={() => void api?.freelancerGoalsHandover?.({ cardId: g.cardId, controller: c }).then(() => {
                    window.dispatchEvent(new CustomEvent('cosmic:freelancer-controller-sync', { detail: { cardId: g.cardId, controller: c } }))
                    return load()
                  })}
                  className={`rp-handover-btn ${g.activeController === c ? 'rp-handover-btn--active' : 'rp-handover-btn--inactive'}`}
                  style={{ fontSize: 10.5, padding: '2px 7px', borderRadius: 6, cursor: g.activeController === c ? 'default' : 'pointer' }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="rp-progress-track" style={{ height: 6, borderRadius: 999, overflow: 'hidden' }}>
            <div className="rp-progress-fill" style={{ width: `${g.completionPercent}%`, height: '100%' }} />
          </div>
          <div className="u-muted" style={{ fontSize: 11 }}>
            Workspace: <code>{g.workspacePath}</code> · System tasks locked to <strong>Xomni</strong> (VS Code stays open during handover)
          </div>
          <ul className="rc-list" style={{ marginTop: 4 }}>
            {g.steps.map((s) => (
              <li key={s.id} className="rc-task">
                <span className="rc-badge">{s.status}</span>
                <span>{s.title}</span>
              </li>
            ))}
          </ul>
          {g.lastVerify ? <div className="u-muted" style={{ fontSize: 11 }}>Last Verify: Tests {g.lastVerify.testsOk ? 'PASS' : 'FAIL'} · Browser {g.lastVerify.browserOk ? 'PASS' : 'PENDING'}</div> : null}
        </div>
      ))}
    </section>
  )
}
