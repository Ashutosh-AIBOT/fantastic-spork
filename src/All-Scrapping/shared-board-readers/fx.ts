import { getJson, item, num, type Ctx, type Out } from './common'

/** Currency rates from the European Central Bank's reference rates (Frankfurter). ref `fx:<BASE>:<A,B,C>` (`fx:USD:INR,EUR,GBP`). */
export async function readFx(c: Ctx, base: string, to: string): Promise<Out> {
  const r = await getJson(c, `https://api.frankfurter.app/latest?from=${base}&to=${to}`); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
  const d = r.json as { date: string; rates?: Record<string, number> }
  return Object.entries(d.rates ?? {}).filter(([, v]) => num(v) !== null).map(([cur, v], i) => item(c, ['fx', base, cur, d.date, v], { title: `1 ${base} = ${v} ${cur} (${d.date})`, url: `https://www.frankfurter.app/`, publishedAt: `${d.date}T16:00:00Z`, snippet: 'European Central Bank reference rate', metric: { label: `${base}/${cur}`, value: String(v) }, tag: cur, rank: i + 1 }))
}
