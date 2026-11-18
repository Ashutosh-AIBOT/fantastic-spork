// Door of the job engine: the scrapers its sites supply (generated list), loaded on demand.
export { CUSTOM_SITES } from './sites.generated'
// Naukri's page parser, for the search run (read-only; the engine owns its sites).
export { parseSearch } from '../sites/naukri/main/parse'
