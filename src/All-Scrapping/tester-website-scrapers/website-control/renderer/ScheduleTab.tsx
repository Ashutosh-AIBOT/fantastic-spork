import React, { useState } from 'react'
import type { ScraperSiteDetail } from '../../../../shared/contracts/ipc'

const num = (v: string, lo: number, hi: number): number => Math.min(hi, Math.max(lo, Math.round(Number(v) || lo)))

/** How often this website is read: your own rule for it, or the default that adapts (more reads when it often has news, fewer when it does not). */
export function ScheduleTab({ d, busy, onSave }: { d: ScraperSiteDetail; busy: boolean; onSave: (r: { timesPerDay: number; windowStartHour: number; windowEndHour: number } | null) => void }): React.JSX.Element {
  const [times, setTimes] = useState(String(d.rule.timesPerDay)); const [from, setFrom] = useState(String(d.rule.windowStartHour)); const [to, setTo] = useState(String(d.rule.windowEndHour))
  const own = d.rule.from === 'site'
  return (
    <div className="nk-tab" data-testid="wc-schedule">
      <h3 className="nk-h3">⏱️ Schedule</h3>
      <p className="nk-note">Now: <b>{d.rule.timesPerDay} a day</b> between {d.rule.windowStartHour}:00 and {d.rule.windowEndHour}:00 — {own ? 'your rule for this website' : d.rule.from === 'default' ? 'the default, which adapts to how often the website has news' : `the rule of its ${d.rule.from}`}.</p>
      <form className="powers-toolbar" onSubmit={(e) => { e.preventDefault(); onSave({ timesPerDay: num(times, 1, 24), windowStartHour: num(from, 0, 23), windowEndHour: num(to, 1, 24) }) }}>
        <label>Reads a day <input aria-label="Reads a day" type="number" min={1} max={24} value={times} onChange={(e) => setTimes(e.target.value)} style={{ width: 70 }} /></label>
        <label>from <input aria-label="From hour" type="number" min={0} max={23} value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 60 }} />:00</label>
        <label>to <input aria-label="To hour" type="number" min={1} max={24} value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 60 }} />:00</label>
        <button type="submit" disabled={busy} data-testid="wc-save-rule">Save my rule</button>
        {own ? <button type="button" disabled={busy} data-testid="wc-reset-rule" onClick={() => onSave(null)}>Back to default</button> : null}
      </form>
      <p className="nk-note">Reads are spread over the window with a fixed place for each website, so thousands never start together. The website's own robots.txt and rate limits always apply.</p>
    </div>
  )
}
