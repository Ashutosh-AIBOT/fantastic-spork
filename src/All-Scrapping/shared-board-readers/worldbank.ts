import { fmt, getJson, item, num, type Ctx, type Out } from './common'

/** World Bank indicator for a country: the last five years with a value, newest first. ref `worldbank:<ISO2>:<indicator>` (`worldbank:IN:NY.GDP.MKTP.CD`). */
const PERCENT = /\.ZS$|\.ZG$|\.KD\.ZG$|\.MA\.ZS$|\.CN$|ZS\b|\.RT$/
export async function readWorldBank(c: Ctx, country: string, indicator: string): Promise<Out> {
  const r = await getJson(c, `https://api.worldbank.org/v2/country/${country}/indicator/${indicator}?format=json&per_page=12`); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
  const rows = (r.json as [unknown, Array<{ indicator: { value: string }; country: { value: string }; date: string; value: number | null }>?])[1] ?? []
  return rows.filter((x) => num(x.value) !== null).slice(0, 5).map((x, i) => {
    const v = num(x.value)!; const shown = PERCENT.test(indicator) ? `${v.toFixed(2)}%` : fmt(v)
    return item(c, [indicator, country, x.date, v], { title: `${x.indicator.value}: ${shown} (${x.date})`, url: `https://data.worldbank.org/indicator/${indicator}?locations=${country}`, publishedAt: `${x.date}-12-31T00:00:00Z`, snippet: `${x.country.value}, World Bank data for ${x.date}`, metric: { label: x.indicator.value.slice(0, 40), value: shown }, tag: x.country.value, rank: i + 1 })
  })
}
