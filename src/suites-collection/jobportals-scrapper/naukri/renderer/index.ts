// Door for the renderer side of the Naukri suite (kept apart from the main side so React code never enters the main process).
import { NaukriControlPanel } from './ControlPanel'
import { NaukriJobsPage } from './JobsPage'

export { NaukriControlPanel, NaukriJobsPage }
export { filterJobs, DEFAULT_FILTER } from './filter-jobs'
export const suiteSurface = {}
