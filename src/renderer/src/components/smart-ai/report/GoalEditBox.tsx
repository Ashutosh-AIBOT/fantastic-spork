import React, { useState } from 'react'
import { usePersonStore } from '../person/use-person-data'
import { GOAL_HEADLINE, GOAL_LINES } from '../../../../../shared/profile-schema'

/** Goals progress → write the life goal: one headline and a few lines (the same two values the `set_life_goal` MCP tool writes). An empty headline goes back to the default goal. */
export function GoalEditBox({ personId, headline, lines }: { personId: string; headline: string; lines: string[] }): React.JSX.Element {
  const [open, setOpen] = useState(false); const [h, setH] = useState(''); const [l, setL] = useState('')
  const set = usePersonStore((s) => s.set)
  if (!open) return <button type="button" className="cx-mode" data-testid="rg-goal-edit" onClick={() => { setH(headline); setL(lines.join('\n')); setOpen(true) }}>✎ Edit the life goal</button>
  const save = async (): Promise<void> => {
    const head = h.trim().slice(0, 600); const rest = head ? l.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 10).join('\n') : ''
    await set(personId, GOAL_HEADLINE, head); await set(personId, GOAL_LINES, rest); setOpen(false)
  }
  return (
    <div className="xs-sec" data-testid="rg-goal-form">
      <textarea aria-label="Life goal headline" data-testid="rg-goal-headline" className="rc-select" rows={2} maxLength={600} style={{ width: '100%' }} value={h} onChange={(e) => setH(e.target.value)} placeholder="Leave empty to go back to the default goal" />
      <textarea aria-label="Lines under the goal" data-testid="rg-goal-lines" className="rc-select" rows={4} style={{ width: '100%' }} value={l} onChange={(e) => setL(e.target.value)} placeholder="One line each (up to 10)" />
      <div className="xs-bar"><button type="button" className="cx-mode on" data-testid="rg-goal-save" onClick={() => void save()}>Save</button><button type="button" className="cx-mode" onClick={() => setOpen(false)}>Cancel</button></div>
    </div>
  )
}
