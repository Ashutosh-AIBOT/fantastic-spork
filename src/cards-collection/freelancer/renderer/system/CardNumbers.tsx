import React, { useMemo, useState } from 'react'
import type { ScopeApi } from '../add-power/scope-api'
import { DayFilter, todayKey } from './DayFilter'
import { StoredTable } from '../../../../All-Scrapping/tester-website-scrapers/website-control/renderer/StoredTable'
import { NewestBoard } from './NewestBoard'
import { levelOfName } from '../../../../shared/system/job-levels'
import { ReadAllNow } from './ReadAllNow'
import { ScheduleBar } from './ScheduleBar'
import { SiteTiles, tilesOf } from './SiteTiles'
import { TimelineBoard } from './TimelineBoard'
import { TrendingBoards } from './TrendingBoards'
import { useCardItems } from './use-card-items'
import { useCardNumbers } from './use-card-numbers'

const tile: React.CSSProperties = { flex: '1 1 150px', padding: 16, borderRadius: 14, background: 'var(--surface-2)', minWidth: 0 }
const big: React.CSSProperties = { fontSize: 26, fontWeight: 700, lineHeight: 1.2 }
const ago = (t: number | null): string => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }
const DOT: Record<string, string> = { healthy: 'var(--success)', degraded: 'var(--warning)', broken: 'var(--danger)', blocked: 'var(--warning)' }

/** A Domain Scrapper card at a glance: the numbers, what is on top right now and the newest articles, and a tile for each website with its state and its own buttons. */
export function CardNumbers({ api, domain, projectName, version }: { api: ScopeApi; domain: number; projectName: string; version: unknown }): React.JSX.Element | null {
  const n = useCardNumbers(api, domain, version)
  const tiles = useMemo(() => tilesOf(n?.sites ?? []), [n?.sites])
  const readable = useMemo(() => tiles.filter((t) => t.first.status !== 'blocked' && t.first.status !== 'tool').map((t) => t.host), [tiles])
  const [day, setDay] = useState(todayKey())
  const { items, days } = useCardItems(readable, n?.total, day)
  const names = useMemo(() => Object.fromEntries(tiles.map((t) => [t.host, t.first.name])), [tiles])
  const reads = useMemo(() => Object.fromEntries(tiles.map((t) => [t.host, n?.stats[t.first.id]?.lastRunAt ?? null])), [tiles, n?.stats])
  if (!n) return <p className="powers-empty" role="status">Loading the numbers…</p>
  const readableSites = n.sites.filter((s) => s.status !== 'blocked' && s.status !== 'tool') // a blocked website or a tool with no public data is never read
  const on = readableSites.filter((s) => s.on); const max = Math.max(1, ...n.new7d)
  return (
    <div data-testid="card-numbers" style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={tile}><small>Websites on</small><div style={big} data-testid="num-on">{on.length}<small style={{ fontSize: 13, opacity: 0.6 }}> of {readableSites.length}</small></div><small className="powers-hint">{n.readSites} read so far</small></div>
        <div style={tile}><small>Stored</small><div style={big} data-testid="num-total">{n.total}</div><small className="powers-hint">title, link, date, snippet</small></div>
        <div style={tile}><small>New today</small><div style={{ ...big, color: n.newToday ? 'var(--accent-text)' : undefined }} data-testid="num-today">{n.newToday}</div><small className="powers-hint">{n.new7d.reduce((a, b) => a + b, 0)} in 7 days</small></div>
        <div style={tile}><small>Last 7 days</small>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 44, marginTop: 6 }} aria-label="New items by day, today on the right">{[...n.new7d].reverse().map((v, i) => { const back = 6 - i; const d = new Date(); d.setDate(d.getDate() - back); const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return <button type="button" key={i} title={`${v} new · ${key}`} aria-label={`Show ${key}`} onClick={() => setDay(key)} style={{ flex: 1, height: `${Math.max(6, (v / max) * 100)}%`, background: v ? 'var(--accent)' : 'var(--border)', borderRadius: 3, border: day === key ? '1px solid var(--text)' : 0, padding: 0, cursor: 'pointer' }} /> })}</div></div>
        <div style={tile}><small>Health</small><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }} data-testid="num-health">{Object.entries(n.health).map(([h, c]) => <span key={h} title={h} style={{ fontSize: 13 }}><span style={{ color: DOT[h] }}>●</span> {c} {h}</span>)}</div><small className="powers-hint">last read {ago(n.lastReadAt)}</small></div>
      </div>
      <ScheduleBar hosts={readable} version={version} />
      <ReadAllNow hosts={readable} reads={reads} />
      <DayFilter day={day} days={days} onDay={setDay} />
      <h4 style={{ margin: '4px 0 10px' }} data-testid="trending-title">{domain === 0 ? '🔥' : '🗞️'} {day === todayKey() ? (domain === 0 ? 'What is trending now' : 'The newest') : `${domain === 0 ? 'What was trending on' : 'What was found on'} ${day}`} · {projectName.split(' · ').slice(1).join(' · ') || projectName}</h4>
      {Object.keys(items).length === 0 ? <p className="powers-empty" data-testid="nothing-that-day">{day === todayKey() ? 'Nothing has been read today yet. Press Read all now, or set “Reads by itself” above.' : 'Nothing was read on this day.'}</p> : null}
      <NewestBoard items={items} names={names} level={levelOfName(projectName)} />
      <TimelineBoard hosts={readable} version={n.total} />
      <TrendingBoards items={items} names={names} />
      <SiteTiles tiles={tiles} stats={n.stats} items={items} projectName={projectName} onRun={(h) => void window.api.websiteScrapers.readNow([h])} />
      <StoredTable siteIds={readable} version={n.total} names={names} />
    </div>
  )
}
