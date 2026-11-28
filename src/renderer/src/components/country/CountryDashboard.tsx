import React from 'react'
import type { CountryIndicator, CountryView } from '../../../../shared/contracts/collections'
import { flagOf } from '../../../../shared/countries'
import { dateOf, formatMoney, formatValue } from './format'

const SECTIONS: ReadonlyArray<{ group: string; icon: string; title: string }> = [
  { group: 'economy', icon: '🏦', title: 'Economy' }, { group: 'health', icon: '🩺', title: 'Health' }, { group: 'society', icon: '👥', title: 'People and technology' }, { group: 'energy', icon: '⚡', title: 'Energy and environment' }
]
const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13 }

function Line({ label, value, note }: { label: string; value: string; note?: string }): React.JSX.Element {
  return <div style={row}><span className="u-sec">{label}</span><span className="s-30489cbd"><b>{value}</b>{note ? <small className="u-muted s-bd293c76">{note}</small> : null}</span></div>
}

/** Everything the app knows about one country, as a dashboard: money (rates, gold, silver), economy, health, people, energy; each value with the year or time it is from. */
export function CountryDashboard({ data, busy, error, onRefresh }: { data: CountryView; busy: boolean; error: string | null; onRefresh: () => void }): React.JSX.Element {
  const d = data.definition; const m = data.money; const world = d.code === 'WORLD'
  const of = (group: string): CountryIndicator[] => data.indicators.filter((i) => i.group === group)
  return (
    <section data-testid="country-dashboard" aria-label={`${d.name} dashboard`} className="s-09e97058">
      <header className="s-5d63bf92">
        <span className="s-08dc5ee0" aria-hidden>{world ? '🌐' : flagOf(d.code)}</span>
        <div className="s-1b63934b">
          <h3 className="s-2a0ca835">{d.name}</h3>
          <small className="u-muted">{world ? 'All countries together' : [d.capital ? `Capital ${d.capital}` : null, d.region, d.income, d.currency ? `Currency ${d.currency}` : null].filter(Boolean).join(' · ')}</small>
        </div>
        <button type="button" className="cosmic-btn-secondary s-6604527d" disabled={busy} onClick={onRefresh} data-testid="country-refresh">{busy ? 'Reading…' : '↻ Read now'}</button>
      </header>
      <small className="u-muted" data-testid="country-updated">{data.updatedAt ? `Read ${dateOf(data.updatedAt)} · once a day` : 'Not read yet: press Read now (it is also read once a day).'}</small>
      {error ? <p role="alert" className="u-bad s-2a0ca835">{error}</p> : null}
      <div className="s-669f281c">
        <div className="u-card u-s2 s-d7433268" data-testid="country-money">
          <h4 className="s-2a0ca835">💱 Money, gold and silver</h4>
          {world ? null : <><Line label={`1 US dollar`} value={formatMoney(m.perUsd, m.currency)} note={m.ratesAt ? `exchange rates ${dateOf(m.ratesAt)}` : undefined} /><Line label="1 euro" value={formatMoney(m.perEur, m.currency)} /><Line label="1 British pound" value={formatMoney(m.perGbp, m.currency)} /></>}
          <Line label="Gold, world price per ounce" value={m.goldUsdPerOz === null ? 'No price yet' : `$${m.goldUsdPerOz.toLocaleString('en', { maximumFractionDigits: 2 })}`} note={m.metalsAt ? dateOf(m.metalsAt) : undefined} />
          <Line label={world ? 'Gold per gram' : 'Gold per gram here'} value={formatMoney(m.goldPerGramLocal, m.currency)} />
          <Line label="Silver, world price per ounce" value={m.silverUsdPerOz === null ? 'No price yet' : `$${m.silverUsdPerOz.toLocaleString('en', { maximumFractionDigits: 2 })}`} />
          <Line label={world ? 'Silver per gram' : 'Silver per gram here'} value={formatMoney(m.silverPerGramLocal, m.currency)} />
        </div>
        {SECTIONS.map((s) => (
          <div key={s.group} className="u-card u-s2 s-d7433268" data-testid={`country-${s.group}`}>
            <h4 className="s-2a0ca835">{s.icon} {s.title}</h4>
            {of(s.group).length === 0 ? <small className="u-muted">No data yet.</small> : of(s.group).map((i) => <Line key={i.id} label={i.label} value={formatValue(i.value, i.unit)} note={`World Bank, ${i.date}`} />)}
          </div>
        ))}
      </div>
      <p className="u-muted s-d9037144">Not read yet (no free source): fuel prices, one overall health index, crime and safety, tax rates. Sources: World Bank open data, exchange rates (open.er-api.com), gold and silver (gold-api.com).</p>
    </section>
  )
}
