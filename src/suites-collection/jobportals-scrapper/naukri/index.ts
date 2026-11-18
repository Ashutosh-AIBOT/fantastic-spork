// Door of the Naukri suite (main side, no Electron): the service that keeps the saved jobs, run log and schedule, and the agent that answers about them.
export { createNaukriService, type NaukriService, type NaukriDeps } from './main/service'
export { cleanSettings, DEFAULT_SETTINGS, DEFAULT_SEARCHES } from './main/settings'
export { createNaukriAgent, type NaukriAgentDeps, type ChatMessage } from './main/agent'
export { applyCandidates } from './main/agent-answers'
export { resumeFromFile } from '../shared-jobportal'
export { createPersonStore, answerLabel, type PersonStore, type PersonDeps } from './main/person/store'
export { buildPerson, type ResumeText } from './main/person/extract'
