// The pages Slack hands to the right rail. The control page is supplied separately as `suiteSurface.controlPage` (`../control-page`).
import { AgentPromptPage } from './AgentPromptPage'
import { AgentWorkingPage } from './AgentWorkingPage'
import { ApisPage } from './ApisPage'
import { SecurityPage } from './SecurityPage'
import { StoragePage } from './StoragePage'

export const slackSlots = { apis: ApisPage, storage: StoragePage, security: SecurityPage, agentPrompt: AgentPromptPage, agentWorking: AgentWorkingPage }
