import type { CountryData } from "../../All-Scrapping/countries-scrapper"
import { readSeed } from "../storage/seed-data"

export const TOTAL_HARDCODED_COUNTRIES = 196

/** Reads the built-in countries from resources/seed/countries.json. Call it only when they are needed: it is not cached. */
export function loadHardcodedCountries(): CountryData[] {
  return readSeed<CountryData>("countries")
}
