import React, { useState } from 'react'
import { clampRule, describeRule, type Rule, type RuleFrom } from '../../../../../shared/scraping'

const FROM: Record<RuleFrom, string> = { default: 'default', group: "group's rule", domain: "domain's rule", site: 'its own rule' }

/** The schedule of a group, a domain or a website: what it is now (and whose rule it is), with a small form to change it. Saving sets the rule here and everything inside follows it; "Follow what is above" removes it. */
export function ScheduleChip({ rule, from, own, label, onSave }: { rule: Rule; from: RuleFrom; own: boolean; label: string; onSave: (rule: Rule | null) => Promise<void> }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(rule)
  const [busy, setBusy] = useState(false)
  const save = async (r: Rule | null): Promise<void> => { setBusy(true); try { await onSave(r) } finally { setBusy(false); setOpen(false) } }
  const num = (k: keyof Rule, min: number, max: number) => (
    <input type="number" min={min} max={max} aria-label={`${label} ${k}`} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: Number(e.target.value) })} style={{ width: 56 }} />
  )
  return (
    <span className="schedule-chip" data-testid={`schedule-${label}`}>
      <button type="button" className="powers-open" aria-expanded={open} title={`Schedule: ${FROM[from]}`} onClick={() => { setDraft(rule); setOpen(!open) }}>⏱ {describeRule(rule)}{own ? '' : ` (${FROM[from]})`}</button>
      {open ? (
        <span className="powers-toolbar" role="group" aria-label={`${label} schedule`}>
          {num('timesPerDay', 1, 24)} times a day, from {num('windowStartHour', 0, 23)} to {num('windowEndHour', 1, 24)} h
          <button type="button" disabled={busy} onClick={() => void save(clampRule(draft))}>Save</button>
          {own ? <button type="button" disabled={busy} onClick={() => void save(null)}>Follow what is above</button> : null}
        </span>
      ) : null}
    </span>
  )
}
