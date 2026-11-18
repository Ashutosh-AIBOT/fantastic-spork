import data from './cosmos-info.json'

export interface InfoFact { label: string; value: string }
export interface InfoRow { name: string; note: string }
export interface Share { label: string; percent: number }
export interface InfoSection { id: string; icon: string; title: string; paragraphs: string[]; facts?: InfoFact[]; table?: InfoRow[]; composition?: Share[] }
export interface Highlight { value: string; label: string }
export interface AboutPageData { title: string; subtitle: string; highlights: Highlight[]; sections: InfoSection[] }
export interface Vital { icon: string; label: string; value: string; state: string }
export interface ForecastStep { when: string; what: string }
export interface Ending { name: string; text: string; likelihood: string }
export interface TocItem { id: string; icon: string; title: string }
export interface HealthPageData {
  title: string; subtitle: string; status: { label: string; note: string }; sections: TocItem[]; vitals: Vital[]; diagnosis: string
  forecastTitle: string; forecast: ForecastStep[]; endings: Ending[]; closingTitle: string; closing: string[]
}
export type InfoPage = 'about' | 'health'

const D = data as unknown as { footnote: string; pages: { about: AboutPageData; health: HealthPageData } }
export const INFO_FOOTNOTE = D.footnote
export const aboutPage = (): AboutPageData => D.pages.about
export const healthPage = (): HealthPageData => D.pages.health

/** The list of sections of a page, for its "On this page" navigation. */
export const tocOf = (page: InfoPage): TocItem[] => (page === 'about' ? D.pages.about.sections.map(({ id, icon, title }) => ({ id, icon, title })) : D.pages.health.sections)
