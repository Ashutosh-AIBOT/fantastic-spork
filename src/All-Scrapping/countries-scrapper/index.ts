// Public door of the countries scrapper: the 195 countries (one file each in ./countries) and the daily reader of their data.
export { DEFINITIONS, type CountryDefinition } from './definitions.generated'
export { INDICATORS, type Indicator, type IndicatorGroup, type Unit } from './indicators'
export type { CountryData, IndicatorValue, MoneyView } from './shared-country/build'
export { createCountryService, WORLD, type CountryIo, type CountryService } from './shared-country/service'
export type { Get } from './shared-country/fetch'
