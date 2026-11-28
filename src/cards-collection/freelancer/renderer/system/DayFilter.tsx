import React from 'react'

const today = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const ago = (n: number): string => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const todayKey = today
const nice = (day: string): string => new Date(`${day}T12:00:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })

/** Which day the boards show: today, yesterday, or any day that has data (the days come from what was read and kept). */
export function DayFilter({ day, days, onDay }: { day: string; days: string[]; onDay: (d: string) => void }): React.JSX.Element {
  const chips: Array<[string, string]> = [[today(), 'Today'], [ago(1), 'Yesterday']]
  return (
    <div className="powers-toolbar" data-testid="day-filter" style={{ alignItems: 'center', flexWrap: 'wrap', margin: '0 0 10px' }}>
      {chips.map(([d, label]) => <button key={d} type="button" aria-pressed={day === d} data-testid={`day-${label.toLowerCase()}`} onClick={() => onDay(d)} style={day === d ? { background: 'var(--accent)', color: 'var(--text)' } : undefined}>{label}</button>)}
      <select aria-label="Pick a day" value={chips.some(([d]) => d === day) ? '' : day} onChange={(e) => e.target.value && onDay(e.target.value)}>
        <option value="">Another day…</option>
        {days.filter((d) => !chips.some(([c]) => c === d)).map((d) => <option key={d} value={d}>{nice(d)} · {d}</option>)}
      </select>
      <span className="powers-hint">{day === today() ? 'Showing today' : `Showing ${nice(day)}`}{days.length ? ` · ${days.length} day${days.length === 1 ? '' : 's'} kept` : ''}</span>
    </div>
  )
}
