import React from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { STAGES, goalOf } from '../../../../../shared/person-home'
import { MORE_WAYS, WAYS, keyOf } from '../../../../../shared/person-pages'
import { card, day, label, muted, primary } from './ui'

const num = (s: string | undefined): number => { const n = Number((s ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : 0 }
const Stat = ({ name, value, hint }: { name: string; value: React.ReactNode; hint?: string }): React.JSX.Element => <div style={{ ...card, padding: '16px 18px', gap: 4 }}><b style={{ fontSize: 30, fontVariantNumeric: 'tabular-nums', color: '#ede9fe' }}>{value}</b><span style={{ fontSize: 13, color: '#c9ccd6' }}>{name}</span>{hint ? <small style={{ color: muted }}>{hint}</small> : null}</div>

/** The important things in short: the goal and its stages, today, the numbers, every way to earn with its status, the next actions and the latest tries. */
export function Dashboard({ personId, values, entries, go }: { personId: string; values: Record<string, string>; entries: PersonEntry[]; go: (page: string) => void }): React.JSX.Element {
  const rows = [...WAYS.map((w) => ({ id: w.id, title: w.title, icon: w.icon, status: values[keyOf(w.id, 'Status')] ?? '', income: num(values[keyOf(w.id, 'Monthly income')]) })), ...MORE_WAYS.map((w) => ({ id: 'more', title: w, icon: '✨', status: values[keyOf('more', `${w} status`)] ?? '', income: num(values[keyOf('more', `${w} income`)]) }))]
  const earning = rows.filter((r) => r.status === 'Earning').length; const trying = rows.filter((r) => r.status === 'Trying').length
  const income = rows.reduce((a, r) => a + r.income, 0)
  const of = (k: PersonEntry['kind']): PersonEntry[] => entries.filter((e) => e.kind === k)
  const checks = of('checkin'); const last = checks[checks.length - 1]
  const days = new Set(checks.map((e) => day(e.at))); let streak = 0
  const d = new Date(); if (!days.has(day(d.toISOString()))) d.setDate(d.getDate() - 1) // today not written yet: the streak counts up to yesterday
  for (; days.has(day(d.toISOString())); d.setDate(d.getDate() - 1)) streak++
  const tries = of('try'); const open = of('target').filter((e) => e.data.done !== true)
  const goal = goalOf(personId)
  const stages = Array.from({ length: STAGES }, (_, i) => ({ n: i + 1, t: values[keyOf('stage', 'Target', i + 1)], s: values[keyOf('stage', 'Status', i + 1)] || 'Not started' }))
  return (
    <>
      <section style={{ ...card, borderColor: 'rgba(250,204,21,.3)', background: 'linear-gradient(180deg, rgba(250,204,21,.09), rgba(250,204,21,.02))' }} data-testid="dash-goal">
        <span style={{ ...label, color: '#b8a24a', letterSpacing: '.24em' }}>The goal</span>
        <div style={{ fontSize: 'clamp(20px, 2.6vw, 28px)', fontWeight: 700, color: '#fdf3c4' }}>{goal.headline}</div>
        {goal.lines.length ? <ol data-testid="goal-lines" style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 8, color: '#e9dfb0', fontSize: 15, lineHeight: 1.5 }}>{goal.lines.map((l) => <li key={l}>{l}</li>)}</ol> : null}
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          {stages.map((s) => <li key={s.n} style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(0,0,0,.28)', fontSize: 13 }}><b>Stage {s.n}</b><div style={{ color: '#9aa0b8' }}>{s.t || 'Target not set yet'}</div><div style={{ color: '#a78bfa' }}>{s.s}</div></li>)}
        </ol>
        <div><button type="button" onClick={() => go('targets')} style={{ ...primary, background: 'rgba(255,255,255,.1)' }}>Set my stages and targets</button></div>
      </section>
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }} data-testid="dash-stats">
        <Stat name="Monthly income I wrote down" value={income.toLocaleString('en')} /><Stat name="Ways earning" value={earning} hint={`${trying} trying`} /><Stat name="Check-in streak (days)" value={streak} hint={`${checks.length} in all`} /><Stat name="Tries" value={tries.length} hint={`${tries.filter((e) => e.data.result === 'Failed').length} failed`} /><Stat name="Open targets" value={open.length} />
      </div>
      <section style={card} data-testid="dash-today"><h3 style={{ margin: 0, fontSize: 17 }}>Today and next</h3>
        {last ? <p style={{ margin: 0 }}>Last check-in {new Date(last.at).toLocaleDateString('en', { dateStyle: 'medium' })}: feeling {String(last.data.feeling ?? '—')}, {String(last.data.hours ?? 0)} hours{last.data.tomorrow ? <><br />Plan: {String(last.data.tomorrow)}</> : null}</p> : <p style={{ margin: 0, color: '#6b6f85', fontStyle: 'italic' }}>No check-in yet.</p>}
        {open.slice(-3).map((e) => <div key={e.id} style={{ color: '#c9ccd6' }}>🎯 {String(e.data.text ?? '')}</div>)}
        <div><button type="button" onClick={() => go('checkin')} style={primary}>Check in for today</button></div></section>
      <section style={card}><h3 style={{ margin: 0, fontSize: 17 }}>Ways to earn</h3>
        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
          {rows.slice(0, WAYS.length).map((r) => <button key={r.title} type="button" onClick={() => go(r.id)} style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,.1)', background: 'rgba(0,0,0,.22)', color: '#e8eaed', cursor: 'pointer' }}><div>{r.icon} <b>{r.title}</b></div><small style={{ color: r.status === 'Earning' ? '#34d399' : '#9aa0b8' }}>{r.status || 'Not provided yet'}{r.income ? ` · ${r.income.toLocaleString('en')} a month` : ''}</small></button>)}
          <button type="button" onClick={() => go('more')} style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 12, border: '1px dashed rgba(255,255,255,.2)', background: 'transparent', color: '#c9ccd6', cursor: 'pointer' }}>✨ <b>{MORE_WAYS.length} more ways</b><br /><small style={{ color: muted }}>{rows.slice(WAYS.length).filter((r) => r.status).length} with a status</small></button>
        </div></section>
      <section style={card}><h3 style={{ margin: 0, fontSize: 17 }}>Latest tries and failures</h3>
        {tries.length === 0 ? <p style={{ margin: 0, color: '#6b6f85', fontStyle: 'italic' }}>Nothing tried yet.</p> : [...tries].reverse().slice(0, 3).map((e) => <div key={e.id}><b>{String(e.data.what ?? '')}</b> <span style={{ color: muted }}>· {String(e.data.result ?? '')}</span></div>)}
        <div><button type="button" onClick={() => go('tries')} style={{ ...primary, background: 'rgba(255,255,255,.1)' }}>Open tries and failures</button></div></section>
    </>
  )
}
