import { fmt, getJson, item, num, pct, type Ctx, type Out } from './common'

/** CoinPaprika ticker: price, volume, market value, change over 1 hour to 1 year, supply, the all-time high. ref `coin:<id>` (`coin:btc-bitcoin`). */
export async function readTicker(c: Ctx, id: string): Promise<Out> {
  const r = await getJson(c, `https://api.coinpaprika.com/v1/tickers/${id}`); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
  const t = r.json as { name: string; symbol: string; rank: number; circulating_supply?: number; total_supply?: number; max_supply?: number; last_updated: string; quotes?: { USD?: Record<string, number | string> } }
  const q = t.quotes?.USD; const price = num(q?.price); if (!q || price === null) return []
  const snippet = [`Rank ${t.rank}`, `1h ${pct(num(q.percent_change_1h))}`, `7d ${pct(num(q.percent_change_7d))}`, `30d ${pct(num(q.percent_change_30d))}`, `1y ${pct(num(q.percent_change_1y))}`, `Volume 24h $${fmt(num(q.volume_24h) ?? 0)}`, `Market value $${fmt(num(q.market_cap) ?? 0)}`, ...(num(t.circulating_supply) !== null ? [`Supply ${fmt(num(t.circulating_supply)!)}${num(t.max_supply) ? ` of ${fmt(num(t.max_supply)!)}` : ''}`] : []), `All-time high $${fmt(num(q.ath_price) ?? 0)} (${pct(num(q.percent_from_price_ath))} from it)`].join(' · ')
  return [item(c, ['tick', id, price.toPrecision(5)], { title: `${t.name} (${t.symbol}): $${fmt(price)} · 24h ${pct(num(q.percent_change_24h))}`, url: `https://coinpaprika.com/coin/${id}/`, publishedAt: t.last_updated, snippet, metric: { label: 'Price (USD)', value: `$${fmt(price)}` }, tag: 'Price', rank: t.rank })]
}
/** About the coin: what it is, when it began, the team size, its links and development status (stays the same, so it is stored once). ref `coin-info:<id>`. */
export async function readCoinInfo(c: Ctx, id: string): Promise<Out> {
  const r = await getJson(c, `https://api.coinpaprika.com/v1/coins/${id}`); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
  const k = r.json as { name: string; symbol: string; description?: string; type?: string; started_at?: string; development_status?: string; open_source?: boolean; hardware_wallet?: boolean; proof_type?: string; org_structure?: string; hash_algorithm?: string; team?: unknown[]; whitepaper?: { link?: string }; links?: { website?: string[]; explorer?: string[] } ; tags?: Array<{ name: string }> }
  const facts = [k.type, k.started_at ? `since ${k.started_at.slice(0, 10)}` : '', k.proof_type, k.hash_algorithm, k.org_structure, k.development_status, k.open_source ? 'open source' : '', k.team?.length ? `${k.team.length} team members listed` : '', (k.tags ?? []).slice(0, 4).map((t) => t.name).join(', ')].filter(Boolean).join(' · ')
  const out = [item(c, ['info', id], { title: `About ${k.name} (${k.symbol}): ${facts || 'no details given'}`, url: k.links?.website?.[0] ?? `https://coinpaprika.com/coin/${id}/`, snippet: (k.description ?? '').replace(/\s+/g, ' '), tag: 'About' })]
  if (k.whitepaper?.link) out.push(item(c, ['paper', id, k.whitepaper.link], { title: `${k.name} whitepaper`, url: k.whitepaper.link, tag: 'About' }))
  return out
}
/** Coinbase spot price (a second source for the same coin). ref `spot:<SYMBOL>` (`spot:BTC`). */
export async function readSpot(c: Ctx, sym: string): Promise<Out> {
  const r = await getJson(c, `https://api.coinbase.com/v2/prices/${sym}-USD/spot`); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
  const p = num((r.json as { data?: { amount?: string } }).data?.amount); if (p === null) return []
  return [item(c, ['spot', sym, p.toPrecision(5)], { title: `${sym} on Coinbase: $${fmt(p)}`, url: `https://www.coinbase.com/price/${sym.toLowerCase()}`, snippet: 'Spot price in US dollars', metric: { label: 'Coinbase spot', value: `$${fmt(p)}` }, tag: 'Price' })]
}
/** The Fear and Greed index of the crypto market (0 to 100). ref `fear-greed`. */
export async function readFearGreed(c: Ctx): Promise<Out> {
  const r = await getJson(c, 'https://api.alternative.me/fng/?limit=7'); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
  return ((r.json as { data?: Array<{ value: string; value_classification: string; timestamp: string }> }).data ?? []).map((d, i) => item(c, ['fng', d.timestamp], { title: `Crypto Fear and Greed: ${d.value} (${d.value_classification})`, url: 'https://alternative.me/crypto/fear-and-greed-index/', publishedAt: new Date(Number(d.timestamp) * 1000).toISOString(), metric: { label: 'Fear and Greed', value: d.value }, tag: d.value_classification, rank: i + 1 }))
}
