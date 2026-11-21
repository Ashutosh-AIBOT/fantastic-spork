import React, { useCallback, useEffect, useState } from 'react'
import type { CardSchedule } from '../../../../shared/contracts/ipc'

type Choice = '0' | 'auto' | '1' | '2' | '3'
const LABEL: Record<Choice, string> = { 0: 'Off', auto: 'Automatic (each website at its own pace)', 1: 'Once a day', 2: 'Twice a day', 3: 'Three times a day' } as Record<Choice, string>
const when = (t: number | null): string => { if (!t) return ''; const m = Math.round((t - Date.now()) / 60000); return m <= 0 ? 'due now' : m < 60 ? `in ${m} min` : m < 1440 ? `in ${Math.round(m / 60)} h` : `in ${Math.round(m / 1440)} d` }

/** How often this card's websites are read by themselves. It is saved in the app, so it goes on while the app is open, and every read is kept by day. */
export function ScheduleBar({ hosts, version }: { hosts: string[]; version: unknown }): React.JSX.Element | null {
  const [s, setS] = useState<CardSchedule | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null)
  const key = hosts.join(',')
  const load = useCallback(() => { if (!key) return; void window.api.websiteScrapers.cardSchedule(key.split(',')).then((r) => { if (r.ok) setS(r.value) }) }, [key])
  useEffect(load, [load, version])
  useEffect(() => { const t = setInterval(load, 30_000); return () => clearInterval(t) }, [load])
  if (!key) return null
  const value: Choice = !s || s.on === 0 ? '0' : s.times === 'auto' || s.times === 'mixed' ? 'auto' : (String(s.times) as Choice)
  const change = async (v: Choice): Promise<void> => {
    setBusy(true); setError(null)
    const r = await window.api.websiteScrapers.setCardSchedule(key.split(','), v === 'auto' ? 'auto' : (Number(v) as 0 | 1 | 2 | 3)); setBusy(false)
    if (r.ok) setS(r.value); else setError(r.error)
  }
  return (
    <div className="powers-toolbar" data-testid="schedule-bar" style={{ alignItems: 'center', margin: '8px 0 12px', flexWrap: 'wrap' }}>
      <span aria-hidden>⏱️</span><b>Reads by itself</b>
      <select aria-label="How often this card's websites are read" value={value} disabled={busy} onChange={(e) => void change(e.target.value as Choice)}>
        {(['0', 'auto', '1', '2', '3'] as Choice[]).map((c) => <option key={c} value={c}>{LABEL[c]}</option>)}
      </select>
      {s && s.on > 0 ? <span className="powers-hint" data-testid="schedule-next">{s.on} of {s.total} websites{s.nextAt ? ` · next read ${when(s.nextAt)}` : ''}</span> : <span className="powers-hint">Nothing is read by itself while this is off.</span>}
      {error ? <span className="powers-error" role="alert">{error}</span> : null}
    </div>
  )
}
