// Door for the renderer side of the job scrapers suite (kept apart from ../index.ts so React code never enters the main process).
import { ScrapersPage } from './ScrapersPage'

export { ScrapersPage }
export const suiteSurface = { slots: { controlPage: ScrapersPage } }
