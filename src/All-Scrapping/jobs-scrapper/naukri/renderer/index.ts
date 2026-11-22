// Door for the renderer side of the Naukri suite (kept apart from the main side so React code never enters the main process).
import { NaukriAgentPanel } from './AgentPanel'
import { NaukriControlPanel } from './ControlPanel'
import { NaukriJobsPage } from './JobsPage'
import { NaukriRailStats } from './RailStats'

export { NaukriAgentPanel, NaukriControlPanel, NaukriJobsPage, NaukriRailStats }
export { filterJobs, DEFAULT_FILTER } from './filter-jobs'
export const suiteSurface = {}
