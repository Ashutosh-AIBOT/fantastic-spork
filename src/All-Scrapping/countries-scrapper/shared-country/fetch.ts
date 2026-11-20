/** One GET that returns the body text (the app gives its own `fetch` with a timeout; tests give fixtures). */
export type Get = (url: string) => Promise<string>

export interface BankValue { date: string; value: number }
export interface Rates { at: string; perUsd: Record<string, number> }
export interface Metals { at: string; goldUsdPerOz: number; silverUsdPerOz: number }

/** The latest value of one World Bank indicator for every country, by two-letter code. Rows without a value are left out. */
export async function fetchBank(get: Get, wb: string): Promise<Map<string, BankValue>> {
  const body = JSON.parse(await get(`https://api.worldbank.org/v2/country/all/indicator/${wb}?format=json&mrnev=1&per_page=500`)) as [unknown, Array<{ country: { id: string }; date: string; value: number | null }>?]
  const out = new Map<string, BankValue>()
  for (const r of body[1] ?? []) if (typeof r.value === 'number') out.set(r.country.id, { date: r.date, value: r.value })
  return out
}

/** Units of every currency for one US dollar (open.er-api.com, updated once a day, no key). */
export async function fetchRates(get: Get): Promise<Rates> {
  const b = JSON.parse(await get('https://open.er-api.com/v6/latest/USD')) as { result?: string; time_last_update_utc?: string; rates?: Record<string, number> }
  if (b.result !== 'success' || !b.rates) throw new Error('The exchange rates answered with an error.')
  return { at: b.time_last_update_utc ? new Date(b.time_last_update_utc).toISOString() : new Date().toISOString(), perUsd: b.rates }
}

/** World gold and silver in US dollars per troy ounce (gold-api.com, no key). */
export async function fetchMetals(get: Get): Promise<Metals> {
  const one = async (symbol: string): Promise<{ price: number; at: string }> => { const b = JSON.parse(await get(`https://api.gold-api.com/price/${symbol}`)) as { price?: number; updatedAt?: string }; if (typeof b.price !== 'number') throw new Error(`No price for ${symbol}.`); return { price: b.price, at: b.updatedAt ?? new Date().toISOString() } }
  const [gold, silver] = [await one('XAU'), await one('XAG')]
  return { at: gold.at, goldUsdPerOz: gold.price, silverUsdPerOz: silver.price }
}
