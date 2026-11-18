import data from './cosmos-info.json'

export interface InfoFact { label: string; value: string }
export interface InfoRow { name: string; note: string }
export interface InfoSection { id: string; icon: string; title: string; paragraphs: string[]; facts?: InfoFact[]; table?: InfoRow[] }
export interface AboutPageData { title: string; subtitle: string; sections: InfoSection[] }
export interface Vital { icon: string; label: string; value: string; state: string }
export interface ForecastStep { when: string; what: string }
export interface Ending { name: string; text: string }
export interface HealthPageData {
  title: string; subtitle: string; vitals: Vital[]; diagnosis: string
  forecastTitle: string; forecast: ForecastStep[]; endings: Ending[]; closingTitle: string; closing: string[]
}
export type InfoPage = 'about' | 'health'

const D = data as unknown as { footnote: string; pages: { about: AboutPageData; health: HealthPageData } }
export const INFO_FOOTNOTE = D.footnote
export const aboutPage = (): AboutPageData => D.pages.about
export const healthPage = (): HealthPageData => D.pages.health
