import type { CountryDefinition } from '../definitions.generated'
import { INDICATORS } from '../indicators'
import type { BankValue, Metals, Rates } from './fetch'

const GRAMS_PER_TROY_OUNCE = 31.1034768

export interface IndicatorValue { id: string; label: string; group: string; unit: string; date: string; value: number }
export interface MoneyView {
  currency: string | null
  /** Units of the local currency for 1 US dollar / 1 euro / 1 British pound; null when the rate is unknown. */
  perUsd: number | null; perEur: number | null; perGbp: number | null
  goldUsdPerOz: number | null; silverUsdPerOz: number | null
  /** The price of 1 gram of gold and of silver in the local currency. */
  goldPerGramLocal: number | null; silverPerGramLocal: number | null
  ratesAt: string | null; metalsAt: string | null
}
export interface CountryData { definition: CountryDefinition; updatedAt: string | null; money: MoneyView; indicators: IndicatorValue[] }

/** One country's picture from what was fetched: its facts, its money (rates and metals) and the latest value of each indicator. Missing data stays missing, nothing is guessed. */
export function buildCountry(def: CountryDefinition, bank: ReadonlyMap<string, ReadonlyMap<string, BankValue>>, rates: Rates | null, metals: Metals | null, at: string | null, bankCode: string = def.code): CountryData {
  const per = (code: string): number | null => (rates && typeof rates.perUsd[code] === 'number' ? rates.perUsd[code] : null)
  const usd = def.currency ? per(def.currency) : null
  const by = (code: string): number | null => (usd !== null && per(code) ? usd / per(code)! : null)
  const gram = (oz: number | undefined): number | null => (usd !== null && typeof oz === 'number' ? (oz / GRAMS_PER_TROY_OUNCE) * usd : null)
  const money: MoneyView = { currency: def.currency, perUsd: usd, perEur: by('EUR'), perGbp: by('GBP'), goldUsdPerOz: metals?.goldUsdPerOz ?? null, silverUsdPerOz: metals?.silverUsdPerOz ?? null, goldPerGramLocal: gram(metals?.goldUsdPerOz), silverPerGramLocal: gram(metals?.silverUsdPerOz), ratesAt: rates?.at ?? null, metalsAt: metals?.at ?? null }
  const indicators: IndicatorValue[] = []
  for (const i of INDICATORS) { const v = bank.get(i.id)?.get(bankCode); if (v) indicators.push({ id: i.id, label: i.label, group: i.group, unit: i.unit, date: v.date, value: v.value }) }
  return { definition: def, updatedAt: at, money, indicators }
}
