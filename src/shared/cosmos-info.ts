import data from './cosmos-info.json'

export interface InfoFact { label: string; value: string }
export interface InfoRow { name: string; note: string }
export interface Share { label: string; percent: number }
export interface InfoSection { id: string; icon: string; title: string; paragraphs: string[]; facts?: InfoFact[]; table?: InfoRow[]; composition?: Share[] }
export interface Highlight { value: string; label: string }
/** Labels shared by both pages of a scope: the button text in the dropdown, the shorter text on the dropdown button while the page is open, and its icon. */
export interface PageLabels { short: string; menu: string; icon: string; title: string; subtitle: string }
export interface AboutPageData extends PageLabels { summary: string[]; sources: string; highlights: Highlight[]; sections: InfoSection[] }
export interface Vital { icon: string; label: string; value: string; state: string }
export interface ForecastStep { when: string; what: string }
export interface Ending { name: string; text: string; likelihood: string }
export interface TocItem { id: string; icon: string; title: string }
export interface HealthPageData extends PageLabels {
  plain: string; status: { label: string; note: string }; sections: TocItem[]; vitals: Vital[]; diagnosis: string
  forecastTitle: string; forecast: ForecastStep[]; endings: Ending[]; closingTitle: string; closing: string[]
}
export type InfoPage = 'about' | 'health'
/** What an information page is about: the whole universe, or one galaxy (by its id in cosmos.json). */
export type InfoScope = string

interface ScopeData { about: AboutPageData; health: HealthPageData }
const D = data as unknown as { footnote: string; pages: Record<string, ScopeData> }
export const INFO_FOOTNOTE = D.footnote
export const UNIVERSE: InfoScope = 'universe'

/** Does this scope (the universe, or a galaxy id) have information pages? */
export const hasInfo = (scope: InfoScope): boolean => Boolean(D.pages[scope])
export const aboutPage = (scope: InfoScope = UNIVERSE): AboutPageData => D.pages[scope]!.about
export const healthPage = (scope: InfoScope = UNIVERSE): HealthPageData => D.pages[scope]!.health
export const labelsOf = (scope: InfoScope, page: InfoPage): PageLabels => (page === 'about' ? aboutPage(scope) : healthPage(scope))

/** The list of sections of a page, for its "On this page" navigation. */
export const tocOf = (scope: InfoScope, page: InfoPage): TocItem[] =>
  page === 'about' ? aboutPage(scope).sections.map(({ id, icon, title }) => ({ id, icon, title })) : healthPage(scope).sections
