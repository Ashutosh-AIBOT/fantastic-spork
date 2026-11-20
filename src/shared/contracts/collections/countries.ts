/** What the screen gets for one country (the same shape the countries scrapper writes, one file for each country). */
export interface CountryFacts { code: string; name: string; continent: string; iso3: string | null; currency: string | null; capital: string | null; region: string | null; income: string | null; lat: number | null; lon: number | null }
export interface CountryIndicator { id: string; label: string; group: string; unit: string; date: string; value: number }
export interface CountryMoney {
  currency: string | null
  perUsd: number | null; perEur: number | null; perGbp: number | null
  goldUsdPerOz: number | null; silverUsdPerOz: number | null
  goldPerGramLocal: number | null; silverPerGramLocal: number | null
  ratesAt: string | null; metalsAt: string | null
}
export interface CountryView { definition: CountryFacts; updatedAt: string | null; money: CountryMoney; indicators: CountryIndicator[] }
export interface CountryRefreshResult { countries: number; at: string; failed: string[] }
