// Door for the renderer side of the teams suite (kept apart from ../index.ts so React code never enters the main process).
import { TeamsControlPage } from './control-page'
import { teamsSlots } from './slots'

export { teamsSlots }
export { TeamsControlPage, type TeamsControlPageProps } from './control-page'
export const suiteSurface = { slots: teamsSlots, controlPage: TeamsControlPage }
